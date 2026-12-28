// Startet die gebaute Android-App im Emulator und prüft, was sich nur auf einem echten System zeigt.
// Aufruf: node emulator.mjs <app.apk> <Ordner für Bilder>   (Playwright muss installiert sein)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const { _android } = createRequire(process.cwd() + '/')('playwright');

const [apk, out] = process.argv.slice(2), PKG = 'de.dartsman.app';
mkdirSync(out, { recursive: true });
const [device] = await _android.devices();
device.setDefaultTimeout(60000);
const adb = (...a) => execFileSync(`${process.env.ANDROID_HOME}/platform-tools/adb`, a, { maxBuffer: 1 << 28 }).toString().trim();
let offen = true; // solange Playwright verbunden ist
const sh = async c => offen ? (await device.shell(c)).toString().trim() : adb('shell', c), nap = ms => new Promise(r => setTimeout(r, ms));
const shot = async n => { if (offen) return writeFileSync(`${out}/${n}.png`, await device.screenshot()); adb('shell', 'screencap -p /sdcard/bild.png'); adb('pull', '/sdcard/bild.png', `${out}/${n}.png`); };
let bad = 0;
const check = (name, ok, info = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${info !== '' ? ' (' + info + ')' : ''}`); if (!ok) bad++; };
const until = async (f, ms = 15000) => { for (const t = Date.now(); Date.now() - t < ms; await nap(300)) if (await f()) return true; return false; };
// Abstürze mit Grund. Nur die eigenen zählen, andere System-Apps stürzen im Emulator auch mal ab.
const crashes = log => log.split('\n').flatMap((l, i, a) => /FATAL EXCEPTION/.test(l) ? [a.slice(i, i + 4).map(x => x.replace(/^.*AndroidRuntime: /, '').trim()).join(' | ')] : []);
const noCrash = log => { const c = crashes(log), own = c.filter(x => x.includes(PKG)); check('Kein Absturz', !own.length, own.join(' ')); if (c.length > own.length) console.log('Fremder Absturz:', c.filter(x => !x.includes(PKG)).join('\n')); };
const front = async () => (await sh('dumpsys activity activities')).match(/(?:topResumedActivity|ResumedActivity)[=:].*/)?.[0] ?? '';

const sdk = Number(await sh('getprop ro.build.version.sdk'));
await device.installApk(apk);
await sh('logcat -c');
await sh(`am start -W -n ${PKG}/.MainActivity`);
if (process.env.ALT) {
  // Altes WebView: Es muss der Hinweis zum Aktualisieren kommen, keine kaputte Seite
  const ok = await until(async () => /aktualisieren/i.test(await sh('uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; cat /sdcard/ui.xml')), 60000);
  await shot('alt'); check('Hinweis bei altem WebView', ok); noCrash(await sh('logcat -d'));
  await device.close(); process.exit(bad ? 1 : 0);
}
// Hält das Fenster das Display an, hat der WindowManager dafür eine Sperre beim System.
// Eine Verbindung zum Untersuchen des WebViews hält das Display selbst an. Deshalb wird das nur ohne diese Verbindung geprüft.
const locks = async () => (await sh('dumpsys power')).split('\n').filter(l => /SCREEN_\w+_WAKE_LOCK/.test(l)).map(l => l.trim()).join(' | ');
const keep = async () => (await locks()).includes("'WindowManager");
await nap(8000);
check('Display geht normal aus', (await front()).includes(PKG) && !await keep(), await locks());

const page = await (await device.webView({ pkg: PKG })).page();
page.setDefaultTimeout(30000);
setTimeout(async () => { console.log('✗ Zeit abgelaufen'); await shot('haengt').catch(() => {}); process.exit(1); }, 8 * 60000).unref();
console.log(`Android-API ${sdk}, ${await page.evaluate(() => navigator.userAgent.match(/Chrome\/[\d.]+/)[0])}`);

try {
  const seen = q => page.evaluate(q => { const e = document.querySelector(q); return !!e && !e.classList.contains('hide'); }, q);
  await page.waitForSelector('#tutSkip');
  await nap(1500); await shot('1-tutorial');
  const hints = await page.evaluate(() => [Capacitor.getPlatform(), Object.keys(Capacitor.Plugins).sort().join()]);
  check('App läuft als Android-App', hints[0] === 'android');
  check('Alle Bausteine da', ['App', 'Dartsman', 'LocalNotifications', 'NativePurchases'].every(x => hints[1].split(',').includes(x)), hints[1]);
  await sh('input keyevent 4');
  check('Zurück beendet das Tutorial', await until(async () => !await seen('#tutOv') && await seen('#home')));
  await nap(800); await shot('2-start');

  const box = await page.evaluate(() => {
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)'; document.body.append(d);
    const c = getComputedStyle(d), r = { top: parseFloat(c.paddingTop), bottom: parseFloat(c.paddingBottom), h: innerHeight, screen: screen.height, nav: document.querySelector('#tabbar').getBoundingClientRect().bottom }; d.remove(); return r;
  });
  check('Platz für Statusleiste und Navigation', box.screen - box.h > 20 || box.top > 20, JSON.stringify(box));
  check('Vibration erlaubt', await page.evaluate(() => navigator.vibrate(20)));

  // Zurück-Taste
  await page.evaluate(() => document.querySelector('#tabbar [data-tab=shop]').click()); // Mausklicks von Playwright kommen im WebView nicht an
  check('Shop offen', await until(() => seen('#shop')));
  await nap(700); await shot('3-shop');
  await sh('input keyevent 4');
  check('Zurück führt vom Shop zur Startseite', await until(() => seen('#home')));

  // Pro ohne Play-Konto: verständliche Meldung statt Absturz
  await page.evaluate(() => openPro());
  check('Pro-Seite ohne Play Store', await until(async () => /Google Play antwortet gerade nicht|ACCOUNT ERSTELLEN|Google Play is not responding|CREATE ACCOUNT/.test(await page.innerText('#proOv'))));
  await nap(500); await shot('4-pro');
  await sh('input keyevent 4');
  check('Zurück schließt Pro', await until(async () => !await seen('#proOv')));

  // Erinnerung: Erlaubnis geben, planen, anzeigen
  if (sdk >= 33) await sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`);
  const planned = await Promise.race([nap(15000).then(() => 'hängt'), page.evaluate(() => Capacitor.Plugins.LocalNotifications.schedule({ notifications: [
    { id: 90, title: 'Dartsman Test', body: 'Hallo', isExactNotification: false, schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true } },
    { id: 91, title: 'Morgen', body: 'Hallo', isExactNotification: false, schedule: { at: new Date(Date.now() + 864e5), allowWhileIdle: true } }] }).then(() => 'ok', e => e.message))]);
  check('Planen ohne Umweg über die Einstellungen', planned === 'ok' && (await front()).includes(PKG), planned);
  check('Erinnerung geplant', (await sh('dumpsys alarm')).includes(PKG));
  check('Erinnerung kommt an', await until(async () => (await sh('dumpsys notification --noredact')).includes('Dartsman Test'), 90000));

  // Bild speichern und teilen
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  const saved = await page.evaluate(d => Capacitor.Plugins.Dartsman.saveImage({ data: d, name: 'dartsman-2026-12.png' }).then(() => 'ok', e => e.message), png);
  check('Bild in der Galerie', sdk >= 29 ? saved === 'ok' && (await sh('ls /sdcard/Pictures/Dartsman')).includes('dartsman-2026-12') : saved !== 'ok', saved);
  check('Teilen geht', await page.evaluate(d => Capacitor.Plugins.Dartsman.share({ data: d, name: 'dartsman-2026-12.png' }).then(() => true, () => false), png));
  check('Teilen-Menü offen', await until(async () => /Chooser|Resolver|intentresolver/i.test(await front()), 10000), await front());
  await nap(1500); await shot('5-teilen');
  await sh('input keyevent 4');
  check('Zurück in der App', await until(async () => (await front()).includes(PKG)));

  // Auf der Startseite legt Zurück die App nur in den Hintergrund
  const pid = await sh(`pidof ${PKG}`);
  await nap(500); await sh('input keyevent 4');
  check('Zurück auf der Startseite verlässt die App', await until(async () => !(await front()).includes(PKG)));
  check('App läuft im Hintergrund weiter', await sh(`pidof ${PKG}`) === pid);

  // Display im Spiel: Knöpfe jetzt ausmessen, dann die App ohne Verbindung neu starten und mit echten Tipps durchspielen
  await sh('settings put system screen_off_timeout 1800000');
  await sh(`am start -W -n ${PKG}/.MainActivity`);
  await page.reload(); await until(() => seen('#home')); await nap(1500);
  const [mx, my] = (await sh('wm size')).match(/(\d+)x(\d+)\s*$/).slice(1).map(n => Math.round(n / 2));
  await page.evaluate(() => {
    addEventListener('touchstart', e => { window.tipp = [e.touches[0].clientX, e.touches[0].clientY, devicePixelRatio]; }, { capture: true, once: true });
    addEventListener('click', e => { e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true, once: true });
  });
  await sh(`input tap ${mx} ${my}`);
  check('Tipp kommt an', await until(() => page.evaluate(() => !!window.tipp)));
  await nap(500);
  const [cx, cy, dpr] = await page.evaluate(() => window.tipp);
  const ort = async q => { const [x, y] = await page.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, q); return `${Math.round(mx + (x - cx) * dpr)} ${Math.round(my + (y - cy) * dpr)}`; };
  const klick = async q => { await page.evaluate(q => document.querySelector(q).click(), q); await nap(1000); };
  const tab = await ort('#tabbar [data-tab=play]'); await klick('#tabbar [data-tab=play]');
  const los = await ort('#playGo'); await klick('#playGo');
  const zu = await ort('#gQuit');
  await device.close(); offen = false;
  adb('kill-server'); adb('wait-for-device');
  await sh(`am force-stop ${PKG}`); await sh(`am start -W -n ${PKG}/.MainActivity`);
  await nap(8000);
  check('Display geht auf der Startseite normal aus', (await front()).includes(PKG) && !await keep(), await locks());
  await sh(`input tap ${tab}`); await nap(2000); await sh(`input tap ${los}`);
  check('Display bleibt im Spiel an', await until(keep), await locks());
  await nap(1500); await shot('6-spiel');
  await sh(`input tap ${zu}; input tap ${zu}`); // der zweite Tipp bestätigt
  check('Display darf nach dem Spiel wieder ausgehen', await until(async () => !await keep()), await locks());
  await shot('7-nach-spiel');
} catch (e) { bad++; console.log('✗ Abbruch:', e.message); await shot('fehler').catch(() => {}); }

const log = await sh('logcat -d');
writeFileSync(`${out}/logcat.txt`, log);
noCrash(log);
const err = log.split('\n').filter(l => /console/i.test(l) && /Uncaught /.test(l)); // nur Meldungen der Seite, nicht vom System
check('Keine Fehler auf der Seite', !err.length, err[0] ?? '');
if (offen) await device.close();
process.exit(bad ? 1 : 0);
