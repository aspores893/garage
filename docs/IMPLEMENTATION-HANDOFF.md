# Implementation handoff — research complete enough to develop

## Authority map

| Subject | Current controlling file(s) |
|---|---|
| Maintenance scope and stable IDs | `research/automotive/maintenance/definitive-checklist.json`, `master-inventory.json` |
| Toyota and Honda schedule rules | `research/automotive/maintenance/camry-hybrid-schedule.json`, `crv-maintenance-minder.json` |
| Procedures and instructional phases | `research/automotive/procedures/` (guided steps and retained source-reviewed detail) |
| Limits, measurements, condition criteria | `research/automotive/specifications/specifications.json`, `inspections/criteria.json` |
| Physical workflows, personalization | `research/automotive/workflows/`, `personalization/` |
| Evidence and restrictions | `research/automotive/coverage/verification-ledger.json`, `unresolved.md`, `sources/sources.json` |
| Practical visual readiness and primary sequences | `research/photography/practical/visual-readiness.json`, `recommended-primary-photographs.json` |
| Accepted references and shared conditions | `research/photography/photo-references.json`, `comparison-groups.json`, `applicability-policy.json` |
| Candidates, mappings and owner photos | `research/photography/candidate-references.json`, `photo-requirements-baseline.json`, `photo-requirement-mappings.json`, `practical/prioritized-owner-photo-requests.json` |
| Asset collection | `research/photography/handoff/CODEX-PRACTICAL-INTEGRATION.md`, `CODEX-ASSET-COLLECTION.md` (historical checkpoint warning is superseded; per-reference restrictions still apply) |
| Application acceptance scope | `docs/ORIGINAL-HANDOFF.md`, `docs/TRACEABILITY.md` (historical results only) |
| Product and known implementation issues | `docs/CODEX-PRODUCT-STANDARD.md`, `docs/CODEX-REVIEW-02.md` |

Current libraries supersede older automotive research and photo coverage registers when they conflict. Do not blindly import the entire raw research corpus into browser bundles. Introduce a deterministic, validated content integration path with a stable crosswalk to existing catalog IDs; preserve older snapshots and migrate only when needed. Keep source metadata available and render only applicable steps, requirements and selected references. Do not turn raw coverage statuses into an owner checklist. Shared-photo associations must be checked against actual applicability, not merely a matching operation ID. Candidate references remain separate until verified. Use the new practical primary sequences and specific limitations rather than filling every one of 637 historical photographic targets. Retain all research files unchanged; write integration outputs separately.

## Independent assembly review and limitations

Mechanical ledger reports 110 operations, 16 batches, 1,760 criteria, 652 guided actions, 137 specs and 183 sources. 101 operations have external dependencies; these may require actual fitment/setup confirmation or qualified service. Research status is not independent certification or proof of completed work.

The photo library reports 454 accepted visual references (including diagrams and other non-photo media), 356 direct image URLs, 129 candidates, 31 comparison groups and 10 completed practical improvement batches. Of 74 practical operation assessments: 9 ready, 34 usable with minor deficiencies, 17 missing important photos, 4 require actual vehicle photography, 10 professional explanation. The 637 active and 775 original photographic requirements remain traceable. The original classifications are not all fully covered. Do not re-open the entire collection queue. Prioritize actual owner tasks and acquire the selected assets as each workflow is implemented.

Important gaps: actual lifting/support setup and tire placards; inner-pad viewing access on both vehicles; Camry oil drain versus P710 drain and stock cover, hybrid airbox access, hybrid cooling intake grille/clip; Honda belt sightline. Some advanced fluid services, formal measurements and structural tightening require qualified service. The Honda CVT nominal refill discrepancy remains documented; do not invent an answer. Mechanical and photographic dependencies must be enforced separately. A missing picture alone is not an automatic blanket prohibition on a safe verified task, but never bypass a mechanical execution gate or present incomplete critical identification/access as unconditional DIY instructions. Offer limited owner-visible inspections and professional recordkeeping. Never count unobserved as passed. Owner photos and equipment confirmation are not evidence of universal safety. Avoid requesting unsafe photos.

## Core product requirements

Build a reliable two-vehicle local garage companion. Primary experience: what is due, what is needed, what am I looking at, what do I do next, and how do I know the result is correct? Maintain Toyota mileage/time/special-condition rules, Honda actual observed Minder codes/exceptions, unknown history, individual tire identity, physical corner, component replacement history, measurements, issues, inventory, tools, compatibility, optional per-step owner photos converted to WebP, service receipts, costs, history and frozen dealership-style color-coded Letter PDF reports. Do not mark uninspected green. Use MUI; mobile-first, light/dark, simple navigation, accessible controls. No arbitrary maintenance intervals, irrelevant repairs, authentication, or public service. Save actual configuration and reuse it naturally. Do not seed fictional maintenance records.

## Source archives (optional, separate from master)

These previously acquired large factory-derived reference packages remain separate, and should not be committed to Git or bundled into app images. If available locally, keep them outside this repo and provide the paths to Codex only when a specific source reference needs checking:

- `homebase-garage-toyota-service-manuals.zip`
- `homebase-garage-honda-service-manuals-part-01.zip`
- `homebase-garage-honda-service-manuals-part-02.zip`
- `homebase-garage-honda-service-manuals-part-03.zip`

The mechanical source register identifies relevant offline archive members and online source locations. Verify applicability and access rights. Do not analyze or index the entire manuals, nor treat a mirror as independently authenticated factory documentation.
