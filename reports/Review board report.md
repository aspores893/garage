# Review board report

Garage works end to end, and most of it is good. You can check in the odometer and Minder code, see what's due, plan, prepare, follow guided steps with video, review, finish with a PDF and look at history. The CR-V already has two real guided services on record. The server side is solid: it rejects stale saves, keeps an audit trail of corrections, and never turns a skipped check into a pass. Every torque, quantity and fluid spec on screen traces to a manufacturer source. Intervals come from Toyota's schedule, Honda's Minder or your own schedule.

Three problems matter more than everything else, and all three are new since production started holding your real data on Dec 18. First, that data has no backup. Second, the visit organizer silently fails on your real plans. On your saved 19-job CR-V service, the order it falls back to has you loosen all the wheel nuts and then drive the car for the CVT pump step. Third, "what's due" has almost no history to work from, and it sometimes contradicts your own records: it asks you to replace both CR-V air filters 1,027 miles after you replaced them. Fix those three in that order, then the Camry brake fluid guide, then videos and wording. Until the organizer is fixed, don't start the saved CR-V service as it stands.

## Ranked recommendations

### 1. Back up your real data tonight, then every night, and test a restore

Run `scripts/backup.sh` now and write the archive to `/mnt/homebase-drive`, which is a separate 931 GB disk. Everything else lives on `/dev/sdb2`: the database, photos, videos and code. Create `/mnt/homebase-drive/garage/` once first; the script needs the folder to exist.

Running the script tonight stops Garage for a few seconds, which is fine. It does that today: it runs `docker compose stop app`, copies the photos through a separate container, and starts the app again when it's done (`scripts/backup.sh:13-16`). Before it goes on a schedule, change it to dump the database while the app runs and to copy photos through the running app, skipping half-written `.tmp` files (`docker compose exec -T app tar -C /app/media --exclude='*.tmp' -cf - .`). That is safe because a photo's files are saved before its database row (`src/server/files.ts:110-117`). Then add a nightly cron job at about 3:30 AM. The cron line has to `cd /home/aspores/stacks/garage` first. Keep 14 daily, 8 weekly and 12 monthly archives.

Once a week, copy everything this disk alone holds to the same drive: your videos and clips, the photo and manual caches, your original zips (`Photos-1-001.zip`, the differential, transmission and hybrid coolant zips, `research for garage.zip`), the dealer scan PDF (`SCAN0000.PDF`) and the CARFAX file. That's about 13 GB (`local-videos/` 6.0 GB, `public/guide/local-video` 6.2 GB, manuals and guide photos about 0.1 GB, zips about 350 MB). None of these are in git, and several can't be fetched again. The CARFAX file is tiny, so add it to the nightly archive too.

`scripts/restore.sh` needs these fixes before it can be trusted:

- It rejects an archive that contains a leftover `.tmp` upload file, and it doesn't say why.
- It reuses production's ports.
- It retags the production image.
- There are no written steps for restoring into production itself after a disk loss. Write them into CLAUDE.md next to the drill commands.

After those fixes, run one restore drill under a different project name and compare row counts and photo hashes.

Add a `scripts/deploy.sh` that backs up before `docker compose up -d --build app`, and point CLAUDE.md and AGENTS.md at it. Every app start runs database migrations against your data (`Dockerfile:24`), so the next schema change would currently land with nothing to roll back to.

Show one line in Settings ("Last backup: today, 3:30 AM"), plus a quiet line on Home only if the last backup is more than about 3 days old. The backup script writes its time and result to a small status file, and the app reads that file through a read-only mount. It never writes to the database. Push the four unpushed commits once you confirm the GitHub repo is private.

This is small. All five members backed it and ranked it first or second. Nothing else on this list can permanently lose your records.

### 2. Make the visit organizer plan your real visits, and test the physical order

`planVisit` returns nothing for your saved CR-V draft and for the Camry "Select all" plan. The app then quietly falls back to the old one-job-after-another order (`src/ui/journey-steps.ts:44`). The engineer traced the cause. The step list moves every wheel-corner step to the front, but the hose job's one underbody step stays further back. The organizer then merges every job whose steps overlap into one 66-item job (`src/domain/visit-plan.ts:196-207`), and no valid order exists for that job. The tests never caught it: they build visits in catalog order and never through the real step list, and they only cover six jobs or fewer.

