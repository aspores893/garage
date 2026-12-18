# UI design round 2 (2026-12-07)

These are exploration frames that build on the approved round-1 system in [README.md](README.md). Round 1 still applies wherever a frame doesn't say otherwise.

```
source ~/.local/share/homebase-garage-tools/env.sh
node docs/ui-mockups/round2.mjs      # writes docs/ui-mockups/renders-r2/*.png (gitignored)
```

`kit.mjs` holds the shared building blocks, and `build.mjs` (round 1) uses them too. Some content in these frames is placeholder:

- the tire readings, dates and pressures in frames 05, 06, 07 and 12;
- the 51,800 mi reading;
- the timer value;
- the tire photos, which are stock reference images standing in for the owner's own.

All other copy comes from the research content and the live due list.

## How the round ran

1. **Tour.** A read-only Chromium pass covered 18 screens, with both drafts open and writes aborted.
2. **Critique.** An agent reviewed the tour and `evidence/ui-progress/screens/`.
3. **Outside research.** It is saved in [reports/Fresh UX patterns for Garage.md](../../reports/Fresh%20UX%20patterns%20for%20Garage.md).
4. **First draft.** 10 frames.
5. **Challenge.** A second agent attacked the frames against the owner's rules and the round-1 system.
6. **Revision.** Every frame was revised. One frame was dropped and one was replaced.

## Frames

### 01 Odometer and Minder sheet (CR-V)
- **What changes:** the Minder is entered by tapping chips instead of typing "B12". Each chip says what it means: A Oil, B Oil, filter and inspections, 1 Rotate tires, and so on.
- **Fields:** the odometer starts empty, with the last reading under it. Oil life sits beside the odometer.
- **Code:** the resulting code shows quietly beside the label.
- **Photo:** an optional photo of the display is saved with the reading.
- **Challenge applied:**
  - removed the "Last not recorded" caption (owner rule: no unknown-history labels);
  - removed the line that repeated the chips.

### 02 Run order: the steps sheet for a whole service
- **What it shows:** the steps sheet for a combined service, grouped by what the car is doing: On the ground, Raised, Lowered.
- **Split jobs:** a job split across states shows in each group with the part done there. For example, Rotate tires appears as "Loosen the nuts", then "Step 3 of 6", then "Torque and pressures". The car goes up once and comes down once.
- **Navigation:** tap a job to jump to it or defer it. Its job stays due.
- **Replaces** the first draft's "Plan grouped by car state". The challenger showed that the car's state belongs to each step, not each task. The Plan stays as round-1 04, with every row visible and the one-job chips.

### 03 A service run, at the raise
- **Top bar:** the run is titled by the service, not "8 service tasks" or the first job. A small subtitle gives the car's state ("Raised"), with the usual 4 px progress line.
- **Job label:** a green label above the step title names the job and its progress ("Rotate tires 3 of 6").
- **Checklist:** one physical action per row, in the research's order.
- **Photo:** Toyota's lift figure with the jack points and the four stand points spotlit. Nothing is drawn on them.
- **Challenge applied:**
  - dropped the tappable-looking phase strip and the "While it's up" list;
  - split jacking and stands into separate rows;
  - spotlit the stand points too.

### 04 One screen for a group of quick checks (dark)
- **Layout:** one screen holds several looks. Each row has its own image:
  - Toyota's figure for each coolant reservoir;
  - the owner's engine bay for the brake fluid.
- **Each row** also has the normal state in a few words, and OK / Watch / Repair (the existing guided-step vocabulary, 44 px). Rows left unanswered are saved as not inspected.
- **Caution:** a single amber line gives the specific hazard.
- **Why:** this is the largest screen-count cut available for inspections.

### 05 Review that names what is left and still finishes
- **Leftover work:** one amber row names it ("Inspect tires: left front, left rear, right rear") with a Continue button.
- **Finish** is always the filled primary button.
- **Odometer:** the reading confirmed at the start is carried over (tap to edit), not asked again.
- **Notes and photos** stay.
- **Owner decision (2026-12-07), now built:** Finish is never blocked. Unvisited positions are saved as not inspected and their task stays due. Untouched per-position work is deferred. Cancel sits at the top right of an unfinished job.

