#!/usr/bin/env bash
set -euo pipefail

{
  echo "### iOS ${APP} ${VERSION}"
  echo ""
  echo "| Action | Build | Result |"
  echo "| --- | --- | --- |"
  if [[ "${SUBMIT}" == "true" ]]; then
    echo "| submit for review | ${BUILD_NUMBER:-newest of ${VERSION}} | ${OUTCOME} |"
  else
    echo "| store texts (pre-release) | n/a | ${OUTCOME} |"
  fi
} >> "${GITHUB_STEP_SUMMARY}"