What you would get today is 49 screens. Wheel and underbody checks happen with the car on the ground. There is no under-the-hood stop. The brake bleed takes all four wheels off, but no inspection uses that window. The mechanic also found that the run loosens all the wheel nuts and then tells you to lower the car and drive for the CVT pump bleed, before the car is raised. Even when the same jobs are reordered so the organizer succeeds, it still has problems: 53 to 65 screens depending on job order (65 for your saved draft), four raise cycles, wheel checks before the wheels come off, and one plan that lowers the car with the oil drained.

The fix has six parts:

- Group by job instead of by overlapping steps.
- Treat the wheel jobs as one block, ordered by corner, so each wheel gets one screen.
- Let any job that removes the wheels (the brake bleed) open the wheels-off window.
- Move underbody checks into the raised part of the visit.
- Remove the duplicated raise lines that appear when two jobs lift all four corners (`keep:true` at `visit-rules.ts:160` and `:201`).
- Form one under-the-hood stop: belt, battery and fluid levels together. Today the fluid-level check waits for the brake bleed (`afterFluids:['coolant','inverter','brake']`, `src/content/visit-rules.ts:99`) and lands alone after it, while the belt and battery come near the start. The mechanic decides whether the level check moves before the bleed or the bleed's last line covers it.

Make the fallback fail a test and write a log entry instead of hiding. Test from the real step list for each car's default selection, for "Select all" and for your saved draft order. The tests should check the physical order:

- loosening the wheel nuts is followed directly by the raise
- no driving between loosening and torquing the wheel nuts
- no lowering between draining the oil and refitting the drain plug
- wheel checks inside the wheels-off window
- underbody checks with the car raised
- at most two raises
- one hood stop

This is medium to large. All five backed it, and the mechanic ranked it first. In the engineer's opening, "the organizer handled the draft in 31 ms" turned out to be timing the fallback; the engineer withdrew it.

### 3. Clean up the data production inherited from the dev period, with you, before importing anything

The Camry's current odometer (80,020 mi on Dec 6) comes from a visit you removed. Removing a visit leaves its odometer reading in force (`src/server/store.ts:472-486`). So when you enter the real Camry mileage, the app will refuse it as a conflict and name a visit you already deleted (`src/server/planning.ts:66-76`). The fix is to withdraw the reading when a visit is removed and bring it back on restore, with one integration test.

The Remove confirmation (`src/ui/visit-actions.tsx:47`) currently promises "Odometer readings and inventory stay unchanged", so its text must change in the same slice. The proposed wording: "This service and its odometer reading will no longer count toward maintenance. Inventory stays unchanged. You can restore the service, its reading and its photos from Removed services."

The conflict alert you actually see also never says why there's a conflict. Today it reads "Saved reading: 80,020 mi on Dec 6. Save correction to replace that reading." (`src/ui/needs.tsx:332-334`). Change it to "Dec 6 has a higher reading: 80,020 mi. Save correction to replace the Dec 6 reading." Change the server message to match: "Check the mileage, or save it as a correction."

Then go through production with you once. Mark every visit, reading, deferral and inventory item as real or test, and fix them only through the app, with no raw SQL. Once a removed visit's reading is withdrawn, restore each of the four removed Camry visits and remove it again, which withdraws its reading. If the 80,000 reading is a placeholder, delete it from the odometer log in the app. The Dec 14 cleanup used direct SQL, which skips the app's rules. The Camry's 80,000 reading matches the "approximately 80k" placeholder in AGENTS.md exactly.

Afterwards, drop the leftover test databases (50 today) and inspect the orphan `homebase-garage-dev_database` volume before removing it. This is small, and all five backed it.

### 4. Make "what's due" agree with your records

There are three fixes in `src/domain/needs.ts`, all small.

The first: when a Toyota mileage point is due, it overrides your own shorter interval. In synthetic runs, oil changed at 78k showed Due at 80k, and a cabin filter changed at 75k showed Due at 80k. Fix it in `ownerRoutine` only, for the jobs your schedule covers, when your interval is shorter than Toyota's, and keep Toyota's time trigger. Don't widen `creditedPoint`, which `docs/PLANNING-CONTRACTS.md` §2 rule 1 forbids. Add a test that oil done at 81k satisfies the skipped 80k point without leaving a gap. Also add two tests from the board's synthetic runs: on the Camry, oil done at 78,000 is not Due at 80,000, and a cabin filter done at 75,000 is not Due at 80,000 and keeps its "Every 10,000 mi on your schedule" reason.

