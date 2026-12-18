# CR-V video research (2017–2022 CR-V, 1.5T L15B7, AWD, CVT)

Researched 2026-12-12. Videos are downloaded for private use into gitignored `local-videos/` (720p VP9 WebM plus YouTube captions `.en.vtt` / `.en-orig.vtt`). Times are m:ss in the source video, checked against the `.en-orig.vtt` caption text and 4 s contact sheets. Clip boundaries still need the frame-level corroboration in `docs/STEP-VIDEO-PLAN.md` before use.

Honda numbers used for comparison: spark plug 22 N·m (16.2 lbf·ft), coil bolt 12 N·m, new plug gap 0.70–0.75 mm (0.028–0.030 in), NGK ILZKAR8J8SY, small amount of anti-seize on original-type plugs; air filter lid screws hand-tight (12 N·m is the box mounts); lug nuts 108 N·m (80 lbf·ft).

Status: complete. All five jobs have a usable same-generation video; tire rotation needs one muted/cut torque section.

## 1. Spark plugs (`crv:plugs`)

**Chosen:** https://www.youtube.com/watch?v=OU_XfBSXH_k — jsRebuilds, "2017 - 2022 Honda CR-V 1.5T Spark Plug Replacement | Step-by-Step OEM Change", 4:36.
Local: `local-videos/crv-spark-plugs.webm` (+ `.en.vtt`, `.en-orig.vtt`).

Why: a 2017 CR-V 1.5T, same resonator/coil access as the guide. Real replacement with new NGK plugs (not a demo with the old plug). Close-up footage of clamps, the two 10 mm resonator bolts, the rear grommet slide-out, coil connector, coil bolt, plug socket, old/new plug comparison, a click torque wrench on the plugs, coils and resonator going back on. The spoken torque (16 ft-lbs) agrees with Honda's 22 N·m. Much of the middle is music only, so most clips will carry little narration.

Rejected:
- li72HnX-j-U Spencer's Garage (6:59): demonstration only, reinstalls the old plug, magnet pickup, "good and tight" with a ratchet, no torque wrench.
- OTxfvBABsZ0 Automotive Insight (4:19): good shop footage and shows anti-seize, but the static wide shot is dim and fast-cut; states gap "27 to 29 thousandths" (0.69–0.74 mm, Honda 0.70–0.75 mm) and greases the coil grommet with brake silicone. Best fallback source for an anti-seize segment (about 1:50–2:01, mute 2:02–2:08 gap line).
- YtPf2oC6M48 Pro Tips Plus (9:09): demo with the old plug, 9/16 in socket, fishes the plug out with the coil, dielectric grease on the insulator; torque only on screen.
- lcLV0oFakpk 603 Mechanic vids (9:47): states 14 ft-lbs (Honda 16.2), magnet pickup, reinstalls the old plug.
- wgEcOhpAm_Y Paul Naylor (24:11): states 13 ft-lbs, long fumbling with hoses and the socket, skips anti-seize.
- B-fBo7Ibva8 FatGuyBuilds (10:53): good anti-seize and plug socket footage but tightens by feel ("you don't even need a torque spec"), coil-boot replacement tangent.
- SIFiVkgq2TM / 4qYUMYX-zvc / 90RG2RR1BWg (10th-gen Civic 1.5T): not needed; a same-generation CR-V video exists.

Clip map (OU_XfBSXH_k):
- `remove-coils`: 0:24–1:28. 0:24 "first thing … remove these hoses by removing these clamps"; 0:49 "we got a 10 mm bolt here and a 10 mm bolt here"; 1:02 "behind this box, it's going to come out this way … slides in this slot"; 1:13 "now we have these four coil plugs. I'm just going to go ahead and unplug them"; 1:21 "10 mm bolt to take off this one coil".
- `remove-plugs`: 1:28–1:46. 1:28 "with that plug down there, I'm just going to remove that spark plug out"; 1:39 "got the old plug out. Here's the new plug … quick comparison. It's the right plug". No cleaning of the wells, no gap check, no plug inspection talk: text and photos carry those.
- `install-plugs`: 1:44–2:00 (thread by hand, 1:46 "thread it by hand first … 16 foot-pounds of torque"), 2:28–2:52 (2:28 "torque down the spark plugs at 16 ft-lbs", torque wrench visible 2:40–2:52), 2:49–3:34 ("we'll put all the coils back", coils and bolts, music only), 3:34–4:04 (resonator and hose clamps back, music only), optional 4:06 "Let's see how this sounds" (start-up). No anti-seize shown (text carries it; Automotive Insight 1:50–2:01 can add a segment).

