# Local implementation status

## Milestone 1 review

Open [Homebase Garage](http://127.0.0.1:3030) from the development host. From Garage choose **Inspect tires** or **Resume session**. Each corner moves through tread depth, cold pressure and condition. Open **Compare wear and damage**, or open **Tire history and photos** to take or add a photo. Choose **Rotate tires**, then **Open rotation practice** to review the synthetic workflow. Switch vehicles from the header. On a manual or professional service record, open **Service photos**. In History, choose **Tire photos** to find photos by the tire's last recorded position.

The local stack uses the `homebase-garage-dev` Compose project, PostgreSQL 17.12 on loopback port 55432 and `private-media/dev`. The app uses Node 24.22.3 and pnpm 11.25.0 with the frozen lockfile. Run `scripts/dev-local.sh` after installing dependencies. This host's Node executable was unpacked under `/tmp/homebase-garage-tools/node/bin`. The dev script migrates and enables practice on loopback port 3030. No Homebase deployment was performed.

- Grounded inspection records actual tread zones, cold pressure, adjustment and observed surfaces at each corner. Missing observations remain uninspected. Stored placard targets and equipment appear when relevant. The tire set and results retain the observed physical corner and individual tire identity. A changed wheel map blocks further edits to a stale inspection.
- Vehicle diagrams and rotation practice show the manufacturer pattern for matching fitment, record torque at the physical installation corner, and require separate pressure and TPMS checks. Practice has its own persisted state and never enters service history. Both real vehicles need qualified verification of the all-wheel support setup. The Camry also needs verification of the required hybrid shift and power state. Save actual shop work in History.
- In-step photos can be labeled before, after, during work or finding and can carry optional captions. The server associates readings and findings and preserves the stored physical position and tire instance. See earlier photos next to reference photos, from Tire photos in History, from the linked inspection or in a photo appendix. Service records accept separately attached photos. The existing backup scripts include database metadata and the media volume.
- `scripts/integrate-wheels.mjs` validates and regenerates the wheel crosswalk. `src/content/wheel-photo-assets.json` records reference IDs, provenance, retrieval status and hashes. Five source photos are optimized in the ignored local reference cache. The app also reuses the rights-cleared exposed-cord photograph. The even-tread listing image returned 404, so the gauge photo illustrates visible even grooves. Text remains available when a local reference image is absent.

## Remaining queue

1. **Milestone 2 after local review.** Integrate already-planned brakes, rotor, hose, CV boot and suspension observations at verified wheel access. Record out-of-view surfaces explicitly. Carry photo history through individually recorded replacements and documented tire moves. A shop rotation without a recorded corner map starts a new identity baseline and keeps the previous photos available. A photo or equipment list alone cannot verify lifting.
2. **Milestones 3–6.** Follow [the roadmap](CODEX-ROADMAP.md). Extend contextual personal photo capture and history with each new workflow. Establish how private reference caches or rights-cleared alternatives will be available for an offline Homebase runtime.
3. **Milestone 7.** Verify physical-device camera behavior, the full checks, production image, and backup/restore round trip including images, variants, metadata, and report snapshots.

## Checks executed

- Installed the locked dependencies, applied migrations 001–004, and got HTTP 200 from the readiness endpoint.
- Ran `node scripts/integrate-wheels.mjs --check` and targeted TypeScript diagnostics rooted at the app and touched test entry points.
- Ran `node --import tsx --test tests/wheels.test.ts tests/rotation.test.ts tests/media-report.test.ts` with eight passing cases.
- Ran `node --import tsx --test tests/wheel-session.integration.ts` against the dedicated disposable `garage_wheel_test` database. Both cases passed, including stale writes, set changes, immutable completed observations, original-corner history, finding linkage, WebP variants, manual shop photos and PDF creation.
- Ran the focused Playwright rotation spec against the loopback app. Its blocked actual rotation and persisted CR-V physical-corner torque test passed.
- Inspected Chromium at 390 px and 1440 px. Fixed a comparison-panel overflow and moved the mobile save action into reach. Rechecked a real reference image, optional before-photo upload, Camry movement and undo, and CR-V dark-mode torque at the physical destination. [Phone inspection](../evidence/local-milestone-1/inspection-mobile.png) and [desktop practice](../evidence/local-milestone-1/torque-desktop.png) show the running app.
- Deferred the full lint, build, E2E and release verification suites and the physical-device and backup/restore checks.

## Review follow-up

Removed redundant prompts from Garage, the service planner, rotation, setup, history and photo views. Added the permanent UX writing rule to `AGENTS.md`. Tire inspection now opens directly from Garage, shows one physical action at a time and resumes the saved stage within the corner. Reference images, photo capture and safety guidance remain in the workflow.

Checked the live app in Chromium at 390 px and 1440 px, including direct start, stage navigation, pause and resume with readings, comparison and photo controls, uninspected coverage, and rotation safety copy. The six focused wheel and rotation tests and targeted TypeScript diagnostics also passed.
