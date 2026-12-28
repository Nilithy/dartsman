# Dartsman

Darts-Trainings-App. Die App liegt in `public/`, Cloudflare deployt automatisch bei jedem Push auf `main`.


## iPhone-App

Der Ordner `iphone/` packt `public/` mit [Capacitor](https://capacitorjs.com) als iPhone-App ein.

- `iphone/ios/App`: Xcode-Projekt, Bundle-ID `de.dartsman.app`
- `iphone/server`: SQL und Edge Function `dartsman-apple` für Pro über Apples In-App-Kauf
- GitHub Action „iPhone-App testen“ baut die App und startet sie im Simulator
- GitHub Action „TestFlight“ lädt sie zu Apple hoch (braucht das Apple-Entwicklerkonto, siehe Kommentar in der Datei)

Auf einem Mac: `cd iphone && npm ci && npx cap sync ios && npx cap open ios` (Node 24, Xcode 26 oder neuer).
