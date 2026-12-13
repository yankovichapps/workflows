#!/usr/bin/env bash
set -euo pipefail

case "${ACTION}" in
  promote) MESSAGE="Promoted the tested internal release of ${TAG} to production." ;;
  done) MESSAGE="Production already has ${TAG}, nothing to do." ;;
  *) MESSAGE="No internal release of ${TAG}: building it for production." ;;
esac
echo "### Android ${TAG}: ${MESSAGE}" >> "${GITHUB_STEP_SUMMARY}"
