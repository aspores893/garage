# Independent review — Checkpoint 02 baseline

Scope: static inspection of the actual delivered ZIP and comparison with Checkpoint 01, including source, traceability, existing screenshots and reported evidence. No independent application startup, test execution, OEM specification validation or new usability study was performed for this review. Existing verification evidence is preserved, not independently certified.

## Baseline findings

Checkpoint 02 original acceptance matrix reports 16 PASS, 13 FAIL, 6 BLOCKED (35 total); Checkpoint 01 reported 15 PASS, 14 FAIL, 6 BLOCKED. The newer checkpoint improves copy, layout, reporting and certain history/plan interactions. It is not a complete wheel-service redesign. Preserve those improvements. The three SQL migrations, `src/domain/rotation.ts` and `src/domain/preparation.ts` match Checkpoint 01 byte-for-byte. The existing image register reports 11 explanatory SVGs and 12 educational photos, but no bundled verified exact-vehicle diagnostic photo sets. The production/standalone and native PostgreSQL checks are Work's reported evidence; real Docker deployment and real-device use remain open. See original `CHECKPOINT.md`, `TRACEABILITY.md` and `VERIFICATION.md`.

## Priority defects and evidence (baseline paths)

| Priority | Evidence | Corrective direction |
|---|---|---|
| P0 | `src/ui/rotation.tsx` WheelDiagram and RotationWorkspace use `record.stages[c]` and `record.stages[selected]` with origin-indexed stages. | UI map must represent actual physical corners, particularly at installation and final torque; resolve internal tire IDs through mapping. |
| P0 | `src/domain/rotation.ts` `rotationComplete` combines all stage=4, grounded and `tpms`; the UI's finish path sets the combined flag. | Separate actual applicable pressure, torque and TPMS confirmations; accurately represent pending versus completed calibration; do not reinterpret old records as newly verified measurements. |
| P0 | `rotationError` checks a handful of snapshot dependencies; current state validity is not equivalent to validation of legal transitions from persisted prior state. | Review store/API enforcement of jumps, undo, stale revisions, plan identity, overlapping work and completion; validate authoritative transitions server-side. |
| P0 | `rotationReady` counts named equipment; preparation adds four stands and other tools. | Equipment inventory alone does not establish a verified support method or safe physical conditions. Research exact procedures and retain specific gates. |
| P1 | `src/ui/rotation.tsx` uses a constant torque selected by vehicle. | Verify applicability and use a source-backed spec model; do not propagate guessed values. |
| P1 | `src/domain/preparation.ts` `preparation(vid,tasks,entries,kit)` does not accept installed setup; tools match names and supplies use generic title/quantity rules. | Integrate compatible saved oils/filters/fluids, structured equipment capabilities, units and stock; preserve unknown compatibility. |
| P1 | `physicalOrder` orders procedure categories/dependencies; rotation UI passes `inspect` to a separate task. | Model shared access and safe work dependencies for planned wheel inspections; avoid redundant removal/reassembly and duplicate service records. |
| P1 | `src/server/files.ts` rotation photo identity currently derives from `plan.tires[fields.position]`. | Preserve origin-based legacy interpretation; new physical-corner UI must pass/derive explicit tire identity and observed position consistently. Audit inspection history, findings and replacement instances across all flows. |
| P2 | Long-history overview/scalability still open in traceability and checkpoint notes. | Keep scheduling inputs complete without loading unbounded UI payloads; use pagination and focused queries proportional to two cars. |
| P2 | `src/ui/session.tsx` coordinates many behaviors. | Extract only where needed for the specialized workflow and reliability. No broad rewrite solely for line count. |

Do not treat these as a requirement to fix the entire repository in the first local session. Start with the physical-corner rotation vertical slice and its integrity. Maintain a list of remaining items. Confirm code behavior before modifying it; owner/Codex changes may supersede this baseline.
