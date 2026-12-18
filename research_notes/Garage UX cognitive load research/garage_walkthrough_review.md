# Garage walkthrough review

17 December 2026

The most useful question for each screen is **what will the owner have to reconstruct when they look back up from the car?** Garage already knows the vehicle, selected jobs, work order, saved observations and available references. Use those to prepare the next glance.

I reviewed the 390 px Review, tire inspection and photo assignment screens from disposable visits, earlier 390 px coolant and lift renders, and the current walkthrough code. This is an interface review informed by research. The proposed changes still need a hands-on trial.

## 1. Return to the work the owner chose

The four-job CR-V Review previously sent every Continue action to the first unfinished job. Each existing row now resolves its own first unsaved screen, including shared wheel screens. Keep the job name and the existing control. No second navigation menu.

**Check** — Start four jobs, leave two incomplete at different places, and try both rows. Each should land on the expected action without a second search.

## 2. Keep the owner's place when the video moves on

The coolant example shows four actions, two chapter times and two expansion arrows. The checklist remembers ticks on this device. Its highlighted row follows playback, and more rows open as the video progresses. Someone looking away to use a tool can return to a different visual cue. See [StepChecklist](../../src/ui/step-aids.tsx#L69).

Keep one stable work cue. If the owner has been ticking lines, use the first outstanding line as a suggested return point. If they have only been watching, restore the last viewed line as a bookmark. Show video progress in the player. Let a person preview the next action without changing completion or losing their place. Keep relevant stop conditions visible even when optional detail is folded.

Interruption experiments found a specific effect on losing one's place in a sequence. That makes a bookmark a better first experiment than another reminder. [Altmann, Trafton and Hambrick, 2017](https://pubmed.ncbi.nlm.nih.gov/28150961/)

**Check** — Pause halfway through a checklist, preview a later chapter, take a photo and return. Can the owner point to where they left off without replaying the clip? Count repeated and missed actions.

## 3. Put the part, action and result in one glance

In the saved lift example, the caption, heading and checklist describe different levels of the job. The picture illustrates a later action than the first line. The last visible line runs behind the fixed footer. The current layout also places media before the action heading. See [GuidedStep](../../src/ui/guided-step.tsx#L231).

Lead with the current physical action. Pair it with the matching view, the tool or value needed now, and the observable result. Use the existing Next label for the upcoming action. Put other views, explanations and earlier readings within reach. If the image shows a different vehicle or hardware, keep that distinction beside the image. Use emphasis for the active target and explicit stop conditions. Avoid giving every time, count and control the same weight.

A meta-analysis of 58 comparisons found a learning benefit when related words and pictures were integrated. In a separate website study, attention spread more widely on cluttered screens within the first three seconds. Neither study establishes a universal screen layout. [Schroeder and Cenkci, 2018](https://eric.ed.gov/?id=EJ1186641) and [Kanaan and Moacdieh, 2021](https://pubmed.ncbi.nlm.nih.gov/33957850/)

**Check** — At phone width with the footer visible, can someone find the part, action and expected result without scrolling between them? Check again with larger text.

## 4. Remove work at the point of measurement

Keep a detail on screen if it changes the next physical action, identifies the part, prevents a mistake or records a necessary observation. For each field, ask whether Garage already knows the answer, needs a confirmation, needs a measurement, or can wait for Review.

- **Tread.** Compare individual readings to the service limit silently. Keep the existing warning when a reading crosses the limit. Omit the minimum, differences and previous visit’s readings during measurement.
- **Pressure.** Configure front and rear cold pressures only in the car’s Settings. Never prompt for setup during a job. Use the existing target to confirm the actual cold reading or the adjustment. Keep a different original reading and let the owner correct any entry. Never infer a measurement from the target or apply one reading to other tires.
- **Oil service, next trial.** Trace the oil and filter identifiers from setup through preparation and recording. Eliminate repeat lookups. If a saved part needs confirmation, put its identifier in the existing field and keep a way to enter a different part. A preference cannot establish what was installed.
- **Under the hood, next trial.** Trace each shared check from the physical inspection to Review. Reuse one observation wherever the same component and check recur in that visit. Remove duplicate prompts and keep unobserved items uninspected.
- **Video and checklist, next trial.** Preserve the current action through playback, a camera interruption and return. Remove duplicate timestamps and labels wherever the player already provides them.

**Check** — Count keyboard openings, searches, repeated entries and visible controls. Reject a change if it saves taps by recording an unobserved result, obscuring a stop condition or moving a required decision past the point of action.

## 5. Use physical boundaries to decide when to ask

Use guided actions for unfamiliar work. Group related actions while the owner stays at one part with one tool. Give a distinct place to a change of location, an irreversible action, a required reading, or a result that changes what happens next. At a natural pause, surface unresolved items such as a skipped position or an unconfirmed reassembly step. Only use states the app can establish. Optional checklist ticks, video playback and photos cannot prove that work happened.

The visit camera already follows this principle. Preserve one-tap capture. At review, use the step open at capture time as an optional suggestion, with its photo and position for recognition. A person photographing something unrelated must be able to ignore the suggestion. Leave filing optional.

NASA's checklist research discusses grouping items by physical layout and movement. This is a useful design analogy for working around a car. A fixed number of bullets per screen has weaker justification than an observable change of task. [Degani and Wiener, NASA CR-177549, pp. 51–52](https://www.faa.gov/sites/faa.gov/files/2022-11/NASA%20Ames%20Rpt%20CR%20177549%20.pdf#page=51)

## First trial

Use the same synthetic four-job visit in the existing interface and a prototype. Alternate which version is tried first. Include an interruption, a reading comparison, a photo taken away from its eventual destination and a return from Review. Count wrong destinations, repeated or missed actions, scrolls between picture and instruction, and extra taps during physical work. Ask which screen required rereading. Prefer fewer errors and fewer look-backs even if total time stays similar.
