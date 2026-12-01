# Homebase Garage: Continued Development and Independent Review

Continue from your current implementation state. Preserve existing improvements, working functionality, automotive research, and verification evidence.

The original project requirements remain mandatory. This continuation establishes additional product design requirements, technical review priorities, and a more efficient milestone-based development process.

## 1. Execution strategy and context management

Work toward a substantial, coherent implementation milestone before stopping for independent review.

Manage your available context and execution resources deliberately. Previous sessions exhausted their context before completing delivery.

Follow this execution order:

1. Inspect the current implementation and persistent project documentation.
2. Identify the highest-priority remaining deficiencies.
3. Establish the scope of the current checkpoint.
4. Conduct necessary research.
5. Design and implement the improvements.
6. Launch and visually inspect affected workflows.
7. Refine the implementation.
8. Perform final verification.
9. Package the complete checkpoint.
10. Stop for independent review.

Do not repeatedly run comprehensive test suites throughout development. Reserve full testing, production builds, and comprehensive verification for the final stage immediately before packaging the checkpoint.

Targeted diagnostic checks are permitted when necessary to resolve a specific implementation problem.

Avoid wasting context on:

- Repeatedly polling long-running processes.
- Excessive terminal output.
- Printing entire files when targeted sections are sufficient.
- Repeatedly reading unchanged source files.
- Repeating previously completed research.
- Verbose progress reports.
- Repeated full builds.
- Repeated full test suites.
- Unnecessary regeneration of existing documentation.
- Excessive screenshot collection during intermediate development.

Redirect lengthy command output to log files. Inspect relevant summaries and failure details rather than loading complete logs into the conversation.

Use bounded execution times and efficient process management. Where appropriate, run independent final verification tasks in parallel.

If a final test fails, investigate the failure, correct it, and rerun the affected checks. Do not repeatedly execute unrelated tests.

Maintain persistent project documentation incrementally. Do not rely on conversation context to preserve important implementation decisions.

Reserve sufficient resources to package a recoverable source ZIP before exhausting your execution or context limits.

## 2. Fundamental product philosophy

Homebase Garage is a dedicated maintenance companion for my two personal vehicles and my personal garage.

It is not a generic commercial automotive application, fleet management platform, or multi-user SaaS product.

My vehicles are:

- 2021 Toyota Camry Hybrid LE, 2.5L hybrid, FWD, United States model.
- 2021 Honda CR-V, 1.5L turbocharged gasoline engine, AWD, CVT, United States model.

I am a web developer learning to perform increasingly comprehensive automotive maintenance.

The application should help me understand my vehicles, confidently perform maintenance, recognize developing problems, and maintain accurate long-term records.

The software should anticipate my needs, remember established information, and reduce the amount of mental effort required to maintain my vehicles.

Do not design around hypothetical users with arbitrary vehicles when the application already knows which vehicles I own.

Do not make me manage the application's internal workflow or data model.

The application should become more useful and personalized the longer I use it.

## 3. Persistent vehicle and garage configuration

Implement or improve a comprehensive persistent configuration system for each vehicle.

Distinguish manufacturer specifications, actual installed equipment, owner preferences, and historical observations.

Vehicle configuration should support applicable information such as:

- Actual tire sizes.
- Tire manufacturer and model.
- Directional or non-directional tires.
- Front and rear wheel configuration.
- Wheel and tire compatibility.
- Tire installation date and mileage.
- Verified cold tire pressure specifications.
- Verified lug nut torque specifications.
- Preferred oil and compatible oil filters.
- Preferred fluids and replacement consumables.
- Installed batteries.
- Installed replacement components.
- Relevant driving conditions.
- Vehicle trim and VIN when available.
- Maintenance preferences.
- User-confirmed specifications.

Create a shared garage configuration that remembers my tools and equipment, including jacks, jack stands, wheel chocks, sockets, torque wrenches, diagnostic tools, and maintenance supplies.

Reuse established information automatically throughout the application.

Do not ask me whether my tires are directional every time I rotate them. Establish this information once and retain it until the installed tires change.

Do not ask me which tools I own every time I prepare for maintenance.

Do not repeatedly ask me to select a fluid specification that is already known for my vehicle.

If essential information is genuinely unknown, ask for it contextually and offer to save it as part of the vehicle configuration.

Provide an intuitive way to correct outdated information and record replacement components without losing historical records.

Do not fabricate unknown settings or assume that all previously discussed equipment has been purchased.

