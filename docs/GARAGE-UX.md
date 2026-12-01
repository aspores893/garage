# Garage workflow research, audit and redesign

Review date: November 30, 2026

## Method and evidence boundary

The review covered the original handoff and prompt, source, procedure catalog, automotive research, traceability report, existing screenshots, live application and representative phone/desktop workflows. The existing build was used as a novice owner would use it: choosing a vehicle, interpreting a service need, preparing work, recording component-specific results, resuming, resolving an issue and producing a report.

The evaluation combined:

- a Nielsen-style heuristic review;
- a cognitive walkthrough using the owner’s stated questions;
- task decomposition and interaction counting at a 390 × 844 CSS-pixel viewport;
- an automotive content and provenance audit;
- responsive and accessibility automation;
- comparison with published HCI/learning evidence and professional inspection products.

This is an expert review plus scripted browser evaluation. It is **not** a participant usability study, time-and-motion study in a garage, screen-reader certification or physical one-handed test. No participant comments, SUS score or physical completion time are claimed.

## Baseline diagnosis

The old experience exposed the persistence model—plans, sessions, records and forms—before it answered the owner’s questions. Its principal problems were structural, not cosmetic.

| Severity | Baseline problem | Why it mattered in a garage |
|---|---|---|
| Critical | Garage Mode was a long generic form with instructions, readings, notes and state controls competing for attention. | The owner had to translate a data-entry screen into a physical sequence while holding tools and changing position around the vehicle. |
| Critical | Diagnostic/location imagery was effectively absent from the task flow. | A novice could not reliably answer “what am I looking at?” or distinguish a location diagram from a wear example. |
| High | The dashboard used vertically expensive cards but did not reliably expose vehicle, due state, active work, findings and one next action together. | The first screen required scanning and navigation rather than orienting the owner. |
| High | Service planning sorted broad categories rather than cold/warm state, access, wheel removal, underbody work and final refit dependencies. | Combined jobs could cause repeated setup or unsafe sequencing. |
| High | Four-wheel inspections repeated the same reading and navigation burden. | Repetition raised transcription risk and encouraged rushing, but auto-copy would also be unsafe. |
| High | Known vehicle, mileage, session and prior-result context was re-requested or distant. | Recall and redundant entry increased interruption cost. |
| High | Findings, photos and later repairs were separate records without a clear lifecycle. | “What changed?” and “Was this fixed?” were difficult to answer. |
| Medium | Inventory, shopping and expenses existed as generic records rather than one procurement loop. | The owner still had to consolidate quantities and manually reconcile a purchase with stock. |
| Medium | Status relied heavily on colored chips and nested cards. | Meaning was diluted, mobile space was consumed, and color alone is insufficient. |
| Medium | Empty history could make schedule output look more certain than the data justified. | The app risked implying work was completed when it was merely unknown. |

## Heuristic evaluation and implemented response

| Heuristic | Baseline finding | Redesign response |
|---|---|---|
| Visibility of system status | Save/resume context and remaining work were not dominant. | Sticky vehicle/task context, two progress indicators, explicit Saved/Offline/Conflict state, persistent Pause and state-driven dashboard action. |
| Match to the real world | Category order and record terminology reflected the database. | Plain-language intents, physical work phases, wheel-position map, under-hood/underbody language and actual service dependencies. |
| User control and freedom | Deferral, revisit and interruption recovery were weak or scattered. | Previous, task outline, wheel shortcuts, explicit defer reason, Pause, review/continue and correction revisions. |
| Consistency and standards | Generic MUI cards and mixed labels created visual noise. | One restrained automotive token system, named conditions, consistent action verbs, bottom navigation on phone and rail navigation on desktop. |
| Error prevention | A result could appear complete without required measurements; server completion could be bypassed. | Required measurement validation in UI and server, bounds checks, task/step completion validation, no inferred condition, explicit uninspected state, idempotency keys. |
| Recognition rather than recall | Users had to remember position, prior readings, thresholds and fluid context. | Current component/position stays visible; prior condition/readings and deltas appear beside inputs; specifications and images are attached to the step. |
| Flexibility and efficiency | Common oil/Minder/specification paths used generic planning controls. | Dashboard shortcuts, immediate Honda decoding, preselected oil plan, specification index, deliberate same-across-this-tire action and acceptable-and-next after required values. |
| Minimal but sufficient design | Large cards and nested sections displaced relevant content. | Compact fleet switcher, short status line, one emphasized action, dense timeline and progressive disclosure for source/advanced details. |
| Error recovery | Failures did not always say what to do. | Constructive validation text, retry save, local/server conflict choice, retained local queue, correction rather than destructive report replacement. |
| Help in context | General library prose was separated from the current action. | Component purpose, location schematic, good/bad cues, exact source page, tool/spec chips and contextual follow-up are integrated into Garage Mode. |

## Cognitive walkthrough

