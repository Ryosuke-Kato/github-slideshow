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

### Live news (NewsAPI.org developer plan)

1. Create a free developer key at [newsapi.org/register](https://newsapi.org/register) (100 requests/day).
2. In the app: **Settings** → paste the key → **Save** (or **Refresh feed**).
3. The key is stored only on-device in `localStorage` (never committed).
4. Without a key, Currents uses the sample corpus. YouTube cards stay sample either way.

**Quota-friendly behavior:** one request per supported language (en/fr/zh/es), topic OR-query, 15‑minute on-device cache. Japanese is not supported by NewsAPI.org’s language filter.

### Notes

- Preferences and reactions persist in `localStorage` (WebView).
- Debug APK is unsigned for sideload demos only — not Play Store ready.
