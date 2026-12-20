#!/usr/bin/env bash
# Nightly backup (cron, see the crontab line in docs/LOCAL-STATUS.md). Writes a live backup of the production database
# and media to $GARAGE_BACKUP_DIR, keeps the newest 30, and mirrors the gitignored private files (owner videos, cached
# photos and manuals, zips, scans, private-data) to $GARAGE_BACKUP_DIR/private. The mirror never deletes: a file removed
# here stays on the drive.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
dir=${GARAGE_BACKUP_DIR:-/mnt/homebase-drive/garage-backups}
mountpoint -q "$(dirname "$dir")" || { echo "$(date -Is) backup drive not mounted" >&2; exit 1; }
mkdir -p "$dir"
archive="$dir/garage-$(date -u +%Y-%m-%dT%H%M%SZ).tar.gz"
bash scripts/backup.sh "$archive"
ls -1t "$dir"/garage-*.tar.gz | tail -n +31 | xargs -r rm -f --
mkdir -p "$dir/private"
rsync -aH --relative local-videos private-data public/guide/local-guided public/guide/local-manuals \
  public/guide/local-video public/guide/local-wheel ./*.zip ./SCAN*.PDF "$dir/private/" || [[ $? == 23 ]]
echo "$(date -Is) ok $archive"
