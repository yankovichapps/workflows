#!/usr/bin/env bash
set -euo pipefail

API_KEY_JSON="$(gcloud secrets versions access latest --secret="${API_KEY_SECRET_ID}" --project="${GCP_PROJECT}")"
API_KEY_CONTENT="$(jq -er .key <<< "${API_KEY_JSON}")"
if [[ "${API_KEY_CONTENT}" == *$'\n'* ]]; then
  echo "::error::'key' in ${API_KEY_SECRET_ID} must be the .p8 file as single-line base64"
  exit 1
fi
echo "::add-mask::${API_KEY_CONTENT}"

APP_STORE_CONNECT_API_KEY_ID="$(jq -er .keyId <<< "${API_KEY_JSON}")"
APP_STORE_CONNECT_API_KEY_ISSUER_ID="$(jq -er .issuerId <<< "${API_KEY_JSON}")"
export APP_STORE_CONNECT_API_KEY_ID APP_STORE_CONNECT_API_KEY_ISSUER_ID
export APP_STORE_CONNECT_API_KEY_KEY="${API_KEY_CONTENT}"
unset API_KEY_JSON

bundle exec fastlane ios "$@"
