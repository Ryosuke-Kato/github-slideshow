# Currents Android demo APK

Build a **debug** APK locally for sideloading onto Android devices or emulators. The binary is not committed (it goes stale quickly and should not ship with the web app).

```bash
cd ..
./scripts/build-android-demo.sh
adb install -r demo/currents-debug.apk
```

Package id: `com.currents.news`. Not signed for Play Store distribution.
