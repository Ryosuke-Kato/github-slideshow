# Currents Android demo APK

`currents-debug.apk` is a **debug** build of Currents (`com.currents.news`) for sideloading onto Android devices or emulators.

```bash
adb install -r currents-debug.apk
```

Rebuild after UI changes:

```bash
cd ..
./scripts/build-android-demo.sh
```

Not signed for Play Store distribution.
