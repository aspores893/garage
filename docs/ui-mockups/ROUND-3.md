# UI design round 3 (2026-12-08)

These frames simplify the whole journey: Home, plan and prepare, the guided run, review, the finished visit, History, Library and Log work. Rounds 1 and 2 ([README.md](README.md), [ROUND-2.md](ROUND-2.md)) still apply where a frame doesn't say otherwise. The test is the owner's: no harder than googling it.

```
source ~/.local/share/homebase-garage-tools/env.sh
node docs/ui-mockups/round3.mjs      # writes docs/ui-mockups/renders-r3/*.png (never commit)
```

`renders-r3/` holds its own `.gitignore` (`*`) because the renders embed privately cached reference images and app screenshots. The root `.gitignore` covers `renders/` and `renders-r2/` only; adding `docs/ui-mockups/renders-r3/` there would make it consistent. All round-3 CSS lives in `round3.mjs` (`extraCss`); nothing was added to `mockups.css` or `kit.mjs`.

Outputs:
- `01`–`16`: the frames.
- `00-overview.png`: every frame on one sheet.
- `00-before-after.png`: 13 pairs, each built screen from `evidence/ui-progress/screens/` next to its round-3 frame.

**Synthetic sample, not real history:**
- The CR-V timeline:
  - Nov 8, 50,310 mi: DIY rotation and inspection; brake hose, right rear, Monitor.
  - Dec 3, 53,180 mi: air filters.
  - Dec 8, 53,412 mi: Minder B1 with oil life 15%.
- The Camry was left on stands on Dec 6 at 80,020 mi, partway through its 80,000-mile service.
- All tire readings, pad readings and findings are made up. The right-front Monitor is the owner's call in the sample: 3/32 in is above the 2/32 in limit.
- "Owner photos" are stock reference images standing in for the owner's own.
- Inventory is a placeholder: "5 qt" of oil and "You have all 11" tools.

**Real values:**
- CR-V oil: 0W-20, 3.7 US qt with a new filter. Drain bolt 40 N·m with a new washer. Filter 12 N·m or 3/4 turn after contact.
- CR-V lug nuts: 108 N·m.
- Pad thickness: new 11 mm front and 10 mm rear; limit 1.6 mm.
- Tread limit: 2/32 in.
- The lb-ft figures are conversions, as in the built app.
- The part numbers (filter 15400-RTA-003, washer 94109-14000) are research candidates. They still need VIN confirmation before the app shows them as fact.
- Tire pressure is not in the research, so no pressure value appears.

## How the round ran

1. **Audit.** I read the docs, rounds 1 and 2, the owner's rules, the built-app screenshots and the dealer PDF (layout only), and ranked the frictions below.
2. **Research.** I reviewed cooking apps, inspection apps, dealer multipoint reports and the platform sheet guidelines (cited below).
3. **First draft.** 16 frames.
4. **Challenge.** A product critic and a "knows nothing about cars" owner persona each worked through the frames. Their reports went to the owner word for word, with an apply or reject line for each point.
5. **Revision.** Every frame changed. The owner then overrode one decision: reference photos sit in the same strip as the owner's photos when they belong to that part (frame 13).

## Frictions, ranked

1. **Three ways to rate a finding.** The app uses "No damage / Watch / Serious" and "OK / Watch / Repair", while the PDF uses "Acceptable / Monitor / Action required".
2. **Step top bar.** It holds X, a counter, a list icon and Cancel. The X and Cancel look like the same action.
3. **Generic titles.** "8 service tasks" and "27 of 32" give no sense of place.
4. **Next labels truncate.** For example, "Next: Refill and check for le…".
5. **Too many photo dots.** Steps show 7–9 dots, and the camera button sits on the reference photo, so it's unclear whose photo it takes.
6. **Provenance captions** ("Compatible assembly", "Generic example") on the step.
7. **Cautions.** Long 2–3 line cautions sit at the top of the step, some of them common sense.
8. **Specs.**
   - The spec tiles sit apart from the action they belong to.
   - Units are inconsistent (lbf·ft and lb-ft).
   - Lines like "Dry fill / Overhaul capacity" add noise.
9. **Inconsistent row.** The Note / Photos / Defer row differs from screen to screen.
10. **Tire screen.** About 12 inputs per tire, plus "Add placard pressure".
11. **Review.**
    - An amber explanation block and a repeated corner grid.
    - The odometer shows unformatted ("60100") and is asked for again.
    - An "Add details" link.
