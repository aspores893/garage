#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p private-media/dev
secret=private-media/dev/.db-password
if [[ ! -s "$secret" ]]; then openssl rand -hex 24 > "$secret"; fi
export GARAGE_DEV_PASSWORD
GARAGE_DEV_PASSWORD=$(<"$secret")
export GARAGE_DEV_DB_PORT=${GARAGE_DEV_DB_PORT:-55432}
docker compose --env-file /dev/null -f compose.dev.yaml up -d --wait --wait-timeout 50 db
export DATABASE_URL="postgres://garage_dev:${GARAGE_DEV_PASSWORD}@127.0.0.1:${GARAGE_DEV_DB_PORT}/garage_dev"
export GARAGE_MEDIA_DIR="$PWD/private-media/dev"
export NEXT_TELEMETRY_DISABLED=1
export GARAGE_WHEEL_DEMO=1
node scripts/migrate.mjs
exec node ./node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port "${GARAGE_DEV_PORT:-3030}"
