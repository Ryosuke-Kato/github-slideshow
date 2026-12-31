# Polyjournal Android test APK

Build a sideload **test** APK for phones and emulators. The binary is not committed.

Version is stored in `../android-version.json`. Bump it before each new test build so Android treats the APK as an update.

```bash
cd ..
npm run android:bump
npm run android:test
adb install -r demo/currents-test.apk
```

- Package id: `com.polyjournal.news`
- This package installs beside the older `com.currents.news` test app. Uninstall that older app if you want only one copy.
- Launcher name: Polyjournal Test
- Signed with a local sideload test keystore (not Play Store); the keystore and passwords are not committed
- Settings shows the installed test version on device
