# UI overhaul plan (2026-12-06)

Mobile-first rebuild of Garage's interface. The domain, server, schema and research content stay as they are. Only the presentation layer changes, plus three small additions: two pure domain helpers and one media endpoint.

Evidence base: [Mobile UI layouts for Garage](../reports/Mobile%20UI%20layouts%20for%20Garage.md) (what comparable apps do) and [Garage UX cognitive load research](../reports/Garage%20UX%20cognitive%20load%20research.md) (why, with numeric standards and the 22-row screen checklist). This plan cites them as **[L]** and **[C]**. Where this plan and an earlier milestone brief disagree on presentation, this plan wins. `CLAUDE.md` non-negotiables always win.

## 1. What success means

The owner opens Garage, sees what a car needs, and is working on it with less effort than a web search would take. That remains true after months away from the app.

| Measure | Target | How |
|---|---|---|
| Task time, app vs web search on the same phone | App ≤ search on every benchmark task, including a cold start | Slice 0 baseline, Slice 10 retest |
| Single Ease Question (1–7) after each task | ≥ 6; ≥ 6.3 for "start a job" and "record work" | Owner, after each task |
| Screen acceptance checklist ([C] §"One-page screen acceptance checklist") | All 22 rows pass on every changed screen at 390 px, light and dark | Each slice |
| Tap to visible response | ≤ 100 ms typical, ≤ 200 ms worst, on the owner's phone | `performance.now()` probe, Slice 1 and 10 |
| Disclosure depth | Screen → one sheet. Never a sheet on a sheet | Code review |
| Things the owner must remember between visits | None | Cold-start retest after ≥ 2 weeks |

## 2. Rules that settle disputes during the build

Apply these when a design question comes up mid-slice. They are ordered by evidence strength [C §1].

