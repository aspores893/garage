<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Homebase Garage — permanent repository instructions

## Read first and precedence

`START-HERE.md` and `docs/CODEX-PHASE-0-RESEARCH.md` define the current assignment: comprehensive routine-maintenance research and an authentic photographic reference library. Phase 0 takes precedence over earlier implementation instructions. `docs/LOCAL-TRANSITION.md` is a future implementation assignment, not permission to begin coding before the Phase 0 review. `docs/CODEX-PRODUCT-STANDARD.md` defines the permanent product and instructional design standard. `docs/CODEX-REVIEW-02.md` is the independent static review of the baseline. Read relevant portions of `docs/ORIGINAL-HANDOFF.md`, `docs/TRACEABILITY.md`, `docs/AUTOMOTIVE.md` and the existing source as required by the current task. Preserve original scope; the current assignment controls what to implement now. Older Work continuation briefs are historical context, not instructions to restart audits or run their entire verification process. The explicit private-network/no-auth override and local verification policy below supersede contrary original requirements. Do not treat reported historical passes as fresh verification.

## Project and owner

This is an interactive, personalized service manual for a novice DIY mechanic, with planning, history, photos, parts, inventory and reporting as supporting features. The owner is a web developer, not a mechanic. Do not depend on the owner to design mechanical workflows or establish specifications. US 2021 Toyota Camry Hybrid LE, 2.5L hybrid FWD; US 2021 Honda CR-V, 1.5L gasoline turbo AWD CVT, trim unknown. Approximate historical mileage: 80k and 60k respectively, not a current confirmed reading. Do not invent VIN, trim, installed tires, equipment purchases or maintenance history. No authentication, registration, multi-user infrastructure or same-origin enforcement. Keep the service private; never expose it publicly or deploy to the owner's Homebase server without explicit request.

## Product design and content

Design around physical work and the novice's next decision, not records or generic forms. Complete Phase 0 across both vehicles before additional UI or production implementation. Establish applicable verified mechanical workflow before turning it into UI. Authentic condition photographs are mandatory wherever visually meaningful; diagrams are supplementary. The app should remember vehicle configuration, equipment, compatible consumables, component identity, previous findings and progress, and actively use this information. Ask only for genuinely missing, changed or task-specific real-world information. Prefer a direct action and clear visual cues over repeated confirmations or explanations of the interface.

Use MUI, but compose a mature mobile-first experience, not stacked component demos. Reduce global navigation during active work. Maintain accessible touch targets, focus, readable instructions and unobscured controls. Use task-specific spatial/measurement interfaces when useful. Never use decorative middle-dot separators, implementation terminology, duplicate headings, repeated specs or prose that narrates an adjacent diagram. Edit the whole rendered screen. Retain detailed mechanical instruction where necessary; concise UI copy is not a license to remove teaching or safety.

## Automotive evidence

Use authoritative exact-vehicle service information, owner manuals, maintenance guides and reputable technical sources. Verify applicability, individual specifications, limits, access, torque, procedural sequence and lifting/support methods; record source, section/page, date and configuration. Do not infer factory facts from generic examples or assume a source for one fact verifies an entire procedure. Clearly separate verified guidance, educational examples and blocked instructions. Do not provide an executable unsafe lifting or service path merely because the user owns equipment. Use saved setup to reduce repeated questions, not to bypass confirmation of actual physical conditions. Consult `docs/CODEX-AUTOMOTIVE-RESEARCH.md` for source leads and research workflow. Personal use is not commercial redistribution, but respect access terms and copyright. Do not bypass restrictions or indiscriminately copy manuals into the repository.

## Engineering and local development

Preserve useful Next.js/TypeScript/MUI/PostgreSQL/Drizzle/pnpm/Docker architecture and stored data. Keep applied migration checksums intact; add migrations instead of rewriting them. Separate tire identity from physical position and fixed component identity. Enforce state transitions and completion rules on the server, protect against stale updates and preserve report snapshots. Do not silently fabricate historical continuity. Keep validation, safe uploads, backups and private network boundaries. Refactor only where it improves the product or reliability. Keep domain logic independent of presentation. Read relevant installed Next.js documentation as directed by its generated rules above.

Use a local Git repository, hot reload and disposable dev database/media only; never touch live data. Do not commit `.env`, `.env.local`, development media, raw manual downloads with uncertain rights, caches, secrets or personal records. Inspect current scripts and environment before executing commands. Do not install system-wide tooling or perform destructive operations without approval. Do not start full production Docker builds for every change.

## Execution and verification policy (important)

During Phase 0, do research and collect real photos only; save results incrementally and stop at the research review. Do not run application tests or builds. After Phase 0 approval, do one concrete implementation slice at a time. Spend most effort on production implementation and necessary targeted automotive research. Do not repeat completed research, generate broad audits, benchmark click counts, collect dozens of screenshots, or poll long-running processes unnecessarily. Use bounded startup/diagnostic checks only when needed. Launch the actual dev app and inspect the affected interaction at a useful mobile width; a few screenshots or a local URL suffice. Do not run full lint/typecheck/unit/E2E/build, Docker verification, restore exercises or comprehensive requirements audits as part of an implementation-only assignment. Write/update focused tests for new invariants as appropriate, but defer running full suites to a separately requested verification milestone. If asked to verify, run relevant checks once, capture concise summaries and rerun only affected failures. Never claim unexecuted tests passed. Maintain a brief running status and actionable known gaps; don't create a parallel documentation project. Use Git checkpoints and stop at the requested review boundary. If resource limits approach, preserve working files and record what remains instead of expanding scope. The owner reviews usability, not automotive validity.
