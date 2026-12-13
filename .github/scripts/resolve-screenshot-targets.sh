#!/usr/bin/env bash
set -euo pipefail

ROOT="$(node .release-tooling/scripts/release/app-root.mjs "${APP}")" || { echo "::error::Unknown app: ${APP}"; exit 1; }
ROOT="${ROOT#root=}"
case "${PLATFORMS}" in
  both) IOS=true; ANDROID=true ;;
  ios) IOS=true; ANDROID=false ;;
  android) IOS=false; ANDROID=true ;;
  *) echo "::error::platforms must be ios, android or both, not ${PLATFORMS}"; exit 1 ;;
esac

if [[ "${IOS}" == "true" ]]; then
  if [[ -z "${IOS_VERSION}" ]]; then
    TAG="$(git tag --list "${APP}@*" --sort=-v:refname | sed -n 1p)"
    [[ -n "${TAG}" ]] || { echo "::error::No ${APP}@<version> tag: set ios-version"; exit 1; }
    IOS_VERSION="${TAG#"${APP}"@}"
  fi
  [[ "${IOS_VERSION}" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "::error::Invalid ios-version: ${IOS_VERSION}"; exit 1; }
fi

{
  echo "ios=${IOS}"
  echo "android=${ANDROID}"
  echo "ios-version=${IOS_VERSION}"
  echo "root=${ROOT}"
} >> "${GITHUB_OUTPUT}"
