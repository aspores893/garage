# Step video clips plan (future, 2026-12-06)

> **2026-12-14, later (owner): no cuts inside a clip, chapters instead.** "you are cutting clips where a simple
> chapter/jump point would make sense … do not cut anything out of the inside of the clip or cut out video between the
> start and end of the clips. except for sponsored segments." `integrate-step-clips.mjs` now renders one clip per guided
> screen (`<task>-<screen>.webm`; a parts list keeps its own clip). Each source video plays as one unbroken stretch, from
> the lead-in of its first piece to the tail of its last. It jumps only past a sponsor (`SPONSORS`: The Car Care Nut's
> Prius coolant 11:33–12:32, the Camry battery video 6:27–6:51) or past footage verified for a step that isn't on the
> screen (another screen of the job, or another job). There a chapter starts. Sources play in the order they first appear,
> each in its own time order, so chapters follow the video. The 6–240 s limit is gone; each screen needs at least 6 s of
> verified footage. Reviewed cues in `step-clip-cues.json` are `source@seconds`, so a re-cut never moves them. Row fixes:
> the drain-plug refit pieces of both oil indexes moved from `drain-oil` to `torque-drain` (their line is on the filter
> screen), and the CR-V differential's two 2 s plug frames inside the drain and fill footage were dropped. The rest of this
> page describes the earlier clips; where it says a number or an aside is cut, the screen's manufacturer value now governs
> instead.

> **2026-12-14 (owner): one Watch per screen, clips cut with context, "Full video" link.** The 2026-12-12 jump-point player
> (full source videos, automatic jumps, skip buttons, snapping bar) lagged, mixed other screens' footage and crashed
> (`docs/reviews/2026-12-14-clip-player/`). Now `node scripts/integrate-step-clips.mjs --cut` renders each sub-step's clip
> as VP9/Opus WebM (owner: small files, fast encode; iPhones need iOS 17.4) with a WebP poster. Each verified segment is widened to the start of the
> utterance 2-8 s before it and to the speaker's next pause 2-6 s after it; parts of one video less than 6 s apart play as
> one stretch, and a longer gap (an aside cut on purpose) keeps 1.5 s of context. A screen plays the clips of its own
> lines' sub-steps, each clip on one screen of the visit (`runClips` in `src/content/step-clips.ts`), back to back on one
> bar with the part's name on the video. "Full video" opens the source (hard-linked by `--sources`) at the same moment;
> "Back to step" returns. Nothing is muted. The authored cues in `step-clip-cues.json` still count verified seconds; the
> app maps them into the clip.

This plan adds a small **Watch step** button to guided steps that have video. It plays the part of a video that shows that step, inline, in the step's photo frame. Mockups: `docs/ui-mockups` frames 07 (button) and 14 (playing).

The videos are the ones the owner listed under "Video sources" below, downloaded for private use only.

## What exists today

- Owner archives at the repo root (`research for garage.zip`, `transmission*.zip`, `differential*.zip`, `hybrid coolant set (both).zip`). They hold the supplied step photos, three short `.mp4` clips and **timestamped transcripts**, one line per few seconds ("2:32 Okay, the drain plug right here…").
- `scripts/provided-guide-photos.mjs` matches each supplied photo to its step and its transcript lines. The photos themselves carry no video time.
- The archives do not contain the full videos. The owner has them.

| Job | Transcripts | Notes |
|---|---|---|
| Camry oil change | 2 | |
| Camry jack points | 1 | |
| Camry coolant change | 1 | |
| Camry transmission (P710 fluid) | 1 | |
| Camry differential | 1 | |
| Camry hybrid coolant (both) | 1 | One motion clip exists |
| CR-V oil change | 1 | |
| CR-V jack points | 1 | |
| CR-V coolant change | 2 | |
| CR-V CVT | 1 | Two motion clips exist |
| CR-V differential | 1 | |

## How the owner uses it

- **On a step with a clip:** the lead photo shows **▶ Watch step** with the clip length, bottom left. Nothing else changes.
- **Tap:** the clip plays in the photo's frame, with sound and captions. The checklist, caution and specs stay visible below, so the owner can watch and check off together.
- **Controls:** pause, scrub, time, and ✕ back to the photo. No autoplay, no loop. The clip pauses on leaving the step and offers replay when it ends.
- **Several clips for one step** (for example, oil change videos 1 and 2): the button plays the clearest one; the others are carousel slides.
- **On-screen specs win.** Where a narrator gets a number wrong, that part is cut from the clip (see corroboration step 5). Example: Camry oil video 1 at 5:51 says the drain plug torque is "about 25"; the researched spec is 40 N·m (30 lbf·ft).
- Steps without a clip look exactly as they do now.

