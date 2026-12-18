# Step video: from nested clips to one video with chapters (2026-12-14)

This is a review only. It changes no app code, content or scripts. Counts come from
`/tmp/claude-1000/s/283478856754/scratchpad/{visits,detail,outline}.ts`, which run `planVisit` and the current `stepClips`/`distinctFootage` against the committed data.

## 1. Today's model

```
verified-index.tsv row (job, sub-step, seq, source, start, end, covers, evidence)
  └─ integrate-step-clips.mjs:85-117  → clip = one research sub-step's rows        (145 clips, 27 sources)
       └─ step-clips.ts:18-29         → parts[] (= segments) + stops[] + footage[]
            + step-clip-cues.json      → cues{photo|line: seconds inside the cut clip} (61 clips, 155 cues)
       └─ stepClips(task, screenKey)  → every clip whose sub-step's guide screen is screenKey (step-clips.ts:59-65)
  └─ guided-step.tsx:174-175          → clips of the base step + every `covers` step + `clipSteps`, then distinctFootage
       └─ StepViews (photo-view.tsx:153-161, 214-215) or ClipFrame (step-clip.tsx:201-214)
            └─ photoClipStart()        → (clip index, seconds) for the photo or line on screen
            └─ ClipPlayer              → flattens all clips' parts into one queue across N source files,
                                         auto-jumps between parts (tick 123-133), swaps src per source (69-75)
```

**Sources per job:** 14 of the 21 jobs use one main video plus the car's jack-points video. Seven jobs need a second main video. Camry oil uses oil-1 for check-seat and torque-drain. CR-V CVT uses transmission-1 (AWD) for the fill and level. CR-V coolant uses coolant-2 for bleeding. Camry rotate uses Wiseman for mounting. Camry engine filter uses the HV-filter video for the inspection. CR-V oil uses oil-1 for 23 s.

**Worst real screens (current code):**

| Visit | Screens with video | Max clips / parts on one screen | Max sources on one screen | Max source swaps in one Watch |
|---|---|---|---|---|
| Camry oil + rotate + transaxle + engine coolant | 18 | 7 / 13 ("Change the oil filter") | 2 | 8 |
| CR-V oil + rotate + CVT + diff | 21 | 6 / 17 | 3 ("Raise the car": jack points, tire rotation, differential) | 3 |
| CR-V + coolant (5 jobs) | 25 | 7 / 15 | 3 | 5 |
| Camry oil alone | 7 | 5 / 10 | 2 | 5 |

One screen can reference **3 distinct source files** (100–370 MB each). Across a visit, 13–24 clips appear on more than one screen. `crv-cvt-finish-cvt` appears on **6** screens.

## 2. Where the complexity comes from

1. **Clips are chosen by guide step, not by the lines on screen.** `stepClips` returns every clip of a guided step (step-clips.ts:59-65). A built screen that shows one line from another step gets that step's whole footage. Camry "Change the oil filter" carries one line from `final-level` ("Refit the under cover"), so it also plays the dipstick, oil recycling and reminder-reset footage. Every built screen based on `cvt/bleed-auxiliary-pump` replays `finish-cvt`. Built screens already know their lines' sub-steps: 302 of 306 checklist lines carry `from`.
2. **Several jobs' clips are concatenated on one screen.** guided-step.tsx:174 merges the base step, `covers` and `clipSteps`. `distinctFootage` (step-clips.ts:69-73) removes only clips whose footage another clip fully contains. Partly overlapping lifts stay, and the same jack-point range can be queued twice.
3. **Two timelines.** Cues are seconds inside a *cut* clip (step-clip-cues.json). The player plays the *full source*, so `ClipPlayer` converts between them (step-clip.tsx:36-46). The cut clips (`--cut`) are no longer played (STEP-VIDEO-PLAN.md:8), but the timeline they define still drives the data.
4. **An automatic jump machine.** `tick` (123-133), `jump` (102-107), `partAt` (115-118), `snap` (135-139), `LEAD`, `PLAY_THROUGH`, and the `free` and `finished` states play parts out of source order. Camry drain-oil goes 111.7 → **61.5** → 118.6 in oil-1, then to oil-2. Each source change reloads a large file (69-75), and the bar, marks and "n/17" label switch to another video in the middle of a Watch.
5. **Still-frame `<video>` elements.** `ClipFrame` puts a `<video preload="metadata" src="…#t=">` on the full source (step-clip.tsx:209). It remounts on every checklist-line tap (maintenance-visuals.tsx:35 `key={show?.at}`). The Library mounts one per brake-fluid step on the same 183–370 MB file (maintenance-visuals.tsx:58-65). During a Watch, two elements decode the same source.
6. **The player is rebuilt on every screen.** `GuidedStep` is keyed per screen (session.tsx:413), so each screen creates a new `<video>` and loads the file again.

