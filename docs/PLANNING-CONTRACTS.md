# Milestone 3 contracts — planning journey and service history

Owner: lead agent. Agents implement against these contracts and must not redefine them. A needed change is reported to the lead, not improvised. Product direction: `docs/PRODUCT-DIRECTION.md`.

## 1. Persistence (migration `006_planning_history.sql`, already applied)

| Table | Purpose | Notes |
|---|---|---|
| `odometer_readings` | Append-only odometer history | `source` owner/session/record/import/backfill. `vehicles.data.odometer/asOf` stays as a cache of the latest-dated effective reading, written in the same transaction. Corrections set `superseded_by`; rows are never updated otherwise. |
| `minder_observations` | What the Honda dashboard displayed | Raw code + normalized main/sub codes + oil life. Never derived from mileage. |
| `deferrals` | Decision not to do required work now | Non-empty reason. One open deferral per task. Resolved by a later completion. Never a completion. |
| `history_imports` | Provenance of imported external records | `kind=service` owns exactly one finished session; `kind=administrative` (title/registration) has no session and never affects maintenance. `import_key` is the idempotency key. |

Zod contracts are in `src/domain/model.ts` (`odometerReading`, `minderObservation`, `deferral`, `historyProvenance`, `taskEvidence`, `executionMode`, `workStage`) and the additive `work` fields `provider`, `stage`, `taskEvidence`, `provenance`, plus optional `TaskSnapshot.mode` (absent = guided) and `requirementKey`.

A planned job is a **draft session**: `work.stage` = `plan` → `prepare` → `work`. There is no separate plans table. Older drafts parse as `work`.

## 2. Needs evaluation (`src/domain/needs.ts`)

`evaluateNeeds(input, policy?) → NeedsResult` is the only place that decides what a vehicle needs. Server endpoints, Garage, planner, fleet summary and review all use its result. `schedule.ts` keeps its exports only as adapters while the UI migrates.

### Categories

| Category | Meaning |
|---|---|
| `due` | Manufacturer-required, due now |
| `overdue` | Manufacturer-required, past due, **supported by documented history** of that operation |
| `upcoming` | Manufacturer-required, next within the planning horizon |
| `conditional` | Manufacturer requirement whose condition (dust, towing, soot, mountain, short cold trips, idling) the owner has not confirmed |
| `condition` | Open finding or concern |
| `optional` | Manufacturer owner-care guidance with no fixed interval or an explicitly optional service; never pre-selected |
| `unknown` | Cannot be established (no record of the operation, time basis unknown, odometer unknown) |

Deferral is an attribute (`item.deferral`), not a category: a deferred item keeps its due/overdue category and is not pre-selected.

### Toyota (fixed milestone grid)

Research basis: "fixed odometer milestones OR elapsed months since first use; do not roll base schedule from last service". The operations at each milestone come from `research/automotive/maintenance/camry-hybrid-schedule.json` through a **generated, validated crosswalk** (`scripts/integrate-schedule.mjs` → `src/content/schedule-rules.json`, `--check` mode, fails on unmapped IDs). Do not hand-code milestone lists.

For each catalog task K with milestone set L(K) (normal operations plus confirmed condition branches):

