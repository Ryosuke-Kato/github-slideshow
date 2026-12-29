# Polyjournal — multilingual news feed

This repository contains **Polyjournal**, a mobile-first news feed app under [`app/`](./app).

- **Feed** — ranks sample news articles and YouTube videos from your languages, topics, and like / save / dislike history
- **Settings** — common topics (all languages) + per-language topics, with multi-select language tags
- **Saved** — items marked save-to-read
- **Android demo** — Capacitor wrapper with a sideloadable debug APK

## Web

```bash
cd app
npm install
npm run dev
```

## Android demo

```bash
cd app
npm install
./scripts/build-android-demo.sh
adb install -r demo/currents-debug.apk
```

A prebuilt debug APK is also committed at [`app/demo/currents-debug.apk`](./app/demo/currents-debug.apk) for quick sideloading.
