#!/usr/bin/env bash
set -euo pipefail

ROOT="$(node .release-tooling/scripts/release/app-root.mjs "${APP}")"
ROOT="${ROOT#root=}"
if [[ ! -d "${ROOT}/${PLATFORM}" ]]; then
  echo "::error::${ROOT}/${PLATFORM} not found: ${APP} is not an ${PLATFORM_NAME} app"
  exit 1
fi
echo "root=${ROOT}" >> "${GITHUB_OUTPUT}"
