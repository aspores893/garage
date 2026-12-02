# Finite local implementation roadmap

Phase 0 research is closed for implementation, with documented conditional dependencies. Full scope remains in `ORIGINAL-HANDOFF.md`. Use a short persistent implementation queue in `LOCAL-STATUS.md` (milestone, concrete tasks, complete/partial/blocked, evidence and next task). Do not repeatedly audit everything or count a feature finished merely because a screen exists. Work in coherent production slices. Use targeted tests and actual rendered review; run full release verification separately.

| Order | Deliverable | Review target |
|---|---|---|
| 0 — closed | Mechanical and practical photographic reference libraries | Current `research/` folders; gaps explicitly tracked, no repeat collection |
| 1 — reviewed | Disposable local environment; validated wheel-service content integration; actual wheel-corner rotation and tread measurement | Physical corners vs tire IDs, clear phase-based map, meaningful condition photos, correct safe gates, separate torque/pressure/TPMS, server transitions, resume, contextual camera/upload and same-tire reference comparison, local review |
| 2 — local review | Combined wheel-area maintenance and component history | Shared verified access to planned brake, tire, suspension and CV checks; per-corner observations; measured vs not inspected; historical photo identity through individual replacements and verified moves, component photo history |
| 3 | Vehicle/garage intelligence | Stored compatible tires, placard, parts, tools and stock actively affect prep and workflows; appropriate setup confirmation |
| 4 | High-frequency maintenance guidance | Oil/filter, engine/cabin filters, battery and underhood inspections; exact access guidance, condition examples, real reference assets, contextual before/after photos and completion rules |
| 5 | Remaining scheduled work | Toyota and Honda schedule exceptions, fluid services and hybrid intake, underbody/suspension, qualified-service tracking; use authoritative routine scope |
| 6 | Supporting features | History, component replacements, issues, inventory, shopping, diagnostics, receipts, reports, photo access across manual records, inspections and component histories, export; remaining original requirements |
| 7 | Release verification | Complete actual feature traceability, source/asset integration, migrations and data preservation, focused/full suites, accessibility, device/browser, Docker, backup/restore of photo metadata and image variants, fixes and deployment readiness |

Do not start a new milestone just to avoid finishing the current one. Initial milestone ends with actual running UI for owner review. After review, continue the next agreed slice. For future continuation: resume from `LOCAL-STATUS.md` and Git, complete the next coherent slice, run focused checks, update exact next task. Full QA and deployment only when explicitly assigned. Never claim release-ready when unverified. Avoid unnecessary screenshot collections or giant checkpoint ZIPs in normal local development.
