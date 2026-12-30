# Dartsman

- Jede Änderung an `public/` bekommt eine neue Version: `BUILD` in `public/index.html` und `C` in `public/sw.js`, immer gleich.
- **Changelog:** Kommt etwas Neues dazu, oben in `NEWS` (`public/index.html`) einen Eintrag mit dieser Version anlegen. Er erscheint einmal beim nächsten Öffnen.
  - Für Nutzer spürbar: ohne `adm`, alle sehen ihn. Kurz und verständlich, ohne Technik.
  - Nur Admin-Panel oder nur für Nilithy spannend (Technik, Server, Tests): `adm:1` und mit `why` kurz sagen, warum nur er ihn sieht.
  - Texte als `[Deutsch, Englisch]`, den englischen Text zusätzlich in `lang-fr/es/it/nl/pt.js` übersetzen (bei `adm:1` nicht nötig).
  - Kleine Fehlerbehebungen, die niemand bemerkt, brauchen keinen Eintrag.
- 9-Darter-Animation: Quellen in `animation/`, danach `npm run build`.
