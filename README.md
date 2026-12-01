# Homebase Garage

Homebase Garage is a private, mobile-first maintenance companion for these two U.S. vehicles:

- 2021 Toyota Camry Hybrid LE, 2.5L hybrid, FWD/eCVT
- 2021 Honda CR-V, 1.5L gasoline turbo, AWD/CVT

Homebase Garage runs on the private Homebase network without sign-in. Next.js, TypeScript and MUI provide the interface. PostgreSQL stores maintenance data. A persistent volume holds uploaded photos and frozen PDF revisions.

## Checkpoint 02

Choose a car to see due work, findings and the next action. Start a first inspection or log a known service receipt to establish history. Confirm the odometer when a current reading is available.

- **Plan service** decodes a Honda Maintenance Minder code or builds a Toyota service plan from mileage, time, operating conditions and history. The preparation list combines tools and quantities with stock already on hand.
- **Rotate tires** uses the installed tire set and shared garage equipment. The map shows each original corner, its destination and movement state. A paused rotation returns to the same wheel.
- **Garage Mode** puts component diagrams, readings and condition guidance beside the active inspection. A second wheel opens with its own blank observations and can reopen the method. Photographs and findings stay with the component.
- **History** connects findings to repairs, records costs and keeps previous report revisions. Printable inspections identify the individual positions checked, their readings and the positions still uninspected.

See the [checkpoint review](docs/CHECKPOINT.md), [before-and-after editing decisions](docs/CONTENT-DESIGN.md) and [sample inspection report](evidence/sample-multipoint-inspection.pdf).

## Start on Homebase

Run from the directory containing the ZIP:

```bash
unzip homebase-garage-checkpoint-02.zip
cd homebase-garage
umask 077
cp .env.example .env
sed -i "s/^POSTGRES_PASSWORD=$/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" .env
docker compose up -d --build --wait
docker compose ps
curl --fail http://127.0.0.1:8030/api/health/ready
```

Use [docs/nginx.conf](docs/nginx.conf) with your local certificate and DNS record, then visit `https://garage.home.arpa`. HTTPS is needed for browser camera capture and screen wake lock on supporting phones. The application binds to loopback by default and PostgreSQL publishes no host port. If Nginx runs in Docker, attach it to the private app network and change the upstream accordingly.

Do not expose the app through a public listener or tunnel. There is deliberately no authentication, account screen, origin enforcement or multi-user permission layer.

## Upgrade without losing data

Migration `003_setup.sql` adds an append-only table for vehicle setup and shared equipment. Existing service records, procedure snapshots and media stay in their current tables and volumes.

1. Create and verify a backup.
2. Keep the existing `.env`, Compose project name and volumes.
3. Replace the source files with this release.
4. Run `docker compose up -d --build --wait`.
5. Open both vehicles, an old photo and an old report before removing the previous release directory.

For a rollback, restore the pre-upgrade backup with the previous release into a separate Compose project and verify it before switching the proxy.

Never run `docker compose down -v` against the live installation unless you intend to delete its database and media volumes.

## Backup and restore

```bash
mkdir -p backups
./scripts/backup.sh "$PWD/backups/garage-$(date +%F-%H%M).tar.gz"

# Restore into a separate project and port first.
COMPOSE_PROJECT_NAME=garage-restore GARAGE_PORT=8031 \
  ./scripts/restore.sh "$PWD/backups/YOUR-BACKUP.tar.gz"
curl --fail http://127.0.0.1:8031/api/health/ready
```

The backup pauses the app, stores a PostgreSQL custom-format dump, archives the media volume and records checksums. The archive is private vehicle data. Keep the original `.env` separately; it is intentionally excluded.

Useful operations:

```bash
docker compose logs --tail 150 app db
docker compose restart app
docker compose stop
docker compose up -d --wait
```

## Local development and verification

Use Node 24 and pnpm 11.25.0 with a disposable PostgreSQL database.

```bash
pnpm install --frozen-lockfile
pnpm migrate
pnpm lint
pnpm typecheck
pnpm test
NEXT_TELEMETRY_DISABLED=1 pnpm build
pnpm dev
```

Run browser tests against a disposable instance:

```bash
GARAGE_TEST_URL=http://127.0.0.1:3000 pnpm test:e2e
```

`GARAGE_CHROMIUM` can point to an installed Chromium binary. Tests create synthetic records and screenshots. JPEG, PNG and WebP uploads are supported; convert HEIC to JPEG before upload.

## Evidence and boundaries

- [Research and heuristic evaluation](docs/GARAGE-UX.md)
- [Checkpoint changes and review priorities](docs/CHECKPOINT.md)
- [Original project handoff](docs/ORIGINAL-HANDOFF.md) and [continuation brief](docs/CHECKPOINT-BRIEF.md)
- [Research-to-design decision register](docs/DESIGN-DECISIONS.md)
- [Automotive sources and procedure boundaries](docs/AUTOMOTIVE.md)
- [Image coverage and licensing](docs/IMAGE-COVERAGE.md)
- [Before/after usability measurements](docs/USABILITY.md)
- [Requirements traceability](docs/TRACEABILITY.md)
- [Verification report](docs/VERIFICATION.md)
- [Architecture and content authoring](docs/ARCHITECTURE.md)

The bundled guidance is not a substitute for exact factory service information where the interface says **Factory procedure needed**. VIN/build-specific parts, lifting/support points, brake service limits and several fluid level/bleed procedures still require Toyota TIS, Honda Service Information or another licensed source. Those boundaries are itemized rather than replaced with generic values.
