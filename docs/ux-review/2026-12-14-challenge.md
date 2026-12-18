# Challenge to the 2026-12-12 UI/UX review

Reviewer: product design challenger (agent). This is a report only. It changes no app code, content, scripts or the original review.

**Evidence used.** I read the review and its shots, and the owner rules: CLAUDE.md, PRODUCT-DIRECTION, CODEX-PRODUCT-STANDARD, the editorial guide, R3 frames and mockups.css. I also read the queue in LOCAL-STATUS and the earlier research in `reports/`.

**Live checks.** I checked the dev app at 390 × 844 (touch) with one disposable Camry oil visit:
- Prepare created session `7fb780cd`, which I deleted through the API afterwards (200, then 404).
- No CR-V visit was touched.

**Screenshots.** They are in [challenge-shots/](challenge-shots/), which is gitignored. They show the same step screens as the review, plus three new ones:
- an offline step;
- Home after a look-only Prepare;
- Prepare as it is now.

---

## Verdict

The review is accurate on its measurements, and its direction is right. It should mostly be built. Three things limit it:

**It is mostly "build R3".** Seven of its ten changes are queue items 4–15 of LOCAL-STATUS with fresh measurements. That makes it a good confirmation of the queue, but it adds little new design.

**Its biggest items are too large to ship.** Change 1 alone bundles five independent changes and a content pipeline. None of the L items fits "one slice, built and checked".

**It reviewed a lab, not a garage.** Everything was measured in an 844 px Chromium viewport on fast loopback Wi-Fi with clean hands. It never tested what the owner's real context changes:
- **Safari's toolbars** leave roughly 660–750 px. Its own step wireframe does not fit even 844 px.
- **The connection drops.** I turned the network off mid-visit: the next screen's photos became 280 px black boxes reading "Photo unavailable." ([offline-step](challenge-shots/offline-step.png)), and a reload fails because the app has no web manifest and no service worker.
- **System Back** from screen 5 of a run leaves the visit and lands on Home. The review flagged Back as untested.
- **The owner learns the jobs.** The review has no answer for an owner who no longer needs the walkthrough, which PRODUCT-DIRECTION requires ("must stay useful once walkthroughs are no longer needed").