### 06 A finished visit
- **Order:** what needs attention (with its photo), then what was done (one row per task with its key result), then the photos and the note.
- **Replaces** the card-style visit page, which had "Service record", "View steps", a "Receipts and documents" card and a PDF accordion. Export moves to the overflow menu.

### 07 One tire over time (dark)
- **Photos follow the tire, not the corner.** The title is where the tire is now, and the subtitle is where it was before ("Right rear until Dec 6").
- **Compare:** two buttons swap the photo in place. One thumb, no dragging; research found that drag-only sliders fail WCAG 2.2 target rules. The caption gives the gap ("6 months, 5,920 mi").
- **Opens** from a finding or a tread value.
- The challenger proposed dropping this frame. It stays, re-keyed by tire, because AGENTS.md asks for "prior owner photos where they help the inspection". It is low priority.

### 09 Library
- **Structure:** one grouping (section headers), search in the top bar, and the filter chips removed.
- **Thumbnails:** only images that read at 56 px.
- **Due** marks what is due.
- **Removed:** the "Owner check, 5–15 min" subtitle repeated on every row.

### 10 Log work in three taps
- **Rows:** checklist rows of what is due now (the first few), plus "Other work" for search.
- **Fields:** the date defaults to today. The odometer is empty with the last reading under it.
- **Also:** Me / Shop, Photo and Note.
- **Save** names the count.
- **Why:** it covers the non-negotiable "record without a walkthrough". It replaces today's form, which has duplicate chips and a native date picker.

### 11 A wait becomes a timer that follows you
- **Timer:** Toyota's "wait more than 5 minutes" before reading the dipstick becomes a timer. It runs as a pill in the top bar on every screen, including Library and History.
- **While you wait:** jobs that fit the car's current state are offered (on the ground, engine warm).
- **Only real waits:** timers are used only where the research gives a time. No drain time is given, so the drain has no timer.

### 12 Home: what needs attention, then the one action
- **Cards:** at most two above the service, one for an open finding (with its photo and reading) and one for the last odometer reading. With nothing to watch, only the reading shows.
- **Below the cards:** everything else is round-1 01.

### Dropped
- **08, repeat photo over a faint copy of the last one.** A 38 % ghost washes out the viewfinder, and it needs a custom browser camera instead of the native one. Tire photos are also taken at varying angles. This solves a problem the owner doesn't have.

## Build order (recommendation)

1. **03 + 02, the service run in lift-once order.** This is the pending "raise once per service" request. It is the only change that cuts a 40-step service into one raise and one lower, and it fixes the session titles. It needs a per-step car-state tag (on the ground, raised, wheels off, lowered) in the guided content, from which the order is generated.
2. **01, the Odometer and Minder sheet.** This is step 2 of the core journey. The CR-V currently sits at "Needs reading".
3. **10, Log work.** Recording without a walkthrough has to be as fast as the owner said.
4. **05, Review.** Finish-anytime and Cancel are built; the rest of the frame (odometer carried over, Notes) is still to do.
5. **04 and 11** (zone checks, timers), then **06, 12, 09, 07.**

Still missing, raised by the challenger:
- a combined preparation list for a whole service;
- what a Watch or low result leads to (a part to buy, or a shop visit).

## Fixes found on the tour (independent of these frames)

- **Home resume card:** reads "✓ Inspect tires / Next: Inspect tires" without corner names.
- **Odometer field:** the Review field shows "80020" unformatted above "Last 80,020 mi".
- **Library:** every row repeats "Owner check, 5–15 min".
- **History:** the "Log work" button overlaps the Resume bar.
- **Step text:** the Camry fluid-check steps still say "Park on level ground", against the owner's no-reminders rule. Fix through the integrate scripts.
- **Test data in real history:** six "Tires and wheels" visits dated Dec 6 in the Camry history were written by `tests/garage.spec.ts` against the stack. They are left for the owner to decide.
