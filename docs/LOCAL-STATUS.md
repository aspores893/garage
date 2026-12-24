# Local implementation status

Resume here after a new session or context compaction: read `CLAUDE.md`, `docs/PRODUCT-DIRECTION.md`, `docs/PLANNING-CONTRACTS.md`, then this queue.

## Usage recording and replays (2026-12-24)

Owner: "a way to track me (telemetry) while i use the app doing jobs, so we can analyze where i might be having trouble", "track every tap and where they show up", "we could also make replays like mouseflow", "give it its own page not under settings", "show typing its me".

- **Recorder** (`src/ui/usage.ts`, started once by `App`): screens and steps (`usePlace` in `garage.tsx` and `session.tsx`), sheets, every tap with where it landed and the edges of its control, taps that did nothing and why (`missReasons`: off, near with the gap in px, slip, held, text; closing the keyboard, stopping a scroll and empty space are kept but not counted), typing, searches, video play, pause and jumps, leaving the app and coming back, messages, failed requests and crashes, and scrolling back and forth. A tap the phone moves onto the control beside it counts as a tap.
- **Replays** (`src/ui/replay.ts`): rrweb 2.4.0 (MIT, pinned; installed with nothing newer than two weeks) records the page and its changes, typing included. Parts go every second when something changed; the last one leaves as a beacon. `keepalive` is used only while leaving: browsers allow about 64 KB of it at once, and the first version, which used it for every part, stopped each replay after a few seconds. The journey now fails if a replay ends more than 4 s before its last event. The Usage page itself is recorded, a playing replay is not (`rr-block`).
- **Storage:** `usage_events` (migration 011) and `usage_replays` (012, gzipped parts), in the app's own database, so backups carry them. Nothing goes to another service. No link to `service_sessions`: a canceled visit keeps its events. Nothing is deleted automatically.
- Unsent events wait in localStorage and go when the connection is back; the server ignores one it already has. Unsent replay parts wait in memory only.
- An event the server can't read is left out and the rest of its batch is saved. Coming back after more than 30 minutes away counts as opening the app again, with a replay of its own, since a phone can keep it open for days.
- **Usage page** (menu on a phone, side menu on a wide screen; `usage-page.tsx`, `replays.tsx`): screens and steps with the most signs of trouble first, each with its taps drawn over the screen as it was; replays with speed, steps, missed taps and messages to jump to; recording on or off for this device. Time on a step is shown but is not a sign of trouble, since most of it is work on the car.
- `node --import tsx scripts/usage-report.mjs [--visit <id>] [--since <date>] [--events]` prints the same summary as text, read through the app.
- Browsers run by a test are not recorded unless they set `window.__garageUsage`.
- Size: a scripted visit of 31 steps took 0.29 MB.
- Checks: 208 fast tests, all 22 integration files, tsc, eslint 0 errors, copy scan 0, guide check. The upload fixes came after the full fast and integration runs; after them `usage.integration.ts`, tsc, lint of the changed files and the journey for both cars were run again. First deployed 2026-12-24 06:49 UTC with the replay fault, fixed version 07:09 UTC (backup `garage-pre-deploy-2026-12-24T070923Z.tar.gz`). Ten live screens read-only without errors.
- Not checked: a real iPhone (taps, leaving the app and replays in Safari).

## Tire wear prediction (2026-12-24)

Owner: "i really like the idea of 3... we can use a prediction model?", "id like a number but lavelled predicted", "share across all four tires, and is there a way to say WHEN new tires were installed?", "tire wear can be a section on the hpome page too", "it should predict a date ill need new tires".

- **Model** (`src/domain/tire-wear.ts`): Bayesian straight-line wear. It starts from typical wear (1/32 in per 6,500 mi, wide spread) and moves toward the car's own as readings are added. The four tires share the car's rate and each keeps its own number. The shallowest groove counts. Tires are followed through rotations with `makePlan`; a rotation logged without its pattern gives one prediction for the set; a 2/32 in jump starts a new tire. It never makes a job due or sets a condition.
- **Weight on the car's own wear**, readings 5,000 mi apart: 1 reading 0%, 2 = 38%, 3 = 75%, 4 = 90%, 5 = 97%. The installation mileage acts as another reading (a new tire is taken as 10/32 in).
- **Date:** miles left divided by how far the car is driven a day, from the odometer reading nearest a year back when it is at least 180 days old, otherwise from the in-service date (2021-01-01 when none is saved).
- **Tire wear section** (`src/ui/tire-wear.tsx`) on Home, above Done, and in History under the visits: miles left, "New tires in …", "Predicted from …", the chart down to the red zone at 2/32 in with its date, and in History the miles left per wheel.
- **Tires installed** (sheet in the same section): date, and either the odometer that day or the miles on these tires; the date alone is enough and the mileage is then estimated ("About"). New tires starts a new set and keeps the pressures and supplies (`newTireSet` in `rotation.ts`, shared with Settings). It uses the existing setup record; no migration.
- Neither car has a tread reading or an installation mileage in production yet, so Home shows "When were the tires installed?" until one is saved.
- Trends looked up tread and pad readings under old step ids, so it always said "No readings yet". Fixed.
- Accuracy, simulated only: the real life falls in the model's 80% range 79 to 84% of the time; the shown number is off by about 27% with one reading and 18% with five, if real wear matches the starting assumptions. Not checked on real tires.
- Saving when the tires went on no longer breaks an open rotation: `saveSession` treats the installation date and mileage like the pressures. It used to answer "Tire positions changed". A different tire set is still rejected.
- Checks: tsc clean, eslint 0 errors, 202 fast tests (12 for the model), copy scan 0, guide check, all 21 integration files (`setup-links` now saves through the Tires installed form and covers the open rotation), journey for both cars on a copy of production. Rendered with made-up readings at 390 and 1100 px, light and dark. Committed by the owner as `1cc3354`; deployed 2026-12-24 (backup `garage-pre-deploy-2026-12-24T043046Z`), live screens read-only without errors. Not checked on a real iPhone.

## Tire check in rows, notes on the wheel screen (2026-12-24)

Owner: "there is more we can do to improve this", then "just 3 then deploy commit" (3 = Note and Photos on the wheel screen).

- `src/ui/tire-rows.tsx` (new) holds the rows the tire check and the wheel screen share: `TreadRow` (boxes labeled Inner, Center, Outer), `PressureRow`, `Verdict`, `MarkRest`, `useTreadVideo`.
- The tire check (`tire-inspection.tsx`) uses those rows instead of its own large fields: about 970 px instead of 1,180 at 390 px wide. Each surface keeps its own result; Mark the rest Acceptable sets only the visible unset ones, so a DIY check leaves the inner sidewall not inspected.
- The wheel screen (`wheel-corner.tsx`) ends with Note and Photos like every other step. Chips pick the part (Tire, Brake pads, …) and follow the open row. The Note field inside a row stays, except while the lower field shows the same note.
- Not built, offered: missing tools in Plan.
- Checks: tsc clean, eslint 0 errors, 190 fast tests, copy scan 0, all 21 integration files (the old "Cold (psi)" label updated in two of them and in `garage.spec.ts`, which was not run), journey for both cars on a copy of production. Rendered at 320, 390 and 1100 to 1432 px. Deployed 2026-12-24 (backup `garage-pre-deploy-2026-12-24T034818Z`); eight live screens read-only without errors.

## Spacing, second pass (2026-12-23)

- Owner, from a desktop screenshot of a job step: "look for more spacing inconsistencies … at the bottom of a job the notes pill and the photo pill look strange". Checked at 1432 px dark and 390 px.
- **Note and Photos** are two equal halves across the step. "N tools and parts" and "Signs of trouble" are full-width rows. Text under a line starts at the line's title.
- **One column:** every page and step is 760 px wide on a wide screen (Home was 640, Inventory and History 1136, tire and wheel screens 850), centered beside the side menu with its bar, bottom button and messages (`columnSx` in `garage.tsx`, `--garage-rail`).
- **One rhythm:** content starts at the same height on the pages with a back button, section headings sit 24 px under the card above and 8 px over their own, with or without a button (`SectionHead`), and the first heading is 20 px under the tabs or chips. Parts and Tools use the same 48 px pictures and text edge.
- A photo or video no longer touches the header on a wide screen (it still runs edge to edge on a phone). The Library's filters wrap instead of being cut off.
- **Inside a step** (owner: "we really need CONSISTENT SPACING"): 16 px between every section, measured on 12 steps; the sections carry no margins of their own. The wheel, tire and hood screens use the same 16 between sections and 8 under a heading. "N tools and parts" is a card like the ones under it.
- **Specs are one table** (`SpecReadings`), name on the left and value on the right, replacing the tiles and loose lines in steps, the quick card, its step sheet and Prepare (owner: "i really hate the way these SPECIFICATIONS are displayed"). Reference amounts stay quiet, their note under the name.
- **One car drawing** per car, from above (`src/content/car-top.ts`, `car-top.tsx`): sedan for the Camry, SUV with roof rails for the CR-V. The wheel strip, the wheel map, the old position buttons and the PDF share it; each wheel takes its result's color.
- **Titles** fill the first line before wrapping. A step shared by several jobs shows their names on one line; when they do not fit a phone, the first and "+ 2 more", and a tap shows all; a wide screen shows them all.
- **Specific words:** "Confirm all four wheels removed" (was "all four removed"), "0 of 4 wheels off", "Left front tire", and the product card reads "Engine coolant" with "Used" at its circle (was "Engine coolant used for the engine coolant change").
- Left as is: the video's captions over its progress bar (owner: "dont worry about the captions").
- Checks for this and the transitions: type check, lint (0 errors), 190 fast tests, copy scan (0 to check) and guide check. All 21 integration files pass in one run (`run-order` now expects the one-line job names). Deployed with `scripts/journey-check.sh --deploy`, both cars' journeys passing on a copy of production. Not checked on a real iPhone.

## Soft transitions (2026-12-23)

- Owner: "good software has soft transitions where it isnt pertinent to have an instant one". Screens already faded and steps already slid (`src/ui/motion.ts`, `src/app/print.css`); this covers what still snapped. Typing, ticks and readings still answer at once.
- **Within a screen** (`withTransition(…, 'swap')`): tabs, filters, "N more", wheel to wheel, Quick and Advanced, light and dark, and a row that is removed or comes back with Undo crossfade in 180 ms. The header and the bottom bar hold still, and a second tap lands while it fades.
- **Screens:** Prepare to the first step, Review and back, the steps list, Finish and the editors now fade or slide like the rest. The page no longer jumps to its top before it fades (`navigate(…, {top:true})`).
- **Sheets and dialogs** keep their content while they close (`Held`); they used to empty on the way out. The message at the bottom fades out instead of vanishing.
- A closing sheet or dialog takes no taps (`inert` in `Held`). The first deploy was stopped by the journey check, which pressed "Mark … complete" again on a review that was fading out; a double tap there could have pressed Skip job.
- **Note and Photos** unfold (`Reveal`, `usePhotoPanel`), and the photo panel comes into view after it opens. Dots and arrows slide to the next photo. A picture that had to load fades in; one already on the phone shows at once (`installImageFade`). Loaded content fades in over its outline (`useArrival`).
- Browsers without view transitions change at once, as before. Reduced motion keeps the fades and drops the movement.
- **One pump:** Inventory > Tools listed the owner's transfer pump twice, because the Camry transaxle and CR-V differential guides named the same tool differently. Both now say "Fluid pump with hose"; the old name reads as the new one in saved products, photos and visits (`renamedTools`). The differential step still says to keep a clean pump only for DPSF-II.
- Checks: with the spacing pass below.

## Spacing, a photo gallery, and the video opens its line (2026-12-23)

- **Spacing** (owner: the Note and Photos pills, the job header, under the video, "fix the other weird spacing"). Every page and every step of a CR-V and a Camry visit was photographed before and after at 390 px. The header is taller, the Video/Photos switch no longer touches the progress line, blocks in a step are 12 px apart, several jobs' names no longer touch the video or the title, Note and Photos are one shared pair (`NotePhotos`), the "… used" card has the stock under the name and a centered tick, Normal and Signs of trouble have room, the photo count sits on the camera icon, spec tiles are no longer pill-shaped, the visit and Prepare pages have even section gaps, and "Mark … complete" and the choices under it fit in the review dialog.
- A product name that ends in a number ("Honda Heavy Duty Brake Fluid DOT 3") was shown as a reading of "3"; it now shows as text (`specReading`).
- The owner says the renders in `docs/ui-mockups/` are old: the running app is the reference for looks.
- **History > Photos** (owner: "a gallery intelligently mapped to the service history"): each visit with photos, newest first, and in it the photos under the job they were taken in, in step order, with the step and wheel. A finding is marked from the visit's final result. A dashboard photo joins the visit of its day, or stands on its own day. The visit's name opens the visit; a photo opens large, with next and previous. The history search reads photos too. `src/domain/photo-gallery.ts`, `src/ui/visit-gallery.tsx`, `GET /api/vehicle/<car>/gallery`. Tire photos and Wheel parts stay.
- **Video:** the sound bars move while the video plays and rest when it is paused. The line the video reaches opens by itself and closes when the video moves on; a line the owner opened stays open, and one closed by hand stays closed until the video reaches another.
- **Prepare** opens again from a visit's first step (the left button). The visit stays started; Prepare's back arrow and "Resume visit" return to the step.
- Checks: type check, lint (0 errors), 190 fast tests (`tests/photo-gallery.test.ts` is new), copy scan, the guide check, and all 21 integration files (`media` failed once because its new gallery test sent an image as a receipt; the test was fixed and that file rerun). The gallery in the browser at 390 light and 360 dark. The changed step screens again at 390 light, five Camry steps at 360 dark. The journey passed for both cars; deployed, backup `garage-pre-deploy-2026-12-23T070432Z.tar.gz`; production checked read-only (Home and History > Photos for both cars, Plan, the Camry visit's Prepare, Tools, Library; the CR-V's photos in dark).
- Not seen: the "Under the hood" and whole-wheel screens with their new top gap (neither visit had them), and a real iPhone. At 360 px "Acceptable" fits its button with about 3 px on each side.

## Drawn icons for tools, and in the visit lists (2026-12-23)

- Owner, after three before-and-after pictures: "1 and 2. i wanted the colors". The colored lines in a guide step stay: the owner wants them.
- **Tools:** `src/ui/tool-icons.tsx` draws all 54 tool names the guides use, in the job icons' style. A tool shows the owner's photo, else its product's photo, else its drawing (Prepare, Inventory > Tools, a step's tools, the tool sheet). A tool the owner adds gets its family's drawing by name, else a wrench. `tests/tool-names.test.ts` fails when a named tool has no drawing.
- **Job icons** now lead the rows of Visit steps, Review and Log work too, beside the tick. This replaces "Review: no pictures" of 2026-12-22, which was about the photos.
- Parts and fluids without a photo still show the plain box.
- Checks: with the section above; released together.

## Drawn icons for jobs (2026-12-22)

- Owner: "what do you think of all the pictures next to the jobs … maybe we could make SVGs for them instead?", then yes to a side-by-side sample. `src/ui/job-icons.tsx` draws every job either car offers on one 48-unit grid: one line weight, one accent, fluids in their own color (pink Toyota coolant, blue Honda), light and dark. Several checks together and the owner's own work get a clipboard.
- They lead the rows on Home, Plan, History, visits and the Library. Real photos stay in guide steps, on the wheel screen's parts, and for tools and products. `JobThumb` takes a `task` (icon) or a `part` (photo).
- `src/content/job-thumbs.json` and `build-job-thumbs.mjs` became `part-thumbs.json` and `build-part-thumbs.mjs` (12 wheel parts and the two car photos).
- Plan's odometer card keeps its padding when the CR-V's line wraps at 360 px.
- `tests/job-names.test.ts` also fails when a job the owner can pick has no icon.
- Checks: type check, lint (0 errors), 185 fast tests, all 21 integration files, copy scan, the journey for both cars on a copy of production, and read-only checks of production (Home for both cars, Plan, History, a visit, Library; Home and Plan in dark). Dev at 360 px without sideways overflow. Not checked on a real iPhone. Backup `garage-pre-deploy-2026-12-22T222519Z.tar.gz`.
- The 72 old job pictures in `local-guided/jobs/` were removed after the deploy.

## One name per job, and one tap for the rest in Review (2026-12-22)

- Owner: "yes for the first two" of the choices left from the critiques.
- **Names:** `src/domain/job-names.ts` holds the one name of every job, as short as the guides already had it: "Oil change", "Tire rotation", and "… check" for work that only looks or measures. The catalog takes its titles from it, so Home, Plan, Library, Prepare, the guides, Review, History, the PDF and the CSV agree. Screens name the jobs of saved visits by id, so old records read the same; their stored titles are unchanged. The owner's own work and unmapped imported lines keep their wording. History's past-tense lines ("Tires rotated") and the PDF's part names went. The Camry's two coolant loops are "Engine coolant change" and "Inverter coolant change", together "Coolant change".
- **Review:** "Keep the rest due" beside "19 to review" settles every job without an outcome that isn't finished: Incomplete when some of it is recorded, else Deferred. Finished jobs still wait for their review. "Undo" takes its place. Measurements stay (`keepRestDue`, `undoRestDue` in `src/domain/job-decisions.ts`).
- Checks: types and lint clean, 184 fast tests (`tests/job-names.test.ts` is new), copy scan, all 21 integration files; the screens at 390 px light, the button and its Undo on a 19-job dev visit, and a PDF. The browser specs (`tests/*.spec.ts`) were updated for the new names; of those only the journey was run. Journey passed for both cars; deployed, backup `garage-pre-deploy-2026-12-22T213010Z.tar.gz`; production checked read-only (Home for both cars, Plan, History, a visit).

## Two critiques, and the fixes (2026-12-22)

- Owner: "spawn an agent or two to challenge you", then "fix all of that". One agent critiqued 27 screenshots cold, one compared the app with new examples (notes in the scratchpad only). Claims were checked before acting: the "missing" part photos in Prepare were a screenshot artifact (they load on scroll).
- **Home and Plan show the same work.** Home counted 22 due Camry jobs while Plan ticked 6 and never listed the rest. `src/ui/quick-jobs.ts` now feeds both: due jobs first, the Camry's transaxle fluid change as a job, and a last row "Other checks" for whatever is due and in no job (unticked, opens to its list). Home names the jobs under their pictures, then "Also …, 17 other checks". Plan's button counts the ticked rows ("Prepare 6 jobs and 17 checks"). `tests/quick-jobs.test.ts` fails if a due task is in no row.
- **Prepare:** missing tools and low parts lead the page with the shopping-list button; every other heading counts what has been got out ("0 of 3"). "ESI6 ESI6 brake fluid" reads "ESI6 brake fluid".
- **Wheel screen:** each part row has a picture (`src/content/part-thumbs.json`); where the part is moved into the opened row. The ball joint has no photo that shows it, so it gets a plain tile, and the Camry's ball joint job picture (an axle) is gone.
- **Step photos:** frame at most 4:3 tall, no blurred bands; taller photos show whole inside it. Every slide in a gallery still has the same height.
- **Review:** no pictures; a tick circle, the outcome and "19 to review". **Visit page:** deferred work is under "Still due", not "Checked". The belt photo's caption says which belt is damaged.
- Not done, for the owner to choose: the next screen's name on the step button. (Plain checklist rows instead of the tints: no, the owner wants the colors, 2026-12-23.) The other two were built, see above.
- Checks: types and lint clean, 180 fast tests, copy scan, `integrate-guided --check`; 21 integration files (`photo-capture` failed once beside the other lane, waiting for a button, and passed 4 of 4 alone); captures at 390 px light and dark and 360 px light without sideways overflow. Not checked on a real iPhone. Journey passed for both cars; deployed, backup `garage-pre-deploy-2026-12-22T210330Z.tar.gz`; production checked read-only (health, Home for both cars, Plan, a part picture).

## Appearance: pictures, cards and small moments (2026-12-22)

- Owner: "do 5" (loading, ticking off, empty screens, finishing), then study similar apps and Apple's guidelines and "use the examples to improve the app". Three studies (Apple's design guidance, car and maintenance apps, step-by-step apps) agreed on grouped white cards, one picture slot per row, a car photo on Home and no black photo bars.
- Shared pieces: `src/ui/group.tsx` (`Group`, `SectionHead`, `JobThumb`, `cardSx`, `rowLine`), `tick.tsx` (one animated tick circle), `loading.tsx` (page-shaped loading). `Sheet` and MUI dialogs set `--group-bg`, so rows inside them stay flat.
- Job pictures (replaced by drawn icons later that day, see above; the script is now `build-part-thumbs.mjs`): recipe `src/content/job-thumbs.json`, car photos `src/content/car-photos.json` (source and credit). `node scripts/build-job-thumbs.mjs` writes 240 px squares to the gitignored `public/guide/local-guided/jobs/` and the cars to `cars/`; rerun it after changing either file, then restart `app`. No picture for Camry floor, chassis and additive: those show an icon.
- The car photos are Wikimedia Commons (CC BY-SA 4.0), not the owner's cars: a US 2021 CR-V EX and an Asia-Pacific facelift Camry Hybrid LE. To swap one, replace `cars/source-<car>.jpg` and its crop.
- Home: car photo, "Also due" and "Coming up" as picture rows, Log work beside Done instead of floating. Plan, Prepare, Inventory, Library, History, Review, Settings and visits use the cards. The add button in Inventory and History is the + in the bar. Review rows show the outcome only once it is chosen. (Their pictures were removed the same day.) Finishing a visit draws one tick over "Visit saved" (not on reopening).
- Guide photos narrower than the frame sat on their own blurred copy (replaced the same day, see above). The closing Minder note folds what is left behind "Still to do: B, 2, 3, 7".
- Deployed 2026-12-22 through the journey check, backup garage-pre-deploy-2026-12-22T202301Z.tar.gz; live health 200.
- Brand logos stay beside the item name (owner, 2026-12-20), although all three studies put them on the second line.
- A Minder service has its code as the Home heading, with its jobs under it, like the mileage services. "Coming up" shows each job once; the sheet lists the rest.
- Checks: tsc, eslint (0 errors), 175 fast tests, copy-scan 0 to check, all 21 integration files (photo-capture timed out once with two lanes running, then passed 4 of 4 alone), 390 px light and dark, three screens at 360 px, and the journey check (2 passed) before each deploy. Also looked at 1200 px on the live app: the Prepare bar sits about 30 px left of the list there (left as is). Not checked: a real iPhone.

## Layout polish (2026-12-22)

