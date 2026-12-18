# Product standard — a garage companion, not a maintenance database

The app exists to teach and guide actual work on two known vehicles. The owner should be able to answer “what does my car need, what do I need, what am I looking at, what do I do next, how do I know it is right?” without leaving the relevant screen. History, scheduling, reports and inventory support that experience. Avoid presenting the user with the internal data model. The original requirements remain in `ORIGINAL-HANDOFF.md`.

## Interaction model

A single current vehicle context and a clear primary action. During Garage Mode, prioritize physical work instead of global app navigation. Use spatial controls when work is spatial (wheels, engine bay), structured measurements when work is quantitative (tread, brake pads, battery), and phase-aware instructions when work is sequential (oil and fluids). Do not create a bespoke page for every trivial operation; reuse composable, accessible components and domain logic. Do not build a universal workflow engine before proven use cases.

Example wheel screen: one short title, relevant lug torque with source available on demand, physical vehicle graphic with front orientation and clear wheel states, a single current instruction and primary action. During movement show arrows; during torque show physical corners and checkmarks. Select the corner physically in front of the user. Keep tire identity internal. Use explicit labels/statuses, not color alone. Preserve space for persistent actions and keyboard. A diagram should communicate position and progress; adjacent paragraphs should teach only what the diagram cannot convey. Do not mechanically reproduce this layout if a better tested composition works.

## Personalization

Maintain saved actual vehicle setup, installed components, preferred compatible supplies, garage tool inventory and equipment capabilities. Use them in preparation, parts selection, scheduling, and instructions, not just settings display. Ask once when information is missing and offer to retain it; update naturally when tires, batteries or other parts are replaced. Do not ask the same directional tire question for every rotation. Distinguish verified OEM values, observed owner data and preferences. Track tire identity independently of fixed vehicle corners; photos and measurements follow the correct component instance. Unknown shop rotations and replacements must not create invented history. Avoid forcing optional onboarding before unrelated tasks.

## Teach the task, not the app

For each applicable procedure establish actual physical phases and dependencies from reliable sources. Explain component purpose, exact location/access, required equipment, action, relevant specs, measurement method, expected outcome, condition examples, stop conditions and next step. Teach shared method once, repeat only necessary per-corner actions. Use the Phase 0 library of real location photographs, authentic healthy/worn/damaged condition examples and owner historical photos. Use verified diagrams only as supplements for spatial context and measurement methods. Show limits and interpretation only when applicable. If exact information is missing, make the gap visible and preserve useful verified parts. Never substitute a generic paragraph for a verified mechanical walkthrough or generate fake diagnostic evidence.

## Professional content design

Follow the [editorial style guide](EDITORIAL_STYLE_GUIDE.md) for owner-facing copy in every feature. Review changes in the rendered interface as part of acceptance and confirm that each string serves a distinct purpose, uses consistent terminology and preserves technical meaning and safety.

Use direct natural language and consistent terms. No decorative middle dots, repeated vehicle/task names, stacked status captions, internal jargon (fixture, persisted state, task instance), generic AI voice or text that simply narrates the UI. Prefer “Rotate tires”, “Lug nut torque”, “Mark as moved” when context establishes destination, and “Confirm torque” with visible corner. Do not repeat the route in header, diagram, description, footer and button. A button should communicate a meaningful action, not restate the whole screen. Keep detailed automotive guidance where it actually teaches safe work. Edit at screen level after rendering.

Skip the introductory sentence when the heading and controls already establish the purpose. Put the physical action and the information needed to perform it in the current step. Use helper text for meaningful conditions, consequences and recovery.

## Visual quality

Use MUI with a deliberate visual system: coherent typography, spacing, icons, color, emphasis and interaction states. Avoid card soup, decorative borders, repeated progress bars, redundant headings and excessive whitespace. Use compact but readable information hierarchy and accessible tap targets. Respect light/dark, focus, safe areas and keyboard. Show one meaningful state at a time, offer details when needed, and make error recovery understandable. Use source links unobtrusively rather than intrusive citation narration. A polished interface is not measured solely by reduced clicks or word counts. Evaluate whether someone can follow the physical task without mental translation.