1. **Correct defaults, never invented ones.** Preselect what the domain computes (the due bundle, today's date, the active car, saved fitment). Never prefill a reading. The odometer, tread and pressure fields start empty, with "Last: …" shown beneath them.
2. **Words beside the picture.** A mark number and its instruction line share one viewport. The spec appears in the step that uses it.
3. **Delete what the current action doesn't need.** Provenance, confidence, intervals and background facts live in the sheet, never on the main surface.
4. **One physical action and one primary button per screen.**
5. **Leave everything exactly where the owner left it.** Reload, lock, network loss and Back all return to the same place.
6. **One status signal per row.** Color only for *Past due* and out-of-limit readings, always with a word. Missing history reads plain **Due**.
7. **Safety is a sentence inside the step**, never a banner, gate or dialog.

### Personal app: what this plan deliberately does not build

- No router library, design-system package or component framework. One small URL-state hook and a handful of shared components.
- No general vehicle picker. There are exactly two cars, so a two-segment switch is enough.
- No i18n, theming engine, feature flags, analytics, onboarding tour, empty-state illustrations or "what's new".
- No notifications or push. The app is opened when the owner decides to do maintenance.
- No gamification, streaks, health scores or celebratory motion.
- No new data model for UI preferences beyond `localStorage` (theme, last car).
- No cost tracking (owner, 2026-12-06). Removed from the UI: the cost fields in Log work, review, shop records and the visit editor; the report's "Include costs" option; the Service costs trend; and "costs" in the Inventory title. The `cents` column and any stored values stay (migrations are append-only, backups unchanged); nothing displays them.
- No reminders of things the owner already knows (owner, 2026-12-06), such as working on level ground or not on the driveway. Safety copy keeps only the vehicle-specific facts: lift points, hybrid power state, stop conditions.

## 3. Decisions

Taken by default, with reasons. Each can be overridden.

| Decision | Default | Why |
|---|---|---|
| Tabs | **Garage, History, Library** on mobile. Inventory and Settings in the overflow menu. Desktop rail lists all five | ≤ 4 labeled destinations [C]; planning is a task you start from Garage, not a place [L] |
| Vehicle switch | Two-segment switch on Garage. Compact car chip in the top bar elsewhere. Fixed and hidden inside a session | Two cars; prevents switching mid-job |
| Tire inspection order | **Corner first**: one screen per wheel with tread, pressure and condition | Matches the existing per-corner result keys and the TireBuddy pattern [L]. No data change needed |
| Step navigation | Buttons only. **No step swipe** | Photo views already use horizontal swipe [C §revisions] |
| Finishing a record | No confirm dialog. Review is the confirmation | Corrections already exist [C §revisions] |
| Discarding a draft | Undo snackbar with a delayed delete, replacing the confirm dialog | Undo beats confirm [C] |
| Theme toggle | Moves to Settings (Light / Dark / System) | Rare action; frees the app bar |
| Odometer entry | Empty field with "Last: 61,900 mi, Nov 30" beneath it | Defaults research; never prefill readings [C] |

**Owner decisions still open.** None of these blocks the core plan. Each is listed in §6 as optional.

1. **Condensed steps after experience.** Once a job has been done twice, should it open as a one-screen list with photos and values, with "Show full steps" at the top? Default: not built.
2. **Pause-point check-offs.** A short non-blocking list before lowering the car or starting the engine. Default: not built.
3. **Check-first tire order** as an alternative to corner first. Default: not built.

## 4. Target experience, screen by screen

Wireframes are 390 px. Values in them are placeholders, not researched specs; real values come from `research/automotive/` through the existing content modules.

### 4.1 Shell

- **Primary pages** (Garage, History, Library) show a slim top bar (title on the left, one icon action, overflow ⋮) and the three-tab bar with permanent labels of 13 px or more.
- **Task pages** (Plan, Prepare, Log work, a history visit) hide the tabs. They show a top bar with back or close, a short title and at most one icon, plus **one** bottom action bar.
- **Focus mode** (an active session) hides all global chrome: no tabs, vehicle switch, theme or overflow.
- **One bottom slot.** A single fixed, safe-area-aware container holds whichever bar the route needs: tabs, action bar, or a resume strip attached above the tabs. Two bars can never stack.
- **Back works.** Screen changes and sheets push browser history entries, so the phone's back gesture closes a sheet or returns to the previous screen instead of leaving the app. Steps inside a session are *not* history entries, and Back from a session returns to where it was opened.
- **Reload restores place.** The URL carries the car, screen, open session and open visit. The session's own cursor is already saved on the server.

### 4.2 Garage (home)

```
+--------------------------------------+
| [icon] Garage                    [:] |
+--------------------------------------+
| [ Camry  Due    ][ CR-V  In progress]|
|                                      |
| 81,240 mi, Nov 12                  > |
|                                      |
| 80,000-mile service                  |
|  Under the hood                      |
|   Engine oil and filter, cabin air   |
|   filter +3                          |
|  Wheels and brakes          Past due |
|   Rotate tires, inspect brakes       |
|  Shop                                |
|   Inverter coolant                   |
|                                      |
| [   Plan 80,000-mile service       ] |
|              Log work                |
|                                      |
| Coming up                          > |
+--------------------------------------+
| [Garage]     [History]    [Library]  |
+--------------------------------------+
```

With a draft in progress, the bundle block is replaced by the resume card:

```
| Oil change, step 4 of 9              |
| Last done: Remove the drain plug     |
| Next: Drain the oil                  |
| Paused 25 min ago                    |
| [        Resume oil change         ] |
```

- **Segment states** come from the existing fleet summary, each a single word: *Past due*, *Due*, *In progress*, *Finding*, *Up to date*, *Needs reading*. "Service history needed" goes.
- **Reading line.** Odometer and date. On the CR-V a second line shows the owner-entered Minder code and oil life, or the action "Add Minder reading". Never derived. Tapping either line opens the check-in sheet.
- **When a reading is stale or the Minder is missing**, the primary button becomes **Update odometer** (or **Update odometer and Minder**) and the bundle shows "Due status needs a current reading." This is the existing `checkInFirst` logic, shown more simply.
- **The bundle block** groups everything the planner would preselect (due, overdue, open findings, recommended care) under the catalog's area categories, plus a **Shop** group for professional work. Each area line names up to two tasks, then "+N". The bundle heading is the Toyota milestone, the owner-entered Minder code, or "Due now". Tapping anywhere on the block opens the planner.
- **Coming up** opens a sheet with the next bundles by mileage or date, and conditional items with their conditions.
- **Removed:** "Do now 19", "13 more", "Recommended checks", the "More: … coming up, … conditional" row, every "History needed" chip, the per-row "80,000-mile service" subtitles, and the quick-job buttons (they move to the planner). "Discard draft" moves into the session's close menu.

### 4.3 Plan (task page)

```
+--------------------------------------+
| <-  Plan    Camry                [Q] |
+--------------------------------------+
| Update odometer        Last: 81,240 >|   (only when stale)
|                                      |
| (Oil change) (Rotate tires)          |
| (Inspect wheel area) (Coolant)       |
|                                      |
| 80,000-mile service                  |
|  UNDER THE HOOD                      |
|  [x] Engine oil and filter         > |
|  [x] Cabin air filter              > |
|  WHEELS AND BRAKES                   |
|  [x] Rotate tires                  > |
|  [x] Inspect brakes      Past due  > |
|  SHOP                                |
|  [x] Inverter coolant        Shop  > |
|                                      |
| Add more                           v |
+--------------------------------------+
| [         Prepare 22 tasks         ] |
+--------------------------------------+
```

- **One-job chips** (the former home buttons, per car) *replace* the selection with that job's existing `seedFor` intent. Tapping the active chip restores the bundle.
- **Rows.** The checkbox toggles the task; tapping the text opens the **task sheet**. Labels appear only where they apply: *Past due*, *Shop*, *Record only*, *Deferred*. The kebab menus go.
- **The task sheet** shows why the task is listed (the existing `WhyContent`), last done, the source, a *With the guide / Without the guide* segmented choice, **How it's done** (the full-screen guide), and **Defer** or **Remove deferral**.
- **Add more** is one collapsed section holding coming-up, conditional, optional and all other catalog tasks, grouped by area. Search (the top-bar icon) filters every row and offers "Add '…' as your own task".
- **Removed:** the four-step circle stepper, the inline search field, "Check recommended", "Uncheck all", "Select both coolant circuits" (both circuits are already defaults when due), the info `Alert` for drafts, and the stacked sticky bar.
- **With a draft open**, the planner is reachable for reference, and its bottom bar reads **Resume oil change**.

### 4.4 Prepare (task page)

The current content structure stays: lifting equipment, tools with "Have it", parts and fluids, specs, tasks, shop. No generic reminders like level ground.

- **Top bar:** back arrow (the current *Change plan*: re-seeds the planner), title "Prepare" plus the job name, and overflow with *Discard*.
- **Bottom bar:** one primary button, **Start oil change** (named from `draftTitle`).
- "Pause" goes; closing autosaves. Specs use the reading style from §4.5. Section headings use the 13 px label style, not `overline` at 11 px.

### 4.5 Guided step (focus mode)

```
+--------------------------------------+
| [X]  Oil change       4 of 9    [=]  |
| =========--------------------------  |
+--------------------------------------+
| +----------------------------------+ |
| |  photo, cropped, part ringed     | |
| |      (1)    (O)       (2)  [cam] | |
| +----------------------------------+ |
|            o  .  .                   |
| Remove the drain plug                |
| ! Oil may be hot. Stop if the car    |
|   moves on its supports.             |
| [ ] 1 Place the pan under the plug   |
| [ ] 2 Turn the plug counterclockwise |
|                                      |
| Drain plug                           |
| 40 N·m (30 lbf·ft)                   |
|                                      |
| [note] [photos 2]          Defer task|
+--------------------------------------+
| [<]   [   Next: Drain the oil      ] |
+--------------------------------------+
```

- **Top bar:**
  - **Close (X)** saves and leaves; it confirms nothing.
  - **Job title.**
  - **"4 of 9"** with a thin progress bar.
  - **List icon** opens the step sheet: phases, steps with done marks, free jumps, the *Tools and specs* reference that currently sits in an accordion on every step, *Defer [task]*, and **Review** at the foot.
- **Body order:**
  1. Interactive photo view at most `min(45svh, 420px)`, with a camera button on the image corner.
  2. Step title, 22–24 px semibold.
  3. Stop condition as one inline caution line (icon plus text, warning color), not an `Alert` box.
  4. Checklist or instruction text.
  5. Timer, if the step has one.
  6. Specs as readings.
  7. Saved fitment and Minder status (CR-V), as today.
  8. *Normal* / *Signs of trouble*: visible on observation steps, a collapsed row elsewhere.
  9. Measurements and condition.
  10. A note and photo row, then *Defer task* as a quiet text button.
- **Specs as readings:**
  - Each spec text splits at its first colon into a 13 px label and a value of 28 px or more, with tabular numerals. Example: "Drain plug" over "40 N·m (30 lbf·ft)".
  - Text without a colon renders at 18 px semibold.
  - Tapping a reading opens the spec sheet with its source.
- **Bottom bar:**
  - An icon-only Back (48 px).
  - A 56 px primary button labeled **Next: [next step label]**, which becomes **Review** on the last step.
  - On an observation step with a condition chosen as OK, the existing quick-advance stays, with the label **OK, next**.
- **Removed:**
  - the global app bar
  - the *Steps / Review / Pause* text links
  - the always-visible "Saved" / "Saving…" status (only problems show, inline)
  - the per-step *Tools and service instructions* accordion
  - the "phase, step x of y" caption above the title
  - the location line when it repeats the title
- **Screen wake lock** is held automatically for the session's lifetime, and the button goes.
- **Content limits:** 8 of 46 researched checklists exceed 5 items. Splitting them is a content change through `scripts/integrate-guided.mjs`, not part of this plan. List them in `docs/LOCAL-STATUS.md` as editorial follow-up.

### 4.6 Tire corner (focus mode)

```
+--------------------------------------+
| [X]  Inspect tires    2 of 4    [=]  |
+--------------------------------------+
|  [LF  OK ]  [RF  now]                |
|  [LR  -- ]  [RR  -- ]                |
+--------------------------------------+
| Right front                    [cam] |
| Tread (/32)                          |
| [ Inner ] [ Center ] [ Outer ]       |
|  Last 7     Last 7     Last 6        |
| Replace at 2/32 or less              |
| Pressure (psi)           Target 35   |
| [ Cold  ]  [ After adjusting ]       |
|  Last 34                             |
| Tread surface  (No damage)(Watch)(Serious)|
| Outer sidewall (No damage)(Watch)(Serious)|
| Valve stem     (No damage)(Watch)(Serious)|
| How to check                [thumb] >|
| Add note                             |
+--------------------------------------+
| [<]   [     Next: Left rear        ] |
+--------------------------------------+
```

- **The corner strip** replaces the large wheel map on phones. Each corner shows the worst result in color once measured, grey while untouched, and can be tapped in any order. The full `WheelMap` stays on desktop and for rotation, where movement arrows matter.
- **No sub-tabs.** Tread, pressure and condition stack on one screen. `work.tirePhase` is no longer written; it stays in the schema for old drafts and is ignored.
- **Condition rows are toggle chips** with nothing selected. Unselected is the domain's existing `unseen` value, so Review records it as *Not inspected*. The inner sidewall stays disabled for DIY as today.
- **"Last …" labels** come from the existing past-result lookup (same tire instance), never as values.
- **How to check** opens the sheet with the gauge photos and wear comparisons, replacing the three accordions and the condition-example dropdown.
- **Removed:** the intro sentence, "1 of 4 recorded" (the strip shows it), the caption "Checks you skip are recorded as not inspected", the dropdown grid and the red `Alert` banner. A serious condition shows as one caution line under the chip row.
- **The wheel area** follows the same pattern: image first, surface chips, the corner strip, and one *Next* button. Its "Save as not inspected" label is honest and stays.

### 4.7 Review and finish

```
+--------------------------------------+
| <-  Review       Oil change          |
+--------------------------------------+
| Needs attention                      |
|  Right front tire, outer 3/32  [img] |
| Done (5)                           v |
| Not inspected (2)                  v |
| Date [Dec 6]   Odometer [      ] mi  |
|                Last: 81,240 mi       |
| Notes (optional)                     |
| [x] Reset maintenance reminder       |
| Photos (4)                         v |
+--------------------------------------+
| [              Finish              ] |
+--------------------------------------+
```

- *Not inspected* lists exactly what will be recorded that way. Finishing is never blocked by it. The existing *tasks remaining* rule (tire, wheel and rotation work keeps per-position records) shows as a one-line link to the first open step.
- **Discard draft** moves to the top-bar overflow and uses Undo.
- The PDF report and printable summary move to the finished record. Drafts reach them through the overflow menu.
- **Done summary:** what was done, readings, photo count, findings and the next due bundle line, then **Back to Garage**. The full needs list repeated here goes.

### 4.8 History (primary page)

```
+--------------------------------------+
| History   (Camry v)             [Q]  |
+--------------------------------------+
| (Visits) (Findings) (Tire photos) (…)|
| 2026                                 |
| Nov 12   81,240 mi              DIY  |
|  Engine oil and filter, tire         |
|  rotation, brake inspection          |
| Jun 3    76,010 mi             Shop  |
|  Inverter coolant                    |
| Trends                             v |
|                      [+ Log work ]   |
+--------------------------------------+
| [Garage]     [History]    [Library]  |
+--------------------------------------+
```

- **Filter chips** replace the *Record type* select: Visits, Findings, Tire photos, Wheel parts, plus a "More" chip opening a sheet with Diagnostics, Replacements, Odometer and Minder.
- **Log work** is the one extended FAB on this page.
- **Log work becomes a task page.** "Done by" is a segmented control (Me / Shop / Dealership / Other). The odometer starts empty with "Last: …" beneath it. Notes and the Minder code sit behind "Add details". "Shop wheel and brake report" becomes a choice inside Log work rather than a separate link.
- The visit view keeps its content and gets a task-page top bar.

### 4.9 Library (primary page)

- Search field plus category chips (Cabin, Under hood, Wheels, Underbody) replace the select.
- Rows open the full-screen guide (the existing `GuideDialog`), not inline accordions that expand a whole manual in the list.
- "Specifications" stays as a chip.

### 4.10 Inventory and Settings (overflow)

- Restyle only: task-page top bar, theme tokens, segmented controls for 2–4 options, and no `PageTitle` h2.
- Settings gains Appearance (Light / Dark / System).
- Inventory logic is unchanged. The page is titled "Inventory"; cost display goes.

### 4.11 Manual pages (owner request, 2026-12-06)

Each citation opens the actual manual page. Mockups: frame 05 (source row) and frame 13 (viewer).

- **Files:** the four manufacturer PDFs are cached in gitignored `public/guide/local-manuals/` and never committed:
  - Camry Warranty & Maintenance Guide `T-MMS-21CamryHV.pdf`
  - Camry Owner's Manual `OM06188U.pdf`
  - CR-V Owner's Manual `ATLA2121OM.pdf`
  - CR-V Maintenance Minder `2021_CR-V_Maintenance_Minder_System.pdf`

  SHA-256 hashes are recorded in `docs/LOCAL-STATUS.md`.
- **Page mapping:** citations use printed page numbers. PDF page = printed page +2 (Camry guide), +0 (Camry owner's manual), +2 (CR-V owner's manual; its embedded page labels are wrong). Each offset was verified against page text.
- **Rendering:** `scripts/render-manual-pages.mjs` renders pages to WebP with pdf.js in the shared Chromium (pdfjs-dist as a dev dependency):
  - the whole Camry guide (67 pages) and Minder (5)
  - the maintenance and specification chapters of both owner's manuals (Camry pp. 431–481, CR-V pp. 567–653)
  - about 140 pages, roughly 20–40 MB, gitignored

  Text positions from pdf.js locate the cited item on the page. A highlight is stored only where the page text matches the research item (for example, "Drive shaft boots" for CV boots), never placed by hand.
- **Source row:** wherever a source is cited (task sheet, the step's Tools and specs sheet next to each spec, the Library guide header), the citation is a tappable row with the page thumbnail, the short manual name ("Maintenance Guide", "Owner's Manual", "Maintenance Minder") and the page.
- **Viewer:** a full-screen task page.
  - Top bar: ✕, manual name, open-PDF icon (the full local PDF at `#page=N`).
  - Page: opens zoomed so the cited block fills the width, with the cited line highlighted.
  - Pinch to zoom and pan.
  - Bottom bar: previous page, page number, next page.
  - Works offline.

## 5. Shared building blocks

Built once in Slice 1 and used everywhere after. File names are proposals and can follow existing conventions if they differ.

| Block | File | Notes |
|---|---|---|
| Theme tokens | `src/ui/theme.ts` (moved out of `garage.tsx`) | See below |
| URL state and Back | `src/ui/nav.ts` | See below |
| Bottom slot | part of `src/ui/garage.tsx` | Renders tabs, an action bar or a resume strip from route state. Body padding is set once from the slot's height |
| Task page | `src/ui/task-page.tsx` | `TaskPage({back\|close,title,action,bottom,children})`. Sticky top bar; bottom bar rendered into the slot |
| Sheet | `src/ui/sheet.tsx` | See below |
| Snackbar and undo | `src/ui/snackbar.tsx` | See below |
| Wake lock | `src/ui/wake-lock.ts` | `useWakeLock(active)`: request on mount, re-acquire on `visibilitychange`, release on unmount, fail silently. Shared by session and `StepTimer` |
| Delayed spinner | `src/ui/common.tsx` | Renders nothing for the first 600 ms. Replaces the bare `CircularProgress` page loaders |
| Reading | `src/ui/common.tsx` | `Reading({label,value,unit,last})`, the large tabular value used for specs, targets and timers |
| Chip choice | `src/ui/common.tsx` | `ChoiceChips`: `ToggleButtonGroup exclusive` with **no initial value**, ≥ 48 px. Replaces condition dropdowns and 2–4 option selects |
| Due bundle | `src/domain/bundle.ts` + `tests/bundle.test.ts` | See below |
| Resume summary | `src/domain/resume.ts` + `tests/resume.test.ts` | `resumeSummary(session, steps)`: last completed step label, next step label, step N of M, `updatedAt`. Uses current guide labels like `StepNavigator` does. No invented "open items" (see §6) |

**Theme tokens** (`src/ui/theme.ts`):
- body 16 px, 17 px inside focus mode
- step title 24 px / 650
- page title 22 px
- label 13 px / 650 (replaces the 11 px `overline`)
- buttons 48 px, primary 56 px
- `TextField` size medium
- `IconButton` 48 px
- milder heading letter-spacing
- the existing palettes

**URL state and Back** (`src/ui/nav.ts`):
- `useNav()` reads and writes `?car=&view=&session=&visit=&job=&sheet=` with `history.pushState` / `replaceState`, and listens to `popstate`.
- It replaces the `screen`, `session`, `seed`, `intent`, `visits` and `selected` `useState` hooks in `garage.tsx`.
- Next supports native pushState: read `node_modules/next/dist/docs/01-app/01-getting-started/04-linking-and-navigating.md` (Using the native History API) before writing it.
- Car and theme stay in `localStorage` too.

**Sheet** (`src/ui/sheet.tsx`):
- `SwipeableDrawer anchor="bottom"` with a grabber, a visible Close button, about 50 svh by default and expandable.
- Back closes it, through a pushed entry.
- One sheet at a time: opening another replaces its content.
- `disableDiscovery` and `disableSwipeToOpen` (the iOS edge swipe is Back).
- It replaces the `Dialog`s used by `WhyDialog`, `CheckInSheet`, `InServiceSheet`, `StepNavigator`, `DeferDialog`, the defer dialog in `session.tsx` and `PlacardDialog`.
- Photo zoom and `GuideDialog` stay full-screen dialogs.

**Snackbar and undo** (`src/ui/snackbar.tsx`):
- One host above the bottom slot, in the safe area.
- `useUndo()` returns `run({label, apply, commit, revert})`: it applies locally at once, shows "Label · Undo" for 8 s, then commits.
- A commit error shows a snackbar with the server message and reverts.
- Closing the tab before commit leaves data intact, which is the safe failure.

**Due bundle** (`src/domain/bundle.ts` + `tests/bundle.test.ts`):
- `bundleFor(needs, catalog)` returns `{title, areas:[{area, items}], comingUp, conditional}`, built from `groupNeeds` plus `procedure.category`, with professional performers grouped as Shop.
- The title is the Toyota milestone, the owner-entered Minder code or "Due now".
- `category:'unknown'` items show as **Due** (the no-unknown-history rule).
- Pure and framework-free.

**Query defaults** (`garage.tsx`):
- Retries 2 with backoff for GETs, mutations unchanged.
- Prefetch both cars' overview and needs on load, so switching cars is instant (two cars only).

**Platform** (`src/app/layout.tsx` / `print.css`):
- `export const viewport` with `viewportFit:'cover'`, `themeColor` and `width=device-width`.
- `enterKeyHint` on numeric fields (`common.tsx`).
- The reduced-motion rule keeps opacity fades and removes transforms only.
- `overscroll-behavior: contain` on sheets and zoom.

## 6. Slices

Each slice is a coherent, shippable change. Sizes: S ≈ half a session, M ≈ one session, L ≈ two.

**Every slice ends with:**
- TypeScript passing
- focused `node --test` tests
- updated E2E specs for the touched flows, run against `scripts/dev-isolated.sh`
- a Playwright screenshot review at 390 and 320 px, light and dark
- the 22-row checklist
- an editorial pass per `docs/EDITORIAL_STYLE_GUIDE.md`
- an entry in `docs/LOCAL-STATUS.md`
- a redeploy, with a read-only check at `https://garage.home.arpa`

### Slice 0: Baseline (S, owner time ~30 min)

Before changing anything, record what "better" means.

1. Screenshot every primary screen and one step of each guide family at 390 px into `evidence/ui-baseline/`.
2. Have the owner run five tasks, timed, first by web search and then in the current app, rating each 1–7:
   - What's due on the CR-V?
   - How much oil does the Camry take, and which filter?
   - Start an oil change and reach the drain-plug step.
   - Record yesterday's tire rotation with one photo.
   - Find the photo from the last wheel-area inspection.
3. Add a 20-line `performance.now()` tap-to-paint probe behind `?probe=1` (dev only) and record the owner's phone numbers.
4. Record the results in `docs/LOCAL-STATUS.md`.

Synthetic data only: use `dev-isolated.sh`, never real history.

### Slice 1: Foundations (M)

Everything in §5 except the due bundle and the resume summary, with as little visual change as possible:
- theme tokens
- `nav.ts` with Back and reload restore
- bottom slot
- `TaskPage`
- `Sheet`
- snackbar host
- wake lock
- delayed spinner
- `Reading`
- `ChoiceChips`
- query retries and prefetch
- viewport and reduced motion

Migrate existing dialogs to `Sheet` where it is mechanical (`WhyDialog`, check-in, in-service, defer). Add `tests/helpers.ts` with journey helpers (`openPlanner`, `nextStep`, `finish`, `openStepList`), so later label changes touch one file.

**Acceptance:**
- Android back closes a sheet and returns from History to Garage.
- Reload on a step reopens that step.
- No control is under 48 px.
- Nothing visible flashes under 600 ms.

### Slice 2: Shell and navigation (S)

- Three tabs; Service is removed as a tab.
- Primary vs task page chrome; focus mode skeleton (session renders with no global chrome); the resume strip on History and Library.
- The vehicle switch moves out of the app bar, and the theme moves to Settings.
- Desktop rail with five items, hidden in focus mode.

**Acceptance:** the planner and session never show two bottom bars; the tabs never appear on a task page.

### Slice 3: Garage home (M)

`bundle.ts` and its tests. Then `dashboard.tsx` rebuilt per §4.2:
- segment states
- the reading line
- the bundle block
- the one primary button
- Log work as a text button
- the Coming up sheet
- the resume card, with `resume.ts` and its tests

`NeedsGroups`, `Limited`, `MoreRow` and `NeedTags` stop being used on home. Keep them only if Done or Plan still need them; otherwise delete them.

**Acceptance:**
- Five-second test: the owner names what's due and what to tap.
- No counters, no "History needed".
- Both cars, with and without a reading, with and without a draft.

### Slice 4: Plan, check-in and Prepare (M)

`journey.tsx` `Plan` per §4.3:
- one-job chips
- area-grouped preselected rows
- the task sheet (absorbing `PlanRow`'s menu, `WhyDialog` and `DeferDialog`)
- Add more
- search in the top bar
- the "Prepare N tasks" bottom bar

Check-in sheet: the odometer starts **empty** with "Last: …" beneath it. The 409-conflict correction flow stays.

Prepare per §4.4.

**E2E:** `service-plan.spec.ts`, `garage.spec.ts`, and the plan steps of the four guide specs.

**Acceptance:** an oil change reaches Prepare in three taps from Garage (Plan → Oil change chip → Prepare).

### Slice 5: Guided step focus mode (L)

`session.tsx` and `guided-step.tsx` per §4.5:
- the top bar with step sheet (`StepNavigator` moves into `Sheet` and gains Review, Defer and the Tools and specs reference)
- image-first body order
- the inline caution line
- specs as readings
- the photo height cap
- the bottom bar with "Next: …"
- automatic wake lock
- save status shown only on problems
- `Panel` wrappers removed around steps (no card soup)

`RecordedTask` (record-only and shop tasks) gets the same top and bottom bars.

**E2E:** every guide spec (`camry-coolant`, `crv-coolant`, `crv-cvt`, `crv-differential`, `guidance`, `maintenance-visuals`) through `tests/helpers.ts`.

**Acceptance:**
- At 390 × 844, the photo, the title, three checklist lines and the key reading are visible without scrolling on the oil drain step.
- Close and reopen lands on the same step.

### Slice 6: Inspection entry (M)

`tire-inspection.tsx` per §4.6:
- the corner strip (a compact variant of `WheelMap`)
- one stacked corner screen
- `ChoiceChips` for surfaces
- "Last" labels
- the How to check sheet
- caption and banner removed

`wheel-area.tsx` gets the same treatment. Observation steps in `guided-step.tsx` get condition `ChoiceChips` (OK / Watch / Repair / Not applicable). Unselected stays *Not inspected*, as `advance()` already records.

**E2E:** `rotation.spec.ts` and the tire and wheel steps in `garage.spec.ts`.

**Acceptance:** a skipped surface is still recorded as not inspected (existing integration tests `wheel-session` and `wheel-area` pass unchanged).

### Slice 7: Review, finish and done (M)

Review per §4.7: grouped *Needs attention*, *Done*, *Not inspected*; the odometer empty with "Last"; optional fields behind "Add details"; photos collapsed; Finish in the bottom bar.

Discard draft through `useUndo`, with a delayed `DELETE`. If the server refuses because files are attached, revert and show its message.

The PDF and printable summary move to the finished record and the overflow menu. The report loses its "Include costs" option. The Done summary is trimmed.

**E2E:** finish and discard paths.

### Slice 8: Photo capture without friction (M)

Today a photo takes four actions: Take photo, *When taken* select, caption, Upload.

**New flow:**
- The camera button on the image or corner opens capture directly.
- The file uploads **immediately**, with moment `progress` (or `finding` when the step has a Watch or Repair result).
- A local object-URL thumbnail appears at once, with a thin upload bar.
- Caption and moment are editable afterwards from the thumbnail.

**Server:**
- Add `PATCH vehicle/:id/sessions/:sid/media/:mid` for `notes` and `moment`, allowed only while the session is a draft, enforced on the server.
- Add an integration test for it.
- No migration is needed (the columns exist).

Photo removal uses `useUndo`. Keep the "Choose image" path, because `capture` is unsupported in some browsers [C].

**Optional follow-up:** hold unsent files in IndexedDB for flaky Wi-Fi.

### Slice 9: History, Log work and Library (M)

`records.tsx`, `planner.tsx` (`Planner`, `LibraryView`) and `history-visit.tsx` per §4.8–4.9:
- filter chips
- the Log work FAB and task page with segmented "Done by"
- "Add details"
- the wheel report folded into Log work
- Library chips and full-screen guides
- no big page titles
- cost fields and the Service costs trend removed (stored values kept)

### Slice 9b: Manual pages (S)

Per §4.11: the render script, citation data (`doc`, `page`, optional highlight from page text), the source row in the task sheet, step specs and Library, and the viewer. Tests: offsets for one cited page per manual (page text contains the cited item), and every citation resolving to a rendered page.

### Slice 10: Polish, motion and evaluation (M, plus owner time)

**Motion:**
- View-transition step slide and screen fades as progressive enhancement: `document.startViewTransition` around nav and cursor changes, 150 ms exit and about 210 ms enter, nothing over 400 ms.
- Reduced motion swaps them for a crossfade.
- The ring pulse plays once on step entry instead of three times.

**Restyle:** Inventory and Settings per §4.10.

**Evaluation:**
- Rerun the Slice 0 tasks.
- Two or more weeks later, run the cold-start retest.
- Raw TLX on the longest walkthrough.
- Fix the top problems found.
- Record everything in `docs/LOCAL-STATUS.md`.

### Optional (only on owner request)

- **Condensed steps after experience** (open decision 1). Per operation, visible, one tap to full steps, photos never hidden [C].
- **Pause-point check-offs** (open decision 2). Non-blocking. Unchecked items record as "not confirmed". Items come only from researched procedure content.
- **Open items on the resume card**, such as "Drain plug out". This needs a researched `opens` / `closes` field on guided steps through `scripts/integrate-guided.mjs`. Never inferred in the UI.
- **Offline photo queue** in IndexedDB.

## 7. Copy changes

The concrete strings that change. Final wording still goes through the editorial guide in the rendered UI.

| Current | New |
|---|---|
| Tab "Service" | (removed; planning starts from Garage) |
| "Plan service" / "Plan" | "Plan 80,000-mile service" / "Plan Minder A1 service" / "Plan service" |
| "Resume" + "8 service tasks" | "Resume oil change" (resume card names last and next step) |
| "Do now 19", "13 more", "Recommended checks 3", "More 3 coming up, 3 conditional" | (removed) bundle block and "Coming up" |
| "History needed" chip | (removed) plain "Due" via bundle |
| "Continue" (planner) | "Prepare 22 tasks" |
| "Start" (prepare) | "Start oil change" |
| "Save and next" / "Save and review" / "Save corner" | "Next: [step]" / "Review" / "Next: Left rear" |
| "Acceptable & next" | "OK, next" |
| "Pause", "Steps", "Review", "View steps" | close icon, step-list icon, Review at the foot of the step sheet |
| "Saved" / "Saving…" status | (removed while healthy) |
| "Keep screen awake" / "Allow screen sleep" | (removed; automatic) |
| "Checks you skip are recorded as not inspected." | (removed; Review lists "Not inspected (n)") |
| "Park on level ground. Set the parking brake…" intro under "Inspect tires" | moves into the first corner's caution line, once |
| "Discard draft?" dialog | "Draft discarded · Undo" |
| "Service history" page title | (removed; tab names it) |
| "Record type" select | filter chips |
| "Log a wheel and brake report" | a choice inside Log work |

The "·" in the snackbar copy is the platform convention for "message · action" in a single snackbar line. If the editorial review prefers, render the message and the Undo button without a separator.

## 8. Tests and verification

- **Unit tests (new):** `tests/bundle.test.ts` (grouping, titles, unknown shown as Due, findings, shop group, both cars) and `tests/resume.test.ts`.
- **Integration (new):** the media PATCH endpoint, draft-only.
- **Integration (must pass unchanged):** `wheel-session`, `wheel-area`, `planning`, `preparation`, `history-import`. They guard the not-inspected, stale-revision and immutability invariants that the UI must not weaken.
- **E2E:** all 16 tests move to `tests/helpers.ts` actions in Slice 1, so label changes later touch one file. Run them per slice on `dev-isolated.sh`, never on the stack database.
- **Rendered review:** at 390 and 320 px in light and dark, plus 1440 desktop once per slice. Save screenshots to `evidence/ui-overhaul/<slice>/`.
- **Full release verification** (lint, build, the whole E2E suite, Docker, restore) is a separate milestone after Slice 10, per `AGENTS.md`.

## 9. Risks

| Risk | Mitigation |
|---|---|
| URL state and existing `localStorage` drafts disagree after reload | URL holds only ids. The draft hook still reconciles revisions exactly as today |
| Back gesture on iOS conflicts with a bottom sheet's swipe | `disableSwipeToOpen`, a visible Close and Back through history. Test on the owner's iPhone in Safari and in a Home Screen install |
| Removing tabs inside sessions hides the way out | Close (X) is always top-left, and Back works |
| E2E churn slows every slice | `tests/helpers.ts` in Slice 1 |
| Condensed mode becomes a forgotten hidden mode | Not built without owner decision. If built, visible and per operation |
| A big-bang rewrite stalls | Slices are independently deployable. Old components are deleted only when their last caller moves |
| View transitions are experimental | Enhancement only, behind feature detection, Slice 10 |
| Wake lock in an iOS Home Screen app is unconfirmed before 18.4 | Fails silently. The timer still chimes |
| Immediate photo upload sends an unwanted photo | Undo snackbar on capture, and removal stays available while the session is a draft |

## 10. Where to start

1. Slice 0 baseline (owner tasks plus screenshots).
2. Slice 1 foundations, beginning with `src/ui/theme.ts` and `src/ui/nav.ts`, then `tests/helpers.ts`.
3. Continue in order. Slices 3, 4 and 5 deliver most of the value; 6–9 follow the same patterns.
