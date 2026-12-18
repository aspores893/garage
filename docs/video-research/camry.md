# Camry Hybrid (XV70) how-to video research

Status: 2026-12-12. YouTube's caption endpoint returned HTTP 429 for much of the session; candidates marked "not caption-checked" were judged from titles/metadata only. Owner rule since 2026-12-12: videos play in full with jump points, nothing is muted, so the "Cut" notes below only mark spans to skip when choosing jump points.

## Key finding: 12 V battery location

The 12 V auxiliary battery on the 2018–2024 Camry Hybrid is in the **trunk, right side, behind a snap-open cover**, not under the hood.
- Research agrees: `research/automotive/procedures/camry-hybrid/T-BATTERY.json` ("Right side of trunk behind 12 V battery cover", owner's manual pp451–452).
- Video agrees: Toyota Maintenance, JoU1ZKo5pBs, 2020 Camry Hybrid SE, 1:00–1:45 "if you open the hood … you will not find either hybrid battery, neither that small 12 volt battery … let's go in the trunk"; 2:30 "it's right here like in older Priuses … open this cover and we can see perfectly the 12 volt".
- Second confirmation: The Car Care Nut, 0GpbRdiI65A (2020 Camry Hybrid), 11:45–12:05 "most of these hybrids the batteries in the trunk in the case of the camry … 2020 … they made you a little nice door … batteries right here", footage of the trunk floor, right side.
- `camry:battery-replace` has no guided steps in `src/content/guided-research.json` yet.

## 1. Spark plugs (`camry:plugs`) — chosen

**https://www.youtube.com/watch?v=DPx_kY5T4kU** — The Car Care Nut, "How to Change Spark Plugs on Toyota's New Engine A25A and M20A", 10:41 (2021).
Local: `local-videos/camry-spark-plugs.webm` (720p VP9 + original English Opus track; the video also carries auto-dubbed audio tracks, which were excluded), `camry-spark-plugs.en-orig.vtt` (original English auto-captions), `camry-spark-plugs.en.vtt` (copy of en-orig; YouTube's "en" track for this video is a machine re-translation and was not used).

Why: Toyota master tech, A25A Dynamic Force, clear close footage of cover, connectors, 8 mm coil bolts, 14 mm plug socket, torque wrench on plugs and coils. He states the procedure is the same for hybrid and non-hybrid A25A (0:15, 7:38).
Difference: the car on camera is a **gas A25A-FKS** (12 V battery visible under the hood at 0:20), not the hybrid. The top-of-engine access (beauty cover with oil-filler hole, four coils in a row, 8 mm coil bolts, 14 mm plugs) is the same as the A25A-FXS in the research (GTY773444). The video never mentions switching the hybrid system fully off; the app's step text carries that.

Rejected:
- fRE28tM6C2o, Pro Tips Plus, "2018-2025 Toyota Camry Hybrid SE 2.5L (A25A-FXS) Replace Coils and Spark Plugs", 8:30 — footage is a 2025 Camry (XV80, different generation); recommends anti-seize (4:45) and dielectric grease on the insulator (5:00), against Toyota's "no added lubricant"; torque only on screen.
- ObS_-O12KkU, Meegs304, "How to Change your Toyota Camry Hybrid Spark Plugs", 7:31 (2019–2021 Camry Hybrid) — blows the wells out with air, runs plugs and coil bolts with a power tool, dielectric grease in the coil boots (4:30–5:15), two-person banter with little instruction. Its "15 ft-lbs" (3:45) matches Toyota.
- lrFOA1a7DAM, Red Beard Auto Hub, "Toyota Camry Spark Plug Replacement 2018–2024 2.5L A25A-FKS", 4:39 (2018 gas Camry) — almost no narration; states "18 newtons or 13 ft-lb" (2:45–3:00), Toyota is 20 N·m.
- 6EXs-HoUFAA, Only Smith Stuff, 2021 Camry Hybrid "real time", 14:15 — not caption-checked (YouTube 429); real-time format is longer than needed with The Car Care Nut available.

Clip map (times m:ss, from en-orig word timings; frames checked on 5 s contact sheets):
- `remove-coils`
  - 2:25–2:39 cover off. "let's grab this cover pull it off it just pulls off has three tabs right here comes right out" (2:33–2:38).
  - 3:00–3:46 connectors, four 8 mm bolts, coils out. "let's remove these connectors" (3:16) … "let's remove the four eight millimeter … bolts" (3:26) … "let's pull the coils out … also has that rubber seal … make sure that comes out with" (3:33–3:45).
  - Not shown: checking plugs/codes with a scan tool.
- `remove-plugs`
  - 4:22–4:28 "let's remove the spark plugs to remove them you will need a 14 millimeter [socket]".
  - 4:50–5:40 plugs loosened and pulled with ratchet and extension (footage). **Mute audio** (see differences).
  - 5:46–6:38 old plug inspection. "this is a perfectly healthy spark plug … the electrode inside is clean and the threads are dry" (5:51–6:06); "if this spark plug is wet you're going to want to investigate is it wet with fuel is it wet with oil" (6:13–6:19).
  - Not shown: cleaning around the wells, gap check on new plugs (no gap stated anywhere in the video).
- `install-plugs`
  - 6:58–7:13 hand-threading new plugs. "let's install the spark plugs … do not use anything on the threads of the spark plug just install the spark plugs as is" (6:58–7:13).
  - 7:24–7:50 torquing plugs; on-screen "SPARK PLUG TORQUE IS 15 FT LBS". "all the spark plugs are torqued to 15 foot pounds" (7:33).
  - 7:50–8:29 coils in, seal check, coil bolt spec. "make sure that rubber seal … is there" (7:56); "the torque spec for these is 66 inch pounds not foot pounds … 5.5 foot pounds" (8:21–8:29); on-screen "COIL BOLTS TORQUE: 66 INCH LBS (5.5 FT LBS)".
  - 8:45–9:25 torquing coil bolts, plugging in connectors. "we have 66 right there inch pounds" (8:45); "one gray connector one black connector … let's plug those in" (9:03–9:21).
  - 9:25–9:48 cover back on. "line up [the] opening for the fill hole first then kind of move it around until the [clips] start and then push it down" (9:33–9:45).
  - Not shown: start-and-check, learning reset.

Numbers vs Toyota (T-PLUGS: plug 20 N·m, coil bolt 7.5 N·m, gap 0.7–0.8 mm):
- 7:33 + on-screen ~7:35–7:50 "15 foot pounds" = 20.3 N·m. Agrees (app shows 15 ft-lbs (20 N·m)). Keep.
- 8:21 + on-screen ~8:25 "66 inch pounds … 5.5 foot pounds" = 7.5 N·m. Agrees. Keep.
- 8:29–8:45 "if your torque wrench doesn't go that low … take it to the lowest setting … you do not want to exceed seven" — invites going above 7.5 N·m (7 ft-lbs = 9.5 N·m). **Cut or mute.**
- 1:00–1:15 interval "120 000 mile or 10 year … could have a 60 000 mile" — intro, not in any clip.

Procedure differences (flag for the owner):
- 4:53–5:39 he advises removing plugs with the engine **warm** ("drive the car park it wait a couple hours"); the research says engine cool. Spoken over the plug-removal footage: mute that span.
- 4:13–4:22 "doesn't matter if you mix these up [coils]"; the app says keep them in order. Harmless (coils are identical) but contradicts the step text: outside the clip ranges above.

Cut: 0:00–2:10 intro and genuine-parts talk; 2:14–2:33 cover-noise explanation; 2:39–3:00 noise comparison with music and title card; 3:46–4:13 three-wire coil tangent; 4:28–4:50 Snap-on/Amazon affiliate; 6:38–6:58 factory-plug mark; 7:13–7:24 torque-wrench affiliate; 9:48–end outro.

## 2. Engine air filter (`camry:engine-filter`) — chosen

**https://www.youtube.com/watch?v=QglEq_hIa6I** — Karrs Kars, "18-24 Toyota Camry Hybrid Engine Air Filter Replacement How To", 1:27 (2025).
Local: `local-videos/camry-engine-air-filter.720p.mp4` (H.264 720p + original English AAC; no 720p VP9 offered, only 360p VP9), `camry-engine-air-filter.en-orig.vtt` (saved from YouTube's "en" track; en-orig was rate-limited (429) at fetch time).

Why: a **2018 Camry Hybrid** (XV70, A25A-FXS), the same airbox, two clamps and two rear guide tabs described in the research. Short and on-task. Handheld phone footage, a little shaky, outdoor light.

Supplement (already local): The Car Care Nut 2020 Camry Hybrid, `local-videos/camry-hv-filter.webm`, 7:53–8:47 shows the same airbox opened, the filter inspected and "always look inside the box before you reinstall your air filter if you see a lot of leaves and debris do consider vacuuming them out" (8:31–8:43). Useful for the inspect / wipe-out-the-box items the short video skips.

Clip map:
- `remove-element`
  - 0:15–0:44 "first you unlatch those two. Then there's these two pieces right here. We need to pull this up and pop it off. That right there is your engine air filter. Grab it and take a look. It's pretty dirty." (0:15.7–0:39).
  - Supplement `camry-hv-filter.webm` 7:53–8:30 "you just pop two tabs and the filter is out this filter looks okay it's not brand new clean".
  - Not shown: "note which side faces the engine".
- `fit-element`
  - Supplement `camry-hv-filter.webm` 8:28–8:47 look inside the box, vacuum leaves (quote above).
  - 0:44–1:10 "to put it in, just set it in like so. And we're putting this back together. Make sure that these two tab pieces are in those holes. Push this down and then pop these clips back on. And that's how you do it." (0:44–1:10).
  - Not shown: checking the seal all the way round.

Numbers vs Toyota: none in the Karrs Kars video except prices (1:10–1:22, "$50 to $100 … $10 to $20"). Supplement 8:11–8:18 "recommended for replacement around 30 000 miles": matches Toyota's normal-schedule replacement; the owner's own interval is 15k. Not in a clip range.

Skip: 0:00–0:15 intro and Amazon link; 1:10–end prices and outro.

Rejected:
- s9i39WT2aQU, Friendly Mechanic, "Toyota Camry How To Replace Engine Air Filter 2018 - 2023", 3:34 — caption-checked: a 2020 Camry **V6** (different airbox, removes the intake hose and sensor connector). Wrong engine.
- PMxHBSCx7sc, TDTVGarage, "2018-2023 Toyota Camry Hybrid: Air Filter Replacement", 1:12 — same generation; not caption-checked (429). Kept as an alternate.
- 7eYYP1-D_I0 (How It's Fixed), fsXH0BXYvC0 (Morozov), T8gTr6Z4Ra0 (603 Mechanic vids), L6jGA8Qt3J8 (Karrs Kars gas) — 2018–2024 Camry, engine not confirmed as the hybrid; not caption-checked.
- oTU5WBRMay0 (2025 Camry Hybrid), aVlk6C_fl3U (2024 non-hybrid) — 2025 is a different generation; the other is not the hybrid.

## 3. Cabin air filter (`camry:cabin-filter`) — chosen

**https://www.youtube.com/watch?v=Gvg_NQSAN6o** — TRQ, "How to Replace Cabin Filter 2018-2024 Toyota Camry", 3:19.
Local: `local-videos/camry-cabin-air-filter.720p.mp4` (H.264 720p + English AAC; no 720p VP9 offered), `camry-cabin-air-filter.en-orig.vtt`.

Why: studio-lit, steady close-ups of the XV70 glove box: inner panel, filter cover, case with UP marks, filter out of the case's guides, new filter in, everything back. The cabin filter housing is the same on every XV70 Camry (hybrid and gas). Narration follows the app's order step for step.

Clip map:
- `open-covers`
  - 0:10–0:36 "on the passenger side … access the glove box … empty any of the items inside the glove box … right inside the back here is going to be a cover, and there's going to be a little tab on the side here. Simply push that over and pull this out." (0:10–0:36).
  - 0:36–0:57 filter cover. "inside here, we have the cabin air filter area. And we need to remove this … there's going to be these little tabs that pinch" (0:36–0:53).
- `remove-case`
  - 0:52–1:26 "Also note that it says up, so the air filter itself has air going from the bottom up. Grab the filter tray. Slide this out. Now, we need to remove the filter from the tray. And there's little tabs on the top that kind of hold the filter in the tray … fold this up and peel it up and out." (0:52–1:26).
  - Not shown: looking the old filter over (the old filter is shown briefly at 0:00 as the thumbnail shot).
- `fit-new`
  - 1:26–1:56 "grab the new filter. And the filter has an arrow facing up on the side of it. So, make sure that that's facing upward … slide that into position … press that in" (1:26–1:56).
  - 1:56–2:14 case in. "Make sure that the tray itself says up and it's facing you. Slide that tray into place. Push it all the way in." (1:59–2:11).
  - 2:14–2:58 covers back. "install the two tabs on the left-hand side and then swing the right side in and press it in … grab the cover, slide in the tabs … snap it in. Install your glove box items and close the glove box" (2:14–2:58).
  - Not shown: running the fan to check airflow.

Numbers vs Toyota: none.
Skip: 0:00–0:10 intro and logo; 2:58–end TRQ advertisement (brake and strut footage).

Rejected:
- tqkHUNRfyno, Friendly Mechanic, "Toyota Camry How To Replace Cabin Air Filter 2018 - 2023", 2:48 — caption-checked, correct housing (2020 Camry) and same steps, plus "quick check inside the housing … no debris … no leaves" (1:52–1:59). Kept as an alternate; TRQ's footage and narration are clearer.
- The Car Care Nut 0GpbRdiI65A 8:47–9:45 and 11:31–11:45 (2020 Camry Hybrid, already local) — inspection only, "very hard to film", emoji "DEALERSHIP MESS UP" overlays at ~9:05.
- G3Ypj244Ib8 (Filterheads, 2021 Camry), n4cglUsk6yU (ihackmacs "[Corrected]"), GhnkSSBKl5Y / Xk3RLfcNx5A (Oil Light Reset), 6NZVNryfo-I (Meegs304), UuuRs8mbN1o (603 Mechanic vids), BtYWNRe1694 (Morozov) — same generation, not caption-checked. 11nI8Ax7GYo (2025 Camry) — different generation.

## 4. Hybrid battery intake filter (`camry:hv-clean`) — chosen

**https://www.youtube.com/watch?v=0GpbRdiI65A** — The Car Care Nut, "Newer car DIY inspection Camry Avalon HV fan filter and Dealership messed up!", 15:20 (2021).
Local: `local-videos/camry-hv-filter.webm` (720p VP9, English Opus), `camry-hv-filter.en-orig.vtt`, `camry-hv-filter.en.vtt` (copy of en-orig).

Why: Toyota master tech on a **2020 Camry Hybrid** (XV70, A25A-FXS), rear-seat passenger-side intake, the exact cover, clip and filter in the research ("below right side of rear seat"). Part number shown on screen: G92DH-33050.

Clip map:
- `vacuum-grille`
  - 1:43–1:57 location only. "we are on the passenger side of the car on the back seat on the corner of the back seat this is the intake for the fan that cools the hybrid battery which sits underneath the back seat".
  - Not shown: vacuuming the grille in place, switching READY off.
- `clean-filter`
  - 1:57–2:38 clip out and cover off. "there is one clip that holds this panel up you're going to use a flathead … or a phillips screwdriver this is a plastic screw … go behind it with a screwdriver and pop it out … grab the edge like so and then we're gonna pull the whole panel out" (1:57–2:35).
  - 2:58–3:21 filter off the cover. "the filter is on the back … you're going to pull this tab first and then … two more tabs here and then the whole thing just kind of comes off" (3:00–3:20).
  - 3:21–3:22.5 "you can vacuum this guy" can be kept only if cut before "you can use compressed air" (3:22.6). Simpler: end the segment at 3:21.
  - Not shown: vacuuming the filter (he demonstrates compressed air instead, and fits a new filter).
- `refit-filter`
  - 4:17–4:41 filter onto the cover. "look at these two tabs first and look at the two openings in the filter … install them here first … two more tabs here … and then the last one at the very top" (matches the research: two claws, then three).
  - 4:43–5:36 cover and clip back in. "this side which has this little tab … that's gonna go in first … line up all the tabs … give it a tap … install this piece first … then the plastic screw … just put it give it a push" (4:45–5:34).
  - Not shown: warning-message check.

Conflicts with the research (Toyota: vacuum only; never compressed air, water or liquid on the filter):
- 3:22–3:25 "you can use compressed air" and 3:35–3:52 compressed-air demonstration on the filter. **Cut.** (3:25–3:27 "do not use water because it damages the filter" agrees.)
- 4:05–4:17 "you can clean this [grate] with water because it's just a piece of plastic". Not in the app's procedure. **Cut.**
- 2:39–2:58 shows the area behind the cover and suggests wiping the fan housing with a rag; the app says touch only the cover and filter . **Cut.**
- No numbers in this segment.

Cut: 0:00–1:43 intro and inspection-interval talk; 3:21–4:17 compressed air, part-number card, new-filter unboxing, grate washing; 5:36–end (oil level, coolant, engine air filter, cabin filter, 12 V battery, dealership stories).

Rejected / not needed:
- 5pcvpp_lvjA, Tosaw's Tips, "Hybrid Battery Filter Replacement 2018-2024 Toyota Camry Hybrid", 5:33; qjXmRUsEDi8, LaShpitz, "Camry Hybrid 2018+ Battery Cooling Fan Filter Replacement / Cleaning", 2:28; qdHFdRhCxP8, Adam M., 4:26; 3dD057PZtXw, Original Bumbu, 1:46 — same generation, but not caption-checked (YouTube 429); The Car Care Nut covers the job on a 2020 Camry Hybrid.
- ClZs4Rl0enI (2025 Camry), 1_hoINgDEek (2025–2026 Camry), 2l8rc4t7VFc / JIyUIGVAvBE (2012–2017 Camry), 0vwgmIsAefY (2007–2011 Camry) — wrong generation, different access.

## 5. 12 V battery replacement (`camry:battery-replace`) — chosen

**https://www.youtube.com/watch?v=RgvZQedgpdY** — Gearmo Auto, "2020 TOYOTA CAMRY HYBRID BATTERY REPLACEMENT + HOW TO JUMP DEAD BATTERY + ACCESS BATTERY", 11:15 (2024).
Local: `local-videos/camry-battery-replace.720p.mp4` (H.264 1280x576 + original English AAC; no VP9 above 360p offered), `camry-battery-replace.en-orig.vtt`.

Why: the only candidate that shows the whole swap on an XV70 **Camry Hybrid** (2020 SE, 2.5). Trunk, right-side corner panel, vent tube, 10 mm terminal nuts, hold-down bolt from below, Toyota TrueStart replacement. Location agrees with the research (T-BATTERY, owner's manual pp451–452) and with the two other videos above. Footage is pillarboxed vertical phone video, adequate but not studio quality.

The task has no guided steps yet (`steps: []`), so the map is by action:
- Jump-start terminal under the hood and trunk key access: 0:00–1:21 (not part of a replacement; skip unless a dead-battery step is wanted). "take off this fuse panel … there's a little terminal right here … put your positive … and put your negative one on one of these strip bolts" (0:15–0:40).
- Open the cover: 1:21–1:42 "your battery is back here under this corner panel … we're going to remove it by undoing those two tabs … and there's your battery".
- Disconnect: 1:47–3:28 vent tube off, negative first, then positive. "unplug this little vent … start with the uh negative terminal … this is a 10 mm" (1:48–2:14); "tuck [a rag] in so it's not like hitting the frame" (2:45–2:57); "a 10 mm wrench and I'm loosening that nut … wiggle and pull this whole thing off" (3:07–3:18).
- Hold-down out, battery out: 3:28–4:49 "battery clamp we got to remove down here … it's a 12 mm bolt … an extension helps … try not to hit any of the battery terminals" (3:30–4:03); "push the terminals to the side and try not to stress them" (4:38–4:44).
- New battery in, hold-down: 4:49–6:27 and 6:48–7:30 "match your new one up … keep wires and vent tube out from under it" (5:20–5:53); "this battery hold down I put it in first … the little L piece goes on the back" (6:04–6:27); "hand thread it … just get it snug and then … shake the battery … make sure it doesn't move" (7:09–7:27).
- Reconnect: 7:30–9:02 positive first, then negative, then vent tube. "let's start with the Positive clamp … 10 mm" (7:42–7:57); "the negative … make sure these clamps go down as far as they can" (8:16–8:41); "put our vent tube back on important that you get the vent tube on" (8:55–8:59).
- Cover back on and after-start: 9:02–9:47 "put these tabs right here on this side in first … lower it down should clip into place" (9:08–9:32); "let your radio do like a reset you might have to reinitialize your power windows" (9:35–9:44).

Numbers (the research has no Toyota torque for the 12 V terminals or hold-down, so nothing to compare; nothing is muted per the owner's rule):
- 3:35 hold-down bolt "12 mm"; the Toyota Maintenance video (JoU1ZKo5pBs, 6:45) calls it "a 14 mm bolt". Conflict between videos; confirm on the car.
- 7:15–7:24 hold-down "doesn't have to be Mega tight … just get it snug"; 8:02–8:05 terminals "pretty snug and then maybe like a quarter turn more". Not Toyota values.
- 5:00–5:10 old battery "345 CCA", new Toyota battery "540 CCA … per my VIN". Battery rating; the app records the label rather than a fixed value.

Skip: 6:27–6:48 subscribe plea and Auxito LED sponsor read (with a promo card); 9:47–end LED sponsor read.

Rejected:
- JoU1ZKo5pBs, Toyota Maintenance, "Toyota Camry Hybrid 12 Volt Aux Battery Location, Testing, Replacement", 11:08 (2020 Camry Hybrid SE) — caption-checked. Good for location and testing (2:30–6:30), but replacement is only described verbally over a still view (6:30–7:55). Useful later for the 12 V inspection/test job (`camry:battery`).
- btxHMrd7sWE (603 Mechanic vids, "2018-2023 Toyota Camry Battery Replacement"), hWZYc5i4uDg (TheOGbuilds, "2018-2024 Toyota Camry Battery Replacement"), ycfR-6P9lko (J. Allen Toyota, "2018-21 Camry") — titles do not say hybrid; the gas Camry battery is under the hood, a different location. Not caption-checked.
- 9VfxY3Lzwhg (RAV4 Hybrid), Pn_DmxEGq-M (2025–2026 Camry Hybrid), CTPI89AMf40 (2012–2017 Camry Hybrid) — other vehicle or generation.

## 6. Tire rotation (`camry:rotate`)

The first pass missed these; a second search on 2026-12-12 found two XV70 videos. Jacking stays with j8tzZTviVnU (`camry-jack-points.webm`).

Selected:
- YuolOpCpjZ4, Keep Right At The Fork, "Toyota Camry 2023 tire rotation FWD", 5:25 (720p H.264, no narration, frame-checked). Breaker bar on the ground (3:16–3:52), jack and stands, impact removal (4:18–5:14), then a text card: "Apply torque per specs (76 ft lbs) after the vehicle is off the jack stand" (5:17–5:25). His 30 and 50 ft-lb passes on the stands are his own habit. Used for loosen, remove and torque.
- VV11vTfXPnY, Wiseman Automotive, "2020 Toyota Camry oil change/maintenance life reset and tire rotation with torque specs & tech tips", 27:02 (2020 Camry Hybrid, shop lift, caption-checked). 5:11–5:52: "torque spec for the lug nuts is 76 foot-pounds", holds the top of the tire while starting the bottom nut, star pattern. Tightens with an impact and torque stick; the guide snugs the nuts and torques them on the ground. Used for mounting.

Rejected:
- RD8c2q-wPd8, Asanko vlogs, "Tire Rotation Toyota Camry 2021", 3:20 — 360p only, no captions (no narration). Rejected.
- IDb8DlG2tC8, Hardway Learning, "How to Rotate Tires Toyota Camry DIY", 4:48 — caption-checked: 2016 upload (XV50 or older), swaps the fronts side to side, tire iron from the spare kit, "drive 50 miles" re-torque, no torque value. Different generation and pattern. Rejected.
- zx4Km3d__zM (Kangol Automotive, 1:05), Ey9UDiCQ1Ew ("No Jack Stands Required"), mGMHYIZ1Q5k / tFOuYqr65uc / fsAzVaX3-sM (generic cars), yTZ8gOd57H8 (RAV4), zVoQ9GafBlM (Prius), zlh6lLfIJ3I (Corolla) — not a Camry, not XV70, or against the app's stands-under-the-car setup.

## Files downloaded (`local-videos/`, gitignored)

| Job | Video | Captions |
|---|---|---|
| `camry:plugs` | `camry-spark-plugs.webm` (VP9 720p) | `camry-spark-plugs.en-orig.vtt`, `.en.vtt` (copy) |
| `camry:hv-clean` (+ engine/cabin supplement, 12 V location) | `camry-hv-filter.webm` (VP9 720p) | `camry-hv-filter.en-orig.vtt`, `.en.vtt` (copy) |
| `camry:engine-filter` | `camry-engine-air-filter.720p.mp4` (H.264; no 720p VP9) | `camry-engine-air-filter.en-orig.vtt` |
| `camry:cabin-filter` | `camry-cabin-air-filter.720p.mp4` (H.264; no 720p VP9) | `camry-cabin-air-filter.en-orig.vtt` |
| `camry:battery-replace` | `camry-battery-replace.720p.mp4` (H.264 1280x576; no VP9 above 360p) | `camry-battery-replace.en-orig.vtt` |
| `camry:rotate` | `camry-tire-rotation.720p.mp4` (H.264 720p), `camry-oil-rotation-wiseman.720p.mp4` (H.264 720p) | `camry-tire-rotation.en-orig.vtt`, `camry-oil-rotation-wiseman.en-orig.vtt` |

All audio is the original English track (auto-dubbed tracks excluded).
