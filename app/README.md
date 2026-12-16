# Currents

Mobile-first multilingual news feed. Articles come from curated public RSS feeds. Settings choose languages and shared topics. The feed mixes languages evenly and uses like, save, dislike, and read signals.

## Run on the web

```bash
cd app
npm install
npm run dev:api
```

In a second terminal:

```bash
npm run dev
```

The API listens on port 8787. Vite proxies `/api` to it.

## Content pipeline

- RSS registry: `data/feeds.json`
- Headline cleanup, URL canonicalization, language checks
- Topic labels from feed presets and title hints
- Top 3 keywords, refined with multilingual-e5-small when the model loads
- Near-duplicate stories hidden within 48 hours
- Feed page of 30 items, split evenly across selected languages

No NewsAPI key is required. YouTube videos are not shown.

## Android demo (Capacitor)

```bash
cd app
npm install
./scripts/build-android-demo.sh
adb install -r demo/currents-debug.apk
```

The checked-in APK is an older build. Rebuild after this pipeline change before installing on a phone.

### Notes

- Preferences and reactions persist in `localStorage`.
- Debug APK is unsigned for sideload demos only.