## 4. Design around user intent

Organize the application around what I am trying to accomplish, rather than around database entities.

The primary questions the application should answer are:

- What does my vehicle need?
- Why does it need that maintenance?
- What should I prepare?
- What do I already own?
- What do I need to purchase?
- How do I perform the maintenance?
- What component am I looking at?
- What does an acceptable condition look like?
- Has this component deteriorated since the previous inspection?
- What have I completed?
- What should I do next?

Automatically carry relevant vehicle identity, configuration, mileage, inventory, historical records, measurements, photographs, and outstanding findings into each workflow.

Audit every workflow for unnecessary questions, redundant data entry, avoidable screen transitions, excessive scrolling, and decisions the software could reasonably make itself.

Favor recognition over recall.

The user should not need to remember specifications, component positions, prior measurements, maintenance intervals, or procedural progress when the software already possesses that information.

## 5. Specialized maintenance interfaces

A major product requirement is that different maintenance activities should receive interaction designs appropriate to their physical workflows.

Do not force every maintenance activity into the same generic sequence of text instructions, checkboxes, condition buttons, and notes fields.

Develop reusable specialized interface patterns where they materially improve usability.

Examples include:

- Spatial vehicle diagrams.
- Interactive wheel-position diagrams.
- Component-specific measurement interfaces.
- Visual inspection comparisons.
- Fluid replacement progress tracking.
- Guided battery testing.
- Interactive annotated component diagrams.
- Contextual specification panels.
- Repeated component inspection workflows.
- Dedicated final verification interfaces.

Reuse common infrastructure for persistence, accessibility, navigation, measurements, and reporting, while allowing the presentation to adapt to the maintenance task.

The following tire rotation example establishes the expected level of product thoughtfulness. Apply the same reasoning to other maintenance activities.

## 6. Tire rotation experience

Design tire rotation as a visual, spatially organized maintenance workflow.

The application already knows which vehicle I selected and should use its saved tire and wheel configuration.

Automatically determine the applicable rotation pattern from verified manufacturer guidance and installed tire characteristics.

Do not hardcode a rotation pattern solely because a vehicle is front-wheel drive or all-wheel drive. Account for directional tires, wheel and tire sizes, applicable manufacturer guidance, and verified configuration.

If the installed configuration is unknown, request only the missing information and retain it for future maintenance.

### Primary working screen

Create an interactive, responsive top-down vehicle diagram appropriate to the Camry or CR-V.

Use original SVG illustrations or other maintainable vector graphics.

Display the four wheel positions clearly:

- Left front.
- Right front.
- Left rear.
- Right rear.

Show the applicable rotation pattern with intuitive arrows and clear source-to-destination mapping.

Track individual tires by their original and destination positions so that the application can distinguish a physical tire from its current wheel location.

Show meaningful progress indicators directly on the diagram.

Use accessible icons and labels alongside color. Green checks should represent confirmed completion, not merely an assumed condition. Distinguish incomplete work from actual problems.

Display the verified lug nut torque specification prominently throughout the workflow.

Keep relevant pressure specifications and other applicable information immediately accessible.

### Wheel interactions

Selecting a wheel should reveal the relevant contextual information and available actions without navigating away unnecessarily.

The workflow should distinguish applicable states such as removal, relocation, installation, and final torque confirmation.

Integrate optional tire measurements, observations, photographs, and inspection findings.

Where a wheel is already removed, surface relevant opportunities to inspect brakes, suspension components, and nearby accessible parts.

Avoid requiring redundant inspections if the relevant work has already been completed.

Do not require separate confirmation screens for every small action when a simpler interaction is sufficient.

### Physical workflow awareness

Account for verified lifting procedures, available equipment, vehicle support requirements, and the applicable rotation pattern.

Use saved garage equipment to determine which verified workflow is appropriate.

Do not repeatedly ask the user to choose an equipment setup that is already established.

Do not propose a physically impossible or unsafe rotation sequence.

Ensure the workflow distinguishes tasks that require the vehicle to be supported, tasks requiring wheels to be installed, and final torque verification according to the applicable procedure.

### Completion

Provide a clear visual confirmation of final wheel installation and torque verification.

The user should be able to identify unfinished work immediately.

Record the completed rotation, date, odometer, applicable measurements, findings, photographs, and final tire positions.

Record any applicable follow-up guidance based on verified manufacturer or wheel manufacturer instructions.

