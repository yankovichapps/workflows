#!/usr/bin/env bash
set -euo pipefail

if pnpm exec nx show project "${APP}" --json | jq -e '.targets["release-prepare"]' > /dev/null; then
  pnpm exec nx run "${APP}:release-prepare" --platform=android
else
  echo "${APP} has no release-prepare target, nothing to prepare"
fi
