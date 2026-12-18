---
name: garage-copy
description: Write or review any owner-facing Garage text (UI labels, step instructions, warnings, captions, confirmations, errors, reports, mockups, plans shown to the owner). Use before writing new copy and after any change that adds or edits owner-facing strings, including generated guided-research text. Catches narration of what's on screen, over-explaining, AI writing tics and internal terms.
---

# Garage copy

The owner's rule: every word earns its place. The app reads like a manufacturer's owner manual written by an experienced friend, never like an AI demo. Full guide: `docs/EDITORIAL_STYLE_GUIDE.md` and `docs/editorial/TERMINOLOGY.md`. This skill is the short version plus the owner's later corrections. Where it and a general writing skill disagree, this one wins.

## Voice (owner-approved 2026-12-14)

The owner said the app's text "reads so ai … not clear and enterprise and human friendly", then approved this direction: a person who knows cars talking you through it, like Apple's or iFixit's help pages, not a factory manual and not notes.

- **Complete, short sentences.** One action per sentence. Never note-style fragments ("Slowly.", "Under the plug and off to the side it faces.", "Both carry the weight and the car doesn't move.").
- **Everyday words.** Put, not Position. Find, not Locate or Identify. Check, not Verify or Confirm. Take off or take out, not Remove (fine now and then). Leave alone, not Leave installed. "The Honda diagram", not "Honda's figure".
- **Say where a part is in plain terms.** "It's a metal bar behind the front under cover."
- **Results as "should".** "Both stands should carry the weight, and the car shouldn't move."
- **No research words.** Never "donor", "references", "approved lift", "applicable", "observe the opening".
- **Line titles are short actions** ("Jack up the front"). Items under a line are full sentences with a period.
- Line titles are matched by name in `src/content/visit-rules.ts` (regex on the label) and `src/content/step-clip-cues.json` (`line:<label>`). Renaming a line means updating both; a title starting "Lower the car" is read as the lowering step.

Example (Camry, raise the front):

> 1. Take anything heavy out of the car.
> 2. Put a chock in front of and behind each rear wheel.
> 3. Shift to N and release the parking brake. Don't turn on READY, and don't use the shift-lock override.
> 4. Put the jack under the front center jack point. It's a metal bar behind the front under cover.
> 5. Raise the car just enough to fit the stands under the support points behind the front tires.
> 6. Lower the car slowly onto the stands.
>
> Both stands should carry the weight, and the car shouldn't move.

## What makes text read as AI (researched 2026-12-14)

Sources: Wikipedia "Signs of AI writing" (WikiProject AI Cleanup), the CMU study in PNAS (Reinhart et al. 2025), Decrypt's summary of the Washington Post analysis. The owner flagged these in both app text and Claude's chat replies.

- **Noun-heavy, dense sentences.** LLMs use nominalizations 1.5–2x as often as people ("the removal of the cover", "confirmation of the level"). Use verbs: "take the cover off", "check the level".
- **"-ing" tails.** Participial clauses at 2–5x the human rate ("…, making it easier to drain", "…, ensuring a good seal"). End the sentence or start a new one.
- **Too few plain passives and "is/has".** AI says "serves as", "features", "boasts". Say "is" and "has".
- **Same rhythm everywhere.** Every sentence the same length, every paragraph the same shape. Vary it. A two-word sentence is fine.
- **Not X but Y, rule of three, "while X, Y".** Contrasts that weren't needed, lists of exactly three, balanced clauses.
- **Importance and smoothing.** "plays a key role", "it's important to note", calm hedges, a tidy closing summary.
- **Format tells.** Bold labels with colons, bullets for things that are one sentence, title case, markdown where plain text belongs, em dashes.
- **Chat tells (replies to the owner).** Announcing what you'll do or just did ("I'll now…", "I've saved that as a standing rule"), narrating your process (agents, tools, checks) instead of the result, offering more help, restating the request, praising the question.

Write like a person who did the work and is telling a friend: say what changed, plainly, then stop.

## Before writing anything, ask

1. What does this string help the owner find, do, understand or decide? If nothing, delete it.
2. Does a heading, photo, mark, control, number or status chip already say it? Then delete it.
3. Would the screen be clearer with the text removed? If removing it makes the screen confusing, fix the layout, don't add words.

