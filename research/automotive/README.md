# Homebase Garage — Phase 0 routine mechanical research

Scope: 2021 US Toyota Camry Hybrid LE A25A-FXS FWD/P710 and 2021 US Honda CR-V gasoline 1.5L turbo AWD CVT. Manufacturer-prescribed routine maintenance only; no unrelated repairs or analysis of the entire manuals. Existing identifiers retained.

110 operation records; 137 specification records; 637 active photographic requirements (775 original IDs preserved); 183 sources.

## Start here
- maintenance/definitive-checklist.json — controlling scope and source crosswalk.
- maintenance/camry-hybrid-schedule.json and crv-maintenance-minder.json — structured triggers.
- maintenance/master-inventory.json — stable operation/component/procedure/inspection/photo IDs.
- procedures/<vehicle>/<operation>.json and guide.md — instructions and execution limits.
- inspections/criteria.json — condition assessment.
- specifications/specifications.json — units, context, source and status; distinguish dry capacity from service quantity.
- workflows/ — physical dependencies and sequencing.
- personalization/ — persistent owner records and maintenance history.
- references/photo-requirements.json — exact-fit versus educational images requested, not acquired.
- sources/ — source register with exact offline archive members and figure names.
- coverage/ — operation-level audit.
- unresolved.md — actual fitment, physical setup and evidence limitations.
- baseline/ — prior research retained for provenance only; current records control.

## Stable identifiers
T-/H- operation ID; C01 component, P01 procedure, I01 inspection, SPEC-n specification, PHOTO-key photograph requirement. Source IDs identify the publication/section and offline pages. Do not rename existing IDs.

## Execution policy
Factory procedures can require professional equipment, training or dealer service. A professional path fulfills instructional scope without teaching unrelated repairs. An inaccessible inspection must be recorded as unobserved, not passed. No arbitrary preventive intervals, no guessed VIN or installed equipment, no claim of universal DIY safety. Source-reviewed routine records and traceable specifications are not the same as actual vehicle validation or a blanket independent verification of every historical claim.


## Refined library
Use guided_steps for beginner action sequences and prior_source_reviewed_steps for retained exact factory details. All previously flagged compound operations were expanded in this pass; some individual steps still combine related actions and step-level evidence/metadata is incomplete. Use active_photo_requirement_ids and references/photo-requirements.json for collection; all original IDs are resolvable through photo-requirement-mappings.json and photo-requirements-original.json. Shared session requirements in procedures/shared/session-requirements.json; garage combinations in workflows/guided-garage-sessions.json. Review CHANGELOG.md and coverage before integration.

## Completion-pass status
Historical completion-pass checkpoint status is superseded by the systematic ledger below. Current procedure records control over superseded baseline and historical change notes. See `coverage/completion-pass-evidence.json` and `coverage/remaining-limitations.json`. Toyota P710 replacement has been corrected to the repeated factory sequence; earlier single-adjustment descriptions are historical only.

## Systematic verification queue (controlling completion status)

`coverage/verification-ledger.json` records criteria-level evidence; `coverage/work-queue.json` records the ordered batches and exact resumption point. A completed operation has no Pending/In progress criteria; external dependencies remain documented and do not certify actual vehicle condition. Do not repeat completed batches absent a specific contradiction. Prior audit labels are historical, not substitutes for the ledger.

## Current delivery: systematic queue completed

All 110 operations and 16 batches have been processed, with no Pending, In progress or blocked criterion. Nine operations have no recorded external dependency; 101 have explicit vehicle/equipment or qualified-service dependencies. The 1,760 individual criterion statuses and evidence are in the verification ledger; `coverage/systematic-completion-summary.json` is the current delivery summary. Historical audit/checkpoint files remain provenance only. Operation completion is research completion, not confirmation that the physical work was performed or the vehicle is safe.
