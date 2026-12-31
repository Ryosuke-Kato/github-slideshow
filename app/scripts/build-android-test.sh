#!/usr/bin/env bash
# Build a sideload test APK. Version comes from android-version.json.
# Usage:
#   ./scripts/build-android-test.sh          # rebuild current version
#   ./scripts/build-android-test.sh --bump   # bump version, then build
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ -z "${ANDROID_HOME:-}" && -z "${ANDROID_SDK_ROOT:-}" ]]; then
  if [[ -d "$HOME/Android/Sdk" ]]; then
    export ANDROID_HOME="$HOME/Android/Sdk"
  else
    echo "Set ANDROID_HOME to your Android SDK path." >&2
    exit 1
  fi
fi

export ANDROID_HOME="${ANDROID_HOME:-$ANDROID_SDK_ROOT}"
echo "sdk.dir=$ANDROID_HOME" > android/local.properties

KEYSTORE_PATH="android/app/currents-test.keystore"
if [[ ! -f "$KEYSTORE_PATH" ]]; then
  echo "Missing $KEYSTORE_PATH. Place the sideload test keystore there before building." >&2
  exit 1
fi
if [[ -z "${CURRENTS_TEST_STORE_PASSWORD:-}" || -z "${CURRENTS_TEST_KEY_PASSWORD:-}" ]]; then
  if [[ ! -f android/keystore.properties ]]; then
    echo "Set CURRENTS_TEST_STORE_PASSWORD and CURRENTS_TEST_KEY_PASSWORD, or create android/keystore.properties." >&2
    exit 1
  fi
fi

if [[ "${1:-}" == "--bump" ]]; then
  echo "==> Bumping Android test version"
  node scripts/android-version.mjs bump
fi

read -r VERSION_NAME VERSION_CODE < <(node scripts/android-version.mjs print)
echo "==> Building Polyjournal Test ${VERSION_NAME}-test (${VERSION_CODE})"

npm run build
npx cap sync android
(
  cd android
  ./gradlew assembleDebug
)

OUT="android/app/build/outputs/apk/debug/app-debug.apk"
mkdir -p demo
VERSIONED="demo/currents-test-${VERSION_NAME}-${VERSION_CODE}.apk"
cp "$OUT" demo/currents-test.apk
cp "$OUT" "$VERSIONED"
# Keep the older demo filename working for existing install notes.
cp "$OUT" demo/currents-debug.apk

echo ""
echo "Test APK ready:"
ls -lh demo/currents-test.apk "$VERSIONED"
echo ""
echo "Install or update a phone:"
echo "  adb install -r demo/currents-test.apk"
echo "Package: com.polyjournal.news"
echo "versionName: ${VERSION_NAME}-test"
echo "versionCode: ${VERSION_CODE}"
