# Dartsman

Darts-Trainings-App. Die App liegt in `public/`, Cloudflare deployt automatisch bei jedem Push auf `main`.


## iPhone-App

Der Ordner `iphone/` packt `public/` mit [Capacitor](https://capacitorjs.com) als iPhone-App ein.

- `iphone/ios/App`: Xcode-Projekt, Bundle-ID `de.dartsman.app`
- `iphone/server`: SQL und Edge Function `dartsman-apple` für Pro über Apples In-App-Kauf
- GitHub Action „iPhone-App testen“ baut die App und startet sie im Simulator
- GitHub Action „TestFlight“ lädt sie zu Apple hoch (braucht das Apple-Entwicklerkonto, siehe Kommentar in der Datei)

Auf einem Mac: `cd iphone && npm ci && npx cap sync ios && npx cap open ios` (Node 24, Xcode 26 oder neuer).

## Android-App

Der Ordner `android/` packt `public/` genauso als Android-App für Google Play ein.

- `android/android`: Gradle-Projekt, Paketname `de.dartsman.app`. `DartsmanPlugin.java` übernimmt Teilen, Bilder speichern und Display anlassen
- `android/server`: SQL und Edge Function `dartsman-google` für Pro über Google Play. Braucht das Geheimnis `GOOGLE_PLAY_KEY` (JSON eines Google-Dienstkontos)
- Abo in der Play Console: `dartsman_pro` mit den Basis-Abos `month` und `year`
- GitHub Action „Android-App bauen und testen“ baut die App, startet sie im Emulator und legt die AAB für den Play Store ab. Die AAB ist nicht unterschrieben, der Schlüssel liegt nicht im Repository

Mit Android Studio: `cd android && npm ci && npx cap sync android && npx cap open android` (Node 24, JDK 21).