The second: the CR-V's Minder item 2 still shows from the Dec 15 reading, so both air filters come back as "Replace" and preselected. Show them as done Dec 3 at 51,000 mi and leave them unchecked. Item 2 also includes the drive belt inspection (`schedule-rules.json`, CR-V code 2), and Honda says not to reset a partly finished group. So the belt check stays due, and the item 2 reset is offered after the belt is checked. The belt is already in your draft. Build the reason text from the remaining code (B237), not the old B1237. The code you entered is never changed or guessed.

The third, lower priority: CR-V brake fluid with no history isn't preselected, and a duplicate oil row can appear. Minder item 7 covers the brake fluid on your car today.

All five backed this. It has to land before the history import. Otherwise the Camry's last dealer oil service (about 79.6k) would make oil show Due straight away.

### 5. Bring back your dealer history

The 22 CARFAX visits (15 Camry, 7 CR-V, in `private-data/history/carfax-2026-12.json`) were only ever imported into the old dev database. Once 1, 3 and 4 are done:

1. Rerun the importer's integration test.
2. Dry-run `scripts/import-history.ts` on `garage_dev` and show you what's due before and after for both cars.
3. Import into production after a backup.

The engineer checked that the importer is safe to rerun and that its dry run rolls everything back. One latent bug needs fixing: its same-day duplicate check doesn't ignore removed visits (`history-import.ts:53-54`).

Set the CR-V's in-service date. It's empty, so Honda's 12-month oil and 36-month brake fluid rules can't run. CARFAX suggests July 29, 2021, when it had 6 miles. The Camry's says July 2021, but CARFAX shows the first owner registered on June 15, 2021. Don't use the Camry's May 25, 2021 entry: that's a pre-delivery inspection, done before the car was sold. Confirm both dates from your purchase paperwork before they're saved.

This is small, and all five backed it. One correction to my own opening: I said the screen shows "No record of earlier service". It doesn't; `src/ui/needs.tsx:161` filters that text out. The real problem is that the selections are wrong.

### 6. Fix the Camry brake fluid guide before you use it

This is the least verified job in the app, and it's the one most likely to come first. It's preselected on the first Camry visit, because your 30k interval applies and there's no history. The guide comes from a 2013 Corolla vacuum-bleed video. Its own research (`research/automotive/procedures/camry-hybrid/T-BRAKE-FLUID.json`) says it is not a verified sequence for the Camry's electronically controlled brakes. There's no Camry wheel order or bleeder torque anywhere in `specifications.json` (the CR-V has 8.5 N·m).

The reservoir line says the level can go below MIN as long as nobody presses the pedal or opens the door. The guide's own research says to keep the reservoir above MIN during the exchange (`T-BRAKE-FLUID.json`, step 05, line 140). From general technician knowledge, not the repo: on this brake system, if the pump wakes with the reservoir low, air can get into the brake actuator, and clearing it takes a scan tool.

Change the line now to "Draw out the old fluid, keeping the level above MIN." That is step content, not a gate. Then, as an implementation task, check the local manual cache for Toyota's procedure: wheel order, bleeder torque, and whether Techstream's brake utility is needed. CLAUDE.md already allows verifying a specific fact for safety. Add the results as line specs. If they can't be found, the bleeder line says to confirm the torque for this car, and the step says Toyota's wheel order for this car isn't in Garage. This is medium, and all five backed it. The brake pad jobs stay parked; this is a separate job.

### 7. Close the small mechanical gaps in the fluid jobs

The mechanic found six, each small, all sourced:

