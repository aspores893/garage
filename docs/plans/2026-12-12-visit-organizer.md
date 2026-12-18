# Visit organizer: every selected job's steps, organized into one sensible run

Owner, 2026-12-12: "put ALL OF THE STEPS for ALL JOBS SELECTED TO PLAN in, then INTELLIGENTLY organize the steps to make sense. If I'm changing three fluids, they should have one lift and lower step … and check all the fluid levels etc … when the car is lowered."

## Where we are

`src/domain/run-order.ts` (`liftOnce`, 2026-12-08) already merges a visit by car state: work on the ground, one raise, every job's raised work, one lower, work back on the ground. It falls short because:

1. **Only tagged lifts merge.** Lines carry `state` (`ground` / `raise` / `raised` / `lower`) only in oil, rotation, transaxle and the Camry coolant jobs. The CVT, differential, CR-V coolant and Camry brake fluid have none, so a visit with them raises and lowers more than once (the CVT job alone lowers and re-raises twice).
2. **Only lifting is shared.** Warm-up, under cover off/on, leak checks, fluid-level checks and the Minder reset come once per job.
3. **Shared screens belong to one job** ("Replace brake fluid 3 of 9" is the visit's only raise) and jobs appear in pieces ("Steps 1 to 2 of 9", "Steps 4 to 7 of 9").
4. **No pruning:** the visit checks the brake fluid level, then replaces the brake fluid.
5. **No engine-temperature logic:** oil drains warm; coolant must be opened cold. Combining them today gives contradictory screens.

## The model

Each checklist line (in `scripts/integrate-guided.mjs`, generated into `guided-research.json`) gets three tags:

| Tag | Values | Meaning |
|---|---|---|
| `car` | `any`, `ground`, `front`, `all` | Where the car must be for this line. `front` = front on stands; `all` = four stands (level). |
| `engine` | `any`, `cold`, `warm`, `running`, `off` | What the engine must be. |
| `shared` | an action id, or none | The line is one of the visit's shared actions (below) and is written once per car, not per job. |

Shared actions, written once per car in one voice (with the jack-points clips): **warm up**, **raise the front**, **raise all four**, **remove the under cover**, **refit the under cover**, **wheels off**, **wheels on and torque**, **lower**, **check all fluid levels**, **leak check**, **reset the Minder / maintenance reminder**. Each job lists which shared actions it needs instead of carrying its own copy.

## The organizer (pure function, replaces `liftOnce`)

Input: the visit's jobs (each an ordered list of tagged lines). Output: an ordered list of screens.

1. **Pool** every line of every selected job. Inside a job, order is a hard constraint (drain before fill).
2. **Resolve shared actions:** one instance each, the strongest variant wins (raise all four beats raise the front; wheels off is shared by rotation and brake bleeding, so the bleed happens while the wheels are already off).
3. **Phases**, in order:
   1. Ground, cold engine (open the coolant, cold level reads).
   2. Warm up, if any line needs `warm` or `running`.
   3. Ground, warm (loosen wheel nuts, top-side work).
   4. **Raise** (once).
   5. Raised work, job by job. Long waits start first: begin the oil drain, then do the differential while it drains.
   6. Raised work that needs the engine running (CVT level check on four stands).
   7. Close up while raised (plugs, under cover, wheels on).
   8. **Lower** (once).
   9. Ground after: refills from the top, coolant bleed, wheel torque, tire pressure.
   10. Finish: **check all fluid levels** (one screen), **leak check**, **reset the reminder**.
4. **Prune:** a level check for a fluid the visit replaces is dropped (its new level is read at the finish). Duplicate tools, specs and warnings across merged screens are kept once.
5. **Screens:** consecutive lines of the same job and phase form a screen of 2–4 actions, named by the action ("Drain the differential"), never by step ranges. Shared screens are named by the action alone ("Raise the car") and belong to no job.
6. **Identity:** every line keeps its job, step and position keys, so results, photos, records and the PDF stay per job. A draft started before the change keeps its saved order (as `liftOnce` does).

A single-job visit runs through the same organizer, so the CVT job alone gets one raise and one lower too.

## Slices

1. **Tags.** Add `car`, `engine`, `shared` to every line in `integrate-guided.mjs`. Split lines that mix two actions ("Raise level, remove the access panel"). The generator fails when a lifting job has an untagged line. Rewrite the CVT so the car stays on four stands from drain to level check (expert review), and settle its warm-up.
2. **Shared actions.** Write the shared screens once per car (raise the front / all four with the hitch line for the CR-V, lower, under cover off/on per car, check all fluid levels, leak check), with the jack-points clips and one name per part. Jobs reference them.
3. **Organizer.** `src/domain/visit-plan.ts` with unit tests for: oil + CVT + differential (one raise all four, one lower, oil drain started first); oil + engine coolant (coolant opened cold before the warm-up); rotation + brake fluid (wheels off once); brake fluid + fluid-level check (the brake level check is pruned); a single job (one raise, one lower); an old draft (unchanged order).
4. **Screens and names.** Service sheet grouped by phase with action names; the step header names the job(s) a screen serves; the resume card names the visit by its jobs ("Oil change, CVT and differential fluid") and says where the car is.
5. **Verify.** Integration test on a disposable DB (`scripts/test-db.sh organizer`) that walks a three-fluid CR-V visit end to end; rendered review at 390 px; the persona reviewers rerun on the result.

## Decisions taken by default (owner can override)

- Cold-engine work goes before the warm-up; the warm-up happens once.
- Within the raised phase, work goes job by job (a job's drain and fill stay together), except that a long drain starts first.
- Fluids replaced in the visit are checked once at the finish, not before.

## After this slice (from the reviews, `docs/reviews/2026-12-12-three-reviews.md`)

In order of cognitive load removed:
1. Finish never blocked by the odometer: ask it once at the start, carry it to Review.
2. Each number on the line that uses it; the first unticked line expanded.
3. Home answers "what's next and when" (CR-V Minder prompt, job rows that open Plan with that job).
4. Log work: Minder code chips; one oil job; fits one screen.
5. History: one row per visit; PDF on every visit; one visit screen.
6. Prepare: parts to buy first, tools collapsed when all owned, no repeated specs.
7. Library guides numbers-first; hide provenance codes.