1. **Satisfaction.** A completed event of K (or a co-satisfier: `oil-filter`⊇`oil`, `brakes`⊇`brake-visual`, `hv-clean`⊇`hv-inspect`) at odometer e satisfies the point that was current when the work was done: the largest M ∈ L(K) with M ≤ e + `dueEarlyMiles` (79,400 satisfies 80k; 75,100 satisfies 70k, so 80k is still due; never credit forward beyond the due window). If the session names a milestone (task `milestone`, or a provenance item such as "15,000 mile service performed") that is in L(K) and is not later than that current point + one spacing, that milestone is used instead. With an in-service date, the same rule applies by date with `dueEarlyDays`, and the later of the two points is credited. Events without odometer satisfy only by date (when in-service is known) and otherwise only count as `lastPerformed`. (Revised 2026-12-02 from nearest-milestone crediting, which let an early service skip the next point.)
5a. A documented satisfied point followed by missed points before C makes the item `overdue` (documented gap), even within the grace window.
5b. **Visit-level inspections (revised 2026-12-02 after the real CARFAX import).** A finished session whose provenance contains a visit-level inspection ("Maintenance inspection completed", "Pre-delivery inspection completed", "N mile service performed") is evidence that *some* inspection happened, not that a particular check was done or passed. For **inspect-action** tasks and the Camry **maintenance reminder reset** (dealers reset it at each service without itemizing it; reason "Not listed on dealer visits since <month year>"), if such a visit is dated after the task's last itemized completion, rule 5a does not apply: the item is `due` when its current point is within the window, otherwise `unknown` with a reason like "Dealer inspections since <month year> didn't list this". Replacement and service tasks (oil, filters, rotation, fluids replacement) keep rule 5a, because the source itemizes them. For **Recommended care** items only (low-stakes owner checks), the anchor is the later of the last itemized completion and the last visit-level inspection, with a reason such as "Dealer inspection <month day>" when the visit-level inspection is the anchor.
2. **Current point** C = largest M ∈ L(K) with M ≤ odometer + `dueEarlyMiles`.
3. C satisfied → `upcoming` if the next point is within the horizon, else omitted (still in `lastDocumented`).
4. C not satisfied and odometer ≤ C + `overdueGraceMiles` → `due`. Confidence `established` if K has any documented completion, else `history-unknown` with reason "No record of earlier …".
5. C not satisfied and odometer > C + grace → `overdue` if K has a documented earlier satisfied milestone (reason names the last documented date/mileage), else `unknown`.
5c. **Current service (revised 2026-12-02 after real-data verification).** Let V be the vehicle's current service point: the largest Camry 5,000-mile grid point ≤ odometer + `dueEarlyMiles`. While C = V, an item that rules 5 or 5b would make `unknown` is `due` instead (confidence `history-unknown`, same reasons), so the current service does not empty out 1,000 mi after its point. `overdue` (rules 5 and 5a) is unchanged. Once the next service point's window opens, C < V and rules 5/5b apply as written.
6. Unsatisfied milestones between the last satisfied one and C are listed in `gaps` (informational; never separate items).
7. Time: with `vehicle.inService` known, month points apply "whichever first". With it unknown, emit one `in-service-unknown` blocker (with a hint such as the earliest record date, never auto-applied) and evaluate mileage only.
8. Coolant and inverter coolant use `explicit_long_term` (first, then subsequent from the documented replacement).

### Honda (Maintenance Minder)

1. Only the latest `minder_observations` row produces Minder items. Each displayed code's tasks become `due` with reason "Maintenance Minder showed B1 on …". A code is resolved when a finished session dated on/after the observation completed all of its tasks. No observation → `enter-minder-code` blocker and no Minder items. Never forecast codes from mileage.
2. Oil life ≤ 15% with no code → `upcoming` oil, confidence `estimated`.
3. Time exceptions: oil 12 months after the last A/B reset; brake fluid 36 months after the last item-7 reset. If no reset is recorded, anchor on the last documented oil change / brake fluid replacement with confidence `estimated`. No anchor → `unknown`.
4. Dust / soot / mountain branches: unconfirmed → `conditional`; confirmed → repeat interval from the last documented performance (`unknown` if none).
5. A "Maintenance reminder reset" record never establishes which Minder items were done (`work.resets` stays empty).

### Crediting records

Any `done` task in a finished session counts as performed, whatever its `taskEvidence`. Evidence other than `guided` never implies a condition: inspection results stay `gray` (not inspected / not documented) unless the owner entered them. Drafts and future-dated sessions never satisfy anything. Administrative records never satisfy anything.

### Policy constants (app policy, labelled as such in UI and code)