- The Camry transaxle fill sets the level once and never rechecks it. Toyota's 0–10 mm level only holds after this sequence: car level within ±1°, a 30-second READY/Inspection Mode run, then a recheck, and another recheck after driving. The research ledger is T-OFFLINE-24639/26984/26991, and `LOCAL-STATUS.md:494` already lists it as open. Add it to the fill screen, without another raise.
- The Camry oil leak run starts the engine in Inspection Mode while the car is still in N from the raise. Add "Press the brake pedal and shift to P." Confirm the shift position against T-OFFLINE-24633.
- In a Camry oil plus coolant visit, the leak check asks you to look at the filter after the under cover is back on (`visit-rules.ts`, `oilWithCoolant`). Either leave the cover off until after the run, or say "Look under the front of the car for fresh drips."
- In combined CR-V visits, the 3-minute oil leak idle replaces Honda's CVT warm-up (hold about 3,000 rpm until the fan comes on). Keep the warm-up after the oil refill and leak check, just before the CVT drain. The solo CVT job already has it (`scripts/integrate-guided.mjs:1314`). The oil still drains cold, as you decided on Dec 12.
- The Camry inverter bleed text says "while the engine runs in maintenance mode", but the organizer places it after the engine is off. Fix the order or the text.
- The CR-V CVT fill hides a lower and a raise inside one screen. This needs your answer (see disagreements and decision 10).

The chair, editor and engineer backed these, and nobody objected except on the CVT.

### 8. Let the step videos play outside a visit

90 of the 92 step clips can only be watched by starting a visit. `src/ui/maintenance-visuals.tsx:94` builds video only for brake fluid. Show each screen's clip, with chapters, in the Library and in "How it's done", and let the quick card you approved (B4) open outside a visit too. The engineer's condition is to mount each player only when its step is opened, so opening a guide doesn't start seven video downloads. This is small. All five backed it, because this is where Garage competes directly with looking a job up the night before.

### 9. Keep the line you tapped on screen with its video

The UX member measured this on dev at phone size (390×844). Tapping a line starts its chapter, but the line's numbered actions land under the footer, and scrolling to them pushes the video off screen.

Pin the video under the header at a shorter height (about 150 px) while you scroll the checklist, and scroll the tapped line to just under it. Scrolling alone can't work, because the title, warning and kit row sit between the video and the first line: the video ends around 331 px down and the first line starts around 531 px. Nothing in the step media is sticky today (the only sticky elements are the top bar, the photo sheet footer and the desktop-only maps). Keep the per-line cap of 4 numbered items, 5 at most, with the "should" result left unnumbered. Each fix needs the other to pass the test below. Pinning changes the watch-along layout you accepted, so you'll see it on dev before it ships.

On "Fit the new filter", the spec chip shows "8.9 ft-lbs" while the step teaches 3/4 turn by hand. Both manufacturers list 3/4 turn, and 8.9 ft-lbs is below the range of most beginner click wrenches. Show "3/4 turn" with "or 8.9 ft-lbs" (CR-V) or "or 13 ft-lbs" (Camry) underneath. Make the main chip value larger, about 18 px bold, without changing the chip you approved; it measured 15 px. Move Note and your photos up to just after the checklist.

Acceptance: on oil step 3, tapping "Fit the new filter" shows the playing video and actions 1 to 3 above the footer. This is medium; the UX member, chair, editor and mechanic backed it.

### 10. Finish the numbered rewrite you asked for, and make it stick

Three oil guides, the Camry engine and inverter coolant guides, and the shared raise and lower lines have been converted. Most of the rest still give each line a paragraph. For example, `crv:cvt` has 11 of 21 lines as paragraphs and `camry:fluids` 8 of 8. The older inspection texts in `src/content/catalog.ts:28-41` are single paragraphs with seven "have a shop check it" referrals, and eight of those inspections are in your next CR-V visit.

Convert in the order of your next real visit:

1. those inspections and the CR-V fluid checks
2. the CVT (after your CVT answer)
3. the CR-V filters, wipers, battery and lights
4. the CR-V brake fluid
5. the Camry equivalents
6. the differential, the transaxle (together with its recheck), CR-V coolant, plugs and resets

Only converting the long guides waits for your answer on "then" (decision 11). Removing the shop and dealer referrals, using one name per part, fixing the CVT lift lines, ending the copied sentences in `visit-rules.ts`, adding the lint and fixing the docs don't depend on it. They can start now.

First, two plumbing changes from the engineer:

- Have `visit-rules.ts` and the clip cues refer to lines by their stable `from` ids instead of copying sentences. Copies at `visit-rules.ts:185-213` have already drifted.
- Add a structure lint to `integrate-guided.mjs --check`.

The lint should catch paragraphs of three or more instructions, "it" in line names, vague amounts ("a little" appears 13 times), dealer referrals, "Note" used as an instruction, hidden lower, raise or drive sentences, and the same hazard stated twice.

