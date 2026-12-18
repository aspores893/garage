# Smoothness and motion: perceived performance, motion, feedback and continuity for a mobile-first web app

Scope: rules, thresholds and web-platform techniques for making Homebase Garage feel smooth on phones (Next.js App Router + React + MUI + TanStack Query, self-hosted on a LAN, flaky garage Wi-Fi). Researched 2026-12-06.

Local stack facts checked in the repo (not web sources): Next.js 16.4.6, `react` package 19.2.7, MUI 7.3.10, TanStack Query 5.90.20. Next's vendored React (`node_modules/next/dist/compiled/react`, used by the App Router) exports `ViewTransition`; the standalone `react@19.2.7` package does not. The app has a single route (`src/app/page.tsx`); screen changes are client state inside `src/ui/*`, not route navigations. The QueryClient defaults are `retry:false, staleTime:15000, refetchOnWindowFocus:false` (`src/ui/garage.tsx`); some queries override `staleTime:0`. Numeric fields already set `inputMode` decimal/numeric (`src/ui/common.tsx`). One animation already honors `prefers-reduced-motion` (`src/ui/photo-view.tsx`).

## 1. Response-time thresholds: what users perceive as instant, flowing or laggy

### Takeaway
Respond with visible feedback within 0.1 s (for an INP rating of "good", the next paint must come within 200 ms at the 75th percentile). Keep each step of a task under about 1 s, or under about 400 ms where the Doherty heuristic applies, so the user's train of thought holds. Past about 10 s, users disengage unless they get an explicit progress estimate and a way to cancel.

