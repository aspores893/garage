# Camry Hybrid coolant: Only Smith Stuff video research

Status: 2026-12-14. Supplement to The Car Care Nut's 2010 Prius video (`camry-coolant-3`, `_lWLMJ_4G24`) for `camry:engine-coolant` and `camry:inverter`. Caption-checked (YouTube original English auto-captions, word timings) and frame-checked on 1–5 s contact sheets plus single 720p frames. Times are m:ss (seconds in brackets). Numbers spoken are checked against Toyota; the app shows Toyota values only.

## Chosen video

**https://www.youtube.com/watch?v=dZ1eESMPQ5M** — Only Smith Stuff, "Toyota Camry Hybrid Coolant Change Tutorial", 7:55 (475 s), uploaded 2024-11-03. Description: "Learn how to change coolant in a 2021 Hybrid Toyota Camry!"

- Car: **2021 Camry Hybrid** (XV70, A25A-FXS), the same generation and powertrain as the owner's. Interior shots show the Camry dash, hybrid power button and "CAMRY" floor mat.
- Covers **both** circuits: engine coolant (upper radiator drain cock, radiator filler, EGR hose bleed, maintenance-mode run) and inverter coolant (lower radiator drain cock, inverter reservoir fill).
- Coolant: Toyota 50/50 Prediluted Super Long Life Antifreeze/Coolant, label readable at 2:56–2:58 [176–178].
- Car is on a two-post lift. No jack, stands, or under-cover removal on camera.
- Only other channel candidates: 6EXs-HoUFAA (Camry Hybrid spark plugs) and owFAwSTLsho / Q0yktwR56sg (oil, transmission fluid); no second coolant video for this car. Channel coolant videos for other cars (240Z, Impreza) are irrelevant.

