#!/usr/bin/env bash
set -euo pipefail
umask 077
archive=${1:?Usage: scripts/backup.sh /absolute/path/garage-backup.tar.gz}
if [[ -e "$archive" ]]; then echo "Choose a new backup filename." >&2; exit 1; fi
stage=$(mktemp -d)
restart=false
cleanup() {
  rm -rf "$stage"
  if [[ "$restart" == true ]]; then docker compose up -d app >&2; fi
}
trap cleanup EXIT
if [[ -n "$(docker compose ps --status running -q app)" ]]; then restart=true; fi
docker compose stop app >&2
docker compose exec -T db pg_dump -U garage -d garage --format=custom --no-owner --no-privileges > "$stage/database.dump"
docker compose run --rm --no-deps -T --entrypoint tar app -C /app/media -cf - . > "$stage/media.tar"
date -u '+%Y-%m-%dT%H:%M:%SZ' > "$stage/created.txt"
printf 'homebase-garage-backup 1\n' > "$stage/format.txt"
(cd "$stage" && sha256sum database.dump media.tar format.txt created.txt > SHA256SUMS)
temporary=$(mktemp "$(dirname "$archive")/.garage-backup.XXXXXXXX")
if tar -C "$stage" -czf "$temporary" database.dump media.tar created.txt format.txt SHA256SUMS; then
  mv -n "$temporary" "$archive"
else
  rm -f "$temporary"
  exit 1
fi
echo "Saved $archive"
