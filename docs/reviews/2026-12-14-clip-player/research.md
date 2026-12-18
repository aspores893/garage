# Step-linked video: research and recommendation

2026-12-14. Report only; no app code changed. Bracketed numbers point to the source list at the end.

## Where the app is today (read from the code, for context)

`src/content/step-clips.json` holds 27 full source videos (1.5 to 27 min) and 145 clips built from 284 verified segments. 13 of those clips stitch segments from more than one source. `ClipPlayer` (`src/ui/step-clip.tsx`) jumps between a clip's parts on its own. It plays through gaps under 30 s, skips longer gaps and can switch source mid-clip. It also has previous and next part buttons, snaps the scrubber to part starts, shows a "2/3 covers" badge and renders one player per clip card. `ClipFrame` makes its still frame from a hidden `<video preload="metadata" src="…#t=…">`, so each card on a screen opens its own video connection and decodes its own frame. 16 of the 27 sources are WebM. Range requests already work: `curl -r 0-99` returns `206` on :8030.

## 1. What the chapter systems agree on

- **YouTube.** Chapters are a timestamp list in the description, starting at 0:00, with at least three chapters of 10 s or more [1]. A vertical line marks each chapter on the progress bar. The current chapter title sits above the bar, and tapping it opens the full list, which also appears in the description [2]. The 2020 mobile redesign added a chapter list with a thumbnail for each chapter [3].
- **Vimeo.** Hovering a segment of the progress bar shows its title. On phones and iPads only the Chapters menu appears, not the bar markers [4]. The limits are 80 chapters and 50-character titles.
- **Apple AVKit.** `navigationMarkerGroups` gives AVPlayerViewController a Chapters panel, and only the first group is used [5]. The system player presents chapters stored in the asset by itself [6].
- **Web standard.** `<track kind="chapters">` is a WebVTT file whose cues may not overlap and may not contain markup [7][8]. Cues are read through the `TextTrack` API.
- **Open-source and commercial players.** Media Chrome turns a chapters track into hoverable segments on the time range [9]. Mux Player adds `addChapters()` [10]. Vidstack provides `TimeSlider.Chapters` segments and a `ChapterTitle` [11]. Video.js has a chapters menu button built from the track [12]. JW Player draws seek-bar markers from a chapters VTT [13]. Shaka exposes `addChaptersTrack` and `getChaptersAsync` [14]. No built-in chapter UI was found for Plyr.
- **Netflix Skip Intro.** The button shows only while it applies and does one thing with one tap [15].

All of them use one video, one timeline and one player. The seek bar is divided into segments. A label above the bar names the current chapter, and a list lets you jump to any chapter. None of them nest clips inside chapters, and none jump on their own between scattered ranges.

## 2. Step-linked video in procedure and learning products

| Product | How a step links to video | End of the step's video | Multiple players |
|---|---|---|---|
| iFixit / Dozuki | One video per step at most, 30 s by default and 5 min at most; a second video goes in a new step [16][17] | Short file ends | One per step, short files |
| Dynamics 365 Guides (retired after 2026-12-31) | A short video file on the step, under 2 min, appears when the step opens [18][19] | Ends; operator moves on | One per step |
| SwipeGuide / L2L | Argues video is weak for step-by-step work and prefers steps with images [20] | n/a | n/a |
| Coursera / LinkedIn Learning | One lecture video with a synced transcript; tap a line to seek [21][22] | Plays on | One shared player |
| Peloton | One class video with a segment list ("Class plan") [23] | Plays on | One player |
| Kitchen Stories / NYT / ATK Cook Mode | Step mode uses photos and text; recipe videos are separate [24][25] | n/a | Video kept out of the steps |

Enterprise tools cut short files per step, while learning and fitness products keep one long video and navigate inside it. Nobody keeps both a long source and nested per-step jump logic. This app has long videos the owner does not want cut ("play in full"), so the learning-product model fits: one player and one timeline, with the steps as chapters. I found no public documentation of how Toyota TIS or Honda present service video, so they are left out.

## 3. Performance on phones (iOS Safari first)

- A video needs a user gesture to play with sound [26]. Opening the player from a "Watch" tap meets that requirement, and the sound policy matches the never-mute rule.
- Use `playsinline`, or iPhone Safari plays full screen [26].
- `preload` is only a hint. `metadata` loads the duration and tracks [27][26]. `poster` shows an image until the first frame [27].
- iOS needs real byte-range responses (`206`) for seeking [28]. This works already.
- WebM/VP9 has played on iOS/iPadOS only since Safari 17.4 [29]. H.264 MP4 is the universal fallback.
- Media Fragments (`#t=start,end`) set a starting range when a file loads [30]. Changing the fragment reloads the source, so for seeking inside an open player set `currentTime` instead.
- Practice drawn from the above: use one `<video>` element and change `src` only when the source changes. Make posters still images, not paused videos. Encode MP4 with the index at the front (`+faststart`) and frequent keyframes so seeks land quickly. HLS is not needed for files served from the LAN with range support.

