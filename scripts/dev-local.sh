#!/usr/bin/env bash
# Run the dev server (next dev, hot reload from the source) on http://127.0.0.1:${GARAGE_DEV_PORT:-8031}, against its own
# database (garage_dev) and media volume; production keeps running on ${GARAGE_PORT:-8030}. Extra arguments go to
# `docker compose up`, e.g. scripts/dev-local.sh --build after a dependency change (remove garage_node_modules first).
# Stop it with: docker compose --profile dev stop dev
set -euo pipefail
cd "$(dirname "$0")/.."
[[ -s .env ]] || { echo "Missing .env (POSTGRES_PASSWORD)" >&2; exit 2; }
docker compose up -d --wait db
password=$(grep -E '^POSTGRES_PASSWORD=' .env | cut -d= -f2-)
exists=$(docker exec -e PGPASSWORD="$password" garage-db-1 psql -tA -U garage -d garage -c "SELECT 1 FROM pg_database WHERE datname='garage_dev'")
[[ "$exists" == 1 ]] || scripts/dev-db.sh
docker compose --profile dev up -d --wait --wait-timeout 180 "$@" dev
port=$(grep -E '^GARAGE_DEV_PORT=' .env | cut -d= -f2- || true)
echo "Dev server: http://127.0.0.1:${port:-8031}"
echo "Logs: docker compose --profile dev logs -f dev"
