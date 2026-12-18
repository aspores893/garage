# Step clip player: diagnosis (2026-12-14)

Owner: "Watching a clip it lags then multiple steps show different videos each with their own nested clips and clip snap points it's recursive and crashes the page."

The diagnosis was run on a disposable server (`scripts/dev-isolated.sh clipdiag 3051`) using Playwright with the headless shell at 390×844 (mobile, touch) and organized visits (`work.plan: 1`). No app code was changed. Screenshots are in `shots/`.

**Summary.** No component is literally nested or recursive. At most one player `<video>` is mounted. The symptoms have four causes:
1. Built screens play the clips of the whole guided screen.
2. Parts are in guide order, not time order, so the player jumps around inside one long video and between videos.
3. Seeking on the bar picks a part that has already ended, so the player jumps to the next part, which may be in another video.
4. Built screens reuse a React key, so an open player carries over to the next screen and crashes it.

---

## 1. Crash: "This page couldn't load" after Next while a clip plays (critical)

**Reproduce.** CR-V visit with oil, rotation, CVT, differential, coolant and brake fluid. Go to screen 31, "Raise the car" (CVT pump bleed, 7 parts). Tap Watch full step, tap Next part three times, then tap Next. The page error is `TypeError: Cannot read properties of undefined (reading 'source')` at `src/ui/step-clip.tsx:63`. The page shows Next's error screen.
Screenshots: `shots/crv-cvt-raise-playing-part-4-of-7.png`, then `shots/crv-cvt-next-screen-crash.png`.

**Root cause.**
- Built screens copy the base item's `key` (`src/domain/visit-plan.ts:503`, `{...base, ...}`). Only `part` is unique.
- `GuidedStep` is keyed by `current.key` (`src/ui/session.tsx:413`) and `MaintenanceImages` is keyed the same way (`src/ui/guided-step.tsx:176`).
- On consecutive screens with the same key, React keeps `StepViews` mounted. `watching` stays true, and `ClipPlayer` keeps its `part` index (`step-clip.tsx:50`) but receives the next screen's `clips`. `parts[part]` is then undefined (`step-clip.tsx:63`).
- Screens that share a key (from the large-visit screen list): CR-V 30–34 (5 screens: 1, 7, 1, 2 and 1 parts), 22/23 "Lower the car"/"Torque the wheel nuts", 28/29; Camry 28/29, and 30/36 (reachable through the step list).
- On 22→23 nothing crashes, but the video keeps playing on the next screen (`shots/crv-lower-car-playing.png`, still at 522.9 s after Next).

**Fix.**
- Key per screen: `key={current.part??current.key}` on `GuidedStep` (session.tsx:413) and on `MaintenanceImages` (guided-step.tsx:176). Keep `selectedKey` for results.
- Add a guard in `ClipPlayer`: `const current=parts[Math.min(part,parts.length-1)]`, or key `ClipPlayer` by `clips.map(c=>c.id).join()`.

## 2. A screen plays other screens' footage (high: the "different videos, nested clips")

**Reproduce.**
- Camry oil + rotation + transaxle: "Fill the transaxle" also plays the drain footage (find plugs, open fill, drain).
- CR-V oil + rotation: "Refill and check for oil leaks" has 15 parts. They run on to "Pull the orange dipstick", "Recycle the used oil" and finally "15/15 Reset the Minder" in a second video (`shots/crv-oil-leaks-screen-ends-on-minder-reset.png`). The dipstick, lowering and recycling each have their own later screen.

**Root cause.**
- `guided-step.tsx:174-175` collects clips by `step.id`.
- On a built screen, `step.id` is the base guided screen's id (`visit-plan.ts:487`).
- `stepClips()` returns every clip whose sub-step lives on that guided screen (`step-clips.ts:370-375`, through `screenOf`).
- The organizer splits one guided screen into several run screens, and each one gets the whole set.

**Fix.** When `current.built`, keep only clips whose `clip.step` appears in the screen's checklist `line.from`, plus `clipSteps`. A simulation on real visits shows the effect:

| Visit | Screen | Clips before → after |
|---|---|---|
| Camry | Drain the transaxle | 5 → 3 |
| Camry | Fill the transaxle | 6 → 3 |
| Camry | Check for oil leaks | 5 → 2 |
| Camry | Read the dipstick | 3 → 2 |
| CR-V | Refill and check for oil leaks | 6 → 3 |
| CR-V | Check the oil level | 4 → 2 |

"Lower the car" falls to 0. It currently shows the torque clip. The oil job's `lower-car` clip could be linked through `clipSteps` instead.

## 3. Tapping or dragging the bar lands in a different video (high: the "snap points")

