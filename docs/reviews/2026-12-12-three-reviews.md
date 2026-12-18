# Three reviews of the live app (2026-12-12)

The owner felt the procedures were "patchwork" and the app was "LARPing as what it should be", but didn't want a rewrite. Three read-only reviewers looked at the running dev app (390 px) and the content. These are their suggestions, condensed; screenshots were in the session scratchpad (not kept). Nothing here is decided. The owner picks what to do.

## What all three found (shared causes)

1. **Three sources per screen that disagree.** Manufacturer text, a YouTube clip and a third-party photo each show a different setup (ramps vs stands, shop lift vs jack, check-valve bottle vs hose). `step-clips.json` notes about 50 procedure conflicts across 85 clips; STEP-VIDEO-PLAN step 3 ("rewrite the steps to follow the videos") was never done.
2. **Research shown raw.** "Toyota says…", "Honda's way is…", "approved lift", "donor cap", "match to Honda's figure", reference-only amounts ("not a refill amount", overhaul capacity), manual callouts ("callout *3"), page references, a dot on every part, kPa only.
3. **The same action written differently in every job.** Lifting, chocks, lowering, panel names ("under cover lid / lower access panel / undertray"), the airbox side, "tools out". One shared row per action per car would remove most of the patchwork.
4. **The generator merges text without editing it.** Detail equals label, doubled paragraphs, wrong Normal cues, six-paragraph rows, title-only checkboxes. A lint in `integrate-guided.mjs` would catch most.
5. **Choices left to the owner that the app could make.** Front or rear first, shifter layout, "if you kept the old filter", Techstream or not.

## Step wording