**Where it disagrees with itself or the rules.**
- **Spec size.** It invents an eight-size type scale that contradicts mockups.css (the owner's spec) and the earlier research's "3–4 sizes, 2 weights". Its wireframe also puts the spec at 17 px while its own table says 32 px.
- **Finished visit.** It overstates the finished-visit gap: R3 11 is built, and "Open PDF report" exists (`finished-visit.tsx:120`). The thin pages it shot are Dec 6 legacy visits that have no report.

**What I would change.** Keep its ranking spirit, split it into slices, put two cheap fixes it rated as side notes first, and add the garage-context items.

---

## Agree / push back / improve

| # | Review item | Call | Why (evidence) |
|---|---|---|---|
| 1 | Step screen "lines first" | **Agree, improve** | **Right:** numbers and warnings belong on their line. Mayer's contiguity and the earlier cognitive-load report agree; so do iFixit bullets keyed to marks and cook modes.<br>**Push back on auto-open-and-collapse on tick.** It moves rows under a greasy finger, which is exactly the layout shift the earlier report bans (CLS ≤ 0.1, "no layout shift").<br>**Instead:**<br>• On screens of 3 lines or fewer, show each one-sentence detail always.<br>• A ticked line dims and never changes height.<br>**Spec size:** the review's 17 px on-line value is too small for a 2-second glance from the fender. Use 26–28 px tabular, with N·m beneath, which matches the Quick reference row the review itself praises.<br>**Fold maths:** its wireframe does not fit. The step screen is 64 + 304 + 24 + 28 + 60 + 4 lines with detail and warning (~290) + chips 48 + tools 48 + bar 72 ≈ 940 px. The ~36 px job line has to go somewhere (see plan item 4). |
| 2 | Merge Plan and Prepare; Prepare must not create a visit | **Agree; split it** | Confirmed live: a look-only Prepare turns Camry Home into "In progress, Step 4 of 7" ([home-camry-inprogress](challenge-shots/home-camry-inprogress.png)). Creating the draft on Start is a small, separate fix and should ship first. The merge is the L part. |
| 3 | Wheel-off checks once per corner | **Strong agree** | This is an acceptance scenario and fails today (16 ground screens). Nothing to add except slicing: placement first, the corner screen second. |
| 4 | Home: tiles, resume card with car state | **Agree, improve** | **Resume card:** it should also say what is physically left open ("Oil not refilled"). The memory-for-goals evidence is in `reports/Garage UX cognitive load research.md`.<br>**Cancel:** off the card's button row, but as a top-right text button on the card, not inside ⋯. Top-right Cancel is the owner's convention, and destructive actions out of thumb reach are fine (Hoober).<br>**Tiles:** a tile tap opens the plan with that job alone (persona finding; Google Maps' destination then Start). |
| 5 | Fixed frame, counter, calm camera | **Agree, minus the toast** | **Frame:** a reserved 4:3 frame stops the 88 px jump, and the counter beats 9–31 dots.<br>**No toast:** a 2-second "Photo saved. Add note" toast is a timed element the owner can't read under a car. The earlier research's rule is "confirmed by the visible state change only". The badge increments and the new thumbnail appears in the strip. |
| 6 | One FindingControl, finding sheet, dark chip bug | **Agree; fix the chip bug now** | **Chip bug:** a 1.1:1 contrast is a one-line theme fix and should not wait for the L work.<br>**Finding sheet:** keep R3 09, but open it from a "Add photo or note" row that appears under the control on Monitor or Needs service, not automatically. An automatic modal on every amber tap interrupts a 4-corner pass. SafetyCulture prompts for evidence inline on flagged answers. This needs an owner decision because it differs from R3. |
| 7 | Finished visit, History by part | **Partly wrong; re-scope** | **Already built:** R3 11 and the PDF link exist; the review's shots are legacy visits.<br>**Real gaps:**<br>• "Next due" after Finish (journey step 8: recalculated recommendations);<br>• "Create PDF" for old visits;<br>• the Resume bar and the FAB on History.<br>**History by part:** right, but L and less urgent than anything that sends the owner to Google mid-job. |
| 8 | One vocabulary, lint | **Strong agree; do it first** | It is cheap and content-only, and the job names feed items 2, 4, 7 and 9. Extend the lint to the screen's spec tiles: the live "Lower the car" screen shows a "Low to full mark 1.5 L" tile. |
| 9 | Log work | **Agree** | Pinned oil, rotation and filter rows; Minder chips for shop visits; Save always enabled. Matches the persona findings and NN/g form guidance. |
| 10 | Library numbers first | **Agree, lower rank** | The Library is the "googling" competitor, but Quick reference already answers the number lookups. |
| S1 | Eight-token type scale | **Push back** | It contradicts mockups.css (the spec) and the "3–4 sizes, 2 weights" rule. Make it a mockups.css edit for owner approval: body 16, step line 17, title 24, value 28. Don't let implementation drift from the spec. |
| S2 | Spacing, row heights, edges | **Agree** | Cheap, and fold it into each slice. |
| S3 | Component consolidation | **Agree** | One Row, one FindingControl and one button shape fit the Material 3 list and button guidance. |
| S4 | Nav model: 3 tabs, focus mode, no Resume bar | **Agree, add Back** | **Back:** make system Back go to the previous screen inside a run (Android back convention; GOV.UK's back link returns to the previous page). From screen 1, Back pauses and returns Home.<br>**Today:** Back from screen 5 drops you on Home. An accidental iOS edge swipe with greasy fingers exits mid-job. |
| S5 | Number and warning on the line, consequence sheets | **Agree** | Matches `reports/Concise warnings for Garage.md`. |
| C1 | Tools as one row on the step | **Agree, owner call** | **Rows on Prepare stay.** Prepare already holds the rows with photos, and the one-preparation-list journey is where tools are gathered. On the step they are a reminder (progressive disclosure: NN/g; M3 lists). |
| C2 | Raise, lower and torque stay their own screens | **Agree** | They need real lines; the live "Lower the car" screen is one line repeating its title. |
| C3 | "2 not ticked" in Review | **Narrow it** | A count audits the owner. Instead, name only the unticked lines that lapse research says get skipped (torque, new washer, filler cap, under cover). This is `reports/Guided step granularity` rule 5. Show it as information, with Finish on. Owner call. |
| C4–C7 | Safety tag, Cancel location, photo cap, receipt | **Agree with the review's leanings** | **Photo cap:** use 36–38svh (svh accounts for Safari's toolbars) and a 4:3 frame. That is under the 40–50% the earlier layout report allowed, which is fine with tap-to-zoom. |

**Missed by the review, with evidence:**

1. **Offline and install.**
   - **Problem:** no manifest and no service worker. Offline, the step photos (the payoff) vanish and a reload fails.
   - **Precedent:** field-service apps solve this by "priming" the job's data before the worker leaves coverage. Salesforce Field Service's offline priming and Briefcase and Dynamics 365 Field Service offline profiles both do it.
   - **For Garage:** precache the app shell, and on Start fetch the visit's photos, following the web.dev offline cookbook. A manifest with `display: standalone` removes Safari's toolbars, which buys back screen height for the fold problem in item 1.
2. **Familiar-job mode.**
   - **Evidence:** expertise reversal (Kalyuga) and adaptive fading are cited in `reports/Garage UX cognitive load research.md`.
   - **Behaviour:** after two completions, a job can open as one do-confirm list with the numbers, thumbnails and camera, with "Show steps" at the top.
   - **Why:** this is how the app stays better than Google once the owner knows the job.
3. **A persistent timer pill** across screens. It is queue item 10 and the earlier report's top pick 2, but the review doesn't rank it. The dipstick and coolant waits are when the owner walks away.
4. **How long the work takes** on Plan. GOV.UK start pages state the time ("It takes around 10 minutes"), and Google Maps shows the ETA before Start. Show it only where the research has the time ranges. Owner call: they removed the time labels from the Library.
5. **The black "Photo unavailable." box.** When an image fails, collapse the frame to the caption plus "Photo needs a connection". Carbon's empty states say to replace the element, not keep its shell.
6. **No haptics on iOS** (caniuse). Every confirmation must be visual, so wheel-map corners and ticks need a visible pressed state within 100 ms.

---

## Ranked plan (each item one slice)

Effect key: **E** = effort for the owner; **O** = overwhelm. Items marked **★ owner** need an owner decision.

| # | Change | Where | Expected effect |
|---|---|---|---|
| 1 | **Job-name table and content lint.** One `jobName()` for the job line, Skip, Finish, resume card, History and PDF. Lint research phrases, source IDs and stray spec tiles (e.g. 1.5 L on "Lower the car"). | `src/domain/labels.ts`, `scripts/integrate-guided.mjs` | O ↓: one name per job; stops the "is this the same thing?" checks |
| 2 | **Start creates the visit, not Prepare.** One title source (80,000 vs "75,000-mile" today). | `journey.tsx`, `journey-steps.ts` | E ↓: browsing has no side effects; Home stops lying |
| 3 | **Theme quick fixes.** Selected-chip contrast in dark mode; Previous arrow at full secondary opacity; Next label wraps to 2 lines instead of shrinking to 13 px. | `theme.ts`, `session.tsx` | E ↓ at 360 px; fixes the unreadable corner chip |
| 4 | **Step layout pass.** The second top-bar line reads "Car raised, 4 of 7"; drop the segmented state bar. Reserved 4:3 frame at ≤ 38svh with the counter inside. Caption on one line. Lines never change height; on screens of 3 lines or fewer the detail is always shown. **★ owner:** Skip job moves into the title sheet (saves ~36 px, so 4 lines fit at ~750 px). | `guided-step.tsx`, `photo-view.tsx`, `step-aids.tsx` | E ↓: the action and its number are visible without scrolling on the common screens |
| 5 | **Numbers and warnings on their lines** (content). Value at 26–28 px with N·m beneath; screen-level tiles removed. | `integrate-guided.mjs` (per-line `spec`, `warn`), `common.tsx` | E ↓: no scroll-up-for-torque; matches R3 05 |
| 6 | **System Back = previous screen in a run**; from screen 1 it pauses to Home. | `nav.ts`, `session.tsx` | Error recovery: no accidental exits |
| 7 | **Offline and install.** Manifest (standalone, icons). Service worker: app shell cache; on Start, fetch the visit's step photos (clips optional). Failed images collapse to a caption. | `src/app/manifest.ts`, new `public/sw.js`, `photo-view.tsx` | Reliability; ~90+ px more height when installed |
| 8 | **Wheel-off checks after the wheels come off, one screen per corner** (R3 08). | `visit-plan.ts`, `visit-rules.ts`, `tire-inspection.tsx`, `wheel-area.tsx` | E ↓: a Camry 80k run drops from 43 to ~31 screens |
| 9 | **Merged Plan and Prepare** (R3 03): To buy first, tools collapsed, chips add rather than replace. **★ owner:** a time line ("Car up once, about 1–1.5 h") where research has ranges. | `journey.tsx`, `tools.tsx`, `preparation.ts` | O ↓: 2,000–5,800 px becomes about one screen |
| 10 | **Home** (R3 01/02): the resume card names the jobs, car state, what's left open and the next screen; Cancel at the card's top right; Minder first on the CR-V; a tile opens a one-job plan. | `dashboard.tsx`, `needs.tsx` | E ↓: from Home to step 1 for an oil change in 2 taps (today 4) |
| 11 | **Calm camera.** No page jump, no toast; the badge and the strip update in place. | `photos.tsx`, `guided-step.tsx` | E ↓: one-handed rhythm |
| 12 | **FindingControl** everywhere; fluid levels on one screen. **★ owner:** the evidence row expands inline and opens the R3 09 sheet on tap, not automatically. | `common.tsx`, `wheel-area.tsx`, `guided-step.tsx` | O ↓: one way to judge |
| 13 | **Timer pill** that follows the owner across screens and Home. | `step-aids.tsx`, `session.tsx` | E ↓ during waits |
| 14 | **Finished-visit gaps:** a "Next due" block, Done to Home, "Create PDF" for old visits, no Resume bar or FAB on History. | `finished-visit.tsx`, `garage.tsx` | Peak-end; answers "what now?" |
| 15 | **Log work** (R3 15 plus pinned rows and Minder chips). | `records.tsx` | E ↓: a shop A1 in about 3 taps |
| 16 | **★ owner: familiar-job mode.** After 2 completions, "Quick list": one screen per job with every line, number and thumbnail; "Show steps" at the top. Recording rules unchanged. | `session.tsx`, `visit-plan.ts` | Keeps the app better than Google for jobs the owner knows |
| 17 | **★ owner: Review names unticked omission-prone lines** (torque, washer, cap, cover), as information only. | `service-review.tsx` | Catches the lapses that matter without a gate |
| 18 | **History Visits / Parts** (R3 12), then the **Library** (R3 14). | `records.tsx`, `planner.tsx` | Years-later scenario |
| — | **Deferred:** the 1280 px layout, the tablet two-column step and the type scale. The type scale goes to the owner as a mockups.css diff. | — | — |

---

## Wireframes (390 px, where mine differs)

### Step screen

Differences from the review:
- **Top bar:** it carries the car state and count; there is no job line.
- **Lines:** they don't collapse.
- **Values:** 26–28 px.
- **Below the lines:** one Tools row.

```
┌──────────────────────────────────────┐
│ Oil change ▾                  Cancel │ ▾ opens sheet: steps, numbers,
│ Car raised, 4 of 7                   │   Skip oil change (★), Pause
├──────────────────────────────────────┤
│┌────────────────────────────────────┐│
││  photo, 4:3, ≤38svh, part spotlit  ││ reserved box: no jump on swipe
││                                    ││
││ ▶ Watch step                 2 / 5 ││ (player out of scope)
│└────────────────────────────────────┘│
│ Spin-on oil filter beside the oil pan│ 14 px, 1 line
│ Change the oil filter                │ 24/700, max 2 lines
│ ○ Remove the old filter              │ 17 px
│   Turn it by hand. Oil runs out.     │ 16 px, always shown (≤3 lines)
│   ⚠ Keep your face out from under    │ on its line, 16/600
│     the oil filter.                  │
│ ○ Fit the new filter     13 ft-lbs   │ 26–28 px tabular
│                          (17.5 N·m)  │ 14 px
│ ○ Refit the drain plug   30 ft-lbs   │ ticked = dimmed, same height
│   New washer.              (40 N·m)  │
│ [thumb][thumb] [+ Photo] [✎ Note]    │ owner + this step's references
│ Tools                          5   › │ ★ one row; rows live in Prepare
├──────────────────────────────────────┤
│  ←   📷²  [ Next                    ]│ 72 px; wraps, never shrinks
│           [ Refill and check for    ]│
│           [ oil leaks               ]│
└──────────────────────────────────────┘
```

### Home: Camry due, and CR-V paused

Differences from the review:
- **Tiles:** tapping one opens a one-job plan.
- **Resume card:** it says what is left open.
- **Cancel:** sits at the card's top right.

```
┌──────────────────────────────────────┐   ┌──────────────────────────────────────┐
│ Garage                             ⋮ │   │ [Camry  Due ] [CR-V  Paused]         │
│ [Camry  Due ] [CR-V  Paused]         │   │ ⌚ 52,000 mi, Dec 13   B1  15%      › │
│ ⌚ 80,020 mi, Dec 6                 › │   │┌────────────────────────────────────┐│
│ 80,000-mile service                  │   ││ Coolant change and          Cancel ││ Cancel away
│ [oil ][rot ][whl ][undr][fluid] →    │   ││ tire rotation                      ││ from Resume
│  Oil   Tire  Wheel Under Fluid       │   ││ [owner's last photo]               ││
│  change rot. checks body levels      │   ││ Car on four stands                 ││ state + open
│ [        Plan service           ]    │   ││ Left open: radiator not refilled   ││ items (memory)
│             Log work                 │   ││ Next: Set the tire pressures       ││
│ Coming up                          › │   ││ [            Resume            ]   ││
│ Oil change at 83,020 mi              │   │└────────────────────────────────────┘│
│ Brake hose, right rear   ⚠ Monitor   │   │             Log work                 │
└──────────────────────────────────────┘   └──────────────────────────────────────┘
```

### Plan and prepare

Differences from the review:
- **Time line:** "Car up once" plus a time range (★).
- **Start:** it creates the visit.
- **Offline:** photos are fetched for offline on Start, and nothing is shown unless the fetch fails.

```
┌──────────────────────────────────────┐
│ ←  80,000-mile service               │ no Cancel: nothing exists yet
│ Car up once, about 1–1.5 h           │ ★ only from research ranges
│ ☑ [img] Oil change               ›  │ 64 px rows, job names from #1
│         0W-16, 4.8 US qt             │
│ ☑ [img] Coolant change           ›  │
│ ☑ [img] Tire rotation            ›  │
│ ☑ [img] Wheel-off checks         ›  │
│ ☑ [img] Underbody checks         ›  │
│ ☐ [img] Cabin filter             ›  │ due items preselected
│ ＋ Other work                        │
│ To buy                               │
│ Oil filter          Confirm by VIN › │
│ Drain plug washer          Need 1  › │
│ Tools                You have all 18 › │
├──────────────────────────────────────┤
│ [            Start service         ] │ creates the visit, caches photos
└──────────────────────────────────────┘
```

### Finished visit (right after Finish)

Differences from the review: "Next due" comes first, and Done returns Home.

```
┌──────────────────────────────────────┐
│ ←  Oil change                ⇪ PDF   │
│ Dec 14, 83,020 mi, done by you       │
│ Next due                             │ journey step 8, shown at the peak
│ Oil change at 86,020 mi              │
│ Engine air filter at 95,020 mi       │
│ [✓ 3 Acceptable] [⚠ 1 Monitor]       │ only when inspections ran
│ Findings (photo rows)                │
│ Done                                 │
│ ✓ Oil change   0W-16, 4.8 US qt      │
│ Photos  [t][t][t]   ✎ Note           │
├──────────────────────────────────────┤
│ [               Done               ] │ to Home, the due list shorter
└──────────────────────────────────────┘
```

---

## Open questions for the owner

1. Is the garage's Wi-Fi solid, and would you add Garage to the Home Screen? The answer sizes item 7.
2. On step screens, may Skip job move into the title menu, and may tools collapse to one row, so that four lines fit without scrolling?
3. After you've done a job twice, would you like a one-screen "Quick list" version of it?
4. Should Plan show a time range ("about 1–1.5 h") where the research has one?
5. At Review, should the app name unticked torque, washer, cap and cover lines, as information only, with Finish still on?

---

## Sources

**Garage's own research**
- Earlier Garage research: `reports/Garage UX cognitive load research.md`, `reports/Guided step granularity for Garage.md`, `reports/Mobile UI layouts for Garage.md`, `reports/Fresh UX patterns for Garage.md`, `reports/Concise warnings for Garage.md`.
  - **Agrees with this report:** no layout shift, the 2-second glance and a large key value, no toasts, the resume card naming open state, condensed mode, timers, no step swipe.
  - **Disagrees:** this report lowers the earlier ≥ 28 px floor to 26–28 px so a value fits beside its line text, and it caps the photo at 38svh rather than the earlier 40–50% vh.

**Government and design systems**
- GOV.UK question pages: https://design-system.service.gov.uk/patterns/question-pages
- GOV.UK complete multiple tasks: https://design-system.service.gov.uk/patterns/complete-multiple-tasks
- GOV.UK "one thing per page" (Design Notes): https://designnotes.blog.gov.uk/2015/07/03/one-thing-per-page/
- Material 3 bottom sheets: https://m3.material.io/components/bottom-sheets/guidelines
- Material 3 lists: https://m3.material.io/components/lists/guidelines
- Material 3 navigation bar: https://m3.material.io/components/navigation-bar/guidelines
- Apple HIG, sheets: https://developer.apple.com/design/human-interface-guidelines/sheets
- Apple HIG, tab bars: https://developer.apple.com/design/human-interface-guidelines/tab-bars
- Carbon empty states: https://carbondesignsystem.com/patterns/empty-states-pattern/

**Nielsen Norman Group**
- Progressive disclosure: https://www.nngroup.com/articles/progressive-disclosure/
- Accordions on mobile: https://www.nngroup.com/videos/accordions-on-mobile/
- Wizards: https://www.nngroup.com/articles/wizards/
- Bottom sheets: https://www.nngroup.com/articles/bottom-sheet/

**Touch and offline**
- Hoober, "How Do Users Really Hold Mobile Devices?": https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php
- web.dev offline cookbook: https://web.dev/articles/offline-cookbook
- web.dev, PWA going offline: https://web.dev/codelabs/pwa-training/pwa1-going_offline
- caniuse, vibration: https://caniuse.com/vibration

**Frontline and field-service products**
- Salesforce Field Service offline briefcase: https://trailhead.salesforce.com/content/learn/modules/offline-briefcase/allow-access-to-information-online
- Dynamics 365 Field Service, work offline: https://learn.microsoft.com/en-us/dynamics365/field-service/work-offline-mobile-app
- Dynamics 365 Guides step card: https://learn.microsoft.com/en-us/dynamics365/mixed-reality/guides/operator-step-card-orientation
- Dynamics 365 Guides voice commands: https://learn.microsoft.com/en-us/dynamics365/mixed-reality/guides/voice-commands
- iFixit markers: https://www.ifixit.com/Help/Markers
