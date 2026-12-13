#!/usr/bin/env bash
set -euo pipefail

{
  echo "### Android ${APP} ${VERSION}"
  echo ""
  echo "| Track | versionName | versionCode | Result |"
  echo "| --- | --- | --- | --- |"
  echo "| ${TRACK} | ${VERSION} | ${VERSION_CODE:-n/a} | ${OUTCOME} |"
} >> "${GITHUB_STEP_SUMMARY}"