Likely cause of the crash (not reproduced): several large media elements plus constant `src` swaps run out of memory in iOS WebKit, which shows as "a problem repeatedly occurred" and reloads.

## 3. Proposed model: one video per job, with chapters

**Chapter** = one verified TSV row, unchanged. Each row is the unit that was reviewed, so no review work is lost. Its id is content-addressed, `source@start-end`, so the identical jack-point rows in five Camry jobs become one chapter.

**Generator output** (`src/content/step-clips.json`, built by integrate-step-clips.mjs):

```jsonc
{ "note": "...",
  "videos": { "camry-oil-2": { "file", "captions", "duration", "label?" } },   // label: "The Car Care Nut, 2010 Prius" (was per-clip sourceLabel, :108)
  "jobs": { "camry:oil-filter": {
      "video": "camry-oil-2",                       // main video: most verified seconds, jack points excluded
      "chapters": [ { "id": "camry-oil-1@118.6-142.5", "step": "drain-oil", "source": "camry-oil-1",
                      "start": 118.6, "end": 142.5, "title": "Break the plug loose (14 mm ratchet)",
                      "covers", "evidence", "notes", "link", "poster": "/guide/local-video/poster/<id>.jpg" } ],
      "lines":  { "Take off the filler cap": "camry-oil-1@61.5-66.45" },     // from "line:" cues
      "photos": { "PV1002": { "chapter": "camry-oil-1@118.6-142.5", "at": 131.3 } } } } }  // cue seconds resolved to source time
```

- `buildClips` → `buildChapters`. Keep every assert at lines 89-102 (known step, known source, range inside the video, coverage and evidence). Drop the 6–120 s total per step (line 111).
- The generator reads the hand-authored `step-clip-cues.json` unchanged and resolves each cut-clip offset to a chapter and its source time. The authored file needs no edit.
- `--posters` writes one JPEG per chapter at start + 2 s with ffmpeg. This replaces the still `<video>` elements.
- `--cut`, `render` (213-240) and clip `captions` (123-171) are removed. `--sources` (full-length captions, hard links) stays.

**step-clips.ts API:**

| Today | Proposed |
|---|---|
| `StepClip`, `ClipPart`, `clipSources` | `Chapter`, `videos` |
| `stepClips(vehicle, task, screen)` | `jobChapters(vehicle, task)` |
| `distinctFootage(list)` | gone (ids already unique) |
| `photoClipStart(clips, keys, steps, selected)` | `chapterFor(outline, photoKey \| lineLabel)` → `{chapter, at}` |
| — | `screenOutline(vehicle, lines: {task, label, from}[])` → at most one chapter per checklist line, in line order, deduplicated by id |

**Screen → outline.** `planVisit` already copies each line with its own `from`. `screens()` adds the line's task (visit-plan.ts:438, 446), and the canonical lift fills it from `canonical().clip` (323-336). `clipSteps` (40-41, 504) goes away, and guided-step.tsx:174-175 becomes one `screenOutline` call. For each line, the outline takes the line cue's chapter if there is one, otherwise the first chapter of its first filmed sub-step.

With that rule, simulated on the same visits: at most **5 outline entries** and **2 videos** per screen (from 17 parts and 3 sources). In the 4-job visits only 1–2 chapters appear on more than one screen.