**Reproduce.** On CR-V "Refill and check for oil leaks", Watch step, then tap the bar at 75% (1030 s of the 22-minute `crv-oil-2`, the dipstick part).
- After 2.8 s the player is in a different file: `crv-oil-1.webm` at 216 s, "15/15 Reset the Minder".
- The bar now shows that 4-minute video with its own marks, and every later tap lands inside it.
- A slow 2-second drag on that bar caused 33 seeks and 38 MB of downloads. On release it jumped back to `crv-oil-2` at 762 s, "7/15" (`shots/crv-refill-scrub-lands-in-other-video.png`).

**Root cause.**
- `partAt` (`step-clip.tsx:115-118`) takes the last part in *list* order whose start is before the seek point. Parts are in guide order: in this screen's list, 764 s comes after 1108 s, and in "Drain the oil", 61.5 s comes after 111.7 s. So `partAt` often returns a part that already ended.
- On the next `timeupdate`, `tick` (`step-clip.tsx:128-131`) sees `at >= current.end` and calls `jump(part+1)`. That part can be in the other source, which reloads the element (`step-clip.tsx:69-75`).
- `onChange` (`step-clip.tsx:190`) seeks on every pointer move, so `tick` jumps mid-drag and fights the thumb.

**Fix.**
- In `partAt`, pick the part in this source that *contains* `at` (`start-LEAD ≤ at ≤ end`).
- If no part contains `at`, set `free.current=true`, so a manual seek plays freely in the same video and never changes the source.
- During a drag, update only `time` and set `currentTime` once in `onChangeCommitted`.

## 4. Lag (medium)

Measured on localhost, with no network latency:
- Each Next part took 0.2–1.6 s to reach `seeked`/`playing`.
- Each source switch took 0.6–1.3 s (`emptied → loadstart → loadedmetadata → seek`).
- Camry "Change the oil filter and refit the plug" has 11 parts that alternate between two 720p MP4s (222 MB and 139 MB). The video file changes 7 times, and 56 MB was downloaded in 28 s (`shots/camry-filter-screen-11-parts-2-videos.png`).
- Over a phone's Wi-Fi, each switch and backward jump stalls longer.
- Main thread during playback: 14 long tasks (50–70 ms) per 10 s, none when paused. The time goes to `ClipPlayer` and the MUI `Slider` re-rendering on every `timeupdate` (`setTime`, `step-clip.tsx:127`). This is a dev build, so production will be cheaper.

**Fix.**
- Fixes 2 and 3 remove most jumps and switches.
- Within a clip, sort a screen's parts by (source, start) for playback, or play a screen's parts per source.
- Throttle `setTime` to about 4 Hz, or only update when the displayed second changes.

## 5. Smaller issues (low)

- **Watch step shows the wrong length.** The button shows one clip's length but plays every part. For example, "Drain the CVT" says 0:06 and plays 11 parts (`step-clip.tsx:16`).
- **Too much on a 390 px phone.** The bar is about 130 px wide for a 20-minute video and carries up to 13–17 marks. It sits under "N/15" labels and above a row of 13 carousel dots. Snapping uses `max(1, 1.5% of length)`, about 20 s (`step-clip.tsx:138`).
- **Captions cover the controls.** On touch, native captions draw over the skip and play buttons (both CR-V screenshots).
- **Two videos for one file on clip-only screens.** The still stays mounted under the player, so the same source is open twice (`step-clip.tsx:209-212`). Each still fetches about 2.5 MB (brake bleed screens).
- **Dead code.** `before=0` at `step-clip.tsx:44` does nothing.

## Worst screens

| Screen | Parts | Videos | Problems |
|---|---|---|---|
| CR-V CVT pump bleed, screens 30–34 | 1, 7, 1, 2, 1 | 3 videos on "Raise the car" | Crash on Next while playing |
| Camry "Change the oil filter and refit the plug" (oil + rotation + transaxle) | 11 | 2 MP4s, 361 MB together | 7 switches between files |
| CR-V "Refill and check for oil leaks" / "Check for oil leaks" | 15 | 2 | Bar jumps between files |
| Camry "Fill the transaxle", "Check for oil leaks", "Drain the transaxle" | many | – | Footage from earlier or later screens |

## What I measured

| Measure | Result |
|---|---|
| `<video>` elements per screen | 0 on photo screens until Watch, then 1. 1 still on clip-only screens, 2 while playing there. No screen had more. |
| Media bytes | Range requests work (206). Brake bleed stills: 7.4 MB for 3 screens. Playing through 11 parts: 56 MB (Camry), 30 MB (CR-V). One 2 s drag: 38 MB. |
| JS heap | 27–49 MB throughout, no growth. DOM nodes rose by about 150 per source switch (caption tracks). Chrome RSS rose 340–700 MB over one screen's part jumps (media buffers). |
| Console | No errors except the crash. |
| Code check | All source WebM files have a Cues index, so seeking does not need the whole file. MP4s are faststart except `crv-battery.720p.mp4` (moov at the end). |
| Tests | `node --import tsx --test tests/step-clips.test.ts`: 11/11 pass. None covers built-screen clip selection, part order or key reuse. |