The entire experience should feel like one cohesive working interface, not six separate administrative forms.

## 7. Apply specialized design throughout the application

Evaluate other maintenance activities using the same approach.

For brake inspections, consider a spatial wheel and axle interface with inner and outer pad measurements, rotor condition examples, applicable service limits, historical comparisons, and contextual photographs.

For tire inspections, consider an efficient four-wheel interface with pressure and inner, center, and outer tread measurements. Make uneven wear patterns easy to understand.

For oil changes, present the correct oil specification, capacity, preferred filter, required tools, applicable drain and filter locations, torque specifications, procedural progress, and final checks without requiring separate lookups.

For fluid replacements, surface the correct fluid, quantity, applicable component locations, fill and drain information, verified procedure requirements, and final verification.

For battery testing, explain which measurements to obtain, how to interpret them under applicable conditions, and how the results compare with previous tests.

For underhood inspections, consider a vehicle-specific engine bay diagram that helps locate reservoirs, filters, the applicable battery, and other relevant components.

For multipoint inspections, consider grouping work by physical location and presenting appropriate interaction patterns for each inspected component.

These are examples, not a requirement to create unnecessary bespoke screens for every minor maintenance task.

Use product design judgment to determine where specialized interactions provide meaningful value.

## 8. Research-informed UI and UX

Continue the existing human-computer interaction and usability research.

Apply relevant findings concerning cognitive load, procedural instruction design, visual learning, recognition rather than recall, progressive disclosure, error prevention, interruption recovery, mobile ergonomics, accessibility, and field service workflows.

Use credible academic research, established design systems, professional guidance, and relevant automotive software examples.

Do not repeat research already completed unless verification or additional detail is necessary.

Maintain a concise research-to-design decision register showing how important findings materially influence implementation.

Use Material UI throughout, but avoid an interface that resembles an unmodified MUI demonstration or generic administrative dashboard.

Develop a coherent automotive product design language.

Avoid excessive cards, nested cards, repeated labels, unnecessary headings, excessive decorative elements, and oversized panels.

Do not use decorative middle-dot separators in text. Use normal punctuation, clear typography, appropriate spacing, and natural language instead.

Avoid excessive AI-style interface copy.

Make the interface feel polished, purposeful, mature, and approachable.

Prioritize mobile usability in a real garage environment.

Make primary actions easy to reach, keep essential specifications immediately accessible, and minimize unnecessary scrolling, tapping, and typing.

## 9. Automotive content architecture

Review whether the existing procedure and step schemas adequately support rich, vehicle-specific instructional guidance.

Earlier implementations relied heavily on relatively simple step labels and instruction strings.

Evaluate the need for structured support for:

- Component identification.
- Component locations.
- Reference imagery.
- Annotated diagrams.
- Condition comparison examples.
- Step-specific tools.
- Applicable specifications.
- Measurement techniques.
- Verified condition thresholds.
- Contextual follow-up guidance.
- Procedural dependencies.
- Optional explanations.
- Vehicle-specific variations.
- Source provenance.
- Content revision and verification status.

Avoid solving every instructional requirement by inserting increasingly large paragraphs into instruction fields.

Use maintainable, validated content structures and reusable rendering components.

Support specialized interface patterns without embedding large amounts of vehicle-specific business logic directly in UI components.

Preserve historical procedure snapshots and compatibility with existing records.

Do not introduce unnecessary abstractions or rewrite working architecture without a substantive reason.

## 10. Automotive instructional depth

Continue improving the automotive library for both exact vehicle configurations.

For each maintenance procedure, evaluate whether an inexperienced owner can answer the following questions from within the application:

- What am I looking at?
- Where is it located?
- How do I access it?
- What tools and supplies do I need?
- What should I do?
- Which specifications apply?
- How do I know whether the result is correct?
- What does developing wear or damage look like?
- What should I do if something is abnormal?
- What final checks are necessary?

A brief instruction telling me to inspect a component is not necessarily an adequate walkthrough.

A procedure consisting primarily of instructions to consult a factory manual is not a completed instructional procedure.

Use authoritative manufacturer documentation, verified specifications, relevant technical sources, and vehicle-specific repair resources.

Resolve missing information wherever reasonably possible.

Clearly identify genuinely inaccessible information and blocked procedures.

Never invent torque values, service limits, capacities, lifting points, maintenance intervals, or safety-critical instructions.

Distinguish DIY-appropriate maintenance from work requiring specialized knowledge or equipment.

