# Currents

Mobile-first multilingual news feed. Settings let you pick **common topics** (all languages) and **per-language topics**, plus languages. The feed ranks sample news articles and YouTube videos from those preferences plus like / save / dislike history.

## Run on the web

```bash
cd app
npm install
npm run dev
```

## Android demo (Capacitor)

The same UI is wrapped with [Capacitor](https://capacitorjs.com/) as a native Android app (`com.currents.news`).

### Quick demo APK

A debug APK is produced by:

```bash
cd app
npm install
./scripts/build-android-demo.sh
# → demo/currents-debug.apk
```

Install on a device/emulator (USB debugging on):

```bash
adb install -r demo/currents-debug.apk
```

Or open the project in Android Studio:

```bash
npm run android:open
```

### Requirements

- Node.js 20+ (22 recommended)
- JDK 17+
- Android SDK (platform 36 / build-tools) with `ANDROID_HOME` set

### Notes

- Preferences and reactions persist in `localStorage` (WebView).
- Content is sample data (stands in for live news / YouTube APIs).
- Debug APK is unsigned for sideload demos only — not Play Store ready.
