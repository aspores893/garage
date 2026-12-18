<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Homebase Garage — current repository instructions

## Current assignment and precedence

Phase 0 research is closed for implementation purposes. Start local application development, not another research collection pass. Read `START-HERE.md`, `docs/IMPLEMENTATION-HANDOFF.md`, `docs/LOCAL-TRANSITION.md`, `docs/CODEX-PRODUCT-STANDARD.md` and `docs/CODEX-ROADMAP.md`. The current user assignment controls the size of the next implementation slice. Historical Work briefs, Phase 0 instructions and old verification reports are retained for provenance; they do not authorize new broad research or exhaustive QA during implementation. `docs/ORIGINAL-HANDOFF.md` defines the remaining full product scope, subject to the owner's later private-network and scope decisions.

## Product and owner

A mobile-first, interactive service manual for two personal vehicles: US 2021 Toyota Camry Hybrid LE, A25A-FXS, FWD/P710; US 2021 Honda CR-V gasoline 1.5L turbo AWD CVT, trim unknown. Approximate historical mileage is 80k and 60k, not confirmed current readings. The owner is a web developer learning routine maintenance. Do not make the owner design mechanical workflows or establish factory facts. No authentication, registration, multi-user infrastructure or same-origin enforcement. Keep Garage on the private LAN. Public deployment and changes to other Homebase services require explicit permission.

## Research authority and integration

`research/automotive/` is the current mechanical knowledge library. Use its definitive checklist, structured schedules, procedure records, guided steps, specifications, inspection criteria, workflows, source register and systematic verification ledger. Earlier `docs/AUTOMOTIVE.md` and `src/content/` content are baseline implementation, not superior evidence. Reconcile old content with the current library through an explicit ID crosswalk; do not silently alter existing historical snapshots. `research/photography/` contains accepted visual references, candidates, comparison groups and practical readiness. Start with `practical/visual-readiness.json`, `practical/recommended-primary-photographs.json` and `handoff/CODEX-PRACTICAL-INTEGRATION.md`. Retain stable IDs and mappings. Generic real photographs are appropriate for universal conditions and tools; exact or verified compatible references are required when location, access or configuration matters. A photo is never evidence of a numerical service limit or safe lifting arrangement.

Research completion is not actual vehicle confirmation or complete photographic coverage. Owner decision 2026-12-03 (supersedes earlier execution-restriction wording): the owner verifies their own lifting setup; do not block, hide or downgrade guided walkthroughs for safety and never require a mechanic's or technician's confirmation. Put support setup, lift points and stop conditions inside the guided steps as concise content; no common-sense reminders such as level ground (owner, 2026-12-06). Explicitly record unobserved observations as not inspected. Never invent parts, fluid quantities, torque or tire configurations; show the researched value or say it must be confirmed on the part/vehicle. Use labeled synthetic data for development demonstration only. Resolve specific source conflicts when necessary, never repeat the completed queues. Use manufacturer schedule scope and prioritize realistic DIY routine maintenance, not unrelated repairs or structural fastener imagery.

## Visual assets

Place every owner-supplied video frame in the relevant maintenance step, including retakes. Keep the original archive and filename in the reference metadata. Label differences in vehicle or hardware and use the applicable manufacturer figure for part identification where needed. Keep footage of a different procedure available in a labeled source gallery with the vehicle-specific action visible in the guide.

Acquire only references selected for the current workflow. Resolve actual direct URLs or precise source page/figure locators; inspect decoded images, subject, quality and applicability before local caching. Keep attribution, original source, retrieval status, rights notes and hashes; deduplicate, optimize useful images for local hosting, preserve diagnostic detail. Do not bypass access controls or download expressly restricted/link-only material. Lead with applicable real photos. Use official manufacturer diagrams as supporting references, including when a usable photo is unavailable. Do not draw substitute service diagrams or fake wear photographs. Show the relevant images in Plan and Library previews and in the active maintenance step. Offline runtime is the goal; provide honest text, a manufacturer reference or an owner-photo fallback when an image cannot be acquired. Owner photography must be safe and optional except where actual configuration confirmation is necessary.

