// Dartsman Pro: Apples In-App-Kauf (Supabase Edge Function "dartsman-apple", "Verify JWT" aus).
//
// Aufruf aus der App (POST): { act: "me", token } oder { act: "sync", token, jws, canceled }
// Aufruf von Apple (POST):   { signedPayload }  (App Store Server Notifications V2)
//
// Kein Geheimnis nötig: Apple unterschreibt jeden Kauf und jede Meldung. Die Funktion prüft die Unterschrift
// bis hinauf zu Apples Wurzelzertifikat und glaubt sonst nichts.
import * as x509 from "npm:@peculiar/x509@1.14.0";

const env = (k: string) => Deno.env.get(k) ?? "";
const BUNDLE = env("APPLE_BUNDLE_ID") || "de.dartsman.app";
// SHA-256 von "Apple Root CA - G3", siehe https://support.apple.com/en-ie/149945
const ROOT = env("APPLE_ROOT_SHA256") || "63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179";
const PLANS: Record<string, string> = { dartsman_pro_month: "month", dartsman_pro_year: "year" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };

class Msg extends Error {} // Text, den die App anzeigen darf
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// deno-lint-ignore no-explicit-any
type Obj = Record<string, any>;

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const part = (s: string): Obj => JSON.parse(new TextDecoder().decode(bytes(s)));
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

// Unterschrift prüfen: Zertifikatskette bis zu Apples Wurzel, die Kennungen für den App Store, dann der Inhalt selbst
async function open(jws: unknown): Promise<Obj> {
  const bad = () => new Msg("Der Kauf konnte nicht geprüft werden");
  const p = typeof jws === "string" && jws.length < 50000 ? jws.split(".") : [];
  if (p.length !== 3) throw bad();
  try {
    const head = part(p[0]), body = part(p[1]);
    if (head.alg !== "ES256" || head.x5c?.length !== 3) throw bad();
    const [leaf, mid, root] = (head.x5c as string[]).map((c) => new x509.X509Certificate(bytes(c)));
    if (hex(await crypto.subtle.digest("SHA-256", root.rawData)) !== ROOT) throw bad();
    const at = new Date(body.signedDate);
    for (const [c, by] of [[leaf, mid], [mid, root], [root, root]]) {
      if (c.issuer !== by.subject || !(await c.verify({ publicKey: by, date: at }))) throw bad();
    }
    const ca = mid.getExtension(x509.BasicConstraintsExtension);
    if (!ca?.ca || !leaf.getExtension("1.2.840.113635.100.6.11.1") || !mid.getExtension("1.2.840.113635.100.6.2.1")) throw bad();
    const key = await leaf.publicKey.export({ name: "ECDSA", namedCurve: "P-256" }, ["verify"]);
    if (!(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, bytes(p[2]), new TextEncoder().encode(`${p[0]}.${p[1]}`)))) throw bad();
    return body;
  } catch (e) {
    if (!(e instanceof Msg)) console.error("Prüfung:", e instanceof Error ? e.message : e);
    throw bad();
  }
}

async function db(act: string, p: Obj): Promise<Obj> {
  const k = env("SUPABASE_SERVICE_ROLE_KEY");
  const r = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/dm_pro_apple`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: k, Authorization: `Bearer ${k}` },
    body: JSON.stringify({ p_act: act, p }),
  });
  const d = await r.json();
  if (!r.ok) throw /^(Bitte neu anmelden|Dieses Abo gehört)/.test(d?.message ?? "") ? new Msg(d.message) : new Error(`DB ${act}: ${r.status} ${d?.message ?? ""}`);
  return d;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Geprüften Kauf eintragen. more = was nur eine der beiden Seiten weiß (Token aus der App, Kündigung, Kulanzfrist)
async function apply(tx: Obj, more: Obj) {
  const plan = PLANS[tx.productId];
  if (tx.bundleId !== BUNDLE || !plan || !tx.originalTransactionId || !tx.expiresDate) throw new Msg("Ungültige Daten");
  if (tx.isUpgraded) return { ok: true }; // abgelöst durch einen neueren Kauf, der kommt extra
  const { grace, signed, ...rest } = more;
  const until = tx.revocationDate ? Math.min(tx.revocationDate, Date.now()) : Math.max(tx.expiresDate, grace ?? 0);
  return await db("set", {
    ...rest, plan, sub: String(tx.originalTransactionId), test: tx.environment !== "Production",
    uid: UUID.test(tx.appAccountToken ?? "") ? tx.appAccountToken : null,
    until: new Date(until).toISOString(), signed: new Date(signed ?? tx.signedDate).toISOString(),
  });
}

// Meldung von Apple: Verlängerung, Kündigung, Ablauf, Erstattung …
async function notice(payload: unknown) {
  const n = await open(payload), d = n.data ?? {};
  if (d.bundleId !== BUNDLE || !d.signedTransactionInfo) return { ok: true }; // z. B. Testmeldung
  const tx = await open(d.signedTransactionInfo), re = d.signedRenewalInfo ? await open(d.signedRenewalInfo) : null;
  if (!PLANS[tx.productId]) return { ok: true };
  return await apply(tx, { signed: n.signedDate, grace: re?.gracePeriodExpiresDate, canceled: re ? re.autoRenewStatus === 0 : undefined });
}

Deno.serve(async (q) => {
  if (q.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    if (q.method !== "POST") return json({ error: "Ungültige Daten" }, 405);
    const b: Obj = await q.json().catch(() => ({})) ?? {};
    if (b.signedPayload) return json(await notice(b.signedPayload));
    if (!UUID.test(b.token ?? "")) throw new Msg("Bitte neu anmelden");
    if (b.act === "me") return json(await db("me", { token: b.token }));
    if (b.act === "sync") return json(await apply(await open(b.jws), { token: b.token, canceled: typeof b.canceled === "boolean" ? b.canceled : undefined }));
    throw new Msg("Ungültige Daten");
  } catch (e) {
    if (e instanceof Msg) return json({ error: e.message }, 400);
    console.error(e instanceof Error ? e.message : e);
    return json({ error: "Das hat nicht geklappt. Versuch es gleich nochmal." }, 500);
  }
});