`dueEarlyMiles 1000, overdueGraceMiles 1000, dueEarlyDays 30, overdueGraceDays 30, upcomingHorizonMiles 5000, upcomingHorizonDays 183, staleOdometerDays 30, staleMinderDays 30`.

### Performer

`professional`: CVT, rear differential, engine coolant, inverter coolant, transaxle fluid, brake fluid, valve clearance, idle check, chassis torque. `either` (owner may choose DIY): oil/filter, rotation, engine/cabin filters, spark plugs, 12V battery replacement, wiper blades, pads. `diy`: owner checks. Research `execution_readiness` may tighten execution gates (a guided walkthrough needs verified steps and specs), but a simple job stays plannable as DIY-optional with "record" mode even when no verified walkthrough exists yet.

Owner direction (2026-12-02): simple jobs such as spark plugs and general car maintenance should be available as **optional recommended** items. The `optional` category therefore includes the manufacturer's owner-care checks (tire pressure, wipers, lights, battery terminals, fluid levels, washer fluid, and similar from the research owner-care lists) with the research cadence text where stated. Owner-care items without a care-policy interval are never pre-selected and never "due".

**Recommended care (owner direction, 2026-12-02).** Routine owner checks in `src/content/care-policy.json` (app policy, not manufacturer intervals; shown to the owner simply as "Recommended", without "Homebase" branding or a disclaimer label; the source file records that these are not manufacturer intervals) produce `optional` items with `basis: 'owner-care'`. When the last completion of the task (any evidence; a covering scheduled inspection counts) is at least `everyMiles` ago, or `everyMonths` ago, or there is no record, the item is **recommended**: `defaultSelected: true`, `due` filled from the policy, reasons such as "Last checked 7,200 mi ago" or "No record". Not yet reached → omitted from `items` (still in `lastDocumented`). The UI shows recommended care in its own visible, pre-checked **Recommended** section, separate from manufacturer-required work. Do not show the same task twice: if a manufacturer item for the same task is due, the care item is suppressed.

## 3. Execution modes and gates (`src/domain/execution.ts`)