12. **Bare Done screen.** Text and three buttons.
13. **Home.**
    - "Coming up 3 conditional".
    - A wall of area text and a black thumbnail.
    - A "Set in-service date" link.
14. **Vague paused card.** "Step 9 of 40" doesn't say how the car was left.
15. **Overlap.** The Resume bar covers the Log work button.
16. **History.**
    - Filter chips, Trends, and internal formats ("Observed", "2026-12-03").
    - No direct answer to "do the brakes need attention?"
17. **Library.**
    - "Owner check, 5–15 min" on every row.
    - "Factory procedure needed".
    - Duplicate rows and long text guides.
18. **Log work.** There are two different Log work screens, and the date uses the native picker.
19. **Plan → Prepare → Start** takes three screens and 22 rows.
20. **Task sheet toggle.** "With the guide / Without the guide" is abstract.
21. **Offline banner.** It takes about 90 px on every step.
22. **Paragraphs in checks.** Some check instructions are long paragraphs.
23. **"Park on level ground"** still appears in some step text.

## Research borrowed

- **Crouton and NYT Cooking cook modes** (App Store listing, MacStories review): the quantity sits inside the step that uses it. Here the torque and quantity are on the line (frames 05, 16).
- **SafetyCulture** (help.safetyculture.com, inspection reports): flagged items lead the summary. Here findings come first in Review and the visit (10, 11).
- **Dealer multipoint inspections** (Solera, Tekmetric) and the owner's dealer PDF: one green/amber/red vocabulary, a photo of each worn part, and readings by corner. Used in 08, 11 and 12.
- **Apple HIG sheets and Material 3 bottom sheets:** a sheet opens from the title and holds secondary navigation and actions. Used for the service sheet (04).
- **Earlier reports** in `reports/`:
  - iFixit-style steps with 2–5 bullets, each tied to a mark;
  - Apple Home's status strip (the car-state bar);
  - tap-to-compare photos.

## Frames

### 01 Home, CR-V
- **Status:** a dark pill mirrors the car's own display (wrench, B1, 15%). One line says what B1 means: oil and filter, inspections, rotate tires.
- **Jobs:** five real photo tiles name the jobs. They replace the text grid (friction 13).
- **Actions:** one primary button, "Plan service", with Log work as a text button.
- **Monitor:** the open finding (brake hose, right rear) sits below the actions, with its photo.
- **Removed:** "Coming up 3 conditional" and the in-service date link.
- **Challenge applied:**
  - moved the Monitor row below the actions;
  - raised the contrast of the dash pill's "15%";
  - renamed the button "Plan service".

### 02 Home, Camry, paused on stands (dark)
- **Resume card:** the owner's last photo, "Car on four stands", and the next step ("Remove the wheels"). It replaces "Step 9 of 40" (friction 14).
- **State bar:** the card uses the same car-state bar as the run.
- **Overlap:** no persistent Resume bar, so nothing covers Log work (friction 15).

### 03 Plan and prepare, one screen
- **Merged screens:** the plan and the shopping list share one screen, and one Start begins the run (friction 19).
- **Jobs:** grouped the way the owner works: Wheel-off checks, Underbody checks, Fluid levels. The data stays per item.
- **Parts:** buy rows show the researched part number and "Need 1". Tools collapse to "You have all 11".
- **Challenge applied:**
  - added the part numbers;
  - took torque out of the plan subtitles;
  - added "with a new filter".
- **Kept:** Cancel, top right, as on every unfinished job.

### 04 Service sheet
- **Opens from** the run's title. It replaces the X, counter and list icon (friction 2).
- **Numbers:** the whole service's numbers on top (oil 3.7 US qt, drain bolt 40 N·m, lug nuts 108 N·m).
- **Jobs:** listed by car state, so the car goes up once and comes down once.
- **Footer:** Pause and "Review and finish".
- **Challenge applied:** Pause moved here from the action bar. The bar keeps only the camera and Next.

### 05 Guided step: drain the oil
- **Top bar:** the service title (tap for the sheet), the car state, and Cancel. There is no back chevron.
- **Car-state bar:** on the ground, raised, lowered.
- **Job line:** "Change oil and filter 3 of 5" with Skip job. Skipping defers the whole job, which stays due.
- **Photo:** one real photo with the drain bolt spotlit and a plain caption. No provenance caption and no dot row (frictions 5, 6).
- **Lines:**
  - each line holds its own number: "40 N·m / 30 lb-ft" (friction 8);
  - the warning sits under the line it belongs to, one sentence, naming the part (friction 7).
