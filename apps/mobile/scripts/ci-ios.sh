#!/usr/bin/env bash
# Compiles the iOS app for the Simulator. CircleCI's `build-ios` job runs this, and it runs the same
# way on an Apple silicon Mac with Xcode 27. Nothing is signed, so it needs no Apple credentials.
#
#   CONFIGURATION=Release bash apps/mobile/scripts/ci-ios.sh [extra xcodebuild arguments]
set -euo pipefail
cd "$(dirname "$0")/.."

# Release builds require an HTTPS origin. A compile check never contacts it.
export EXPO_PUBLIC_AUTH_ORIGIN="${EXPO_PUBLIC_AUTH_ORIGIN:-https://ci.pages.invalid}"
bun run prepare:native

# CircleCI's `with_tool_cache: {tool: xcode}` sets this to its compilation cache socket.
cache=()
if [[ -n "${COMPILATION_CACHE_REMOTE_SERVICE_PATH:-}" ]]; then
  cache=(
    "COMPILATION_CACHE_REMOTE_SERVICE_PATH=${COMPILATION_CACHE_REMOTE_SERVICE_PATH#unix://}"
    COMPILATION_CACHE_ENABLE_PLUGIN=YES
    COMPILATION_CACHE_ENABLE_INTEGRATED_QUERIES=YES
    COMPILATION_CACHE_ENABLE_DETACHED_KEY_QUERIES=YES
    SWIFT_ENABLE_COMPILE_CACHE=YES
    CLANG_ENABLE_COMPILE_CACHE=YES
    SWIFT_ENABLE_EXPLICIT_MODULES=YES
    SWIFT_USE_INTEGRATED_DRIVER=YES
    CLANG_ENABLE_MODULES=YES
  )
fi

# One architecture: a generic Simulator destination would otherwise also compile x86_64.
# The deployment target matches the app's. The Swift packages declare iOS 16 or 17 but use iOS 26
# APIs, and only a command-line setting reaches package targets.
xcodebuild build \
  -project native/ios/Pages.xcodeproj \
  -scheme Pages \
  -configuration "${CONFIGURATION:-Debug}" \
  -destination "generic/platform=iOS Simulator" \
  -derivedDataPath .nitro/build \
  -clonedSourcePackagesDirPath .nitro/source-packages \
  ARCHS=arm64 \
  IPHONEOS_DEPLOYMENT_TARGET=26.0 \
  CODE_SIGNING_ALLOWED=NO \
  COMPILER_INDEX_STORE_ENABLE=NO \
  ${cache[@]+"${cache[@]}"} \
  "$@"