The walkthrough used four questions at each step: Will the owner form the right goal? Is the right action visible? Will its label match the goal? Does feedback show useful progress?

| Scenario | Baseline breakdown | Current path and feedback |
|---|---|---|
| Start routine oil service | Navigate to planning, expand generic work, find a catalog item, add it, then start. | **Garage → Oil change → Start session**. Vehicle/mileage carry through and the first physical action opens. |
| Enter Honda B167 | Planning had to be found and the effect of each symbol was separated from input. | Honda home prioritizes **Enter Minder code**. `B167` decodes inline to oil/filter, inspections, rotation, AWD differential fluid and brake fluid; the physical plan updates. |
| Prepare Toyota 80,000-mile work | Schedule rows did not expose physical dependencies or combined quantities. | Choose milestone, confirm schedule/history states, inspect phase-grouped plan, expand one preparation list with aggregate tools/fluids/parts and stock gaps. |
| Record all four tires | The same long instruction and all fields recurred four times. | First wheel includes full visual reference. Later wheels retain the map and a concise reminder; the reference can be recalled. Enter one tread value, deliberately copy across that tire, enter pressure, then **Acceptable & next**. |
| Record front brakes | Thresholds and previous values were separated from inputs. | Pad inputs show the verified Toyota wear limit where applicable, prior values and delta. Condition remains an explicit human choice. |
| Find a fluid specification | Search required navigation and a remembered term. | **Fluid specifications** opens a compact specification index; search supports multiple terms such as “HCF-2 CVT.” |
| Record a damaged CV boot | Photos, notes and issues felt like separate administration. | Exact position, boot schematic, damage example, Action required, note/photo and Create linked finding are one contextual sequence. |
| Compare photos | Prior media was not an obvious part of the component result. | Current and earlier photo cards are paired by vehicle/task/step/position and replacement group, with paginated earlier history. |
| Resume after interruption | The owner had to rediscover the right plan and location. | The active vehicle reports **in progress** and the primary action names the pending procedure; Resume restores the saved step and position. |
| Resolve an issue | Status editing did not connect cause and repair. | Open findings are reachable from home; Resolve finding records date and optionally links the finishing service. History states “Found during” or “Resolved by.” |

## Research foundation

The research was used as design input, not as proof that this particular app is usable.

### Motor control, reach and mobile input

