#!/usr/bin/env bash
set -euo pipefail

adb install -r /tmp/app.apk

if [ "$APP_ID" = "all" ]; then
  maestro test mobile/maestro/flows/*-smoke.yaml --format junit --output maestro-junit.xml
else
  maestro test "mobile/maestro/flows/${APP_ID}-smoke.yaml" --format junit --output maestro-junit.xml
  if [ "${INCLUDE_MODULE:-false}" = "true" ]; then
    for f in mobile/maestro/flows/${APP_ID}-*.yaml; do
      [ "$f" = "mobile/maestro/flows/${APP_ID}-smoke.yaml" ] && continue
      maestro test "$f"
    done
  fi
fi