## Personal photographic maintenance history

Optional camera capture and existing-image upload belong directly in relevant guided steps, inspections, and manual or professional service records. Support multiple photos, captions, before/after and findings. Link each photo to the actual vehicle, session, operation, step, component instance, observed physical position, applicable finding and readings, service date and odometer. Preserve the observation context even when a tire moves or a component is replaced. Show instructional examples next to prior owner photos where they help the inspection, and expose owner photos from component and service history, inspection records and reports. Keep personal files separate from reference assets in persistent local storage with WebP and thumbnail variants. Preserve files and metadata in backups and restores. Extend the integration with each procedural milestone, beginning with the wheel and tire workflow.

## Design and engineering

Use existing Next.js/TypeScript/MUI/PostgreSQL/Drizzle/pnpm/Docker foundation. Read installed Next.js docs per generated rule above. Preserve applied migration checksums and data/media/report history. Add migrations rather than rewriting prior migrations. Distinguish tire identity, physical corner, fixed component identity and replacement instances. Server enforces legal transitions, stale updates, actual measurements, applicable completion gates and immutable completed records. Saved configuration and equipment capabilities actively affect preparation; no repetitive questions. Never fabricate historical services or fill missing readings with defaults. Keep source provenance available unobtrusively.

Design around actual physical actions and decisions, not generic forms. Follow `docs/CODEX-PRODUCT-STANDARD.md`: visually guided spatial and measurement interactions, concise natural copy, no decorative middle dots, no redundant narration, no card soup, useful condition comparisons and accessible touch controls. Show the right instruction, image, tools, spec and stop conditions in context. Use MUI thoughtfully, support light/dark and phone/desktop. The owner reviews usability, not automotive accuracy.

## UX writing

Read and follow [the editorial style guide](docs/EDITORIAL_STYLE_GUIDE.md) and [terminology reference](docs/editorial/TERMINOLOGY.md) whenever creating, reviewing or modifying owner-facing content. Use the restrained, practical voice of manufacturer owner maintenance documentation. Write direct, actionable instructions and use consistent automotive terminology.

Translate useful video demonstrations into a sequence of physical actions. Show the part, tool, motion or method, and result to check at the step where each matters.

Let layout, images, labels and controls communicate context. Never narrate obvious interface elements. Delete redundant text, including repeated vehicle and task names, generic AI explanations, filler, decorative subtitles and unnecessary reassurance. Add explanation when it serves an identifiable owner need. Preserve safety, mechanical accuracy and necessary details for component identification, measurements, findings and work.

Editorial acceptance applies to every change that affects the owner. Review copy in the rendered interface and confirm it serves a need, avoids duplication, uses consistent terminology, follows the style guide and preserves technical meaning and safety. Check whether the interface can communicate more clearly with the text removed. Record verification and any rendering limitation.

## Execution

The owner authorizes redeploying each verified Garage change to the existing private stack. Use its current Compose configuration, preserve the database and media volumes, and verify the updated app at `https://garage.home.arpa` with read-only checks. Use disposable data for write tests.

Use a disposable local database/media store, Git baseline and hot reload. Preserve owner edits. Do not expose the app or touch live Homebase data. Never commit credentials, personal records, local uploads or full manual archives. Complete coherent implementation slices end to end. Prioritize working code, necessary targeted checks and the rendered interface. Write and run focused regression tests for modified safety/data invariants and targeted diagnostics as needed; do not run full lint/build/E2E/Docker/restore audits on every slice. Full release verification is a separate milestone, not waived. Track progress briefly in `docs/LOCAL-STATUS.md`; continue the next planned slice when instructed. Do not claim unrun checks passed. Stop at the first coherent visual review boundary for the initial assignment; after approval, continue the finite roadmap without repeated broad audits. If resource limits approach, preserve files and exact next task.