Numbers vs Honda: 1:49 and 2:30 "16 ft-lbs" = 21.7 N·m, agrees with 22 N·m (16.2 lbf·ft); keep. Coil bolt torque not stated. No gap stated.

Cut: 0:00–0:24 intro and tool list (0:14 "10 mm extension" misstatement); 3:44 "You all right?" (off-camera remark); end card after 4:08.

## 2. Engine air filter (`crv:engine-filter`)

**Chosen:** https://www.youtube.com/watch?v=rgF72g6PH-Q — Enthusiasts Garage, "Honda CR-V Engine & Cabin Air Filter Replacement (2017-2022 1.5L)", 8:31. Engine filter part 0:50–5:30.
Local: `local-videos/crv-engine-filter.webm` (+ `.en.vtt`, `.en-orig.vtt`; 720p AV1, decodes with the tools ffmpeg). `crv-cabin-filter.*` are hard links to the same files.

Why: a 2022 CR-V 1.5T (presenter notes the 2.4, 2.0 hybrid and 1.5 airboxes differ). Four captive 8 mm screws loosened with a hand ratchet, box lid lifted, locating tab orientation explained, housing cleaned, genuine Honda filter fitted flat, screws started by hand and only snugged ("I will not use the leverage of this ratchet"). Hand tools only, new filter, steady close shots. On-screen note 2:55–3:05 on the duct gasket is useful.

Rejected:
- v2kbvqtjhb0 Mechanical Malarkey (1:50): correct 1.5T airbox and clean close-ups, but loosens and runs the screws down with a cordless power ratchet (0:36–0:44, 1:08–1:28); the guide says hand ratchet, hand-tight. Usable fallback only for 0:44–1:04 (lift lid, old/new filter).
- txNmT3L9TZw RickMakes (2:07): 2018 1.5T, new filter, but uses a Phillips screwdriver throughout, not the 8 mm socket.
- hsmjIYByUcg How It's Fixed (3:25): reinstalls the old filter (demonstration), hood-opening padding.
- A2s2K0nFr6g Virar Automotive (2:39): the car's airbox mount is broken and moves on camera ("mine is broken"); unclips a harness not in the guide.
- W52kCIv9liY Doing It For Yourself (4:47): AI-generated imagery, not real footage of the car. Never use.
- 0wfMAg6PvMY / Vzt5jpOZckM Paul Naylor, p_EpJfm3CEo JJ Central, c6AdVfhspi0 Jonny DIY: not transcript-checked; enough same-generation candidates were vetted.

Clip map (rgF72g6PH-Q):
- `remove-element`: 0:52–1:24 (0:54 "the airbox is located on the driver side of the engine compartment"; 1:05 "four 8 mm bolts … a ratchet with an 8 mm socket"; 1:19 "go around all four corners and loosen them up"), then 1:24–2:12 the loosening continues on screen under the counterfeit-parts talk (mute or cut), 2:12–2:47 (2:12 "the box should just pull straight up"; 2:20 "when you take the filter out it should come out with no effort"; 2:27 "this black tab faces towards the front of the vehicle and it will line up with this indent"; 2:44 "this is obviously very dirty").
- `fit-element`: 2:47–3:16 (2:50 "you really want to clean the inside especially the bottom of the air filter housing"), 3:27–4:56 (3:27 "this is the genuine Honda"; 3:37 "that locating tab … sit perfectly flat … fall right into place"; 3:51 "take … the top half of the box and push it down"; 3:55 "these screws … are retained by the top of the housing"; 4:05 "I like to use a Phillips head to get them started"; 4:30 "finish him up with the ratchet"; 4:43 "snug snug very little torque … I will not use the leverage of this ratchet"), 5:18–5:30 (5:18 "all four are tight we have our new filter it's oriented correctly").

Numbers vs Honda: none stated (no torque). Agrees with the guide's hand-tight lid screws.