"Note" gets one meaning. The guides use it 35 times for two jobs. Write "Write … in the notes" where the app should keep the answer. Otherwise say what to check, described from the photo (for example "The rubber rim faces up" instead of "Note the UP marks").

Replace referrals with what the part means for you. "Don't drive the car until the … is replaced" is only for pads at the limit, a leaking brake hose or line, or tie-rod play. Everything else gets "Replace the … soon"; the mechanic objected to using "don't drive" for every part. Use one name per part ("lug nut", "Turn the power off", "Overdue"), and ft-lbs everywhere. The PDF line becomes "Lug nuts torqued to X ft-lbs", with no N·m (`report-rows.ts:121`, which today reads "Wheel nuts torqued to … ft-lbs (… N·m)"). N·m stays the stored value. Add the missing wiper step ("slide the new rubber into the blade"). This is large, and all five backed it.

### 11. Bring the governing docs in line with your decisions, and remove shop leftovers from new work

PRODUCT-DIRECTION.md still says "DIY vs professional", "costs", mechanic records and "keep all execution restrictions" (lines 37-41, 50, 84). CLAUDE.md still says "Shop is a choice". The garage-copy skill says "not a factory manual". The style guide says "lb-ft". Agents follow these files, which is why you've had to reject shop options three times.

The doc changes:

- Add a short "owner decisions since Dec 2" section to PRODUCT-DIRECTION.
- Fix the CLAUDE.md line.
- Update the copy skill and the unit rules.
- Rewrite ARCHITECTURE.md: it claims reports are frozen and doesn't mention the dev/prod split.
- Add the deploy script and a "no direct SQL writes on production" rule.
- Replace the 1,538-line status log with a one-page Now / Next / Parked queue at the top. Drop the old queue items that contradict you (VIN fit checks, LF/RF/LR/RR tabs).

In code, remove the shop defaults (`src/domain/execution.ts:10`), the Prepare "Shop" section (`src/ui/journey.tsx:469-524`), the bundle "Shop" area and the generated shop lists, from new plans only. The engineer's point: imported dealer visits are stored as professional records, so that record type has to keep displaying and counting. Add a test for it. This is small, and all five backed it.

### 12. Make the tests mean something again

Since Dec 18 the rendered tests load :8030, which is now the production build (`tests/service-context.ts:5` and six integration files). Writes are blocked, so your data is safe, but those tests check the last deploy instead of the code being changed. Point them at :8031. Run all 20 integration files one at a time on throwaway databases, and fix the three known stale failures in `planning.integration`. Exclude the parked pad jobs from the guide test with a named list, so a red result means something; a suite that always shows one failure teaches everyone to ignore red. From then on, rerun the store, planning and finish integration files whenever `store.ts`, `planning.ts`, `files.ts` or `records.ts` changes, and log the result in LOCAL-STATUS. This is medium. The engineer, chair, mechanic and UX member backed it.

### Smaller fixes the board agreed on, unranked

- Make the finished visit record lead with the work done and the findings. Fold the four "Not inspected" corner cards into one line.
- Use one worded condition control on every screen.
- Wheel parts: replace each row's subtitle (today it says what the part is) with what to look for, and move where the part is into the how-to. Fold damper, spring, control arms and stabilizer link into one Suspension row. That takes about 40 judgments per visit down to about 28, and still covers what the schedules ask for.
- Describe each car's front and rear support points from the jack-point photos, with the part you can see and how far it is from the tire. Today both cars say "just behind each front tire" and "just ahead of each rear tire" (`integrate-guided.mjs:464, 471, 490, 496`). Write it only where the photo and the research agree. The line is shared, so one fix improves about 10 jobs.
- Change the Camry engine coolant prep to "Have Techstream ready to check the electric water pump." It currently names Inspection Mode (`integrate-guided.mjs:1398`), and the bleed uses maintenance mode.
- Rewrite each job's "Final check" (`src/ui/planner.tsx:54`) as a result to check ("The airbox cover should sit flush, with both clamps shut."), or drop it where the last line already says it. Today these are note fragments like "Reset message seen."
- Have the resume card say what's open on the car ("Car on stands. Oil drained, not refilled.").
- Rename the bottom photo panel "Your photos (n)" so "Photos" doesn't name two panels.
- Change "×5 used" in the stock picker to "5 on the shelf".
- Label the JSON download "Download data (no photos)" and add the tool photo records to it. The nightly backup is the real copy of your photos.
- Make deleting an entry check for stale saves and archive instead of deleting.
- Remove the server's product-fit checks, which you rejected.
- Take the litres off the Camry refill chip so "4.5" doesn't appear twice.
- Retitle "Skip inspect engine drive belt" to "Skip this job?".
- Take `public/design-preview` out of the production image; the script that built it was deleted.
- After 1 to 9 land, time three tasks on your phone against Google. Nobody has measured the deciding test yet.

