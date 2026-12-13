#!/usr/bin/env bash
set -euo pipefail

APPS="$(pnpm exec nx show projects --projects "tag:${APP_TAG}" --json)"
echo "Apps: ${APPS}"
pnpm exec nx graph --file="${RUNNER_TEMP}/graph.json"
node .release-tooling/scripts/release/next-version.mjs \
  --apps "${APPS}" \
  --graph "${RUNNER_TEMP}/graph.json" \
  --head "${HEAD_SHA}" \
  --repository "${GITHUB_REPOSITORY}" \
  > "${RUNNER_TEMP}/versions.json"
cat "${RUNNER_TEMP}/versions.json"
