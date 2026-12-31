#!/usr/bin/env bash
# Build the web app and sync into the Capacitor iOS project for TestFlight.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> Installing npm deps"
npm install

echo "==> Building web assets (feed + videos + vite)"
npm run build

echo "==> Syncing Capacitor iOS"
npx cap sync ios

echo ""
echo "iOS project is ready at: $ROOT/ios/App"
echo "Next (on a Mac with Xcode + Apple Developer access):"
echo "  1. Open: npx cap open ios"
echo "  2. Select a Development Team for signing (bundle id: com.polyjournal.news)"
echo "  3. Product → Archive → Distribute App → App Store Connect → TestFlight"
echo "Or with Fastlane (from ios/App):"
echo "  bundle exec fastlane beta"
echo "  (needs APPLE_TEAM_ID + App Store Connect API key env vars)"
