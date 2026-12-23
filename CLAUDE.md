# Homebase Garage — permanent guidance

@AGENTS.md

## Product identity

Private, self-hosted maintenance app for two real vehicles: 2021 Toyota Camry Hybrid LE (US, A25A-FXS, FWD) and 2021 Honda CR-V (US, 1.5T gas, AWD, CVT, trim unknown). The owner is a web developer and a maintenance beginner.

Two equally important purposes, integrated: (1) maintenance planning, tracking, history, inventory and reporting; (2) personalized, illustrated, interactive guidance. It is neither a generic tracker nor a set of service manuals, and it must stay useful once walkthroughs are no longer needed.

The central experience is the journey: **select vehicle → confirm odometer (and Honda Minder code / oil life) → determine needs → select operations → consolidated preparation → guided or unguided work → record results → history and recalculated recommendations.** Browsing the procedure library is secondary. Completed modules (tires, wheel area, rotation) are parts of this journey, not the product's focus.

Full direction: [docs/PRODUCT-DIRECTION.md](docs/PRODUCT-DIRECTION.md). It overrides earlier milestone briefs where they conflict.

## Authoritative documents

| Topic | File |
|---|---|
| Current product direction and acceptance scenarios | `docs/PRODUCT-DIRECTION.md` |
| Full functional scope, acceptance matrix | `docs/ORIGINAL-HANDOFF.md` |
| Implementation queue, status, verification log | `docs/LOCAL-STATUS.md` (read first when resuming) |
| Research authority map and known gaps | `docs/IMPLEMENTATION-HANDOFF.md` |
| UI and content standard | `docs/CODEX-PRODUCT-STANDARD.md` |
| Owner-facing writing and editorial acceptance | `docs/EDITORIAL_STYLE_GUIDE.md` |
| Architecture and content authoring | `docs/ARCHITECTURE.md` |
| Mechanical knowledge | `research/automotive/` (schedules in `maintenance/`, procedures, specifications, inspections, `coverage/verification-ledger.json`, `unresolved.md`) |
| Photo references | `research/photography/` (start with `practical/visual-readiness.json`, `recommended-primary-photographs.json`, `handoff/CODEX-PRACTICAL-INTEGRATION.md`) |

Do not copy research into this file or re-run research or audits. Verify a specific fact only when an implementation, safety concern or discrepancy needs it.

## The deciding test: no harder than googling it

The owner's words: "if this is too difficult to use or overwhelming I'll just google it … it can be just as long as googling it with the added benefit of diagrams and the ability to take pictures for docs and write notes." A task may take about as much effort as looking it up, but never more, and never feel overwhelming. The payoff is vehicle-specific diagrams, reference photos, photo documentation and notes. Keep those prominent and frictionless in each step. Keep the data model rigorous, but on screen show one obvious next action and a short "do now" list. Put secondary information (coming up, can't tell from records, conditional, optional, provenance, confidence) one tap away. Use defaults instead of questions.

Scope (owner): "this is literally for common/scheduled/minder maintenance. it doesn't need to be a comprehensive manual." Guidance covers what the Toyota schedule and Honda Minder realistically call for. Shop-only services are tracked and explained, not walked through.

## Non-negotiables

- Never invent intervals, torque, quantities, limits, lifting arrangements or results. Unknown history stays unknown. Never derive a Honda Minder code from mileage.
- Never record an inspection as passed because a step was viewed or skipped. Deferred/skipped required work stays due.
- **Owner decision (2026-12-03): no execution gates.** The owner verifies their own lifting setup and decides what to do themselves; nothing is hidden or blocked for safety and no mechanic or technician confirmation is ever required. Every routine job the research describes is offered as a guided walkthrough. Safety content (support setup, lift points, chocks, hybrid power state, stop conditions) appears *inside* the steps where it helps, as concise step content, never as banners, blockers or "record instead" fallbacks. No common-sense reminders such as level ground or the driveway (owner, 2026-12-06). Shop is a choice, not a requirement. Recording without a walkthrough stays available.
- **Owner decision (2026-12-06): videos define procedure, the manufacturer defines numbers.** Guided steps follow the owner-listed videos in `docs/STEP-VIDEO-PLAN.md` for order, method, tools and setup. Torque, quantities, intervals and fluid specs stay manufacturer values on screen. Each screen has one Watch button that plays that screen's clips, cut with the context before and after each verified part, with a "Full video" link to the source at the same moment; no snapping or automatic jumps; chapters, one per checklist line, split the bar and open as a list from the chapter name on the video (owner asked "chapters?"); nothing is muted (owner, 2026-12-14, replacing the 2026-12-12 jump-point player).
- Walkthrough completion is never required to record maintenance; manual, shop and unguided records all update recommendations.
- Personal photos stay separate from reference assets, follow the component instance and keep the physical position at capture.
- **Owner decision (2026-12-03): real images only, cached locally, interactive.**
  - No hand-drawn schematic SVGs in guided steps.
  - Every reference photo and manufacturer figure a step uses is downloaded for the owner's private use. This includes link-only and copyrighted ones, and figures cropped out of PDFs. Use `scripts/fetch-guided-photos.mjs`, which writes `scripts/guided-photo-cache.json`; the images go in gitignored `public/guide/local-guided/`. They are never committed or redistributed.
  - Jobs in lists (Home, Plan, Visit steps, Review, Log work, History, Library) have drawn icons, one set in `src/ui/job-icons.tsx` (owner, 2026-12-22). A tool without a photo has a drawing in the same style, `src/ui/tool-icons.tsx` (owner, 2026-12-23). Guide steps, wheel parts and products keep real photos.
  - Images appear in the step as interactive views (`src/content/photo-views.json`): cropped, with the step's part spotlit (the rest dims; nothing is drawn over the part, owner 2026-12-07), tappable marks and tap-to-zoom.
  - Place marks only where the image and the research agree.
  - Credits are hidden on screen for now; the data is kept.
