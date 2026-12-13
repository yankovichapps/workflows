#!/usr/bin/env bash
set -euo pipefail

if ! PRERELEASE="$(gh release view "${TAG}" --repo "${GITHUB_REPOSITORY}" --json isPrerelease --jq .isPrerelease)"; then
  echo "::error::No published release for ${TAG}"
  exit 1
fi
if [[ "${PRERELEASE}" == "true" ]]; then
  echo "${TAG} is a pre-release: the build stays in TestFlight, the store texts go into the App Store version." | tee -a "${GITHUB_STEP_SUMMARY}"
  echo "submit=false" >> "${GITHUB_OUTPUT}"
else
  echo "submit=true" >> "${GITHUB_OUTPUT}"
fi
