#!/usr/bin/env bash
# Replace the dev database (garage_dev) and dev media volume with a copy of production. Production is only read.
#   scripts/dev-db.sh            (scripts/dev-local.sh runs it once when garage_dev doesn't exist yet)
set -euo pipefail
cd "$(dirname "$0")/.."
password=$(grep -E '^POSTGRES_PASSWORD=' .env | cut -d= -f2-)
psql=(docker exec -e PGPASSWORD="$password" -i garage-db-1 psql -q -U garage -v ON_ERROR_STOP=1)
"${psql[@]}" -d garage -c "DROP DATABASE IF EXISTS garage_dev WITH (FORCE)" -c "CREATE DATABASE garage_dev" >/dev/null
docker exec -e PGPASSWORD="$password" garage-db-1 pg_dump -U garage -d garage --no-owner | "${psql[@]}" -d garage_dev >/dev/null
docker volume create garage_media_dev >/dev/null
docker run --rm -v garage_media:/from:ro -v garage_media_dev:/to alpine sh -c 'rm -rf /to/* && cp -a /from/. /to/ && chown -R 1000:1000 /to'
echo "garage_dev and garage_media_dev now copy production."