## 11. Visual reference imagery

Continue addressing the original project's substantial imagery requirements.

Integrate visual references directly into relevant instructions and inspection interactions.

Prioritize exact-vehicle component location imagery and technically useful condition comparison examples.

Distinguish verified exact-vehicle photographs, compatible component photographs, manufacturer diagrams, original explanatory schematics, and supplemental educational examples.

Do not present generic or AI-generated photographs as evidence of actual vehicle component wear.

If an exact-vehicle wear photograph is unavailable, combine a verified exact-vehicle location reference with clearly labeled supplemental condition examples where appropriate.

Research legitimate image sources and usage rights.

Bundle permitted assets locally where possible.

Do not treat the absence of perfect photographs as a reason to provide no useful visual guidance.

Maintain an image coverage register and verify that assets are actually integrated into the application.

## 12. Context-aware Garage Mode

Continue developing Garage Mode into the application's flagship experience.

The walkthrough should understand the vehicle, maintenance task, physical component, component location, relevant specifications, required tools, previous findings, and current procedural state.

Show information when it is needed rather than presenting everything simultaneously.

Use contextual guidance and appropriate progressive disclosure.

When a concerning inspection result is recorded, surface relevant next actions.

When an inspection is repeated across multiple wheel positions, avoid unnecessarily repeating shared instructions.

Make previous measurements and photographs available at the relevant step.

Do not require the user to leave the workflow to find information already stored elsewhere in the application.

Do not automatically pass inspections or bypass essential measurements.

Make interrupted work easy to resume, with accurate persistence and understandable progress indicators.

Avoid unnecessary navigation and modal dialogs.

## 13. Physical maintenance planning

Improve the maintenance planner's understanding of actual physical work.

Simple sorting into cabin, underhood, wheels, underbody, and finalization categories is insufficient by itself.

Where supported by verified procedures, account for:

- Engine temperature requirements.
- Vehicle support state.
- Wheel removal.
- Shared component access.
- Shared disassembly.
- Fluid draining and filling dependencies.
- Required reassembly.
- Final verification.
- Applicable procedural conflicts.

Use saved equipment, inventory, component configuration, and maintenance history to prepare efficient service plans.

Consolidate tools and supplies across tasks.

Generate useful shopping and preparation lists.

Avoid unnecessary repeated setup and disassembly.

Do not invent unsafe combinations or sequences.

## 14. Data integrity and scheduling review

An independent review of the earlier source archive identified several architectural concerns. Some may already have been resolved in your current implementation.

Inspect the current code before making changes.

Review server-side session validation, scheduling calculations, historical records, completion invariants, and procedure revisions.

Ensure task completion states remain consistent with required steps, measurements, skipped work, deferred work, recorded findings, and maintenance indicator reset confirmations.

Do not rely exclusively on client-side validation.

Review previous limits on history queries, including the earlier limits of 200 sessions and 500 records.

Verify that pagination and presentation limits cannot prevent the scheduling engine from accessing relevant historical maintenance.

Separate scheduling inputs from paginated presentation queries where necessary.

Ensure historical corrections do not create contradictory records or incorrect future maintenance calculations.

Preserve existing records through migrations and upgrades.

## 15. Synchronization and interruption recovery

Review draft persistence and session synchronization.

Evaluate browser reloads during pending saves, network interruption, unavailable local storage, stale revisions, concurrent editing, interrupted uploads, server restarts, and session completion while synchronization is pending.

Never display successful persistence indicators unless the corresponding save actually succeeded.

Avoid silently overwriting newer records.

Make recovery interactions understandable and actionable.

Keep the implementation proportionate to a private, single-user application.

## 16. Maintainable software architecture

Evaluate whether the existing component architecture adequately separates presentation, domain logic, persistence, navigation, and synchronization.

Earlier versions concentrated significant responsibilities in `src/ui/session.tsx`.

Refactor where doing so improves maintainability, reliability, or testability.

Avoid gratuitous abstraction, excessive component fragmentation, unnecessary dependencies, duplicated business rules, and unnecessary rewrites.

Use typed, cohesive, data-driven domain logic.

Keep the application understandable and extensible for an experienced web developer.

## 17. Private deployment requirements

This remains a private, single-user application hosted on my Homebase server.

Retain the existing no-sign-in architecture.

Do not introduce authentication, login screens, registration, account management, multi-user permissions, same-origin enforcement, or unnecessary enterprise infrastructure.