Method differences: 3:16–3:27 "get your vacuum out vacuum in here" (guide: wipe with a clean cloth); mute that sentence or let it stand as an alternative. Uses a Phillips screwdriver to start the screws (4:05), consistent with hand-tightening.

Cut or mute: 0:00–0:50 intro and parts talk (0:22 says all 5th-gen cabin filters are the same; fine but not needed); 1:24–2:12 counterfeit-parts talk (keep picture, mute audio); 4:56–5:18 work-gloves talk (picture shows final snugging; mute audio).

## 3. Cabin air filter (`crv:cabin-filter`)

**Chosen:** same video, https://www.youtube.com/watch?v=rgF72g6PH-Q (Enthusiasts Garage), cabin part 5:32–8:28.
Local: `local-videos/crv-cabin-filter.webm` (+ `.en.vtt`, `.en-orig.vtt`), hard links to `crv-engine-filter.*`.

Why: 2022 CR-V (all 5th-gen share the cabin filter, 0:25). Steady shots of the damper arm unhooking, both side stops squeezed, lid tabs, old filter, new genuine Honda filter, "air always flows from top to bottom", lid "says UP", stops back past the opening, damper rehooked with a click, glove box closed. Matches the guide's order exactly.

Rejected:
- LvDfxEOjOY0 Virar Automotive (2:23): very good, tighter close-ups and clear "UP arrow indicates the cover, not the air flow" (1:37), but appears to refit the same filter, channel watermark, dealer shout-out. Best fallback.
- DZK_uOBAIbs Paul Naylor (2:51): correct content (airflow down, UP is for the lid) but slow, fumbling camera framing.
- 9u3B2Cm2MkY JJ Central (4:28): correct but long product talk (brands, charcoal, price) and "2017 to 2021".
- sGXT6t0DH9A, FH5AlHxcYCw, qnDl70dVd14, 8eWV_ruumCk: not transcript-checked; enough candidates.

Clip map (rgF72g6PH-Q):
- `lower-glovebox`: 5:40–6:43. 5:44 "open the glove box … take out anything that's in the glove box"; 5:55 "a little arm that is for the soft open feature … push it downward"; 6:11 "on the very back here we're going to squeeze the sides in and it will fall"; 6:28 "tabs on both sides of this door we're going to squeeze them inward simultaneously and pull the cover straight out".
- `remove-filter`: 6:43–7:02. 6:45 "behind that we have the cabin air filter nice and dirty". Does not mention noting the arrow; text carries it.
- `fit-new`: 7:02–8:25. 7:02 "genuine Honda cabin air filter make sure we take the bag off"; 7:13 "air flow direction air always flows from top to bottom"; 7:23 "it will push straight into the box"; 7:34 "it says up right there we're going to push it straight in you'll hear both tabs click"; 7:51 "push the glove box … close it just enough where those two tabs grab"; 8:03 "with the little hook on the end … pull it straight up now you'll get a nice click"; 8:14 "close the glove box". No fan/airflow check in the video; text carries it.

Numbers vs Honda: none.

Cut: 8:25–8:31 outro.

## 4. 12 V battery replacement (`crv:battery-replace`)

Note: this task is `mode: "record"` with no guided steps in `guided-research.json` (notes only: matching type/size incl. Auto Idle Stop type; negative off first, on last). The map below is by action, keyed to the H-BATTERY research, for a future guide.

**Chosen:** https://www.youtube.com/watch?v=1oENWhvo82A — The Battery Shop (Clarios), "Honda CRV (2017 - present) - New Battery Install", 5:02.
Local: `local-videos/crv-battery.720p.mp4` (720p H.264, the only 720p YouTube offers; cut from this) and `local-videos/crv-battery.webm` (360p VP9, same timeline), plus `.en.vtt`, `.en-orig.vtt`.

Why: a 2022 CR-V; the bay shows the 1.5T resonator box over the coils and the airbox beside the battery (engine not stated aloud; battery location and hardware are the same 2017–2022). Battery-maker studio production, steady close-ups, gloves and safety glasses, refers to the Honda service information. Negative off first, positive cap and cable, positive cable retainer, J-bolt hold-down, battery and heat shield out and in, terminal cleaning, positive on, negative on last. States no battery size or torque.

