#!/usr/bin/env bash
set -euo pipefail

TAG="${INPUT_TAG:-${PAYLOAD_TAG:-${EVENT_TAG}}}"
BUILD_NUMBER="${INPUT_BUILD_NUMBER:-${PAYLOAD_BUILD_NUMBER}}"
if [[ -n "${BUILD_NUMBER}" && ! "${BUILD_NUMBER}" =~ ^[1-9][0-9]*$ ]]; then
  echo "::error::Invalid build number: ${BUILD_NUMBER}"
  exit 1
fi
node .release-tooling/scripts/release/release-tag.mjs "${TAG}" >> "${GITHUB_OUTPUT}"
{
  echo "tag=${TAG}"
  echo "build-number=${BUILD_NUMBER}"
} >> "${GITHUB_OUTPUT}"
