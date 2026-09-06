#!/bin/sh
# Selects the runtime environment config for this container.
#
# The image is built once; this script runs on every container start (the nginx
# image executes /docker-entrypoint.d/*.sh before starting nginx) and copies the
# profile matching $ENV over assets/config/env.js, which index.html loads before
# the app bundle.
#
# ENV is set by the Helm chart (--set env=dev). APP_ENV is accepted as an alias.
set -eu

HTML_DIR="${NIMBUZ_HTML_DIR:-/usr/share/nginx/html}"
CONFIG_DIR="$HTML_DIR/assets/config"

APP_ENV="${ENV:-${APP_ENV:-dev}}"
SOURCE="$CONFIG_DIR/env.$APP_ENV.js"

if [ ! -f "$SOURCE" ]; then
  echo "[nimbuz-env] FATAL: no runtime config for ENV='$APP_ENV' ($SOURCE not found)." >&2
  echo "[nimbuz-env] Available profiles:" >&2
  ls "$CONFIG_DIR" 2>/dev/null | sed 's/^/[nimbuz-env]   /' >&2
  exit 1
fi

cp "$SOURCE" "$CONFIG_DIR/env.js"
echo "[nimbuz-env] Serving with ENV='$APP_ENV' (from $(basename "$SOURCE"))."
