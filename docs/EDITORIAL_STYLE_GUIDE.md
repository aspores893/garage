# Homebase Garage editorial style guide

Apply this guide to every owner-facing surface, including controls, errors, accessibility text, instructions, captions, reports and exports. Write in the restrained, practical voice of a manufacturer’s owner maintenance manual. The owner may be learning the work and may be reading one-handed in a garage. [Editorial research](editorial/RESEARCH.md) · [Terminology](editorial/TERMINOLOGY.md)

## Voice and hierarchy

Use ordinary automotive terms, direct verbs and sentence case. Use a complete sentence for each instruction. Place the condition first when it changes what follows. Give the part or physical location before the action when it prevents confusion. Use a separate sentence or step for a separate action or verification. Provide the detail the task requires, including what to do when the result is abnormal. Define unfamiliar names briefly at first use when needed to identify the part or take action.

Let headings, controls, status text, diagrams and photos do their own work. Delete duplicate prose and any empty container it leaves. Skip introductions, summaries, reassurance, decorative subtitles, middle dots, promotional language and general benefits of routine maintenance. Repeat a part name or vehicle only where context could be lost, such as a specification, standalone guide, accessibility label or report. Add explanatory text when it changes a decision, teaches a movement or measurement, identifies a component, or explains a meaningful consequence.

| Use | Avoid |
| --- | --- |
| Current odometer | Enter your vehicle’s current odometer reading to get started. |
| Save inspection | Use the button below to save your results. |
| Follow the rotation arrows. Keep directional tires on the same side. Use the second sentence whenever the installed configuration makes it relevant. | This diagram shows you where the tires are and how they move. |
| No service records | This is where you’ll find all of your past maintenance. |

Where the arrows and controls already communicate the rotation, omit the first sentence as well.

## Labels, controls and feedback

Use a noun phrase for a section, a field or a state. Use a verb and an object for an action when the object is useful. Prefer `Save inspection`, `Add photo` and `Confirm torque`. Use short settings labels that remain recognizable at mobile width. Match visible text in the accessible name and add distinguishing context for repeated controls, such as `Confirm torque, right front`. Keep keyboard and screen reader alternatives for actions and information supplied visually. Use email, printing, file and status terms the owner sees in context. Keep internal terms such as schema, snapshot, fixture, persisted record, asset ID and revision out of owner copy.

Confirmations and consequence messages say plainly what will happen, in full sentences in the future tense, and name exactly what is affected. Then they say whether it can be undone. Owner model (2026-12-07): `Any photos taken during this job will be deleted. This cannot be undone.` Other examples: `“Oil filter” will be deleted. This cannot be undone.`, `Any readings and notes you entered will be kept. This task will stay due.`, `Saved PDF reports won’t include these corrections. Create a new PDF to include them.` Do not use clipped, pronoun-led fragments such as `Its photo is deleted too.` Name the action on the confirming button (`Cancel job`, `Delete`) and the safe choice on the other (`Keep working`).

When a save fails, say what failed and give the available recovery, for example `The inspection could not be saved. Try again.` Use specific field errors when a known input caused it. Preserve distinction between a skipped check, missing evidence, a failed check, an unavailable image and a read or upload failure. Empty states identify what is absent and give a next action when one is useful. Success feedback identifies the item saved or changed, if the next screen cannot do so. Use past tense for recorded work and present tense for readings and current status. Use a consistent ellipsis for controls showing work in progress where timing matters.

## Procedures, inspections and specifications

- Write in physical order. Put preparation, the part, tool, motion, expected result and next action at the step where they matter. Keep differences in equipment and vehicle configuration explicit. Put safety prerequisites where the owner acts on them. Consolidate method guidance when the owner repeats the same action at several positions.
- Use `Inspect` for an observable condition, `Check` for a state or level, `Measure` for a reading, `Replace` for exchanging a part or fluid, `Clean` for removing contamination, `Lubricate` for applying lubricant, `Drain and refill` for the specified fluid service, `Tighten` for securing a fastener, and `Adjust` for changing a setting or level. Keep action and outcome distinct.
- Describe what to observe before asking for a finding. Name the surface, position, pattern and abnormal condition when relevant. Give the tool, contact point, orientation, scale, number of readings and interpretation where they affect the result. Keep actual readings, a specification, a reference fill quantity and a minimum or maximum independently identifiable. Never turn an unobserved item into a normal result.
- Preserve all numbers, units, tolerances, marks, qualifiers, required tooling, applicability, sequence and source references. Use a space between value and unit, such as `35 psi`, `3 mm` and `76 lb-ft` in illustrative layouts. Retain US units first when the source supplies both and preserve the verified equivalent as applicable. Use the physical markings as printed, such as `MIN`, `MAX` or `FULL`. Keep source notes discoverable and preserve supplied identifiers. If a value depends on an installed part, tell the owner what to confirm on that part or vehicle.
- Put the safety action, hazard and relevant consequence together. Use a warning for injury risk, a caution where required by the applicable source or product convention, and a notice for equipment or vehicle damage. Preserve existing visibility and urgency, including stop conditions, warnings next to the action, and separate conditions for separate cooling circuits. Keep the applicable procedural protections when removing filler. `Let the engine and radiator cool before opening the cap. Pressurized coolant can cause severe burns.` Generic precautionary language adds little by itself.

## Schedules, images and reports

- Show the basis for maintenance when it affects a decision. Keep `Toyota schedule`, `Maintenance Minder`, observed condition, and `Your schedule` distinct. Use due, overdue and upcoming only for states established by the existing calculation or observation. Preserve whichever comes first, special operating conditions, regional or fitment exceptions, actual Honda code and oil life, and uncertainty about service history. Keep an optional preventive recommendation identifiable as such.
- Caption the part, condition, orientation or technique the image helps the owner recognize. Add the vehicle or hardware difference when it affects use. Preserve manufacturer figure labels and provenance. Give an informative image an applicable text alternative. Supply a readable equivalent for important annotations, measured ranges and movements. Give a decorative image empty alt text when nearby content already supplies the full meaning.
- Reports stand alone. Include vehicle, service date, odometer, work performed, measured values with units, position at inspection, unknown or uninspected items, findings and relevant recommendations. Keep labels brief and stable across screen and export. Preserve owner notes, recorded evidence and existing generated report files. New report copy may describe observed records without rewriting their source data.

## Review requirements

For every copy change, review its normal entry point at phone width and any affected desktop, print or assistive presentation. Record the review and any exact limitation.

1. Identify what each string helps the owner find, do, understand or decide.
2. Check nearby headings, images, controls and status indicators. Remove wording they already communicate when the meaning remains accessible.
3. Check terminology, labels, state names and units across the affected journey.
4. Compare procedural changes with the applicable source-backed instruction. Preserve limits, sequence, outcomes, warnings, differences and uncertainty.
5. Check long values, wrapped labels, empty or error states and enabled controls in context. A feature’s editorial acceptance requires clear owner-facing copy as well as correct behavior.
