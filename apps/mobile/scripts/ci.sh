#!/usr/bin/env bash
# Compiles the iOS app for the Simulator. CI's `build-ios` job runs this, and it runs the same
# way on an Apple silicon Mac with Xcode 27. Nothing is signed, so it needs no Apple credentials.
#
#   CONFIGURATION=Release bash apps/mobile/scripts/ci.sh [extra xcodebuild arguments]
set -euo pipefail
cd "$(dirname "$0")/.."

# Release builds require an HTTPS origin. A compile check never contacts it.
export EXPO_PUBLIC_AUTH_ORIGIN="${EXPO_PUBLIC_AUTH_ORIGIN:-https://ci.pages.invalid}"
bun run prepare:native

# One architecture: a generic Simulator destination would otherwise also compile x86_64.
xcodebuild build \
  -project ios/Pages.xcodeproj \
  -scheme Pages \
  -configuration "${CONFIGURATION:-Debug}" \
  -destination "generic/platform=iOS Simulator" \
  -derivedDataPath .nitro/build \
  -clonedSourcePackagesDirPath .nitro/source-packages \
  ARCHS=arm64 \
  CODE_SIGNING_ALLOWED=NO \
  COMPILER_INDEX_STORE_ENABLE=NO \
  "$@"
