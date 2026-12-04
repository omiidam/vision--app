# Book Vision 1 — The Glass Reader

A bilingual (English / فارسی) interactive reader for **Book Vision 1**, Lessons 1–4:

1. Saving Nature
2. Wonders of Creation
3. The Value of Knowledge
4. Travel in the Earth

The app includes a glassmorphism landing page, a lesson roadmap, a bilingual study-plan tree covering every lesson and section, a page-turning reader, bilingual text, tap-to-hear vocabulary, flashcards, glossaries, and a dedicated exam hall with 31 papers: seven skill papers per lesson, two midterms, and a final term. Study-plan progress, best scores, and unfinished papers are saved on the device.

## Repository layout

```
build.py                 # Builds the single-file web app
content/                 # Source lessons (HTML)
src/                     # Shell template, CSS, JS, lesson bridge
index.html               # Generated, self-contained web app
android/                 # Android WebView wrapper for the APK
.github/workflows/       # GitHub Actions APK build
```

## Web app

```bash
python3 build.py
python3 -m http.server 4173
# open http://127.0.0.1:4173/
```

`build.py` embeds every lesson as base64 into one `index.html`, so the result works from a static host or directly from disk.

## Android APK (built by GitHub Actions)

The APK is **not committed to the repository**. It is compiled on GitHub's runners by the workflow in `.github/workflows/android-apk.yml`.

### Download the latest APK

1. Open **Actions** in this repository.
2. Select **Build Android APK**.
3. Open the latest successful run.
4. Download the **book-vision-1-apk** artifact.
5. Unzip it to get `BookVision1-debug.apk` and install it on an Android device.

Android 7.0 (API 24) or newer is required.

### Build locally (optional)

Requirements: JDK 17 and Android SDK 34.

```bash
python3 build.py
cd android
./gradlew assembleDebug
# APK: app/build/outputs/apk/debug/app-debug.apk
```

The Gradle build automatically copies the generated root `index.html` into the APK assets, so there is only one source of truth.

## Android wrapper

The Android project is a minimal offline WebView shell:

- loads `file:///android_asset/index.html`
- keeps JavaScript and DOM storage enabled, so lesson progress and exam scores persist
- handles the Android back button by closing the reader/TOC first
- uses a dark window/status-bar theme and no action bar

The web application itself remains the single implementation shared by the browser and the APK.