## Where the board disagreed

Does the organizer work? The engineer's opening said yes. The chair, mechanic and UX member each reran the saved draft and showed the 49 screens were the fallback. The engineer agreed and traced the cause. Resolved.

How many screens a big visit should take. UX started at 20 or fewer, then moved to 24 or fewer with at most two raises. The mechanic said 26 to 30, given fixed sizes like oil at about 6 screens and raise and lower on their own screens. The chair said about 30 to start. The engineer said not to set any number until the organizer works, then measure it and forbid regressions. Not fully resolved. The board leans toward making the physical rules hard requirements now (two raises at most, wheel checks in the wheels-off window, one hood stop, no hidden moves). The screen count gets measured after the fix with `scripts/measure-workflows.mjs` and locked so it can't grow. Expect the mid-20s.

The CR-V CVT's hidden lower and raise during the fill. The mechanic wants them deleted: the filler cap is reached from the engine bay with the car level on four stands, and only the post-drive recheck needs a second raise. Honda's procedure does lower the car to fill (`H-TRANS-FLUID.json:13` and `:128`), and its "no drip" top-up loop also lowers and re-raises (`:21`). The editor and chair first proposed turning them into proper raise and lower screens. Then the chair found the question was logged as waiting for you (`LOCAL-STATUS.md:38`), and that the current order is described as approved by you (`:1530`). Resolved by asking you (decision 10). UX notes the CVT causes three of the four lift cycles in the reordered CR-V plan.

How tightly to number substeps. The editor proposed joining same-part actions with "then", as Honda does. Your saved rule already allows it, but the oil draft you approved (`LOCAL-STATUS.md:1525`) doesn't use it, so the editor's realistic target for the oil job is about 60 numbers instead of 70. UX showed the limit that matters is per line, since lines are folded. The board settled on a cap of 4 to 5 per line, and asks you to confirm "then" for the remaining guides (decision 11).

Does your saved CR-V draft show current guide text? No, for the oil steps and for any screen the organizer builds. Resolved by the code. A draft uses current guide text only for a screen that is unchanged since the draft was made. Merged, split, organizer-built, wheel and hood screens keep the text saved with the draft (`src/ui/journey-steps.ts:103-106`, `src/content/guided.ts:130-135`). The current guide merged five oil steps into "Change the oil filter and refit the drain bolt", and your Dec 17 draft still has "Drain the oil" as its own step, so its "Fit the new filter" screen shows the Dec 4 wording (4 items where the current guide has 7). UX and the engineer were each half right. The content version stamp is also stuck at `2026.12.04-6` (`src/content/sources.ts:18`); bump it with each content change. When the organizer fix lands, cancel that draft and plan the service again in the app, with your OK. Separately, add a way to refresh an unstarted draft from current content before #10 ships, since the rewrite merges steps the same way. Finished records keep their own text.

Photos per step. UX wanted to drop video frames that repeat the clip. The chair pointed to AGENTS.md: place every owner-supplied frame. Resolved: reorder instead of dropping, with your own last photo first, then the exact-car spotlit view, one manual figure, and the rest after them in the same viewer. UX withdrew its finding that the photo arrows cover a marked part. Touch screens hide them (`src/ui/photo-view.tsx:236-238`), and the review render used a mouse. The letterboxing, the 7-dot bay photos and the fact that only 58 of 265 photo views have a spotlit part still stand.

Several smaller disagreements were settled:

- The hood stop has to wait for the hood texts to become short criteria rows. Otherwise one screen renders five paragraphs (`src/ui/hood-stop.tsx:66`).
- The Minder item 2 reset waits for the belt check.
- The Toyota brake lookup belongs in implementation, not in this review.
- Shop code comes out of new plans only.
- Backups should run live with no downtime, once `backup.sh` is changed. Today's script still stops the app for a few seconds.