## Corroborating each clip (the core work)

Use the source video and its subtitles to find where each action starts and ends. Compare the footage with the applicable guide step and record which part of the step it shows. The older stills came from the videos and do not need to be matched before a clip can be used (owner, 2026-12-06).

1. **Read the transcript for the step.** Using the step's title, checklist items and spec, find the lines that cover it. For "Drain the oil" in Camry oil video 1, that's 2:19 "first thing we're going to do is drain the pan" through 3:33 "let this drain a little longer". This gives candidate start and end times.
2. **Find the action in the video.** Sample frames around the subtitle timestamps. Record where the part, tool, motion and result are visible. Use those frames to anchor the cut.
3. **Look at the boundaries.** Render contact sheets of frames from 4 s before to 4 s after the candidate start and end. Pick cuts where the action begins and finishes: hands or tool entering, the result visible. Never cut mid-word; the transcript gives the sentence edges.
4. **Check coverage by reading what is said inside the cut.** List the transcript lines within [start, end] next to the step's checklist. Every checklist item must be shown or said in the clip, and nothing from the next step may leak in. Anything missing means widening the cut or using a second segment. Items no video covers are noted, and the photos and text still carry them.
5. **Check for conflicts.** Compare every number and instruction spoken or shown with the step's researched content. Conflicting narration is cut out; a clip may join two segments. If it can't be cut out cleanly, the clip is not used for that step.
6. **Record the evidence** with the clip:
   - video file
   - start and end (one or more segments)
   - the transcript lines it contains
   - the visible actions and their source times
   - checklist coverage, item by item
   - conflicts removed
   - a contact-sheet path
   - `verified` status

   A clip without this record is not shown.
7. **Watch the cut clip once more** as a final check, via frames at 1 fps plus the caption text. Fix anything that starts late or ends early.

## Data and files

| Item | Where |
|---|---|
| Owner-listed videos | Gitignored `local-videos/<job>-<n>.webm`, with YouTube's word-timed captions (`.en-orig.vtt`). Four videos YouTube only offers in 720p as H.264 (Camry oil 1 and 2, Camry coolant 2, CR-V differential) also have `<stem>.720p.mp4` with the same timeline; clips are cut from it. Never committed. |
| Verified segment lists | Gitignored `local-videos/step-clips/<job>/verified-index.tsv`, one row per segment: step, order, source, start, end, audio (`original` or `mute`), coverage, evidence, notes. Each job's `REVIEW.md` holds the verdicts. The review rules are in `local-videos/step-clips/tools/BRIEF.md`. |
| Generated mapping | `node scripts/integrate-step-clips.mjs` → `src/content/step-clips.json` (committed, never hand-edited). It holds the segments, coverage, evidence and source links. The script asserts that every step exists, every range falls inside its video, and each screen holds at least 6 s of verified footage (owner, 2026-12-14: whole stretches, no cuts but sponsors). `--check` compares, `--cut` renders. |
| Clips | `--cut` renders gitignored `public/guide/local-video/<task>-<step>.webm` (for example `camry-oil-filter-drain-oil.webm`). The step's segments are joined in order and re-encoded to WebM: VP9 1280×720 at CRF 33, Opus at 64 kb/s, about 0.75 Mb/s. Mute segments get silent audio. A `.sig` file skips re-rendering unchanged clips. |
| Captions | `<id>.vtt`, built from the source captions' word times inside each cut. The rolling-caption repeats, "um", "uh" and "[Music]" are removed; the wording is otherwise kept. At most two lines of 42 characters. Mute segments get no captions. |
| Poster | The matched supplied photo (already cached), so the frame looks the same before playback. |
| Review sheets | `local-videos/step-clips/tools/sheet.py` (timestamped contact sheets) and `says.py` (word-timed captions), outputs in each job's `review/`. |
| Tests | `tests/step-clips.test.ts`: real guided steps, one clip per screen, guide order, ranges, at least 6 s, coverage and evidence on every segment, and each video unbroken except past a sponsor or another step's footage. |

**Tooling** (all in `~/.local/share/homebase-garage-tools/`, checksum-verified):
- ffmpeg/ffprobe 7.0.2 static, in `ffmpeg/`
- yt-dlp, in the tools pyenv
- deno 2.9.8, in `deno/`

yt-dlp needs deno and `--remote-components ejs:github` to see YouTube's full format list; without them it offers 360p at most. The app itself ships plain files.

## Slices