## Recommendation

### The model

**One player per source video, with the guide's steps as its chapters.**

- **Chapters.** For each source, build a contiguous, non-overlapping chapter list from the existing verified segments, in the video's own time order. Name each chapter with the guide step's title. Time no step uses becomes a plain chapter (for example "Intro" or "Wrap-up"), so the whole video stays playable. Generate it as `<source>.chapters.vtt` in `scripts/integrate-step-clips.mjs` and load it as `<track kind="chapters">`. The `TextTrack` cues then give the current chapter with no custom timing code.
- **Step screen.** A step screen does not build a clip. It shows one poster and a Watch button for its chapter. Tapping it opens the shared player at the chapter start, about 2 s early as now.
- **One element.** Mount one player at app level (a full-height sheet) and reuse its single `<video>` element. Moving to the next step seeks within the loaded file instead of creating a new player.
- **Second video.** Add one only when the step needs footage of a different procedure, such as the jack-points video. It appears as a second Watch row with its own chapter, never stitched into the first.

### Drop

- Automatic jumping between parts, and playing through or skipping gaps. The video simply plays.
- Clips that cross sources (13), the per-clip parts arrays on screen, and the "n/m covers" badge.
- Previous and next part buttons, and scrubber snapping. Replace them with tapping a chapter in the list.
- The hidden `<video #t=>` stills. Replace them with pre-rendered WebP posters, one per chapter (ffmpeg at the chapter start plus 2 s).
- Probably the 145 pre-cut clip files in `public/guide/local-video/`, if nothing still reads `clip.file`. Check before deleting anything.

### Keep

- The verified segments and their evidence. They become the chapter boundaries.
- Captions, full screen with landscape lock, the source label (for example "Prius footage"), the 2 s lead, and photo-cue start points mapped to a time within the chapter.

### 390 px layout

Step screen. Reference photos stay first, and video is one row:

```
┌──────────────────────────────────────┐
│ [ reference photo / spotlight view ] │
├──────────────────────────────────────┤
│ [poster]  ▶ Drain the oil       2:35 │  ← one tap opens the player here
│ [poster]  ▶ Jack points (CR-V)  0:40 │  ← only if the step needs it
├──────────────────────────────────────┤
│ ☐ Loosen the drain plug …            │
│ ☐ …                                  │
└──────────────────────────────────────┘
```

Player sheet, portrait, with the list scrolling under a fixed video:

```
┌──────────────────────────────────────┐
│            video 16:9                │
│  ▶  ▬▬▬▬|▬▬▬|███████|▬▬▬▬|▬▬  5:12   │  ← segmented bar, this step bright
├──────────────────────────────────────┤
│ Drain the oil                 3 of 6 │  ← current chapter, follows playback
├──────────────────────────────────────┤
│  0:00  Intro                         │
│  1:42  Raise and support             │
│▌ 3:05  Drain the oil       This step │  ← highlighted; tap any row to seek
│  5:40  Remove the filter             │
│  8:10  Fit the filter                │
│ 12:30  Refill and check              │
└──────────────────────────────────────┘
                               [ Close ]
```

In landscape full screen, show only the segmented bar and the chapter title. A chapters button opens the list as an overlay.

**End of the step's chapter.** Pause once and show two buttons, Replay and Keep watching, in the Netflix single-action style. Keep watching plays to the end with no more pauses. The current "pause after the last part" behavior already does this, and it suits hands-on work: watch, then do. Any chapter chosen from the list plays straight through. Closing the sheet returns to the step and remembers the position for that source.

## Risks and open questions for the owner

1. **Order mismatch.** Where a guide step uses footage out of the video's order, or two steps share one stretch, the chapter list cannot follow the guide's order without a lie. The proposal lists chapters in video order and highlights the current step. Is that acceptable?
2. **Pause at chapter end.** Should playback pause once at the end of the step's chapter (recommended), or keep playing like YouTube?
3. **Device.** Which iPhone and iOS version is used? WebM needs Safari 17.4 or later [29]. If older devices matter, re-encode the 16 WebM sources to H.264 MP4. That takes disk space and a one-time transcode.
4. **Steps with footage from two videos** (13 clips today). The step gets two Watch rows. Confirm that two rows are clearer than one stitched clip.
5. **Thumbnails in the chapter list.** YouTube shows them [3], but they add 30 to 60 small images per job. Start with text only?
6. **Untitled time in a video** (intro, unrelated talk). Show it as plain chapters, or hide those rows and keep only the bar?

