# Checkpoint 01 for independent review

This checkpoint covers the comprehensive redesign already in progress and the continuation milestone focused on saved setup, a specialized tire rotation workflow, and stronger session integrity. It builds on the original delivered source archive.

## What to review

| Area | Implementation | Evidence |
|---|---|---|
| Vehicle home and service planning | State-based next action, B167 auto-plan, Toyota schedule, shared equipment and supply quantities | Before/after workflows, responsive captures, preparation tests |
| Personal setup | Per-car tires, axle sizes, owner-confirmed pressures, preferences. Shared garage equipment. Revision-checked writes and new-set identity. | Rotation browser test, migration 003 |
| Rotation | Original Camry and CR-V maps with arrows, explicit per-wheel progress, torque and pressure context, optional evidence, TPMS guidance and resume | Rotation captures, rotation browser test, manufacturer references |
| Inspection and reference | Repeated-position workflow, explicit condition and required measurements, comparison photos, licensed local guidance, quick specifications | Mobile inspection captures, browser tests, automotive and image registers |
| History and reports | Finding and resolution links, stock receipt and use, prior measurements, report snapshots with wheel movements | Browser tests, native restore, sample report |
| Data integrity | Earlier results and media remain readable. Full service history is available to scheduling. Validated rotation continuation, required measurements and task completion. | Restore and migration log, unit and browser tests |

Start with `evidence/rotation-mobile-light.png`, `evidence/rotation-complete-dark.png`, and `docs/VERIFICATION.md`. [CHANGE-STAT.txt](CHANGE-STAT.txt) identifies added or modified paths relative to the prior archive.

## Priorities for the next review round

1. Confirm the home lifting method and equipment for each exact build. Support additional workflows only where their setup is verified. Expand compatibility to aftermarket, mixed sets and individual tire replacements with an explicit identity reconciliation path.
2. Improve work sequencing for combined brake inspection and rotation. This checkpoint offers a shortcut from a removed wheel to already-planned inspections. It does not automatically interleave those tasks or share a verified wheel-removal sequence.
3. Extend specialized battery, filter, oil and fluid checks, and add exact component access diagrams and condition photo pairs. Keep advanced procedures gated on the missing factory data listed in the automotive register.
4. Move history pages and compact scheduling inputs behind separate server queries. Test a larger archive, retries during upload/finish and manual accessibility on the owner’s phone.

The full acceptance matrix and current verification scope are in [TRACEABILITY.md](TRACEABILITY.md) and [VERIFICATION.md](VERIFICATION.md). The original requirements stay in [ORIGINAL-HANDOFF.md](ORIGINAL-HANDOFF.md). The next implementation milestone follows independent review of this archive.
