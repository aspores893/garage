# Product direction (owner handoff, 2026-12-02)

This is the owner's current product direction. Where it conflicts with earlier milestone briefs, Codex instructions or historical checkpoints, this document wins. `ORIGINAL-HANDOFF.md` still defines the full functional scope and acceptance matrix; the private-network, no-authentication and realistic-scope decisions below narrow it.

## Identity

Homebase Garage is a private, self-hosted maintenance application for two real vehicles:

- 2021 Toyota Camry Hybrid LE, US market, A25A-FXS 2.5L hybrid, FWD.
- 2021 Honda CR-V, US market, 1.5L turbo gasoline, AWD, CVT. Exact trim unknown.

The owner is an experienced web developer and a beginner at automotive maintenance.

The product has **two equally important purposes**:

1. Comprehensive maintenance planning, management, tracking, inspection history, inventory and reporting.
2. Interactive, personalized, illustrated guidance for understanding and performing routine maintenance.

Do not reduce it to a generic maintenance tracker, and do not reduce it to a collection of interactive service manuals. The two must be integrated. It must stay useful once the owner no longer needs detailed walkthroughs for familiar work.

A completed tire workflow does not make this a tire application. A completed instructional workflow does not make tracking and planning secondary.

## Central journey

1. **Select vehicle.** Show last recorded odometer and its date, maintenance status and outstanding concerns.
2. **Enter current information.** Enter or confirm the odometer. For the Honda, record the observed Maintenance Minder code and oil life when available. Remember persistent information; do not re-ask.
3. **Determine needs.** Evaluate manufacturer schedules, Honda Minder requirements, mileage, elapsed time, previous records, operating conditions, open findings, deferred work and unknown history. Distinguish:
   - manufacturer-required maintenance currently due,
   - overdue maintenance,
   - upcoming maintenance,
   - conditional manufacturer requirements,
   - condition-based recommendations,
   - optional preventive recommendations,
   - maintenance whose status cannot be established.

   Never invent intervals. Unknown history is not proof a service was never performed. Never infer all Minder requirements from mileage. Explain each recommendation concisely.
4. **Select maintenance.** Choose recommended operations, add other applicable work, see DIY vs professional, defer without recording completion.
5. **Prepare.** One consolidated preparation view: owned tools, parts, compatible consumables, quantities, inventory, purchases, safety equipment, vehicle positioning/support, shared access. Use saved equipment and configuration.
6. **Perform.** Organize selected work into a coherent physical workflow (shared access, positioning, tools, dependencies). Example: with a wheel safely off for rotation, include accessible brake and suspension inspections instead of removing it again. Provide vehicle-specific guidance where appropriate.
7. **Record.** Save completed work, measurements, conditions, observations, photos, parts, costs, deferred work and unresolved findings. Preserve partial and interrupted sessions. Never record an inspection as passed because a step was viewed or skipped.
8. **Review.** Summaries, printable dealership-style inspection reports, historical comparisons and recalculated recommendations.

Individual procedures remain accessible independently, but browsing a procedure library is not the primary way to decide what a vehicle needs.

## Ways to record maintenance

- Follow a walkthrough and automatically create a service record.
- Perform familiar work without a walkthrough.
- Manually record maintenance already performed.
- Record services performed by a mechanic or dealership.
- Record inspections independently of replacement services.
- Review and update outstanding concerns.

Walkthrough completion is never required to record maintenance.

## Automotive knowledge and scope

`research/automotive/` and `research/photography/` are the primary knowledge foundation. Read their indexes, schemas and relevant records before implementing a feature. Do not restart broad research or audit every record; verify only for a specific implementation dependency, safety concern or material discrepancy. Preserve stable IDs and source provenance. Do not invent specifications or silently resolve conflicting information.

Scope is what the Toyota schedule and Honda Maintenance Minder will realistically require: oil and filter; tire inspection, pressure and rotation; brake inspections; engine and cabin air filters; fluid inspections and scheduled replacements; accessible suspension, steering and CV boot inspections; drive belts and hoses; battery testing; wipers; Toyota hybrid battery cooling intake; other scheduled items. Professional-service requirements stay in planning, tracking and explanation without pretending they are DIY. Effort is proportional to practical usefulness: not structural fasteners, trivial inspection points, unrelated repairs or obscure operations.

## Instruction