| Slice | Contents |
|---|---|
| **V0 Intake** (S) | Download the listed videos and English captions into `local-videos/`, check the local media, and match each supplied transcript to its video by words and timestamps. Use the results below to locate the actions in the footage. |
| **V1 Camry oil change end to end** (M) | Corroborate all 16 steps against oil videos 1 and 2 (steps 1–7 above). Steps with no footage stay photo-only. Cut clips, captions, mapping, then the UI: `StepViews` gets the Watch step button and inline `<video playsinline preload="metadata">` with a caption track; it pauses on step change. Rendered check at 390 px. Owner review on the phone. |
| **V2 Remaining jobs** (M) | The same method for the rest of the table. Clip reuse across vehicles only where the supplied photos are already labeled compatible. |

**Tests:** a domain test that every shipped clip has a complete evidence record, covers every checklist item of its step or explicitly lists what it doesn't, and has segment times inside the video's duration. A rendered check of play, pause and step change.

## Risks

- **iPhone Safari needs HTTP byte ranges for video.** Verify that Next's static serving and `docs/nginx.conf` return `206` for `public/guide/local-video/*.webm` before the UI ships.
- **WebM on iPhone.** The owner chose WebM. Safari plays VP9/Opus WebM only on recent iOS versions; check one clip on the owner's phone before building the UI. If it doesn't play, the same segment lists can render an MP4 fallback.
- **Storage:** about 80 clips at ~3 MB (VP9 720p) is ~250 MB, gitignored and rebuilt from the owner's videos. Backups don't need them; the owner's originals are the source.
- **Video order differs from the guide.** In oil video 1 the filter comes off while the pan drains, and the car is on ramps rather than jack stands. Clips follow the guide's steps. The corroboration picks the footage for each step wherever it occurs in the video.

## Video sources (owner list, 2026-12-06)

The owner supplied these links. The WebM downloads and English captions are in gitignored `local-videos/`. Use the supplied transcript when it matches the video and the downloaded captions when no supplied transcript matches. Check the footage at each cut, especially where transcript timestamps and captions differ.

| Job | Video |
|---|---|
| Camry oil 1 | https://youtu.be/sfUQf7rbpRE |
| Camry oil 2 | https://www.youtube.com/watch?v=bnRAW2Z50Ko |
| Camry transmission 1 | https://youtu.be/glVev7l9uLM |
| Camry transmission 2 | https://www.youtube.com/watch?v=I1fP-RKsqG0 |
| Camry coolant 1 | https://www.youtube.com/watch?v=Ic89MAh_2Zg |
| Camry coolant 2 | https://www.youtube.com/watch?v=aM0BFEWugfA |
| Camry coolant 3 | https://www.youtube.com/watch?v=_lWLMJ_4G24 |
| Camry brake fluid | https://www.youtube.com/watch?v=jpiXOBRkZs4 |
| CR-V oil 1 | https://www.youtube.com/watch?v=PK44uWkVS_w |
| CR-V oil 2 | https://www.youtube.com/watch?v=dMOwKtw0I34 |
| CR-V transmission 1 | https://www.youtube.com/watch?v=vBqMrVXTemw |
| CR-V transmission 2 | https://www.youtube.com/watch?v=yDUzuMUnHO4 |
| CR-V differential | https://www.youtube.com/watch?v=d3pFgIFtBos |
| CR-V coolant 1 | https://www.youtube.com/watch?v=vsCCKxbfYKM |
| CR-V coolant 2 | https://www.youtube.com/watch?v=Mk7hH-tD6IY |
| CR-V brake bleed | https://www.youtube.com/watch?v=qwxg1R-ndww |
| Camry lifting (every Camry raise: front jack bar, pinch-weld stands, rear cone) | https://www.youtube.com/watch?v=j8tzZTviVnU |
| CR-V lifting (every CR-V raise: front jack point, stands, rear jack point) | https://www.youtube.com/watch?v=BsP7V8WLkTA |

Found and vetted by Claude (owner, 2026-12-12; transcript checks, rejected candidates and differences in `docs/video-research/`):