The private network is the access boundary.

Retain appropriate input validation, safe file processing, database integrity, persistent storage, backup, and recovery functionality.

Maintain the preferred Next.js, TypeScript, MUI, PostgreSQL, Drizzle, pnpm, and Docker architecture.

Preserve database and uploaded media compatibility across upgrades.

## 18. Persistent project documentation

Maintain concise, useful documentation inside the repository.

Use the existing documentation structure where appropriate instead of creating redundant documents.

Ensure the repository contains:

- Original project requirements.
- Current implementation state.
- Requirements traceability matrix.
- Automotive research and source register.
- Image provenance and coverage register.
- Significant design and architecture decisions.
- Prioritized remaining work.
- Verification results.
- Continuation instructions for the next implementation phase.

Update these records incrementally.

Do not spend disproportionate amounts of context producing verbose documentation that duplicates the implementation or original requirements.

The repository should function as the project's persistent memory.

## 19. Final verification for the current checkpoint

Perform comprehensive verification after the current implementation milestone is substantially complete and visually refined.

Run relevant linting, TypeScript checks, unit tests, integration tests, end-to-end tests, content validation, and production builds.

Test affected database migrations and upgrade compatibility where applicable.

Verify representative workflows in the actual application.

Prioritize meaningful assertions about behavior and data integrity rather than superficial checks that merely confirm the presence of interface elements.

For specialized maintenance interfaces, verify actual interaction behavior, component-specific state, persistence, applicable configuration, and completion logic.

Inspect representative mobile layouts, desktop layouts, and affected light and dark themes.

Capture a concise set of meaningful screenshots of completed workflows.

Do not repeatedly run the complete verification process during intermediate development.

If verification fails, correct the relevant deficiencies and rerun affected checks.

Record actual results. Never mark unexecuted tests as passed.

Distinguish automated workflow measurements from actual human usability testing.

## 20. Independent review checkpoint

At the end of the current coherent implementation milestone, produce a recoverable, complete source-code ZIP.

Use a clear sequential checkpoint filename.

Include:

- Complete current application source.
- Dependency lockfile.
- Database migrations.
- Docker configuration.
- Updated project documentation.
- Updated requirements traceability matrix.
- Relevant automotive research and source registers.
- Significant implementation changes.
- Executed verification results.
- Actual screenshots of affected workflows.
- Known limitations and unresolved defects.
- Proposed priorities for the next milestone.

Include a meaningful change summary or diff against the preceding version where practical.

Exclude node_modules, build caches, secrets, private test data, and unnecessary temporary files.

Ensure the checkpoint is buildable and preserves previous functionality.

Do not exhaust your context before packaging the checkpoint.

If execution limits are approaching, prioritize preserving the current implementation and documenting remaining work. Clearly identify any verification that could not be completed.

After delivering the checkpoint, stop and wait for independent review.

Do not automatically proceed to the next milestone.

The independent reviewer will inspect the actual source code, architecture, user experience, automotive instructional quality, data integrity, test adequacy, visual design, requirements compliance, and deployment reliability.

Treat subsequent review findings as actionable requirements. Evaluate them critically rather than blindly implementing recommendations that conflict with verified automotive information or sound engineering.

## 21. Priorities for the current milestone

Inspect what has already been implemented before deciding the precise checkpoint scope.

Prioritize coherent improvements that materially affect the application's usefulness.

In particular, give substantial attention to persistent vehicle configuration, garage equipment awareness, specialized maintenance interfaces, visual procedural guidance, and reducing repetitive user interactions.

The tire rotation experience is an important representative example of the product quality expected throughout the application.

Do not attempt to address every outstanding requirement simultaneously if doing so would prevent delivery of a coherent checkpoint.

Preserve the remaining requirements and document their planned implementation.

## Final expectations

Homebase Garage should feel like a dedicated, intelligent maintenance companion for my actual vehicles.

It should not feel like a collection of generic forms or a database administration interface.

Every significant interaction should have a purpose.

The application should remember established information, anticipate maintenance needs, provide contextual guidance, and reduce unnecessary decisions.

When I am working on my vehicles, I should be concentrating on the physical maintenance rather than navigating software.

Continue from your existing implementation, complete a substantial and coherent milestone, perform final verification efficiently, package the checkpoint, and stop for independent review.

Do not return only recommendations, research, mockups, or a development plan. Implement the improvements.