1. Camry raise: "Toyota says to jack it in N…" never says how to reach N without READY. Write the actual action (verify against the owner's manual power-switch section). One chock phrase.
2. Oil step 1 (both cars): warm up then cool down reads as a contradiction; no step opens the hood. Follow the videos: short drive, park, open the hood.
3. Rotation rows repeat their label as detail or don't match it ("Mark the original position :: Lay the wheel flat"). Add "Breaker bar" to the tools.
4. Raising all four: fix the order (front first, then rear at the hitch); the CR-V "For the rear, shift to P and chock the front wheels" can't be followed once the front is up.
5. CR-V CVT and differential are written for a shop lift ("approved lift", tool "Level vehicle lift"). Reuse the CR-V raise rows.
6. CR-V CVT fill follows Honda's lift procedure, not the videos (lower, pour, raise again). Missing "crack the check bolt first". "donor cap". One row holds six paragraphs.
7. Oil numbers that distract: dry capacity, overhaul capacity, "4.4 qt if you kept the old filter". The CR-V oil-only job checks the filter for drips. Name sockets (Camry 10 mm cover, 14 mm drain; CR-V 17 mm drain).
8. Camry leak check leads with Techstream; most owners take the "No Techstream?" path.
9. Common-sense reminders still present: "park level", "Park on level ground", "park outdoors", "area ventilated", duplicate "tools out" rows.
10. One part, several names (CR-V lower panel; Camry oil cover; airbox "front left" vs "driver's side").
11. Sentences about sources: "The 12 N·m figure you may see…", "A same-generation CR-V drained just under a US gallon", HDS reset wording.
12. Differential AWD check jargon ("service brake", "applications") and record-keeping written as steps.
13. Camry coolant: callouts, kPa-only pressures (show psi first), a repeated row, wrong Normal cue on the fill screen.
14. Library preview shows doubled instruction text (oil fit-filter, final-level).
15. Brake fluid narrates the video in third person ("He turns on the tester…", "off camera"); two empty CR-V steps.

## Step screens

1. Clip contradicts text (Camry raise on ramps; CR-V bleed bottle). Sort the ~50 conflict notes: different setup → cut that part; different order/method → change that line to match the video; tool-only → keep. (The jack-points clip replacement is in progress.)
2. The CR-V visit's one lift is the least guided screen: one checkbox repeating the title; the hitch jack point is hidden. Split lowering front/rear.
3. Wheel-nut torque tile with no action line; "Loosen the wheel nuts" and "Refit the wheels" are bare paragraphs.
4. Specs sit above the lines; reference-only amounts shown. Put each number on its line (mockup frame 05).
5. Fluid names render as giant number tiles ("Coolant Type **2**", "DOT **3**"): fix `specReading` in `src/ui/common.tsx`.
6. Warnings at the top of the screen instead of on their line; battery warning repeated.
7. Fluid-level screens check fluids the same visit replaces; skip those lines.
8. Seven identical white dots on every under-hood photo; the step's part only faintly spotlit. Show only the step's own marks.
9. Brake-bleed screens show a black 16:9 box; use a clip frame as poster.
10. CR-V oil-only job (Minder A) has no Watch step; fall back to the oil-filter clips for shared sub-steps.
11. "Watch step 0:57" opens a 2:29 reel stitched from two videos with chatter captions; play the current line's part.
12. Player controls collide on the phone (native captions over the scrubber; carousel arrows over the video).
13. Every line starts collapsed; auto-expand the first unticked line.
14. Four screen formats within one visit (lines, a title-only checkbox, a paragraph, a manual index figure).
15. Tools listed on unrelated screens ("Floor jack, Jack stands…" for refitting a lid); "Under-cover fastener tools" names no tool; the Minder block repeats; the dipstick timer sits after the last line.

## The journey around the steps

1. Home and Plan list research items, not jobs (20 rows for the Camry 80,000 service). Show the mockup's job rows (Oil change, Rotate tires, Wheel-off checks, Underbody checks, Fluid levels), tasks one tap inside.
2. Prepare is ~4,300 px tall (20 tool rows, a tasks list that repeats the plan). Put "To buy" first; drop the tasks list (mockup 03).
3. Spec tiles break on text values; research hedging shows.
4. Paused card says "8 service tasks, Step 4 of 31" when most is done. Name it by content, count jobs, say where the car is ("On four stands").
5. The step list splits jobs into pieces ("Replace brake fluid" four times); name actions, show Raise and Lower as their own rows.
6. Finish is greyed out until the odometer is typed, with no reason. Carry today's reading in; Finish jumps to the field.
7. A past visit shows less than its PDF and never says what's next ("Next: oil at 83,020 mi").
8. "View service record" opens a second, older page for the same visit.
9. One visit has three names (History list, visit page, CR-V "2 service tasks").
10. Log work misses the obvious rows (oil change); no Minder code entry for shop visits.
11. Tire visits say "Not inspected" next to measured tread.
12. History clutter: six "Tires and wheels" visits on Dec 6, two floor-mat visits on Dec 3 (likely testing); Trends shows raw dates and duplicates; empty tabs on the CR-V.
13. Library: every row "Owner check, 5–15 min"; "Factory procedure needed"; routine jobs not first; Quick reference has no tire pressure.
14. Plan task sheet: "With the guide / Without the guide" toggle and a "Your schedule" source row.
15. "Coming up" shows conditions never set ("If dusty roads") and the oil change twice.

## Already done the same day

- Plan: Select all / Select none (overall and per area).
- Owner schedule: oil 3,000 mi, cabin filter 10,000, engine filter 15,000, coolant, brake fluid and transmission fluid 30,000 (both cars); Minder and Honda time rules still apply, whichever comes first.
- Fuel additive (Hawaii / Puerto Rico) hidden from the conditions list.
- Tools in steps and Prepare as rows with the owner's own tool photos.

## Persona reviews (same day, after the fixes above)

### Tired beginner, Camry oil change start to finish
Top changes, ranked:
1. Review: Finish greyed out by an empty odometer, no reason. Ask the odometer once (step 1, already in the driver's seat, or Plan), carry it to Review; if empty keep Finish tappable and focus the field. Never prefill a guess.
2. Auto-expand the first unticked line and fold ticked ones (mockup 05).
3. Put each number on the line that uses it (drain plug torque on "Refit the drain plug", 4.8 qt on "Pour in 0W-16", 1.5 L low-to-full on the dipstick line, in qt too). Move "without filter" and "dry fill" one tap away.
4. Techstream as a "Have it" item; show only the leak-check line that applies.
5. Ask the build month once (door-jamb label photo) and show one oil spec instead of a 3–5 line paragraph.
6. Prepare order: parts to buy first; tools collapse to "You have all 11"; drop Specs/Notes blocks (mockup 03).
7. Home: the "Coming up: Change oil and filter" row should open Plan with just that job.
8. Ramps clip and subtitle placement; "Watch step 0:42" vs player 0:58. (Ramps clip replaced the same day.)
9. Fixed photo aspect ratio so swiping to a short figure doesn't make the text jump; the Watch pill covers figures.
10. Tools in steps: either drop the rows or use a generic real reference photo until the owner adds one. Step 1: drop "park outdoors", untangle "warm up … let it cool".

### Impatient skeptic, quick errands
Taps/anger: "what does the CR-V need next" 4/5 (no answer: Step 21 of 31, ticked next step, "Also due" with no when, Plan shows 9 with no dates); torque lookup 2/5 (Quick reference works; it promises tire pressure that isn't there); logging a shop A1 4/5 (no Minder code entry, two oil jobs to choose from, Save pushed off-screen); History Dec 6 4/5 (seven rows, visit renamed, floating Log work over rows); tool photo 3/5 (tools in Library and "Tools and specs" aren't tappable; source IDs shown); dismissing 2/5 (swiping away Log work loses entries).
Top changes:
1. CR-V Home answers "what's next": "Add Minder reading" as the main prompt when none is saved; "Also due" matches Plan; show code and oil-life once entered.
2. Log work: Minder code chips (A/B/1–7) tick the matching jobs; merge "Change engine oil" and "Change oil and filter".
3. Log work fits one screen: date chips, Save pinned, Tire positions labelled optional, car name in the title.
4. History groups a day's visits into one row; row title matches the visit title.
5. Remove the persistent Resume bar on History/Library and the floating Log work button (mockup 02).
6. PDF on every visit as a share icon; fold "View service record" into the visit.
7. "Tools and specs" sheet: number tiles on top (mockup 04), tappable tool rows, no source IDs or overhaul capacity.
8. Library guides numbers-first; search "drain plug"/"torque" surfaces Quick reference.
9. Name the job on the resume card ("Oil change and brake fluid"); the counter matches the step.
10. Keep a half-filled Log work when swiped away; Undo for tool-photo Remove.

### Experienced home mechanic, four guided jobs
Verdicts: CR-V CVT: would not hand it over (a Honda lift-bay procedure pasted under a jack-stand video: "approved lift", "Level vehicle lift" in Prepare, the car lowered and raised again twice, warm-up then "let it cool", no buy quantity, "donor cap", 11-sentence "Cycle the selector"). CR-V differential: almost (plug order and "if the fill plug won't come out, leave the drain plug in" are right; lifting generic; drained/added in L while specs lead with qt; lowering buried). Camry rotation: yes (best of the four; "Mark the original position :: Lay the wheel flat", label-copy details, no placard psi shown). CR-V oil only (Minder A): yes (a proper job card) but no clips at all and leftover "and filter" text.
Top changes:
1. CVT and diff: a real raise step like the oil job's (front bracket, rear at the hitch, four stands, level); Prepare lists floor jack, stands, chocks instead of "Level vehicle lift".
2. CVT: one raise for the whole job; delete the lower/raise from fill and selector steps (the AWD fill clip stays raised).
3. CVT: one buy line in Prepare ("Honda HCF-2, 4.5 US qt"); fill step "Pour in about 4.5 US qt, then set the level at the check bolt".
4. CVT: settle the warm-up (the video drains it warm).
5. CR-V oil-only: reuse the verified oil-and-filter clips for the shared sub-steps; remove "and filter".
6. Drop "donor", "approved lift", "Match … to Honda's figure" and the caption "Use the Honda sequence and approved lift in this step".
7. Break CVT paragraphs into one-line actions; show the lever sequence seen in the clip, paddle/SPORT variant one tap away.
8. Name real tools (Phillips and flat-blade instead of "Under-cover fastener tools"); show drained/added in US qt (store L).
9. Rotation copy: real marking instruction; remove label-copy details; show the saved placard psi; torque on the torque line.
10. Captions above the player controls; hide provenance codes in Library guides; CR-V Library lists "Replace engine coolant" twice.
