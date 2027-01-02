# Polyjournal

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

## Chrome extension

Setting includes a download for **Polyjournal Save**. Unzip it and load the `polyjournal-save` folder in Chrome. You can also load `chrome-extension/` unpacked. Select text on a webpage, right-click, and choose **Save to Polyjournal**. Open Polyjournal to see the text in Saved phrases. Details are in `chrome-extension/README.md`.

## Content pipeline

- RSS registry: `data/feeds.json`
- Headline cleanup, URL canonicalization, language checks
- Topic labels from feed presets and title hints
- Top 3 keywords, refined with multilingual-e5-small when the model loads
- Near-duplicate stories hidden within 48 hours
- Feed page of 30 items, split evenly across selected languages

No NewsAPI key is required. YouTube videos are not shown.

## Android test build (Capacitor)

Sideload APK for device testing and quick fixes. Version lives in one file: `android-version.json`.

```bash
cd app
npm install
npm run android:bump          # optional: raise versionCode and patch versionName
npm run android:test          # or: npm run android:test -- --bump
adb install -r demo/currents-test.apk
```

The launcher name is **Polyjournal Test**. `versionCode` must increase for Android to accept an update. The APK is signed with a local sideload test keystore at `android/app/currents-test.keystore` (not Play Store). The keystore, its passwords, and APK binaries are not committed. Put the passwords in `android/keystore.properties` or in `CURRENTS_TEST_STORE_PASSWORD` and `CURRENTS_TEST_KEY_PASSWORD`.

Google Play needs an Android App Bundle. Build the current version with `npm run android:bundle`. The release bundle uses the launcher name **Polyjournal** and is signed with the local upload keystore at `android/app/polyjournal-upload.keystore`. That keystore, its passwords in `android/upload-keystore.properties`, and the `.aab` files are not committed. Keep the upload key: later Play uploads must be signed with the same key.

GitHub Actions → **Android test APK** builds the current version and uploads `currents-test.apk` as a workflow artifact. That workflow reads `CURRENTS_TEST_KEYSTORE_BASE64`, `CURRENTS_TEST_STORE_PASSWORD`, and `CURRENTS_TEST_KEY_PASSWORD` from repository secrets.

## iOS / TestFlight (Capacitor)

Bundle id: `com.polyjournal.news` · Display name: Polyjournal

This repo includes the Capacitor `ios/` project. **Archiving and TestFlight upload require a Mac with Xcode** and an Apple Developer Program membership (not available on the Linux Cloud Agent).

### Prepare on any machine

```bash
cd app
npm run ios:prepare
```

### Upload from a Mac

1. Create the app in [App Store Connect](https://appstoreconnect.apple.com) with bundle id `com.polyjournal.news` if it does not exist.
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
- Android test APKs are signed with the shared sideload test key, not a Play Store key.
- `ITSAppUsesNonExemptEncryption` is set to false for TestFlight export compliance.
