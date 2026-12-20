#!/usr/bin/env bash
set -euo pipefail
umask 077
archive=${1:?Usage: COMPOSE_PROJECT_NAME=garage-restored scripts/restore.sh /path/garage-backup.tar.gz}
# Restores into a fresh Compose project. While production runs, give it other ports, e.g.
#   GARAGE_PORT=8039 GARAGE_DB_PORT=55439 COMPOSE_PROJECT_NAME=garage-restored scripts/restore.sh <archive>
# scripts/restore-drill.sh does that, checks the result against production, and removes it.
: "${COMPOSE_PROJECT_NAME:?Set COMPOSE_PROJECT_NAME to an unused project name with fresh volumes}"
if [[ -n "$(docker compose ps -a -q)" || -n "$(docker volume ls -q --filter "label=com.docker.compose.project=$COMPOSE_PROJECT_NAME")" ]]; then
  echo "Restore requires a fresh Compose project and empty volumes." >&2
  exit 1
fi
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
for item in database.dump media.tar created.txt format.txt SHA256SUMS; do
  tar -xOzf "$archive" "$item" > "$stage/$item"
done
(cd "$stage" && sha256sum -c SHA256SUMS)
grep -qx 'homebase-garage-backup 1' "$stage/format.txt"
# Backups are private; reject unexpected media filenames and non-regular entries.
tar -tf "$stage/media.tar" | awk '
  $0 == "./" {next}
  $0 !~ /^\.\/[0-9a-f-]+\.(full|medium|thumb|pdf|report)$/ {bad=1}
  END {exit bad}
'
tar -tvf "$stage/media.tar" | awk 'substr($0,1,1)!="-" && $0 !~ / \.\/$/ {bad=1} END {exit bad}'
docker image inspect garage-app >/dev/null 2>&1 || docker compose build app >&2
docker compose up -d --wait db >&2
docker compose exec -T db pg_restore -U garage -d garage --no-owner --no-privileges --exit-on-error --single-transaction < "$stage/database.dump"
docker compose run --rm --no-deps -T --entrypoint tar app -C /app/media -xf - < "$stage/media.tar"
docker compose up -d --wait app
