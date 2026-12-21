#!/usr/bin/env bash
# Build the production image, start it on a throwaway copy of the real database and media, and walk the whole
# journey for both cars (tests/journey.spec.ts). Production is only read. With --deploy, a passing run backs up
# production and starts the image that was just tested.
#   scripts/journey-check.sh            check only
#   scripts/journey-check.sh --deploy   check, then back up and deploy
#   scripts/journey-check.sh --serve    leave the test copy running on :8038 (for writing tests); --clean removes it
#   GARAGE_JOURNEY_SKIP_BUILD=1 ...     reuse the garage-app image already built
set -euo pipefail
cd "$(dirname "$0")/.."
deploy=0 serve=0
case ${1:-} in --deploy) deploy=1;; --serve) serve=1;; --clean) clean=1;; '') ;; *) echo "Unknown option $1" >&2; exit 2;; esac
source ~/.local/share/homebase-garage-tools/env.sh
password=$(grep -E '^POSTGRES_PASSWORD=' .env | cut -d= -f2-)
db=garage_journey_test volume=garage_media_journey container=garage-journey port=${GARAGE_JOURNEY_PORT:-8038}
psql=(docker exec -e PGPASSWORD="$password" -i garage-db-1 psql -q -U garage -v ON_ERROR_STOP=1)

cleanup(){
  docker rm -f "$container" >/dev/null 2>&1 || true
  "${psql[@]}" -d garage -c "DROP DATABASE IF EXISTS $db WITH (FORCE)" >/dev/null 2>&1 || true
  docker volume rm "$volume" >/dev/null 2>&1 || true
}
cleanup
[[ -n ${clean:-} ]] && exit 0
(( serve )) || trap cleanup EXIT

if [[ -z ${GARAGE_JOURNEY_SKIP_BUILD:-} ]]; then
  echo "Building the app image…"
  docker compose build app >/dev/null
fi

echo "Copying production into $db…"
"${psql[@]}" -d garage -c "CREATE DATABASE $db" >/dev/null
docker exec -e PGPASSWORD="$password" garage-db-1 pg_dump -U garage -d garage --no-owner | "${psql[@]}" -d "$db" >/dev/null
docker volume create "$volume" >/dev/null
docker run --rm -v garage_media:/from:ro -v "$volume":/to alpine sh -c 'cp -a /from/. /to/ && chown -R 1000:1000 /to'

# The image runs the pending migrations on start, so this also tries them on a copy of the real data.
docker run -d --name "$container" --network garage_default -p "127.0.0.1:$port:3000" \
  -e DATABASE_URL="postgres://garage:${password}@db:5432/$db" \
  -v "$volume":/app/media \
  -v "$PWD/public/guide/local-guided":/app/public/guide/local-guided:ro \
  -v "$PWD/public/guide/local-manuals":/app/public/guide/local-manuals:ro \
  -v "$PWD/public/guide/local-video":/app/public/guide/local-video:ro \
  -v "$PWD/public/guide/local-wheel":/app/public/guide/local-wheel:ro \
  garage-app >/dev/null
for _ in $(seq 1 60); do curl -sf -o /dev/null "http://127.0.0.1:$port/api/health/ready" && break; sleep 2; done
curl -sf -o /dev/null "http://127.0.0.1:$port/api/health/ready" || { docker logs --tail 40 "$container"; echo "The test copy did not start." >&2; exit 1; }

if (( serve )); then echo "Test copy running on http://127.0.0.1:$port (scripts/journey-check.sh --clean removes it)."; exit 0; fi
echo "Walking the journey…"
GARAGE_TEST_URL="http://127.0.0.1:$port" ./node_modules/.bin/playwright test tests/journey.spec.ts --reporter=line
echo "Journey passed."

if (( deploy )); then
  cleanup
  scripts/backup.sh "/mnt/homebase-drive/garage-backups/garage-pre-deploy-$(date -u +%Y-%m-%dT%H%M%SZ).tar.gz"
  docker compose up -d app
  for _ in $(seq 1 30); do curl -sf -o /dev/null --cacert ~/homebase-root-ca.crt https://garage.home.arpa && break; sleep 3; done
  curl -sf -o /dev/null --cacert ~/homebase-root-ca.crt https://garage.home.arpa && echo "Deployed." || { echo "Production did not answer after the deploy." >&2; exit 1; }
fi
