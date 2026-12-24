#!/usr/bin/env bash
# Compatibility wrapper: the Android demo build is the versioned test APK.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
exec bash "$ROOT/scripts/build-android-test.sh" "$@"
