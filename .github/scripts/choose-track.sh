#!/usr/bin/env bash
set -euo pipefail

if [[ -n "${INPUT_TRACK}" ]]; then
  TRACK="${INPUT_TRACK}"
elif [[ "${PRERELEASE}" == "true" ]]; then
  TRACK=internal
elif [[ "${PRERELEASE}" == "false" ]]; then
  TRACK=production
else
  echo "::error::No track input and no release event to derive it from"
  exit 1
fi
echo "track=${TRACK}" >> "${GITHUB_OUTPUT}"
