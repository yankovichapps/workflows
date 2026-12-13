#!/usr/bin/env bash
set -euo pipefail

MISSING=()
for NAME in GCP_WORKLOAD_IDENTITY_PROVIDER GCP_SHARED_PROJECT_ID \
  GCP_RELEASE_BOT_SERVICE_ACCOUNT SECRET_RELEASE_BOT_PRIVATE_KEY RELEASE_BOT_CLIENT_ID; do
  [[ -n "${!NAME}" ]] || MISSING+=("${NAME}")
done
if (( ${#MISSING[@]} > 0 )); then
  echo "::error::Missing repository variables: ${MISSING[*]} (set by the repository's infra repo)"
  exit 1
fi
