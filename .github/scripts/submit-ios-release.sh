#!/usr/bin/env bash
set -euo pipefail

RUN_FASTLANE_IOS="$(dirname "$0")/run-fastlane-ios.sh"

if [[ "${SUBMIT}" != "true" ]]; then
  "${RUN_FASTLANE_IOS}" upload_texts "version:${VERSION}"
  exit 0
fi

ARGS=("version:${VERSION}")
if [[ -n "${BUILD_NUMBER}" ]]; then
  ARGS+=("build_number:${BUILD_NUMBER}")
fi
"${RUN_FASTLANE_IOS}" submit "${ARGS[@]}"
