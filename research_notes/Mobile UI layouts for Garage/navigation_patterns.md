# Mobile-first navigation and layout guidance for a task-focused utility app (Garage)

Scope note: Two primary sites, m3.material.io and the Apple HIG HTML pages, are JavaScript-rendered and returned empty to the fetch tool. Apple HIG text was pulled from Apple's own JSON endpoints (`developer.apple.com/tutorials/data/design/human-interface-guidelines/<page>.json`), so the quotes are verbatim. Material 3 guidance comes from Google's Android design docs (developer.android.com), which restate M3, plus SAP Fiori's M3 component pages and 9to5Google's reporting on M3 Expressive. Those last two are secondary sources and are marked as such.

## Q1. Material Design 3 components (navigation bar, rail, top app bar, sheets, FAB, bottom app bar/toolbar, etc.) and what MUI supports

### Takeaway
M3 says a navigation bar holds 3 to 5 top-level destinations on compact screens and becomes a navigation rail on larger ones. The bar belongs on primary pages only. Pages deeper in the hierarchy that have actions get a toolbar instead, and the two should not be shown together. That rule directly addresses Garage's "two bottom bars" problem. MUI v7 still implements Material Design 2. It has close equivalents for most of these components but no native M3 or M3 Expressive components.

### Cited Findings
- **Navigation bar: 3 to 5 destinations at the same hierarchy level, becoming a rail on large screens.** "The navigation bar can hold three to five navigation destinations across the same hierarchy level. This component translates to the navigation rail for large screens." — [Android Developers: Layouts and navigation patterns](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)
- **The drawer is a weaker alternative on phones.** The navigation drawer "can hold more than five navigation destinations, the pattern isn't as ideal as the navigation bar … because users must reach for the top bar on compact sizes." — [Android Developers: Layouts and navigation patterns](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)
- **Adaptive navigation.** "Avoid using the same bottom navigation bar across sizes." Do: "use a nav rail on large screens"; Don't: "Use a bottom navigation bar on large screen sizes." Medium sizes "can use the nav rail or horizontal navigation items." — [Android Developers: Layouts and navigation patterns](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)
- **Secondary navigation.** Tabs and the bottom app bar "are secondary navigation patterns that you can use to supplement primary navigation or appear on child views." — [Android Developers: Layouts and navigation patterns](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)
- **FAB: only one highest-importance action per screen.** "For actions of the highest importance, a FAB provides a large and prominent button … Provide only one action at a time at this level. A FAB can appear in multiple sizes and an expanded form, which includes a label." Secondary actions go in the top bar or inline near related content, and infrequent ones go in an overflow menu. — [Android Developers: Layouts and navigation patterns](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)
- **Nav bar usage, from SAP Fiori's M3 component pages (secondary source).** Use it for "two to five core destinations". Don't use it with only one destination. Keep labels short and avoid wrapping, truncating or shrinking them. Compact windows stack the icon above the label, and medium windows put the label beside the icon. — [SAP Fiori for Android: M3 Navigation bar usage](https://www.sap.com/design-system/fiori-design-android/v26-4/components/m3-standard-components/navigation-bar/usage). Note the conflict: Android's own doc says three to five ([Android Developers](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)).
- **M3 Expressive (May 2025): nav bar and toolbars on different pages.** "Show the navigation bar on primary pages, and toolbars on subsequent pages with actions." 9to5Google reports that Google advises against pairing a toolbar with a bottom navigation bar. The bottom app bar is deprecated and "should be replaced with the docked toolbar." A docked toolbar is "best used for global actions that remain the same across multiple pages". A floating toolbar is "best used for contextual actions relevant to the body content or the specific page" and can pair with a FAB. — [9to5Google, May 18 2025 (secondary, quoting M3 docs)](https://9to5google.com/2025/05/18/material-3-expressive-toolbars/)
- **M3 Expressive navigation changes.** The original navigation bar is deprecated in favor of a shorter "flexible navigation bar". The navigation drawer "is being deprecated" in favor of a navigation rail with collapsed and expanded forms, for "medium, expanded, large, or extra-large window sizes". — [9to5Google, May 14 2025 (secondary)](https://9to5google.com/2025/05/14/material-3-expressive-navigation/). Compose ships a `FlexibleBottomAppBar` — [Android API reference](https://developer.android.com/reference/kotlin/androidx/compose/material3/FlexibleBottomAppBar.composable)
- **M3 bottom sheets.** Compose implements M3's modal bottom sheet as `ModalBottomSheet`, linked to M3's bottom-sheets spec. — [Android Developers: Bottom sheets](https://developer.android.com/develop/ui/compose/components/bottom-sheets). For modal vs. nonmodal semantics, see the NN/g findings in Q3.
- **MUI status.** MUI's BottomNavigation page says bars should "display three to five destinations". With three destinations, labels show at all times (`showLabels`). With four or five, inactive items show icons only. The page links to m2.material.io, which implies MD2. — [MUI: Bottom Navigation](https://mui.com/material-ui/react-bottom-navigation/)
- **MD3 in MUI was delayed.** MUI's 2024 year-end post said MD3 had slipped and was a top priority for 2025. — [MUI blog: Material UI 2024 updates](https://mui.com/blog/material-ui-2024-updates/). The January 1, 2026 roadmap post says "Material UI continues to be a core focus" and does not mention MD3. Its "don't recommend for new projects" language refers to MUI Sync and Toolpad Core, not Material UI. — [MUI blog: 2026 and beyond](https://mui.com/blog/2026-and-beyond/)
- **MUI equivalents I verified by fetching each page's `.md` source:**
  - Bottom sheet: `Drawer`/`SwipeableDrawer` with `anchor="bottom"`, including a "Swipeable edge" demo that keeps a visible edge when closed (a peeking sheet) — [MUI: Drawer](https://mui.com/material-ui/react-drawer/)
  - Extended FAB: `Fab variant="extended"` ("FABs come in two types: regular, and extended") — [MUI: Floating Action Button](https://mui.com/material-ui/react-floating-action-button/)
  - Segmented-button equivalent: `ToggleButtonGroup exclusive` — [MUI: Toggle Button](https://mui.com/material-ui/react-toggle-button/)
  - Stepper (described as "a wizard-like workflow") and `MobileStepper` with "text, dots, and progress" variants — [MUI: Stepper](https://mui.com/material-ui/react-stepper/)
  - App bar features: Bottom App Bar, `useScrollTrigger` for hide-on-scroll, and an "Elevate App bar" demo — [MUI: App Bar](https://mui.com/material-ui/react-app-bar/)
  - Linear and circular progress — [MUI: Progress](https://mui.com/material-ui/react-progress/)

### Inferences
- Garage's planner has a sticky "22 tasks · Continue" bar above the bottom nav. Under M3 that screen is a "subsequent page with actions", so it should show the action bar or extended FAB instead of the navigation bar, not both.
- Garage currently puts Inventory and Settings in an overflow menu while using a 4-tab bar plus a desktop rail. That matches M3: 3 to 5 bar destinations, rail at medium widths and up, infrequent items in overflow.
- Because MUI is MD2-based, M3 patterns have to be composed from MUI primitives: a bottom `Drawer` for sheets, `Fab variant="extended"` for extended FABs, `ToggleButtonGroup` for segmented buttons, and a custom fixed `Paper` for a docked toolbar.

### Gaps
- I could not read the M3 pages for top app bar variants (small, center-aligned, medium, large), search, lists, chips, segmented buttons or progress indicators, because the site is JavaScript-rendered. I found no textual mirror in this session.
- I could not confirm the bottom app bar deprecation and the "don't pair toolbar with nav bar" rule on m3.material.io itself. Both rest on 9to5Google's quotes of the M3 docs.
- Exact M3 nav bar heights and target dimensions were not retrieved.

## Q2. Apple HIG: tab bars, modality and full-screen tasks, sheets and detents, toolbars, when to hide the tab bar

### Takeaway
Apple says tab bars are for navigation, never actions, and should stay visible across sections. The one sanctioned exception is a modal view covering the bar, "because a modal is temporary and self-contained." Multistep, in-depth tasks suit a full-screen modal with a clear title and an obvious exit. Sheets are for short, simple tasks: one at a time, a medium detent for progressive disclosure, and a grabber. Apple also documents a tab bar "accessory" (the Music MiniPlayer), the native pattern behind a "session in progress" bar.

### Cited Findings (verbatim from Apple's HIG JSON data)
- **Tab bars are for navigation, not actions.** "Use a tab bar to support navigation, not to provide actions … If you need to provide controls that act on elements in the current view, use a toolbar instead." — [HIG: Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- **When the tab bar may be hidden.** "Make sure the tab bar is visible when people navigate to different sections of your app. If you hide the tab bar, people can forget which area of the app they're in. The exception is when a modal view covers the tab bar, because a modal is temporary and self-contained." — [HIG: Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- **Avoid overflow.** "Avoid overflow tabs … The More tab makes it harder for people to reach and notice content on tabs that are hidden." Also: "Don't disable or hide tab bar buttons, even when their content is unavailable … If a section is empty, explain why." Labels should use "single words whenever possible." Reserve badges for critical information. Customizable bars should "aim for a default list of five or fewer." — [HIG: Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- **Mini-player accessory (the "session in progress" pattern).** "For tab bars with an attached accessory, like the MiniPlayer in Music, you can choose to minimize the tab bar and move the accessory inline with it when a person scrolls down. A person can exit the minimized state by tapping a tab or scrolling to the top of the view." — [HIG: Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) (page updated through June 8, 2026, including Liquid Glass guidance)
- **Modality: purposes.** Modals help people "perform a distinct, narrowly scoped task without losing track of their previous context" or "concentrate on a complex task." "To … help people perform a distinct, multistep task, like editing content, apps can offer a full-screen modal experience." — [HIG: Modality](https://developer.apple.com/design/human-interface-guidelines/modality)
- **Modality: rules.**
  - "Present content modally only when there's a clear benefit."
  - "Aim to keep modal tasks simple, short, and streamlined."
  - "avoid creating a modal experience that feels like an app within your app … If a modal task must contain subviews, provide a single path through the hierarchy."
  - "Consider using a full-screen modal style for in-depth content or a complex task … minimizes distractions … camera views, or … a multistep task."
  - "Always give people an obvious way to dismiss a modal view" (a top-toolbar button or swipe down on iOS).
  - "get confirmation before closing … if closing the view could result in the loss of user-generated content."
  - "Make it easy to identify a modal view's task … provide a title that names the modal view's task."
  - "Let people dismiss a modal view before presenting another one."
  - Source: [HIG: Modality](https://developer.apple.com/design/human-interface-guidelines/modality) (updated December 5, 2023)
- **Sheets.**
  - A sheet is for "a simple task that they can complete before returning to the parent view."
  - "For complex or prolonged user flows, consider alternatives to sheets" (full-screen modal).
  - "Display only one sheet at a time."
  - On iOS a sheet can be nonmodal: "people use its functionality to affect the parent view without dismissing the sheet."
  - Detents: "large is the height of a fully expanded sheet and medium is about half." "In an iPhone app, consider supporting the medium detent to allow progressive disclosure of the sheet's content."
  - "Include a grabber in a resizable sheet."
  - Pair Done with Cancel or Back, and "Avoid showing all three buttons — Cancel, Done, and Back — together." In multistep sheets, Back replaces Cancel after the first step, and Done becomes active on the final step.
  - Source: [HIG: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
- **Toolbars.**
  - "Toolbars act on content in the view, facilitate navigation, and help orient people … In contrast to a toolbar, a tab bar is specifically for navigating between areas."
  - "Choose items deliberately to avoid overcrowding."
  - "Consider temporarily hiding toolbars for a distraction-free experience … do so contextually … and offer ways to reliably restore hidden interface elements."
  - Titles: "Don't title windows with your app name" and "keep the title under 15 characters."
  - Source: [HIG: Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)

### Inferences
- In Apple's terms, a guided maintenance session is a "distinct, multistep task" with camera use. A full-screen modal or focus mode fits it: title it with the task, give it one clear exit (with a save/discard prompt if notes or photos would be lost), and hide the tab bar and global vehicle switcher. The session should not let people navigate to other sections mid-task. That would be an "app within your app".
- The planner's "Continue" control is an action, so per Apple it belongs in a toolbar or bottom action area, not alongside the tab bar.
- A "resume job" bar is legitimate when modeled on the MiniPlayer accessory: attached to the tab bar, tapping it reopens the full-screen session, and it can collapse inline on scroll.
- Medium-detent sheets suit reference images, spec lookups and "why/provenance" details within a step (progressive disclosure). Recording results with several fields and photos is better as a full-screen step than a sheet.

### Gaps
- The HIG pages for "Going full screen" and "Layout" (safe areas) were not fetched.

## Q3. NN/g and Baymard research: bottom nav vs hamburger, wizards, progressive disclosure, long lists, sticky CTAs, one primary action, accordions

### Takeaway
NN/g research consistently favors visible navigation over hidden. A hub-and-spoke structure suits task-based apps where people usually stay in one branch per session. Wizards suit novices and infrequent processes; they need a clear step model, descriptive Next/Back labels and save-and-resume. Progressive disclosure should stop at two levels. Bottom sheets are for short, transient side tasks, never the main path, and never stacked. I found no free Baymard guidance on sticky CTAs. Third-party A/B tests are mixed: sticky bars help when they shorten a long path and do nothing when they duplicate a visible button.

### Cited Findings
- **Hidden navigation is less discoverable.** People used hidden menus in 27% of desktop cases vs. 48% for visible navigation and 50% for combo navigation. The penalty on mobile was smaller but real: hiding global navigation "degrades the user experience both on desktop and on mobile." — [NN/g: Hamburger Menus and Hidden Navigation Hurt UX Metrics](https://www.nngroup.com/articles/hamburger-menus/); [NN/g: Find navigation on mobile even with hamburger](https://www.nngroup.com/articles/find-navigation-mobile-even-hamburger/)
- **Mobile navigation patterns (NN/g, Raluca Budiu, 2015, still the canonical primer).**
  - Tab and navigation bars are "well suited for sites with relatively few navigation options". Past about five items, targets get too small.
  - The hamburger "makes the navigation options least discoverable" and suits "content-heavy, browse-mostly" apps.
  - The navigation hub (hub-and-spoke) "can work well in task-based websites and apps, especially when users tend to limit themselves" to one branch per session. The cost is an extra step per section change.
  - Source: [NN/g: Basic Patterns for Mobile Navigation](https://www.nngroup.com/articles/mobile-navigation-patterns/)
- **Wizards (NN/g, Raluca Budiu, 2017).**
  - "Use wizards for novice users or infrequent processes," and offer a faster path for frequent users.
  - "Communicate a clear mental model of the process" by showing the steps and highlighting the current one, and say how many steps there are.
  - Enforce sequential order. If any order works, the task is not a good wizard.
  - Use descriptive Next and Back labels instead of generic ones.
  - Let people exit, save progress and resume.
  - Make each step self-sufficient.
  - Reuse previous selections as defaults.
  - Source: [NN/g: Wizards: Definition and Design Recommendations](https://www.nngroup.com/articles/wizards/)
- **Progressive disclosure (NN/g, Jakob Nielsen).**
  - It "defers advanced or rarely used features to a secondary screen."
  - "The very fact that something appears on the initial display tells users that it's important."
  - "Designs that go beyond 2 disclosure levels typically have low usability."
  - Staged disclosure (wizards) works when "you can divide a task into distinct steps that have little interaction" and fails when steps are interdependent.
  - Source: [NN/g: Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)
- **Bottom sheets (NN/g, Page Laubheimer, June 2023).**
  - A modal sheet "blocks any interactions with the background content". Use a nonmodal sheet for details alongside the main content.
  - The grabber is "easy to ignore", so provide "a clear Close button" and support system Back to dismiss.
  - The sheet is "inherently a transient UI element". Avoid it for lengthy or complex content, and do not use it "to replace typical page-to-page user flows."
  - Never stack sheets. Stacking is "one of the biggest issues."
  - The bottom of the screen is not always the easiest area to reach.
  - Source: [NN/g: Bottom Sheets: Definition and UX Guidelines](https://www.nngroup.com/articles/bottom-sheet/)
- **Accordions on mobile.** NN/g says accordions conserve space on mobile and give an overview of a long page, but they "can also cause disorientation and too much scrolling" unless designed carefully. — [NN/g video: Accordions on Mobile](https://www.nngroup.com/videos/accordions-on-mobile/). On small screens people often stop scrolling before the end of very long pages, and reading on mobile is harder, so structure helps. — [NN/g: Accordions for complex content](https://www.nngroup.com/articles/accordions-complex-content/). Accordions are a form of progressive disclosure. — [NN/g: Accordions on desktop](https://www.nngroup.com/articles/accordions-on-desktop/)
- **Sticky CTAs (non-Baymard A/B evidence, mixed).**
  - One test that showed a bottom button after the user scrolled past the form raised sales 25%. — [Conversion Rate Experts](https://conversion-rate-experts.com/sticky-cta-win-report/)
  - Another test saw conversion fall 7.7% while add-to-cart rose 6.8%. — [cleancommit.io](https://cleancommit.io/ab-tests/mobile-bottom-sticky-add-to-cart-button/)
  - A sticky bar that duplicated a visible button gave no lift (−2.9% revenue per visitor). It helps "when it shortens a path." — [convertibles.dev](https://convertibles.dev/blogs/optimization/does-sticky-add-to-cart-increase-conversions)
- **One primary action.** M3: the FAB carries the highest-importance action, and you should "provide only one action at a time at this level." — [Android Developers](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)

### Inferences
- Garage's journey is task-based and single-branch per session (one car, one service visit), which is NN/g's hub-and-spoke case. A contextual "Garage/Today" hub with a few visible tabs fits better than a hamburger.
- The Plan/Prepare/Do/Done stepper is defensible under NN/g because the owner is a novice and maintenance is infrequent. It needs descriptive buttons ("Start work", "Record results") instead of "Next", save-and-resume, and remembered defaults. Prepare and Do are not strictly interdependent, so the stepper should not force rigid order where it adds friction.
- A sticky Continue bar earns its place on a long task list because it shortens the path. It should replace the bottom nav on that screen, not stack on it.
- "Coming up", provenance and confidence details belong one level down (accordion or medium sheet) and no deeper, per the two-level limit.

### Gaps
- I found no free Baymard research on sticky CTAs, long selectable lists or checkbox lists. The relevant Baymard material is behind the paid M-Commerce report ([Baymard mobile research](https://baymard.com/research-articles/mobile-commerce-design)).
- I did not retrieve NN/g's specific guidance on checkbox lists, select-all or long-list selection.
- NN/g's written mobile-accordion recommendations (beyond the video summary) were not retrieved.

## Q4. Thumb zone and reachability, touch target sizes, one-handed use, glanceability

### Takeaway
Hoober's field data shows grips vary and change "every few seconds". He later retracted his own thumb-zone drawings: people touch the center most often, fastest and most accurately. Targets should be about 7 mm in the center and about 12 mm at the edges and corners. WCAG 2.2 AA requires 24×24 CSS px, and 44×44 is the enhanced (AAA) target that platforms use as their baseline. Nothing I found gives figures for gloves or arm's-length reading.

### Cited Findings
- **Hoober's 2013 field study.** 1,333 observations, 780 of people touching screens. Grips: one-handed 49%, cradled 36%, two-handed 15%. "Users change the way they're holding their phone very often—sometimes every few seconds." Don't put dangerous functions where reaching causes grip shifts. In 2017 comments he asked readers to "ignore those drawings" (the reach charts), saying people touch the center most often, fastest and most accurately. — [UXmatters: How Do Users Really Hold Mobile Devices?](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php)
- **Hoober 2017: design for fingers, touch and people.**
  - People "prefer to view and touch the center of the screen."
  - Target about 7 mm in the center and about 12 mm in the corners, sized so 95% of taps land.
  - Primary content goes in the center, secondary actions and tabs along the top and bottom edges, and tertiary items behind corner menus.
  - The common thumb-sweep chart is "well-known, but incorrect."
  - Tabs beat menus for subsections, but avoiding drill-down entirely is better.
  - Keep dangerous items away from other controls.
  - Source: [UXmatters: Design for Fingers, Touch, and People, Part 1](https://www.uxmatters.com/mt/archives/2017/03/design-for-fingers-touch-and-people-part-1.php)
- **Hoober heuristics summarized by Addy Osmani.** Keep key content central and center key actions where possible. — [Addy Osmani: Modern Touch-Friendly Design](https://addyosmani.com/blog/touch-friendly-design/)
- **NN/g: the bottom is not automatically easiest to reach.** NN/g notes the bottom of the screen is "not always the easiest area to reach", so reachability alone does not justify bottom sheets. — [NN/g: Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/)
- **WCAG 2.2 SC 2.5.8 Target Size (Minimum), Level AA.** "At least 24 by 24 CSS pixels", with a spacing exception for a 24 px circle. SC 2.5.5 (Enhanced, AAA) uses 44×44 CSS px. For important controls, "consider aiming for the stricter 2.5.5." — [W3C: Understanding SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- **Tab bar width.** Past about five items, a tab bar cannot keep optimal target sizes. — [NN/g: Basic Patterns for Mobile Navigation](https://www.nngroup.com/articles/mobile-navigation-patterns/)

### Inferences
- In garage use (dirty hands, possibly gloves, phone propped up or held at arm's length), favor targets well above the minimum: 48 px or larger, with the primary action as a full-width bottom button at 56 px or more and about 12 mm of edge spacing. Use large text for the current instruction and spec, and keep few controls per step. This extrapolates from Hoober's edge figures and WCAG 2.5.5. No source tests gloves.
- Put step imagery and the current instruction in the center, the "Done/Next" action along the bottom edge, and exit/overflow in a top corner. "Skip" and "Discard" should sit apart from "Done".

### Gaps
- I found no authoritative research on glove use, dirty-hand touch input or arm's-length glanceability for phone UIs. Apple's 44 pt and Material's 48 dp minimums were not fetched from primary pages this session; they are widely known but unverified here.
- No 2023–2026 update to Hoober's touch research was found.

## Q5. Patterns: hub-and-spoke vs tabs, contextual home, focus/task mode, avoiding stacked bottom bars, "session in progress" bar

### Takeaway
The authoritative sources converge on a hybrid design:
- a small visible tab bar (3 to 5 tabs) on top-level pages only
- a contextual hub as home, which NN/g's hub-and-spoke pattern fits for task-based apps
- each multistep task runs as a full-screen "focus mode" that hides tabs and global chrome and has one titled exit
- pages below the top level replace the nav bar with an action toolbar rather than stacking on it
- an attached mini-player-style accessory resumes an in-progress task

### Cited Findings
- **Hub-and-spoke** fits task-based apps where people stay in one branch per session. — [NN/g: Basic Patterns for Mobile Navigation](https://www.nngroup.com/articles/mobile-navigation-patterns/)
- **Primary vs subsequent pages.** "Show the navigation bar on primary pages, and toolbars on subsequent pages with actions." Google advises against pairing a toolbar with the navigation bar. — [9to5Google on M3 Expressive toolbars](https://9to5google.com/2025/05/18/material-3-expressive-toolbars/). Tabs and the bottom app bar can "appear on child views" as secondary navigation. — [Android Developers](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)
- **Focus/task mode.**
  - The tab bar may be covered by a modal "because a modal is temporary and self-contained." — [HIG: Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
  - A full-screen modal "minimizes distractions" for multistep tasks. — [HIG: Modality](https://developer.apple.com/design/human-interface-guidelines/modality)
  - "Consider temporarily hiding toolbars for a distraction-free experience." — [HIG: Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- **Session-in-progress accessory.** The Music MiniPlayer is attached to the tab bar, and both minimize inline on scroll. — [HIG: Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)
- **Wizards support save and resume.** "Let users exit midway, save their progress, and resume later." — [NN/g: Wizards](https://www.nngroup.com/articles/wizards/)
- **No stacking of sheets or modals.** "Display only one sheet at a time" — [HIG: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets). "Let people dismiss a modal view before presenting another one" — [HIG: Modality](https://developer.apple.com/design/human-interface-guidelines/modality). Don't stack bottom sheets — [NN/g: Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/)

### Inferences
These are proposed Garage structures synthesized from the citations above, not prescribed by any one source:
- **Garage/Today home.** Vehicle, odometer confirmation, one primary "Start service" action, and a short "do now" list. Everything else sits one tap away.
- **Selection screen ("Service" planner).** No tab bar, a back arrow in the top bar, and one bottom action bar ("Prepare 3 jobs").
- **Active session.** Full-screen focus mode with a task title, a step indicator, an Exit control that saves the draft, and no vehicle dropdown or tabs.
- **Leaving mid-session.** Returning to the tabs shows a slim "Oil change on Camry, step 4 of 9, Resume" bar attached above the tab bar.
- **Desktop.** Use the rail. Focus mode can keep a narrow step list on the side.
- The vehicle dropdown in the app bar is global context. In a session the vehicle is fixed, so showing the switcher there invites a destructive context change.

### Gaps
- I found no primary design-system documentation for the Spotify, Uber or Strava "live activity" bars specifically. Apple's MiniPlayer accessory is the only authoritative source on that pattern.
- I found no source specifically on a "Today"/contextual home for utility apps.

## Q6. PWA and mobile web specifics: safe areas, dvh, installability, standalone, Wake Lock, camera capture

### Takeaway
- Use `viewport-fit=cover` plus `env(safe-area-inset-bottom)` for fixed bottom bars. Since Chrome 135 on Android, sites can draw edge to edge behind the gesture bar.
- Prefer stable `svh`/`lvh` for layout and use `dvh` carefully.
- Screen Wake Lock is supported in Chrome 84, Safari 16.4 and Firefox 126. It requires HTTPS and must be reacquired on `visibilitychange`, which suits a hands-busy guided step.
- `<input type="file" accept="image/*" capture="environment">` opens the rear camera on mobile but is not Baseline.

### Cited Findings
- **Chrome on Android edge to edge (Chrome 135).**
  - The viewport can extend under the gesture navigation bar, with a dynamic "chin".
  - `viewport-fit=cover` means "the viewport will extend up to the bottom edge by default without the chin ever being visible."
  - For fixed bottom bars use `bottom: env(safe-area-inset-bottom, 0px)`. Avoid `padding-bottom: env(safe-area-inset-bottom)` because it causes layout thrashing.
  - Recommended: combine with `env(safe-area-max-inset-bottom, 36px)` and pad `body` by the bar height plus the max inset.
  - Source: [Chrome for Developers: Edge-to-edge migration guide](https://developer.chrome.com/docs/css-ui/edge-to-edge)
- **env() insets.** Insets define the safe area from each viewport edge and are generally 0 on desktop. — [MDN: env()](https://developer.mozilla.org/en-US/docs/Web/CSS/env)
- **iOS standalone quirks.** In installed web apps with `viewport-fit=cover`, several height values and APIs report incorrectly, and `safe-area-inset-bottom` does not update while the keyboard is visible. — [WebKit Bug 254868](https://bugs.webkit.org/show_bug.cgi?id=254868); [WebKit Bug 236445](https://bugs.webkit.org/show_bug.cgi?id=236445) (bug reports; status may have changed)
- **Viewport units.** `svh`/`lvh` are stable, and `dvh` switches between them as the browser UI expands and retracts. `100vh` is "too tall on load" on mobile. Dynamic values are throttled, and "Some browsers even debounce updating entirely depending on the gesture." The on-screen keyboard does not affect viewport units by default. Support: Chrome/Edge 108, Firefox 101, Safari 15.4. — [web.dev: The large, small, and dynamic viewport units](https://web.dev/blog/viewport-units)
- **Screen Wake Lock.**
  - It keeps the screen from dimming or locking; the example use is a recipe app while cooking.
  - Supported in Chrome/Edge 84, Firefox 126 and Safari 16.4. HTTPS only.
  - The lock is released when the tab is hidden, so reacquire it on `visibilitychange`.
  - `navigator.wakeLock.request('screen')` goes in try/catch because the browser may refuse.
  - Source: [Chrome for Developers: Screen Wake Lock API](https://developer.chrome.com/docs/capabilities/web-apis/wake-lock)
- **Camera capture.** `capture="environment"` requests the outward-facing camera and `capture="user"` the front one, combined with `accept="image/*"`. On mobile the OS offers capture or an existing file; desktop shows a normal file picker. MDN marks it "Limited availability … not Baseline." — [MDN: HTML attribute capture](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture)
- **Standalone detection.** Common practice is the `display-mode: standalone` media query, plus `navigator.standalone` on iOS. — [dev.to: Display your PWA website fullscreen](https://dev.to/oncode/display-your-pwa-website-fullscreen-4776) (community source)

### Inferences
- Garage is served over HTTPS at garage.home.arpa, so Wake Lock is available if the private CA is trusted. Request it when a guided session starts, reacquire it on visibility change, and release it on exit. No toggle is needed by default.
- Plain `capture="environment"` would remove the "choose existing photo" path on some devices. Keeping two inputs ("Take photo" with `capture`, "Add from library" without it), or omitting `capture` and letting the OS chooser offer both, preserves the upload path the project requires.
- Every fixed bottom element (tab bar, action bar, resume bar) should share one safe-area-aware bottom container. That way only one bar sits at the bottom at a time and the inset is applied once.
- Use `100svh` or `min-height: 100dvh` sparingly for the full-screen session shell. Test the installed iOS standalone mode specifically.

### Gaps
- I did not fetch web.dev's installability criteria for PWAs (manifest, `display: standalone`, icons). Chrome's current install requirements and iOS "Add to Home Screen" behavior on a private CA were not verified.
- MDN's compatibility table for `capture` on iOS Safari was not retrieved.