**Playback, like YouTube chapters.** Watch starts the chapter for the photo or line on screen, 2 s early, and the video then **plays on in full**. There are no automatic jumps. The label shows the chapter that contains the current time. Tapping an outline entry seeks to it. Tapping an entry in another video is the only time the source changes. The bar shows the whole current video, with marks at that video's chapter starts.

**Several jobs on one screen.** The outline follows the screen's lines. Each job's lines point into that job's own video. A raise shared by four jobs shows the car's jack-points chapters once, plus the tire-rotation loosen chapter when the rotation is in the visit. The outline adds a small video heading ("Jack points", "Tire rotation") only when the screen's entries span two videos.

**One player per visit.** A `VisitVideo` context above the keyed `GuidedStep` (session.tsx:413) owns the only `<video>` element. While it plays, it takes the photo frame's place: GuidedStep hides `referenceImages` while it is open (guided-step.tsx:193). On a screen change it pauses but keeps its source, so the next screen in the same video resumes without reloading. No `<video>` exists until the owner taps Watch.

**UI components:**

- `ClipPlayer` (step-clip.tsx:33-198) becomes `ChapterPlayer` (about 80 lines). The part queue, `tick`, `jump`, `partAt`, `snap`, `free` and `finished` are deleted.
- `ClipFrame` (201-214) shrinks to a poster `<img>` with a Watch button. No `<video>`.
- `WatchButton` stays.
- `StepViews` props `clips`, `lines` and `refSteps` (photo-view.tsx:106-110, 154-161) become `outline` plus a `chapterFor` lookup.
- `references().refSteps` (maintenance-visuals.tsx:24-26) is deleted.
- The Library brake-fluid previews (maintenance-visuals.tsx:58-65) get one poster with Watch per job.

## 4. Migration slices

| # | Slice | Check |
|---|---|---|
| 1 | The generator also emits `videos` and `jobs` (chapters, lines, photos) next to `clips`. Add `--posters`. | `--check`. New tests: unique chapter ids, every range inside its video, every cue resolves to a chapter and lies within its start/end, Prius coolant uses only `camry-coolant-3` (ports test :58-70). |
| 2 | `screenOutline` and `chapterFor`. Lines carry `task` in `visit-plan.ts`. | New test over the four sample visits: at most 6 entries and 2 videos per screen; no chapter of a sub-step that isn't on screen (no dipstick on "Change the oil filter"); jack points once on a shared raise. Replaces :146-154. Ports :87-94 (inverter photo) and :96-131 (brake line cues). `tests/visit-plan.test.ts` unchanged. |
| 3 | `ChapterPlayer` and poster `ClipFrame`. Switch guided-step, photo-view and the Library to the outline. | `tests/step-clip.integration.ts`: rewrite :111 ("several clips play in turn") as "outline tap seeks, no auto-jump". Add: zero `video` elements before Watch, one after. Rendered at 390 px on :8030. |
| 4 | `VisitVideo` context: one element per visit. | Integration: play, go to the next screen, then Watch again. The DOM still has one `video` with the same `src`, and position is kept. |
| 5 | Cleanup: drop `clips` from the JSON, `StepClip`/`stepClips`/`distinctFootage`/`photoClipStart`, `--cut` and the clip captions. Update STEP-VIDEO-PLAN.md:3-9 and :72-77. | Rewrite step-clips.test.ts :14-56 and :133-166 for chapters. `--check`. |

Slices 1–3 fix the reported problem. Slices 4–5 make it simpler.

## 5. Questions for the owner

1. **End of the screen's footage:** should the video keep playing like YouTube (proposed), or pause at the end of the last chapter for this screen, as it does now?
2. **Outline scope:** should the list show only this screen's lines (2–5 entries, proposed), or the job's whole chapter list with this screen's chapters highlighted?
3. **Second videos:** where a job's main video already shows a line, should the second video's verified footage for the same line stay in the outline (Camry oil: both videos show the filter removal), or move behind an "Other video" entry so each screen mostly stays in one video?