## Sources

1. YouTube Help, Video chapters. https://support.google.com/youtube/answer/9884579
2. YouTube Help, Use chapters, mentioned people and places, and seeking features. https://support.google.com/youtube/answer/12825599
3. TechCrunch, YouTube mobile revamp adds visual video chapters (2020). https://techcrunch.com/2020/10/26/youtube-mobile-revamp-adds-more-gestures-visual-video-chapters-and-more/
4. Vimeo Help, How to use chapters. https://help.vimeo.com/hc/en-us/articles/12426231245585
5. Apple Developer, Presenting navigation markers. https://developer.apple.com/documentation/avkit/presenting-navigation-markers
6. Apple Developer, Presenting chapter markers. https://developer.apple.com/documentation/avfoundation/presenting-chapter-markers
7. MDN, `<track>` element. https://developer.mozilla.org/en-US/docs/Web/HTML/Element/track
8. W3C, WebVTT: The Web Video Text Tracks Format. https://www.w3.org/TR/webvtt1/
9. Media Chrome, media-time-range. https://media-chrome-docs-ftogo5o45-mux.vercel.app/docs/en/components/media-time-range
10. Mux, Player API reference (`addChapters`). https://mux.com/docs/guides/player-api-reference/html
11. Vidstack, Time Slider (Chapters, ChapterTitle). https://vidstack.io/docs/player/components/sliders/time-slider
12. Video.js, ChaptersButton. https://docs.videojs.com/control-bar_text-track-controls_chapters-button.js.html
13. JW Player, Add chapter markers (Web). https://docs.jwplayer.com/players/docs/jw8-add-chapter-markers
14. Shaka Player UI typings (`addChaptersTrack`, `getChaptersAsync`). https://ajax.googleapis.com/ajax/libs/shaka-player/5.0.9/shaka-player.ui.d.ts
15. Netflix, Looking back on the origin of Skip Intro. https://about.netflix.com/en/news/looking-back-on-the-origin-of-skip-intro-five-years-later
16. iFixit Help, Using Media. https://www.ifixit.com/Help/Using_Media
17. Dozuki Answers, More than one video in a guide step. https://help.dozuki.com/Answers/View/65671/Can+I+upload+more+than+one+video+to+the+same+guide+step
18. Microsoft Learn, Add an image or video to a step (Dynamics 365 Guides). https://learn.microsoft.com/en-us/dynamics365/mixed-reality/guides/pc-app-add-media
19. Microsoft Learn, Supported file formats and limits (Guides). https://learn.microsoft.com/en-us/dynamics365/mixed-reality/guides/pc-app-supported-file-formats
20. L2L, Why video work instructions are a bad idea (SwipeGuide). https://www.l2l.com/blog/why-video-work-instructions-are-a-bad-idea
21. Coursera Blog, New mobile features: transcripts, notes, reminders. https://blog.coursera.org/new-mobile-features-transcripts-notes-reminders
22. McMaster Libraries, LinkedIn Learning features (interactive transcript). https://libguides.mcmaster.ca/linkedinlearning/features
23. Peloton class page with Class plan (example). https://www.onepeloton.com/classes/cycling/30-min-endurance-ride-peloton-tri-matt-wilpers-45355293c3a0
24. Kitchen Stories, The app (cooking mode). https://pages.kitchenstories.com/en/app
25. America's Test Kitchen, Cook Mode. https://www.americastestkitchen.com/collections/explore-our-cook-mode-feature-with-these-delicious-recipes
26. WebKit, New video policies for iOS. https://webkit.org/blog/6784/new-video-policies-for-ios/
27. MDN, `<video>` element (preload, poster, playsinline). https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video
28. Apple Developer, Creating video for Safari on iPhone (byte-range requests). https://developer.apple.com/library/mac/documentation/AppleApplications/Reference/SafariWebContent/CreatingVideoforSafarioniPhone/CreatingVideoforSafarioniPhone.html
29. Apple Developer, Safari 17.4 release notes (WebM/VP9 on iOS). https://developer.apple.com/documentation/safari-release-notes/safari-17_4-release-notes
30. W3C, Media Fragments URI 1.0. https://www.w3.org/TR/media-frags/
