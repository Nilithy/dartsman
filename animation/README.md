# 9-Darter-Animation

Quellen der Anime-Szene, die nach einem 501 in neun Darts läuft. Die App lädt nur die fertigen Dateien `public/neun.js` und `public/neun.mp3`.

- `src/neun.js`: Ablauf, Kamera, Effekte. `src/figur.js`: der Dartsman, flach wie in der App (2D) in der 3D-Kulisse, `src/huete.js`: bewegte Mützen, `src/welt.js`: Scheibe, Halle, Himmel, `src/stoff.js`: Anime-Schattierung, `src/schrift.js`: Schrift und Zähler
- `musik.py`: erzeugt Musik und Geräusche selbst, auf dieselben Zeiten wie die Szene (160 Schläge je Minute). Braucht numpy, scipy, soundfile und ffmpeg
- `glyphen.mjs`: holt die benutzten Buchstaben aus der Schrift „Dela Gothic One“ (SIL Open Font License 1.1). Braucht fonttools und brotli

Bauen: `npm install && npm run build`, Musik: `python3 musik.py`. 3D läuft mit [three.js](https://threejs.org) (MIT).
