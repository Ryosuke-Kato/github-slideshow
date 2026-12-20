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

The demo APK is built locally and is not committed. Rebuild before installing on a phone.

## iOS / TestFlight (Capacitor)

Bundle id: `com.currents.news` · Display name: Currents

This repo includes the Capacitor `ios/` project. **Archiving and TestFlight upload require a Mac with Xcode** and an Apple Developer Program membership (not available on the Linux Cloud Agent).

### Prepare on any machine

```bash
cd app
npm run ios:prepare
```

### Upload from a Mac

1. Create the app in [App Store Connect](https://appstoreconnect.apple.com) with bundle id `com.currents.news` if it does not exist.
2. Open Xcode: `npm run ios:open`
3. Signing & Capabilities → select your Team (automatic signing is fine for TestFlight).
4. Product → Archive → Distribute App → App Store Connect → upload.
5. In App Store Connect → TestFlight, wait for processing, then add internal/external testers.

### Fastlane (optional)

From `app/ios/App` on a Mac, with an [App Store Connect API key](https://developer.apple.com/documentation/appstoreconnectapi/creating_api_keys_for_app_store_connect_api):

```bash
export APPLE_TEAM_ID=…
export APP_STORE_CONNECT_API_KEY_ID=…
export APP_STORE_CONNECT_ISSUER_ID=…
export APP_STORE_CONNECT_API_KEY_CONTENT="$(cat AuthKey_….p8)"
bundle exec fastlane beta
```

Or run the **iOS TestFlight** GitHub Action (`workflow_dispatch`) after adding those values as repository Actions secrets.

### Notes

- Preferences and reactions persist in `localStorage`.
- Debug APK is unsigned for sideload demos only.
- `ITSAppUsesNonExemptEncryption` is set to false for TestFlight export compliance.
