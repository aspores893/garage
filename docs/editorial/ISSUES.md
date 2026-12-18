# Editorial issues

| ID | Status | Concern and evidence |
| --- | --- | --- |
| ED-01 | Existing mechanical follow-up | Camry P710 transaxle guided fill needs the source-backed direct settled-level check and after-drive recheck documented in `docs/LOCAL-STATUS.md`. Resolve as mechanical work. An editorial rewrite cannot imply those checks are already present. |
| ED-02 | Existing reference limitations | The status log documents the missing exact Camry Hybrid Techstream coolant screen and exact Toyota scheduled fastener figures. Preserve applicability notes for donor references and the scope of that evidence. |
| ED-03 | Existing source discrepancy | The Honda CVT nominal refill discrepancy remains in `docs/IMPLEMENTATION-HANDOFF.md` and the mechanical research. Keep its applicability/quantity language and source provenance. |
| ED-04 | Baseline whitespace | Whole-tree `git diff --check` reports an existing CSV trailing whitespace and an existing final blank line in `src/content/wheels.ts`. Check each editorial delta against the working-copy baseline. |
| ED-05 | Confirmed existing behavior | Guided rotation uses one `tpms` flag set by saving the step (`src/ui/rotation.tsx`, `saveRotationStep`, and `src/domain/rotation.ts`, `rotationComplete`). `T-TPMS` and `H-TPMS` distinguish starting from completed learning. Resolve the persisted evidence and UI states separately. This editorial slice preserves the existing workflow and names each vehicle’s procedure. |
| ED-06 | Existing wording discrepancy | The grounded Camry tire inspector links to TPWS initialization after any changed pressure reading. `T-PRESSURE` links initialization to a benchmark pressure change or another defined trigger. Review the adjustment prompt with the Toyota source before changing its condition. |