Dissents, by member:

- Chair: none.
- Mechanic: none. All amendments were applied.
- UX: none. All amendments were applied.
- Editor: none. All amendments were applied.
- Engineer: no dissent on the ranking or on any recommendation. Backups first, then the organizer, then data cleanup before the history import is the order the engineer argued for. One request for the final text: no step may be described as safe or done until it is checked. That covers "backups run live" before `backup.sh` is changed, "guide text is read live" for merged steps, and in-service dates taken from a pre-delivery inspection. All three are now worded that way above.

## What to stop, cut or leave alone

Leave these alone; they're fine:

- the server's data rules (stale-save checks, audited corrections, never passing a skipped check, photos tied to the part and corner)
- the migration runner and the test safety guards
- the home feed and the grouped plan
- the watch-along step layout, apart from the pinned video in #9
- the warning lint and the shared raise and lower lines
- the footer, and the wheel map with wheels where they really are
- number traceability and the Minder logic that never guesses a code
- the CR-V radiator-only coolant drain
- offline saving
- performance (the database is 9 MB)
- "Mark the rest Acceptable", as long as it stays a deliberate tap
- the CR-V brake fluid supply line that says Honda DOT 3 (your DOT 5.1 is matched in stock, as you decided)

Stop:

- deploying with the bare compose command
- writing raw SQL against production
- converting the long guides before you answer the "then" question (the rest of the copy work can go ahead)
- copying guide sentences into `visit-rules.ts`
- treating "the run rendered" as proof the organizer worked

Cut:

- `public/design-preview` from the image
- shop defaults from new plans
- the server's fit checks
- the stale queue items
- the leftover test databases (50 today)

Don't do these now:

- finish the brake pad jobs or reword the PDF pad band (both wait for brakes)
- widen Toyota crediting
- set a screen target before the organizer works
- add playback features to the video player

## Challenges to owner decisions

Steady photo height (Dec 14). UX keeps your goal that nothing jumps, but proposes a different method. Today every slide is sized to the tallest photo, so a wide photo shows about 145 px of image in a 290 px black frame (CR-V under-cover photo). A fixed 4:3 frame filled with each photo's existing crop would hold still without the black bars. Do you want that?

PDF pad band (dealer-style report). The editor, backed by the mechanic, notes that the red band reads "3 mm or less, replace" while the app says the factory minimum is 1.0 mm. A 2 mm pad passes on screen and reads "replace" on paper. The proposal keeps your band and changes only its words: "Replace soon", with the dashed tick labeled "Factory minimum". The chair's view is that it's valid but should wait until you return to brakes. Your call on timing.

Unbroken clips (Dec 14). UX proposed a small "Next: <line>" marker on the video bar when a chapter ends, with no pause or jump. The chair objected that it's a feature you didn't ask for, added after you removed the jump-point player. The board agreed only on the bug fix: the chapter name should stay reachable while the video plays. Do you want the marker at all?

## Decisions only you can make