| Job | Video |
|---|---|
| CR-V spark plugs (jsRebuilds, 2017 CR-V 1.5T) | https://www.youtube.com/watch?v=OU_XfBSXH_k |
| CR-V engine and cabin air filters (Enthusiasts Garage) | https://www.youtube.com/watch?v=rgF72g6PH-Q |
| CR-V 12 V battery (The Battery Shop, 2017 on) | https://www.youtube.com/watch?v=1oENWhvo82A |
| CR-V tire rotation, wheel off/on and torque (RickMakes, 2018 CR-V) | https://www.youtube.com/watch?v=_J1cDAlGMqg |
| Camry spark plugs (The Car Care Nut, A25A) | https://www.youtube.com/watch?v=DPx_kY5T4kU |
| Camry hybrid battery intake filter (The Car Care Nut, 2020 Camry Hybrid) | https://www.youtube.com/watch?v=0GpbRdiI65A |
| Camry engine air filter (Karrs Kars, 2018 Camry Hybrid) | https://www.youtube.com/watch?v=QglEq_hIa6I |
| Camry cabin air filter (TRQ, 2018–2024 Camry) | https://www.youtube.com/watch?v=Gvg_NQSAN6o |
| Camry 12 V battery, trunk (Gearmo Auto, 2020 Camry Hybrid) | https://www.youtube.com/watch?v=RgvZQedgpdY |
| Camry tire rotation, loosen, remove and torque (Keep Right At The Fork, 2023 Camry) | https://www.youtube.com/watch?v=YuolOpCpjZ4 |
| Camry wheel mounting and star pattern (Wiseman Automotive, 2020 Camry Hybrid) | https://www.youtube.com/watch?v=VV11vTfXPnY |

Generic, both cars (owner, 2026-12-14: "is there a video we can find (can be generic) to how to measure tire treads?"):

| Job | Video |
|---|---|
| Tread depth, pen gauge: zero it, lay it across two blocks, push the pin in, read 32nds, check several points (Driver’s Therapy) | https://www.youtube.com/watch?v=Xlg_tTqFVEA |

Job `tires-tread` (task `all:tires`, step `tread`; clip `all-tires-tread`, about 61 s) plays from the Watch control on the wheel screen's Tread row and the tire screen's Tread depth heading. Segments 0:15–0:48 and 1:10–1:31. The yellow-zone advice (0:50–1:08) is left out: it has no manufacturer value. The red zone at 2/32 in matches the limit on screen. Candidates checked by transcript and not used: Motoring TV (mostly wear bars), Faz Garage (one reading, no several points), Peter von Panda (long intro), 1A Auto (digital gauge, no zeroing), Your Home Garage (5:39).

## Transcript verification (2026-12-06)

All 16 WebMs have VP9 video, Opus audio and downloadable English captions. FFmpeg decoded one-second audio and video samples near the beginning, middle and end of every file. Twelve files are 720p and four are 360p.

| Supplied transcript | Matching WebM in `local-videos/` |
|---|---|
| Camry oil change transcript 1 | `camry-oil-2.webm` |
| Camry oil change transcript 2 | `camry-oil-1.webm` |
| Camry transmission change and Camry differential change (identical transcripts) | `camry-transmission-2.webm` |
| Camry coolant | `camry-coolant-1.webm` |
| Camry hybrid coolant (both) | `camry-coolant-3.webm` |
| Camry Hybrid coolant, Meegs304 (main, 2021 Camry Hybrid) | `camry-coolant-2` (720p MP4) |
| Camry Hybrid coolant, OnlySmithStuff (2021 Camry Hybrid, dZ1eESMPQ5M) | `camry-coolant-4` (720p MP4) |
| CR-V oil change | `crv-oil-2.webm` |
| CR-V coolant transcript 1 | `crv-coolant-2.webm` |
| CR-V coolant transcript 2 | `crv-coolant-1.webm` |
| CR-V transmission | `crv-transmission-2.webm` |
| CR-V differential | `crv-differential.webm` |

The 10 distinct matches had 96–100% normalized word agreement. Of 810 aligned line starts, 795 were within 1.1 seconds of the supplied timestamp. The local report, `local-videos/transcript-timing.txt`, lists the larger timing differences. Some lines split a sentence differently from the caption cues. Use the actual footage to settle cut boundaries.

Use the downloaded captions for `camry-transmission-1`, `camry-coolant-2`, `camry-brake-fluid`, `crv-oil-1`, `crv-transmission-1` and `crv-brake-bleed`. Neither supplied jack-point transcript matched any of the 16 downloads.

## Verified clips (2026-12-06)

Codex drafted ranges for six jobs; its cuts passed the mechanical checks but were never checked for content. Each job was then reviewed against `local-videos/step-clips/tools/BRIEF.md`:
- every boundary checked on a 0.5 s contact sheet
- the supplied photos located in the footage
- the words inside each cut read against the checklist
- under the owner's rule then (superseded 2026-12-12: nothing is muted), conflicting numbers muted or cut, and procedure differences kept with a `PROCEDURE:` note

The results are in `src/content/step-clips.json` (85 clips across ten playlists). `local-videos/step-clips/<job>/REVIEW.md` holds the review notes for the earlier playlists.