Help the owner understand what is being done and why, the tools and supplies, where the component is, how to do it, what to inspect and measure, acceptable vs deteriorated condition, what to do when a problem is found, and how to verify the result. Use specialized interactions where they materially help (wheel position diagrams, individual tire identities and rotation mappings, component-specific measurements, photographic condition comparisons, access-aware instructions, distinct completion checks). Do not force every operation into one generic checklist, and do not over-build simple operations.

## Photographs

Real photographs for identification, access, measurement technique, wear and damage. Generic real photos are fine for universal concepts; configuration-sensitive guidance requires verified vehicle-specific or compatible references. Diagrams for spatial positions and movement. Acquire assets progressively as workflows are built; keep attribution, applicability and limitations. No decorative imagery.

Personal photo documentation is a core feature: optional camera capture or upload inside the active step, associated with vehicle, session, operation, component, individual component identity, physical position, step, finding, mileage, date and measurements. Multiple photos, captions, before/after. Compare with prior photos of the same component and with reference examples. History follows the component through replacement and movement (a tire's photos stay with that tire after rotation while keeping the position recorded at each inspection). Photos also attach to manual and professional records, persist on Homebase, are included in backup/restore and stay separate from reference assets.

## Vehicle knowledge

Persist configuration, installed components, individual tires and positions, replacements, parts compatibility, tools and equipment, consumable inventory, previous maintenance, measurements and observations, photos and outstanding concerns. Do not re-ask persistent information. Distinguish remembered information from conditions that need fresh observation for safe execution. History stays meaningful after components are replaced, moved or reconfigured.

## Interface

**Deciding test (owner, 2026-12-02):** "If this is too difficult to use or overwhelming I'll just google it … it can be just as long as googling it with the added benefit of diagrams and the ability to take pictures for docs and write notes." Effort comparable to a web search is acceptable; more effort or overwhelm is not. The advantage is diagrams, photo documentation and notes, so those stay prominent and easy in every step. The seven need categories, provenance and confidence are internal rigor. On screen they collapse into a short "Do now" list with one primary action, and the rest is one tap away.

Professional, polished, mobile-first MUI, usable while working on the car: clear hierarchy, large touch targets, practical navigation, proper measurement inputs, concise labels, contextual feedback. A consumer application, not an admin dashboard. Avoid nested cards, redundant headings, decorative separators, repeated confirmations, needless modals, interface narration and generic explanatory copy. Keep real mechanical instruction, safety information, identification, measurement guidance and condition assessment. Evaluate the rendered application, not just source.

## Safety and correctness

Keep all mechanical execution restrictions. Do not enable a procedure that depends on unresolved safety-critical configuration or equipment. Do not invent lifting arrangements, torque values, fluid quantities, service limits or inspection results. Represent professional-service recommendations accurately. Separate verified research from facts needing vehicle confirmation. Software validation is not mechanical validation.

## Architecture

Keep Next.js, TypeScript, MUI, PostgreSQL, Drizzle, pnpm and Docker. Private Homebase hosting; no authentication, registration, billing or multi-user administration. Keep separation between platform-independent domain logic, shared automotive knowledge, owned vehicle instances, maintenance records, API contracts, database access, presentation and photographic assets. A future React Native app or commercial product is possible but is not an assignment; no speculative infrastructure.

## Execution

Maintain one finite implementation queue in `docs/LOCAL-STATUS.md`, updated after each coherent slice (milestone, implemented, remaining, architecture decisions, mechanical limitations, defects, verification actually performed, exact next tasks). Focused tests, diagnostics and rendered UI review per change; full release verification is a separate milestone. Never claim unrun checks passed. Do not deploy to Homebase.

Parallel agents may be used where they materially help; the coordinating agent keeps product identity, architecture, scope and final acceptance. Serialize changes to shared migrations and foundational types.

## Acceptance scenarios

- Select the Camry and enter its mileage: does the app correctly determine applicable maintenance?
- The Honda shows a Minder code: can the owner understand it, prepare and complete the work?
- A wheel comes off: are relevant inspections coordinated?
- An unfamiliar component: can the owner identify it and judge its condition?
- A component is photographed: can it be compared with that same component's earlier photos later?
- An oil change without instructions: can it be recorded easily?
- A mechanic performs scheduled service: can it be recorded and recommendations updated?
- Years later: can the owner understand history, component condition and outstanding needs?

Screens and passing tests are insufficient if these experiences are not coherent.