1. Were the four Camry visits removed on Dec 18 test data, including the Dec 6 oil change and engine air filter at 80,020 mi? Is the 80,000 reading on Dec 2 real or a placeholder?
2. Should the CARFAX dealer history (15 Camry, 7 CR-V visits) be imported? And what are the real in-service dates? CARFAX suggests July 29, 2021 for the CR-V (6 miles at the dealer) and June 15, 2021 for the Camry (first owner registered). Garage has July 2021 for the Camry and nothing for the CR-V. Your purchase paperwork settles both.
3. Is the 19-job CR-V plan you saved on Dec 17 your real next service? The board recommends not starting it until the organizer is fixed. If yes, we'll re-plan it with your OK after #2 and the content fixes, so it shows the current guides.
4. When you remove a visit, should its odometer reading go too, and come back if you restore it? The board recommends yes.
5. OK to write nightly backups to `/mnt/homebase-drive`? Do you want a copy anywhere off this machine? Is the GitHub repo private, so the four commits can be pushed?
6. Did "coolant every 30,000 mi" include the Camry's inverter coolant? It drains during the same raise. Today it stays on Toyota's schedule.
7. Do you have Techstream, or a tool that does Inspection Mode?
8. Does your CR-V have Auto Idle Stop (the "A" button), and is its shifter P-R-N-D-S-L or paddles with a SPORT switch? One answer removes two branches from the CVT job.
9. Can you reach the Camry's brake bleeders through the wheel spokes, or do the wheels have to come off?
10. Should the CR-V CVT be filled with the car level on four stands, instead of lowering it partway through as Honda describes? If yes, the top-up when nothing drips at the check bolt is also done on the stands, through the same filler cap. Only the recheck after the drive needs a second raise.
11. Your saved rule allows two actions on the same part to share a number joined by "then", the way Honda writes it ("Put a new washer on the drain bolt, then reinstall the drain bolt."). The oil guide you approved doesn't use it. Should the remaining guides use "then"? With it, the dipstick line goes from 9 numbers to 4, and the oil job from about 70 to about 60.
12. On Dec 15, did the CR-V's maintenance screen really show B1237 with 90% oil life? The mechanic says that pairing is unusual, from general technician knowledge (the repo research doesn't cover it). Your two Dec 15 photos show the odometer, not the Minder screen.
13. How many photos do you actually swipe through on a step? Would your own last photo first, then the exact-car photo and one manual figure, with the rest after them, suit you?

## Appendix: who was on the board and what each checked

Chair, product and owner advocate. Read PRODUCT-DIRECTION, ORIGINAL-HANDOFF, LOCAL-STATUS, IMPLEMENTATION-HANDOFF, SERVICE-UX-PLAN, the Dec 14 master audit, CLAUDE.md, AGENTS.md and all 45 memory files. Read needs, organizer, journey and execution code. Made read-only API calls against dev (:8031, copied from production on Dec 18) and ran one read-only query on `garage_dev`. Ran scratch scripts that call only pure domain functions, to count screens and find when the organizer fails. In the final round, checked the members' amendments against the files they cited (`backup.sh`, `report-rows.ts`, `journey-steps.ts`, `guided.ts`, `sources.ts`, `photo-view.tsx`, `visit-rules.ts`, `wheel-area.ts`, `needs.tsx`, `visit-actions.tsx`, `integrate-guided.mjs`, `T-BRAKE-FLUID.json`, `H-TRANS-FLUID.json` and the CARFAX file). Never touched production, and didn't run the test suite.

Mechanic. Read every active job in `src/content/guided-research.json` and checked the torques, quantities and fluid specs against `specifications.json`, the verification ledger and the procedure records for brake fluid, oil and lifting. Read the needs and schedule code and rules. Ran the needs logic on labeled synthetic data and ran the organizer on small and real job sets. Ran three fast test files (84 of 85 pass; the failure is the parked pad test). Didn't watch the clips or check photo marks.

UX, visual and interaction. Read the cognitive-load, layout and granularity reports, the round-4 mockups and the audits. Rendered dev (:8031 only) with headless Chromium at 390×844, with every write blocked, covering home, plan, prepare, your saved CR-V draft (tires, corner, fluids, oil steps 1 to 3), the Dec 15 visit and the Library. The render used a mouse pointer, not touch. Counted clips and photo marks from the content files. Didn't test on a physical phone, and didn't start or finish any job.

Editor. Read the style guide, terminology, the copy skill and the wording, warnings and dealer-report research. Dumped and read all 39 guides and counted paragraph lines, numbered items, referrals and name drift. Grepped the UI strings and ran `scripts/copy-scan.mjs` (0 strong, 47 weak hits). Didn't render screens or open images or videos, so rewrites that depend on photos are marked to check.

Engineer. Read compose, the Dockerfiles, the backup, restore, migrate, dev and test scripts, all 8 migrations, and the server store, files, records, planning, setup and router code. Ran the full fast suite (157 of 158 pass, the parked pad test failing) and a clean type check. Checked cron, timers, volumes, disks, file sizes and git with read-only commands. On production, read only the migrations table, the database size and the list of databases; row-level checks, including the saved draft's step list, used the dev copy. Traced the organizer failure with scratch scripts.

Nobody ran the integration tests, a build, the E2E suite, a backup, a restore drill, or a test on your phone.

## Sign-off

Chair: signs. Mechanic: signs, amendments applied. UX: signs, amendments applied. Editor: signs, amendments applied. Engineer: signs, amendments applied, no dissent.