### Cited Findings
- 0.1 s is "about the limit for having the user feel that the system is reacting instantaneously". Within it, no feedback is needed beyond showing the result. — [NN/g, Response Times: The 3 Important Limits](https://www.nngroup.com/articles/response-times-3-important-limits/)
- 1.0 s is "about the limit for the user's flow of thought to stay uninterrupted". Users notice the delay and lose the feeling of operating directly on the data. — [NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/)
- 10 s is "about the limit for keeping the user's attention focused on the dialogue". Beyond it, users switch to other tasks and need time to reorient when they return. — [NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/)
- Original sources are Miller (1968), "Response time in man-computer conversational transactions", AFIPS FJCC vol. 33, pp. 267–277, and Card, Robertson & Mackinlay (1991), "The information visualizer", CHI '91, pp. 181–188. — [NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/)
- NN/g's feedback ladder:
  - Over about 10 s: use a percent-done indicator (a graphic bar is preferred over a numeric countdown), with a clear way to interrupt.
  - 2–10 s: a full percent-done bar may be excessive; a busy indicator plus a small changing counter is lighter.
  - Unknown workload: show running progress, such as the item currently being processed.
  - A spinner is the last resort.
  - — [NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/)
- Doherty threshold: Walter J. Doherty and Arvind J. Thadhani (IBM, 1982; spellings of the co-author's name vary) set a 400 ms response-time target, replacing the earlier 2 s standard. — [Laws of UX, Doherty Threshold](https://lawsofux.com/doherty-threshold/); report title "The Economic Value of Rapid Response Time" per [Dave Rupert](https://daverupert.com/2015/06/doherty-threshold/)
- An IBM archive document says programmer transactions per hour rise noticeably as response time falls, and dramatically below 1 s. The commonly quoted figures (about 180 transactions/h at 3 s vs about 371 at 0.3 s) could not be verified against the original. The label "Doherty threshold" is later attribution, and 400 ms is better treated as a historical heuristic than a universal boundary. — [Computer History Museum archive PDF](https://archive.computerhistory.org/resources/access/text/2024/03/102751398-05-01-acc.pdf); [feelsfast canonical thresholds](https://feelsfast.vercel.app/concepts/canonical-thresholds)
- INP (Interaction to Next Paint), measured at the 75th percentile of page loads and split by mobile and desktop: good ≤ 200 ms, needs improvement 200–500 ms, poor > 500 ms. — [web.dev, INP](https://web.dev/articles/inp)
- INP measures the time from the start of an interaction to the next frame that paints visual feedback. It has three parts:
  - input delay (main-thread work such as long tasks)
  - processing duration (the event handlers)
  - presentation delay (time until the frame is painted)

  It observes clicks, taps and key presses only, not scrolling, hovering or zooming. It reports roughly the worst interaction, ignoring the single highest per 50 interactions. — [web.dev, INP](https://web.dev/articles/inp)

### Inferences
- Combined target for Garage:
  - Every tap paints some state change (pressed state, checkbox fill, optimistic value) within about 100 ms and never over 200 ms.
  - Each journey step (vehicle select, odometer confirm, needs list, step to step in a walkthrough) completes within about 400 ms to 1 s.
  - Only photo upload or processing and report generation may take longer, and those get progress.
- On a LAN, server round trips are usually short, so felt lag in Garage is more likely to come from client main-thread work, such as large React re-renders of MUI trees or decoding big images, than from the network. That is exactly what INP's input-delay and presentation-delay parts capture.
- "Laggy" in practice means a tap with no visible change within 100–200 ms, or a screen change that takes over 1 s with no indication of what is happening.

### Gaps
- web.dev's INP page does not discuss Safari. Whether Safari exposes the Event Timing API that INP relies on was not verified in this pass. Field measurement on iPhones may need a different approach, such as manual `performance.now()` instrumentation.
- No primary source was retrieved for the Doherty productivity numbers.

## 2. Perceived-performance techniques

### Takeaway
The strongest techniques make waiting unnecessary:
- optimistic updates for edits that will almost certainly succeed
- prefetching or caching so screens render from memory
- stable layout so nothing jumps

For real waits, the evidence for skeleton screens over spinners is weak and mixed. Use neither for waits under 1 s, a structure-matching skeleton for full-screen loads of 1–10 s, and a determinate progress bar for long operations or uploads.

### Cited Findings
**Skeleton screens vs spinners (mixed evidence)**
- NN/g guidance:
  - Under 1 s, skeletons and spinners are unnecessary; a flash of placeholder can make users feel they can't keep up.
  - Under 10 s, spinners suit single modules and skeleton screens suit full-page loads.
  - Over 10 s, use a progress bar ("Anything above 10 seconds requires an explicit estimation of duration").

  — [NN/g, Skeleton Screens 101](https://www.nngroup.com/articles/skeleton-screens/)
- NN/g recommends static content-placeholder skeletons that mirror the final layout. Animated shimmer can distract and cause accessibility problems. Frame-only skeletons (header, footer, background) are "essentially equivalent to a spinner". Skeletons are only for page loads; uploads and conversions get progress bars. Skeletons do not replace performance work. — [NN/g](https://www.nngroup.com/articles/skeleton-screens/)
- Mejtoft, Långström & Söderström (2018), "The effect of skeleton screens", ECCE 2018 (DOI 10.1145/3232078.3232086): the skeleton version scored higher on average for perceived speed and ease of navigation, while spinner users found the target article faster on first visit. None of the differences were statistically significant. — [Crossref record](https://api.crossref.org/works/10.1145%2F3232078.3232086); summarized in [AWS Builder Center](https://builder.aws.com/content/3M2CqltW6KlyigfOOolCKaohj0D/stop-treating-a-spinner-as-a-default-design-loading-feedback-by-how-long-the-wait-is)
- Viget (2017, about 136 participants) found skeleton screens performed worst on perceived duration, against a spinner and a blank screen. This is the main contrary evidence. (The original page returned HTTP 429; this finding comes via search summaries.) — [Viget, A Bone to Pick with Skeleton Screens](https://viget.com/articles/a-bone-to-pick-with-skeleton-screens)
- Secondary review: no study has shown a large, reliable win for either pattern; samples are small and results depend on familiarity and wait length. — [AWS Builder Center](https://builder.aws.com/content/3M2CqltW6KlyigfOOolCKaohj0D/stop-treating-a-spinner-as-a-default-design-loading-feedback-by-how-long-the-wait-is)

**Psychology of waiting and progress bars**
- Maister (1985), "The Psychology of Waiting Lines" (in Czepiel, Solomon & Surprenant, *The Service Encounter*): his best-known proposition is that occupied time feels shorter than unoccupied time. — [davidmaister.com](https://davidmaister.com/?p=747); [jnd.org](https://jnd.org/the-psychology-of-waiting-lines/)
- Harrison, Yeo & Hudson (2010), "Faster Progress Bars: Manipulating Perceived Duration with Visual Augmentations", CHI '10, Best Paper Honorable Mention. Its premise: "the perceived duration of progress bars can be manipulated by changing how they move". An earlier paper on the same topic is Harrison, Amento, Kuznetsov & Bell (2007), "Rethinking the progress bar", UIST '07. — [FIGLAB project page](https://www.figlab.com/research/2010/faster-progress-bars); [Wikipedia, Progress bar references](https://www.wikipedia.org/wiki/Progress_bar)

**Optimistic UI**
- TanStack Query v5 offers two optimistic patterns:
  1. "Via the UI": render `mutation.variables` while `isPending`, for example at reduced opacity. On error, the variables remain, so the item can show an error state with Retry (`mutate(variables)`). Use `useMutationState` with a `mutationKey` when the display lives in another component. Best when only one place shows the result; needs no rollback.
  2. "Via the cache": in `onMutate`, call `cancelQueries`, snapshot with `getQueryData`, write with `setQueryData` and return the snapshot. In `onError`, restore it. In `onSettled`, call `invalidateQueries`. Best when several parts of the screen must reflect the change.

  — [TanStack Query, Optimistic Updates](https://tanstack.com/query/v5/docs/framework/react/guides/optimistic-updates)
- React `useOptimistic(value, reducer?)` shows a temporary value only while an Action (`startTransition`) is pending. When the Action ends, React renders the real `value`, so a failed Action reverts automatically. Calling the setter outside a Transition warns and reverts. Use updater or reducer forms to avoid stale state. — [react.dev, useOptimistic](https://react.dev/reference/react/useOptimistic)

**Prefetching and instant navigation (Next.js 16)**
- The installed Next.js 16.4.6 docs:
  - `<Link>` prefetches routes as links enter the viewport, in production only, so navigation "feel[s] instant" with no full reload.
  - Without Cache Components, static routes are prefetched in full (client cache TTL 5 min). Dynamic routes are skipped unless they have a `loading.js`, in which case the layout down to the first loading boundary is prefetched.
  - `prefetch={false}` disables prefetching. A hover or intent pattern, `prefetch={active ? null : false}`, restores it on intent.

  — `node_modules/next/dist/docs/01-app/02-guides/prefetching.md` (local copy of [Next.js prefetching guide](https://nextjs.org/docs/app/guides/prefetching))

### Inferences
- Garage has a single route, so Next `<Link>` prefetch and `loading.js` barely apply. The equivalents are TanStack Query `prefetchQuery` (for example, warm the needs list and the next walkthrough step's data and images while the user is on the current step) and `staleTime` long enough that going back renders from cache.
- The global `staleTime:15000` with per-query `staleTime:0` overrides is fine for correctness. Consider rendering cached data immediately and refreshing in the background rather than showing a loading state.
- Good candidates for optimistic UI:
  - checking off a preparation item
  - marking a step done or skipped
  - editing a note
  - setting a reading

  The server stays authoritative because it enforces transitions and stale-revision rejection. On a 409 or stale response, roll back with a clear inline message.
- Do not use optimistic UI to show a completed record as finalized (immutable) before the server confirms, because finished records are immutable server-side.
- Photos: show the local thumbnail from the `File` object (object URL) the moment it is captured. Upload in the background with a thin determinate progress indicator on that thumbnail, which follows NN/g's progress-bar rule for uploads.
- Autosave: debounce field writes. Show nothing while saving, and show a quiet state only on failure, or "Saved" briefly next to the field when the user explicitly finishes a record. This avoids constant "Saving..." noise and keeps users informed only when something needs attention. (This is a synthesis; no single source found.)
- Layout stability: reserve image space with known `width`/`height` or `aspect-ratio` for reference photos and owner photos, and keep skeletons the same size as the final content, so nothing shifts when data arrives. The CLS "good" threshold is ≤ 0.1 per web.dev; this figure was not re-fetched in this pass.
- Progressive images: the photo-views system crops large reference photos. Serve appropriately sized WebP or thumbnails first, and decode the zoom-resolution image only on tap-to-zoom.

### Gaps
- The Harrison et al. 2010 effect sizes (for example, how much faster backwards-moving ribbing felt) could not be retrieved; the project page omits them.
- Maister's full list of propositions could not be retrieved (one page returned 403, another was truncated). Only "occupied time feels shorter than unoccupied time" is confirmed here.
- No primary research was found on "Saving..." indicators vs silent autosave.
- The web.dev CLS page was not fetched; the ≤ 0.1 figure comes from prior knowledge.

## 3. Motion design guidance: durations, easing, purpose, reduced motion, spatial continuity

### Takeaway
Motion should explain a change: where something came from, where it went, or that an action registered. Use 150–400 ms for most UI transitions, shorter for small or exiting elements, with decelerating easing for entering and accelerating easing for exiting. Never make users wait for an animation. Honor `prefers-reduced-motion` by removing positional movement, while crossfades may remain. Shared-axis motion fits step-by-step walkthroughs, and container transform fits a card opening into detail.

### Cited Findings
**Material 3 tokens** (from Material Components Android, which mirrors M3; the m3.material.io pages render client-side and could not be fetched)
- Durations:
  - short1–4 = 50/100/150/200 ms
  - medium1–4 = 250/300/350/400 ms
  - long1–4 = 450/500/550/600 ms
  - extra-long1–4 = 700/800/900/1000 ms

  "Longer animations should use longer durations." — [MDC-Android Motion.md](https://raw.githubusercontent.com/material-components/material-components-android/master/docs/theming/Motion.md)
- Easing:
  - standard `cubic-bezier(0.2, 0, 0, 1)` for utility motion that begins and ends on screen
  - standard decelerate `(0, 0, 0, 1)` for entering
  - standard accelerate `(0.3, 0, 1, 1)` for exiting
  - emphasized: a path curve, for common M3 motion
  - emphasized decelerate `(0.05, 0.7, 0.1, 1)` for entering
  - emphasized accelerate `(0.3, 0, 0.8, 0.15)` for exiting

  — [MDC-Android Motion.md](https://raw.githubusercontent.com/material-components/material-components-android/master/docs/theming/Motion.md)
- M3 spring tokens (damping/stiffness):
  - fast spatial 0.9/1400 (small components)
  - default spatial 0.9/700 (bottom sheets, drawers)
  - slow spatial 0.9/300 (full screen)
  - effects springs with damping 1 so color and opacity don't overshoot

  — [MDC-Android Motion.md](https://raw.githubusercontent.com/material-components/material-components-android/master/docs/theming/Motion.md)
- Transition patterns:
  - **Container transform**: a container visibly becomes another screen, for example a card opening a details page.
  - **Shared axis**: elements with a spatial or navigational relationship, such as steppers, onboarding steps, or parent-child navigation, along X, Y or Z.
  - **Fade through**: unrelated destinations, such as bottom-nav tabs or refresh.
  - **Fade**: elements entering or leaving within the screen, such as dialogs, menus and snackbars.

  — [MDC-Android Motion.md](https://raw.githubusercontent.com/material-components/material-components-android/master/docs/theming/Motion.md)

**MUI (what the app already uses)**
- MUI theme defaults:
  - Durations: shortest 150, shorter 200, short 250, standard 300, complex 375, enteringScreen 225, leavingScreen 195 ms.
  - Easings: easeInOut `(0.4,0,0.2,1)`, easeOut `(0,0,0.2,1)`, easeIn `(0.4,0,1,1)`, sharp `(0.4,0,0.6,1)`.

  — [MUI Transitions](https://mui.com/material-ui/customization/transitions/)
- MUI's `theme.motion.reducedMotion` (`never` | `system` | `always`) exists only since v9.1.0. It covers MUI transition components (Collapse, Fade, Grow, Slide, Zoom) and animated components (Accordion, Menu, Tabs). Custom CSS transitions need their own overrides. — [MUI Transitions](https://mui.com/material-ui/customization/transitions/). The project is on MUI 7.3.10, so this option is not available without an upgrade.

**Apple HIG, Motion**
- "Add motion purposefully, supporting the experience without overshadowing it." Gratuitous motion "can distract people and may make them feel disconnected or physically uncomfortable." — [Apple HIG, Motion](https://developer.apple.com/design/human-interface-guidelines/motion)
- "Make motion optional": never use motion as the only way to convey important information, and supplement it with haptics and audio. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/motion)
- "Aim for brevity and precision in feedback animations." "In apps, generally avoid adding motion to UI interactions that occur frequently." — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/motion)
- "Strive for realistic feedback motion that follows people's gestures and expectations." — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/motion)
- "Let people cancel motion": don't make people wait for an animation to finish, especially one they see repeatedly. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/motion)

**Next.js view-transition guidance** (installed 16.4.6 docs)
- Shared-element morph: "when an object persists across a cut, it communicates continuity", which is described as the most important pattern. Suggested morph duration is 400 ms ("slow enough to register but fast enough to feel direct"). — `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md` ([online](https://nextjs.org/docs/app/guides/view-transitions))
- Asymmetric enter and exit timing: exit 150 ms ease-out, enter fade 210 ms delayed by the exit, slide movement 400 ms. "Old content should leave quickly so it does not compete for attention. New content should arrive more gently." Directional slides for forward and back navigation. — same doc
- Reduced motion: at minimum, `@media (prefers-reduced-motion: reduce)` sets animation durations to 0s. A more refined approach keeps crossfades and opacity while removing positional movement. — same doc

### Inferences
- Concrete defaults for Garage:
  - Taps and pressed states: about 100 ms or instant.
  - Small toggles and chips: 150–200 ms.
  - Sheets, dialogs and expanding sections: 225–300 ms (MUI `enteringScreen`/`leavingScreen` already match).
  - Walkthrough step to step: horizontal shared-axis slide, about 300 ms, ending under 400 ms, with direction matching next and previous.
  - Opening a task or step card into detail: container transform or shared-element morph, about 300–400 ms.
  - Exits always shorter than entries.
- Nothing should exceed about 400 ms in a repeated flow (the HIG point about frequent interactions). Every animation must be interruptible: a tap during a transition acts immediately.
- Spatial model for the journey: forward through the journey is a slide left, back is a slide right, and drill-in is a morph. Tabs and vehicle switching use fade-through, because they are unrelated destinations and not spatial.
- Reduced motion: replace slides and morphs with a quick crossfade (about 150 ms) or an instant swap. Keep the photo-view mark pulse disabled under reduced motion, as `photo-view.tsx` already does. On MUI 7, wrap MUI transitions via `useMediaQuery('(prefers-reduced-motion: reduce)')` and set `timeout={0}`, or set theme `transitions.create` overrides.
- Decorative motion to avoid: shimmer skeletons, bouncing icons, celebratory animations on every save, and parallax on reference photos.

### Gaps
- m3.material.io and Apple HIG pages render client-side. M3 values come from the MDC-Android docs, and HIG quotes come from Apple's JSON data endpoint. Current M3 Expressive guidance (motion schemes, spring defaults for the web) was not fully verified.
- No empirical study was found that ties specific UI durations (for example, 300 ms vs 500 ms) to task performance. Duration ranges are design-system conventions, not experimental results.

## 4. Web techniques: View Transitions, scroll snap, touch feedback, haptics, tap delay, overscroll, safe areas, input modes, keyboard

### Takeaway
Same-document View Transitions now work in all major engines, including iOS Safari 18+, so continuity animations are viable with graceful no-animation fallback. React `<ViewTransition>` is available through Next's vendored React. Haptics are not possible on iOS Safari (no Vibration API), so feedback must be visual. The 300 ms tap delay is gone with a proper viewport meta tag. Use `inputmode`, `overscroll-behavior`, `env(safe-area-inset-*)` and `interactive-widget` to make phone input feel native.

### Cited Findings
- **Same-document View Transitions** browser support:
  - Safari iOS 18.0+
  - Safari desktop 18.0+
  - Chrome 111+
  - Chrome Android (supported)
  - Firefox 144+ (143 behind a flag)

  Global usage is about 93%. No partial-support flags. — [caniuse, View Transitions (single-document)](https://caniuse.com/view-transitions)
- **React `<ViewTransition>` in Next.js**:
  - Next docs: "View transitions work in the App Router with no configuration. React 19.3 includes the `<ViewTransition>` component and `addTransitionType` API."
  - `<ViewTransition>` animations activate only through Transitions (`startTransition`), `<Suspense>` and `useDeferredValue`. "Regular `setState` calls do not trigger them." Route navigations are transitions automatically.
  - React's integration uses transition types and `view-transition-class` (Chromium 125+ and recent Safari and Firefox). "Some animations may behave differently in Safari." Without support, the app works and simply doesn't animate.

  — `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md` ([online](https://nextjs.org/docs/app/guides/view-transitions))
- Hit-testing skips named view-transition participants for the duration of a transition, so keep transitions short and avoid naming elements the user taps rapidly. — same doc
- A shared-element morph only pairs if the destination renders in the same commit. If the destination suspends into a fallback first, no pair forms and the content uses its enter animation. — same doc
- React's own docs still list `<ViewTransition>` as Canary/Experimental. The `experimental.viewTransition` Next config flag is marked not recommended for production, and older Next 15 docs used `unstable_ViewTransition`. — [react.dev, ViewTransition](https://react.dev/reference/react/ViewTransition); [Next.js viewTransition config](https://nextjs.org/docs/app/api-reference/config/next-config-js/viewTransition). Local check: Next 16.4.6's vendored React exports `ViewTransition`, but the standalone `react@19.2.7` package installed in the repo does not. Types may need adjusting.
- **Tap delay**: `<meta name="viewport" content="width=device-width">` removes the 300–350 ms double-tap-zoom delay while keeping pinch-zoom (Chrome 32+, 2014; iOS got a similar fix in 9.3, 2016). `touch-action: manipulation` is the alternative. — [Chrome Developers, 300ms tap delay, gone away](https://developer.chrome.com/blog/300ms-tap-delay-gone-away)
- **Vibration API**: not supported in Safari iOS or desktop Safari at any version, nor in Firefox for Android. Supported in Chrome Android and Samsung Internet. Global about 79%. — [caniuse, Vibration](https://caniuse.com/vibration)
- **Virtual keyboard** (`interactive-widget` viewport key, Chrome 108+, not Chrome on iOS):
  - `resizes-visual` (default): only the visual viewport shrinks; fixed elements can be hidden by the keyboard.
  - `resizes-content`: the layout viewport also shrinks, and viewport units shrink.
  - `overlays-content`: neither viewport resizes.

  — [Chrome Developers, viewport resize behavior](https://developer.chrome.com/blog/viewport-resize-behavior)
- **inputmode**: `decimal` gives a numeric keypad with the locale decimal separator; `numeric` gives digits only (a minus key may not appear). It does not validate. The pattern `type="text" inputmode="decimal"` keeps free-form text. Baseline widely available since Dec 2021. `enterkeyhint` labels the return key. — [MDN, inputmode](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inputmode)
- **Safe areas**: `env(safe-area-inset-top|right|bottom|left)` gives the distance from non-rectangular display edges, toolbars or dynamic keyboards. The value is 0 on a plain rectangular viewport. Use it with a fallback: `calc(1em + env(safe-area-inset-bottom, 0px))` for fixed bottom bars. — [MDN, env()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/env). Requires `viewport-fit=cover` in the viewport meta tag on iOS. That requirement comes from the fetch tool's general knowledge and is not on the MDN page.
- **overscroll-behavior**:
  - `contain` stops scroll chaining to the parent (bounce may remain).
  - `none` also stops bounce.
  - `overscroll-behavior-y: none` on `html, body` disables pull-to-refresh.
  - Useful for modals and sheets so the page behind doesn't scroll.
  - MDN marks it "not Baseline".

  — [MDN, overscroll-behavior](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overscroll-behavior)

### Inferences
- Garage changes screens through client state, not routes, so React `<ViewTransition>` animates only if those state changes are wrapped in `startTransition`. Alternatively, call `document.startViewTransition()` directly around the state update, wrapped in `flushSync`. Either way, without support the app degrades to an instant swap.
- Good uses of view transitions in Garage:
  - The step image or photo-view morphs from the thumbnail in the plan or library into the active step.
  - Walkthrough steps slide forward and back.
  - The vehicle card morphs into its dashboard.
- Avoid naming elements that are tapped in rapid succession, such as checklist rows and step Next buttons, because of the hit-testing caveat.
- Walkthrough swiping: CSS `scroll-snap-type: x mandatory` with `scroll-snap-align: start` per step gives native-feeling swipe on iOS and Android with no JS gesture library. Pair it with explicit Next and Back buttons, because swiping is undiscoverable for beginners and conflicts with photo pan and zoom inside a step. Scroll-snap support details were not fetched in this pass; it is widely supported.
- Touch feedback: MUI ButtonBase ripple and pressed states give immediate (< 100 ms) visual acknowledgement. Make sure custom tappable areas (photo marks, wheel-map corners) also get an `:active` or pressed style, and keep touch targets large (gloved or dirty hands in a garage). There are no haptics on iPhone, so never rely on vibration. Optionally call `navigator.vibrate?.(10)` on Android only, as progressive enhancement.
- Numeric readings (tread depth, pressure, odometer): `inputmode="decimal"` (already used) plus `enterkeyhint="next"` or `"done"` to step through fields. Keep the focused field visible by scrolling it into view on focus (`scrollIntoView({block:'center'})`), and avoid fixed bottom bars covering it. Consider `interactive-widget=resizes-content` for Android Chrome. iOS Safari behaves like `resizes-visual`, so test fixed footers there.
- Disable page-level pull-to-refresh during walkthroughs (`overscroll-behavior-y: none` or `contain` on the step scroller) so an accidental downward swipe doesn't reload mid-task. Use `overscroll-behavior: contain` on bottom sheets and zoom views.

### Gaps
- The exact iOS Safari behavior of `interactive-widget` and the VirtualKeyboard API was not verified; the Chrome article covers Chrome only.
- Safari's support version for `overscroll-behavior` was not retrieved; MDN's table was truncated.
- Support tables for CSS scroll snap and `prefers-reduced-motion` were not fetched in this pass.
- Whether iOS 18 or later exposes any web haptics workaround (for example, the `<input type="checkbox" switch>` trick) was not researched, and is not a reliable or sanctioned API.

## 5. Feedback and state visibility: confirming saves, undo vs confirm, snackbars, error recovery

### Takeaway
Prefer reversible actions with Undo over "Are you sure?" dialogs. Reserve confirmations for serious, irreversible consequences (in Garage, finalizing an immutable record or deleting history), and word them with the specific outcome. Confirm routine saves through the state change itself or a brief snackbar with at most one action. Show errors inline with the user's input kept and a retry, never as a dead end.

### Cited Findings
- "Use a confirmation dialog before committing to actions with serious consequences", especially those that cannot be undone. Overuse leads to automatic "Yes" clicking: "Such automated behavior provides no protection at all." — [NN/g, Confirmation Dialogs Can Prevent User Errors (If Not Overused)](https://www.nngroup.com/articles/confirmation-dialog/)
- "Do go to great lengths to provide undo." — [NN/g](https://www.nngroup.com/articles/confirmation-dialog/)
- How to word confirmations:
  - Avoid "Are you sure you want to do this?"
  - Restate the specific action and its consequence.
  - Label buttons with the outcome, not Yes/No.
  - Don't default to "Yes".
  - Reserve type-to-confirm for the rarest, most dangerous actions.

  — [NN/g](https://www.nngroup.com/articles/confirmation-dialog/)
- Material snackbar rules:
  - Auto-dismiss after a minimum of 4 s and a maximum of 10 s.
  - At most one action.
  - "Dismiss" or "Cancel" labels are inappropriate because the bar disappears on its own.
  - Show one at a time.

  — [material.io snackbars (via search summary)](https://material.io/components/snackbars); [Material 1 snackbars & toasts](https://m1.material.io/components/snackbars-toasts.html). Other systems vary: Customer.io uses 5 s without an action and 10 s with one; Equinor uses 5–10 s. — [Customer.io](https://design.customer.io/components/snackbar); [Equinor EDS](https://eds.equinor.com/docs/components/feedback/snackbar)
- TanStack "via the UI" optimistic pattern: on error, keep the user's submitted variables and show the item in an error state with a Retry button. — [TanStack Query](https://tanstack.com/query/v5/docs/framework/react/guides/optimistic-updates)
- Apple: don't rely on motion alone to convey important information. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/motion)

### Inferences
- Garage feedback rules:
  1. Routine edits (check an item, enter a reading, add a note) confirm by the visible state change. No toast.
  2. Ending a meaningful unit (record saved, session finished) gets a brief snackbar such as "Rotation recorded", with an optional single "View" or "Undo" action and 4–10 s auto-dismiss. Under 4 s is too short to read.
  3. Removing a photo or a draft item gets an Undo snackbar, not a confirm dialog. Implement as soft delete with delayed commit (the Gmail "Undo send" model), or by keeping the server object recoverable.
  4. Finalizing an immutable completed record is the one place for a confirmation. Word it with the consequence ("Finish and lock this record? Readings can't be edited after this."), with buttons "Finish record" and "Keep editing".
- Errors:
  - Keep the user's input and photos locally.
  - Show the error next to the affected item in plain language.
  - Offer one obvious next action (Retry, or Reload latest for a stale revision).
  - Never discard a draft because of a network failure.
- Snackbars must not cover the bottom action bar or the keyboard. Respect `env(safe-area-inset-bottom)`, and place snackbars above the fixed bottom actions.

### Gaps
- The current m3.material.io snackbar page (client-rendered) could not be fetched. The 4–10 s and single-action rules are confirmed via the material.io search summary and Material 1, not the M3 page text.
- No NN/g article specifically on the Gmail undo pattern was retrieved. The Gmail reference is common industry knowledge, not cited here.
- Accessibility guidance on auto-dismissing snackbars with actions (WCAG 2.2.1 Timing Adjustable) was not researched in this pass.

## 6. Next.js / React / TanStack Query specifics and offline behavior for flaky garage Wi-Fi

### Takeaway
In Next 16, prefetch, `loading.js` and Suspense streaming make route changes instant, and an experimental `useOffline` keeps navigations and Server Actions pending until the connection returns. Garage uses client-side state and TanStack Query, though, so its levers are:
- a sensible `staleTime` plus prefetching
- optimistic mutations
- TanStack network modes (`offlineFirst`, paused mutations)
- locally persisted drafts and photos

### Cited Findings
- `loading.js` and Suspense: a dynamic route is prefetched only up to its loading boundary, and the rest streams in after navigation behind Suspense boundaries. — local `prefetching.md` ([Next.js prefetching](https://nextjs.org/docs/app/guides/prefetching))
- `experimental.useOffline` (Next 16, experimental):
  - A failed navigation, RSC fetch, prefetch or Server Action "no longer throws when the network is down. Next.js keeps it pending and retries it once the connection returns."
  - The UI sits in its loading state, and the `useOffline` hook lets you show offline feedback.
  - It does not cover client `fetch()` or React Query requests, which "stay under that library's own retry policy".
  - The docs pair it with `cacheComponents` and `partialPrefetching` so the App Shell is prefetched for offline navigations.

  — `node_modules/next/dist/docs/01-app/02-guides/offline-support.md` ([online](https://nextjs.org/docs/app/guides/offline-support))
- TanStack Query network modes:
  - `online` (default): no fetch without a connection; `fetchStatus` becomes `paused`. A pending query can be paused, so spinners shouldn't key off `pending` alone.
  - `always`: ignore connectivity.
  - `offlineFirst`: run the queryFn once (it may succeed from a service worker or HTTP cache), then pause retries.
  - Paused queries continue when the connection returns. Mutations also don't fire offline in `online` mode.

  — [TanStack Query, Network Mode](https://tanstack.com/query/v5/docs/framework/react/guides/network-mode)
- React `useOptimistic` and `useTransition`: optimistic state is scoped to a pending Action and reverts when it ends. `isPending` from `useTransition` signals pending state. — [react.dev, useOptimistic](https://react.dev/reference/react/useOptimistic)
- TanStack optimistic mutations: `onMutate` / `onError` rollback / `onSettled` invalidate. — [TanStack Query](https://tanstack.com/query/v5/docs/framework/react/guides/optimistic-updates)

### Inferences
- Garage currently has `retry:false`. On flaky Wi-Fi, one dropped request becomes an immediate error. Prefer:
  - a small retry count with backoff for GETs
  - `networkMode:'offlineFirst'` if a service worker caches API GETs
  - showing cached data with a subtle "offline" indicator rather than an error screen
- Mutations during a walkthrough should never lose data. Keep drafts and readings in local state or IndexedDB (the app already has `src/ui/draft.ts`). Queue writes while offline: TanStack paused mutations resume on reconnect, and their persistence requires the persist plugin plus `setMutationDefaults`, which was not verified in this pass. Reconcile with server revisions on reconnect.
- A PWA service worker would let the app shell and cached reference photos (`public/guide/local-guided/`) load with no Wi-Fi. Next's docs link a progressive-web-apps guide, which was not read in this pass. This matters most for walkthrough images, the heaviest assets.
- `useOffline` and React `<ViewTransition>` help only route-based navigation and Server Actions. With Garage's single-route client architecture, equivalent behavior must come from TanStack Query and `startTransition`.
- Spinner discipline:
  - Under 1 s: show nothing extra, keep the old content visible (`placeholderData: keepPreviousData` or a transition), and at most dim it.
  - 1–10 s on a full-screen first load: a layout-matching static skeleton.
  - Uploads and reports: determinate progress.

### Gaps
- TanStack Query mutation persistence and resume details (`persistQueryClient`, `resumePausedMutations`) were not fetched.
- The Next.js PWA guide and service-worker tooling (for example, Serwist) for Next 16 were not researched. Compatibility with the app's Docker/nginx setup is unknown.
- `useOffline` is experimental, and its reliability was not assessed.