`TaskSnapshot.mode`: `guided` (walkthrough), `record` (compact result form: done/not done, optional readings, condition, notes, parts used, photos), `professional` (arranged with a shop; recorded from the shop's report). **Revised 2026-12-03 by owner decision: no execution gates.** Every task may be guided; the owner verifies their own support setup. Lift-dependent walkthroughs start with a support step (research T-LIFT/H-LIFT: level hard surface, chocks, lift points diagram, stands, Camry hybrid power/shift state) and end with lowering; stop conditions sit in the steps. `performer` only sets the default choice (shop suggested for professional-scope work), never a block. `record` and `professional` modes remain available.

`work.taskEvidence[task]`: `guided` (walkthrough), `recorded` (owner record), `shop-document` (shop/dealer), `import` (external history import).

## 4. API (single router `src/app/api/[[...path]]/route.ts`)

| Method and path | Body | Result |
|---|---|---|
| `GET /vehicle/:id/needs` | — | `NeedsResult` assembled on the server from persisted state |
| `POST /vehicle/:id/check-in` | `{id, date, miles, correction?, minder?: {rawCode, oilLifePct}}` | `{reading, minder, needs}`. One transaction. Out-of-order reading → 409 `{conflict}` unless `correction`. Idempotent by `id`. |
| `POST /vehicle/:id/deferrals` | `{id, taskId, requirementKey, reason, untilDate?, untilMiles?}` | deferral (idempotent by id; replaces an open deferral for the task) |
| `PUT /vehicle/:id/deferrals/:did` | `{revision, status:'withdrawn'}` | deferral |
| `POST /vehicle/:id/sessions` | existing + task `mode`, `requirementKey`; `work.stage` | session |
| `GET /vehicle/:id` | — | existing overview + `readings` (latest 20), `minder` (latest), `deferrals` (open), `imports` (history_imports rows) |

Finishing a session (one transaction): append a `session` odometer reading, resolve open deferrals for completed tasks, keep existing Minder reset rules.

## 5. Imported service history (CARFAX)

Source file (private, git-ignored): `private-data/history/carfax-2026-12.json`, format `homebase-garage.history-import/1`. Explicit command only: `scripts/import-history.ts <file> --database-url … [--dry-run]`. It never runs implicitly.

- One finished session per visit; `performedBy` `Dealership` (provider name contains a vehicle make) or `Independent shop` (other providers); `work.provider` = provider name; `taskEvidence` = `import` for every task; `work.provenance.items` keeps every original description with its mapping.
- `import_key` = `carfax:<vehicle>:<service|administrative>:<date>:<provider-slug>`. Session ID is deterministic from the key. Re-import: same hash → unchanged; different hash → reported, not applied (owner corrections win).
- A finished non-imported session for the same vehicle and date → reported as a possible duplicate and skipped.
- Mileage → `odometer_readings` (`import`) only if consistent with existing readings; the vehicle cache changes only when the import reading is the latest by date. Missing mileage stays null.
- Rotations carry no tire positions; tire tracking restarts at the next guided rotation (existing historical-rotation behaviour).
- Administrative events → `history_imports` kind `administrative` only.

### Description mapping

| CARFAX description | Catalog task | Qualifier |
|---|---|---|
| Oil and filter changed | `oil-filter` | |
| Tires rotated | `rotate` | |
| Cabin air filter replaced/cleaned | `cabin-filter` | `replaced-or-cleaned` |
| Air filter replaced (CR-V) | `engine-filter` | `interpreted` (listed separately from the cabin filter) |
| Brake fluid flushed/changed | `brake-fluid` | |
| Rear differential fluid flushed/changed | `diff` | |
| Differential fluid flushed/changed (same visit as rear differential) | `diff` | `duplicate-description` (one service, not two; no CVT service inferred) |
| Brakes checked | `brake-visual` | |
| Fluids checked | `fluids` | |
| Floor mat(s) checked | `floor` (Camry) | |
| Wipers/washers checked | `wipers` | |
| Exhaust system checked | `exhaust` | |
| Steering/suspension checked | `steering`, `suspension` | |
| Cooling system checked; Radiator checked; Antifreeze/coolant checked | `cool-inspect` | |
| Driveshaft checked (Camry, FWD) | `cv` | `interpreted` (Toyota schedules "drive shaft boots") |
| Maintenance reminder reset | `reset` | Honda: no Minder codes recorded |
| Vehicle serviced; Maintenance inspection completed; Pre-delivery inspection completed; "N mile service performed" | none | `visit-level` (named milestone used only for satisfaction assignment, §2) |
| Engine/powertrain computer/module checked; Glass repaired; Mud flaps/splash guards installed | owner-record custom task | `unmapped` |

Unmapped and visit-level descriptions remain visible as service items. Inspections from the import are performed with results not documented.

## 6. File ownership for parallel work

| Track | Owns |
|---|---|
| Engine | `src/domain/needs.ts` (implementation; types may only be extended additively), `src/domain/schedule.ts`, `scripts/integrate-schedule.mjs`, `src/content/schedule-rules.json`, `tests/needs.test.ts`, `tests/domain.test.ts` |
| Server | `src/server/store.ts`, `src/server/records.ts`, `src/server/planning.ts` (new), `src/domain/execution.ts` (new), `src/app/api/[[...path]]/route.ts`, additive changes to `src/domain/model.ts`, the `Overview` type in `src/ui/api.ts`, `tests/planning.integration.ts` |
| Import | `src/domain/history-import.ts`, `src/server/history-import.ts`, `scripts/import-history.ts`, `tests/history-import.test.ts`, `tests/history-import.integration.ts` |
| UI | `src/ui/*` |

Integration tests use `scripts/test-db.sh <name> <command>`; never the dev database.
