#!/usr/bin/env bash
# Run an extra dev server against a fresh disposable database, for agent/UI review
# without touching garage_dev or the main dev server.
#   scripts/dev-isolated.sh <name> <port>      e.g. scripts/dev-isolated.sh ui 3031
# next dev rewrites next-env.d.ts and tsconfig.json for a custom distDir; this script
# restores both once the server is up and again on exit.
set -euo pipefail
cd "$(dirname "$0")/.."
name=${1:?Usage: scripts/dev-isolated.sh <name> <port>}; port=${2:?port}
[[ "$name" =~ ^[a-z][a-z0-9_]{0,30}$ ]] || { echo "Invalid name" >&2; exit 2; }
backup=$(mktemp -d)
cp next-env.d.ts tsconfig.json "$backup/"
restore(){ cp "$backup/next-env.d.ts" "$backup/tsconfig.json" . 2>/dev/null || true; }
trap restore EXIT
( for _ in $(seq 1 90); do sleep 2; curl -s -o /dev/null "http://127.0.0.1:$port/api/health/live" && break; done; sleep 3; restore ) &
export GARAGE_DIST_DIR=".next-$name" NEXT_TELEMETRY_DISABLED=1 GARAGE_WHEEL_DEMO=1
scripts/test-db.sh "dev_$name" node ./node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port "$port"