| Task | Clips | No footage | Numbers cut or muted |
|---|---|---|---|
| Camry oil (`camry:oil-filter`) | 15/16 | warm-and-off | "whole five quart jug"; drain plug "about 25"; reminder "about 5000 miles" |
| Camry transaxle (`camry:transaxle`) | 7/11 | raise, covers off/on, lower (the video starts on a lift) | on-screen "29 / 37 FT LBS" (manual 50 N·m); "3.5 to 4.5 quarts" |
| Camry engine coolant (`camry:engine-coolant`) | 14/14 | — | Meegs304 leads. Cut: Meegs "6.9 quarts" and the 3/8 hose size, the gas video’s "13 10 mm bolts", "3/16" and 2,000 rpm, OnlySmithStuff’s accelerator held to the floor |
| Camry inverter (`camry:inverter`) | 11/11 | — | Meegs304 and OnlySmithStuff; both overfill the inverter tank, cut before it. Car Care Nut sponsor cut |
| Camry brake fluid (`camry:brake-fluid`) | 6 | Hybrid precautions, reservoir refill and final checks are spoken | The Car Care Nut’s 2013 Corolla demonstration |
| CR-V oil (`crv:oil-filter`) | 15/16 | warm-and-off | "29 to 33" ft-lb; filter "3/4 to 7/8 turn"; 2.4 L capacity; "sit 5 minutes" |
| CR-V CVT (`crv:cvt`) | 12/14 | warm-and-shut-off, bleed-auxiliary-pump | FWD "four quarts / 3.9 qt", "remaining 0.9 qt", "buy 6 qt" (manual AWD 4.5 US qt) |
| CR-V differential (`crv:diff`) | 8/11 | clean-magnet, awd-check, finish | "snug, then a quarter turn" muted (manual 47 N·m) |
| CR-V coolant (`crv:coolant-drain-fill`) | 7/7 | — | none; the "MAX at the very top edge" guess was dropped (Honda figure PV1104) |
| CR-V brake fluid (`crv:brake-fluid`) | 5 | Pedal action, final pedal and leak checks, and torque verification stay off camera | Spencer’s Garage’s 2017 CR-V demonstration. Honda’s 2021 guide supplies the fluid, bleed screw torque and wheel order. |

**Lowering (owner, 2026-12-14: "It can be generic"):** every lower-car step without its own footage (Camry oil, transaxle, engine coolant, inverter, rotation; CR-V rotation and brake fluid) plays Revive My Ride fLMSeSBiTNg 5:28–5:50 (`generic-lowering`): jack up a little, pull the stand at arm’s length, lower, jack out. Another car, jacked at the side sill; labeled while it plays. The CR-V oil job keeps its own lowering footage.

**Points the owner should know:**
- **Camry transaxle:** the footage is a 2017 RAV4 Hybrid. All 15 supplied transaxle photos come from that video, but `find-plugs` relies on the photos and Toyota's figures for the Camry's plug locations. `camry-transmission-1` is a gas Camry with the 8-speed automatic, so it wasn't used.
- **Camry coolant (owner, 2026-12-14):** Meegs304’s 2021 Camry Hybrid video is the main one; OnlySmithStuff’s 2021 Camry Hybrid fills in (both drain cocks, EGR clamp, inverter drain), then the 2018–24 gas Camry, then The Car Care Nut’s Prius only for the caps, inverter swirl and recheck. The player labels gas and Prius footage while it plays. Both 2021 Hybrid videos show a spring clamp on the EGR hose, not Toyota’s quick connector; the guide follows the videos. All three hybrid videos enter maintenance mode with the accelerator sequence, so the guide does too; Techstream only reads the pump speed.
- **CR-V CVT:** fill and level come from an AWD CR-V (`crv-transmission-1`); the rest comes from the FWD video the photos are from. The AWD under-panel match is unconfirmed.
- **Bleeding:** the two CR-V coolant videos bleed differently (fan cycles with the cap off, or capped and driven). The guide rewrite must pick one.

**Next:**
1. Check one clip on the owner's iPhone, for WebM support and byte ranges.
2. ~~The Watch step UI (`StepViews`).~~ Built 2026-12-08: `src/content/step-clips.ts`, `src/ui/step-clip.tsx`. A combined screen plays its sub-steps' clips in order.
3. Rewrite the guided steps to follow the videos' procedure (the `PROCEDURE:` notes), keeping manufacturer numbers.

The brake-fluid segment lists are [Camry](../research/automotive/implementation/camry-brake-fluid-clips.tsv) and [CR-V](../research/automotive/implementation/crv-brake-bleed-clips.tsv). The CR-V video uses a check-valve bottle and refits the strainer at the end. The guide describes Honda’s submerged plain hose and clean strainer installed before filling.