- **Action bar:** the camera with a count of the owner's photos, plus a two-line Next that never truncates (friction 4). The owner's photos and Note sit under the lines (friction 9).
- **Challenge applied:**
  - numbering matches the Library's 5 steps;
  - added Skip job on every step;
  - removed the left chevron.

### 06 Guided step: one raise (dark)
- **Content:** the front lift bracket spotlit, then the stands, then the rear jacked at the trailer hitch (owner's setup, no warning).
- **Safety:** "Never go under the car on the jack alone" sits on the jacking line.
- **Lug nuts:** loosened on the ground, once.
- **Challenge applied:**
  - "jack head" replaces "saddle";
  - the lug-nut loosening appears once.
- **Rejected:** removing the "jack alone" line. It's a research stop condition and an injury hazard.

### 07 Fluid levels
- **Rows:** one screen with three spotlit crops (coolant, brake fluid, washer fluid), each with its normal state in a few words.
- **Results:** coolant and brake fluid use Acceptable / Monitor / Needs service. Washer fluid uses Full / Topped up.
- **Defaults:** nothing preselected. Unanswered rows save as Not inspected.
- **Challenge applied:**
  - the coolant warning moved onto its row, keeping the reason (hot coolant can spray out);
  - the oil-level row was removed;
  - washer fluid became Full / Topped up.

### 08 Wheel-off checks at one corner
- **Corner switch:** Now / Done at each corner.
- **Readings:** tread (inner, center, outer, labelled) and pad lining, empty with "Last" under each.
- **Pad lining:** the PDF's solid wedge with the 1.6 mm limit ticked.
- **Boots:** one row for CV boot, tie rod and suspension, with the three-way finding.
- **Smaller:** about 5 inputs instead of 12 (friction 10). No placard pressure.
- **Challenge applied:**
  - the tread finding comes only from the printed 2/32 limit (tap to change); there is no invented Monitor threshold;
  - "Through the opening in the caliper" explains where to look;
  - the boot line says what good looks like.
- **Rejected:** separate rows for boot, tie rod and suspension. The finding sheet asks which part.

### 09 Finding sheet
- **Opens when** the result is Monitor or Needs service.
- **Contents:** two real reference examples, then the Nov 8 photo of the same hose beside Today's, then Take photo and a note.
- **Challenge applied:**
  - the subtitle "Underbody checks";
  - the previous photo shown next to the new one.

### 10 Review
- **Order:** Monitor findings first, then "Left to do" with Continue, then one line: "If you finish now, these will be deferred and stay due."
- **Done:** collapsed to a count.
- **Odometer:** formatted, with a pencil icon to edit. No amber block, no corner grid, no "Add details" (friction 11).
- **Finish:** always available.

### 11 Finished visit
- **Same as the PDF:** order, words and bands. Counts (Acceptable, Monitor, Not inspected), findings with photos, tires and brakes by corner, Done, and Deferred ("Not inspected, still due").
- **Replaces** the bare Done screen (friction 12).
- **Challenge applied:**
  - added the Deferred section and the Not inspected count;
  - removed "–" placeholders.
- **Rejected:** a plain table in place of the corner tiles. The owner asked for the PDF's per-corner layout.

### 12 History by part (dark)
- **Tabs:** Visits | Parts.
- **Parts view:** answers "do the brakes need attention?" directly. Each part shows its last reading and band (e.g. "Over 3 mm, plan to replace"), its finding and its date (friction 16).
- **Removed:** Trends, the filter chips and the internal date formats.
- **Challenge applied:** the band meaning is in words.

### 13 Photo viewer (dark)
- **Layout:** a full-screen photo with "1 / 4" and one strip below it.
- **Strip:** the owner's photos of this tire plus the references that belong to it (tread gauge, sidewall). References for other parts (brake gauge, caliper) are left out. No added labels.
- **Below:** the LF/RF/LR/RR switch, the reading, the finding and the note, then "Compare with Dec 8". Share is in the top bar.
- **Owner override:** the critic and the persona wanted the owner's photos kept apart from references behind a separate control. The owner wants references in the same strip when they fit the part, so the separate Reference button is gone.

### 14 Library guide
- **Numbers first:** oil grade, quantity with a new filter, drain bolt, filter. One block (friction 17).
- **Steps:** a filmstrip of the five real step photos.
- **Actions:** "Log as done" and Start.
- **Removed:** "Owner check, 5–15 min", "Factory procedure needed" and the long text guide.

### 15 Log work
- **One sheet**, the same everywhere, with the car name (friction 18).
- **Date:** chips (Today, Yesterday, a date) instead of the native picker.
- **Odometer:** optional, with the readings either side of that date as the hint.
- **Who:** Me or Shop.
- **Challenge applied:**
  - inspections removed from Log work;
  - "Shop" selected for a quick-lube visit;
  - odometer marked optional.

### 16 Tablet, landscape
- **Layout:** the same step as 05, with the photo given the left half, the thumbnails underneath and the lines on the right.
- **Same parts:** top bar, Skip job and action bar as on the phone.
- **Rejected:** cutting this frame. The brief requires one.

## Challenger points not applied

- **Dropping the B1 meaning line (01):** it's what the persona leaned on most.
- **A theme-colored Minder pill:** the pill mirrors the car's own display.
- **Removing the photo caption:** the owner asked for labels as a caption under the image.
- **Removing Cancel from Plan:** the owner wants Cancel on any unfinished job.
- **A socket size on the drain bolt:** the research says to confirm the hex on the car, and a size would be invented.
- **Changing the default "Me" in Log work:** it stays Me.

## Rule tensions

- **Camera replaces the Back square** in the action bar (a change from round 1). Back is by swipe or the sheet.
- **Pause moved into the service sheet,** because Cancel holds the top right.
- **Grouped inspections in the plan and checks.** One row covers several items on screen, while each item is still saved separately.
- **The dark dash pill on a light Home** mirrors the car's display rather than the theme.
- **The coolant warning keeps its reason,** against the critic's cut. The reason (hot coolant sprays) is not obvious.

## Build order

Each slice stands alone and can ship on its own.

1. **One finding vocabulary.** Acceptable / Monitor / Needs service / Not inspected on screen and in the PDF.
   - Files: `src/domain/model.ts`, `src/ui/tire-inspection.tsx`, `src/ui/wheel-area.tsx`, `src/ui/session.tsx` (guided checks), `src/server/report.ts`, `src/server/report-rows.ts`, `docs/editorial/TERMINOLOGY.md`.
2. **Step chrome.**
   - The title opens the service sheet; Cancel top right; the car-state bar; the two-line Next.
   - Camera plus Next in the action bar; Skip job.
   - No dot row and no provenance caption; no offline banner on steps.
   - Files: `src/ui/session.tsx`, `src/ui/photos.tsx`.
3. **Service sheet (04).** Numbers on top, jobs by car state, Pause and Review in the footer.
   - Files: `src/ui/session.tsx`, `src/domain/run-order.ts`.
4. **Per-line specs and warnings.** The number and the warning move onto the line they belong to; drop the noise lines and "level ground".
   - Files: `scripts/integrate-guided.mjs` (regenerate; no hand edits), `src/content/guided.ts`, `src/domain/units.ts` (one lb-ft spelling).
5. **Review (10) and finished visit (11).**
   - Files: `src/ui/service-review.tsx`, `src/ui/records.tsx`, `src/server/report-rows.ts`.
6. **Plan and prepare merged (03).**
   - Files: `src/ui/planner.tsx`, `src/domain/preparation.ts`, `src/domain/supplies.ts`.
7. **Wheel-off corner (08) and finding sheet (09).**
   - Files: `src/ui/wheel-area.tsx`, `src/ui/tire-inspection.tsx`, `src/ui/wheel-map.tsx`, `src/ui/photos.tsx`.
8. **Fluid levels zone (07).**
   - Files: `src/ui/session.tsx` (zone step), guided content via `scripts/integrate-guided.mjs`.
9. **Home (01, 02).** Dash pill, job tiles, resume card with state and photo, no Resume bar.
   - Files: `src/ui/dashboard.tsx`.
10. **Log work sheet (15).** One sheet, date chips, optional odometer with the hint.
    - Files: `src/ui/records.tsx`, `src/ui/dashboard.tsx`.
11. **History by part (12) and the photo viewer (13).**
    - Files: `src/ui/trends.tsx`, `src/ui/records.tsx`, `src/ui/photos.tsx`, `src/server/records.ts`.
12. **Library guide (14).**
    - Files: `src/ui/garage.tsx` (Library), `src/content/sources.ts`, `src/content/catalog.ts`.
13. **Tablet layout (16).** A two-column step at 1024 px and wider.
    - Files: `src/ui/session.tsx`.
