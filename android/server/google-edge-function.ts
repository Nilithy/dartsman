// Dartsman Pro: Google Play (Supabase Edge Function "dartsman-google", "Verify JWT" aus).
//
// Aufruf aus der App (POST): { act: "me", token }, { act: "sync", token, purchase } oder { act: "check", token }
// Aufruf von Google (POST):  { message: { data } }  (Echtzeit-Benachrichtigungen über Pub/Sub, freiwillig)
//
// Geheimnis GOOGLE_PLAY_KEY: Inhalt der JSON-Datei des Google-Dienstkontos.
// Die Funktion glaubt weder der App noch der Benachrichtigung. Sie nimmt nur die Kaufnummer und fragt Google selbst nach dem Stand.
const env = (k: string) => Deno.env.get(k) ?? "";
const PKG = env("GOOGLE_PLAY_PACKAGE") || "de.dartsman.app";
const PRODUCT = "dartsman_pro", PLANS = ["month", "year"];
const API = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}/purchases`;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };

class Msg extends Error {} // Text, den die App anzeigen darf
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// deno-lint-ignore no-explicit-any
type Obj = Record<string, any>;

const b64 = (b: Uint8Array | string) => btoa(typeof b === "string" ? b : String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

// Anmeldung bei Google mit dem Dienstkonto, gilt eine Stunde
let auth = { token: "", until: 0 };
async function login(): Promise<string> {
  if (auth.until > Date.now()) return auth.token;
  const k: Obj = JSON.parse(env("GOOGLE_PLAY_KEY") || "{}");
  if (!k.private_key) throw new Error("GOOGLE_PLAY_KEY fehlt");
  const der = Uint8Array.from(atob(k.private_key.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const now = Math.floor(Date.now() / 1000), url = "https://oauth2.googleapis.com/token";
  const head = `${b64(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64(JSON.stringify({ iss: k.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: url, iat: now, exp: now + 3600 }))}`;
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(head)));
  const r = await fetch(url, { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${b64(sig)}` }) });
  const d = await r.json();
  if (!r.ok) throw new Error(`Google-Anmeldung: ${r.status} ${d?.error_description ?? d?.error ?? ""}`);
  auth = { token: d.access_token, until: Date.now() + (d.expires_in - 120) * 1000 };
  return auth.token;
}

async function db(act: string, p: Obj): Promise<Obj> {
  const k = env("SUPABASE_SERVICE_ROLE_KEY");
  const r = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/dm_pro_google`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: k, Authorization: `Bearer ${k}` },
    body: JSON.stringify({ p_act: act, p }),
  });
  const d = await r.json();
  if (!r.ok) throw /^(Bitte neu anmelden|Dieses Abo gehört)/.test(d?.message ?? "") ? new Msg(d.message) : new Error(`DB ${act}: ${r.status} ${d?.message ?? ""}`);
  return d;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const TOKEN = /^[\w.-]{10,1500}$/;
// Nur in diesen Zuständen ist bezahlt. Kündigung heißt: läuft noch bis zum Ende.
const PAID = ["ACTIVE", "CANCELED", "IN_GRACE_PERIOD"];

// Kauf bei Google nachschlagen und eintragen
async function apply(purchase: unknown, token?: string): Promise<Obj> {
  if (typeof purchase !== "string" || !TOKEN.test(purchase)) throw new Msg("Ungültige Daten");
  const checked = new Date().toISOString(), headers = { Authorization: `Bearer ${await login()}`, "Content-Type": "application/json" };
  const r = await fetch(`${API}/subscriptionsv2/tokens/${purchase}`, { headers });
  if ([400, 404, 410].includes(r.status)) { await r.body?.cancel(); throw new Msg("Der Kauf konnte nicht geprüft werden"); }
  const s: Obj = await r.json();
  if (!r.ok) throw new Error(`Google Play: ${r.status} ${s?.error?.message ?? ""}`);

  const state = String(s.subscriptionState ?? "").replace("SUBSCRIPTION_STATE_", "");
  if (state.startsWith("PENDING")) return { ok: true, pending: state === "PENDING" };
  const line = (s.lineItems ?? []).find((l: Obj) => l.productId === PRODUCT && l.expiryTime), plan = line?.offerDetails?.basePlanId;
  if (!PLANS.includes(plan)) throw new Msg("Ungültige Daten");
  // Wer im Play Store neu abschließt, bringt die Kontonummer nur über das alte Abo mit
  const old = s.outOfAppPurchaseContext, id = s.externalAccountIdentifiers?.obfuscatedExternalAccountId ?? old?.expiredExternalAccountIdentifiers?.obfuscatedExternalAccountId;
  const end = new Date(line.expiryTime).getTime(), paid = PAID.includes(state);
  const d = await db("set", {
    token, sub: purchase, old: s.linkedPurchaseToken ?? null, plan, checked, test: !!s.testPurchase,
    uid: UUID.test(id ?? "") ? id : null, canceled: !paid || !line.autoRenewingPlan?.autoRenewEnabled,
    until: new Date(paid ? end : Math.min(end, Date.now())).toISOString(),
  });
  // Erst eintragen, dann bestätigen. Unbestätigte Käufe erstattet Google nach drei Tagen von selbst.
  if (paid && !d.gone && s.acknowledgementState === "ACKNOWLEDGEMENT_STATE_PENDING") {
    const a = await fetch(`${API}/subscriptions/${PRODUCT}/tokens/${purchase}:acknowledge`, { method: "POST", headers, body: "{}" });
    if (!a.ok) console.error(`Bestätigen: ${a.status} ${await a.text()}`); // beim nächsten Öffnen der App kommt der nächste Versuch
  }
  return d;
}

// Meldung von Google: Verlängerung, Kündigung, Ablauf, Erstattung …
async function notice(data: unknown) {
  let n: Obj = {};
  try { n = JSON.parse(atob(String(data))); } catch { /* keine lesbare Meldung */ }
  const t = n.subscriptionNotification?.purchaseToken ?? n.voidedPurchaseNotification?.purchaseToken;
  if (n.packageName !== PKG || !t) return { ok: true }; // z. B. Testmeldung
  try { return await apply(t); } catch (e) { if (e instanceof Msg) return { ok: true }; throw e; } // Unbekanntes soll Google nicht wiederholen
}

Deno.serve(async (q) => {
  if (q.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    if (q.method !== "POST") return json({ error: "Ungültige Daten" }, 405);
    const b: Obj = await q.json().catch(() => ({})) ?? {};
    if (b.message?.data) return json(await notice(b.message.data));
    if (!UUID.test(b.token ?? "")) throw new Msg("Bitte neu anmelden");
    if (b.act === "sync") return json(await apply(b.purchase, b.token));
    const { subs, ...me } = await db("me", { token: b.token });
    if (b.act === "me") return json(me);
    if (b.act === "check") {
      for (const x of subs) await apply(x, b.token).catch((e) => { if (!(e instanceof Msg)) throw e; });
      return json({ ok: true });
    }
    throw new Msg("Ungültige Daten");
  } catch (e) {
    if (e instanceof Msg) return json({ error: e.message }, 400);
    console.error(e instanceof Error ? e.message : e);
    return json({ error: "Das hat nicht geklappt. Versuch es gleich nochmal." }, 500);
  }
});