Rejected:
- 3F5VF3LrDXU 603 Mechanic vids (2:31): good and concise (wire holder, thermal blanket, "positive facing toward the front", reconnect positive then negative, drive to clear warnings 2:06–2:22); states "Group B51R" from the label (1:25), a size the research leaves unresolved. Best fallback.
- TkIVHhmEtUs Virar Automotive (5:21): says "battery size group H5" (2:09), a size not in the research; hood-opening and dealer padding.
- qt1NkW97uuQ 312Drive (3:30): a CR-V Hybrid; unplugs the negative-terminal sensor connector (the research says leave the sensor alone); "group 51 … 500 crank amps".
- gTsjat1wBPc RB The Mechanic (9:11), 4fY32WLWiJk Paul Naylor (22:46), ISM4wm_5YJc Auto Fix Guru, kTIIe5lagFk Dave's AutoDIY: not transcript-checked; enough same-generation candidates.

Clip map by action (1oENWhvo82A):
- Disconnect negative first: 0:50–1:13. 0:50 "with gloves and safety glasses on the first step is to loosen the fastener for the negative battery cable … 10 mm wrench … remove the negative battery cable … and set it off to the side".
- Disconnect positive: 1:13–1:46. 1:15 "open the protective cap and loosen the fastener for the positive battery cable"; 1:36 "loosen and remove the positive battery cable retainer".
- Remove hold-down: 1:46–2:22. 1:46 "remove the fasteners for the battery's hold down bracket a 10 mm wrench or deep well socket" (music only after 1:55).
- Swap battery: 2:22–2:49. 2:22 "remove the old battery and its heat shield"; 2:36 "install the replacement battery and heat shield".
- Refit hold-down: 2:49–3:19. 2:49 "reinstall the battery's hold down bracket be sure to engage the J bolts on both sides and then tighten the fasteners".
- Clean terminals: 3:19–3:51. 3:19 "always a good idea to clean up any corrosion on your battery terminals and cable clamps".
- Reconnect positive: 3:51–4:25. 3:54 "refasten the positive battery cable retainer"; 3:57 "reinstall the positive battery cable … don't pound these clamps on as that can cause internal battery damage".
- Reconnect negative last: 4:25–4:45. 4:25 "finally reinstall the negative battery cable onto the negative battery terminal and tighten its fastener".

Numbers vs Honda: none stated (no size, rating or torque).

Cut: 0:00–0:41 intro (0:26 "we always recommend checking with your manufacturer's step-by-step instructions"); 0:41–0:50 OBD memory-saver hookup (not in the research or guide; drop unless the owner wants it); 4:45–5:02 outro and logos. Music underlies much of the video; captions have gaps where only music plays.

## 5. Tire rotation (`crv:rotate`), wheel off/on and torque only

Jacking stays with the existing Paul Naylor jack video (BsP7V8WLkTA, `local-videos/crv-jack-points.*`).

**Chosen:** https://www.youtube.com/watch?v=_J1cDAlGMqg — RickMakes, "Rotating Tires on a 2018 Honda CR-V", 10:05.
Local: `local-videos/crv-tire-rotation.720p.mp4` (720p H.264; cut from this) and `local-videos/crv-tire-rotation.webm` (360p VP9, same timeline; YouTube has no 720p VP9/AV1 for it), `.en-orig.vtt`. `.en.vtt` is a copy of `.en-orig.vtt` (YouTube rate-limited the `en` track; for this English-original video the two are the same text).

Why: a 2018 CR-V (5th gen, 18 in alloys, five 19 mm nuts). Clear close footage of breaking the nuts loose on the ground, removing five nuts with the bottom one last, refitting the wheel flush, starting nuts by hand, snugging in a star pattern without leverage, "no grease or oil on your threads", then a click torque wrench in a star pattern with the car on the ground. Rotation pattern he reads from the manual matches the guide (fronts straight back, rears cross forward).

Rejected:
- GxZtz85FZGU Paul Naylor (7:33): same channel as the jack video and states 80 ft-lb, but the wheel removal, refit and torquing all happen off camera (jump cut 5:27 → 5:30, 6:58 → 7:00); uses a drill/impact to run the nuts.
- cRsQdxY9CHE Daily Rides Auto Repair (3:02): 2021 CR-V, but lifts one side at the side sill, removes and refits with an impact gun, no torque wrench shown, mostly music.
- rP8r3W57JBA MitchDom24 (8:59): no captions and generation not identifiable from metadata; not pursued.
- HVAWlKm3M_Q Long-Term Cars (42:18): A1/B1 service compilation, too long for this; not transcript-checked.

