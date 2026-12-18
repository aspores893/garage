#!/usr/bin/env bash
# Recreate a disposable integration-test database on the garage stack's Postgres (published on loopback by
# compose.yaml) and run a command against it. Never targets the app or dev database.
#   scripts/test-db.sh <name> [command...]     e.g. scripts/test-db.sh plan node --import tsx --test tests/planning.integration.ts
set -euo pipefail
cd "$(dirname "$0")/.."
name=${1:?Usage: scripts/test-db.sh <name> [command...]}; shift
[[ "$name" =~ ^[a-z][a-z0-9_]{0,30}$ ]] || { echo "Invalid name: $name" >&2; exit 2; }
db="garage_${name}_test"
password=$(grep -E '^POSTGRES_PASSWORD=' .env | cut -d= -f2-)
port=${GARAGE_DB_PORT:-55432}
container=garage-db-1
docker exec -e PGPASSWORD="$password" "$container" psql -q -U garage -d garage -v ON_ERROR_STOP=1 \
  -c "DROP DATABASE IF EXISTS $db WITH (FORCE)" -c "CREATE DATABASE $db" >/dev/null
export DATABASE_URL="postgres://garage:${password}@127.0.0.1:${port}/${db}"
export GARAGE_MEDIA_DIR
GARAGE_MEDIA_DIR=$(mktemp -d "${TMPDIR:-/tmp}/garage-${name}-media.XXXXXX")
export PATH=$HOME/.local/share/homebase-garage-tools/node/bin:$PATH
node scripts/migrate.mjs >/dev/null
if [[ $# -gt 0 ]]; then exec "$@"; fi
echo "DATABASE_URL=$DATABASE_URL"
echo "GARAGE_MEDIA_DIR=$GARAGE_MEDIA_DIR"
