# Checkpoint 02 verification

The production Next.js server ran with PostgreSQL 17 and Chromium. The screenshots and PDF use synthetic vehicle work. Both release archives and both sets of databases remained separate throughout comparison.

| Check | Observed result |
|---|---|
| Dependency install, build and static checks | A fresh source tree installed with the frozen lockfile. Next.js production build, ESLint and TypeScript passed. The final server ran from the standalone output with its shipped static assets, fonts, media dependencies and migrations. |
| Unit suite | All 9 passed. Two affected report/media tests passed again after the final PDF edit, including multiple pages of long notes. |
| Production browser scenarios | All 7 scenarios passed in the full content-edit run. Changes discovered during final review received focused reruns. Both report and wheel cases passed after the PDF edit. All three dashboard, API integrity and responsive capture cases passed on the clean final server. |
| Correction and new report revision | A finished four-wheel inspection generated revision 1. The owner corrected its note and generated revision 2. The test downloaded both files, compared the original bytes and checked the note frozen into each database snapshot. |
| Rendered editing walkthrough | 36 original and 36 final states, with 29 states examined on the first edited build. The second pass checked the full-height region, the viewport, expanded instructions, form labels, figures, the current wheel and a generated PDF. Mobile captures use 390 × 844 CSS px. Two additional desktop states use 1240 × 900. Responsive tests cover 360, 390, 768 and 1440 px in light and dark themes. |
| Action benchmark | All 11 scripted paths completed. They include B167, the 80,000-mile plan, oil, four tires, front brakes, CV damage/photo evidence, earlier photo, resume, resolution, specifications and PDF. [Results](USABILITY.md) |
| Sample PDF | The final sample is one US Letter page. Checked the rasterized page and extracted text for status counts, actions, tread units, unchecked locations and the complete sample ID. The separate long-text test verifies multipage output. |
| First-use schedule integrity | A final check caught an inaccurate “due” label for the Honda's unknown oil and brake-fluid reset history. The fleet endpoint now counts missing history separately. The home-screen regression asserts a new CR-V has zero confirmed due items and two items to verify. |
| Prior archive and database integrity | All three SQL migrations matched Checkpoint 01 byte-for-byte. Restored two previous databases and their media to isolated locations, started the updated application, ran migrations again and compared all rows in nine tables. The first database had 6 sessions, 3 photos, 1 PDF, 4 entries, 1 stock movement and 2 setup revisions. The other held a completed rotation, its PDF and 2 setup revisions. All 9 image variants and both PDFs matched their original bytes over HTTP. Both vehicles opened through the application API. |
| Standalone deployment test | While staging a later build, an old Next.js route cache served obsolete HTML from an overlaid test directory. A regression assertion exposed the mismatch. The final staging directory was created from the clean standalone output in the same layout used by the Dockerfile. The release home-screen text, API and captures were checked together there. |
| Evidence and limits | Visual checks and browser automation exercised representative paths. The host has no Docker engine. Compose deployment, physical support and lifting, native phone camera and keyboard behavior, long-archive performance, and participant or screen-reader testing remain open. |

The execution summary, image pairs, full screen counts and action timings are bundled with the source. [Verification log](../evidence/verification-02.log), [rendered audit](CONTENT-DESIGN.md), [screenshot pairs](../evidence/content-review), [sample PDF](../evidence/sample-multipoint-inspection.pdf)

## Checkpoint 01 verification

November 30, 2026. Linux x86-64, Node 24.22.3, pnpm 11.25.0, Next.js 16.4.6, PostgreSQL 17.12 and headless Chromium 156.0.8078.79.

| Check | Observed result |
|---|---|
| Clean-source `pnpm install --frozen-lockfile` and production build | Passed. Dependencies installed in a fresh source tree. The built standalone server ran from a detached directory with font, media and migration dependencies. |
| `pnpm lint`, `pnpm typecheck` | Passed after the final rotation layout changes. |
| `pnpm test` | 9 passed. Covers owner manuals’ scheduling rules, physical task ordering, preparation totals, tire pattern and identity invariants, image orientation and metadata stripping, and long Letter PDFs. |
| Playwright against production server plus local PostgreSQL | 7 distinct scenarios passed across the full run and targeted reruns. The initial Honda test’s text selector matched two legitimate elements. The rerun checks the selected work-plan row by its accessible checkbox name. The final rotation rerun also checks that the current action fits within the mobile viewport. |
| Content and assets | 36 Camry and 33 CR-V procedures parsed. Verified local schematic/photo paths, photo credit and license fields, unique step IDs and specification source keys. A full technical audit of each procedure remains open. |
| `pnpm audit --prod` | No known vulnerabilities reported by the audit at execution. |
| Existing data upgrade | The earlier application’s synthetic database had applied migrations 001 and 002. Their SQL files match the original ZIP byte-for-byte. Restored its dump and media into separate test locations. Applied 003 and replayed migrations without changes. Counts were 5 sessions, 2 photos, 1 report and 1 entry. Legacy procedure and work fingerprints matched. |
| Restore and restart | Database dump and media archive checksums both passed. Compared an original WebP and PDF byte-for-byte over HTTP after restore, then after restarting the app and PostgreSQL. |
| Deployment scripts | Both backup and restore wrappers passed shell syntax checks. Docker image build, Compose startup and Compose backup/restore remain unexecuted here because Docker is unavailable. |
| ZIP package | Source, lockfile, migrations, Docker configuration, tests, sources, license records and selected evidence. Integrity checked with `unzip -t`. No database backups or media volumes are shipped. |

The browser scenarios cover initial access and input validation, Honda B167 and offline edits, idempotent completion, responsive dashboard and selected axe checks, photo grouping and stock receipt/consumption, an uninspected tire corner, and the fitment-to-completion CR-V rotation flow. The test rotates a synthetic set, reloads mid-wheel and rejects an impossible torque state.

`evidence/rotation-mobile-light.png`, `rotation-desktop-dark.png` and `rotation-complete-dark.png` come from the production rotation test. Garage home, tire entry, CV photos and Honda planner captures use synthetic fixtures. The retained Letter sample and its preview are from a synthetic inspection. The final report renderer was exercised with and without photo evidence.

The baseline and after benchmark details are in [USABILITY.md](USABILITY.md). Browser fixtures measure software actions, timings and viewport geometry. Human usability, real fitted tires, a physical lift setup, mobile camera/keyboard behavior and full assistive-technology coverage remain unverified.

The deployment uses private-network access. The installation on the Homebase host remains pending. Review the [remaining priorities](CHECKPOINT.md) and [requirements traceability](TRACEABILITY.md) for factory service documentation, exact imagery coverage and archive scalability.