- Owner: "go through the general layouts and fix little things like centering, wrapping". Photographed 28 screens at 390 px in light, 16 of them in dark, some at 360 and 1200 px, and fixed what was off.
- Shared: cameras, chevrons, "Due" and counts end on one right edge; Plan and the task sheet use the same `Segmented` as Inventory and Settings; `text-wrap: pretty` / `balance` in `print.css` stops lone last words; section headings, tool and part names share one size and weight; double dividers removed.
- Plan: "Jobs" heading beside Select none; Advanced counts the ticked jobs, matching the Prepare button. Inventory: Import order sits on the first heading's line, so the title is no longer cut. Item sheet: Remove and Edit are equal buttons. Visit bar: with no car state to show, the count sits under the title. Step: "Skip" beside the job it skips; the disabled Back is readable. Library: search placeholder, "Add to visit", source names instead of source IDs.
- Minder status on the closing step uses the code still left (as the title does), so an item another visit finished is not listed, and long lists stop at three names and a count.
- Deployed 2026-12-22 through the journey check (2 passed), backup garage-pre-deploy-2026-12-22T161732Z.tar.gz; garage.home.arpa health 200.
- Checks: tsc, eslint (0 errors), 175 fast tests, copy-scan 0 to check, and the integration tests rockauto, stock, step-clip, prepare-ui, run-order, check-in-sheet, log-work, finish-cancel, service-correction, review, photo-capture, wheel-session, history-refresh, setup-links, product-ids. `stock` had been failing since b766c84 (its selector picked Home's new camera input); the selector now targets the sheet.

## Prepare (2026-12-18)

- Prepare lists parts and fluids once, with shortages first, stock photos and quantities, a tool ownership column and expandable service details. Opening a row shows the assigned products and saved selection. Imported categories remain distinct from confirmed fitment. A link or note is optional in Settings and omitted from the inventory shortcut.
- Checked the phone layout in light and dark Chromium using disposable service records and the private UI. Tested stocked, missing and depleted parts, saving without a note, and shopping list behavior. No changes to owner records.

## Inventory, check-in and filter checks (2026-12-18)

- Camry Stock for includes brake fluid and both transaxle plug gaskets. Verified both menus in mobile Chromium on the private site. Linked brake service options to T-BRAKE-LEVEL-SPEC-1 and tested vehicle-specific matching of shared stock.
- Inventory editor Back returns to the selected tab and car filter. Verified editing stock and adding tools in mobile Chromium on the private site read-only, plus unsaved changes in a disposable test.
- Both cars now shares fluid quantities across vehicle views and service deductions. Verified the brake fluid selector on the private site read-only and exercised both service saves against one disposable stock item.

- Inventory has car and fleet filters, photo rows, liquid balances and an item sheet. Tools are separate and also visible in Garage equipment. Patterns reviewed include [Sortly](https://help.sortly.com/sortly-product-overview), [Shopify inventory](https://help.shopify.com/en/manual/inventory-and-locations/adjusting-inventory/viewing-inventory) and [Apple sheets](https://developer.apple.com/design/human-interface-guidelines/sheets).
- Job selections record the product and actual use. A finished service and its stock delta commit together. Corrections reconcile against the prior snapshot. A vendor category alone does not verify fitment. Soft history removal preserves physical usage.
- Engine and cabin air checks recur every 3,000 miles from itemized checks or replacements. Removed wash reminders. Dashboard recognition loads local OCR assets on capture, keeps the reading editable and falls back to entry.
- Checked 390 px Chromium in light and dark modes, the private inventory read-only, dashboard recognition on two existing photos, disposable service saves, corrections, PDF regeneration, stock assignments, import and schedule boundaries. Physical iPhone capture and gestures remain untested.

## Garage refresh loop (2026-12-15)

- Reproduced repeated reloads on the private URL. The Next.js development server reported `HMR hash mismatch` before the dashboard could render. Restarted only the Garage app container with the current Compose files.
- Verified the rendered dashboard in 390 px Chromium with read-only requests. It loaded with one document request, zero hot-reload commands and zero page or HTTP errors during the 10-second observation. HTTPS readiness returned 200 using the current Homebase root certificate. The browser check bypassed local certificate verification because this host's default trust store rejected the chain.

## Owner feedback pass (2026-12-12)

- **Three read-only reviews** (step wording, step screens, the journey around the steps): condensed in `docs/reviews/2026-12-12-three-reviews.md`. Nothing in them is decided yet; the owner picks.
- **Plan:** Select all / Select none beside the plan title and on each area heading (`src/ui/journey.tsx`). Rendered check: 20 → none 0 → Underbody 8 → all 20.
- **Owner schedule** (`src/content/care-policy.json` serviceRoutine, `ownerRoutine` in `src/domain/needs.ts`): oil 3,000 mi; cabin filter 10,000; engine filter 15,000 (replaces "every other oil change"); engine coolant, brake fluid and transmission fluid (Camry transaxle, CR-V CVT) 30,000. One row per task: the owner interval joins a row that already needs the work or forecasts it (Minder, Honda time rules, conditions still apply, whichever first; overdue on either side shows overdue). Once a documented replacement anchors it, it replaces the Toyota mileage forecast. Inverter coolant keeps the Toyota schedule. Tests: `tests/needs.test.ts` rewritten owner-schedule tests and three factory tests updated for the owner's earlier due points; 117 fast tests pass.
- **Fuel additive:** the Hawaii / Puerto Rico condition is no longer offered in driving conditions (`src/ui/records.tsx`); the task stays in the catalog for the schedule crosswalk.
- **Tools:** steps list tools and parts as rows under "Tools" / "Parts" (replaces the grey comma line); Prepare's tool rows share the component. Tapping a tool opens a sheet with the owner's own photo (Add, Replace, Remove). One photo per tool name, shared by both cars: migration `008_tool_media.sql`, `toolMedia` schema, `/api/tools/photos` (GET, POST multipart, DELETE `/<id>`), served through `/api/file/<id>/<variant>`; replacing removes the old files. API and rendered checks on :8030 (upload, replace, view, delete; test photo removed).
- **Car state labels:** "Car on ground", "Car raised", "Car lowered" (`phaseNames`; `tests/run-order.integration.ts` updated, not rerun).
- **Undo popup:** dismissable like other phone apps: swipe down or sideways, or ×; dismissing an Undo commits at once (`src/ui/snackbar.tsx`). Rendered check: swipe hides it.
- **Sheet action rows:** every sheet's bottom buttons share the row equally at 48 px with a visible edge (text buttons outlined), so nothing floats inset (`src/ui/sheet.tsx` actionRowSx; applies to Sheet actions and SheetActions).
- **Persona reviews** (tired beginner, impatient skeptic, experienced DIYer) running against the live app and the round-3 mockups.
- **Lifting clips:** every lifting step plays the owner's jack-and-stands video for its car (Camry j8tzZTviVnU, CR-V BsP7V8WLkTA): Camry front (oil, engine coolant, inverter; 62.3 s), Camry all four (transaxle, rotation; 74.7 s), CR-V oil (parking brake and chocks from the oil video, then front jack point and stands), CR-V differential and rotation (all four, 68 s), CR-V CVT (front jack point, four stands, then the access panel). New jobs `camry-rotate`, `crv-rotate`; the Prius-coolant assertion allows the lift. The one raise of a visit plays each piece of footage once (`distinctFootage`). Cues updated in `step-clip-cues.json`. PROCEDURE: the CR-V video jacks the rear at the tow hook; the owner uses the hitch. Neither video lowers the car; the Camry has no lowering clip. Tests: 119 fast pass; `--check` up to date (90 clips); clips served at garage.home.arpa.
- **Visit organizer (built 2026-12-12).** Every selected job's steps in one run (`src/domain/visit-plan.ts`, rules `src/content/visit-rules.ts`, hand-authored). Each job keeps its researched order; a uniform-cost search over (position in each job, car/engine/wheels/under-cover state) interleaves them so shared actions happen once (raise, lower, warm up, cool down, loosen the nuts, refit the wheels, the Camry No. 1/No. 2 under covers). Hard limits: a job's own order; a cold engine where a line opens the cooling system; never running the engine with oil, coolant, inverter coolant, CVT or transaxle fluid drained, or with the wheels off; never lowering with the wheels off. Fill-in jobs (filters, wipers, battery) go while a fluid drains, else near the end; fluid inspections after every fluid job; Finalize and recorded tasks last; underbody inspections while the car is up. Screens are packed by step (2–6 lines), named by action; each screen says which step keys it completes (`finishes`), so results stay per job and the server sees only real keys. Only new visits use it (`work.plan: 1`, set by Plan); drafts saved before keep `liftOnce`. Service sheet: every screen in run order under car-state headings with the job beneath. Examples: CR-V oil + CVT + coolant + brake fluid + rotation + differential = one raise, one lower; the coolant drains cold first and its bleed warms the engine for the oil and CVT drains; the CVT drains while the oil filter is changed; brakes bleed while the rotation has the wheels off; the oil leak check waits for the CVT refill. (Superseded below: Camry oil + engine coolant now raises once.) Not modeled: pruning a fluid-inspection line a job already checked. Interpretation to confirm with the owner: the CR-V CVT fills with the car level on four stands (Honda says lower it). Checks: `tests/visit-plan.test.ts` 9 pass; 128 fast tests pass; 600-visit random sweep, no dead ends, ≤ 11 ms; rendered at 390 px on :8030 with a disposable Camry visit (sheet, raise screen with jack-point clip, drain → air filter; saves wrote only real step keys; visit deleted). Not rerun: `tests/run-order.integration.ts`.
- **Organizer follow-ups (2026-12-12).** A test fails when any rule in `visit-rules.ts` (line match, step key, order pattern, move source) stops matching the research, so a reworded line can't silently lose its rule (checked by breaking one rule). A one- or two-line piece of a step left by interleaving joins the same job's previous screen (whole steps keep their researched screens): CR-V 30k visit 34 → 29 screens. A screen showing part of a step is titled by its first line when that reads as a title, else by the half of the step title it covers ("Refill and check for leaks" → "Check for leaks"). 130 fast tests pass; sweep unchanged (no dead ends, ≤ 15 ms); rendered pass on :8030 with a disposable Camry visit (deleted).
- **Every oil change includes the filter (owner, 2026-12-12).** CR-V needs that were oil-only (Minder A, low oil life, Honda's yearly oil rule, condition branches) now offer the oil and filter change (`offeredTask` in `src/content/catalog.ts`; requirement keys unchanged so deferrals still match; history still counts any oil change). The oil-only job stays in the catalog for old records but is retired from every picker (`pickable`: plan search, Library, plan rows), and the Oil change chip always seeds oil and filter. Checks: new needs test (39 pass), 137 fast tests, tsc clean; the live CR-V yearly oil row now reads "Change oil and filter".
- **Master UI audit and round 4 (owner, 2026-12-14: "is there a better way to do the ui").** Audit: `docs/ux-review/2026-12-14-master-audit.md` (fresh 390 px captures in gitignored `docs/ux-review/shots-r4/`; Home/History/Library view-only on :8030, no writes; the visit flow on an isolated server). Main finding: the Camry 80,000-mile visit is 26 jobs and 40+ screens, 27 of them one part at one wheel; Prepare is ~7,000 px; Prepare still creates the visit; Prepare and the run say "75,000-mile service" for the 80,000 plan. Mockups: three directions (A Walkaround, B Watch-along, C One page), 12 frames, `docs/ui-mockups/round4.mjs` → gitignored `renders-r4/`, notes `docs/ui-mockups/ROUND-4.md`. Nothing decided; owner picks.
- **Round 4 first slice (owner "GO!", 2026-12-14; direction A screens + B step layout + C feed/record).** Visit name uses the highest milestone ("80,000-mile service"). Library hides retired tasks and shows titles only. Safety glasses dropped from every tool list (generator post-process). Washer fluid is always topped up (owner): supply "Washer fluid", fill instructions, no "only if low". One screen per wheel: new visits (`work.plan: 2`) merge each wheel's part checks into one row (`groupWheels` in `journey-steps.ts`, `src/ui/wheel-corner.tsx`: each part has Acceptable/Monitor/Needs service, tap to expand instruction, photo and note; shop-only parts listed). Plan 1 drafts (the owner's two open visits) keep one screen per part, so saved positions stay valid. Camry 24-job visit: 92 → 60 screens. Pads on "Inspect and measure" stay not inspected without shop readings, same as before. The round-4 mockup has DIY pad mm entry; that needs the owner's OK because the server only accepts shop readings. Dark-mode fix: corner strip and choice chips used `theme.palette.mode`, which never reads dark with CSS-variable schemes; they now use `soft()`. Checks: tsc clean; all 17 fast test files pass (visit-plan 17, guided-content 19); copy-scan 0 to check; generator `--check` in sync; rendered on an isolated server at 390 px, light and dark (wheel screen, verdict saves: Monitor → yellow, untapped parts → not inspected, Next → Right front, no page errors, test visit deleted); garage.home.arpa 200. Not run: integration/E2E (Playwright specs may still walk per-part wheel screens). Not done yet: the remaining audit quick fixes; "Mark the rest Acceptable" needs the owner's yes.
- **Deleted the six Dec 6 Camry "Tires and wheels" test visits (owner, 2026-12-14: "delete those").** Each was a finished visit with the tire check skipped and nothing recorded; rows (service_sessions, session_audit, reports, odometer_readings) and their six PDFs are backed up in gitignored `backups/deleted-test-visits-2026-12-14/`, then deleted in one transaction. The Camry keeps its 80,020 mi reading from the Dec 6 oil change.
- **Washer fluid tick saved (owner, 2026-12-14: "just fix the washer fluid").** The hood stop's "Topped up" is stored on the visit: `result.toppedUp: ['washer']` (optional, additive to the result schema the save route already parses) on the check whose step tops up the washer fluid (the brake fluid check). The report lists "Washer fluid topped up" with that check's readings. Checks: tsc clean; eslint clean; all 17 fast test files pass (visit-plan 20: schema keeps the tick, report shows it); rendered on :8030 with a synthetic CR-V visit in the test browser: the tick stays pressed, Next saves `toppedUp:["washer"]` on fluids/brake-fluid-level, no errors.
- **Visit screens show only their own photos; no muted clips (2026-12-14).** Each combined checklist line now carries `refs` (its views' images plus its whole sub-steps' unviewed figures; an absorbed parts step's figures go with the main line) from `integrate-guided.mjs` (additive optional field in `model.ts`). A visit screen built from some lines takes `from` and `refs` from those lines (`visit-plan.ts`), and the gallery looks up galleries and research photos by `guide.from` only (`maintenance-visuals.tsx`): the Camry "Open the inverter reservoir" screen went from 16 photos (jacking and under cover included) to 4 (cap, tank, PR0298, PR0297), and the jack photos stay on "Raise the front" (6). Raise lists are shared per car (`camryRaiseFront`, `camryRaiseAll`, `crvRaiseAll`, `camryLowerFront`): Camry engine coolant, inverter and transaxle raises are lists instead of paragraphs. CR-V brake fluid keeps its single raise and lower lines (its flat steps feed the organizer, which needs one structured line; in a visit the organizer's own raise and lower replace them). Rows split out of one line show no chapter time. Every muted segment is unmuted (Camry coolant cover and fill, inverter cover and drain inset, transaxle fill plug, CR-V differential) and `integrate-step-clips.mjs` now rejects `mute`; all Camry coolant clips measured with sound (mean −17 to −25 dB). Checks: tsc, eslint clean; all fast test files pass; step-clips up to date (146); rendered the inverter cap and raise screens at 390 px. Process note: a scripted edit of the generator matched a same-key entry in the photo map and removed a section; restored from the session backup and confirmed by diff that only the intended edits remain.
- **Owner feedback round, rotation and lower screens (2026-12-14).** Player: tapping the video while the controls show hides them; captions are always the browser's own track (`step-clip.tsx`). Rotation: the first screen is the pattern only (CR-V adds the sidewall arrow check; the tread reading stays later); the lower screen no longer shows the torque sequence or marks wheels torqued (`screenSubSteps` in `journey-steps.ts`); headings "All four wheels off/on/torqued". Organizer screens show only the specs their lines carry (no lug nut torque on the lower screen). A screen with one checklist line shows that line's actions as its rows, or its text, so "Lower the car" isn't repeated under its title (`guided-step.tsx`); every lowering now has an action list (Camry transaxle, coolant, inverter; CR-V brake fluid) in `integrate-guided.mjs`. Step photos: no part-button row under the photo in a step (the dots name the parts), which removes the gap under the lift-point photo. Camry "Torque the wheel nuts" plays the RickMakes 2018 CR-V torque-wrench footage (8:38–9:11, labeled; the Camry video ends on a text card); `OTHER_CAR_LABELS` in `integrate-step-clips.mjs`. Checks: tsc and eslint clean; all fast test files pass (guided-content rotate order updated: absorbed sub-steps go last); step-clips up to date (146); copy-scan 0 to check; rendered Camry rotate pattern, lower and torque screens at 390 px on :8030 with a synthetic visit. Open: generic lowering video; inverter reservoir images; Camry coolant guide; pads/rotors steps; stale "Mark as removed" not reproduced.
- **Camry coolant rebuilt around the videos (owner, 2026-12-14: "yes", "both", Meegs304 "as the main camry coolant video").** Engine and inverter guides follow the videos’ order: caps off cold, raise and lower the No. 1 under cover, drain, cover back and lower, EGR hose off, fill until coolant runs out of the EGR pipe (plug the funnel, hose and spring clamp back on, funnel at least half full), squeeze the radiator hoses, bleed in maintenance mode (accelerator twice in P, N, P with the power on and READY off; Techstream only reads the pump speed), caps on, cold level after the engine cools and again after a drive. Pressure test dropped; retired keys `bleed-start`, `bleed-cycle`, `pressure-test`. Inverter bleed tops up to FULL as soon as the pump starts (all three videos), no timer. EGR hose: both 2021 Camry Hybrid videos (Meegs304 5:36–7:30, OnlySmithStuff 3:34–5:45) show a spring clamp, not Toyota’s quick connector (figures PV0240/PV0241 dropped from the steps; frame titles fixed in `scripts/provided-guide-photos.mjs`). Clips (`local-videos/step-clips/camry-{engine-coolant,inverter}/verified-index.tsv`): Meegs304 first, OnlySmithStuff (`camry-coolant-4`, dZ1eESMPQ5M, 2021 Camry Hybrid) for both drain cocks, the clamp and the inverter drain, the gas Camry next, The Car Care Nut’s Prius only for caps, swirl and recheck. Each clip range carries a label for the gas Camry and the Prius (`RANGE_LABELS`, `labelAt` in `step-clips.ts`); the owner’s car is unlabeled. Owner, 2026-12-14 (“why in the world do you keep cutting stuff out of the clips … other than the sponsor”): each video’s stretch plays whole with its context; the only cut is The Car Care Nut’s sponsor (`[exact]` end at 11:33). Where a video differs from the screen (Meegs “6.9 quarts”, hose sizes, the gas Camry’s bolt count, overfilling the inverter), the screen’s Toyota value stands; the inverter fill line says “Fill to FULL, not over”. Clip limit raised to 6–240 s per step. Owner asked about full videos with chapters instead; kept clips (the Dec 12 full-video player lagged and crashed; “Full video” already opens the source at the same moment). Visit rules: drain titled “Drain the engine coolant”, cold check “Read the cold level”, caps close on the bleed screen. Tests updated: guided-content, visit-plan, step-clips, step-clip.integration (bleed key).
- **Lowering clip (owner feedback #7, 2026-12-14).** Neither jack-point video shows lowering, so the seven lower-car steps without footage play Revive My Ride fLMSeSBiTNg 5:28–5:50 (`generic-lowering`, frame-checked), labeled “Revive My Ride, another car”. The CR-V brake bleed index allows this one other source. Rendered: Camry coolant alone, oil + coolant visit, CR-V rotation lower screens. Tests: step-clips 14/14.
- **Unbroken screen videos (owner, 2026-12-14: "do not cut anything out of the inside of the clip … except for sponsored segments"; a chapter/jump point where it moves on).** `integrate-step-clips.mjs` builds one clip per guided screen; each source plays as one stretch and jumps only past a sponsor (`SPONSORS`) or footage verified for a step not on that screen, where a chapter starts. Chapters now follow the video's order (`part.lead`). `step-clip-cues.json` converted once to `source@seconds` (`clipTime`); `runClips`, `clipChapters` and `photoClipStart` use `clip.steps`/`part.step`. Index fixes: oil drain-plug refit rows → `torque-drain` (both cars); CR-V diff plug frames inside the drain/fill footage dropped. 92 clips (was 163), 188 min. Re-cut runs detached (`setsid nohup`, log `scratchpad/recut-all.log`). Tests: step-clips 15/15 (new: unbroken-stretch rule), visit-plan 21/21; tsc, eslint OK. Integration test updated, not yet run (needs the re-cut).
- **One dipstick reading, owner units on the quick card (2026-12-14).** An oil change visit with the fluid check now reads the dipstick once: the fluid check's dipstick and top-up lines carry `sameAs:'oil-filter:final-level'` (or `oil:`), complete silently on the oil change's final level screen once that step is fully shown, and take its condition (`mirrors` on the screen, applied in `recordStep`), so the fluid check still finishes done. Camry oil + fluids: 9 → 8 screens; CR-V: 10 → 8. The quick card's drain plug torque box takes ft-lbs (stored in N·m, the record unit; reports read "30 ft-lbs (40.7 N·m)"), and a spec given only in liters reads in US quarts first ("Low to full mark 1.6 US qt, 1.5 L"). Camry hood stop rendered (synthetic Camry visit added to GET responses in the test browser only): marks 1 coolant and 3 brake match their rows, Mark the rest Acceptable saves four checks, Next goes to Raise the front; engine coolant subtitle shortened. Quick card rendered: specs, lines, a line opens its video with chapters, no errors. Checks: tsc clean; eslint no errors; all 17 fast test files pass (visit-plan hood test extends to one dipstick screen and the mirrored condition; quick-reference adds the quart and torque display).
- **Under the hood stop (round-4 A2, owner 2026-12-14).** A new visit (`work.plan` 2) puts every hood check on one screen: the fluid levels, the cooling system look, the CR-V battery and drive belt (visit-rules `hood` flag; the Camry battery is in the trunk and keeps its own screens). `afterFluids` now names the fluids it waits for (`['coolant','inverter','brake']`), and the brake bleed jobs declare `changes:['brake']`, so the stop comes after a coolant change or a brake bleed; in an oil change visit the fluids job's own warm-up is skipped and its dipstick reading follows the leak run. The organizer keeps hood checks together (closure prefers the next hood check; hood screens never merge with other screens) and records each line's step (`lineKeys`). Screen (`src/ui/hood-stop.tsx`, names and marks in `src/content/hood-checks.ts`): the bay photo with numbered marks for the visit's checks (`BayPhoto` in photo-view; the open row's part is spotlit, its badge moves off the part), the hot-coolant warning, one row per check with Acceptable/Monitor/Needs service (`Verdict` shared with the wheel screen), the row's name opens the research text, photos and a note, washer fluid after brake fluid as a "Topped up" tick (not recorded), "Mark the rest Acceptable". Unset checks save as not inspected and the job stays open. Checks: tsc clean; eslint no new warnings; visit-plan 19/19 (new test: one hood screen on both cars, line keys, oil dipstick after the leak run, unset stays gray, coolant/brake work first); all 17 fast test files pass; copy-scan 0; rendered on :8030 with a synthetic CR-V visit in the test browser, light and dark (13 screens, saves: coolant/brake/cooling/battery Acceptable, belt Monitor, Next to "Read the label and test", no errors). Not rendered: the Camry stop (covered by the test only).
- **Prepare leads with "Buy first" (round-4 A1, audit items 2 and 9).** Prepare shows the parts and fluids not in stock (non-optional) and the tools the garage doesn't have, with Part numbers, "Have it" and Add missing to shopping list; the shop jobs stay visible; lifting, tools, parts, notes, specs and the task list fold into "Full list" with counts. CR-V oil and rotation visit: 844 px instead of ~2,860; nothing to buy reads "Nothing to buy." Rendered light and dark on :8030 with a synthetic draft in the test browser, no writes, no errors.
- **Plan list easier to read (audit item 7).** One Select all/none at the top; the per-area links and the gray importance chips are gone. When more than eight jobs are in the plan, each area with three or more jobs folds into one row: a checkbox for the whole area (partly checked when some are), the jobs' names on two lines and "4 of 4"; tapping it lists the jobs. Add more uses the same folded areas. Camry 80,000-mile plan (23 jobs): one screen. Rendered light and dark on :8030, view only (other requests aborted), no errors.
- **Video place kept on the phone (owner, 2026-12-14).** `localStorage` `garage:video-places` replaces the in-memory map: saved every 3 s of playback, on pause, when the page is hidden or closed, and when the player closes; dropped when the last clip plays to the end; places older than 30 days dropped, at most 100 kept. A reload opens the screen's video paused at the same moment. The three react-hooks lint errors in `step-clip.tsx` are fixed (chapter list closes on a new line tap by state instead of an effect; `goRef`/`playRef` assigned in an effect). Checks: tsc and eslint clean; fast tests pass; `step-clip.integration.ts` 6/6 with a reload check (disposable database, dropped).
- **Video player like YouTube (owner, 2026-12-14).** The Video/Photos switch no longer unmounts the video: `VideoStage hidden` keeps the player, pauses it while Photos shows and plays on when Video comes back if it was playing. Each screen's place is kept for the page visit (`positions`, keyed by the screen's clip ids): leaving a step and coming back opens the video paused where it was left. A tap on the video shows the controls; they hide 3 s into playback (not while paused, dragging or in the chapter list); playback starts with them hidden. Play/pause is one button in the middle; the bottom-left play button and the Close (X) are gone everywhere (`ClipPlayer` has no `close`). Captions stay at the bottom of the frame at all times; the controls draw over them while they're up (owner: "just leave them as the default captions even if they end up behind the controls"). Checks: tsc clean; eslint shows only the three react-hooks errors that predate this change; all fast test files pass; rendered on :8030 in the test browser on the CR-V drain step of a synthetic visit, light and dark (controls hidden on play, tap shows them, hidden again after 3 s, Photos pauses at 6.2 s and Video plays on from it, step away and back restores 8.1 s paused, no errors). `tests/step-clip.integration.ts` updated (tap for controls, no Close, Photos pauses and Video plays on, step away and back restores the place, source labels with the controls): 6/6 on a disposable database (dropped). Resume follows whether the video is actually playing (`onPlay` sets the intent), found by that test.
- **Video/Photos switch above the media (owner, 2026-12-14: "should be outside the carousel, it covers stuff").** `MediaSwitch` (step-clip.tsx) sits above the video or photos on guided steps and the quick card instead of over the top-left of the picture, and stays visible while the video plays; the selected side uses the primarySoft tint in light and dark. Replaces the round-4 mockup's overlaid `.mswitch`. Checks: tsc clean; eslint no new errors; all fast test files pass; rendered on :8030 in the test browser at 390 px, light and dark, on the Camry drain step of a synthetic visit (switch, photos, video playing, no errors). The quick card uses the same component and was not rendered separately. Same day: the switch fills the width, two equal halves (owner: "so it doesnt look weirdly offset"). Home Done timeline: the dot is green when every job of the visit was done and amber (theme warning) when it was finished with jobs deferred or skipped (owner, 2026-12-14). Rendered light and dark on :8030 (home read-only; the Dec 6 skipped tire visits show amber), no errors; fast tests pass.
- **Tread depth video (2026-12-14).** Owner asked for a generic video on measuring tread. Driver’s Therapy (Xlg_tTqFVEA) vetted by transcript and contact sheets, downloaded to gitignored `local-videos/tread-depth-gauge.webm`, segment list in `local-videos/step-clips/tires-tread/verified-index.tsv`. `integrate-step-clips.mjs` gains generic jobs (`GENERIC`, task `all:tires`, no guided task) and fixes the auto-caption numbers (132nd → 1/32, 632 → 6/32). The clip (`all-tires-tread`, 1:01) opens from the Tread row on the wheel screen and a Watch button by Tread depth on the tire screen, in a "Measure tread depth" sheet (`useTreadVideo`); the control hides if the video won't play. Checks: tsc clean; eslint clean on changed files; step-clips tests 14/14 (generic clip test added); `--check` in sync; rendered on :8030 in the test browser (dark wheel screen and light tire screen at 390 px, synthetic visits): the sheet opens, plays from 0:00 with captions, no errors. Follow-up the same day: one Close (the sheet's; `VideoStage inSheet` drops the player's), the sheet fits the video (`Sheet fit`), the same Watch button on both screens, a poster frame clear of the play button (`GENERIC` poster at 1:21), and wheel screens' Next no longer repeats the position ("Right front wheel"). Rendered again in the test browser on both screens, no errors. The three react-hooks lint errors in `step-clip.tsx` predate this change.
- **Wheel screen (round-4 A3, 2026-12-14).** In a visit with a guided rotation, each wheel's tire check joins that wheel's screen (`groupWheels` attaches the tire at the same position; Next reads "Right front wheel"). The screen keeps the car outline with the wheels where they are (owner: never LF/RF/LR/RR tabs). Rows: Tread (inner, center, outer boxes in /32 in), Cold pressure (target from the placard, an "After adjusting" box when it differs), Tire (expand for the check, wear examples, note), then the wheel parts with their pad readings. "Mark the rest Acceptable" sets only unanswered rows to Acceptable; readings are never filled. The server no longer rejects an inspected inner sidewall for DIY work. The job row is hidden on wheel screens; pad fields read Inner pad and Outer pad. Checks: tsc clean; eslint no errors (4 old unused-variable warnings); copy-scan 0 to check; all 17 fast test files pass (visit-plan covers the tire on rotation and grounded visits); wheel-session.integration 2/2 on a disposable database (dropped); rendered on :8030 light and dark at 390 px with a synthetic Camry visit (readings, Monitor on a hose, Mark the rest Acceptable, Next to the right front, no errors); garage.home.arpa 200.
- **Audit quick fixes (2026-12-14 master audit items 3, 5, 8).** A visit that is only being prepared reads Planned (car menu state; its home card says "Planned … ago" and its button is Prepare) until Start; `carState(needs,drafts,started)`. Inspection screens pin the answer (Acceptable, Monitor, Needs service, Not applicable) over Next in the bottom bar instead of 900 to 1,250 px down the page (`actionBar(camera,above)`; `Segmented fit` sizes segments to their words). Retired jobs (fuel additive, chassis fastener torque) are dropped from the needs data the app shows (`useNeeds` select), so they no longer appear in Coming up or the plan. Owner (2026-12-14): visits stay separate screens for now; C2/C3 not built. Left as is: "Set in-service date" shows only when the date is missing; the seven Dec 6 "Tires and wheels" Camry visits look like old test visits (not deleted; owner's call). Checks: tsc clean; eslint no errors on changed files; all 17 fast test files pass (bundle test covers Planned); rendered on :8030 at 390 px with a synthetic Camry inspection visit in the test browser (answer bar at y 707 on all six screens, Monitor saved, no errors) and the home feed read-only.
- **Home feed and finished visit (round 4 frames C1 and C4, owner "do the feed home", 2026-12-14).** Home (`src/ui/dashboard.tsx`) is one feed per car: the bar shows the car's name (tap to switch; the menu shows each car's state), search (opens the guides) and the menu (History, Inventory, Settings). No tab bar on a phone; the desktop rail stays. History and Library are back-button pages. Now: a card with the reading (CR-V Minder code and oil life as a chip), what's due (a milestone leads with its name, "80,000-mile service", with the jobs under it; otherwise the jobs are the heading), up to four pictures (video frames first, `taskThumb` in `maintenance-visuals.tsx`) and Plan; check-in first when the reading is old or missing. A paused job shows its resume card there instead, with Also due under it in full (no longer cut off). Coming up: the next three, "N more" opens the rest, and the wash row. Done: the last four visits on a timeline (date, what was done, mileage, worst finding with its chip), each opening its record; All history goes to History (findings, tire photos, wheel parts, trends). Log work floats at the bottom right. Finished visit (`finished-visit.tsx`): PDF in the bar, Next due for the jobs this visit last did. Not done: C2/C3 (visit as one long page). Checks: tsc clean; eslint clean on the changed files; all 17 fast test files pass; copy-scan clean; rendered on :8030 at 390 px light and dark and at 1440 px, read-only (writes aborted), both cars with their open drafts and with the drafts hidden in the test browser; car menu, All history, search, Back, a finished visit with Next due and the PDF link; no console errors; garage.home.arpa 200. Not run: Playwright E2E specs (they may tap the old tab bar).
- **CR-V drain step follows the video (owner, 2026-12-14).** The video cracks the bolt loose before the pan goes under it, then pulls it by hand, then takes off the filler cap once the oil runs. Lines (`crvDrainLines` in `integrate-guided.mjs`): Loosen the drain bolt ("Use a six-point socket. Leave the bolt threaded in until the pan is under it."), Set the drain pan, remove the bolt, Take off the filler cap, let it drain (named for the wait the organizer fills). Camry unchanged. Cues renamed in `step-clip-cues.json` (same seconds). Chapters 0:00 / 0:13 / 0:37. Checks: generator `--check` in sync; step-clips `--check` up to date; all fast tests pass (visit-plan 18 after naming the wait line).
- **Quick card (round 4 frame B4, owner "go", 2026-12-14).** A job with a guide set to "Without the guide" now shows a quick card (`src/ui/quick-card.tsx`) in place of the "Steps and specs" fold and the manual link: the job's numbers as tiles three across (`SpecReading compact`; any text-only spec such as "Oil: SAE 0W-20" as a quiet line under them), then one line per guide screen with a tick box (saved on this device; ticking records nothing) and a video or photo icon. Tapping a line opens a sheet with that screen's video (Video / Photos switch), warning and its lines with chapter times, which play from their chapter as on the guided step. Work completed, details, notes and photos stay as before; recording stays the owner's tap. Draft visits use the current guide wording; finished ones their saved steps (`quickSteps`). Left out of the mockup: the "Quick card, no walkthrough" subtitle and the "Tap a line for its video and photos" hint (the icons and chevrons show it). Noticed, not changed: on the CR-V drain screen the chapter for "Remove the bolt and let it drain" is at 0:00 because the video loosens the bolt before setting the pan (hand-authored cue in `step-clip-cues.json`; the guided step shows the same order). Checks: tsc clean; all 17 fast test files pass (guided-content 21 with a quick card test); copy-scan clean on the new file; rendered on :8030 at 390 px light and dark with the CR-V's open visit swapped for a synthetic oil change + cabin filter without the guide inside the test browser (nothing saved): tiles 8.9 ft-lbs / 30 ft-lbs / 3.7 US qt, two lines ticked and kept after a reload, the Drain the oil sheet played from the tapped line with it lit, no console errors; garage.home.arpa 200.
- **Watch-along step layout (owner, 2026-12-14: "now do the watch-along step layout"; round 4 frames B1 to B3).** A guided step leads with its video (`VideoStage` in `step-clip.tsx`: first frame, Play video, the player in place, 16:9) and a Video / Photos switch over it (photos keep the carousel; the switch hides while the video plays). The job row (name, x of y, Skip; just "Skip" when one job is on the screen) moved under the media for guided steps. Checklist (`StepChecklist`): each line shows its chapter time; a tap plays from that chapter and opens the line, a tap on the line playing folds it; the playing line is lit (soft green, bold, sound-wave icon) and opens by itself; in Photos mode a tap opens the line and shows its photo as before. Specs sit on their line: `scripts/integrate-guided.mjs` puts each sub-step's spec on the last line built from it (`line.specs`, model field added), the line shows "30 ft-lbs" over "40 N·m, new washer"; specs no line can show (text like "at least 5 minutes", reference amounts) stay as readings under the title. Tools, parts and Normal/Signs of trouble are chips that open sheets (tool photos kept). Fixes found on the way: a chapter starting exactly at a clip boundary opened the clip before it (float sum; tolerance added in `clipAt` and `go`); a setState-in-render warning from the player's open state. Not built: the B4 quick card. Checks: tsc clean; all 17 fast test files pass (guided-content 20 with a new spec-placement test); generator `--check` in sync; copy-scan 0 to check; `tests/step-clip.integration.ts` 6/6 on a disposable database (updated to Play video, Photos switch, line taps, app-drawn captions; removed two checks that were already stale: the 1:11 length and a research note no screen shows); rendered on :8030 at 390 px light and dark with the Camry's open visit swapped for a synthetic oil change inside the test browser (1 save intercepted, nothing written): drain screen, line tap played at 0:34 with the line lit, Photos switch, fit-filter screen with 13 ft-lbs and 30 ft-lbs on their lines, tools sheet; no console errors; garage.home.arpa 200.
- **No shop-only parts, pad readings, wheels-off stops, steady carousel (owner, 2026-12-14: "no shop only restriction. remove that"; "make sure the heights for all images/things in carousel are the same height").** Every wheel-part surface is the owner's to check: the `shop` surfaces and their server rejections are gone, the instructions no longer say "a shop checks…", and the wheel screen sets a part's condition on all its surfaces (before, rotor, caliper, hose, CV, damper, spring, link, ball joint and steering could never reach Acceptable from a DIY check). The owner enters pad inner/outer lining (mm) on the wheel screen for the measuring brake job; readings are accepted from any visit, only the step's own measurements; the factory-parts box and the pad limit show once a reading is in. With a rotation in the visit the tire check, the wheel parts and the rigid brake lines happen while the wheels are off (`wheelsOffChecks` in `visit-rules.ts`), one tire screen and one wheel screen per corner before the wheels go back on; without a rotation they stay on the ground. CR-V visual + measured brake checks share one row per part. Carousel (`StepViews`): the photo area takes the tallest slide's height and each slide's caption/marks/legend share one grid cell sized to the longest, so swiping never moves the screen below. Checks: tsc clean; all 17 fast test files pass (visit-plan 18 with a new wheels-off/readings test); `tests/wheel-area.integration.ts` 3/3 on a disposable database (also fixed three stale message regexes); copy-scan 0 to check; rendered on :8030 with the Camry's open visit swapped for a synthetic one inside the test browser only (2 saves intercepted, nothing written): Left front wheel stop after Remove wheels, pads 7/7.5 mm → Acceptable, inner CV boot Monitor, unset parts not inspected, carousel height 344.5 px on all three slides, no page errors; garage.home.arpa 200. Not run: Playwright specs, other integration tests.
- **Grey step text (owner, 2026-12-14: "the lighter grey text still reads like AI").** Numbered list items had a short label with a grey line that repeated it ("Lower slowly" / "Lower until all four tires are on the ground.") or a fragment ("Then lay the wheel flat."). Rewrote `stepChecklists` in `scripts/integrate-guided.mjs` (oil, rotation, Camry engine and inverter coolant, TPMS) so each item is one plain instruction, and the grey line, when there is one, adds where, how or what to check. Item counts and order kept (screen plans pick items by index). Other jobs: dropped maker asides ("Toyota calls it…", "Toyota fits these…"), "Don’t mix the two up", the 12 N·m box-mount aside, "Make sure", "Take your time" and similar; "Park level, car cold" is now "Let the engine cool" (visit rule regex and two test patterns updated). Owner liked the numbered lists. Checks: generator in sync, tsc clean, copy-scan 0 to check, all 17 fast test files pass.
- **Tapping a line while the video plays (owner, 2026-12-14: "dont stop the video, take it to that point").** The video stays open and jumps to that line's chapter (`jump` prop on `ClipPlayer`; `StepViews` and `ClipFrame` pass the tap instead of closing or remounting the player). With the video closed, a tap still shows the line's photo. Rendered on the isolated server: playing at 0:04, tapping "Remove the plug and let it drain" went to 0:34 and "Take off the filler cap" to 0:11, still playing, no page errors. Also dropped the repeated "Note the new positions." sentence under that rotation line.
- **Video chapters (owner, 2026-12-14: "outline? for clips? chapters?").** A screen's video has one chapter per checklist line (`clipChapters` in `src/content/step-clips.ts`: the line's `line:<label>` cue, else the start of its own sub-step's clip; first chapter at 0; breaks under 2 s merge). The bar shows a gap at each break; the chapter name on the video (with ›) opens a list with times; a tap plays from there. No snapping. Checks: tsc clean, step-clips tests 13 pass (new chapter test over every screen with clips), rendered at 390 px on an isolated server (port 3062, fresh DB; both cars had open visits on :8030, left alone): Camry drain screen shows "Set the drain pan ›", list 0:00 / 0:08 / 0:32, tapping the third chapter plays from 0:33, no page errors.
- **App text rewrite (owner, 2026-12-14).** Owner: the text "reads so ai … not clear and enterprise and human friendly"; approved a plain voice (short complete sentences, everyday words, "should" for results), asked that "match it to the diagram" be replaced by looking at the images, and that researched AI tells be avoided (Wikipedia Signs of AI writing, CMU/PNAS: nominalizations, -ing tails). Rules in `.claude/skills/garage-copy/SKILL.md` (Voice; What makes text read as AI); `scripts/copy-scan.mjs` flags more patterns. Rewritten: every guided step in `scripts/integrate-guided.mjs` with part locations confirmed from photos, manual figures and video frames (unconfirmed sides left out), `guide-comparisons.json` notes, visit-rules titles; `src/content` field guide and catalog text; about 190 strings in src/ui, src/domain, src/server (errors, buttons, setup labels, wheel-area text; "No record" lines and the "History needed" chip removed). Line items numbered as plain sentences (`step-aids.tsx`); a line never repeats its own title under it (generator). Checks: generator in sync, tsc clean, all 17 fast test files pass, copy scan 0 to check; 390 px walk of a 4-job Camry visit (oil, rotation, transaxle, coolant: 40 screens, one clip per screen with sound, none carried into the next screen or repeated, no page errors). Not rendered: CR-V guided screens (an open CR-V visit was left alone), Review screen. Integration and Playwright specs not run.
- **Clip encode runs detached (2026-12-14).** `~/.local/state/garage-encode/run.sh` (setsid/nohup, survives the Claude session): two parallel `--cut` runs (Camry, CR-V), then one full `--cut` (rewrites step-clips.json and caption files) and `--sources`. Progress and result: `~/.local/state/garage-encode/status` (ends with DONE), logs `camry.log`, `crv.log`, `final.log`. If it stopped early, rerun the script; finished clips are kept. After DONE: fast tests, Camry oil render, CR-V crash check, live check. Finished 2026-12-14 02:12 UTC: 145 WebM clips, 145 WebP posters, 145 caption files (cues above the controls), 27 source videos linked, no errors; step-clips tests pass; live https://garage.home.arpa serves the WebM (206 range) and posters (200). Camry render and CR-V crash check still to run after the copy rewrite.
- **Copy tooling and pass (owner, 2026-12-14).** Owner asked for something to stop over-explaining and AI writing patterns. Added project skill `.claude/skills/garage-copy/SKILL.md` (style guide + owner corrections, before/after table), `scripts/copy-scan.mjs` (flags candidate strings in guided-research.json, `src/ui`, `src/content`; judge each in context) and the `humanizer` skill (blader, MIT). First pass, owner-approved: removed "Park on level ground/level surface" from the coolant and oil level checks, CR-V coolant drain-and-fill and the wheel-area prep, and "Wear safety glasses" from the CR-V battery step; dropped "Toyota says"/"Honda specifies" attributions (the raise steps repeated the N/brake instruction); "as above" in the CVT fallback now states the warm-up; colon sentence in coolant trouble; skip-job sheet rewritten as consequence copy; the locked date helper no longer says "Fixed because"; deleted unused `src/ui/clear-session.tsx` ("Discard draft"). Checks: guided-research regenerated, scan 0 to check (15 weak, judged fine), tsc clean, all fast tests pass (two regexes updated to the new raise wording). Not re-rendered: the edits shorten existing strings in unchanged slots.
- **Step video: one Watch per screen, clips with context (owner, 2026-12-14).** Replaces the 2026-12-12 jump-point player, which lagged, mixed other screens' footage and crashed (four agent reports in `docs/reviews/2026-12-14-clip-player/`: bugs, research, architecture; the UI/UX review is in `docs/ux-review/`). Owner: "i liked the individual clips, but the clips were cut poorly which lost a lot of context"; "one watch button total"; keep the full video link. Generator (`scripts/integrate-step-clips.mjs`): each verified segment widens to the start of the utterance 2-8 s before it and the speaker's next pause 2-6 s after (`widen`); parts of one video under 6 s apart play as one stretch, a longer (deliberate) gap keeps 1.5 s; clips render as VP9/Opus WebM (owner: "webms for speed and efficiency"; iPhones need iOS 17.4) with a WebP poster; captions sit above the control bar. JSON adds `ranges`, `poster` and each segment's `at`; authored cues stay in verified seconds and are mapped in `step-clips.ts`. Screens: `runClips` gives each screen the clips of its own lines' sub-steps, each clip on one screen of the visit (the screen with most of its lines), so the oil filter screen no longer plays the dipstick footage and a second raise doesn't repeat the jack video; built screens record each line's job (`lineTasks` in `visit-plan.ts`). Player (`src/ui/step-clip.tsx`): one `<video>` created on Watch, the screen's clips back to back on one bar, the part's name on the video, "Full video" opens the source at the same moment and "Back to step" returns; no skip buttons, marks, snapping or auto-jumps; the lead photo plays from the start. Crash fix: run screens are keyed by their part (`session.tsx`, `guided-step.tsx`), so a player never survives into the next built screen. Checks so far: tsc and eslint clean; step-clips (12) and visit-plan (15) tests pass, including a new placement test over five real visits; rendered at 390 px on :8030 with a disposable Camry oil visit (0 videos before Watch, 1 after, clips with sound, Full video 0:44 → source 2:23 and back; deleted).
- **Camry rotation clips (2026-12-12).** A second search found XV70 footage the first pass missed (`docs/video-research/camry.md` §6): Keep Right At The Fork (2023 Camry, no narration) for loosening on the ground, wheel removal and the "76 ft lbs on the ground" card; Wiseman Automotive (2020 Camry Hybrid) for holding the tire, starting the bottom nut and the star pattern. Lifting keeps the jack video. Checks: step-clips --sources (145 clips, 27 sources); 138 fast tests pass; tsc clean; rendered at 390 px on an isolated server (Camry rotate visit: loosen 196 s, remove 258 s, mount 312 s, torque 317 s, all with sound; deleted); new sources served at https://garage.home.arpa (206).
- **UI/UX review (2026-12-12, in progress).** A dedicated review agent is walking every screen on both cars and writing `docs/ux-review/2026-12-12-ux-review.md` (ranked redesign plan with screenshots); report only, no code edits.
- **Older review items (2026-12-12).** Camry brake fluid: every line is now a direct action instead of narration ("He removes…"); the "Confirm the Camry Hybrid brake-control procedure" stop is gone, and the steps carry the video's specifics: note the starting level, below MIN is fine while nobody presses the pedal or opens the door, fill to MAX, open the bleeder 2–3 turns, a stuck bleeder gets a hammer tap, small bubbles are normal, a few drops before closing, pump the pedal, return to the starting level, not MAX. No wheel order or bleeder torque is shown (none in the research). Line names changed in `step-clip-cues.json` and `camry-brake-fluid-clips.tsv` to match. Camry oil refill: one amount ("Refill: 4.8 US qt (4.5 L)") and "Oil: SAE 0W-16"; the without-filter amount and the API/ILSAC build-date line are gone from the screens (the build-date detail stays in the shopping specs). A timer on a built screen sits inside the line it waits in (`guide.timer.from`; the dipstick wait opens with "Read the dipstick"). "Review and finish" in the steps sheet is outlined until the last screen. Checks: 136 fast tests pass; tsc clean; integrate-guided --check; rendered at 390 px on :8030 (Camry oil + brake fluid visit: brake screens, refill, dipstick line with timer, steps sheet; deleted). Organizer screens now list only their own lines' tools and parts: each generated checklist line carries its kit (`line.tools`/`line.parts`, computed in `buildScreens`); `visit-plan.ts` takes the union of the lines on the screen, and a line without one brings its step's. The dipstick screen lists the funnel only, the filter screen lists the under-cover tools only when the cover refit lands there. Checks: new visit-plan test (14 pass), 136 fast tests, 600-visit sweep (no dead ends, ≤ 20 ms), rendered dipstick screen on :8030 (disposable visit deleted).
- **Camry clip guides, second batch (2026-12-12).** From the Camry agent's report (`docs/video-research/camry.md`): engine air filter (Karrs Kars 2018 Camry Hybrid, plus The Car Care Nut's look-inside-the-box segment), cabin air filter (TRQ), 12 V battery (Gearmo Auto 2020 Camry Hybrid, trunk right side). The Camry 12 V battery replacement is now guided, three screens: disconnect (cover, vent tube, negative first with a rag on it, positive), swap (hold-down bolt, size checked on the car since the videos show 12 and 14 mm; battery; hold-down), reconnect (positive, negative last, vent tube, cover; radio and power windows may need resetting). `integrate-step-clips.mjs` probes the 720p mp4 when a source has no webm. Checks: 136 fast tests pass; tsc clean; 141 clips over 25 sources; rendered at 390 px on :8030 with a disposable Camry visit (battery + both filters, 8 screens; deleted).
- **Car wash suggestion (owner, 2026-12-12).** Garage home shows "Wash the car" (with "Last washed N days ago" once one is recorded) when 14 days have passed or none is recorded; "Washed" records today with Undo. Stored as `vehicle.washedOn` (JSON, no migration), set only by `PUT /api/vehicle/<car>/wash` (`recordWash`; future dates refused); the profile save keeps it. Not maintenance: it never enters the plan or history (`src/domain/wash.ts`). Checks: tests/wash.test.ts (2) and all fast tests pass; tsc clean; rendered at 390 px on :8030 (row, Undo snackbar, saved date, row hidden; date reset afterwards).
- **Found videos and new clip guides (2026-12-12).** Owner authorized finding and vetting videos for jobs without footage; agents' findings are in `docs/video-research/crv.md` and `camry.md` (chosen, rejected, clip maps, number checks, differences). Clips now play the full source video with jump points (nothing muted). New jump-point indexes: CR-V spark plugs (jsRebuilds), engine and cabin air filters (Enthusiasts Garage; AV1 source re-encoded to VP9), wheel off/on and torque for rotation (RickMakes), 12 V battery (The Battery Shop); Camry spark plugs and hybrid battery intake filter (The Car Care Nut). The CR-V 12 V battery is now a guided job (four screens: disconnect negative first, swap with the heat shield, hold-down on, reconnect negative last; 10 mm from the video, no other numbers; its photos moved onto the new steps). Clip-only screens show the video frame at the step's first jump point instead of a black box. One-job visits no longer repeat the job name on the job line; long job names no longer squeeze the Skip button ("Hybrid filter cleaning"). Checks: 134 fast tests pass; tsc clean; step-clips --check up to date (120 clips, 22 sources); rendered at 390 px on :8030 (Camry plugs + hybrid filter, disposable visit deleted) and on a disposable server (CR-V battery): clips start at their jump point with sound; https://garage.home.arpa 200 and the new sources served.
- **Organizer review fixes and owner notes (2026-12-12, second pass).** Owner decisions: no engine warm-up before an oil change (both oil guides lose the warm-up screen line; the oil drains cold), and the "4.0 L overhaul" / "5.7 qt dry capacity" lines are gone from the refill steps. Camry oil + engine coolant (or inverter coolant) now raises once: the oil drains while the coolant drains, the oil under cover goes back before lowering, both refill on the ground, and the coolant bleed's run is the oil leak run (drain plug and filter checked from the ground); visit-conditional rules `JobRule.with` in `visit-rules.ts`. CR-V CVT: Honda's auxiliary-pump procedure is split into lines: refit panel, lower, drive with Auto Idle Stop (a `drives` line: after every other job's parked work, the brake check, wheel torque and AWD check), raise level again, recheck the level, seal, refit, lower, check for leaks; so a visit with the CVT raises twice by Honda's procedure. A CVT job warms up on the ground before the raise. Differential drains/refills like the other fluids (the engine never runs with it empty). CR-V radiator drain is two lines (open, then close after the wait). Camry TPWS initialize needs the fluids in. A shared raise keeps another job's support conditions (differential: support level, AWD warning off; transaxle: all four corners). Raise and lower are screens of their own (owner note); torquing the wheel nuts is its own screen. Screens built from parts of steps show only their lines' photos, jack tools and the jack-stand warning only on raise/lower screens, a step's warning and cues only where the step finishes, and are named for their main action (Drain the CVT, Fill the differential, Refill the oil). Filter screens name the filter (Remove the engine air filter, Open the cabin filter cover). Header: the car-state bar follows the visit's actual raises (no jumping back on a second raise); a cover screen no longer reads "Car on ground". Shared screens show their jobs ("Oil change + Coolant change"); Skip names the job ("Skip oil change", sheet "Skip coolant change?"). Owner notes also done: one-tap Previous step in the action bar; the Next label stays on one line (smaller text for long names); Finish with jobs left opens a sheet listing them ("will be saved as deferred and stay due"); on touch screens the step photo drops its arrows and zoom button (swipe, tap to zoom, dots below); the full-screen photo closes with a swipe down and changes with a swipe sideways. Checks: 133 fast tests pass (visit-plan 13); tsc clean; eslint clean on changed files (two existing `_old` warnings); 600-visit sweep no dead ends, ≤ 28 ms, every two-raise visit includes the CVT; step-clips --check up to date; rendered at 390 px (touch) on :8030 with disposable Camry oil + coolant visits (raise, drain, built screens, skip sheet, finish sheet; deleted); https://garage.home.arpa 200. Not rerun: run-order.integration, rotation.spec, step-clip.integration.
- **Owner notes, rest (2026-12-12).** Videos: "Watch step" plays the full source video with jump points to the step's verified parts (see the note at the top of docs/STEP-VIDEO-PLAN.md): 2 s lead-in, plays through gaps under 30 s, skip buttons for every part, the part's name on the video, the whole video on the bar with the step's parts bright. Nothing is muted (owner: "dont mute"; CLAUDE.md updated). CR-V radiator drain: the find-the-drain part now starts at "let's go underneath the car" (176.9 s) and the drain is one continuous run in the same video (217.6–298.1 s) instead of cutting between two videos; photo jump points moved to match. "Find / Locate / Identify" lines open by default so where to look is visible. Plan rows and need rows carry a "Safety" tag on safety jobs (brakes, tires, steering, lights, wipers, fuel, exhaust, floor mat); other jobs stay untagged (a tag on every row said nothing). Video research agents for jobs without footage write to docs/video-research/camry.md and crv.md. Checks: 133 + 1 fast tests pass (step-clips 11); step-clips --check up to date; tsc clean; rendered at 390 px on :8030 (full-video playback and Next part on the Camry raise, Find line open, plan tags); source captions served at https://garage.home.arpa (200).
- **Next.** Clip guides from the researched videos (spark plugs, air filters, cabin filters, 12 V battery, Camry hybrid intake filter); car-wash suggestion.
- **Screen titles name the part (owner, 2026-12-12).** In a mixed visit a title must say which part ("Check the oil level", not "Check the level"). Generator labels (`scripts/integrate-guided.mjs`, regenerated): rotation "Check the tires and pattern", "Mount the wheels in new positions", "Lower and torque the wheel nuts"; oil "Change the oil filter and refit the plug/bolt", "Refill and check for oil leaks", "Close up and check the oil level"; CR-V "Refresh the brake reservoir", "Check the brake fluid and pedal", "Fill and bleed the coolant", "Check for coolant leaks and the cold level", "Raise level and find the differential plugs", "Drain the differential", "Fill the differential", "Raise and find the CVT bolts", "Warm up and drain the CVT", "Fill and set the CVT level", "Remove the old cabin filter", "Fit the new cabin filter" (both cars); Camry "Drain the transaxle", and brake-fluid titles overriding the research labels ("Keep the brake pump from waking", "Refresh the brake reservoir", "Draw brake fluid at each wheel", "Check the brake pedal and reservoir"). Organizer pieces: rule `title` in `visit-rules.ts` for a screen that starts partway through a step ("Find the CVT filler cap", "Clean the CVT drain bolt", "Find the transaxle plugs", "Refit the transaxle drain plug", "Fill the transaxle"); split lines "Remove/Refit the CVT access panel", "Check the CVT for leaks", "Close the coolant drain". Tests updated for the new names (`run-order.test.ts`, `rotation.spec.ts`, `step-clip.integration.ts`; the last two not rerun). 130 fast tests pass; step clips up to date; rendered on :8030.
- **Editable service intervals (owner, 2026-12-12).** Settings → Service intervals: oil, cabin filter, engine filter, coolant, brake fluid, transmission fluid in miles, per car. Stored as `vehicle.intervals` (only values that differ from `care-policy.json`; ids `oil`, `cabin-filter`, `engine-filter`, `coolant`, `brake-fluid`, `transmission`); `serviceIntervals()` in `src/domain/needs.ts` feeds the owner routine. No migration (vehicle data is JSON). The odometer form keeps the saved intervals. Checks: new needs test (38 pass); rendered at 390 px; saving 5,000 mi moved the Camry oil row to 85,020 mi, then reverted to defaults.
- **Next:** suggest a car wash two weeks after the last one (owner, "eventually"); then the review backlog.

## Slice queue after design round 3 (2026-12-08)

Frames: [ROUND-3.md](ui-mockups/ROUND-3.md) (R3) supersedes [ROUND-2.md](ui-mockups/ROUND-2.md) (R2) wherever both draw a screen. Build each slice to its R3 frame, with two exceptions where the app is already right and the R3 renders are out of date:
- tick boxes are round;
- torque reads "30 ft-lbs (40 N·m)".

Owner override: reference photos share the strip with the owner's photos when they fit the part.

**Done:**
- R2 03/02, lift once per service;
- R2 01, Odometer and Minder sheet;
- R2 10, Log work sheet (R3 15 remainder below);
- quick reference;
- torque in ft-lbs;
- round tick boxes.

**Queue, in order:**
1. **Review (R3 10).** Done.
   - Monitor and Needs service findings first.
   - "Left to do" with Continue, and the line "If you finish now, these will be deferred and stay due."
   - Done collapsed to a count.
   - Formatted odometer with a pencil to edit.
   - Photos, Note, Finish always on.
2. **Finished visit (R3 11, was R2 06).** Done.
   - Counts: Acceptable, Monitor, Not inspected.
   - Findings with photos.
   - Tires and brakes per corner.
   - Done, and Deferred ("Not inspected, still due").
3. **One finding vocabulary (R3 build 1).** Done. Acceptable / Monitor / Needs service / Not inspected on every screen and in the PDF. Results start unset.
4. **Step chrome (R3 05, build 2).** Done.
   - The title opens the service sheet; Cancel; the car-state bar.
   - A two-line Next; camera with a count in the action bar.
   - Skip job.
   - No dot row and no provenance caption.
5. **Service sheet (R3 04).** The service's numbers on top, jobs by car state, Pause and Review and finish at the bottom.
6. **Per-line specs and warnings (R3 build 4).** Through `scripts/integrate-guided.mjs`. Drop "level ground" (R2 tour fix).
7. **Plan and prepare on one screen (R3 03).**
   - Part numbers marked for VIN check.
   - "You have all N".
   - One Start.
8. **Wheel-off corner (R3 08) and finding sheet (R3 09).**
   - Tread finding derived from the 2/32 in limit only.
   - Pad wedge.
   - The previous photo next to today's.
9. **Fluid levels zone (R3 07, was R2 04).**
   - Three crops.
   - Washer fluid: Full / Topped up.
   - Nothing preselected.
10. **Timers that follow you (R2 11).**
11. **Home (R3 01/02, was R2 12).**
    - Dash pill and job tiles; Monitor below the actions.
    - Resume card with the car state and the last photo; no Resume bar.
12. **Log work remainder (R3 15).**
    - Car name in the header.
    - Yesterday and a date chip.
    - Optional odometer with the readings either side of that date.
    - No inspections in the list.
13. **History by part (R3 12) and photo viewer (R3 13, was R2 07).**
    - Band meaning in words.
    - LF/RF/LR/RR switch.
    - Compare with an earlier visit.
14. **Library guide (R3 14, was R2 09).**
    - Numbers first, a photo filmstrip of the steps.
    - Log as done and Start.
    - Remove "Owner check, 5–15 min".
15. **Tablet two-column step (R3 16).** 1024 px and wider.

Owner decisions still open:
- the camera taking Back's place in the action bar;
- Pause inside the service sheet;
- the dark dash pill on light Home.

The six Dec 6 test visits in the Camry history (R2 tour) are left for the owner to decide.

## UI overhaul (started 2026-12-06: Slices 0–5 done, Slice 6 in progress)

- Plan: [UI-OVERHAUL-PLAN.md](UI-OVERHAUL-PLAN.md). Evidence: `reports/Mobile UI layouts for Garage.md` and `reports/Garage UX cognitive load research.md`.
- Mockups: [ui-mockups/README.md](ui-mockups/README.md) (12 phone frames; renders are local only, never committed).
- **Slice 0 baseline (2026-12-06).**
  - Captured with `node scripts/ui-baseline.mjs http://127.0.0.1:3031` against `scripts/dev-isolated.sh baseline 3031` (synthetic setups, one synthetic finished tire inspection, drafts removed after each capture).
  - Output: 20 screenshots at 390 px in gitignored `evidence/ui-baseline/`. They cover 11 primary screens and one step from each of 9 guide families: oil, under-hood check, filter, drivetrain fluid, coolant, inspection, tire inspection, wheel area and rotation. The folder is gitignored because the shots include cached reference photos.
  - Tap-to-paint probe: `src/ui/probe.ts`, dev only, behind `?probe=1`. Over 53 taps of the scripted run on the desktop dev server, the median was 147 ms, p90 393 ms and the maximum 1209 ms (first compiles included). Raw samples are in `evidence/ui-baseline/probe.json`.
  - **Not done:** the owner's five timed tasks (web search vs app, rated 1–7) and phone probe numbers. These need the owner.
- **Slice 1 foundations (2026-12-06).**
  - New modules:
    - `src/ui/theme.ts`: tokens; every control is at least 48 px, and primary (size large) controls 56 px.
    - `src/ui/nav.ts`: `?car=&view=&session=&visit=&job=&sheet=`. The plan seed and tab stamp are kept in `history.state`.
    - `src/ui/sheet.tsx`: Back closes the sheet.
    - `src/ui/snackbar.tsx`: `useUndo().run`, with an 8 s window.
    - `src/ui/task-page.tsx`: `BottomSlot`, `useBottomBar` and `TaskPage`. The slot height is published as `--garage-slot`.
    - `src/ui/wake-lock.ts`: automatic for a draft session and a running StepTimer. The Keep screen awake button is removed.
    - In `common.tsx`: `DelayedSpinner` (600 ms), `Reading`, `ChoiceChips` and `enterKeyHint` on number fields.
    - `tests/helpers.ts`.
  - Wiring:
    - `garage.tsx` now runs on nav, and the History visit is in the URL.
    - Queries retry twice, but not on 4xx.
    - Both cars' overview and needs are prefetched.
    - Viewport export (cover, theme colors).
    - Reduced motion keeps fades and drops movement.
  - Migrated to `Sheet`: Why, check-in, in-service, journey defer and session defer. Their Cancel buttons are gone; the sheet's Close covers them.
  - All `minHeight:40–46` overrides in `src/ui` were raised to 48.
  - **Ran:**
    - `tsc --noEmit` passes.
    - eslint on the changed files: clean, except two pre-existing `set-state-in-effect` errors in `step-aids.tsx`.
    - Unit tests: nav 3/3, step-clips 3/3, needs 37/37, domain 16/16, guided-content 18/18.
    - E2E on the isolated server: `service-plan.spec.ts` 2 passed; `rotation.spec.ts` skipped by its own fresh-database guard.
    - Rendered acceptance at 390 px, light and dark (scratch Playwright script):
      - Back closes the check-in sheet.
      - Close removes the sheet entry.
      - Back returns from History to Garage.
      - Reload on a step reopens the same step.
      - Back from a session leaves it.
      - No page errors.
      - 0 controls under 48 px on Garage, Service, History, Library, Inventory and Settings.
  - **Not run:** controls under 48 px inside guided steps; 320 px; the full E2E suite. `guidance.spec.ts` still asserts the level-floor copy that is due to be removed.
  - Progress shots for the owner are in gitignored `evidence/ui-progress/slice-1/`.
- **Slice 2: shell and navigation (2026-12-07).**
  - Tabs: Garage, History and Library on phones. The Service tab is gone; Plan opens from Garage. The desktop rail lists those three plus Inventory and Settings, and is hidden in focus mode.
  - Chrome: `ChromeHost` and `useChrome` in `task-page.tsx`.
    - **Primary pages:** a 52 px bar with the h1 title, a car menu on History and Library, and ⋮ for Inventory and Settings.
    - **Task pages** (Plan, Prepare, Inventory, Settings, a visit, a service record, Log work, the shop report, the entry form): a 56 px bar with Back, the h1 title and the car. No tabs.
    - **Focus mode** (a working or finished-draft session): no global chrome.
    - The pages' own duplicate titles and back buttons are removed: PageTitle, Prepare's Pause and heading, the visit's History button and date heading, "Back to history", and the Garage h1.
  - Bottom slot: tabs plus a resume strip on History and Library. The Plan and Prepare bars move into the slot (`SlotBar`), so two bars never stack.
  - Theme: the app-bar toggle and the "Use system theme" menu item are replaced by Settings > Appearance (Light, Dark, System), using MUI `useColorScheme` and `garage.theme`.
  - Opening a session from Plan replaces the plan's history entry, so Pause and Back land on Garage.
  - Closed sheets unmount (`keepMounted:false`).
  - The visit's cost line is removed (owner rule). The cost UI in Inventory's Expenses tab is still to go (Slice 9).
  - **Ran:**
    - `tsc` clean; eslint on the changed files clean (pre-existing warnings only).
    - Scratch Playwright acceptance at 390 px (light and dark) and 320 px:
      - Primary pages show the tabs, with 0 controls under 48 px.
      - Plan, Inventory and Settings show no tabs, and Plan has exactly one bottom bar.
      - Back from Plan returns to Garage.
      - The resume strip appears on History.
      - Prepare shows the job-title bar, no tabs and one bar.
      - The focus step has no tabs, no top bar and one h1.
      - Pause leaves the session.
      - No page errors.
    - E2E on the isolated server: `service-plan` 2 passed, `camry-coolant` passed (after the plan-replace fix), `crv-cvt` passed. `rotation` was skipped by its fresh-database guard.
    - Read-only check at garage.home.arpa: three tabs; History, then Back, returns to Garage; no errors.
  - **Failing, and not caused by this slice:** `maintenance-visuals.spec.ts` expects a button named "Images for Fit the new filter" in the guide dialog, but that step now sits inside the collapsed "Refit and close" phase.
  - Progress shots are in gitignored `evidence/ui-progress/slice-2/`.
- **Owner rule applied (2026-12-07): no level-ground or driveway reminders.**
  - Removed from `scripts/integrate-guided.mjs` (regenerated `guided-research.json`: 0 matches), the `catalog.ts` underbody and base prep lines, and Prepare's "Hard, level surface" line.
  - "Level" is kept only in the fluid-level check steps, where it affects the reading.
  - The tests now assert absence (`guided-content`, `needs`, `guidance.spec`, `rotation.spec`).
- **Slice 3: Garage home (2026-12-07).**
  - Domain: `src/domain/bundle.ts` (`bundleFor`, `areaParts`/`areaLine`, `planLabel`, `carState`) and `src/domain/resume.ts` (`resumeSummary`, `ago`), with `tests/bundle.test.ts` (4) and `tests/resume.test.ts` (3).
  - `dashboard.tsx` rebuilt per §4.2:
    - a two-segment car switch with one state word;
    - the reading line, which opens check-in (the CR-V shows the Minder code and oil life, or "Add Minder reading");
    - the bundle by area (Under the hood, Wheels and brakes, Underbody, Cabin, Finish, Shop) under the milestone, the Minder code or "Due now";
    - one primary button (check-in, Plan …, or Resume …), with Log work as a text button;
    - Coming up as a sheet;
    - a resume card (step N of M, last saved, next step, paused time) and "Also due", listing the due work outside the paused job.
  - Removed: Do now, the counters, Recommended checks, the More row, History needed and the quick-job buttons. The jobs became one-job chips in Plan (part of Slice 4, done early so nothing is lost).
  - Session and visit ids that no longer exist drop out of the URL.
  - **Ran:**
    - `tsc` and eslint clean.
    - bundle 4/4, resume 3/3, guided-content 18/18, needs 37/37.
    - Rendered acceptance at 390 px (light and dark) and 320 px, with synthetic data:
      - no reading, a reading, and a CR-V with Minder B12;
      - a paused oil change made through the UI;
      - no counters or "history needed";
      - exactly one primary button in each state;
      - Back closes the Coming up sheet;
      - car state In progress;
      - no page errors.
    - E2E on a fresh isolated database: guidance, service-plan, camry-coolant, crv-cvt, crv-differential, crv-coolant and rotation all ran: 7 passed, 2 skipped by their own guards.
  - **Not run:** the owner's five-second test.
  - Shots are in gitignored `evidence/ui-progress/slice-3/`.
- **Slice 4: Plan, check-in and Prepare (2026-12-07).** Built to match mockup frames 04–06 (owner: "as close to the mockups as you can … in general").
  - Global: Inter (SIL OFL) served locally through `next/font/local` (`src/app/fonts/`), buttons radius 14, ButtonBase inherits the font, sheets radius 28 with a 21 px title, the top bar has no divider, and `soft()` tones in `theme.ts` (primary-soft, warn-soft, field line). Top-bar page actions go through `ChromeActions` (a portal into the task bar).
  - Plan (`journey.tsx`):
    - title "Plan" with a search icon;
    - one-job chips (36 px pills, 48 px targets) in one scrolling line;
    - the bundle title (or the job name) over area-grouped rows: the checkbox toggles, and the text opens the task sheet;
    - labels only for Past due, Shop, Record only and Deferred;
    - "Add more" holds everything else, by area;
    - search filters every row and offers "Add '…' as your own task";
    - the bottom bar reads "Prepare N tasks", or "Resume …" while a draft is open;
    - a check-in row appears only when the reading is missing or stale.
  - Removed from Plan: the stepper, the inline search, Check recommended, Uncheck all, Select both coolant circuits, the draft Alert, the kebab menus and the stacked bar.
  - Task sheet:
    - a status pill and the reasons, without "No record" lines;
    - the last record and the source (name and page);
    - With / Without the guide;
    - How it's done (the full-screen guide), and Defer or Remove deferral.
  - Check-in: the odometer starts empty, with "Last: …" beneath; the 409 correction flow is unchanged.
  - Prepare:
    - title "Prepare"; the back arrow is Change plan (re-seeds the planner); the ⋮ menu has Discard;
    - one "Start oil change" button (`startLabel`), and no Pause;
    - Lifting holds only lifting equipment; gloves and glasses moved to Tools;
    - "Have it" pills, and stock text in warn or secondary color;
    - prep lines under Notes;
    - specs as reading tiles (label, a 32 px value, the rest beneath).
  - `draftTitle` names the chip jobs (Oil change, Tire rotation, Wheel area inspection, CVT fluid change, …) via `jobName`.
  - **Ran:**
    - `tsc` clean. eslint shows only the 3 known errors (step-aids ×2, needs.test prefer-const).
    - Unit tests: bundle, resume, nav, domain and needs, 63/63.
    - Rendered acceptance (`scratchpad/accept/slice4.mjs`) at 390 px light and dark and 320 px, on a fresh database. All passed:
      - the check-in row, with the odometer empty;
      - no removed controls;
      - the bundle title and "Prepare 24 tasks";
      - Back closes the task sheet;
      - Add more, search and add-own;
      - three taps from Garage to Prepare (Plan, Oil change, Prepare);
      - "Start oil change", with no Pause or Change plan;
      - Discard in ⋮;
      - Back re-seeds "Oil change" with 2 tasks;
      - no page errors.
    - Then on the main dev server (:8030, owner: use the main server and DB):
      - three taps plus ⋮ → Discard, light and dark: pass, no draft left;
      - camry-coolant.spec passed;
      - the garage.spec theme step now uses the system scheme (it passes);
      - guidance, service-plan, rotation and the three CR-V specs were skipped by their fresh-database guards;
      - garage.spec's other three tests fail on the main DB's existing data (CR-V draft, readings), not on Slice 4;
      - maintenance-visuals still fails on the pre-existing collapsed "Refit and close" phase.
    - Live read-only check at garage.home.arpa: the Plan title, chips, task sheet and Inter all served, with 0 page errors.
  - **Not run:** axe (owner: not needed).
  - Shots are in gitignored `evidence/ui-progress/slice-4/`.
- **Slice 5: guided step focus mode (2026-12-07).** Built to match mockup frames 07–09.
  - **Top bar:** Close, the job title, "N of M" and a 4 px progress bar. The list icon opens `StepSheet`: phases, done marks, free jumps, *Tools and specs* and Review.
  - **Body order:** image first (`StepViews variant="step"`, full bleed, `min(45svh, 420px)`, the camera on the image), title 26/750, `Caution` line, `SpecReadings`, checklist, timer, tools line, Normal / Signs of trouble, measurements, then the note and photo row with *Defer task*.
  - **Bottom bar:** icon Back plus "Next: [step]", which becomes "Review" on the last step.
  - **Other behaviour:** save status shows only on problems. Wake lock is session-wide. `RecordedTask` has the same bars.
  - **Removed:** the Steps/Review/Pause row, the Panel and Tools accordion, and the "Do" stepper.
  - **Ran:**
    - acceptance at 390 light/dark and 320: oil drain step with photo, title, three checklist lines and reading above the fold; close/reopen lands on the same step;
    - camry-coolant and maintenance-visuals specs pass (`maintenance-visuals` fixed by expanding "Refit and close");
    - garage.spec :96, :144 and :211 pass; the guide specs skip on the non-fresh DB;
    - observation, record-only and reference-photo steps checked on the owner's draft with writes blocked;
    - tsc clean; eslint only the known `step-aids.tsx` ×2 and two `_old` warnings.
  - **Left for later slices:**
    - observation conditions as chips (Slice 6);
    - Review page, including its cost field and "Include costs" (no-cost rule, Slice 7);
    - the Watch-step clip UI;
    - the record-only task body still has the old accordion and form layout (`RecordedTask`, polish in Slice 7 with Review);
    - "Park level with the car…" and the other level-ground lines are still in content (editorial strip pending);
    - one coolant-hose comparison photo has website arrows and a zoom icon baked in.
- **Slice 5 side work: part spotlight and the owner's Camry photos (2026-12-07).**
  - **Spotlight (owner: the ring covered the part; then "trace the actual part, and add a little padding").** `Frame` in `src/ui/photo-view.tsx` dims the photo through an SVG mask. The mask hole is the part's traced outline from hand-authored `src/content/mark-outlines.json`, keyed `<view>#<mark>`, padded about 18 px (owner: "needs more padding") with round joins and a soft edge. An untraced mark falls back to a circle. On step images the other marks are plain dots without numbers, and the camera button takes the lower corner away from the lit part.
  - **Outlines:** 88 in total. Three agents traced 74 on gridded renders and checked them by overlay. The 14 on the owner's photos were traced by hand. The owner flagged three CR-V lift-point outlines (front center bracket, side stand point, stand saddle), which were re-traced. A test checks that every outline names an existing mark and contains it (or lies within 0.03 of it). The CR-V differential fill-plug mark moved to the plug, at (0.475, 0.45).
  - **Owner photos:** 8 iPhone Live Photos in gitignored `Photos-1-001.zip`, PV1301–PV1308, in `ownPhotos` in `scripts/provided-guide-photos.mjs`. They are the radiator cap (88 kPa), the inverter reservoir cap (108 kPa), the washer cap, the oil filler cap, the dipstick, the airbox, the brake reservoir, and the whole bay (view `camry-own-bay`, same 7 marks as `camry-bay`).
    - `import-provided-guide-photos.mjs` now decodes HEIC: ffmpeg stitches the tile grid and applies irot. Every still was rotated 180°. Run it with `GARAGE_FFMPEG=~/.local/share/homebase-garage-tools/ffmpeg/ffmpeg`.
    - Owner rule: add, don't replace, and the owner's photos come first. `ownFirst` in `integrate-guided.mjs` inserts each owner photo just ahead of the older image of the same part, across 22 Camry steps.
  - **Ran:**
    - all fast tests (99 pass) and tsc;
    - outline overlays for all 88;
    - at 390 px light and dark: the owner's 75k draft viewed with all API writes blocked (revision 1, cursor 0 unchanged) on the airbox, brake, dipstick and washer steps, plus the bay overview;
    - live read-only check that garage.home.arpa serves the new images.
- Combined guide screens (2026-12-07), first job: Camry oil change.
  - **Why:** the owner found 16 screens far too many and preferred the earlier 6-screen layout. Research in [reports/Guided step granularity for Garage.md](../reports/Guided%20step%20granularity%20for%20Garage.md) sets the rule: one screen per place and sub-goal, 2–4 tick lines, at most about 3 actions per line, and omission-prone actions (washer, torque, caps, covers, tools out, level) kept as lines. Its table proposes 244 → 103 screens across 32 jobs.
  - **Built:**
    - Screen plans in `scripts/integrate-guided.mjs` (`screenPlans`, `buildScreens`). Each line takes a whole researched sub-step or some of its checklist items, which become the expandable detail.
    - A screen keeps one sub-step key and lists the rest in `guide.from`. Its photos, specs, stops, timer and kit come from its lines. Absorbed parts steps add only specs and photos.
    - The build fails if any sub-step, or any of its photos, lands on no screen.
    - Camry oil: 16 → 6 screens (raise the front; open the service cover; drain; change the filter and refit the plug, as in the videos; refill and leak check; close up and check the level). `oil-parts` is absorbed into refill.
    - Schema: `stepGuide.from`, and `items` and `views` on checklist lines.
    - UI: opening a line, or ticking one (which moves to the next unticked line), brings that line's photo forward. Source galleries and reference choices are looked up for every `from` key. Ticks for combined screens use their own storage key.
    - A draft created before the change keeps its own snapshot: `currentStepGuide` skips the live guide when the draft still has the absorbed steps as separate steps.
  - **Ran:**
    - fast tests 99/99 (oil-order, clip, spec and key tests updated to resolve sub-steps through `guide.from`);
    - tsc clean; lint only shows the 2 known `step-aids` errors;
    - 390 px light and dark screenshots of all 6 screens (`evidence/ui-progress/screens/`), taken by swapping the new oil task into the owner's draft in the browser only, with every write blocked. The owner's draft is unchanged (revision 21, cursor 20, 5 + 16 steps).
  - **Warnings (owner: "the hot oil warning is really long"):**
    - A combined screen leads with its most serious warning: `plan.warn`, else the main sub-step's, else the first line's. Each other warning sits on its line, inside the expanded line (`checklist[].stop`). A line option `{stop:'key'}` pins a split sub-step's warning to the line where the hazard happens (the Camry drain-plug threading warning sits on "Refit the drain plug", not the drain screen).
    - `Caution` moved to `step-aids.tsx`.
    - The four lift stops lost "if the ground slopes or is soft" (owner rule: no common-sense reminders). The Camry front one also lost the gear clause, which the "shift to N" line covers.
    - Owner: "say the specific part, not it". Research: [reports/Concise warnings for Garage.md](../reports/Concise%20warnings%20for%20Garage.md). All 118 `stop` strings were rewritten or cut per its appendix: 76 rewritten, 34 cut, job-level strings kept only for whole-job hazards (hot coolant cap, battery spark, Camry hybrid power during spark plugs). The 19 moves were applied: jack-point exclusions into the lift instructions, DOT 5 into the brake-fluid instruction, symptoms into `trouble`, and so on. No new numbers.
    - The generator now rejects a warning that says "it" or "its", uses "stop" instead of a safe action, has a sentence over 20 words, or runs past 26 words.
    - Ran: generator; fast tests 99/99; tsc clean; 390 px light and dark screenshots of the 6 oil screens, plus the filter screen with the drain-plug line open (writes blocked; the owner's draft is still revision 21, cursor 20).
    - Open from the report: what "Oil life above 15%" means on the CR-V reset.
    - Owner asked about "Never add DOT 5": the CR-V brake-fluid check keeps the cap closed, so the sentence was cut (the spec already says Honda DOT 3).
  - **CR-V coolant (owner 2026-12-07: "i dont want professional guides … the coolant for the crv is diy"):** the radiator drain-and-fill from the owner's videos (`coolant-drain-fill`) is now the only CR-V coolant job, titled "Replace engine coolant", and clears Minder 5 (`integrate-schedule.mjs` maps H-ENGINE-COOLANT to it). The professional complete replacement (`crv:engine-coolant`, block drain) is gone from the guides and the CR-V catalog. Prep notes that some old coolant stays in the block. Old `engine-coolant` CR-V records still count toward the coolant routine. Ran: both generators, fast tests 99/99, tsc, lint on changed files (2 earlier findings in `tests/needs.test.ts`), needs API (one coolant item), CR-V Library render read-only. The owner's CR-V draft (revision 10) and Camry draft (revision 21) are unchanged.
  - **Not run:** `tests/planning.integration.ts` (updated for `guide.from`).
  - **Next:**
    - the owner walks the 6 screens;
    - then convert the other jobs from the report's tables (rotation needs `saveRotationStep` and `RotationStep` to run per `from` key; the Camry coolant bleed screens stay separate because each has a timer);
    - owner decision: add a lowering line before the CR-V differential's AWD check.
- CR-V oil screens and offline saves (2026-12-07).
  - **CR-V oil:** oil-and-filter 16 → 6 screens and oil only 13 → 5, using the Camry grouping from the step-count research report. The oil-only job refits the bolt on the drain screen. Each timer and each raise or lower sits on its own screen. A warning pinned to a line (`{stop:'key'}`) now stays on that line instead of leading the screen.
  - **Warnings:** the owner asked to drop obvious reasons ("warm oil runs out…"); 13 reason sentences were cut. "Hot coolant can spray out under pressure" was restored on all four coolant cap warnings (owner: "a genuine DANGER").
  - **Offline saves:** `useDraft` retries an offline save every 5 s and when the page becomes visible or the browser goes online. The "Offline. Saved on this device" line and "Retry save" button are hidden; finishing offline shows "Can’t finish offline. Your work is saved on this device." Owner: "maybe the app could just handle that for me".
  - **Ran:** generator; fast tests 99/99 (CR-V key, spec, parts and order tests updated for `guide.from`); tsc; lint on changed files; CR-V oil 390 px light and dark screenshots (`evidence/ui-progress/screens/crv-oil-*`) by swapping the new task into the owner's CR-V draft in the browser only; an offline check on the Camry draft with saves blocked (retries every ~5.3 s, no visible banner). Owner drafts unchanged (Camry revision 21, CR-V revision 10).
  - **Owner request, pending clips:** ticking a line brings the next line's photo forward on combined screens. When step clips are wired into the UI (not built yet; 82 clips cut), they must follow the same behavior.
  - **Next:** rotation, then fluid changes, then short jobs.
- Rotation screens (2026-12-07): both cars 12 → 6 per the step-count research report: plan the moves; loosen the nuts and raise; remove the wheels; mount in the new positions; lower and torque; set pressures and initialize TPWS / calibrate TPMS.
  - `saveRotationScreen` applies `saveRotationStep` for each `guide.from` key in order, so lowering then torquing still grounds the car and torques every wheel, and the pressure screen records TPMS. Drafts with the old 12 steps keep their snapshot and old step ids, which `RotationStep` still handles.
  - The plan screen shows the CR-V arrow choice and one map: the route, with this session's before readings at each corner.
  - The raise screen opens on the loosen-nuts manual figure (loosening comes first); the jack line leads with the supplied photo.
  - Ran: generator; fast tests 100/100 (new `tests/rotation-screens.test.ts` walks all six CR-V screens to a complete rotation record); tsc; lint on changed files; 390 px light and dark screenshots of both cars (`evidence/ui-progress/screens/{camry,crv}-rotate-*`), made by adding the rotation to the owner's drafts in the browser only with every write blocked. Drafts unchanged (Camry revision 21, CR-V revision 10).
  - Not run: `tests/rotation.spec.ts` E2E and `tests/wheel-session.integration.ts` (a new rotation draft would need a vehicle without the owner's open draft).
- Fluid-change screens (2026-12-07), per the step-count research report: CR-V coolant 7 → 3, differential 11 → 4, CVT 14 → 4; Camry transaxle 11 → 3, inverter coolant 11 → 4, engine coolant 14 → 6 (the two bleed screens stay separate, one timer each). Parts steps are absorbed into the fill screens.
  - Job-wide warnings now lead the screens where they apply (`job:true` in a screen plan): the hot-cap warning on the CR-V coolant drain and leak-check screens and on the Camry engine coolant drain and level screens. Fixed the missing periods in the four "Hot coolant can spray out" warnings.
  - The CR-V "Open the cold expansion tank" step no longer lists a funnel (its research tool note is for topping up).
  - A figure shown twice on one screen with different parts lit (the Toyota fill-points figure: drain cock, then cap) gets a unique slide key; line views keep their mark (`id#mark`), so the right copy comes forward. This fixed a React duplicate-key error.
  - Open owner decision, unchanged: a lowering line before the CR-V differential's AWD check (no current sub-step lowers the car).
  - Ran: generator; fast tests 100/100; tsc; lint on changed files; 390 px light and dark screenshots of all six jobs (`evidence/ui-progress/screens/{crv,camry}-<job>-*`) and a console check of every converted job (oil, rotation, fluid changes): no errors other than the blocked writes. All with the jobs added to the owner's drafts in the browser only and every write blocked; drafts unchanged (Camry revision 21, CR-V revision 10).
- Fluid checks and short jobs (2026-12-07): every guided job now uses combined screens.
  - Fluid checks: Camry 8 → 4, CR-V 7 → 4. Each recorded reading keeps its own screen; the CR-V oil top-up keeps one for its recheck timer.
  - Short jobs per the report: air filters 5 → 2 (the inspect-only Camry check 5 → 3), cabin filters 7 → 3, hybrid intake 6 → 3, spark plugs 8/7 → 3, 12 V battery 4/3 → 2, wipers 4/3 → 2, reminder resets 2/3 → 1.
  - Lights and the floor mat stay at two screens each: both of their steps are recorded observations (`observationStep`: any normal or trouble text), and two observations never share a screen.
  - Leads: job-wide warnings lead where live (Camry plugs power-off on all three screens, battery spark on the test screens); the trunk high-voltage warning leads the Camry battery inspection; the intake's high-voltage warning leads the hybrid filter screen.
  - A screen plan line may now be a bare sub-step key (the whole sub-step under its own label).
  - Ran: generator; fast tests 100/100 (key, order, spec and observation tests now resolve sub-steps through `guide.from`); tsc; console check of all 17 fluid-check and short jobs, with no errors other than the blocked writes; screenshots of both fluid checks, the CR-V Minder reset and the Camry battery. All with the jobs added to the owner's drafts in the browser only and every write blocked; drafts unchanged (Camry revision 21, CR-V revision 10).
  - Not run: E2E specs and integration tests (they need new drafts on vehicles that already hold the owner's).
  - Next: Slice 6 (inspection entry). Open owner decisions: the CR-V differential lowering line; what "Oil life above 15%" means on the CR-V reset.
- Owner follow-up (2026-12-07): "be smart about ordering raising and lowering" across a multi-job service. Never put a lower then a raise back to back (for example the oil change's lowering followed by the rotation's raise). Group the jobs that need the car up, raise once at the strictest lift (front or all four) and lower once at the end. `physicalOrder` in `src/domain/preparation.ts` already groups jobs by state; the shared raise and lower steps still need merging across jobs.
- **Slice 6: inspection entry (§4.6, mockup frame 10), in progress. HANDOFF CHECKPOINT 2026-12-07 (Claude → Codex).**
  - **Done (uncommitted, not yet rendered):**
    - `src/ui/tire-inspection.tsx` rewritten as one stacked corner screen:
      - Phones show the `CornerStrip` (in `wheel-map.tsx`); desktop (md+) keeps the sticky `WheelMap`. The exported `cornerState()` gives each corner OK / Watch / Repair / Partial / Not inspected. For DIY work the inner sidewall doesn't count toward Partial.
      - Corner name as the h1, with a camera button.
      - Tread depth: three `ReadingField`s with "Last N" from the past-result lookup.
      - Pressure: Cold and After adjusting, with "Last N" under Cold. The label row shows "Target N", or "Add placard pressure" (opens `PlacardSheet`, which replaced the dialog).
      - Condition: one `Segmented` row per surface (No damage / Watch / Serious). Unselected stays `unseen`. The inner sidewall row is hidden for DIY.
      - The "How to check" `LinkRow` opens a `Sheet` with the gauge and pressure method, the reference photos, and wear examples beside the tire's earlier photo.
      - Note and Photos chips, plus Save finding.
      - A serious result shows one `Caution` line.
      - Removed: the tabs, intro sentence, "N of 4 recorded", captions, select grid, red Alert, tool-readiness line and the history accordion.
      - `work.tirePhase` is no longer written. The schema field stays optional for old drafts, and session still clears it.
    - `src/ui/wheel-area.tsx`, same pattern:
      - corner strip or map (worst result colored, else "n of m");
      - part h1, location, then reference images and instruction;
      - `Segmented` OK / Watch / Serious per surface, with shop-only surfaces hidden on grounded checks (they stay `unseen`);
      - shop measurements and OE-fit checkbox kept;
      - "When to stop" collapsible;
      - Note and Photos chips;
      - removed: the h1 "Inspect wheel area", the `groundedPrep` text, the select fields and the Alert.
    - `src/ui/session.tsx`:
      - The workspaces no longer get `phase`, `setPhase`, `save`, `isLast`, `nextAtSameCorner` or `last`.
      - The shared `SlotBar` (Back + "Next: …" / "Review") now shows for tire and wheel-area steps too (`(!spatial||viewOnly)`).
      - `advance()` is unchanged, so save semantics are identical.
    - **Ran:** `tsc --noEmit` clean. eslint on the three files: 0 errors (two pre-existing `_old` warnings in session.tsx). Fast tests 100/100.
  - **Remaining, in order:**
    1. `src/ui/guided-step.tsx` observation conditions: replace the 2×2 `conditions` button grid (`{observation&&<Box role="group" aria-label="Condition"…`) with `Segmented`: green "OK", yellow "Watch", red "Repair", na "Not applicable".
       - Value: `found.status==='gray'?null:found.status`.
       - Clearing calls `chooseCondition('gray')`. Unselected stays Not inspected; `advance()` already records it as gray.
       - Recommended: drop the auto-advance on OK (`quickAdvance` in `session.chooseCondition` and the `quickLabel` prop), so the bottom Next stays the one action.
    2. Update `tests/garage.spec.ts`, test "mobile recording advances one position at a time…" (about lines 211–258). It still uses the tabs, "Save corner" and "Save and review", and the labels "Inner (/32)" and "Cold pressure (psi)".
       - New labels: `Inner (/32)` stays; Cold is `Cold (psi)`.
       - The bottom bar reads "Next: Right front" … "Review".
       - Strip corners are named like "Left front, current". Desktop map buttons keep the plain corner name.
    3. Acceptance: run `tests/wheel-session.integration.ts` and `tests/wheel-area.integration.ts` via `scripts/test-db.sh <name>`. They must pass unchanged (a skipped surface is still recorded as not inspected).
    4. Rendered check against :8030, read-only, at 390 px light and dark and at 1440, compared with `docs/ui-mockups/renders/10-tire-corner.png`.
       - The CR-V owner draft has a pending `tires` task.
       - Abort every non-GET `/api/` request in Playwright.
       - For the wheel area, add a wheel-area task to the draft in the intercepted GET response only.
       - Also check the How to check sheet, the placard sheet and an observation step's chips. Save evidence to `evidence/ui-progress/screens/`.
    5. The dev stack hot-reloads. Verify https://garage.home.arpa returns 200 with read-only checks, then log here what ran.
  - **Never write to the owner's drafts:** Camry `8301505e-284e-4291-bf63-c518377fa8e5` (revision 21, cursor 20) and CR-V `a22e69e3-45d6-4ff4-a888-f0e01f651122` (revision 10, cursor 8). Each car allows one draft. Confirm both are unchanged afterwards.
  - **After Slice 6:**
    - Slice 7 (Review page, frame 11, including removing its cost field and "Include costs").
    - Revisit Garage home (frames 01–03) for drift from the mockups.
    - The lift-once ordering above.
    - When step clips are wired in, ticking a line brings the next line's clip forward, as photos already do.
- Open owner decisions (not blocking): condensed steps after experience, pause-point check-offs, check-first tire order.
- Editorial follow-up: 8 of 46 guided checklists exceed 5 items; split through `scripts/integrate-guided.mjs`, not by hand.
- Owner 2026-12-06: no cost tracking in the UI (stored values kept), and no common-sense reminders: strip the ~17 level-floor/driveway lines from guided content through `scripts/integrate-guided.mjs` and from `catalog.ts`.
- Manual PDFs (Camry guide and owner's manual, CR-V owner's manual and Minder) cached in gitignored `public/guide/local-manuals/`. Printed to PDF page: Camry guide +2, Camry OM +0, CR-V OM +2 (its PageLabels are wrong). SHA-256: guide 573bf6e1…8452, Camry OM 41d1b1b2…75b5, CR-V OM 183a101c…419f, Minder c5542e80…8e21. Viewer planned as UI-overhaul Slice 9b.
- Step video clips (2026-12-06): 82 verified clips for 8 guided tasks (see [STEP-VIDEO-PLAN.md](STEP-VIDEO-PLAN.md) "Verified clips").
  - **Mapping:** `node scripts/integrate-step-clips.mjs [--cut]` builds `src/content/step-clips.json` from gitignored `local-videos/step-clips/<job>/verified-index.tsv`. The clips are in gitignored `public/guide/local-video/` (WebM VP9 720p, 636 MB).
  - **Ran:** `integrate-step-clips.mjs --check` (up to date); `node --import tsx --test tests/step-clips.test.ts` (3/3 pass); ffprobe duration check on all 82 clips (all within tolerance); spot checks by eye of camry-oil drain-oil and crv-cvt cycle-selector.
  - **Not run:** UI (not built), iPhone playback.
  - **Next:** iPhone WebM check, the Watch step UI, rewriting guided steps to follow the videos (`PROCEDURE:` notes), then brake fluid steps.

## Mobile guide system (2026-12-04)

- Library and Plan previews group longer guides by the work being done. The in-service **Steps** picker uses the same groups across both vehicles and opens the selected step. Short guides keep a single list. [Visual guide research](editorial/RESEARCH.md#mobile-visual-guides)
- In the active guide, warnings sit above actions, specs sit beside the relevant instructions, and identification steps lead with the applicable photo. Image navigation and zoom have larger touch targets. Optional CVT scanner instructions appear under the Auto Idle Stop troubleshooting control.
- New plans offer guided work and record-only work. Previously recorded shop work remains available in History. Procedure step IDs, order, photo mappings and record fields match the prior version.
- TypeScript, 71 focused tests and guided/preparation drift checks passed. Phone-width browser coverage included the CVT at 320 px and the Camry oil, Camry coolant, rear differential, rotation and record-only flows at 390 px.
- Redeployed private Garage. Read-only checks at 320 px opened Library previews on both vehicles and the Steps picker in the existing CR-V draft. The draft's saved state matched before and after.

## CR-V CVT auxiliary pump step (2026-12-04)

- **Run the auxiliary transmission pump** leads with Honda’s grounded Auto Idle Stop method, then shows the optional diagnostic fallback and the required fluid level recheck. The step keeps its saved ID and position, and the resume screen takes its heading and instructions from the current guide. [Source notes](../research/automotive/implementation/crv-cvt-drain-fill.md)
- The isolated 390 px CVT walkthrough, TypeScript, 33 content/domain tests, and guided and preparation drift checks passed.
- Redeployed private Garage. A read-only 390 px check of the existing CVT draft confirmed that Resume shows the revised step at its saved position.

## CR-V rear differential guide (2026-12-04)

- **Garage → CR-V → Rear differential fluid change** starts the guided service when the Garage shortcuts are available. **Library → Replace rear differential fluid** opens the guide. All 15 frames from `differential-crv.zip` are in their respective steps alongside Honda’s plug, washer and level references. [Source and archive notes](../research/automotive/implementation/crv-rear-differential.md)
- The isolated 390 px walkthrough passed through a saved synthetic record. TypeScript, 33 focused tests and both generator checks passed. [Editorial batch 08b](editorial/batches/BATCH-008B.md)
- Redeployed the private app. The live Library preview and all 17 new image hashes passed read-only checks. An active CR-V draft was present during the live check.

## CR-V CVT guide and editorial checkpoint (2026-12-04)

- **Garage → CR-V → CVT fluid change** opens the 14-step guide. It uses 17 stills and two animated clips from `transmission-crv.zip`, labeled as a 2017 FWD demonstration, alongside Honda’s figures and AWD-specific fluid, torque, level check and pump-bleed instructions. The source record explains the two Honda refill references and applicable hardware. [Source and archive notes](../research/automotive/implementation/crv-cvt-drain-fill.md)
- Reviewed on the isolated editorial worktree at `http://127.0.0.1:3286`. TypeScript, 33 content/domain tests, guided/preparation drift, all 19 served assets and the 390 px CVT workflow passed with synthetic data. See the [editorial checkpoint](editorial/CHECKPOINT.md) for earlier verified batches and the CR-V differential pack queued next.
- Redeployed the private Garage app container. A read-only phone-width check on `https://garage.home.arpa` opened the CVT shortcut and Plan preview. All 19 live assets matched their verified hashes. The owner set verified changes to redeploy by default.

## Camry coolant visit and step photos (2026-12-04)

- **Garage → Coolant change** opens one Plan, Prepare and resumable walkthrough for both Camry coolant circuits. Both use the shared premix inventory item. Each circuit runs its complete procedure with its own work, checks and history entry within the visit. The planner can still select either circuit individually. Existing intervals and the Honda drain-and-fill stay in effect.
- Each step now has one reference carousel in the walkthrough and previews. The supplied frames and official figures follow the action sequence. Slide captions identify hardware or technique differences when they affect the Camry procedure. No source-specific dropdowns or omitted supplied frames.
- Reopening a paused draft starts from its saved step. The session response cache now receives the new revision after a save.
- The existing coolant procedures still use a separate raise, lower and bleed for each circuit. The outstanding exact Camry Hybrid Techstream reference is listed below with the other visual gaps.
- TypeScript, guided content generation, 70 focused domain/content/needs tests and four targeted Playwright checks passed. Inspected the plan and carousel at 390 px, including the reservoir sequence and full-screen navigation. Confirmed the combined plan through private HTTPS without submitting a service there.

## Supplied video frame coverage (2026-12-04)

- The Camry engine and inverter coolant guides now follow the Camry Hybrid service sequence with tap-through actions, contextual tools and photos, and bleed timers. The engine guide uses Toyota’s Inspection Mode and electric water-pump check. The inverter guide offers Techstream or the factory READY/OFF sequence.
- All four archives contribute 132 still frames and one animated Prius circulation example. The archive labeled hybrid coolant documents a 2010 Prius. Its drain bolt, crush washer, above-FULL fill and top-up while running are in labeled source galleries. The Camry uses separate radiator drain cocks and an inverter fill to FULL. Added two Toyota figures for releasing and seating the EGR hose retainer. The source galleries also retain the earlier gas Camry material and the 17 Toyota AWD rear differential frames alongside the relevant steps.
- Rebuild the local archive cache with `node scripts/import-provided-guide-photos.mjs`. Animated WebP conversion uses FFmpeg with `libwebp_anim` available on PATH or through `GARAGE_FFMPEG`.
- Verified TypeScript, 54 focused content and maintenance-needs tests, and all 133 supplied media assets over local HTTPS. At 390 px, reviewed the marked Camry drains and optional Prius gallery, played the circulation example, and checked the interactive inverter walkthrough on a disposable session.
- All 80 photographs in the oil, coolant and lifting archive and all 15 in the Camry transaxle archive have step galleries. The importer reads both archives directly. The manifest records each correct archive member and both hashes. The raw archives are excluded from Git and Docker builds.
- Reviewed the Camry transaxle guide as a single drain-and-fill. It uses the 15 supplied frames and Toyota’s P710 figures. The guided fill still needs Toyota’s direct settled-level check and its after-drive recheck.

## Maintenance reference images (2026-12-04)

- Plan’s **How it’s done**, the Library and active steps use the same step galleries. The first available visual is open near its step heading. Other step images can be expanded individually. Component examples are also visible in the wheel-area inspector and available next to previous owner photos.
- 68 of 70 catalog procedures have at least one local image. Highlights are the Camry Hybrid airbox clips, open housing and filter seating, tire gauge and sidewall examples, brake lining and rotor wear, hose and bushing damage, Honda’s belt and light illustrations, and factory fluid-service figures. Applicability is shown for compatible and generic examples. The Camry filter photographs come from a compatible 2022 Camry Hybrid XLE. Honda lamp and rotation figures come from the 2021 owner’s manual. The CVT and differential bulletin figures identify components. Their complete repair instructions and capacities do not apply to routine service.
- `src/content/maintenance-reference-selection.json` maps additional visuals to stable vehicle, task and step IDs. `scripts/integrate-guided.mjs` generates the source and hash manifest and reuses the wheel cache where available. Reference WebPs remain in their existing local caches and are separate from personal photos.
- Verified 20 focused content and wheel tests, the 390 px Plan and Library galleries, and the CR-V radiator walkthrough on disposable data. Inspected the rendered Camry filter and Honda belt guide at phone width. All 224 local WebPs in the guide manifest were readable and served successfully on the local app.
- Remaining visual work: source Toyota’s exact scheduled chassis-fastener figures GTY760674 and GTY742881 and the matching seat-variant figures. The generic subframe illustration lacks the required fastener identification. The Hawaii/Puerto Rico additive entry has no visual or current Indiana application. A matching Camry Hybrid Techstream screen for coolant bleeding is still missing. Upgrade generic condition examples to exact installed views when available.

## Owner routine and manual planning (2026-12-04)

- Both vehicles use 5,000 miles from the last recorded oil change and pair the engine air filter with every second recorded oil change after a replacement. With no air-filter record, the next oil plan can establish the baseline. The 30,000-mile interval uses the Camry engine coolant replacement and the CR-V radiator drain-and-fill. A documented complete CR-V replacement also starts that interval. Camry inverter coolant and Honda Minder retain their separate schedules.
- Plan uses the same catalog rows for display and submission. A checked service outside the current recommendations can be started directly.
- TypeScript and 52 domain and maintenance-needs tests passed. On the disposable database, 390 px Chromium tests verified both Oil change shortcuts, the CR-V radiator reminder and starting an off-schedule spark plug job from Plan.
- The reference gallery moves the image and caption together on arrow and dot navigation. The coolant walkthrough browser test verifies wraparound and full-screen navigation.

## CR-V radiator drain-and-fill (2026-12-04)

- From the CR-V Garage, **Coolant drain-and-fill** opens the partial service. It uses the stock undertray opening, optional support if reach is limited, the existing expansion tank, Honda Type 2 premix, and Honda's stationary fan-cycle bleed. The walkthrough saves without a coolant quantity. History labels the partial service separately. The complete replacement remains in the Library and under Maintenance Minder 5.
- Reused the supplied photos and added Honda's exact drain-window and MIN/MAX illustrations (GHH426653 and GHH426655) as supplements. [Research and unresolved differences](../research/automotive/implementation/crv-radiator-drain-fill.md) record the clearance and quantity limits and the differences between the factory and video air-bleed methods.
- Verified generated content, TypeScript and 48 focused guided-content and maintenance-needs tests. The 390 px browser test followed the Garage shortcut through all seven steps, opened the Honda diagram, and saved and reopened a synthetic history record on the isolated database. Both new image files returned HTTP 200 on the local garage.

## Supplied oil, coolant and lift references (2026-12-04)

- Lead with selected real frames in the existing galleries. Match by subject and transcript sequence. The gallery supports zoom, hides missing image controls, and falls back to the source link when available. Keep official diagrams as optional supporting views.
- Camry Hybrid. Use the oil access, drain and filter views, front lift and stand views, and separate engine radiator cap and inverter tank photos. The Camry 2.5 L video’s hose and funnel views illustrate technique. Toyota’s Hybrid figures identify the actual lower cover, drain and EGR connector. Keep the Hybrid bleed and leak check from the service procedure.
- CR-V 1.5T AWD. Show the oil drain and filter, floor jack bracket and reinforced support, radiator access and outlet, fill level and fan. Honda’s 2021 guide adds the factory lift point figure (GHH428400) and separate block drain and washer figure (GHH426654). The supplied clips lack a block-drain photo and show a radiator-only drain.
- The private cache contains 41 supplied WebP photographs and two Honda figures, about 3 MB total. Provenance and hashes are in the manifest. Rebuild the cache from the supplied archive with `node scripts/import-provided-guide-photos.mjs 'research for garage.zip'`, then verify with `node scripts/integrate-guided.mjs --check`. The archive, transcripts and binary cache remain local.
- Verified TypeScript, all 13 guided-content tests and both oil guidance browser tests on a disposable database. Inspected the Camry cooldown prep and lift steps and CR-V drain steps at 390 and 1440 px. Checked full-screen diagram zoom, a missing photo fallback and next-image navigation. All 43 new assets return HTTP 200 on the existing local server at port 8030. Release check still needs to include the private cache on a clean runtime.

## Milestone 4 — guided routine maintenance (2026-12-03, ready for owner review)

Owner decision 2026-12-03 applied: no execution gates, no technician/"record instead"/"not verified" copy; safety and stop conditions sit inside the steps.

**Built.** `scripts/integrate-guided.mjs` generates `src/content/guided-research.json` and `guided-photo-assets.json` from research (every number asserted against its cited research or spec id; `--check` for drift). `src/content/guided.ts` feeds the catalog (contentVersion `2026.12.03-1`). Each guided step carries its diagram, reference photos, specs with source, stop condition, normal/trouble cues, photo prompt and compact "Parts needed / Tools needed" lines; the whole-job list stays on Prepare.
- Guided on both cars: under-hood check (cold reservoirs, then warm/off/wait dipstick, WF-UNDERHOOD), oil and filter (raise and support first, drain plug ID, six-point socket, new washer, drain and filter torque, refill reference, leak check, lower, final level; Camry Techstream leak check shown as information), tire rotation with the wheel map (raise all four, lower one end at a time, torque on the ground, TPMS), engine and cabin air filters, 12 V battery check, wipers, lights, reminder/Minder reset, spark plugs. Camry only: air-filter check, floor mat, hybrid battery intake inspect and clean. CR-V: oil-only as well.
- Record-only (research has no procedure): 12 V battery replacement. Shop suggested by default: CVT, differential, brake fluid, coolant, inverter coolant, transaxle fluid (specs, record fields, shop checklist).
- Record and shop entries use research record fields; values show on the review, the finished record and the History visit.
- Session order: with an oil service selected, the fluid check (cold reservoirs) runs just before it; otherwise after wheel work. Resets last.

**Final-review fixes.** Rotation lowering step for a four-corner lift; pedal-travel check is an observed condition; hybrid intake "if removed" step no longer forces a condition; invented 12.0 V battery line removed; fluids job lists rag, funnel and only-if-low oil, coolant and washer fluid ('Rag' appended to equipment names); per-step tool/part lists corrected (leak check, parts check, battery cover, plugs, wipers); CR-V reset display step reworded for its end-of-session position; unused technician `supportBlock` removed; Library shows "Shop suggested" instead of "Factory procedure needed"; History visit shows record-field values.

**Checks run (final review).** tsc clean. Unit: domain 14, guided-content 10, history-import 6, media-report 2, needs 33, rotation 1, wheels 5, all pass. All five `integrate-*.mjs --check` pass. Integration (one at a time, disposable DBs): planning 17, history-import 1, preparation 3, wheel-area 3, wheel-session 2, all pass. Rendered on an isolated server (own disposable DB, real history imported there, synthetic labelled setups/plans), 390 light and 1440 dark: Camry and CR-V guided oil and filter, Camry and CR-V guided rotation (CR-V with the wheel map), Camry under-hood, Camry engine/cabin/hybrid intake/reset, CR-V under-hood/engine/cabin, CR-V oil with Minder reset, Camry battery/wipers/lights, spark plugs both cars, CR-V oil as record and as shop entry, Camry oil+fluids+mat+reset ordering, History and finished records. No gate wording found in any step, Plan or Library. Needs recalculated after finishing (rotation, fluids, mat, filters, reset moved off "due"). Databases dropped afterwards.

**Real images and interactive views (2026-12-03, after owner review).** Owner decisions: no hand-drawn SVGs ("trash"); download every reference image locally; make the images interactive.
- **Drawn figures removed.** The drawn `figure`s are gone from every guided step, and `StepFigure` was deleted.
- **All referenced images cached.**
  - `scripts/fetch-guided-photos.mjs` caches every reference a step uses: 45 direct URLs, plus 10 figures cropped from 6 PDFs with PyMuPDF (tools venv `~/.local/share/homebase-garage-tools/pyenv`).
  - Images are flattened to white, stored as WebP in gitignored `public/guide/local-guided/`, and hashed in `scripts/guided-photo-cache.json`.
  - Three dead sources are excluded: PR0327's domain now serves spam, PR0362's listing was removed, PR0073's host times out.
  - The manifest is now 69 cached and 3 committed, with 0 link-only.
- **Interactive views.**
  - `src/content/photo-views.json` defines 40 views: crop, marks and the source figure's own legend. Bay-photo marks were placed against the research location text and checked on rendered overlays.
  - `src/ui/photo-view.tsx` shows the step's part ringed with its label, numbered marks to tap, switchable thumbnails for multi-figure steps, and full-screen zoom (1–4×, centred on the mark).
  - The view table is `stepViews` in `integrate-guided.mjs`, rendered as `guide.views`. 65 of 165 guided steps have a view.
- **On-screen credits hidden** (owner request); the attribution data is kept.
- **CR-V reset.**
  - The "Oil life above 15%" stop note is hidden when the recorded oil life is 15% or lower.
  - Minder items that aren't ready now name the remaining tasks.
- **Checks.** tsc clean; 72/72 unit tests, including a new test that every step view resolves; `integrate-guided --check` passes. Rendered on the main dev server at 390 px: Camry oil (raise, refill, final level), CR-V oil (final level, zoom, close-up). No console errors after fixing a nested-button warning.

**Oil change and rotation polish (2026-12-03).**
- **Checklists.** Dense steps are tickable checklists (`guide.checklist` in `stepChecklists`). Every number in them is asserted against the research. Steps covered:
  - Oil (both cars): raise, drain, filter, refill, leak check, lower.
  - Rotation (both cars): note tires, loosen, raise all, wheels off, mount, lower, TPMS.
  - Ticks are a local aid (localStorage): never recorded and never blocking.
- **Timers** (`guide.timer` in `stepTimers`), from the researched waits:
  - Camry dipstick: more than 5 minutes.
  - CR-V dipstick and top-up: about 3 minutes.
  - CR-V leak-check run: more than 3 minutes.
  - Camry TPMS: 20 minutes in P.
  - Timers survive moving between steps; vibrate and chime at zero.
- **Oil content.**
  - Quarts first in the refill text.
  - The Camry leak check has a no-Techstream path: check for drips now and after the first short drive.
  - Honda "recommends dealer service" line removed.
  - Oil "amount added" and "amount drained" removed from steps and records (owner: "just that I added oil").
- **Rotation.**
  - The tire setup form appears only in "Note each tire".
  - "Measure before moving" shows the session's Inspect tires readings on the wheel map.
  - The star-pattern photo is a large view on mount and torque.
  - The CR-V gets Honda's rotation diagram as a view.
- **Checks.** tsc clean; unit 73/73, including a new checklist/timer/quarts/no-quantity test; `integrate-guided --check` passes. Rendered at 390 px on the dev server: Camry oil raise, leak check and final level; Camry rotation note, measure, torque, and TPMS with the timer running.
- **Not run at the time.** The Playwright specs and integration suites; run in the next entry.

**Owned tools, quick tire setup, full test run (2026-12-03).**
- **Camry drain plug image.** None verified. Toyota's 2021 Camry HV oil page (RM100000001T90K) has only the under-cover figure, which is already used. T-SB-0096-24 shows the A25A pan but labels no drain plug and covers 2023–2024 only, so it is not used. Forum photos are of the non-hybrid A25A-FKS. The steps keep the under-cover figure and text.
- **Owned tools.** Each step's "Tools needed" line ticks the tools the owner has. `ownsTool()` in `preparation.ts` matches garage equipment or an in-stock inventory tool for that vehicle, the same rule as Prepare's "Have it".
- **Tire setup.**
  - The research has no tire sizes, so the owner types them from the sidewall; nothing is suggested.
  - One size field covers all four tires, with "Rear size differs" for a split.
  - `formatTireSize()` tidies the typed input ("235 65 r17 104h" becomes "235/65R17 104H"), and `pattern()` compares only the size part.
  - The arrow and the wheels are one-tap toggles. `setupGaps()` lists what the pattern still needs. Staggered or aftermarket setups get their own message.
- **Tests updated for owner decisions.**
  - Oil amounts are now rejected by the server: planning integration (guided refill, fluids top-up, record fields).
  - The leak-check text in `guidance.spec.ts` was updated.
  - `garage.spec.ts` was rewritten for the M3/M4 UI: vehicle chooser, check-in sheet, the one-draft-per-vehicle rule, M3 CV step and position IDs, and the "Review and finish" heading. The photo grouping test now uses steering `rod` in one session, and the B167 test finishes its draft, since drafts with photos can't be removed.
- **Checks.**
  - tsc clean; unit 73/73; `integrate-guided --check` passes.
  - Integration on fresh `scripts/test-db.sh` databases: planning 17/17, history-import 1/1, preparation 3/3, wheel-area 3/3, wheel-session 2/2.
  - Playwright on `scripts/dev-isolated.sh e2e 3207` with a fresh database per run (the specs skip on a used one): guidance + rotation 3/3, garage 6/6.
  - Rendered at 390 px: CR-V "Note each tire" setup; Camry "Drain the oil" with owned-tool ticks. Fixed an overflow found there: the hidden text used `width:1`, which MUI reads as 100%.
- **Owner decision (2026-12-03): always matching original wheels and OEM-size tires; the spare is never rotated.**
  - The tire setup asks only the size (one field, saved to both front and rear) and the sidewall arrow. Removed: the wheel-type choice, "Rear size differs", and the approved-pressure-for-other-fitment option. Pressures are from the door placard.
  - `blankSetup().fit` is now `original-interchangeable`, and `setupGaps()` no longer asks about wheels. A stored `other` fitment or different front/rear sizes still get no pattern, as a data guard.
  - The spare lines are removed from "Note each tire" (instruction and checklist).
  - Selected toggle buttons are solid primary.
  - Checks: tsc clean; unit 73/73; `integrate-guided --check` passes; integration 26/26 on fresh disposable databases; rendered at 390 px. The E2E specs were not re-run after this change; rotation.spec sets up through the API and doesn't touch these controls.
- **Follow-up (same day): "assume the tires will always be good", ask about arrows, save the choice.**
  - Superseded by this entry: the tire-size field in the rotation step and the size/fitment gates.
  - `pattern()` needs nothing for the Camry: T-ROTATE (owner p455) swaps same-side either way.
  - The CR-V needs only the sidewall arrow (H-ROTATE, owner p603).
  - `setupGaps(vehicle,setup)` returns only the CR-V arrow when it is unknown.
  - `ArrowChoice` (setup.tsx) saves the arrow to the vehicle on tap. The rotation steps and workspace show it only for the CR-V, locked once wheels start moving.
  - Starting a rotation creates the vehicle's tire set if none exists (`createSession` uses `currentTireSet`). The journey reloads vehicle data before opening a new session, so the plan sees it.
  - Rotation content:
    - "Note each tire" now reads "check the sidewalls for a rotation arrow" and has no checklist.
    - The plan-pattern stop note is now "A damaged tire: stop and ask a tire shop."
    - "incompatible wheels" is removed from the task stop.
  - Tire size stays optional in Settings, for the record.
  - Checks:
    - tsc clean; unit 73/73; `integrate-guided --check` passes; integration 26/26.
    - Playwright guidance + rotation 3/3 on a fresh database.
    - Rendered on a fresh database: the Camry rotation shows no tire question and its pattern map; the CR-V arrow tap saved `unmarked`.
- **Homebase redeploy (2026-12-03, owner-approved).**
  - `docker compose build app` then `docker compose up -d app` in this folder (project `garage`, loopback port 8030). The db and media volumes are kept.
  - Startup applied migrations through `006_planning_history.sql`. The container is healthy; `/api/health/ready` returns 200.
  - The cached reference photos (`public/guide/local-guided/`) are inside the private image for LAN use. They are still not committed.
  - Existing data is intact (one Camry record). The home page renders at 390 px.
  - The dev server was stopped during the build for memory; restart it with `scripts/dev-local.sh`.
- **Dev on the stack (2026-12-03, owner).**
  - Dockerfile `dev` stage; `compose.dev.yaml` override (bind-mounted source, `node_modules` volume, db on loopback 55432); `scripts/dev-local.sh`; `scripts/test-db.sh` now targets the stack's Postgres.
  - `allowedDevOrigins: ['127.0.0.1']` in next.config.ts. Without it, next dev blocked `/_next/hmr` from the browser. Hot reload verified: an edit showed in 0.8 s without a page reload.
  - The old `homebase-garage-dev` database is stopped. Its volume is kept and holds the imported CARFAX dev history; re-import into the stack with `scripts/import-history.ts` if wanted.
- **More labelled images, ring style (2026-12-03, owner request).**
  - New marks:
    - Camry lift diagram: jack points and stand points, cropped above the printed key.
    - Camry front and rear jack insets.
    - CR-V support points.
    - CR-V drain bolt.
    - Camry inner cover claw and filter case.
    - Camry 12 V battery terminals and label.
  - Steps ring their own part:
    - Oil changes ring the front jack point (Camry) or front support point (CR-V).
    - The CR-V drain step rings the drain bolt.
    - The battery "Read the label" step rings the label.
    - The two Camry cabin-filter photos were on the wrong steps; swapped.
  - Marks are now hollow rings with a small number tag outside, so the part stays visible. The label of the ringed or tapped part shows as a caption under the image (a bar in zoom), not on top of it.
  - The image frame uses `overflow: clip`. With `hidden`, a scroll-into-view or focus could scroll the image inside its frame. That is the likely cause of the owner's blank white under-cover box; it renders correctly now.
  - Existing drafts keep their snapshot of step views; new sessions get the new ones.
  - CR-V front/rear central jacking brackets: no mark. Honda figure GHH428400 is not obtainable: the archive URL serves 21 GB of zeros, and no public copy turned up. The research gives no location beyond that figure and warns against inferring it from the differential.
  - Checks: `integrate-guided --check`; guided-content 12/12; tsc clean; rendered at 390 px dark on a disposable database (Camry raise/cover/label, CR-V raise/drain); the owner's draft was read with writes blocked.
- **Finishing without step-by-step completion (2026-12-03, owner: "just let me save it… draconic").**
  - Finish counts any open task as done (`markableDone` in `src/domain/walkthrough.ts`). Ticking a reminder reset does the same for open tasks. Deferring still works.
  - Excluded: tire, wheel-area and rotation work, which keep their per-position records.
  - On the server, a guided task done with steps left unsaved is filed as `recorded` evidence, so it implies no observed condition. Its saved step observations are not reported as guided results.
  - Checklists were never stored or required; they stay a tick-as-you-go aid.
- **Rotation follows the practice flow (2026-12-03, owner).**
  - The remove, mount and torque steps of the real guided rotation use the practice-style wheel-by-wheel sequence: next wheel highlighted, its move arrowed on the map, one button per wheel, Undo, tap a wheel to pick it. Torque shows lb-ft and N·m at each wheel.
  - Saving a step still records all four wheels. The "tap each wheel after torquing" error is removed; saving the torque step confirms every wheel.
- **On-car CR-V photos and one gallery per step (2026-12-03, owner).**
  - The owner rejected a drain bolt held in a hand and an under cover lid on a bench. Replaced with CarCareKiosk video frames from a 2017 CR-V EX 1.5T, seen from underneath:
    - PV0001: drain bolt beside the cast "ENGINE OIL".
    - PV0002: lid installed.
    - PV0003: Phillips screw.
    - PV0004: slotted quarter-turn fastener.
  - The CR-V find, drain and torque steps ring the bolt. Remove and refit the under cover show all three lid images. PR0409 and PR0443 are dropped from steps.
  - Images found after the research closed live in `addedRefs` in `scripts/integrate-guided.mjs`, with their provenance. They are cached with `scripts/fetch-guided-photos.mjs --file <id> <image>`.
  - `StepViews` is now one swipeable gallery per step: interactive views first, then the step's other cached reference images.
    - Counter, previous/next arrows, dots.
    - Caption (ringed or tapped part, the legend, or the photo's subject).
    - Full screen with the same arrows and caption.
    - Uncached references stay as links below.
  - Checks: guided-content 12/12, tsc clean; rendered at 390 px dark on a disposable database (CR-V lid 3-image gallery, next image, full screen, drain bolt, cabin filter refs).
- **Manual figures on the steps that need them.**
  - CR-V:
    - Honda owner's manual: PV0101–PV0113, from the ATLA2121OM PDF.
    - Service-manual sections: PV0114–PV0117 (cabin filter, coils, plug check and gap).
  - Camry:
    - Owner's-manual pages: PV0201–PV0209, cropped to the figure, with legends where the manual numbers parts.
    - Toyota repair-manual figures: PV0221–PV0225 (engine cover, coils, plugs, gap).
  - All of these are cached locally under gitignored `public/guide/local-guided/`.
  - Mapped through `manualViews` in `scripts/integrate-guided.mjs`. Steps covered: oil drain and torque, washer fluid, wipers, rotation (pressure, loosen, remove), Minder reset, battery, cabin filter, spark plugs, floor mats, lights, and the Camry under-cover refit.
  - Remaining gaps:
    - Steps that are mostly non-visual (confirm, record, road test).
    - CR-V front and rear jack points: no obtainable figure, so none was invented.
    - Drafts started earlier keep their snapshot of step views.
- Checklist steps (oil change, rotation) show the checklist only, because the text repeated it; items now carry the detail the text had (why the drain pan is offset, which oil to pour).
  - Open walkthroughs show the current step text and aids from research (`currentStepGuide`), so content fixes reach a session already in progress. Finished sessions keep their snapshot.
  - Checks: tsc clean; guided-content 12/12. Rendered the owner's Camry draft drain step read-only at 390 px dark.
  - Gap: the Camry drain step still has no image.
- Checklist items are short action names with the full instruction one tap away; the box ticks, the name expands. The schema accepts `{label,detail}` or plain strings, so older snapshots still parse.
  - Parts and tools now sit in their own block above the step's actions.
  - Checks: generator `--check` clean; guided-content + domain 27/27; tsc clean. Rendered the Camry drain step at 390 px dark on a disposable server.
- **Coolant guides and smaller fixes (owner, 2026-12-03).**
  - Coolant is now guided like the oil change:
    - Camry engine coolant: 14 steps.
    - Camry inverter coolant: 11 steps.
    - CR-V engine coolant: 11 steps.
    - Built from T-ENGINE-COOLANT, T-INVERTER-COOLANT and H-ENGINE-COOLANT research.
    - `integrate-schedule.mjs` moves engine-coolant and inverter from shop-only to `either` (`ownerGuided` exempts them from readiness tightening).
    - Techstream steps say what to do without it; no technician gates.
  - Figures: Toyota repair-manual PR0291, PR0292, PR0293, PR0296, PR0297, PR0298 and PR0272, now cached.
    - The hose figures have views with their printed \*1/\*a key.
    - PR0292's \*1 and \*3 aren't identified in research, so it has no key.
    - CR-V: only PR0294, an installed expansion tank photo. Honda drain figures GHH426653 and GHH426654 aren't obtainable.
  - Moving past a check step without choosing a condition records it as not inspected (gray, done). It is never recorded as passed. The "Choose a condition" block is gone.
  - The header logo and name are a home button.
  - Checks:
    - Every `integrate-*.mjs --check` passes.
    - Unit tests (guided-content, domain, needs, rotation) 61/61; tsc clean.
    - Rendered the coolant steps on a disposable server.
    - Playwright skip check: passing the CR-V coolant and brake checks without a choice saved gray/done. The home button lands on Garage.
  - Not run: E2E specs.
  - The UX writing pass (two agents) hit the usage limit before editing anything; the owner deferred it.
- **Planner: one list (owner, 2026-12-03).**
  - Service shows every service for the car in one list:
    - Due and recommended first, ticked by default.
    - Then added work, then the rest of the schedule.
    - Then the remaining library tasks, alphabetically.
  - Search filters the list in place. A search with no match offers "Add … as your own task".
  - Uncheck all clears the selection.
  - Library items have "Add to service": it opens the planner with that task ticked on top of the defaults (`Seed.keepDefaults`).
  - The old Do now / Recommended / Added / More sections and the "Add other work" field are gone from the planner. `tests/garage.spec.ts` now waits for "Search services".
  - Checks: tsc clean. Rendered at 390 px on a disposable server:
    - 36 rows, 5 ticked.
    - "coolant" search shows 3.
    - Uncheck all leaves 0.
    - Library "Replace inverter coolant" → planner with it ticked (6 total).
- **UX writing pass, screens and server messages: done.** Copy-only changes to src/ui and src/server; the tests that quote copy were updated.
  - Checks: tsc clean; all `tests/*.test.ts` 74/74.
  - Not run: the E2E specs and integration suites it touched (garage, rotation and guidance specs; wheel-area and wheel-session integration).
  - Step-content pass done:
    - Changed: scripts/integrate-guided.mjs (regenerated), src/content/catalog.ts, src/content/field-guide.ts.
    - Tools, parts, specs, photos and measures are unchanged.
    - `tests/guidance.spec.ts` now expects the "Run the engine with Techstream" checklist item.
    - Checks: generator `--check` clean; all `tests/*.test.ts` 74/74; tsc clean.
- Planner extras:
  - "Check recommended" ticks the default selection without unticking added work.
  - Status chips: Past due (red), Due (orange), Recommended (green), alongside Finding and Deferred.
  - Rendered on a disposable server, plus the owner's planner read-only (writes blocked): 9 Due and 3 Recommended chips.
- **Writing review (after both passes).**
  - Scanned the generated step text: no colon-stop sentences, dashes or jargon left. The remaining colons and parentheses are Minder labels, spec lines and unit conversions.
  - Rendered at 390 px dark:
    - Garage and History read-only on the owner's data.
    - Prepare and two oil steps on a disposable server.
  - Fix: the Due and Recommended chips now show only in the planner's single list (`NeedTags status`). On Garage they repeated the Do now and Recommended headings.
- Checks for the entries above (manual figures: generator `--check` clean, guided-content 12/12, crop contact sheet reviewed; Camry cabin-filter and rotation galleries rendered at 390 px on a disposable server):
  - tsc clean; unit 28/28 (domain, guided-content, rotation).
  - Integration on disposable databases: 26/26.
  - Playwright guidance + rotation: 3/3 on a fresh database. The rotation spec now walks the remove, mount and torque wheel buttons and leaves one wheel untapped.
  - Rendered the Camry rotation steps at 390 px dark.

**Known gaps (superseded by the entries above for photos).** No local photo or diagram for: Camry airbox steps (link-only reference), spark plugs (both cars), the CR-V and Camry oil drain/filter location (text plus jack-point diagram only), lights and wiper steps beyond the swap. Reference links need network. Honda Minder B stays "not ready to reset" until every B inspection item is done (by design). The stop note on the CR-V reset step shows even when oil life is low.

## Milestone 3 — central maintenance journey and actual service history (in progress)

Goal: vehicle → odometer (+ Honda Minder code and oil life) → needs in seven categories → select (DIY / shop / defer) → consolidated preparation → guided or recorded work → history → recalculated needs. Includes the owner's CARFAX service history as real imported records feeding recommendations.

### Assessment (2026-12-02, six read-only assessors)

- Sound and preserved: wheel/tire/rotation/wheel-area workflows, component history, owner photos (WebP variants, identity-linked comparison), session autosave/revision/conflict handling, immutable finished records, PDF reports.
- Journey gaps: odometer/Minder entry lived only in planner state; no odometer history or Minder observation records; plan statuses could not express conditional, condition-based, optional or "cannot establish"; the Camry at 80,000 mi reported nothing due (current-milestone items labelled "History needed"); historical/shop inspections never credited the schedule; preparation not carried into the session; no recalculated needs after finishing; no DIY gate on lift-dependent work other than rotation.
- Defect fixed at baseline: `preparation.ts:40` returned `0` instead of `'Check torque range'` (domain test and typecheck had been failing).

### Decisions

- One needs engine (`src/domain/needs.ts`) used by server, Garage, planner and review; Toyota fixed-grid semantics with nearest-milestone crediting; Honda items only from observed Minder codes. Policy constants are app policy, labelled. See `docs/PLANNING-CONTRACTS.md`.
- A plan is a draft session with `work.stage` plan → prepare → work. No separate plans table.
- Migration 006 adds odometer readings, Minder observations, deferrals and history-import provenance (applied to the dev database; backfilled one Camry reading).
- CARFAX history: private file `private-data/history/carfax-2026-12.json` (git-ignored), imported only by explicit command, one finished session per visit, original descriptions preserved, administrative events kept as provenance rows only.

### Owner direction added during the milestone

- No harder than googling it; diagrams, photos and notes are the payoff. Scope is common scheduled/Minder maintenance, not a full manual.
- Simple jobs (spark plugs etc.) are DIY-optional. General care checks appear in a visible, pre-checked **Recommended** section when their interval in `src/content/care-policy.json` is reached (app policy, not manufacturer intervals; labelled only "Recommended").

### Queue

1. [done, reviewed] Engine: generated schedule crosswalk from research (`scripts/integrate-schedule.mjs --check`), `evaluateNeeds`, recommended care, 28 focused tests.
2. [done, reviewed] Server: odometer readings with monotonic checks and corrections, check-in, Minder observations, deferrals, needs endpoint, execution modes and DIY gate (gate-bypass found in review and fixed), historical inspection crediting, finish transaction; 10 planning integration tests plus the three existing suites.
3. [done] Integration fixes: "current point" crediting, spark plugs DIY-optional (guided walkthrough gated until verified steps exist), record/shop rotation, deferral edge cases, rule 5b (visit-level dealer inspections never make an inspection "overdue"; also applied to the maintenance-reminder reset). Long gap lists are summarized.
4. [done, reviewed] CARFAX import: `scripts/import-history.ts <file> --database-url … [--dry-run]`. Verified on the real private file in a disposable DB: every visit and administrative event imported once; a second run created nothing; real-data recommendations matched the contract rules (details kept out of the repo).
5. [done] UI: Garage needs + check-in, Plan → Prepare → Do → Done, record and shop modes; History timeline and imported visit view (provider and original wording visible).
6. [done] Real CARFAX history imported into the dev database by explicit command (dry run, run, re-run: second run created nothing; the newer owner odometer reading was kept). Review fixes: History nav closes an open visit; imported/shop checks without itemized results read "Checked, result not documented" (screen, PDF, CSV) instead of "Not inspected"; a vehicle needing an odometer or Minder check-in shows **Check in** as the primary action instead of "Nothing due"; an owner's mileage correction of an imported record is stored as the owner's reading.

### Milestone 3 checks (2026-12-02)

- `tsc --noEmit` clean; `scripts/integrate-schedule.mjs --check` ok; `tests/needs.test.ts` 25/25 (incl. new reminder-reset and gap-summary case), `history-import.test.ts` and `media-report.test.ts` pass.
- Disposable-DB integration suites: planning 11/11, history-import 1/1 (new: owner mileage correction of an imported record), preparation 2/2, wheel-session 2/2, wheel-area 3/3.
- Read-only needs check of both vehicles on the real imported history (Camry: current 80,000-mile items due, rotation overdue, unlisted inspections "can't tell"; CR-V: check-in required, brake-fluid 36-month exception upcoming, no Minder items inferred).
- Rendered review against the dev app with all non-GET requests blocked: Garage (Camry phone light, CR-V phone dark, Camry desktop dark), History list, an imported visit, nav back to History.
- Not run in this pass: an interactive Plan → Prepare → Do → Done walkthrough on the real-data copy (covered earlier on synthetic data), full lint/build/E2E/Docker/restore (release milestone).

- **Clear session** (owner request): a Clear button beside every Resume (Garage, Service) and at the end of a session, with a confirmation; uses the existing draft delete, which refuses sessions with attached photos or saved reports and never touches finished records. The Service plan also shows "Check in to see what's due" instead of "Nothing due" without a current reading. Checked in an isolated server on a disposable database with two synthetic drafts: cancel kept both, Clear on Garage and on Service each removed one, Garage returned to Check in / Plan. Database dropped afterwards.

### Real-data verification round (2026-12-02, 3 finders + 3 skeptics) and fixes

Confirmed and fixed:
- **Engine.** Contract rule 5c: the Camry's current service stays in Do now until the next service point's window opens. The reset follows rule 5b with its own wording. `NeedItem.conditions` lists every condition. Tread and pressure at all four corners count for the Recommended tire check. Battery replacement and engine air filter are record-only until verified steps exist.
- **Server.** A correction can no longer leave a finished record's task pending or drop its state. One service in progress per vehicle: a second one is refused with 409, while Log work, imports and shop reports are unaffected. A done Camry reset task records the scheduled reset. Mixed sessions keep a per-task shop in `work.taskProviders`.
- **UI.**
  - Records: a finished record leads with Done / Not done / Deferred / Findings, with PDF generation moved to a secondary action. The reminder reset is asked once.
  - Buttons: unselected neutral buttons look unselected. In the Service banner, Resume is the emphasized action and Clear a text button.
  - Planning: while a session is in progress, Plan offers Resume instead of Continue.
  - Prepare: adds Pause, a "Have it" toggle for tools, and safety and stop lines for record-only lift work.
  - Needs: conditional rows read "If dusty roads +N". A **Why** dialog shows reasons, source and confidence. The Minder line is dated.
  - Providers: mixed DIY + shop sessions show both.

Refuted by the skeptics: Camry "suspension" credit, Honda B-code row count, finished-record attachments without audit (intended), and rule 5b collapse (superseded by 5c).

Checks: tsc clean; 50/50 unit tests; integration suites planning 14/14, history-import 1/1, preparation 2/2, wheel-area 3/3, wheel-session 2/2. Each fixer rendered its screens on an isolated server, using synthetic data and a disposable copy of the real history. All disposable databases dropped afterwards.

**UX writing pass (owner brief): deferred until after Milestone 4.** That way it also covers the new guided content. The copy stage of workflow run `wf_2245feee-a21` can be resumed; the brief is in that script and in memory.

### Open

- A stale Camry dev draft ("20 service tasks") predates the import; awaiting the owner's decision before removal.
- Dates cannot be corrected on records containing a rotation (server lock kept deliberately).
- Steering/suspension provenance points only to steering.
- Milestone 4 (guided routine maintenance) is above.

Interruption 2026-12-02: a usage limit stopped Phase B and the host rebooted, wiping /tmp. Tooling was reinstalled durably in `~/.local/share/homebase-garage-tools` (Node 24.22.3 checksum-verified, Chromium shared libraries, fontconfig, `env.sh`).

Tooling added: `scripts/test-db.sh` (disposable integration databases), `scripts/dev-isolated.sh` (second dev server on its own database; `distDir` via `GARAGE_DIST_DIR`).

## Milestone 1 review

Open [Homebase Garage](http://127.0.0.1:3030) from the development host. From Garage choose **Inspect tires** or **Resume session**. Each corner moves through tread depth, cold pressure and condition. Open **Compare wear and damage**, or open **Tire history and photos** to take or add a photo. Choose **Rotate tires**, then **Open rotation practice** to review the synthetic workflow. Switch vehicles from the header. On a manual or professional service record, open **Service photos**. In History, choose **Tire photos** to find photos by the tire's last recorded position.

The local stack uses the `homebase-garage-dev` Compose project, PostgreSQL 17.12 on loopback port 55432 and `private-media/dev`. The app uses Node 24.22.3 and pnpm 11.25.0 with the frozen lockfile. Run `scripts/dev-local.sh` after installing dependencies. This host's Node executable was unpacked under `/tmp/homebase-garage-tools/node/bin`. The dev script migrates and enables practice on loopback port 3030. No Homebase deployment was performed.

- Grounded inspection records actual tread zones, cold pressure, adjustment and observed surfaces at each corner. Missing observations remain uninspected. Stored placard targets and equipment appear when relevant. The tire set and results retain the observed physical corner and individual tire identity. A changed wheel map blocks further edits to a stale inspection.
- Vehicle diagrams and rotation practice show the manufacturer pattern for matching fitment, record torque at the physical installation corner, and require separate pressure and TPMS checks. Practice has its own persisted state and never enters service history. Both real vehicles need qualified verification of the all-wheel support setup. The Camry also needs verification of the required hybrid shift and power state. Save actual shop work in History.
- In-step photos can be labeled before, after, during work or finding and can carry optional captions. The server associates readings and findings and preserves the stored physical position and tire instance. See earlier photos next to reference photos, from Tire photos in History, from the linked inspection or in a photo appendix. Service records accept separately attached photos. The existing backup scripts include database metadata and the media volume.
- `scripts/integrate-wheels.mjs` validates and regenerates the wheel crosswalk. `src/content/wheel-photo-assets.json` records reference IDs, provenance, retrieval status and hashes. Five source photos are optimized in the ignored local reference cache. The app also reuses the rights-cleared exposed-cord photograph. The even-tread listing image returned 404, so the gauge photo illustrates visible even grooves. Text remains available when a local reference image is absent.

## Milestone 2 review

From Garage choose **Inspect wheel area**. The default plan combines tire and brake observations. Add hoses and lines, CV boots, or Honda suspension. The Camry supports scoped ball joint dust cover and steering linkage observations. The guide finishes planned checks at the current wheel before moving to the next one. **Shop report** records observations and measurements from a named source.

- Grounded checks record only visible surfaces. Hidden pads, rotor faces, hose sections, boots and formal brake measurements require documented shop findings. The server rejects unsupported coverage and leaves missing items incomplete in service history and reports. Wheel-off work remains blocked pending verification of the support setup.
- **History → Wheel component history** follows the installed part at a physical corner. Enter individual replacements under **History → Replacements**. Each inspection keeps its starting component identities, and draft updates or uploads fail if the identity has changed. Photos attach to those identities in guided and manual records.
- A completed historical rotation can record actual original and destination corners under **Documented tire positions**. A separately documented replacement tire follows that recorded move. Unknown positions start a new tire identity baseline and older photos retain their original identities and corners.
- `scripts/integrate-wheel-area.mjs` validates the selected operations, reference IDs and pad specifications. Scored and severely worn rotor examples and the cracked CV boot reuse verified reference assets PR0019, PR0020 and PR0022. They illustrate condition. Other parts use source-backed text, owner photos when available and the owner's manual link. Exact hidden-pad access and model-specific photographs remain gaps.
- Migration 005 adds a vehicle-and-component-instance index for photo history. The JSON additions preserve earlier snapshots and reports.

## Remaining queue

1. **Milestone 3 after local review.** Improve vehicle and equipment setup. Reuse verified fitment, placard targets, parts and stock in preparation. Keep the existing lifting and unsupported access limits.
2. **Milestones 4–6.** Follow [the roadmap](CODEX-ROADMAP.md). Extend contextual personal photo capture and history with each new workflow. Establish how private reference caches or rights-cleared alternatives will be available for an offline Homebase runtime.
3. **Milestone 7.** Verify physical-device camera behavior, the full checks, production image, and backup/restore round trip including images, variants, metadata, and report snapshots.

## Checks executed

- Installed the locked dependencies, applied migrations 001–004, and got HTTP 200 from the readiness endpoint.
- Ran `node scripts/integrate-wheels.mjs --check` and targeted TypeScript diagnostics rooted at the app and touched test entry points.
- Ran `node --import tsx --test tests/wheels.test.ts tests/rotation.test.ts tests/media-report.test.ts` with eight passing cases.
- Ran `node --import tsx --test tests/wheel-session.integration.ts` against the dedicated disposable `garage_wheel_test` database. Both cases passed, including stale writes, set changes, immutable completed observations, original-corner history, finding linkage, WebP variants, manual shop photos and PDF creation.
- Ran the focused Playwright rotation spec against the loopback app. Its blocked actual rotation and persisted CR-V physical-corner torque test passed.
- Inspected Chromium at 390 px and 1440 px. Fixed a comparison-panel overflow and moved the mobile save action into reach. Rechecked a real reference image, optional before-photo upload, Camry movement and undo, and CR-V dark-mode torque at the physical destination. [Phone inspection](../evidence/local-milestone-1/inspection-mobile.png) and [desktop practice](../evidence/local-milestone-1/torque-desktop.png) show the running app.
- Deferred the full lint, build, E2E and release verification suites and the physical-device and backup/restore checks.

## Review follow-up

Removed redundant prompts from Garage, the service planner, rotation, setup, history and photo views. Added the permanent UX writing rule to `AGENTS.md`. Tire inspection now opens directly from Garage, shows one physical action at a time and resumes the saved stage within the corner. Reference images, photo capture and safety guidance remain in the workflow.

Checked the live app in Chromium at 390 px and 1440 px, including direct start, stage navigation, pause and resume with readings, comparison and photo controls, uninspected coverage, and rotation safety copy. The six focused wheel and rotation tests and targeted TypeScript diagnostics also passed.

## Milestone 2 checks

- Applied migration 005 to the disposable development database and verified HTTP 200 readiness. Regenerated the wheel-area crosswalk and verified its deterministic output.
- Passed targeted TypeScript diagnostics, 14 focused domain and media/report tests, three PostgreSQL integration tests for corner grouping, exposure gates, report measurements, immutable observations, component uploads and tire movement history. Both existing wheel-session PostgreSQL regression tests passed.
- Inspected the running Chromium app at 390 px and 1440 px with temporary synthetic records. Verified a grounded tire-to-brake transition, disabled hidden observations, a reference photo and rotor upload, and a dark-mode shop record that resumed with its measurement. Removed the temporary review records. [Grounded phone view](../evidence/local-milestone-2/grounded-390.png) and [shop report desktop view](../evidence/local-milestone-2/shop-1440.png).

**No "can't tell from records" (owner, 2026-12-03).** A passed schedule point with no record on file now shows as plain Due in "Do now" (sorted after due items, orange Due chip in the planner, ticked by default there), with its schedule point as the reason ("60,000-mile service"). Removed the "Can’t tell from records" section, the "N unknown" summary, "No record" reasons and the why-dialog confidence line ("No record found; based on the schedule", "From your records", "Estimated"); only fixable cases (in-service date, odometer) keep a line. Owner-care items with no record read "Routine check". Domain category `unknown` and its tests are unchanged (UI-only). Ran: tsc clean; tests/needs.test.ts 33/33; read-only render on 8030: Garage Camry "Do now 19", no "No record"/"tell from" text on Garage or planner, planner ticks 22.

**Owner video frames, second pass (2026-12-04).** Read all eight transcripts and checked all 79 frames on contact sheets with the existing marks drawn on (all 41 earlier marks sit on their parts). Added 26 frames (68 cached in total): Camry under-cover removal and refit, radiator drain valve, cap-first drain, trickle, EGR connector with paper towels and twist-off, spill-proof funnel, reconnecting at the first coolant, cap back on; Camry front jack point pointer, plug started by hand, filter pre-fill; CR-V pliers on the petcock, tank cap off, flashlight behind the tank. New marks (Camry jack point, Hybrid EGR quick connector, drain valve) checked on overlays. Text from the transcripts: why the filler and radiator caps come off first, where the Camry jack points are and what they look like, stands held by the side, CR-V filter seal, dipstick reading tip, CR-V drain splash and repeated fills; Camry coolant steps split into tap-to-expand checklists, and the bleed step says the video's propped-pedal bleed is for the non-hybrid. "(example)" dropped from captions (the applicability label already says it). Left out on purpose: the CR-V trailer-hitch rear lift (research says keep the jack off a hitch) and the Camry funnel-bleed frames. Details in `research/automotive/implementation/owner-video-frames.md`. Ran: `integrate-guided.mjs` regenerate and `--check`, all five `--check`, guided-content 15/15 + needs 33/33 (combined 52), tsc clean; rendered the Camry coolant walkthrough on a disposable server (EGR step: ring on the connector, 5 images, checklist; fill step: 6 images, checklist) and the Library entry on 8030 read-only; new images return 200 on 8030.

**CR-V rear lift at the hitch (owner, 2026-12-04).** The owner jacks the CR-V's rear at their trailer hitch. `crv:rotate` raise and lower steps now name the front bracket and the rear hitch, show the hitch frame (PV1055), and no longer warn against hitches. The Honda lift figure stays as a reference. Camry coolant video checked again: tachometer at about 2,000 rpm in PARK, no READY light, so the non-hybrid; Toyota's Inspection Mode bleed stays and the video's Park-rpm bleed isn't offered. Fill step keeps "plug the funnel when coolant reaches the EGR hose" (PV1098). Ran: generator + `--check`, guided-content 15/15. Not re-rendered.

**Camry coolant bleed without Techstream (owner, 2026-12-04).** The owner says the video's bleed applies to the Hybrid too (CarCareNut). The Camry engine-coolant prep, squeeze-hoses, bleed-start and bleed-cycle now give both: Techstream Inspection Mode, or the video's funnel bleed at about 2,000 rpm until the fan cycles twice (OBD2 reader for rpm if there's no tachometer; switch off if the engine won't hold the speed). Six bleed frames added (76 cached). The video's quoted numbers are allowed through `ownerVideo` in `integrate-guided.mjs` for this task only. Ran: generator + `--check`, guided-content 15/15. Not re-rendered.
- Test `guided-content` reads the generated `ownerVideo` quotes for the same exception; the bleed-start assertion now matches the two-method text. tsc clean, guided-content 15/15.

- 2026-12-04 Camry hybrid transaxle fluid is now a guided drain and fill (owner decision), following the owner's Car Care Nut video: fill plug out first, drain, new gaskets at 50 N·m, fill until a steady overflow, then wait for a slow drip. Single drain and fill only; Toyota's repeat cycles are not offered (owner). 15 owner frames PV1111–1125 (`camry/transmission`, read from `private-media/owner-guide-research/` when not in the zip). `transaxle` moved from professional to ownerGuided in integrate-schedule. Removed the old `transaxle.work` image selection. Checks: all integrate `--check`, guided-content + needs 52/52, tsc clean; find-plugs and fill steps rendered at 390 px on a disposable server.

- 2026-12-06 Step video transcript verification: checked all 16 local WebMs and retrieved English captions. Matched 10 videos to supplied transcripts, including reversed numbering for Camry oil and CR-V coolant. Six use downloaded captions. The two supplied jack-point transcripts have no match among the downloads. File mappings and timing results are in [STEP-VIDEO-PLAN.md](STEP-VIDEO-PLAN.md#transcript-verification-2026-12-06). Next is matching Camry oil photos to the footage and checking clip boundaries.

- 2026-12-06 Camry oil footage review: visually matched 11 of 12 supplied photos to the two verified oil-change WebMs. PV1044 stays a photo reference. Reviewed all 16 guide steps and recorded candidate cut windows, coverage gaps and narration to omit in [STEP-VIDEO-PLAN.md](STEP-VIDEO-PLAN.md#camry-oil-change-footage-review-2026-12-06). Next is encoding and captioning the Camry oil-change clips, then reviewing playback.

- 2026-12-06 Camry oil follow-up: cut and checked a six-second silent WebM showing the two leak inspection locations. The source does not establish the shutdown sequence, so the clip stays a locator. The other four footage gaps stay with the guide and existing references.

- 2026-12-06 Camry oil tightening follow-up: checked captions against frames and confirmed wrench tightening in both sources. Neither shows the specified torque setting. Cut and checked a silent socket placement excerpt from video 1 for use with the guide’s torque instruction.

- 2026-12-06 Camry oil tightening clip: extended the excerpt through the wrench motion and tool removal after the owner confirmed that the clip should show the action. Keep the guide’s torque instruction visible during playback.

- 2026-12-06 CR-V oil footage review: used English captions to find the actions, checked both videos and matched all nine supplied photos to the 2017 1.5T AWD footage. Reviewed all 16 oil-and-filter steps, including the 13 shared with oil-only. Fifteen have footage for all or part of the action. Checked two local WebM previews for drain-bolt tightening and leak inspection locations. The ranges and edits are in [STEP-VIDEO-PLAN.md](STEP-VIDEO-PLAN.md#cr-v-oil-change-footage-review-2026-12-06).

- 2026-12-06 Camry engine coolant footage review: reviewed all 14 steps with the 2021 Hybrid video as the source. Seven steps have usable action excerpts or part close-ups. Decoded and checked two Hybrid previews for the engine drain and radiator fill. The other Camry and Prius videos stay as source references. The owner confirmed that older supplied stills do not need to be matched. [Clip windows and coverage](STEP-VIDEO-PLAN.md#camry-hybrid-engine-coolant-footage-review-2026-12-06).

- 2026-12-06 Camry Hybrid engine coolant clip set: cut 15 WebMs from the 2021 Hybrid source, including the maintenance-mode start and fan cycles as filmed, for the owner’s guide review. Preserved source audio and generated a timed English VTT file for each clip. Full decode, media duration, caption bounds, guide key and file link checks passed. [Clip index](STEP-VIDEO-PLAN.md#hybrid-clips-for-matching-the-guide-to-the-video).

- 2026-12-06 CR-V radiator coolant clip set: cut 13 WebMs from the two supplied CR-V coolant videos for the owner’s guide review. The set covers the radiator-drain workflow, including the fan sequence as filmed and the cold reservoir reading. Retained source audio and timed English VTTs. Full decode, media duration, caption bounds, guide key and file link checks passed. [Clip index](STEP-VIDEO-PLAN.md#cr-v-radiator-coolant-clips-2026-12-06).

- 2026-12-06 Remaining guided footage sets: exported and verified 36 WebMs across Camry transaxle (10), CR-V CVT (13), CR-V rear differential (7), and Camry inverter coolant (6), in that order. Each has a source range, guide step mapping and timed VTT. Donor vehicles and silent excerpts are marked in [STEP-VIDEO-PLAN.md](STEP-VIDEO-PLAN.md#camry-hybrid-transaxle-clips-2026-12-06). The resumed Camry oil export also finished and passed checks (21 clips).

### 2026-12-07 — Slice 6 rendered acceptance

Observation steps use the four joined condition choices. OK stays on the step. Clearing a choice restores gray. Tire navigation names the next corner. Updated the mobile recording test to cover the stacked fields, resume and uninspected right front. The rendered check caught the placard sheet immediately closing in development. Keeping its sheet mounted fixed opening and reopening.

- Ran `tsc --noEmit` before and after the rendered fixes, both clean. Targeted `git diff --check` passed. The first integration invocations used slice-prefixed disposable names and stopped at the tests’ database-name assertions. With the required names, `scripts/test-db.sh wheel node --import tsx --test tests/wheel-session.integration.ts` passed 2/2. `scripts/test-db.sh wheel_area node --import tsx --test tests/wheel-area.integration.ts` initially passed 2/3. Restored “historical rotation” in the server validation message and reran it, 3/3. Both test files were unchanged during this handoff.
- Chromium on :8030, 390 px light/dark and 1440 px light. Checked tire fields, corner navigation, both sheets, brake pads and their grounded surface choices, and selecting/clearing OK without advancing. Saved 18 screenshots under `evidence/ui-progress/screens/slice6-*`. Compared to frame 10. The phone shows the strip, stacked fields and fixed controls. Desktop retains the wheel map. The multi-task draft shows session progress, and blank readings have no invented history. Changed cursor and wheel task only in intercepted GET responses. All browser API writes were aborted. A separate 390 px check reopened the placard twice and confirmed that dismissing it discarded the unsaved field.
- Both draft payload hashes matched the initial reads. Camry revision 21/cursor 20. CR-V revision 10/cursor 8. Private HTTPS GET returned 200 with certificate verification using `curl --cacert ~/homebase-root-ca.crt`. Default trust and the CA in /usr/local/share/ca-certificates failed chain verification. A diagnostic GET with verification disabled also returned 200.
- The write-based garage.spec test was updated but not executed against the occupied stack. No isolated server, axe, full E2E, lint, build, release verification or commit. The 100 fast tests reported in the handoff were not rerun for this checkpoint.

### 2026-12-07 — Slice 7 Review page (Codex build, Claude check)

- Codex built `src/ui/service-review.tsx` (mockup frame 11) and `tests/review.integration.ts`. The page has the corner strip, Needs attention with a thumbnail, collapsed Not inspected and Done counts, Date and Odometer with the last reading, Add details, Photos, and Finish. Discard has an undo window. Codex ran out before logging this work; Claude checked it afterwards.
- Claude removed the remaining cost inputs (owner rule; stored values are kept): the shop-recorded task Cost field (`session.tsx`), the planner record Cost field (new records save `cents:null`) and the History visit edit Cost field (keeps the stored value).
- **Ran:**
  - `tsc --noEmit` clean.
  - eslint on session, planner, history-visit, service-review, journey and store: 0 errors (pre-existing `_old` warnings only).
  - Fast tests 100/100.
  - `scripts/test-db.sh review node --import tsx --test tests/review.integration.ts`: 2/2 passed.
  - The 390 px Review screenshot was compared with frame 11 and matches. It labels the collapsed group "Done" and the notes button "Add details"; the mockup says "OK" and "Notes".
- **Not run:** the full E2E suite, and a re-render after the cost removal.
- **Still to remove (Slice 9):** the Inventory Expenses amounts and totals (`records.tsx`) and the cost trend in `trends.tsx`.

### 2026-12-07 — Slice 8 photo capture (done)

- **Server:** `PATCH vehicle/:id/sessions/:sid/media/:mid` (`updateMedia` and `mediaPatch` in `src/server/files.ts`; `PATCH` exported from the route). It edits `notes` and `moment` only while the service is a draft. Unknown keys are rejected, and `moment` only applies to step photos. No migration.
- **UI (`src/ui/photos.tsx`):**
  - `usePhotoUploads`: a picked file shows at once as a local object-URL thumbnail with a thin progress bar and uploads with no form. The moment is `progress`, or `finding` when the step result is yellow or red.
  - When offline, or when the draft can't save yet, the tile reads "Waiting for a connection" and resends every 5 s while the screen is open. Retry and Discard are on the tile, and a discarded file is never resent.
  - `CaptureInput`: the camera buttons on the tire corner, wheel area and guided-step image overlay open capture directly, and the panel opens with the new tile.
  - Tapping your own photo opens `PhotoSheet`: the image (tap for full size), a Caption field, "When taken" chips, Save (PATCH, drafts only), and Remove with Undo through `useUndo`. The sheet stays mounted and only its form is keyed, which avoids the dev-mode open-then-close.
  - Removal everywhere uses Undo; the Confirm dialog is gone.
  - Choose image takes several files at once.
- **Ran:**
  - tsc clean; eslint clean on photos, tire-inspection, wheel-area and guided-step.
  - Fast tests 100/100.
  - `scripts/test-db.sh media … tests/media.integration.ts`: 1/1.
  - `scripts/test-db.sh capture … tests/photo-capture.integration.ts`: 2/2. This test loads the UI from :8030 and answers every API call in-process against the disposable DB; writes are allowed only under the synthetic session. It covers capture → immediate upload, caption and moment edit, remove → Undo → remove, and a failed upload → Retry.
  - `scripts/test-db.sh review … tests/review.integration.ts`: 2/2.
  - Screenshots: `evidence/ui-progress/screens/slice8-*`.
- **Not run:** a phone camera test (`capture` on real iOS/Android); the IndexedDB queue for unsent files (optional follow-up, not built).

### 2026-12-07 — Slice 9 History, Log work and Library (checkpoint)

- **History (`records.tsx`):**
  - Filter chips (Visits, Findings, Tire photos, Wheel parts) plus a More chip that opens a sheet (Diagnostics, Replacements, Odometer, and Minder on the CR-V). The chip shows the chosen kind. They replace the Record type select.
  - Search is a top-bar icon (`ChromeActions`; `PrimaryBar` now has `ChromeActionsSlot`).
  - One extended FAB: Log work, or "Add <kind>" for record kinds.
  - The wheel report link moved into Log work.
  - Timeline rows are flat, per frame 12: year label, then date, title and "DIY, 80,000 mi".
  - Trends is a collapsible row.
  - The car picker is a pill.
- **Log work (`planner.tsx` `Planner`):**
  - Done by is a `Segmented` control (Me / Shop / Dealer / Other).
  - Odometer starts empty, with "Last N mi, date" beneath.
  - Minder code and Notes sit behind "Add details".
  - A "Shop wheel and brake report" `LinkRow`.
  - Save is in the bottom bar.
  - Removed the line "Add photos and receipts after saving".
- **Library (`LibraryView`):**
  - A search field and category chips (All, Cabin, Under hood, Wheels, Underbody, Final checks, Specifications) replace the select.
  - Rows open `GuideDialog`, which moved from `journey.tsx` to `planner.tsx`. It is full screen on phones and has an optional "Add to service" action.
- **Cost UI removed (stored values kept):**
  - Inventory's Expenses tab and its totals;
  - the Amount field;
  - the amounts on entry rows;
  - the Service costs trend.
- **Ran:**
  - tsc clean; eslint 0 errors on records, planner, journey, trends, history-visit and garage.
  - Fast tests 100/100.
  - Read-only Chromium on :8030 (all non-GET aborted, 0 blocked, 0 page errors) at 390 px light and dark: History visits, search, More sheet, Odometer filter, Log work, Library list, guide dialog and Specifications. Saved to `evidence/ui-progress/screens/slice9-*`.
  - E2E specs (`crv-cvt`, `crv-differential`, `maintenance-visuals`) updated for "Search guides" and the dialog Close, but not run (they write plans; the stack holds the owner's drafts).
- **Not done in Slice 9:** the visit view's top bar was not re-checked; Inventory and Settings restyle (§4.10) is separate.

### 2026-12-07 — Slice 9b manual pages (done, without the cited-line highlight)

- **Tooling:** pdfjs-dist 5.7.284 lives in `~/.local/share/homebase-garage-tools/pdfjs/`, a tools folder like ffmpeg. It is not an app dependency, so the container needs no rebuild.
- **Rendering:** `scripts/render-manual-pages.mjs [doc …]` renders the cited ranges to WebP at 1400 px wide with pdf.js in the shared Chromium. Each page's text goes to `text.json`.
  - Pages rendered: Camry guide pp. 1–65; Camry owner's manual pp. 431–481 and 555–565; CR-V owner's manual pp. 567–656; Minder pp. 1–5. That is 222 pages, 26 MB.
  - Output is in gitignored `public/guide/local-manuals/pages/<doc>/`, for private use only.
- **Data (`src/content/manual-pages.ts`):** docs, offsets and ranges, plus:
  - `sectionCitation` parses research sections (T-OM, H-OM, H-SPEC printed pages);
  - `sourceCitation` maps schedule sources (T-GUIDE, T-OM, H-OM, H-MM; H-MM opens the Minder booklet p. 1).
- **UI (`src/ui/manual-page.tsx`):**
  - `SourceRow`: page thumbnail, manual name and "p. N". It appears in the Plan task sheet (frame 05), in `GuideManual` (guide dialogs and the record-only and legacy steps) and in the step spec sheet.
  - `ManualViewer`: full screen (frame 13), with ✕, the manual name and an open-PDF link at the local PDF `#page=`. Double-tap toggles 2× and native pinch is allowed. The bottom bar has Previous, "p. N" and Next within the rendered ranges.
  - Back closes the viewer. A page missing on this device falls back to the PDF link.
- **Ran:**
  - `tests/manual-pages.test.ts` 3/3: citation parsing; every OM citation and field-guide page is rendered; rendered page text carries its printed number for at least 90 % of each manual's pages, which checks the offsets.
  - Fast tests 103/103; tsc clean; eslint clean.
  - Read-only Chromium (0 writes, 0 page errors), light and dark: Library guide → source row → viewer → next page → Back; Plan task sheet source row. Saved to `evidence/ui-progress/screens/slice9b-*`.
- **Not done:** the cited-line highlight (text positions are available from pdf.js; matching research items to page text is still to do); offline caching of page images by a service worker.
- **Noticed for later:** some `ProcedureDetails` copy in guide dialogs still has old wording such as "Park securely and use verified lift or shop for inaccessible surfaces". This is an editorial pass for the guide content.

### 2026-12-07 — Slice 10 polish (motion and restyle done; owner evaluation pending)

- **Motion (`src/ui/motion.ts`, CSS in `src/app/print.css`):** `withTransition` wraps updates in `document.startViewTransition` with `flushSync`, as progressive enhancement.
  - Screen changes fade (`navigate`, and popstate when the screen, session or visit changes; sheets closing do not animate).
  - Step Next and Previous slide forward or back: 150 ms out, 210 ms in.
  - Reduced motion crossfades.
  - The top bar (`garage-top`) and bottom slot (`garage-bottom`) have their own transition names, so they stay put.
  - There was no ring pulse in the code to change.
- **Settings (§4.10):**
  - Appearance is a `Segmented` control (Light / Dark / System).
  - Every group is a collapsible row with a summary: Odometer and identification ("80,020 mi, LE"), Tires and wheels, Service parts and fluids, Garage equipment ("16 items, shared by both cars"), Export.
  - Equipment items are collapsible rows (quantity, details, condition).
  - The Expense CSV button is removed (no cost UI). The page went from about 8,000 px to one screen.
- **Inventory:** a Stock / Shopping `Segmented` control and one extended FAB ("Add stock" / "Add to shopping list"). The page action is removed.
- **Ran:**
  - tsc clean; eslint 0 errors.
  - Fast tests 103/103.
  - Read-only Chromium, motion with and without reduced motion: tab switch, Back, and step Next → Review in the owner's Camry draft with writes aborted (1 blocked). `startViewTransition` was present and there were 0 page errors.
  - Settings and Inventory screenshots saved to `evidence/ui-progress/screens/slice10-*`.
  - Owner drafts unchanged: Camry 21/20, CR-V 10/8.
  - https://garage.home.arpa returns 200.
- **Owner time still needed (Slice 10 evaluation):** rerun the Slice 0 timed tasks, the cold-start retest two or more weeks later, and raw TLX on the longest walkthrough.
- **Next (owner request, 2026-12-07):** review the whole site, research ideas, make new mockups, and have an agent challenge them.

### 2026-12-07 — Design round 2 (in progress)

- **Tour:** read-only Chromium tour of 18 screens (both owner drafts open, writes aborted), plus a critique agent's review of the tour and `evidence/ui-progress/screens/`.
- **Mockup kit:** the helpers moved from `docs/ui-mockups/build.mjs` to `kit.mjs`. Round 1 still renders the same 14 frames.
- **Round-2 frames:** `docs/ui-mockups/round2.mjs` renders 10 frames to `renders-r2/` (gitignored).
  - Odometer and Minder sheet with code chips.
  - Plan grouped by car state (lift once).
  - A service run at the raise, with phase strip and per-job label.
  - Zone checks: one screen of thumbnails with results.
  - A Review that names what is left.
  - Visit as photo journal.
  - Compare one tire over time.
  - Repeat photo with the last one as a guide.
  - Library with thumbnails.
  - Three-tap Log work.
  - Research: `reports/Fresh UX patterns for Garage.md` (23 patterns with sources).
  - A challenger agent reviewed the first draft. Every frame was revised; the ghost-overlay camera was dropped, and plan-by-state was replaced by a run-order steps sheet, because the car's state belongs to each step, not each task.
  - Two frames were added from the research: a timer pill for real waits, and a Home attention card.
  - Final set: 11 frames. Rationale, challenge outcome and build order are in `docs/ui-mockups/ROUND-2.md`.
  - **Recommended next build:** the service run in lift-once order (per-step car-state tag, run-order sheet, run titled by the service), then the Odometer and Minder chip sheet, then Log work.
  - **Owner decision needed:** whether Finish saves unvisited tire positions as "not inspected" (and leaves them due), instead of blocking.
- **Found in real data:** six finished "Tires and wheels" visits dated Dec 6 in the Camry history (`ce29687a`, `fdb1e97f`, `3ca5bb70`, `d19a21dc`, `b0c318b2`, `ea364910`).
  - They were written by `tests/garage.spec.ts` (the "Corrected tire service note." text) when it was run against the stack, not a disposable database.
  - They are left in place for the owner to decide; not deleted.
- **Found in content:** the Camry fluid-check steps still say "Park on level ground" (the owner's no-obvious-reminders rule). This needs an editorial pass through the integrate scripts, with no hand edits to generated JSON.

### 2026-12-07 — Finish anytime, Cancel at the top right (owner request)

- **Owner:** "I should be allowed to finish a job even if not everything has been checked. Also, there should be an easy way to cancel in the top right."
- **Finish** (`closeOpenTasks` in `src/domain/walkthrough.ts`, used by `src/ui/session.tsx`): Finish is never disabled by open work. Each open task closes as follows:
  - Work that can be marked done is done, filed as recorded (unchanged).
  - An inspection with some positions saved keeps them. The rest are saved as not inspected, with the condition computed by the same rules the server checks, and the task is skipped, so it stays due.
  - Anything else (untouched tire or wheel work, an unfinished rotation) is deferred and stays due. No positions are invented.
  - The server's existing gates are unchanged and accept the result.
- **Review:** an amber row names each task Finish will leave unchecked and its unsaved positions, with a Continue button. Those positions are no longer repeated under "Not inspected".
- **Cancel:** a text button at the top right of an unfinished job, on Prepare, every step and the Review. "Discard draft" is removed from the Review menu and Prepare's Discard overflow is gone.
  - Without photos, the job goes at once with Undo ("Job canceled"). Undo restores the job and returns to it.
  - With photos, Cancel asks first ("Cancel this job? Its photo is deleted too." / Keep working / Cancel job), then deletes the photos and the draft.
  - `Confirm` gained a `dismiss` label.
- **Ran:**
  - `tests/finish-open.integration.ts`: 2/2, disposable `garage_finish_test`.
  - `tests/finish-cancel.integration.ts`: 2/2, rendered Chromium on :8030 with in-process API against disposable `garage_finishui_test`. Screens are in `evidence/ui-progress/screens/finish-cancel-*`.
  - Fast tests 103/103; tsc clean; eslint 0 errors.
  - Owner drafts unchanged: Camry 21/20, CR-V 10/8.
  - https://garage.home.arpa returns 200; the hot-reload stack serves the change.
- **Not run:** the E2E specs. They write plans, and the stack holds the owner's drafts.

### 2026-12-07 — Consequence copy (owner request)

- **Owner:** "Its photo will be deleted too" is awful. It should be "Any photos taken during this job will be deleted. This cannot be undone." Apply that style to other UI copy.
- **New rule:** added to `docs/EDITORIAL_STYLE_GUIDE.md` (Labels, controls and feedback): confirmations say what will happen in full future-tense sentences, name what is affected, and say whether it can be undone.
- **Rewritten:**
  - Cancel confirm: "Any photos taken during this job will be deleted. This cannot be undone." With documents: "Any photos and documents added during this job will be deleted. …" Buttons: Keep working / Cancel job.
  - Delete receipt: "This receipt will be deleted from the service record. This cannot be undone."
  - Delete record: "“X” will be deleted. This cannot be undone." The button is now Delete.
  - Defer sheet: "Any readings and notes you entered will be kept. This task will stay due."
  - Correction alert: "Saved PDF reports won’t include these corrections. Create a new PDF to include them."
  - Unsaved-change errors: "Your latest changes haven’t been saved yet. Check your connection and try again."
  - Server:
    - "This car already has a job in progress. Finish or cancel it first."
    - "This job changed on another device before it could be canceled. Reload it and try again."
    - "This job has photos, documents or a saved PDF report, so it can’t be canceled."
- **Cancel with a saved PDF** now stops before deleting any photos ("This job has a saved PDF report, so it can’t be canceled.").
- **Ran:**
  - `tests/review.integration.ts` 2/2. It was updated for Cancel, Undo returning to the job, and the attached-document confirm; its bridge now also routes media DELETE in-process.
  - `tests/finish-cancel.integration.ts` 2/2; tsc clean; eslint 0 errors.
- **Pre-existing failures found, not caused by this change:** `tests/planning.integration.ts` fails 3 of 17.
  - The tests still expect step IDs removed when steps were combined: `note-tires`, `oil-warm-off`, and partial oil-filter step sets.
  - `src/content/guided.ts` phase starts also still name `oil-warm-off` and `note-tires`, so those steps-sheet phase headings may not resolve.
  - Next: update both to the combined step IDs.
- **Unused file:** `src/ui/clear-session.tsx` (untracked) is no longer imported anywhere.

### 2026-12-07 — PDF reports only after Finish (owner request)

- **Owner:** "only generate a pdf after a job finishes", so an unfinished job can always be canceled.
- **Server** (`createReport`): refuses unfinished jobs with "Finish this job to create a PDF report." (409).
- **UI:** "PDF report" is removed from the in-progress Review menu. The PDF section shows only on finished records, as before. Cancel no longer needs a PDF check, and neither owner draft has a report.
- **Ran:**
  - `finish-open` 2/2: rejects on the draft, creates after Finish.
  - `review` 2/2: the draft menu has no PDF item.
  - `wheel-session` 2/2: PDF after Finish.
  - Fast tests 103/103; tsc clean; eslint 0 errors.
  - https://garage.home.arpa returns 200.

### 2026-12-07 — Finish defers what's left and writes the PDF (owner correction)

- **Owner:** "If a job is finished, automatically create a job PDF, even if not everything was done. If a job is finished with uncompleted items, they are marked as deferred." It must be a file stored on the server.
- **`closeOpenTasks`:** every task still open on Finish is now deferred, so it stays due.
  - This replaces the earlier version, which marked tasks that could be done without step results as done, and saved partly checked inspections as not inspected.
  - Saved readings and observations stay on the record, and nothing is invented.
- **`saveAndReport`** (`src/server/files.ts`, used by the session PUT route): a save with `finish` that finishes the job also calls `createReport` (photos included, detailed, no costs).
  - That writes the PDF to the server's media store (`put(id,'report')`) and a `reports` row.
  - A render failure is logged and leaves the job finished.
  - A report can still be created manually from the finished record, for example after a correction.
- **Review:** an amber block reads "Not finished. These will be marked deferred and stay due." It lists every open task, with any unsaved positions, and a Continue button. The Done list shows only tasks actually done.
- **Done screen:** has an "Open PDF report" button.
- **Ran:**
  - `finish-open` 2/2: all open tasks deferred, readings kept, PDF file written and served as `%PDF-`; a draft save writes no PDF.
  - `finish-cancel` 2/2 (rendered); `review` 2/2.
  - Fast tests 103/103; tsc clean; eslint 0 errors.
- **Known stale:** `tests/planning.integration.ts`, 3 failures from before this change (old step IDs). Its partly guided oil-filter case also assumed auto-done on Finish and needs updating to deferred.
- **Next (owner request):** model the PDF on a dealership-style service report (research running).

### 2026-12-07 — Dealer-style job PDF

- **Owner:**
  - Wanted the PDF to be a dealership-style summary of the main tasks, not every check.
  - Supplied their own dealer reports as the bar to match or beat ("just as good if not better", style and presentation): a Toyota paper multipoint inspection and a Honda Tekion MPVI. The file is `SCAN0000.PDF`; it holds personal data and is now gitignored.
  - Asked for:
    - the Toyota top-down car diagram;
    - the Toyota tapered pad gauge, in solid bands with a yellow watch band from common guidance;
    - pressure shown as "x of y psi" (placard);
    - no important information in tiny text;
    - nothing the owner didn't check.
- **Research:** `reports/Dealership style service report.md`.
- **`src/server/report.ts` rewrite.** It lists only what the job covered, one row per main task or wheel corner. Sections in order:
  - **Header:** vehicle, date and mileage large; Minder code or Toyota schedule; performer.
  - **Work performed:** lettered lines. Specs are labeled "Spec:"; wheel torque is shown with lbf·ft.
  - **Multi-point inspection counts:** one per inspection task, each with an icon and a word.
  - **Needs attention:** Action required, then Monitor, each with its note and "Next:" line.
  - **Tires and brakes:**
    - A top-down car. Each wheel is shaded by the worst result at that corner, including other inspections such as the brake hose and CV boot.
    - A panel per corner: tread, "found → set of placard" psi, pads, and any findings at that wheel.
    - A plain legend at 9 pt.
    - Front and rear pad wedges with solid bands, each wheel's thinner pad marked, and the factory minimum as a dashed tick.
    - If the car doesn't fit on the current page, the area grid fills that page first.
  - **Area grid:** Brakes / Under hood / Under vehicle / Interior and exterior. Each row shows the status word or measured value and four status icons (check / triangle / X / dash) drawn as shapes, so it reads in grayscale.
  - **Deferred, still due**, Notes, a three-column photo grid with captions, and a footer.
- **Domain:**
  - `padNewThickness` (T-PADS-SPEC-1/4, H-PADS-SPEC-1/3): a domain test checks the values against `research/automotive/specifications/specifications.json`.
  - `padWearBands`: watch at 6 mm, replace at 3 mm. These are the owner's Toyota sheet bands and match Haynes/RAC guidance. They are guidance only; a pad's condition is still set by `padWearLimit`.
  - `reportRows` rows carry the raw `note`.
- **Fixtures:**
  - `tests/sample.ts` was rebuilt on current step IDs; the old fixture rendered everything as "Not inspected".
  - `evidence/sample-multipoint-inspection.pdf` was regenerated.
- **Reviews:** a challenger agent and a "knows nothing about cars" reader agent reviewed the draft. Fixes made from their reviews:
  - The urgent item was buried on page 2.
  - The right-rear card showed Acceptable over a brake-hose finding.
  - The counts didn't add up.
  - Deferred items were counted as not inspected.
  - Spec and action wording was ambiguous.
  - "Stays due" repeated under every deferred item.
  - Captions were system labels.
- **Ran:** fast tests 104/104; tsc clean; eslint clean on the changed files; `finish-open` 2/2, `finish-cancel` 2/2, `review` 2/2. Rendered the sample and a 4-photo variant and reviewed them visually. https://garage.home.arpa returns 200; the owner's drafts are unchanged (rev 21 and 10).
- **Wording pass** (owner: "too verbose … like 'new' on the brake pad wedge"; copy-editor agent review):
  - Removed the tire and pad explanation legend.
  - Removed "Spec:" / "with filter", the "Next:" prefix, the "Needs attention" title, the A./B. lettering (it clashed with the Minder code), "Owner (DIY)", "still due", "new", "Factory", the grid's repeated status words, the "Other items" heading and "(finding)" in captions.
  - Pads now appear only on the wedges. Each marker shows the reading once ("5 mm"); "Left 7" / "Right 6" appear only when the two sides differ.
  - Photo captions name the part ("Brake hose, right rear").
  - Kept "x → y of placard psi" (owner request) and the corner-panel finding lines, which explain a non-green corner.
  - Ran: fast tests 104/104, `finish-open` 2/2.

## 2026-12-08 — Service run in lift-once order (ROUND-2 build order #1, mockups r2 02 and 03)

- **Content:** `scripts/integrate-guided.mjs` tags each checklist line on a raise or lower screen with the car's state (`ground`, `raise`, `raised`, `lower`). `guided-research.json` was regenerated; the only change is the new `state` field. The model accepts `state` as optional.
- **Run order (`src/domain/run-order.ts`, `liftOnce`, used by `journeySteps`):** applies when a service has two or more guided jobs, each with a tagged raise screen before a tagged lower screen. Otherwise the order is unchanged. Drafts saved before the tags existed keep their order and cursor.
  - **Lead job:** rotate; otherwise a job that raises the whole car; otherwise the first.
  - **One raise screen:** every job's ground lines (warm up, loosen nuts, inverter cap), then the lead's raise lines, then every job's raised lines (remove under covers). Saving it also saves the raise screens it absorbs (`covers`).
  - **Raised:** each job's raised screens, then the close-up halves of the other jobs' lower screens. Jobs that raised the whole car close up first.
  - **One lower screen:** the lead's own lower screen.
  - **Back on the ground:** the ground halves of the other jobs' lower screens ("Check the level", "Fill"), each job's remaining screens, then Finalize.
  - **Splitting a lower screen:** the raised half doesn't complete the step; the ground half does (`recordStep`, `split`).
- **UI:**
  - The run is titled by the service ("Minder B1 service"), with the car's state as the bar subtitle (On the ground / Raised / Lowered).
  - A multi-job run shows a green job label above the step title ("Rotate tires 2 of 6") instead of the overall counter.
  - Run-built screens show their own content, not the live guide.
  - The steps sheet groups a lift-once run by car state, one row per job, with the screen or step range under it.
  - The Home resume card and Next labels use the same labels.
- **Ran:**
  - fast tests 108/108, including the new `tests/run-order.test.ts`. It covers: one raise and one lower; every step key and every ground or raised line kept across three combinations; single-job and untagged drafts unchanged; covers and split saves.
  - tsc clean; eslint clean on the changed files (two existing `_old` warnings).
  - `tests/run-order.integration.ts` 2/2: rendered Chromium on :8030 with the in-process API against disposable `garage_runorder_test`. Screens: `evidence/ui-progress/screens/run-order-*`.
  - https://garage.home.arpa returns 200.
  - The owner's drafts are unchanged (CR-V rev 10, Camry rev 21) and keep their order.
- **Not covered:** a full drive-through of a rotation-led run, which needs the rotation plan saved before the raise. The rotation still saves through the lead's own `guide.from`.

## 2026-12-08 — Odometer and Minder sheet (ROUND-2 build order #2, mockup r2 01)

- **Sheet:** titled "Odometer and Minder" for the CR-V and "Odometer" for the Camry.
  - The odometer starts empty and shows thousands separators (53,412), with "Last 51,000 mi, Dec 3" beneath.
  - Oil life sits beside the odometer, with an inline %.
  - The Minder code is tapped, not typed. A and B are exclusive (tap again to clear); 1–7 toggle. Each chip says what it means. The resulting code shows beside the label, and an invalid code can no longer be entered.
  - The reading date field is gone; a reading is dated today.
  - Save is full width.
- **Photo of the display (optional):** migration `007_reading_media.sql` (additive) adds `reading_media`, linked to an odometer reading.
  - Uploads go to `POST vehicle/:vid/check-in/:readingId/photo` and are stored as WebP variants in the media folder.
  - `/api/file/:id/:variant` serves them, and they are included in the JSON export and the pg_dump/media backups.
  - The overview carries `readingPhotos`. Home shows the latest reading's photo as a thumbnail beside the reading line, opening the full image.
  - If only the photo upload fails, Save retries just the photo.
- **Shared:** `ReadingField` gains `grouped` (thousands separators) and `suffix`. The Review odometer now shows "80,020" (tour fix).
- **Ran:**
  - fast tests 108/108; tsc clean; eslint clean on the changed files (existing warnings only).
  - `tests/check-in-sheet.integration.ts` 2/2: rendered Chromium on :8030 with the in-process API against disposable `garage_checkin_test`. Screens: `evidence/ui-progress/screens/check-in-*`.
  - `review` 2/2.
  - `tests/garage.spec.ts` was updated to tap chips; it was not run (E2E specs stay off the stack).
  - Migration 007 was applied to the stack database. https://garage.home.arpa returns 200 and the overview includes `readingPhotos`. The owner's drafts are unchanged (rev 21 and 10).

## 2026-12-08 — Log work sheet (ROUND-2 build order #3, mockup r2 10)

- **Sheet:** Log work is now a sheet over Home or History; the full-page Planner form is gone. Home's Log work opens it in place.
  - **Due work:** what is due now, as checklist rows (`groupNeeds(...).doNow`, services first). The first four show.
  - **Other work** (with "+N due") reveals the rest and the task search.
  - **Fields:** a Date box that reads "Today" (`DateBox`, shared with the Review style) and the odometer, empty and grouped, with "Last 80,020 mi, Dec 6" beneath.
  - **Done by:** Me / Shop. Shop adds a "Shop name" field and, from History, the shop wheel and brake report link.
  - **Photo** (several, sent to the record's first task as service photos) and **Note** chips.
  - **Save** names the count ("Save 2 tasks"). A retry after a failed photo upload sends only the remaining photos.
  - The tire positions for a logged rotation are kept.
  - History opens the saved record; Home just closes and refreshes needs.
- **Dropped from the old form:**
  - the Minder code field (the code is read in the Odometer and Minder sheet; needs never used a record's code);
  - the Dealer and Other options (Shop with a name covers them);
  - the native date field.
- **Also fixed:** a skipped view transition no longer logs an unhandled rejection (`src/ui/motion.ts`).
- **Ran:**
  - fast tests 108/108; tsc clean; eslint clean on the changed files.
  - `tests/log-work.integration.ts` 2/2: rendered Chromium on :8030 with the in-process API against disposable `garage_logwork_test`. It saves 2 tasks with an odometer, a photo and a note, and checks the finished record and its media. Screens: `evidence/ui-progress/screens/log-work-*`.
  - https://garage.home.arpa returns 200; the owner's drafts are unchanged (rev 21 and 10).

## 2026-12-08 — Log work sheet (ROUND-2 build order #3, mockup r2 10)

- **Opens as a sheet:** from Home ("Log work" no longer leaves Home) and from the History button. Saving from History opens the new visit; from Home the sheet closes and the plan refreshes.
- **Rows:** checklist rows of what is due now, services first; the first four show. "Other work" (with "+N due") shows the rest and the task search. Work picked through search appears as checked rows.
- **Fields:**
  - Date is a box reading "Today", with a native picker on tap (shared `DateBox`, extracted from Review).
  - The odometer is empty, grouped (80,250), with "Last 80,020 mi, Dec 6" beneath.
  - Me / Shop; Shop adds an optional shop name and the shop wheel and brake report link (History only).
- **Photo and Note chips:** photos are saved on the record's first task as service photos. If an upload fails, Save retries only the photos, without creating a second record.
- **Save** names the count ("Save 2 tasks").
- **Removed:** the CR-V Minder code text field (codes are recorded by the Odometer and Minder sheet; the needs engine does not read `work.code`), the four-way Me/Shop/Dealer/Other, and the Add details link.
- **Fix:** `withTransition` now catches the rejected promises of a skipped view transition; the dev log no longer shows "Transition was skipped" unhandled rejections.
- **Ran:**
  - fast tests 108/108; tsc clean; eslint clean on the changed files.
  - `tests/log-work.integration.ts` 2/2: rendered Chromium on :8030 with the in-process API against disposable `garage_logwork_test`. It checks the saved record, its tasks, odometer, note and one photo. Screens: `evidence/ui-progress/screens/log-work-*`.
  - `run-order` 2/2 after the transition fix.
  - https://garage.home.arpa returns 200; the owner's drafts are unchanged (rev 21 and 10).

## 2026-12-08 — Quick reference sheet (owner request: torque for lugs, drain plugs, etc.)

- **Library → Quick reference** opens a sheet for the selected car:
  - **Torque:** N·m with lbf·ft beneath. Camry: wheel nuts, oil drain plug, oil filter, transaxle plugs, spark plugs, coil bolts. CR-V: wheel nuts, oil drain bolt, oil filter, CVT drain and level-check, rear differential drain and filler, block coolant drain, brake bleed screws, spark plugs, coil bolts.
  - **Fluids and parts:** oil grade, oil with filter, the transmission, differential and coolant fluids, brake fluid (CR-V), CVT and differential change amounts, spark plug gap.
  - **Tires:** the owner's saved placard cold pressure, when saved.
  - The condition with a number (new washer, 3/4 turn, no impact wrench) sits under the label.
- **Data:** `scripts/integrate-quick-reference.mjs` picks the rows from `research/automotive/specifications` (verified against the ledger and sources) and writes `src/content/quick-reference.json`; `--check` verifies it. No value is entered by hand.
- **Ran:** fast tests including the new `tests/quick-reference.test.ts` (generation check; wheel nut and drain values); tsc and eslint clean. A read-only rendered check on :8030 (GET only) wrote `evidence/ui-progress/screens/quick-reference-*`. https://garage.home.arpa returns 200.
- **Torque in ft-lbs (owner: "can you use ft-lbs as the unit"):** torque reads "30 ft-lbs (40 N·m)" everywhere: quick reference, guided step text and spec tiles, the Library, the Prepare list, the rotation screen and the PDF.
  - `src/domain/units.ts` (`ftlb`, `torqueText`, `withTorque`) converts at content load (`guided.ts`, `wheels.ts`). The generated JSON and research keep the manufacturer's N·m; the conversion is whole numbers from 10 up, one decimal below.
  - A non-breaking space and hyphen keep "8.9 ft-lbs" on one line. `specReading` parses ft-lbs.
  - Finished records keep the text they were saved with.
  - Ran: fast tests 111/111 (`tests/quick-reference.test.ts` covers the conversion and the catalog text; `needs.test.ts` matches the new form). Read-only renders: `quick-reference-crv-390-light.png`, `torque-ftlbs-guide-390-light.png`. The sample PDF reads "Wheel nuts torqued to 80 ft-lbs (108 N·m)".
- **Round tick boxes (owner: "can we make the checkboxes round and a bit larger"):** step checklists (`step-aids.tsx`) draw a 28 px circle that fills with a check. Log work rows use 30 px CheckCircle / RadioButtonUnchecked. Every MUI `Checkbox` defaults to the round icons at 28 px through the theme. The detail text indent moved to 42 px to line up with the larger box.
  - Ran: `tsc` clean. eslint on the changed files shows only the two existing set-state-in-effect errors in `step-aids.tsx`. `run-order.integration.ts` 2/2 and `log-work.integration.ts` 2/2 on disposable DBs. Renders: `run-order-raise-390-light.png`, `log-work-camry-filled-390-light.png`.
- **Review to mockup r3 10 (queue item 1, 2026-12-08):**
  - Findings are listed first under "Monitor" (or "Needs service", or "Findings" when the list mixes both). Each finding shows a soft chip at the end of its row: `FindingChip` in `common.tsx`, plus a new `errorSoft` tone. The "Watch:" and "Repair:" prefixes are gone.
  - Unfinished work is a plain "Left to do" section with Continue on each task. The line "If you finish now, these will be deferred and stay due." replaces the amber block.
  - Order: Not inspected / Done / Deferred groups, odometer line with pencil, Minder reset, Photos, then "Note" (renamed from "Notes").
  - The Review options menu (the printable summary before Finish) is removed. The finished view keeps its printable summary.
  - Ran:
    - `tsc` clean.
    - Fast tests 111/111.
    - `review.integration.ts` 3/3. It was updated for the new heading, Note and the absent menu, and gained the test "review names unfinished work". It ran on the disposable `garage_review_test`.
  - Renders: `slice7-synthetic-review-*` and `review-left-to-do-390-{light,dark}.png`.
- **Step video clips in the app (owner: "can we please do this clips", 2026-12-08):** STEP-VIDEO-PLAN "Next" item 2.
  - On a guided step with clips, the lead photo shows "▶ Watch step 1:11" at the lower left. Tapping it plays the clip in the photo frame, with captions drawn above the controls (from the clip's VTT), pause and play, a scrubber, the elapsed and total time, and ✕ back to the photo. There's no autoplay; leaving the step stops the video.
  - A combined screen plays its sub-steps' clips one after another, as one timeline. A lift-once raise screen also plays the clips of the screens it covers.
  - A screen with clips but no reference photo gets a black 16:9 frame (`ClipFrame`).
  - If a clip file is missing, the button hides.
  - Mapping: `stepClips()` in `src/content/step-clips.ts` uses the same screen rule as `tests/step-clips.test.ts`. All 82 clips map to 33 screens.
  - Byte ranges were checked at https://garage.home.arpa: a ranged GET returns 206, `video/webm`.
  - Ran:
    - `tsc` clean; eslint clean on the new and changed files.
    - Fast tests 111/111.
    - New `tests/step-clip.integration.ts` 2/2 on the disposable `garage_clips_test`. It covers the Camry drain step (playback advances, pause, close, stop on Next, light and dark) and the Camry coolant bleed screen.
  - Renders: `step-clip-watch-390-light.png`, `step-clip-playing-390-{light,dark}.png`, `step-clip-bleed-390-light.png`.
  - **Not checked:** WebM playback on the owner's iPhone (Safari supports VP9/Opus WebM only on recent iOS). If it fails, the segment lists can render MP4 fallbacks.
- **Clip fixes (owner: "the clips dont work if there are multiple… navigating on the carousel doesnt stop that clip… there is no full screen", 2026-12-08):**
  - **Several clips:** a clip ending fires pause before ended, and a newer `load()` aborts the earlier `play()` (AbortError, also from the dev double effect). Both were read as the owner pausing, so the next clip never started. Playback intent now lives in a ref, and AbortError is ignored.
  - **Carousel:** moving to another photo closes the video and shows the chosen image. This covers dots, the desktop arrows (now above the player) and a sideways swipe on the video.
  - **Full screen:** a button beside the time. It puts the whole player in full screen, with its own captions and controls at a larger size, and tries a landscape lock. On iPhone, where only a video can go full screen, it uses the browser's own video full screen with its captions.
  - Ran: `tsc` and eslint clean; fast tests 111/111; `step-clip.integration.ts` 3/3. The new test plays the 4-clip "fit-filter" screen through to clip 4 without a tap, and checks full screen on and off, a dot closing the video, and a swipe closing it and showing the next image. Render: `step-clip-fullscreen-390-light.png`.
- **Clip fix 2 (owner: "it keeps playing the same clip each time", 2026-12-08):**
  - The player changed only its `<source>` child between clips. Safari keeps the first clip in that case. The clip now goes on the video's own `src`, still on one element, so the first tap's permission to play sound carries to the next clip.
  - The progress bar has a tick where each later clip begins.
  - The two "-parts" clips (what to buy) no longer play in the middle of "Refill" (Camry) or its CR-V screen. They belong with Prepare. 80 of 82 clips now play on step screens.
  - Ran:
    - `tsc` and eslint clean.
    - `step-clip.integration.ts` 3/3.
    - A probe walked the whole Camry oil change in Chromium, playing every screen's clips to the end at 16× speed. Each screen loaded its own clips in order: drain 1; filter 4; refill 2; close-up 3.
  - **Not run:** WebKit. The installed Playwright WebKit build doesn't match the Playwright version. The Safari cause is inferred from Safari's known behaviour, and the owner's phone is the check.
- **Watch step starts at the photo's part (owner: "ALL images start the video at the start of the clip… do i need to advance in the steps to see new clips?", 2026-12-08):**
  - Each photo's Watch step starts the clip for the part of the step that photo shows, and gives that part's length. Playing carries on through the rest of the step's clips, and the bar still spans the whole step.
  - Mapping: a photo's checklist line (`from`) points to its sub-step. A line spanning two sub-steps ends on the later one, which is the one its photos show. A gallery or research photo uses the sub-step it was filed under (`refSteps` in `maintenance-visuals.tsx`). Anything else starts at the first clip.
  - `scripts/integrate-guided.mjs` now writes `from` on each combined-screen checklist line: 248 lines. The regenerated `guided-research.json` is otherwise byte-identical, and `--check` passes. `model.ts` accepts the field.
  - Owner drafts snapshotted before this keep their old lines. Their screens get `from` through the live guide (`liveStep`), except merged and split run screens, which start at the first clip.
  - Ran:
    - `tsc` and eslint clean.
    - Fast tests 111/111.
    - `step-clip.integration.ts` 4/4. The new test walks all 19 photos of Camry "Drain the coolant": the five cover photos start the refit clip; the drain-cock and cap photos start the hose and drain clips.
- **Access from anywhere on the LAN or Tailscale (owner: "why does it 403… when i am not on my home network… no allowlists pls", 2026-12-08):**
  - The 403 came from nginx's allowlist (127/8 and 192.168.68.0/22). Tailscale clients connect from 100.x addresses, which the list didn't include. `docs/nginx.conf` no longer has allow/deny lines.
  - Checked on the host: nginx listens on 0.0.0.0:80/443, and there's no Tailscale Funnel or Serve. Router port forwarding can't be seen from here.
  - Root is needed for the live config and the CA key, so the owner runs `sudo bash ~/homebase-garage-access.sh`. It:
    - removes the allowlists from the garage and collection sites;
    - adds `DNS.19 = garage.home.arpa` to `/etc/ssl/homebase/renewal-san.cnf`;
    - re-signs `homebase-services.crt` for the existing key with the Homebase Private Root CA (365 days);
    - verifies the chain, the new name and the key match;
    - runs `nginx -t`, restoring all three files if it fails, then reloads;
    - checks both sites over HTTPS.
  - Backups are `*.bak.<stamp>`. Dry run on copies: the name edits and allowlist removal work, and the garage site then matches the repo's config.

- 2026-12-08 — Both Camry coolant playlists now use The Car Care Nut’s 2010 Prius video exclusively. The inverter drain step uses the alternate-drain inset at 3:37 alongside Toyota figure PR0296. The inset vehicle is unidentified. Verified the generated mapping, four clip tests, mobile Chromium playback on two coolant screens using disposable records, and the published video and caption bytes on the private Garage stack.

- 2026-12-08 — Reviewed step-video starts against decoded frames, source subtitles and captions timed to the edited clips. Added 102 distinct photo/checklist starts across 49 clips in all eight playlists. The player seeks inside the edited clip and marks the timeline. A checklist selection takes precedence when several actions reuse a photo. Unmatched selections offer the full step. Focused checks included six content tests, four Chromium playback tests, a phone/desktop checklist replay against disposable records, TypeScript and a read-only private HTTPS health check.

- 2026-12-08 — Mobile step videos use the browser’s WebVTT captions for inline and fullscreen playback. Verified an active native caption track and no app caption overlay in touch-emulated Chromium in light and dark mode. TypeScript passed and the private HTTPS readiness check returned healthy. Physical iPhone playback was not tested.
- **Step text from the clip captions (Codex started this, owner: "look at the captions and maybe make the substep and step text better", finished 2026-12-08):**
  - Codex reworded clip-backed lines in `scripts/integrate-guided.mjs` and regenerated:
    - Camry engine coolant and inverter: screen titles, drain and cap location, bleed cues ("Look for swirling coolant…");
    - both oil filters: gasket check;
    - CR-V differential: fill plug;
    - CR-V CVT: magnet on a light rag;
    - Camry transaxle: "Follow the axle…";
    - CR-V coolant: drain tab and outlet.
  - Checked against the sources: no numbers changed. The added locations match the research or checked references: the inverter drain at the lower radiator (T-INVERTER-COOLANT); the engine radiator cap "low in front of the inverter tank" (supplied Camry Hybrid frame PV1066); the taller inverter tank, already in the guide.
  - Removed four "With the car level…" openers under the no-reminders rule: one added by Codex and three older Camry coolant and inverter fill lines. The CR-V differential and CVT level lines stay, because the level check needs a level car.
  - "Lower the car and fill …" still splits to "Fill …" in lift-once (`splitLabel`).
  - Ran:
    - `integrate-guided.mjs --check` in sync.
    - `tsc` clean. eslint: no new findings; the 2 old `step-aids.tsx` errors remain.
    - Fast tests 114/114.
    - `step-clip.integration.ts` 4/4 and `run-order.integration.ts` 2/2.
    - Codex's preview of the 8 reworded lines rendered at 390 and 1200 px. The cut-off inverter text was the expand animation caught mid-way; it shows in full after 700 ms.
  - Codex's temporary `tests/.coolant-copy-preview.ts` and its `/tmp` renders were removed.

### Camry brake-fluid video guide, 2026-12-08

The six chapters follow The Car Care Nut’s footage and captions. All 16 substeps have a playback cue. The guide identifies the 2013 Corolla demonstration and the separate hybrid discussion at 11:04. TypeScript and 26 guided-content and clip tests passed. A targeted browser check exercised seeking on desktop and mobile and the native caption track. Read-only HTTPS checks matched all six hosted clips and six caption files to the local assets.

### Appearance on reload, 2026-12-08

Garage applies the saved appearance before the page paints using the existing garage.theme preference. Chromium checks on the private site held the app scripts during reload and verified the body background before and after hydration for saved dark, saved light, system dark, and a first visit in system light.

### Camry brake-fluid clip recut, 2026-12-08

Reviewed decoded frames and timed captions from The Car Care Nut’s original video. The six clips now have 21 stops. The pump assembly includes the lid, tip and final hose connections. The wheel chapter jumps to hose attachment, wrench use, pumping, hose removal, tightening, wiping and cap replacement. The guide identifies the reservoir refill, hybrid precautions and final checks as spoken instructions where the action is off camera.

All 26 guided-content and clip tests passed. The targeted Chromium check passed at mobile and desktop widths, including the native mobile caption track and the wheel clip’s cap refit cue. Read-only HTTPS checks matched each hosted video and caption file to the verified local cut.

### CR-V brake fluid and Garage cancellation, 2026-12-08

- The CR-V brake-fluid task now opens a guided exchange. Five clips and 16 playback stops follow Spencer’s Garage’s 2017 CR-V footage. Honda’s 2021 AWD service record supplies the wheel order, submerged hose setup, clean strainer installation and tightening specifications. The pedal action and final pedal and leak checks stay off camera. The guide includes those checks in writing.
- Garage puts Cancel beside Resume. Unattached drafts offer Undo. Canceling a draft with photos or documents requires confirmation. The server checks the saved revision and confirmed attachment set before deleting.
- Removed Share from the finished-visit mockup and build queue at the owner’s request.

TypeScript and 27 guide and clip tests passed. A combined CR-V oil and brake service checked in code raised and lowered once. Chromium with disposable records verified CR-V playback seeking and native mobile captions, the Garage cancellation layout, Undo, attachment confirmation and stale-data protection. Read-only HTTPS checks verified the private app and all five clip and caption files.

### Finished visit and cancel request fix, 2026-12-10

- Finished visits now use the same inspection summary as new PDFs. The recap opens after Finish and when reopening a guided visit. It shows findings and linked photos, corner readings, completed work and deferred work that stays due. The full service record remains accessible from the recap. Verified TypeScript, PDF rendering, the private HTTPS app and a 390 px synthetic visit with a partial tire inspection and finding photo.
- Cancel accepts an empty request stream from the Next.js HTTP adapter. Tested Garage Cancel with Undo and in-job attachment confirmation through an isolated Next.js server with disposable records. The private HTTPS health check returned 200.

### Finding labels and guided-service controls, 2026-12-10

- Inspections, finished visits and new PDFs use Acceptable, Monitor, Needs service and Not inspected. Choices start unset. Not applicable and evidence from non-itemized records remain distinct. Verified Chromium at 320 and 390 px, persisted gray when moving past an untouched inspection, and checked the rendered PDF and its extracted text.
- The service title opens the steps sheet. Pause and Review and finish are in that sheet. Guided steps show the car phase, Skip job, and a native camera with a saved-photo count beside the two-line Next button. Photo galleries use swipe and arrows. Donor and fitment notes remain available where they identify the part.
- Skip job keeps readings and notes and leaves the job due. Shared raise and lower steps still serve other work in the visit.

TypeScript, 11 focused content and PDF tests, three lift-order tests, two Finish and Cancel tests, two camera tests and six clip playback tests passed. Reviewed 390 px light and dark renders. The private HTTPS health check returned 200.

### Completed service edits, 2026-12-17

History opens saved steps for corrections. Save changes creates one audited revision. Cancel discards the edits. Tire and component identities, rotation moves, original photo evidence and generated PDFs stay tied to the original visit. Imported visits keep their existing correction controls.

TypeScript and eight focused checks passed, including two disposable Chromium flows for guided and manually logged visits, cancellation, concurrent edits and report preservation. Reviewed mobile light and desktop dark layouts. Verified private HTTPS readiness and opened the CR-V step list with browser writes blocked. Its latest service matched the original database fingerprint.

### Service photo gallery, 2026-12-17

The walkthrough camera saves photos to the visit without prompting for a step. Review and completed records show all photos, an Unassigned filter, search by job, step or position, and single or batch assignment. Assignments use the visit’s recorded tire and component identities. The original photo context and saved PDF snapshots are retained. A stale or invalid selection rolls back the batch.

Checked the gallery with disposable records at 390 px and 1200 px in Chromium, including a four-job visit, upload retry, captions, Undo, batch assignment in Review and reassignment after completion. Reviewed mobile light and dark renders. Media, wheel and PDF checks passed. Read-only HTTPS checks verified the private gallery and readiness. The CR-V service fingerprint matched the original. Physical phone capture was simulated with a file.

### 17 December 2026 — Fewer repeated inputs

Tire inspections, combined wheel checks and guided rotation use the existing pressure target for explicit confirmation. The initial and adjusted values remain separate. Review resumes the selected unfinished job. Updated the walkthrough review with the next oil, under-hood and checklist trials.

TypeScript passed. Three disposable browser checks passed, including placard setup, cold and adjusted entries and resuming coolant from Review. Inspected standalone tire renders at 390 px. Combined wheel and rotation screens were type-checked only. Private readiness passed and the latest finished CR-V service fingerprint remained unchanged.

### Pressure setup belongs in vehicle Settings

Front and rear cold pressures are at the top of Tires and wheels. Removed pressure configuration from active inspections and shared wheel screens, including the session write endpoint. New visits use the saved values. Changing Settings preserves the targets and readings in existing inspections. Disposable setup tests and 390 px Chromium checks covered saving the car settings, starting a visit and confirming the measured pressure. The private readiness check and read-only CR-V fingerprint matched.

### Visual studies

Three local oil-filter screen studies share checkmarks, step details and reference photos. Reviewed the light and dark renders. Chromium verified identical 390 px panel geometry, phone-width switching, video playback, gallery images, tool list and checklist interaction. Navigation, camera and note recording are outside this isolated preview. No live changes.

Added a private, isolated [control grouping comparison](https://garage.home.arpa/design-preview/grouping.html). Verified the job-menu Skip preview, phone switching at 340 and 390 CSS pixels, and linked scrolling in desktop renders. Service screens and records unchanged.

### 2026-12-17 — Service exit and footer study

Save and quit flushes draft changes before returning to Garage. Pending uploads disable the action. Cancel remains on Garage with Undo and attachment protection. Disposable browser checks covered immediate quit with a reading, resuming the same wheel, cancellation and Undo, attachment protection and failed upload retry. Reviewed the resumed wheel and failed upload states at phone width. Private readiness and the last finished CR-V session fingerprint were checked read-only.

The [shared footer](https://garage.home.arpa/design-preview/oil.html) is a separate visual study. Reviewed light and dark at 390 px and checked camera centering at 340, 390 and 430 px. Navigation is simulated. Physical use with gloves remains untested.

Garage now labels the draft action “Cancel job”. Removed forced title breaks and balanced wrapping from the service studies. Reviewed the 390 px home card and oil preview. Three disposable browser tests passed for cancellation, attachment protection and immediate resume.

### 2026-12-17 — Torque display and corner comparison

Guided torque, quick reference, wrench settings and recorded values display ft-lbs. Original torque units remain in storage. Inline readings have 8 px more space on the right. TypeScript and the disposable record-fields test passed. Of 64 guide, needs and reference tests, 63 passed. The Camry pads-front task lacks a phase definition for the long-guide section test. No mechanical steps were changed.

[Corner comparison](https://garage.home.arpa/design-preview/corners.html) uses neutral surfaces and blue accents. Compared square, soft and round panels and controls at 340, 390 and 430 px and captured both desktop themes. Color and corner choices remain preview-only.

### 2026-12-17 — Interactive Soft study

[Open the isolated CR-V study](https://garage.home.arpa/design-preview/oil.html). Soft is the default. The preview starts on screen 4 of the six oil guide screens with two sample checks. Regenerate the local reference data with `node --import tsx scripts/preview-oil.ts`. Saved jobs are never loaded or changed. Captured preview photos live in the tab only. Save and quit and Skip show previews, and Review shows counts only.

Chromium passed Back and Next through six screens, open rows and scroll restoration, photo selection and in-memory gallery, media switching, kit lists, and footer alignment at 340×660, 390×844 and 430×932. Played chapter video at 390 px. Reviewed both themes and rechecked the corner comparison. No physical phone or glove test. Private readiness returned OK.

Soft preview substeps now animate in both directions. Checked intermediate and collapsed heights, footer clearance, zero-check completion and reopening at 340, 390 and 430 px. Review confirms the job as a whole and preserves individual checks. No live completion changes.

### Per-job review study

The isolated Soft preview now uses a two-job CR-V plan. Each job has its own Review in the header menu and at the last step. Completing a job leaves checkbox states untouched. Come back later preserves the current step, and Skip keeps the job distinct from paused work. Chromium at 340, 390 and 430 px verified both reviews, returning to the open row, completion without checks, skipping, reopening and final job statuses. No live session or record behavior changed.

Job Review now has an optional checkbox per guide screen. Tested zero-check completion, independence from substeps, retention across job switches and isolation between jobs at 340, 390 and 430 px. Reviewed the rendered dialog and verified the direct #review link. Preview state lasts until reload.

Removed the visible checklist caption from job Review. Verified the completion action remains enabled with no checks.

Review preview now closes from the top-right × or the backdrop. Verified dismissal, retained checkmarks and unchanged job status at 340, 390 and 430 px.

Removed the Next tint in the Soft preview. Confirmed matching button backgrounds in both themes and refreshed the comparison images.

Review now names the next destination directly on the secondary button. Verified switching, resuming with checks intact and returning to the plan after the other job is done.

### 2026-12-17 — Explicit service decisions and job notes

The live Review and finish shortcut opens all jobs with unresolved work first. A job can be complete, skipped, deferred or incomplete. Only completed jobs receive credit. The Finish API requires explicit decisions, independent of navigation, and checks them against the tasks and inspection evidence. Existing finished records and historical entry are unchanged. Each job has its own optional note, included in the finished summary, history, PDF and history CSV. Review checkboxes are temporary memory aids.

The [job study](https://garage.home.arpa/design-preview/oil.html#review) and [service review study](https://garage.home.arpa/design-preview/oil.html#service) illustrate the two-job flow. The Soft design and automatic transition between individual job reviews remain in the preview.

Verified the rendered phone dialogs and ran targeted disposable tests for the explicit finish rule, changing a skipped oil change to complete with no checks, per-job notes, independent service notes, optional incomplete notes, incomplete observations, review shortcuts, PDF creation, CSV output, Save and quit, cancellation and Undo. The preview passed three phone widths. TypeScript passed. Read-only private readiness returned OK and the latest finished CR-V session fingerprint matched. No full release audit.

Updated the service UX plan and walkthrough to separate the selected Soft design, live review behavior, historical evidence and remaining tests. Verified the local document links and private preview URLs. Next up is the rotation confirmation test.

### 2026-12-17 — Working guide and job review

Applied the Soft design to the working guide. Blue accents and neutral surfaces use the shared light and dark themes. The footer keeps the camera centered. Stable checklist colors, saved expansion, per-step scroll and paused job positions support interruptions. Rotation confirmations are separate from navigation. Setup lives in vehicle settings and the optional practice flow is in Prepare. Updated the lowering, Camry cabin filter and repeated CVT instructions using the existing guide data.

The last action opens job review, including separate decisions for jobs that share a final reading. Review includes concerns from merged screens and optional issue tracking. Correcting one job note leaves other notes intact. See [the walkthrough](SERVICE-UX-WALKTHROUGH.md#verification-notes) for examples.

Verified TypeScript, generated guide consistency, 29 targeted unit and report checks, three focused planning and wheel integration checks and 12 disposable Chromium scenarios. Verified the generated PDF notes and history CSV. The private development stack picked up the changes via its bind mount. Read-only readiness and the original finished CR-V fingerprint matched. Physical handling, comprehension trials and the full release audit remain untested.

### 2026-12-17 — Shared service editor and History

The working guide and reopened services now share Workspace, step controls, JobReview and ServiceReview. Edits use the saved task sequence and work in memory until Save changes. Imported records retain their source corrections. The phone guide follows the Soft preview with segmented progress, quieter tools and parts, aligned checklist readings and a joined footer. The active and reopened examples under public/design-preview/live-*.png use disposable service data.

History shows dashboard photos from all check-ins. Visits show photos from the same vehicle and date with the mileage recorded at capture. This is a date match, not a reassignment. Removal uses a revision-checked archive and restore. Removed visits no longer count in active service history, planning or history CSV. Independent readings, stock movements, linked findings, files and prior service snapshots remain intact.

Completed service saves, logged past work, corrections, media changes and restores generate one current PDF. The prior PDF is retired after the new file and database row succeed. Draft saves do not generate reports. Existing services are updated on their next save.

Checked the private site over HTTPS with read-only requests. Chromium used isolated API handlers and disposable database and media stores. Verified phone layouts, guide navigation, correction and discard, stale saves, dashboard photos, remove and restore, PDF refresh on corrections and photo changes, draft and completed save behavior. No live service writes or data migrations.

### 2026-12-17 — Missing vehicle settings

Added a quiet contextual link for missing cold tire pressures, the CR-V sidewall arrow and the Camry oil build month. Links open the selected vehicle’s Settings section in a separate tab. Saving refreshes the job in place. Only empty targets on the same tire set can take a new setting in a draft. Existing targets, measured values and completed inspections remain intact.

Verified the 390 px tire inspection and Settings screens on the private site with a disposable API. The entered tread depth stayed on the same wheel, the saved pressure replaced the link, and the Camry link opened the build month field. TypeScript, 17 domain tests and three preparation tests passed. The live CR-V service fingerprint was unchanged.

### 2026-12-17 — iPhone home-screen icon

Added an opaque 180 × 180 PNG of the Garage mark at /apple-touch-icon.png and linked it in the site metadata. Verified the iPhone user-agent HTML and inspected the PNG served over the private HTTPS host. A physical iPhone was unavailable.

### 2026-12-17 — Footer and icon

The joined service footer uses the lighter surface through the bottom safe area with a fine top divider. Wide layouts also reserve the measured footer height. Updated the Garage SVG and opaque iPhone PNG to blue and versioned their links. Verified both assets and iPhone markup on the private host. Reviewed phone captures in light and dark themes. Both disposable oil and coolant browser checks passed.

### 2026-12-17 — Inline specifications

Checklist values and units now sit together on a blue background with 3 px corners. Reviewed the phone screenshots in light and dark themes. The disposable oil and filter browser check covered enlarged text, navigation and editing a saved visit.

### 2026-12-18 — RockAuto inventory

Inventory now accepts RockAuto status links and the order contact for a one-time lookup. The review lets the owner choose which shipped lines to add and where they belong. Shared tools have one stock record. Prep shows related stock and local product photos while preserving the existing fitment and specification checks. Order line IDs prevent replenishing consumed stock on another import.

Verified TypeScript, two disposable import tests, the phone preview and stock screens. Read-only checks of the private site matched the requested order against existing stock, including usage and the hashes of all local product pictures. No second import was needed.

### 2026-12-18 — Inventory by type, no shop options (Claude)

Owner decisions: the app never checks fit, grade or part number ("im smart enough to purchase compatible products"); no shop or dealer options for new work.

- Item form: Name, Type (Engine oil filter, Brake fluid … Other part, Other fluid, Supplies, Tool), Car (CR-V, Camry Hybrid, Both cars; "Not set" for unsorted imports), Quantity, Unit, Part number, Container size (fluids), Product link, Notes. A saved item changes car through the existing move route. Removed: the item-sheet Car picker, "Set as … for …", "Specification on product", "Use outside service". Supplies can be shared by both cars (`canShareStock` now allows everything but parts).
- Item sheet: Type, Car, On hand, Product page; Edit, Remove ("This item will be removed from inventory. This cannot be undone." Remove / Keep). Tabs Parts / Tools / Shopping list; groups Fluids, Parts, Supplies; empty states No parts, No tools, Nothing to buy. Shopping: Bought (a typed item goes straight to Parts), last used per item.
- Prepare (`src/domain/preparation.ts`): shelf items match by type alone (`stockKey`); status In stock / Low / Buy; `buy` puts unknown-amount needs on the shopping list with no quantity. Detail sheet lists shelf items and "Last used" (`lastUsed` in `src/domain/stock.ts`, from finished visits' `stockUsed`). No catalog part numbers or VIN checks on screen (data kept). `stockFitmentError` checks only that the type fits the item kind and car.
- Saved products (`setup.verifiedSupplies`) are no longer read or edited; data stays. Settings "Service parts and fluids" is now Camry "Build month" only. Guided step and record prefill use last used instead.
- Shop removal: Log work Done-by toggle, shop name and wheel-report link; Performed-by pickers in Review and History corrections; Plan "Shop" tag and area; `WheelReportEntry`. Past shop records stay readable; legacy `professional` sessions still render.
- Live data (owner-approved): Camry 090049 drain plug untyped (was drain plug washer). The shared ESI6 DOT 5.1 now counts for both cars by type.
- Checks: tsc clean; fast tests 157, 156 pass, 1 fail (brake pads phase test, brakes left for later). Updated tests: domain prep/fitment tests, wheels ft-lbs, guided lowering wording. copy-scan 0 to check. Rendered 390 px (Playwright text): Inventory list, item sheet, edit form, Type and Car menus. Prepare checked against live data with a read-only script. The dev server was stuck in a reload loop (32 rebuilds/30 s, no file changes); `docker restart garage-app-1` cleared it.

### 2026-12-18 — Minder code clears with finished work (Claude)

Owner: "if i finish a job, it stays … remove any applicable codes finished by the jobs completed". `remainingMinder` in `src/domain/needs.ts` drops each Minder item whose jobs are all done in finished visits dated on or after the reading; oil life is left out once A or B is done (not guessed). The stored observation is unchanged. Home card and Plan show the remaining code; an empty result shows nothing. New plans carry the remaining code. Test added in `tests/needs.test.ts`; fast tests 158, 157 pass, 1 fail (brakes). Live CR-V now reads B237 (rotation done since the Dec 15 reading of B1237).

### 2026-12-18 — Oil change guides in numbered manual style (Claude, awaiting owner check)

Owner: "anything that is a huge paragraph for substeps, i want numbered steps", in the style "Read the fluid level against MIN and MAX, leaving the cap closed." Both oil change guides (Camry oil-filter, CR-V oil and oil-filter) now give every line numbered substeps: one action per number in one sentence, manner or caution as a trailing clause, location notes unnumbered under the step they belong to. Line titles are unchanged, because the clip cues key on them. Source: `scripts/integrate-guided.mjs` (`drainList`, `torqueDrain`, `camryOilLists`, `crvOilLists`, raise/lower lists, screen-plan indexes); regenerated. The shared Camry raise/lower lists also change the coolant and inverter screens that use them whole. The Library preview (`src/ui/maintenance-visuals.tsx` `PreviewLines`) now shows each screen's lines and numbered substeps instead of the joined paragraph, for every guide with lines. Checks: integrate-guided --check, step-clips up to date (92), tsc, eslint (file), fast tests 158/157 (brakes fail), copy-scan weak hits are the intended location and trailing-clause patterns. Rendered at 390 px: the Library preview text. Next after approval: the remaining guides, then the app-wide wording pass.

### 2026-12-18 — Oil wording from the research; one raise and lower per car (Claude)

Owner: the numbered oil text read "like AI" with an empty feeling; research in `reports/Concrete wording for repair steps.md` (deep research, notes in `research_notes/Concrete wording for repair steps/`). Owner approved the drafted rewrite, plus: pre-fill the filter always, Camry Inspection Mode run 15 to 30 seconds, and (mid-change) "all raise and lower steps the same" per car across jobs.
- **Oil guides** (`scripts/integrate-guided.mjs`: `camryDrain`, `crvDrain`, `refitDrain`, `fitFilter`, `camryOilLists`, `crvOilLists`): verb first, one instruction per number, conditions first, no trailing -ing riders, one name per part, specs only as the line's spec chip. Facts checked first: Camry oil falls straight down (oil video 1 frames 2:38–2:56), CR-V stream arcs sideways (oil video 2, 4:06–4:13); sockets 10 mm (Camry under cover) and 14 mm (Camry plug) from both Camry videos, 17 mm (CR-V bolt) from both CR-V videos; first pours about 4.5 qt (Camry video 1) and about 3 1/4 qt (CR-V video 2), recorded in `ownerVideo`; filter torques 17.5 / 12 N·m and 3/4 turn, SST 09228-06502 and CR-V "more than 3 minutes" from the factory notes. The oil steps' paragraphs are now built from their lists. House-rule comment narrowed (trailing clause only holds a visible state).
- **Shared lifts** (`lifts`, `raiseGroups`, `lowerGroups`, `groupLines`, `groupChecklist`): one front raise and one lower per car, word for word in every lifting job; all-four jobs raise the front the same way, then the rear, and lower the rear first. Applied to Camry oil, engine coolant, inverter, rotation, transaxle; CR-V oil, oil-filter, rotation, brake fluid, CVT (inside its access-panel and close-up screens) and differential (which now lowers the car before the AWD check). Support step paragraphs (also used by the brake pad jobs, left as they are otherwise) are the same sentences.
- Renamed lines: cues in `src/content/step-clip-cues.json` (9 keys) and visit rules (`src/content/visit-rules.ts`: oil drain/refill/run patterns, oil-with-coolant order, transaxle/CVT/differential raise and lower lines via `raiseLine`/`lowerLine`; CVT close-up order) updated with them.
- Checks: integrate-guided --check; step-clips up to date (92); tsc clean; fast tests 157 pass, 1 fail (camry pads-front phases, the brakes, as before); copy-scan 0 to check (weak hits are the "Front support points:" notes). Rendered at 390 px: Camry oil Library preview text. Not run: Playwright specs (`tests/guidance.spec.ts`, `tests/crv-differential.spec.ts` already expected older text), guided screens of an open job (the owner's drafts were left alone). Independent wording review: see below.
- **Independent review applied** (fresh agent, report rules + garage-copy): hybrid power named as actions ("With your foot off the brake, press the power button twice. READY stays off." / "Press the brake pedal and shift to N.", same wording as the coolant maintenance-mode step; Inspection Mode start "Press the brake pedal and the power button…"; lowering "Press the brake pedal and shift to P."); one stand end state on both cars ("until the car rests on both stands", lowering "until the car lifts off both stands", CR-V lift warning matches the Camry's); rear lift split into "Jack up the rear" / "Put the rear on stands"; "Chock the rear wheels and shift to N"; filler cap "on top of the engine"; conditions and fallbacks on their own numbers (Techstream fallback, dipstick top-up); part names in full (drain plug/bolt items, drip-check headings, filter warning "gets hard to turn"); CR-V drain bolt "above" the lettering in both places; under cover refit as hold-then-fasten (CR-V reverse of removal); differential fill no longer lowers the car ahead of the shared lowering. Cues and visit rules follow the renamed lines. Not applied (need a photo or source first): visible features for the support points, oil filter direction, rear jack point wording, Camry power mode while lowering; the CVT's mid-job lower/raise sentences (owner-approved order) still say "lower the car" / "raise the car level" without the shared lines. Checks rerun: generator in sync, step-clips 92, tsc, fast tests 157/1 (brakes), copy-scan 0 to check.

## 2026-12-18 — Production and dev split; repo cleanup (Claude)

- Owner: "make a dev dockerfile that uses a different port, and keep this port, make it prod build"; "you can bind mount the videos and pictures".
- :8030 (garage.home.arpa) now runs the production build (`Dockerfile`, service `app`, image 422 MB) against `garage`. The gitignored `public/guide/local-guided`, `local-manuals`, `local-video` and `local-wheel` are bind-mounted read-only and kept out of the image by `.dockerignore`; Next reads `public/` at start, so restart `app` after adding files.
- Dev: `Dockerfile.dev`, compose profile `dev`, service `dev` on :8031 (`scripts/dev-local.sh`), `next dev` from the bind-mounted source, against `garage_dev` and the `garage_media_dev` volume. `scripts/dev-db.sh` copies production into both (dev-local runs it once when `garage_dev` is missing). `compose.dev.yaml` is retired; the Postgres loopback port 55432 moved into `compose.yaml` for `scripts/test-db.sh`.
- Verified read-only on https://garage.home.arpa: home and `/api/health/ready` 200, a guide photo and manual page 200, a clip `.webm`, `.vtt` and `.webp` 206 with the right types, a full source video 206. Dev :8031 home 200, a clip 206; `garage_dev` has both vehicles.
- Cleanup: the synthetic visit renderer `.w.mts` moved to `scripts/render-visit.mts` (default target :8031, output `test-results/visits`); the scratch `.gaps.mts` and `scripts/preview-oil.ts` were deleted; `__pycache__/` ignored.

## 2026-12-18 — Review board; first production backup (Claude)

- Five-member review board (product, mechanic, UX, editor, engineer) deliberated over all research: `reports/Review board report.md`, `reports/Review board highlights.md`, `reports/Review board transcript.md`. All signed; no dissent.
- Claude re-checked the top findings on `garage_dev`: planVisit returns null for the 19-job CR-V draft (a303a3d2…) and the liftOnce fallback (49 screens) drains the CVT before the raise and loosens wheel nuts first; the draft renders 12-04 text; needs ask for both CR-V air filters at 52,027 after the 51,000 replacement (Minder item 2 not reset); all four Camry visits are removed but their readings (80,020) still count; the Camry brake fluid guide says the level "can go below MIN", against T-BRAKE-FLUID.json:140.
- Owner approved the first backup: `bash scripts/backup.sh /mnt/homebase-drive/garage-backups/garage-2026-12-18T211926Z.tar.gz` (app stopped a few seconds). Checksums verify; 16 tables, 8 service sessions; media volume holds one report file and no owner photos yet. Not yet done: nightly schedule, live (no-stop) dump, restore drill, weekly copy of the private caches.
- `scripts/render-visit.mts` template session now defaults to a303a3d2… (override with GARAGE_TEMPLATE); the old 6b740735… draft no longer exists.
- Nightly backups (owner: "set up nightly backups and test the restore"): `scripts/backup.sh` is now live (no app stop; DB dump first, then media). New `scripts/backup-nightly.sh` (keeps 30, mirrors private files with rsync, never deletes) runs from the user crontab at 03:30 UTC, logging to `/mnt/homebase-drive/garage-backups/nightly.log`; the backup folder is now mode 700. `scripts/restore.sh` no longer rebuilds an existing image and documents alternate ports; new `scripts/restore-drill.sh`.
- Verified: a live backup ran with the app's start time unchanged. Restore drill on 21:22Z backup: checksums OK, restored app ready 200 on :8039, all 16 tables match production row counts, media identical; drill project and volumes removed. CLAUDE.md now says to back up before each production deploy.

## 2026-12-18 — Visit organizer fixed for real visits (Claude; review board #2)

- Root cause (engineer's trace, confirmed): walkthroughSteps moves every wheel-corner step together, the hoses' Vehicle step (area-line) stays at the job's place, and groupJobs merged every job between them into one unorderable job. `groupJobs` now treats the corner steps as one wheel job and keys every other step by its procedure.
- `visit-plan.ts`: World `plug` (a drain is open until that job's next action; no lowering meanwhile); a job that takes the wheels off itself (CR-V brake bleed, new `wheelsAlone`) opens the wheels-off window for the wheel checks (`removes`, detected from the visit's own steps); sameAs readings leave their job's order and attach to the screen whose reading they copy; a hood screen led by a step without research takes a guide frame; screens carry `wheelsOff`.
- `visit-rules.ts`: fluids `afterFluids` drops brake; `camry:fluids`/`crv:fluids` read the brake level from the bleed's final check when a bleed is in the visit; CR-V bleed splits "Remove the wheels" ("Take the wheels off." from the step's research) off its first line, titled "Connect the bleed hose"; rigid brake lines go with the car raised when the wheels stay on; duplicate `keep:true` raise lines removed (transaxle, diff); `jobRule` merges `with` tables.
- `journey-steps.ts`: tire checks join their wheel screen whenever that screen is done with the wheels off; a fallback logs a console warning.
- Results on current content: the owner's 19 CR-V jobs 49 → 44 screens, 2 raises (the second is Honda's CVT recheck), one hood stop (belt, battery, coolant, washer), wheel checks while the bleed has the wheels off, no lowering with a drain open, nuts torqued before the CVT drive. Camry select-all and CR-V select-all now organize (100 and 93 screens). The CVT fill now happens on four stands (rule `car:'level'` always allowed it; owner decision 10 still open).
- The saved CR-V draft (a303a3d2…, Dec 4 content) still falls back: its CVT raise line predates the shared lift lines, so the only order would lower the car with the CVT drain open. Re-plan it with the owner's OK.
- Checks: tsc clean; fast suite 158 pass, 1 fail (parked camry pads-front); new test "real visits are organized, and in a physically sound order" builds visits through walkthroughSteps for the owner's job list, both select-alls and a Camry rotation visit; eslint clean on changed files. Rendered on dev :8031 with scripts/render-visit.mts (synthetic, writes blocked): Under the hood, Left front wheel, Remove the wheels, Connect the bleed hose; no page errors.

## 2026-12-19 — Fluid jobs on four stands, level (Claude)

- Owner: "i want stands for cvt. coolant, any fluids, really. best if the car is level."
- `integrate-guided.mjs`: new `raiseLevel` block (the four-stand lift under the `raise-support` key). Camry and CR-V oil changes, Camry engine and inverter coolant and the CR-V coolant drain-and-fill now raise all four (`lift:'all'`) and lower with the rear first. The coolant fills and bleeds happen on the stands; the car comes down only for the cold level (Camry engine coolant, CR-V coolant) and at the end (inverter). CR-V coolant gains its own Raise and Lower screens and loses "if you raise the front…" and "If you raised the front, lower the car now." The CR-V CVT fill no longer lowers the car ("Lower the car." and "Raise the car level onto the four stands again." removed from the fill and level lines).
- `visit-rules.ts`: the oil-with-coolant order no longer moves lines (the bleed is the oil leak run, on the stands); the CVT fill and the CR-V coolant drain, fill, bleed and leak check need the car on all four (`car:'all'`); the cold coolant level stays `level`. The diff's AWD-warning screen is titled "Check that the AWD warning is off" (it was "Raise level").
- The car still comes down for the CVT pump drive, Honda's AWD check, wheel torque, the dipstick and the cold coolant level.
- Clips: step-clips.json 92 → 95; cut the new Camry coolant/inverter lower-car clips, the shortened refit-undercover clips and the CR-V coolant leak-check clip.
- Checks: integrate-guided --check; step-clips --check (95); tsc clean; fast suite 158 pass, 1 fail (parked camry pads-front). Tests updated: Camry coolant order, lowering lines (rear first for every lifted job), the Camry oil+coolant visit (fills before lowering), the CR-V coolant guide shape, the CR-V 30k visit (every fill on four stands; the engine never runs with the CVT empty). copy-scan: 0 to check (weak hits are the shared jack-point notes). Rendered on dev at 390 px: CR-V coolant Raise and Lower screens, Camry oil+coolant Bleed; no page errors.

## 2026-12-20 — UI council; Mara's systems changes M1–M8 built (Claude)

- Owner asked for a three-member UI council (Mara: design systems, Theo: field work, Ines: usability research) with marked-up screenshots and mockups. Report and transcript: `reports/UI council report.md`, `reports/UI council transcript.md`. Pages and pictures are in gitignored `reports/UI council/`. Mara's first version is kept in `first-iteration/`. Theo's and Ines's pages were redone so every "after" picture is the real app edited in the browser (each page lists any placeholder values).
- Owner: "i want allof systems implemented (the first iteration)". The visit name is the Minder code still left (owner: "b237").
- Built on worktree `garage-mara` (dev server :8032, DB `garage_mara`), then copied into main:
  - M1, the visit record (`finished-visit.tsx`, `history-visit.tsx`, `visit-actions.tsx`): counts first, then findings, done, still due (one tires line when no corner was seen), photos with dashboard tiles, notes, next due (remaining Minder). The PDF and a ⋮ menu (edit, view every step, remove) are in the bar.
  - M2, tools (`tool-list.tsx`, new): Inventory > Tools is the one tool list, and Prepare reads and writes it (Check condition / Not in garage / Ready folded). Settings lost Garage equipment. `preparation.ts`: "vehicle lift" lines become floor jack, stands and chocks.
  - M3: an empty History is a start point ("Add your past service", Log past service).
  - M4: "N still due" on Home and History rows.
  - M5: the open visit is named by the remaining code (`draftTitle(session, needs.minder)`). `bundleTitle` is "Minder X service". Plan lines are lowercase after the first job. Buttons read "Start service" / "Resume service". Library chips use the Plan's area names. Chip rows fade at the edge. Add more's border is grey again (a key-order bug had made it black).
  - M6: Library grouped by area, frequent jobs first, then other service work, then inspections. The CR-V's non-guided `engine-coolant` twin is hidden from the list only.
  - M7: Settings has a car group and a "Both cars" group, with Appearance last. A "CR-V ⌄" chip (`CarChip`) is in the bar on History, Settings and Inventory, and Inventory's select box is gone ("Both cars" stays in the chip's menu). Inventory's Add is a floating button.
  - M8: one disclosure control, `Disclosure` in `common.tsx` (a chevron row, plus a small variant). It replaces every `<details>` and MUI Accordion in the app. Dashboard photos leave the History list when a visit holds them.
- Production follow-up: Home read "Plan Minder B237 service service". `planLabel` no longer adds "service".
- Checks: tsc clean; eslint clean on touched files (step-aids/wheel-map errors are pre-existing); fast suite 158 pass, 1 fail (parked camry pads-front); copy-scan 0 hits on changed UI files. Rendered at 390 px on :8032 and :8031 (Home, Plan, Library, guide sheet, History, record light/dark, Inventory tools and car menu, Settings both cars) with no page errors; car switching checked by script.
- Deployed after backups `garage-pre-deploy-2026-12-20T062825Z` and `…T063202Z`; https://garage.home.arpa 200; production Home, History, Library and Settings render without errors.
- Found, not fixed (needs owner OK, writes production media): the production media volume has no RockAuto product thumbnails (23 `.thumb` files exist only in `private-media/`), so `/api/rockauto/photo/*` returns 500 on Parts and Tools. This predates today (from the 2026-12-18 split).

## 2026-12-20 — Theo's sections 1, 2, 5 and 6 built (Claude)

- Owner: "build 1,2,5,6" (field page, `reports/UI council/field.html`). Not built: 3 (job-end dialog), 4 (review summaries), 7 (ring colours), 8 (photos in the video frame).
- Section 1, car state and one count:
  - `visit-plan.ts`: entries carry the open drains (`World.plug` by fluid). Each planned screen gets `state` `{car, wheelsOff, drains}`, the state on reaching it, from the run order only.
  - `journey-steps.ts`: `carStateText` writes it in each car's drain names ("On four stands, wheels off, oil drain bolt out"; Camry "oil drain plug", "coolant drain cocks"). It is empty on the ground with nothing open.
  - `session.tsx` and `garage.tsx`: the bar shows the visit name (or the job name for a single job), the state line, one continuous line and "8 of 30" under Save and quit. In a visit, the job name is a small green label above the step title. "Job N of M", the per-job segments and "Step N of M" are gone.
- Section 2, Resume card: the state line (wrench icon), "Last done: …", then Next.
- Section 5, removing wheels:
  - `rotation.tsx` `WheelTaps`: tap a wheel on the car to mark it off, tap again to undo, with "2 of 4 off" above the map. `wheel-map.tsx`: the `done` corners are filled with a tick. The "Mark as removed" button is gone.
  - The bar stays the only primary ("Confirm 2 remaining removed", then Next). Install and torque keep their sequences.
- Section 6, Prepare (`journey.tsx`): Check, then Buy N, then Not in garage N. "Tools in garage N" and "Parts in stock N" fold, followed by add-to-shopping-list, If needed and Service details. Check rows keep the tick circle (tap = ready).
- Production media: copied the 23 RockAuto `.thumb` files from `private-media/` into the production volume (owner OK). Parts and Tools photos load with no errors.
- Checks: tsc clean; eslint clean on touched files; fast suite 159 pass, 1 fail (parked camry pads-front). New test: "each screen carries the car state it starts from…". `tests/finish-cancel.integration.ts` now looks for "n of 7"; the integration suite was not run (release milestone). copy-scan 0. Synthetic visits rendered with `scripts/render-visit.mts` (CR-V 7 jobs: air filter, wheels with taps, mount in dark, lower; Camry 5-job tire corner; single oil change; Home resume via a copy with done results). Prepare rendered on :8031.
- Deployed after backup `garage-pre-deploy-2026-12-20T134356Z`. https://garage.home.arpa 200. Production Home, Camry and Inventory render without errors, and a synthetic 3-job visit rendered read-only against :8030.

## 2026-12-20 — Prepare as a get-out list; purchased products in inventory (Claude)

- Prepare (owner: "show me what i need to get out … dont want stuff collapsed"): every tool open in groups shared with Inventory > Tools (`src/ui/tool-groups.ts`: Lifting, Hand tools, Draining and filling, Gauges and testers, Safety, Other tools), then Parts and supplies (rags, paper towels and brake cleaner go there), then If needed. Stock reads "20 in stock" / "5 qt in stock".
- Inventory products: optional `entry.product` {maker, model, serves[], primary[], photo, bought} (JSON column, no migration). `serves` names generic tool requirements or supply keys; `stockKeys`/`servesTool` match them in `preparation()`. One go-to product per tool (star in the tool sheet), shown with its photo on Prepare and Inventory rows. Product photos: POST `vehicle/:vid/entries/:id/photo` (thumb, hash in product.photo, served by the existing stock photo route); Add photo on every product. Maker and Model fields in the inventory form.
- Tool condition removed (owner: "i just have the tool"): no "Check condition", condition picker or calibration date; only a recorded torque range that misses the spec is flagged.
- Owner's purchases loaded into production from a private scratch script (not committed; fixed ids, re-runs skip existing): 37 items (tools, washer/gasket packs, FVP 0W-20 for the CR-V, Super Tech 0W-16 for the Camry, Rain-X washer fluid, gloves, microfiber towels), 28 photos. Photo sources: Craftsman/DeWalt/ANCEL image servers, Harbor Freight's coupon-site images (owner approved fetching), crops of the owner's screenshots. Kobalt photos cropped from the owner's Lowe's screenshots (product image only), all nine now with photos. Later additions: Lowe’s work light 2-pack (one pack, owner confirmed), scissors, clamp meter, wire strippers, VEVOR endoscope, Scott shop towels; 43 items in production. A product's `serves` also matches plain supply lines ("Washer fluid"); stock falls back to the container amount ("1 gal in stock").
- Checks: tsc clean; eslint clean on touched files; fast suite 162 pass, 1 fail (parked camry pads-front); new tests/products.test.ts (3 tests); copy-scan 0. Rendered Prepare (CR-V 7 jobs, Camry 3 jobs, light/dark) and Inventory > Tools with sheets on :8031, no errors.

## 2026-12-20 — VINs and plate, filter checks with every oil change, Prepare ticks and job tags (Claude)

- Vehicles: optional `plate` (Settings field, PDF facts row). Saved on production and dev: both VINs (read from the owner’s scanned dealer reports, check digits valid), the Camry plate and CR-V trim EX-L; the CR-V plate is not known yet. The values stay in the database only.
- Filter checks (owner: "every 3000 with oil … you dont need to specify if dusty roads"): `needs.ts` drops every driving-condition item (conditional or confirmed) for engine-filter, cabin-filter, air-check and cabin-check; the air and cabin filter checks come with an oil change that is due (or has no record) unless they were already done since it came due, with the reason "With every oil change". `planHonda` lost the dust and soot filter exceptions. Tests: the Honda dust test now asserts no filter condition items; new "the filter checks come with every oil change".
- Tools: "Compatible 12V battery tester" renamed "12V battery tester" (catalog, research aliases, generator; saved equipment with the old name reads as the new one via `renamedEquipment` in `rotation.ts`; the BA101 product's `serves` updated on both databases). Techstream removed from the Camry coolant tools and its "Have Techstream ready" prep line (owner: "i will never own that"); the oil leak-check and coolant bleed steps still mention a Techstream option.
- Prepare:
  - The tick is now "got it out", kept on the device per visit (`useGotOut`, localStorage), instant; it no longer saves "I own this". A tool not owned shows "I have it".
  - Each row names the jobs that use it as small tags when the visit has several jobs and not all use it; lifting gear never gets tags (the car goes up once). `Material.tasks` records the jobs.
  - Socket size in the row's name (`Material.label`): Camry 14 mm drain plug socket / 21 mm wheel nut socket, CR-V 17 mm / 19 mm. Drain plug sizes from the oil guides; wheel nut sizes are the commonly published ones, not in the manufacturer research.
  - The drain plug torque no longer shows on the torque wrench row (owner: on the step only); the torque range check stays.
  - Rows separate product (gray), size (dark, bold) and job tags.
- Inventory: Milwaukee clear safety glasses added (photo cropped from the owner's Home Depot screenshot), 44 items.
- Brand logos: `src/ui/brand.tsx` (`BrandLogo`, `ProductName`, `ProductLine`) shows a brand's logo beside product names on Prepare and Inventory (parts, tools, tool sheets); the product photo stays. `src/content/brand-logos.json` maps a lowercase brand to a file in gitignored `public/guide/local-guided/logos/` (bind-mounted), with `backing` (a white pill in dark, or a dark pill in light) or a separate `dark` file; light/dark switch by CSS (`theme.applyStyles`). 22 brands fetched and checked by a helper (Wikimedia Commons and makers' own sites); brands without a logo, or a file that fails, show their name. Pittsburgh and Daytona from the vector paths in the Harbor Freight manuals; Super Tech, PRIME AVE, EPAuto and Better Brake Parts as trimmed PNGs from the owner's links (no tracer or SVGO installed). All 28 brands have a logo. The logo leads the row's name ("[Kobalt] Flashlight") with the product under it (owner: "next to the name of the primary item"); the tool sheet's product list keeps logo plus product name.
- Safety glasses go out for every visit (Prepare lists them for any job, under Safety).
- Plan (`journey.tsx`), owner's quick select:
  - Quick / Advanced toggle at the top (remembered on the device). Quick: a list of common jobs (oil change with the air and cabin filter checks or the due filter, rotate tires, air filters, inspect wheel area, coolant, brake fluid; CR-V also CVT and rear differential), each ticked at the start when a task in it is due, "Due" on the row; the queued tasks show underneath. Advanced: the full list with areas, Add more and search.
  - Nothing is pre-selected in Advanced; rows are tagged Due (due, finding or no record), Past due, or Suggested (recommended care).
  - Rendered on :8031 (Camry Quick: toggling jobs updates the title and task count; Advanced; no errors).
- Checks: tsc clean; eslint clean on touched files; fast suite 163 pass, 1 fail (parked camry pads-front); integrate-guided --check clean; copy-scan 0. Prepare rendered on :8031 (Camry 2–3 jobs light/dark, CR-V oil + rotation), no errors.
- Deployed after backups `garage-pre-deploy-2026-12-20T185400Z` and `…T190458Z`.

## 2026-12-20 — Product documentation; Prepare and Plan follow-ups (Claude)

- Product documentation (owner spec): migration `009_product_documents.sql` (table `product_documents`: product_key, data JSON {type, title, url, documentRevision, upc, retrievedOn}, revision, sha256, size); `src/domain/documents.ts` (types: owner's manual, operating instructions, TDS, SDS, specifications, installation instructions, parts diagram; `productKey` = maker + model/part number/SKU, so every row of one product shares its documents; `samePart`); `src/server/documents.ts` and routes `/api/documents[/<id>[/file|/cache]]` (list, save with stale-revision check, delete, upload PDF up to 30 MB with a %PDF check, cache a linked PDF, serve inline). Downloads: https only, no credentials or other ports, every resolved address and IP literal must be public (`src/server/net-guard.ts`), at most 3 redirects, 20 s timeout, content type and %PDF checked, 30 MB cap; an HTML page or a refusing site stays a link. Cached PDFs are media `<id>.pdf` (in backups); the export includes the table.
- UI (`src/ui/documents.tsx`): a Documentation section in the parts sheet and under each product in a tool's sheet, shown only when documents exist; the inventory edit form adds, edits, uploads and removes them. A row opens the saved PDF (or the link) in the browser's viewer.
- Loaded from the owner's list (private scratch loader, fixed ids, matched by model or part number): 43 of 44 attached; Toyota 90430-12031 has no inventory item. 12 PDFs cached; the Idemitsu CVTF H2 TDS (O'Reilly) answered 403 and stays a link; specification pages stay links. The 70482 floor jack's maker corrected from Daytona to Pittsburgh (owner's table and the product photo).
- Prepare: job tags stay on one line, the rest as "+N"; "Clean drain pan" and "Small catch container" are the drain pan, one per fluid drained ("3 drain pans" for oil, coolant and CVT); the stock line moved under the product name ("3.7 qt needed, 5 qt in stock"), the name gets the row's width.
- Plan Quick mode: a "Tasks" heading over the queued tasks instead of "N jobs".
- Checks: tsc clean; eslint clean on touched files; fast suite 167 pass, 1 fail (parked camry pads-front); new tests/documents.test.ts (key, part matching, SSRF address check, https-only input); SSRF checked live on dev (127.0.0.1, localhost, garage.home.arpa, 169.254.169.254, [::1], 10.0.0.1 all refused); copy-scan 0. Rendered on :8031: floor jack tool sheet, coolant parts sheet, edit form with Add document, Prepare (CR-V oil + coolant + CVT, CR-V 10 jobs), no errors. Integration tests not run (release milestone).
- Prepare: the tool and supply sheets show the product's documents (go-to product for a tool, each shelf item for a supply). Deployed after a backup.

## Cleanup plan (2026-12-20)

- Seven chunks to fix flaky and murky spots, tracked in the owner's doc "Garage cleanup plan": https://claude.ai/artifact/Y8J8RBzMUf1Edj5vNJeBqR. Order: 1 whole-journey test on a copy of real data, 2 full test run, 3 rules for what's due, 4 fixed IDs, 5 one item sheet and glossary, 6 device-only settings and dev data, 7 unfinished pieces. Update the status column there as chunks finish.

## Cleanup chunk 1: whole-journey test (2026-12-20, done and deployed)

- `scripts/journey-check.sh` builds the image (`GARAGE_JOURNEY_SKIP_BUILD=1` reuses it), copies production into `garage_journey_test` plus a `garage_media_journey` volume, starts the image on :8038 (it runs pending migrations on the copy), runs `tests/journey.spec.ts`, and removes the copy. `--deploy` backs up and runs `docker compose up -d app` after a pass. `--serve` leaves the copy up for writing tests; `--clean` removes it.
- `tests/journey.spec.ts`: per car, cancel any open job then plan at once, odometer check-in (CR-V: oil life and Minder B), Quick plan (fold a job, Advanced and back), Prepare (Safety glasses sheet, first supply sheet), Start, note and photo on the first screen, every screen (tick lines, Acceptable, wheel taps, readings, Next), Mark complete on each job review, Finish, PDF link, needs no longer list the oil change, History. Fails on any page error or HTTP >= 400. Skips unless GARAGE_TEST_URL points at :8038.
- Bugs it found and fixed: Cancel job on Home only deletes after the 8 s Undo window, so planning straight away got a silent 409 on Prepare (`useUndo().flush()` now commits the pending delete before the new job is created; create errors show in the snackbar). Finish errors showed at the top of a long review while Finish sits at the bottom (now scrolls up).
- Owner requests during the chunk: quick select rows hold their tasks (nested, no lines between them), fold with a chevron (start folded), show a round dash when some tasks are unticked (tapping it ticks them all), Select all / Select none above. The oil change takes the engine air filter replacement instead of its check when the filter shows Due (`isDue` matches the plan's Due tag; missing history counts).
- Found for later chunks: the on-screen line ticks (step-aids, device only) and the job review's per-screen ticks (component state, lost on reload) are separate and neither is saved with the visit (chunk 6); the review lists "Engine coolant used" twice on the Camry (engine and inverter coolant share the product, chunk 5); review "used" rows show the shelf count (×10 washers) beside the item (chunk 5).
- Also fixed from the runs: any save first commits a change still in its Undo window (`setBeforeWrite` in api.ts, set by SnackbarHost), since a check-in right after Cancel job brought the job back; a new visit takes today's check-in odometer, so Review shows "Date and odometer" instead of asking again.
- Ran: tsc clean; eslint clean on touched files; fast suite 167 pass, 1 fail (parked pads-front); `scripts/journey-check.sh` passed twice in a row (both cars, 1.5 min), then `--deploy` backed up (garage-pre-deploy-2026-12-20T204852Z) and started the tested image; production answered. CLAUDE.md now names `scripts/journey-check.sh --deploy` as the deploy path.

## Cleanup chunks 2 to 5 (2026-12-20/21)

- Chunk 2, full test run: every integration test now loads the UI from dev :8031 (`GARAGE_UI`), and its database name comes from the file's own assert. Tests rewritten for the current app (no app bugs among them): finish-cancel, review, run-order, photo-capture, log-work, prepare-ui (agent), planning, history-import, rockauto, preparation, service-correction (agent), step-clip, stock, wheel-area, wheel-session (agent). Real bugs found and fixed: an open shopping row with no quantity hid a "Buy" for a part with a known amount (`preparation.ts` covered check); a visit removed from History still counted its odometer reading (`effective()` skips removed sessions; migration 010 recomputes the cars' cached odometer; production's removed Camry readings of 80,020 and 80,000 stop counting). Lint: `.next-*` and the private folders are ignored (full lint about 1 min); step-aids reads its ticks with `useSyncExternalStore` instead of setting state in an effect. Parked pads-front/pads-rear excluded from the long-sections content test.
- Techstream gone from the guides (owner: "i will never own that"): the Camry oil leak check runs the engine in maintenance mode (the coolant bleed's pedal sequence) for 15 to 30 seconds, then checks the drain plug and filter, and again after the first drive; the coolant bleed lost its Data List line; the prep lines and the gas-Camry comparison note no longer mention it. The visit rule that folds the oil leak run into the coolant bleed matches the new line.
- Brake fluid reservoir line: "Stop before the level drops below MIN. Release the vacuum before the bottle fills, so no fluid reaches the pump."
- Chunk 3, rules for what's due: the owner's filter and fluid intervals come due 1,000 mi early (Toyota's own early margin), so both cars fold them into the oil change before their mileage; before, the CR-V's cabin filter showed overdue at 72,000 while the Camry's came at 69,000. Once a replacement is on record the owner's interval replaces Toyota's rows for that job, due or not (a cabin filter changed at 78,000 was asked again at Toyota's 80,000). `tests/drive-forward.test.ts` drives each car 60,000 to 90,000 in 3,000-mile visits doing what's preselected: oil every visit, cabin filter 69/78/87k, engine filter 75/90k, fluids 90k, filter checks with every oil change unless that filter is replaced, nothing overdue, both cars identical. Production has no deferrals keyed to the Toyota rows. The rules table is in the cleanup plan doc for the owner to correct.
- Chunk 4, fixed IDs: tool names are the IDs saved equipment, products (`serves`, `primary`) and tool photos point at; `renamedTools` in rotation.ts maps old names and every schema reads through it. `tests/tool-names.test.ts` freezes the shipped names: a vanished name needs an alias, a new one gets added. Production's product links all match a current tool or supply key. Correcting a product's maker or model moves its documents unless another row is still that product (`saveEntry`; `tests/product-ids.integration.ts`).
- Chunk 5 so far: the used-stock picker names the job when two jobs share a supply ("Engine coolant used for the inverter coolant change") and shows the shelf count as "10 in stock" instead of "×10".
- Chunk 3, CR-V Minder items not reset on the car (owner OK 2026-12-21): a Minder task done before the reading, within the owner's interval for it and with no reset of that item since, is no longer asked again. Its item's other work says "Reset item 2 after this"; when all of an item's tasks are done, the item becomes "Reset Minder item N" (the reset task). Tasks without an owner interval (belt and other inspections) still follow the Minder. On dev the CR-V's filters at 51,000 no longer show as due under B1237; the belt check remains. Tests in needs.test.ts.
- The journey test waits for Next or Review before clicking (a CR-V run timed out when the last job's review closed straight onto Review). `GARAGE_JOURNEY_SKIP_BUILD` skips the build when set to anything, including 0.
- Chunk 6, ticks follow the visit: `work.ticks` (keyed like the old localStorage keys) holds step-line ticks (line numbers) and Prepare's get-out list ('got-out', item keys); `TicksContext` from the visit workspace saves them through the draft autosave. Outside a visit (library guides) ticks stay on the device; ticks made on the device before this still show until the next tap saves them with the visit. Rendered check on dev: a got-out tick saved, showed checked in a second browser context, untick removed it, no page errors.
- Owner, 2026-12-21: the condition buttons now follow mockup r3 `.vd3`: icon over a one-line label (wrapping only when 375 px can't fit it), the chosen one tinted in its own tone (Acceptable blue, Monitor amber, Needs service red, Not applicable grey); the wheel screens' surface findings use the same. "that instructional should be broken into steps/numbered list": `StepInstructions` shows a paragraph of several sentences as a numbered list (`src/domain/sentences.ts`; `tests/sentences.test.ts` checks every catalog paragraph splits into whole sentences). Rendered at 375 and 390 px, light and dark.
- Kobalt logo replaced: the cached file was cropped (the K had lost its stroke); now the full logo from English Wikipedia's Kobalt (tools) page.

### 2026-12-21, cleanup chunks 5 to 7 continued

- One item sheet (owner: "Yes, one sheet"): `ProductSummary` in `src/ui/stock.tsx` is the item sheet in Inventory, the Prepare supply sheet and the Prepare tool sheet.
- A step's tools and parts sheet now reuses Prepare's rows (owner: "the tools and parts IN a job dont show photos"): `StepKitList` in `src/ui/journey.tsx` matches the step's own names to the job's prepared items by shared words (`matchKit`), and falls back to a plain row.
- Glossary sweep (visit / job / check, owner-approved): "Cancel visit", "Start visit", "Resume visit", "Log past visit", "Search jobs", "Jobs" headings, CSV "Jobs" column, PDF "Schedule" and "Visit photo".
- Step titles name their system (owner: "which step am I on, this could apply to multiple jobs"). Examples: "Bleed air from the engine coolant", "Read the cold engine coolant level", "Swap the 12 V battery", "Install the spark plugs and check", "Run the CVT pump and close up", "Clear the hybrid battery intake grille". Brake pad screens are untouched (parked).
- Inspection step text rewritten from research (location, a real criterion, one action per sentence, no shop hand-offs). Stop captions: "Replace the pads before driving", "Fix this part before driving".
- A lone line split off a longer step no longer shows that step's full text (CR-V differential's first screen listed every raise and drain action).
- Old browser specs triaged by an agent: 9 files, 17 pass, 1 skip by design; axe removed; `tests/helpers.ts` rewritten.
- Ran: tsc clean; 175/175 fast tests; integration finish-cancel 8, review 4, run-order 3, prepare-ui 1, step-clip 6, stock 5, product-ids 1, planning 18; copy-scan 0 to check. Rendered at 390 px light and dark: the Inventory item sheet, and the step tools sheet and tools-and-parts sheet in the CR-V B237 dev visit.
- Open: in the step list, a record-mode (without the guide) CR-V oil job is named "Raise the car / Change oil and filter" while the screen heading says "Change oil and filter" (from the spec triage).
- Checklist lines whose text runs several sentences open as numbered substeps (owner: CR-V differential "most substeps should be numbered, not big paragraphs"); `StepChecklist` splits with `sentences()`. Rendered at 390 px on the CVT pump screen. 175/175 fast tests; journey check passed; deployed.
- Step list names a "without the guide" screen after its job, as its heading does; the steps sheet is "Visit steps". Integration run-order 3, review 4, service-correction 2; journey check passed; deployed.

### 2026-12-22

- Dash camera (owner: "where do i take a pic of the dash"): a camera button beside the odometer line on Home and on Plan opens the check-in with the mileage read from the photo; the photo saves with the reading. Plan's odometer row now always shows. The photo button leads the check-in sheet. `DisplayCamera`, `CheckInStart` in `src/ui/needs.tsx`.
- Guide text: about 50 lines that opened with a description now read "Find…" or "Check that…", one action per sentence (CR-V differential, coolant, CVT, brake fluid, batteries, filters; Camry transaxle, fluids, plugs, filters, hybrid intake). Facts and torque unchanged. The cabin filter check uses the replacement job's text directly (`cabinCheckWording` removed).
- "Prepare N jobs", "Save N jobs".
- Ran: tsc clean, 175/175 fast tests, integration check-in-sheet 3 (new: photo from Home and Plan), log-work 2, step-clip 6, finish-cancel 8, run-order 3, prepare-ui 1; copy-scan 0 to check. Home, Plan and the check-in sheet viewed at 390 px.