## Never

- **Narrate the screen.** No "Use the button below", "This diagram shows", "Here you can", "Tap a photo to zoom", "Below are your tasks". No subtitle that restates its heading, no explainer under a button, no subtitle on a link row, no section-purpose sentence.
- **Over-explain.** No reasons for obvious actions ("so it doesn't fall", "to keep things clean"). No common-sense reminders: level ground, driveway, gloves, safety glasses, "put it in park" as a reminder. No reassurance, no benefits of maintenance, no introductions or summaries, no "Great job".
- **AI tone.** Banned: Let's, Get started, Seamlessly, Effortlessly, Simply, Stay on top of, At a glance, You're all set, Your journey, crucial, robust, leverage, utilize, additionally, furthermore, ensure that, in order to, don't forget, make sure to, note that, keep in mind.
- **AI shapes.** "Label: consequence" colon sentences ("Not sure which bolt: stop."), not-X-but-Y contrasts, forced groups of three, one-line closers, parenthetical asides, stacked fragments, pronoun-led fragments ("Its photo is deleted too."), abstract nouns ("normal parked state", "reference amount"), needless maker attribution ("Toyota specifies…"), em-dash chains, decorative middle dots, bold labels in prose.
- **Internal terms.** session, draft, entity, provenance, mode, evidence, import, stage, schema, snapshot, revision, sub-step, requirement. Use the owner's words: job, visit, service, check, record, shop, odometer, Minder code, photo, note.
- **Unknown-history labels.** No "can't tell from records" or "No record"; missing history is plain Due.
- **Cost copy** of any kind.

## Always

- Plain imperatives with concrete things: the part, the tool, the motion, the result to check. One action or check per sentence. Condition first when it changes what follows.
- **Name the part.** Titles and warnings say "Oil drain plug", never "it". Each warning on its own line, short, no obvious reason. Only vehicle-specific safety (support points, hybrid READY off, hot coolant, stop conditions), placed inside the step where the owner acts on it.
- **Numbers as printed and in the owner's units.** Torque "30 ft-lbs (40 N·m)" via `src/domain/units.ts`. Marks as printed: MIN, MAX, F, L. Never invent or round away a value.
- **Consequence copy** for confirmations: say plainly what will happen in full future-tense sentences, name what is affected, then whether it can be undone. Model: "Any photos taken during this job will be deleted. This cannot be undone." Confirm button names the action ("Cancel job"); the other names the safe choice ("Keep working").
- **Errors** say what failed and the fix: "The inspection could not be saved. Try again."
- Sentence case. Noun phrases for sections and fields; verb + object for actions ("Save inspection", "Add photo").

## Check

1. Run `node scripts/copy-scan.mjs` (or with file paths) and judge each hit in context. Words like "below MIN" are mechanical, not narration; a "weak" hit is often fine. It catches words, not meaning, so it never replaces step 2.
2. Read every changed string in the rendered screen at 390 px. Delete anything the screen already shows; check wrapped lines and long values.
3. For longer prose (docs, reports, plans shown to the owner), also apply the `humanizer` skill's patterns. For button, error and empty-state wording, `ux-writing` is a useful reference, but this file's rules win.
4. Generated text (`src/content/guided-research.json`) is fixed in its source under `research/automotive/` or in `scripts/integrate-guided.mjs`, then regenerated. Never hand-edit the JSON.
5. Record what you reviewed in `docs/LOCAL-STATUS.md`.

## Before and after

| Avoid | Use |
| --- | --- |
| Enter your vehicle's current odometer reading to get started. | Current odometer |
| Use the button below to save your results. | Save inspection |
| Tap any photo to see it larger. | (nothing; tapping a photo zooms) |
| Make sure the car is on level ground before you begin. | (nothing) |
| Not sure which bolt it is: stop. | If the bolt doesn't match the photo, stop. |
| Toyota specifies 30 ft-lbs for the drain plug. | Tighten the oil drain plug to 30 ft-lbs (40 N·m). |
| Its photo is deleted too. | The photo will be deleted. This cannot be undone. |
| Discard draft | Cancel job |