Local scratch (untrusted downloads, not committed):
- `/tmp/claude-1000/s/283478856754/scratchpad/oss/dZ1eESMPQ5M.webm` — VP9 + English Opus. **360p only**: YouTube offers no 720p WebM for this video.
- `/tmp/claude-1000/s/283478856754/scratchpad/oss/dZ1eESMPQ5M.720p.mp4` — H.264 720p30 + original English AAC (formats 136 + 140-18), same timeline. Use this for clips, like the other H.264-only videos in `docs/STEP-VIDEO-PLAN.md`.
- `/tmp/claude-1000/s/283478856754/scratchpad/oss/dZ1eESMPQ5M.en-orig.vtt` — original English auto-captions with word timings. `dZ1eESMPQ5M.en.vtt` is a copy (the plain "en" request hit HTTP 429; YouTube's "en" track is the same speech).
- Contact sheets and key frames: `/tmp/claude-1000/s/283478856754/scratchpad/frames/` (`sheetNN.jpg` 5 s, `r2_<start>.jpg` 2 s, `s1_*.jpg` 1 s, `key_<sec>.jpg` 720p singles).

Format notes: 0:14–1:00 [14–60] is vertical phone footage, pillarboxed with a blurred fill and dark; the rest is landscape. Heavily cut; several actions happen off camera. Caption errors: "coant" = coolant, "ly brand" = Lisle, "leing cooling" = leaking coolant.

## Clip map by app sub-step

| Sub-step | Best span | Location clear? |
|---|---|---|
| open-caps | not shown (radiator cap removal only mentioned, 0:44–0:51) | no |
| open-cap (inverter) | not shown | no |
| raise-support | not shown (car already on a lift) | no |
| remove-undercover | not shown (covers already off) | no |
| attach-hose (engine, upper cock) | 0:14–0:36 [14–36] | poor |
| attach-hose (inverter, lower cock) | 1:40–1:56 [100–116] | **yes** |
| drain | 0:36–1:00 [36–60] engine; 1:56–2:08 [116–128] inverter | stream yes, cock poor |
| refit-undercover | not shown (mentioned 7:30–7:33) | no |
| lower-car | not shown | no |
| egr-hose | 3:34–4:00 [214–240] off; 4:56–5:44 [296–344] on | yes, best at 5:38–5:44 |
| fill (engine) | 2:16–2:28 [136–148] funnel on filler; 4:16–4:56 [256–296] pouring | **yes** |
| fill (inverter) | 2:28–3:20 [148–200] | fairly (tight close-ups) |
| squeeze-hoses | 5:46–6:00 [346–360] | no (squeeze not visible) |
| bleed | 6:00–6:12 [360–372] top off; 6:50–7:30 [410–450] maintenance mode + pedal | interior yes |
| finish-bleed (inverter) | not shown (stated 7:36–7:38) | no |
| caps-on | not shown | no |
| check-level | not shown | no |

Details:

- `open-caps`
  - 0:44–0:51 [44.3–51] over drain footage: "we had the uh radiator cap on there and it was creating a little bit of a vacuum so popped that off and picked up a little speed here". Cap removal is off camera. Engine reservoir cap never shown.
- `open-cap` (inverter): not shown. The inverter tank is seen with its cap already off at 2:32 on.
- `raise-support`: car is on a two-post lift; lift arm and tyre visible 1:02–1:12 [62–72]. Nothing usable for jack or stands.
- `remove-undercover`: not shown. Covers are off from the first underside shot; 7:30–7:33 [450.6–453] "we got all the coverage back on the bottom".
- `attach-hose` / `drain`, engine (upper cock)
  - 0:13–0:33 [13–33] "so there is a petcock up here we are going to open". He **misspeaks** "we are going to do the inverter coolant now" at 0:13 while working the engine (upper) cock; start any clip after 0:20 or the words will contradict the step.
  - 0:14–0:36 vertical footage: arm reaching up behind the silver lower radiator support, hose to the cock. Dark, blurred sides; the cock itself barely visible.
  - 0:36–1:00 [36–60] coolant running from the hose into the pan.
  - 1:02–1:18 [62–78] closing: "we're down to a slow drip … close off the first petcock on the radiator that was for the regular engine coolant". Seen from below with the lift arm; hand at the cock 1:10–1:12.
  - 1:22–1:35 [82.7–95.5] "there's two uh this lower one here … and the upper one so we did the upper one first which was for the radiator itself". Shaky upward shots; both yellow-green wing cocks briefly visible about 1:34–1:40 [94–100], blurred. Upper = engine, lower = inverter, which agrees with the app.
- `attach-hose` / `drain`, inverter (lower cock)
  - 1:40–1:48 [100–108] hose pushed onto the lower cock: "actually had to run the hose through this little hole and the uh core support". **Best drain-cock location shot**: yellow-green wing cock just above the silver lower radiator support with its round holes, hand on the wing (frame 1:48 [108]).
  - 1:48–1:56 [108–116] cock opened: "we're going to open the drain for the inverter coolant now and there it goes".
  - 1:56–2:08 [116–128] stream into the pan (close-up of the pan only).
  - 2:02–2:16 [122–136] "down to a small trickle here from the inverter so we're going to go ahead and close that one off too … we can take our hose off"; hand on the cock 2:08–2:14, hose off about 2:14–2:16.
- `refit-undercover`, `lower-car`: not shown.
- `fill`, engine
  - 2:16–2:28 [136.4–148] spill-free funnel on the radiator filler: "the ly [Lisle] brand funnels … I got the adapter for the radiator cap for the Toyota here". 2:26 [146] he points at the green adapter on the radiator filler at the front of the bay beside the radiator support: clear location.
  - 2:28–2:35 [148.6–155] "we already refilled the uh coolant reservoir for the engine": the first radiator fill happened **off camera**.
  - 3:16–3:32 [196–212] funnel re-seated on the adapter (yellow plug in the funnel).
  - 4:16–4:56 [256–296] Toyota coolant poured into the funnel while watching the EGR hose: "we're going to want to keep our coolant level higher in here than the highest point on the engine so we don't introduce any more air so we're going to pour this slowly" (4:18–4:37).
- `fill`, inverter
  - 2:28–2:30 [148–150] "and then here's the inverter coolant": he points at the white-capped translucent tank behind the A/C lines (frame 2:30 [150]).
  - 2:32–2:56 [152–176] tank close-ups at the low line; neck wiped with a rag. Tight framing, little surrounding context.
  - 2:56–2:58 [176–178] Toyota 50/50 Prediluted SLLC jug.
  - 2:58–3:20 [178–200] pouring through a funnel into the inverter tank; level reaches the line and goes above: "we're going to go ahead and top that off and actually overfill it a little bit cuz as it turns on it will actually uh suck a little bit more … we're at the full line there we're going to go a little fuller" (2:41–3:14). **Overfill: do not use the words** (see differences). 3:04–3:12 [184–192] is the clearest view of coolant rising in the tank.
  - 3:14–3:21 [194.7–201] "we will top that off as when we go into maintenance mode".
- `egr-hose`
  - 3:21–3:48 [201.6–228] "we need to open a bleeder spot essentially on top of the engine … this is the uh EGR valve here and it has water to it so we're going to back that off".
  - 3:34–4:00 [214–240] hose-clamp pliers slide a **spring clamp** back and the hose is pulled off the EGR valve fitting, under a rag. 3:48–4:01 "pull that off and as soon as we see coolant come out of there we're going to put that on".
  - 4:56–5:28 [296–328] "as soon as I turn the camera off … you can see here we have coolant coming out so we're to get that back on there": hose pushed back on under the rag; pink coolant visible on the rag.
  - 5:34–5:44 [334.8–344] "we're going to put our hose back hose clamp back right where it was". 5:38–5:44 [338–344] is the **clearest view** of the EGR valve, its water hose and the clamp, rag removed.
- `squeeze-hoses`
  - 5:47–6:00 [347.9–360] "we're going to do a little squeeze on the radiator hose if we can get hands down in there which uh doesn't look like that's going to happen on that side so let's see if we can do this one". Footage stays on the funnel and a hand reaching down beside it; the squeeze itself is not clearly visible.
- `bleed`
  - 6:00–6:12 [360.8–372] "top off the here keep that nice and full", pouring into the funnel.
  - 6:13–6:25 [373–385] recap (both drains, EGR hose, hose squeeze).
  - 6:25–6:50 [385.7–410] talking head: "put it into maintenance mode and then put the pedal to the floor and it will open all the valves … make sure that the air conditioning is off and … the climate system is actually off".
  - 6:50–7:09 [410.2–429] entering maintenance mode, interior: "ignition on … gas twice and park, brake to neutral, gas twice, brake back into park, gas twice, you see we have the code there". Power button 6:58–7:00; the cluster message is not legible at 720p.
  - 7:09–7:22 [429–442.8] "we're going to start the car and we put the pedal to the floor". 7:16–7:30 [436–450] a 20 lb dumbbell is set on the accelerator pedal to hold it down.
  - Not shown: fan cycling, topping up while running, heater, hot level, stop conditions.
- `finish-bleed` (inverter): not shown. 7:36–7:38 [456–458] "we let it bubble out we've topped off the inverter coolant" (stated only).
- `caps-on`, `check-level`: not shown. Outro 7:30–7:55 [450–475]: road test.

## Numbers vs Toyota

Toyota: engine coolant 6.4 US qt (6.1 L) reference capacity; inverter 1.9 US qt (1.8 L); Toyota Super Long Life Coolant.

- No quantities, torques, temperatures, pressures or intervals are spoken or shown on screen.
- Coolant: Toyota 50/50 Prediluted Super Long Life (label 2:56–2:58). Agrees.
- "gas twice" ×3 with P / N / P (6:50–7:05): a pedal count for entering maintenance mode, not a spec. The same P–N–P, accelerator-twice pattern as Toyota's no-Techstream entry; not checked against the Camry manual in this pass.
- "20" on the dumbbell (7:16–7:30) is a weight, not a spec.

## Procedure differences (flag for the guide)

- **Inverter tank overfilled on purpose** (2:41–3:14 "overfill it a little bit … a little fuller"). Toyota (T-INVERTER-COOLANT): fill to FULL; not a licence to overfill. Show the pour (2:58–3:12) without those words, or cut before 2:47.
- **Engine bleed method**: accelerator held to the floor with a dumbbell, in P, maintenance mode, climate off (6:25–7:30), with the claim it "will open all the valves". Toyota (T-ENGINE-COOLANT): Inspection Mode, ≥1500 rpm for ≥15 s, then 2500 rpm 10 s / idle 10 s at least 3 times, warm until the thermostat opens, watch the gauge and reservoir. The "climate off" also conflicts with the app's bleed step if it calls for the heater. Usable for the maintenance-mode entry (6:50–7:09) only.
- **EGR hose fastener**: the video shows a **spring hose clamp** moved with hose-clamp pliers (3:34–4:00, 5:34–5:44), not a quick connector with a retainer to pinch. `research/automotive/unresolved.md` already says "Confirm actual EGR connector configuration." This is one 2021 Camry Hybrid on camera, not a factory source. Don't use the step's quick-connector wording over this footage until that is resolved.
- **EGR hose timing**: he pulls the hose before topping the radiator up and pushes it back on when coolant comes out (3:48–5:28). This fits the app's bleed-at-the-EGR-hose idea; the factory text in the app has the hose reconnected after the fill and hose squeeze.
- **Hose routing**: the inverter drain hose runs "through this little hole … the core support" (1:40–1:48). Useful tip; not in Toyota text.
- **Order**: engine cock drained and closed first, then inverter; radiator cap pulled mid-drain when flow slowed. Agrees with the app's intent.
- **Off camera**: radiator cap off, engine reservoir cap, inverter cap off/on, first radiator fill, under-cover removal/refit, final cold level check. The Car Care Nut Prius clips or Toyota figures still cover those.
- 0:13 misspeak ("inverter coolant now" over the engine cock): start clips after 0:20.

## Suggested use

Use as the Camry-specific supplement where the Prius video shows a different car:
- lower inverter drain cock location and hose on: 1:40–1:56
- engine/inverter cock pair: 1:22–1:40 (shaky)
- spill-free funnel on the Camry radiator filler: 2:16–2:28 and 4:16–4:56
- inverter tank location and fill: 2:28–2:30, 2:58–3:12 (words removed or ending before 2:47)
- EGR hose bleed: 3:21–4:00 and 4:56–5:44
- maintenance-mode entry: 6:50–7:09

Weak or missing: open-caps, inverter cap, raise/support, under cover on/off, squeeze-hoses, finish-bleed, caps-on, check-level.
