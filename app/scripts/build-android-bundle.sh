#!/usr/bin/env bash
# Build a signed Android App Bundle for Google Play.
# Version comes from android-version.json. The Play upload key stays local.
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

KEYSTORE_PATH="android/app/polyjournal-upload.keystore"
if [[ ! -f "$KEYSTORE_PATH" ]]; then
  echo "Missing $KEYSTORE_PATH. Create the Play upload keystore before building." >&2
  exit 1
fi
if [[ -z "${POLYJOURNAL_UPLOAD_STORE_PASSWORD:-}" || -z "${POLYJOURNAL_UPLOAD_KEY_PASSWORD:-}" ]]; then
  if [[ ! -f android/upload-keystore.properties ]]; then
    echo "Set POLYJOURNAL_UPLOAD_STORE_PASSWORD and POLYJOURNAL_UPLOAD_KEY_PASSWORD, or create android/upload-keystore.properties." >&2
    exit 1
  fi
fi

read -r VERSION_NAME VERSION_CODE < <(node scripts/android-version.mjs print)
echo "==> Building Polyjournal ${VERSION_NAME} (${VERSION_CODE}) for Google Play"

npm run build
npx cap sync android
(
  cd android
  ./gradlew bundleRelease
)

OUT="android/app/build/outputs/bundle/release/app-release.aab"
mkdir -p demo
VERSIONED="demo/polyjournal-${VERSION_NAME}-${VERSION_CODE}.aab"
cp "$OUT" demo/polyjournal-release.aab
cp "$OUT" "$VERSIONED"

echo ""
echo "Play bundle ready:"
ls -lh demo/polyjournal-release.aab "$VERSIONED"
echo ""
echo "Package: com.polyjournal.news"
echo "versionName: ${VERSION_NAME}"
echo "versionCode: ${VERSION_CODE}"
