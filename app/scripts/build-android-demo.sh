#!/usr/bin/env bash
# Build a debug APK for device demos (requires Android SDK + JDK 17+).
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

npm run build
npx cap sync android
(
  cd android
  ./gradlew assembleDebug
)

OUT="android/app/build/outputs/apk/debug/app-debug.apk"
mkdir -p demo
cp "$OUT" demo/currents-debug.apk
echo "Demo APK ready: $ROOT/demo/currents-debug.apk"
ls -lh demo/currents-debug.apk