- Keep Garage private. Follow the redeployment instruction in `AGENTS.md` after each verified app change. Public deployment and changes to other Homebase services require explicit permission. Label synthetic data and keep it out of real history.

## Design skills (installed 2026-12-14, `.claude/skills/`)

frontend-design (Anthropic); web-design-guidelines, react-best-practices, composition-patterns (Vercel); ux-check, ui-polish, ux-writing, motion, design-tokens (Icons8, without their icon service); ui-ux-pro-max. Use them as review checklists and reference. The Garage spec wins wherever they disagree: the running app (owner, 2026-12-23: the renders in `docs/ui-mockups/` are old), `docs/CODEX-PRODUCT-STANDARD.md`, the editorial style guide and the owner decisions above. Don't generate a new design system, palette, fonts or brand look, don't add illustrations or icon packs, and skip accessibility audits (owner: single user).

Copy: use the project skill `garage-copy` whenever writing or reviewing owner-facing text, and run `node scripts/copy-scan.mjs` on the result; `humanizer` (blader, MIT) covers AI patterns in longer prose. Both sit under the editorial style guide.

## Engineering conventions

- Layers: `src/domain` (pure, framework-free logic and Zod schemas), `src/content` (catalog and generated research crosswalks), `src/server` (DB, files, transactions), `src/app/api/[[...path]]/route.ts` (single JSON router), `src/ui` (MUI client components).
- Migrations are append-only numbered SQL in `migrations/`; never edit an applied migration (checksums are verified). Keep `src/server/schema.ts` in sync.
- The server enforces transitions, revisions (stale writes), immutability of finished records and completion gates; the client cannot bypass them.
- Generated research crosswalks come from `scripts/integrate-*.mjs`; never hand-edit generated JSON.
- Stable IDs for tasks, steps and positions; never reuse a key with a different meaning or unit.

## Local development

- Tooling lives in `~/.local/share/homebase-garage-tools/` (Node 24.22.3, checksum-verified; Chromium shared libraries; fontconfig). `source ~/.local/share/homebase-garage-tools/env.sh` sets PATH, LD_LIBRARY_PATH, FONTCONFIG_FILE and GARAGE_CHROMIUM. Do not keep tooling in /tmp (wiped on reboot).
- Production and dev run side by side (owner, 2026-12-18). `docker compose up -d --build` builds and runs the production app on http://127.0.0.1:8030 (garage.home.arpa proxies there) against the `garage` database; the gitignored photo, manual and video caches are bind-mounted read-only (restart `app` after adding files). `scripts/dev-local.sh` runs the `dev` service (`Dockerfile.dev`, compose profile `dev`): `next dev` with hot reload from the bind-mounted source on http://127.0.0.1:8031 against its own `garage_dev` database and `garage_media_dev` volume, copied from production on first start (`scripts/dev-db.sh` re-copies). Pass `--build` after a dependency change and remove the `garage_node_modules` volume. Stop dev with `docker compose --profile dev stop dev` when RAM is needed.
- Fast tests: `node --import tsx --test tests/<file>.test.ts`. Integration tests (`tests/*.integration.ts`) run on disposable databases via `scripts/test-db.sh <name>`, created on the stack's Postgres (published on loopback 55432 in dev mode). Never point them at the app database.
- Rendered review: Playwright with `executablePath: process.env.GARAGE_CHROMIUM` after sourcing env.sh (without the fontconfig, text renders blank), against the dev server, http://127.0.0.1:8031. `scripts/dev-isolated.sh <name> <port>` runs a second dev server on a fresh disposable database, for E2E specs that need an empty garage. RAM is tight, so stop it afterwards.
- Develop and check on dev (:8031); a verified change reaches production with `scripts/journey-check.sh --deploy` (owner, 2026-12-20, cleanup plan chunk 1). It builds the image, runs `tests/journey.spec.ts` for both cars on a throwaway copy of production on :8038 (migrations included), and only then backs up and starts the tested image. Don't deploy around a failing journey: fix the app or the test. Writing or debugging the test: `GARAGE_JOURNEY_SKIP_BUILD=1 scripts/journey-check.sh --serve`, then `GARAGE_TEST_URL=http://127.0.0.1:8038 ./node_modules/.bin/playwright test tests/journey.spec.ts`; `--clean` removes the copy.
- Backups: cron runs `scripts/backup-nightly.sh` at 03:30 UTC (live dump, app keeps running; keeps the newest 30 in `/mnt/homebase-drive/garage-backups`, log `nightly.log`; mirrors the gitignored private files to `private/`, never deleting). `scripts/restore-drill.sh` restores the newest backup into a throwaway project on :8039/:55439, compares every table and media file with production, and removes it. Never run `scripts/restore.sh` against the `garage` project.
- Run focused tests and a rendered check per slice; full lint/build/E2E/Docker/restore belongs to the release milestone. Record exactly what ran in `docs/LOCAL-STATUS.md`.
