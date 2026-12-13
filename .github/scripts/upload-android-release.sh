#!/usr/bin/env bash
set -euo pipefail

KEYSTORE_JSON="$(gcloud secrets versions access latest --secret="${KEYSTORE_SECRET_ID}" --project="${GCP_PROJECT}")"
STORE_PASSWORD="$(jq -er .storePassword <<< "${KEYSTORE_JSON}")"
KEY_ALIAS="$(jq -er .keyAlias <<< "${KEYSTORE_JSON}")"
KEY_PASSWORD="$(jq -er .keyPassword <<< "${KEYSTORE_JSON}")"
echo "::add-mask::${STORE_PASSWORD}"
echo "::add-mask::${KEY_PASSWORD}"

KEYSTORE_PATH="${RUNNER_TEMP}/upload.keystore"
jq -er .keystore <<< "${KEYSTORE_JSON}" | base64 --decode > "${KEYSTORE_PATH}"
chmod 600 "${KEYSTORE_PATH}"
unset KEYSTORE_JSON

export ORG_GRADLE_PROJECT_ANDROID_UPLOAD_STORE_FILE="${KEYSTORE_PATH}"
export ORG_GRADLE_PROJECT_ANDROID_UPLOAD_STORE_PASSWORD="${STORE_PASSWORD}"
export ORG_GRADLE_PROJECT_ANDROID_UPLOAD_KEY_ALIAS="${KEY_ALIAS}"
export ORG_GRADLE_PROJECT_ANDROID_UPLOAD_KEY_PASSWORD="${KEY_PASSWORD}"

bundle exec fastlane android upload track:"${TRACK}"
