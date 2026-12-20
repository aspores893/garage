#!/usr/bin/env bash
# Restore drill: restore a backup into a throwaway Compose project on other ports, compare it with production (row counts
# per table, media files), check the restored app answers, then remove the project and its volumes. Production is only read.
#   scripts/restore-drill.sh [archive]      (default: the newest backup in $GARAGE_BACKUP_DIR)
set -euo pipefail
cd "$(dirname "$0")/.."
dir=${GARAGE_BACKUP_DIR:-/mnt/homebase-drive/garage-backups}
archive=${1:-$(ls -1t "$dir"/garage-*.tar.gz | head -1)}
project=garage-restore-drill
export GARAGE_PORT=8039 GARAGE_DB_PORT=55439
drill() { COMPOSE_PROJECT_NAME=$project docker compose "$@"; }
cleanup() { drill down -v --remove-orphans >/dev/null 2>&1 || true; }
trap cleanup EXIT
cleanup
COMPOSE_PROJECT_NAME=$project bash scripts/restore.sh "$archive"
counts() { # $1 = compose project
  COMPOSE_PROJECT_NAME=$1 docker compose exec -T db psql -U garage -d garage -tA -c \
    "select string_agg(t, ' ' order by t) from (select format('%s=%s', table_name,
       (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I', table_name), false, true, '')))[1]::text) t
     from information_schema.tables where table_schema='public' and table_type='BASE TABLE') x"
}
restored=$(counts $project); live=$(counts garage)
echo "restored: $restored"
echo "live:     $live"
media() { COMPOSE_PROJECT_NAME=$1 docker compose exec -T app sh -c 'cd /app/media && find . -type f | sort | xargs -r sha256sum' ; }
mr=$(media $project | sha256sum); ml=$(media garage | sha256sum)
code=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8039/api/health/ready)
echo "restored app /api/health/ready: $code"
[[ "$code" == 200 ]] || { echo "FAIL: restored app not ready" >&2; exit 1; }
[[ "$mr" == "$ml" ]] && echo "media: identical" || echo "media: differs from production (expected if photos were added since the backup)"
[[ "$restored" == "$live" ]] && echo "PASS: every table matches production" || echo "CHECK: counts differ (expected if anything was saved since the backup)"