- Parhi, Karlson and Bederson’s one-handed thumb study reported performance/preferences supporting approximately 9.2–9.6 mm targets for the studied tasks ([ACM DOI](https://doi.org/10.1145/1152215.1152260)). Primary Garage Mode actions are at least 50 CSS px high; secondary mobile controls are generally at least 44–46 CSS px. CSS pixels do not guarantee a physical millimeter size on every device.
- Apple’s button guidance recommends a 44 × 44 pt hit region ([HIG Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)); WCAG 2.2 defines a 24 × 24 CSS-pixel minimum or spacing exception ([SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)). The design deliberately exceeds the WCAG minimum for workshop actions.
- Sticky actions were checked against WCAG focus-obscuring guidance ([SC 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum)). The bottom action region is part of document flow and remains above the phone safe area; keyboard behavior still needs physical-device/manual verification.

### Cognitive load, recognition and forms

- Nielsen Norman Group’s heuristics emphasize visible status, error prevention and recognition over recall ([heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/), [recognition and recall](https://www.nngroup.com/articles/recognition-and-recall/)). The interface carries vehicle, position, prior result and applicable spec instead of expecting the owner to remember them.
- WCAG redundant-entry guidance supports reusing previously entered information ([SC 3.3.7](https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html)). Vehicle, date, mileage and session context flow automatically; repeated tire copying is deliberate and limited to one tire.
- Baymard’s mobile-form work found that missing nearby descriptions and ambiguous required/optional status create problems when the keyboard leaves little context ([mobile forms](https://baymard.com/research-articles/mobile-ecommerce-checkout-forms), [required and optional fields](https://baymard.com/research-articles/required-optional-form-fields)). Garage inputs keep units, interpretation and required validation adjacent. E-commerce evidence is transferred cautiously to maintenance entry.

### Interruption recovery and checklists

- Trafton, Altmann and Brock found faster resumption with a salient cue to the prior action ([DOI](https://doi.org/10.1177/154193120504900354)); contextual cues also affected interruption recovery in controlled experiments ([PubMed](https://pubmed.ncbi.nlm.nih.gov/16938050/)). Resume therefore names the actual pending task/position and restores its cursor rather than opening a session summary.
- Degani and Wiener’s field study argues that checklist form and use must fit the operational pattern, not just enumerate items ([DOI](https://doi.org/10.1177/001872089303500209)). The plan follows cold/ground, access, wheel/underbody and refit/final-check phases while retaining an outline and deferral path.

### Procedural and visual instruction

- Agrawala and colleagues connect assembly planning, grouping and visual presentation ([ACM DOI](https://doi.org/10.1145/1201775.882352)). The planner stores explicit phase/dependency rules and Garage Mode couples action, location and image.
- A meta-analysis found benefits from coherent, learner-paced segmentation of multimedia instruction ([DOI](https://doi.org/10.1007/s10648-018-9456-4)); Mayer’s review describes coherence, signaling, spatial contiguity and segmenting principles ([DOI](https://doi.org/10.1111/jcal.12197)). One procedural action is foregrounded; source detail and advanced explanation are available without becoming competing panels.
- Henderson and Feiner’s professional-mechanic field research found task-localization benefits from attention-directing maintenance documentation ([paper](https://www.cs.columbia.edu/graphics/projects/armar/pubs/hendersonFeinerTVCG2011.pdf)). Homebase Garage does not claim AR performance; it applies the narrower finding by showing component location before interpretation.
- iFixit recommends first-person perspective, action-oriented images and continuity between steps ([guide-photo guidance](https://edu.ifixit.com/guide-builder-project/shoot-guide-photos)). Bundled original diagrams use consistent orientation; owner photo prompts ask for repeatable surface and angle.

## Professional workflow review

The useful lesson from commercial products was workflow integration, not visual imitation.

| Product evidence | Problem pattern taken forward | Homebase Garage decision |
|---|---|---|
| [Tekmetric DVI](https://www.tekmetric.com/feature/digital-vehicle-inspection) keeps ratings, photos, findings, declined work and history in one inspection workflow. | Avoid making evidence and follow-up separate clerical work. | Notes/photos/finding creation are contextual; unresolved findings remain a home priority and link to resolution. |
| [Tekmetric recommended maintenance](https://support.tekmetric.com/hc/en-us/articles/42955960801943-Recommended-Maintenance-on-DVI) surfaces OEM context beside the relevant inspection task. | Put schedule/history context where a decision is made. | Planner labels required/upcoming/history-unknown/deferred; Garage Mode shows relevant specs and prior result at the component. It does not auto-rate from a schedule. |
| [AutoVitals photo practices](https://support.autovitals.com/hc/en-us/articles/8754627477012-AutoVitals-DVI-Photo-Best-Practices) tie pertinent photos to tires, brakes, fluids and concerning items. | Capture a repeatable, relevant view rather than an unstructured gallery. | Media identity includes vehicle, task, step and position; comparison uses the same identity. |
| [Shopmonkey inspections](https://www.shopmonkey.io/product/digital-vehicle-inspection) combines templates, mobile capture, history and dedicated reports. | Inspection should be part of the service record. | Multipoint plans become sessions; results and report revisions stay with that session. |
| [ALLDATA Mobile](https://www.alldata.com/us/en/mobile) brings OEM information and inspection tasks to the vehicle. | Minimize trips between reference and recording tools. | Exact-manual links, source sections and compact specifications are reachable inside the current workflow. |
| [Mitchell 1 ProDemand](https://mitchell1.com/prodemand/repair-information/) organizes repair information around technician workflow categories. | Vehicle context and intent should constrain search. | Library is always scoped to the selected exact vehicle and supports component/fluid/spec terms. |

Commercial claims about sales, speed or customer approval were not treated as evidence that this private owner app improves maintenance quality.

## Information architecture

The product now maps intent to one of four primary destinations:

| Owner question | Primary surface |
|---|---|
| What needs attention now? What should I do next? | Garage home |
| What service applies, how should I combine it, and what do I need? | Service planner |
| What do I do/see/measure at this component? | Garage Mode |
| What changed, what was spent, and was the finding resolved? | History / Inventory |

The persistent data entities still exist, but the owner does not have to understand them to begin ordinary work.

## Iterations performed

1. Baseline audit and scripted measurements identified navigation, repetition and missing-context costs.
2. Dashboard/planner/Garage Mode were rebuilt around intent, physical phase and context.
3. Live visual review exposed long repeated reference content; later positions now reuse the first explanation and offer an explicit reference recall.
4. The benchmark exposed a separate condition/advance tap; measured acceptable checks now advance only after required values are present.
5. A fresh Honda benchmark exposed the first-use screen hiding the Minder path; Honda now prioritizes immediate code entry while keeping baseline inspection visible.
6. A fluid-spec benchmark exposed a multi-word filter bug; search became token-based and a specification index was added.
7. Final responsive, API, media, PDF and accessibility automation was rerun after these changes.

## Remaining UX research work

- Observe the owner completing at least one real cold-engine under-hood task, one four-wheel inspection and one interruption/resume on the actual phone.
- Manually test TalkBack/VoiceOver, 200% browser zoom, landscape keyboard behavior, wet/gloved hands and sunlight contrast.
- Validate the physical order against the actual driveway/garage setup and lifting equipment before expanding underbody DIY procedures.
- Compare real repeat photos over months; browser fixtures only prove identity and retrieval, not diagnostic usefulness.