Clip map (_J1cDAlGMqg):
- `plan-pattern` (optional): 3:55–4:25. 3:58 "I looked in the manual … you treat it like a front wheel drive so the front tires will go to the back … you cross the back tires … the driver's side rear will go to the passenger front". Picture is the car on stands, so this is narration over a static shot; may not be worth a clip.
- `raise-support-all` (loosening only; jacking comes from the jack video): 0:36–0:58. 0:36 "the first thing you want to do is loosen up the lug nuts on all four wheels so just break them loose … the car is in park and the parking brake is on". Do not use 1:00–2:58: rear jack placed "under the differential" (2:14), which the guide forbids.
- `remove-wheels`: 3:01–3:55. 3:03 "you want to remove these five lug nuts and I like to leave the bottom one in last"; 3:44 "I'll put my foot here so it doesn't fall forward". No marking of positions or hub cleaning shown; text carries those.
- `mount-wheels`: 5:20–6:58, optionally to 7:11. 5:22 "mount the tires up … make sure the wheel is sitting flush"; 5:38 "I'll put a nut on the bottom to hold that"; 5:51 "tighten that as hard as I can twist with my fingers"; 6:42 "I'm not using the leverage of the wrench … I tighten in a star pattern"; 6:58 "you don't want any grease or oil on your threads". Mute 7:02–7:08 if the "brake clean" suggestion is unwanted.
- `torque-nuts`: 8:31–9:11 (or picture from 8:38). 8:31 "you want to put this on the socket and then you want to push down here and you want to push it until it clicks … we're going to do this in a star pattern". Lowering (7:14–7:48) uses subframe jack points and stands; use the jack video or text instead.
- `set-pressure`: not covered usefully (9:29–9:54 mentions door-placard pressures, see numbers). Skip.

Numbers vs Honda (lug nuts 108 N·m / 80 lbf·ft; pressures from the door placard):
- 7:52–8:31 "this is 83 foot-pounds I think is the torque on here … we want 83" with close-ups of the wrench scale set to 83 (8:00–8:31). Conflicts with 80 lbf·ft: cut the whole span (audio and picture).
- 9:13–9:26 "come back in … 250 to 500 miles later and then check retorque" plus on-screen text 9:16 "it might be more like 50-100 miles": not in Honda's procedure; cut.
- 9:34 "this car requires 33 front and 30 rear" (read from his placard; the guide says use your placard): cut.

Cut: 0:00–0:36 intro and affiliate tools; 1:00–2:58 jacking (rear jack under the differential); 4:25–5:20 generic tire wear and puncture-repair talk ("play it by ear"); 7:14–7:48 lowering with stands at subframe points and "get someone to help you" aside; 7:48–8:31 wrench setting at 83 ft-lb; 9:11 onward.

## Summary

| Job | Video | Local files | Conflicts to cut |
|---|---|---|---|
| Spark plugs | OU_XfBSXH_k jsRebuilds | `crv-spark-plugs.webm` | none (16 ft-lbs agrees) |
| Engine air filter | rgF72g6PH-Q Enthusiasts Garage 0:50–5:30 | `crv-engine-filter.webm` | mute counterfeit (1:24–2:12) and gloves (4:56–5:18) talk; vacuum line 3:16–3:27 differs from cloth |
| Cabin air filter | rgF72g6PH-Q Enthusiasts Garage 5:32–8:28 | `crv-cabin-filter.webm` (hard link) | none |
| 12 V battery | 1oENWhvo82A The Battery Shop (Clarios) | `crv-battery.720p.mp4`, `crv-battery.webm` | memory saver 0:41–0:50 not in research; task has no guided steps yet |
| Tire rotation | _J1cDAlGMqg RickMakes | `crv-tire-rotation.720p.mp4`, `crv-tire-rotation.webm` | 83 ft-lb 7:52–8:31; retorque 9:13–9:26; pressures 9:34; jacking under differential 2:10–2:16 |

All local files also have `.en.vtt` and `.en-orig.vtt`.
