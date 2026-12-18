# Mobile UI patterns for guided, step-by-step physical procedures

Scope: what the best step-by-step procedure UIs do (iFixit, cooking modes, LEGO/IKEA, workout loggers, vehicle and bike maintenance apps, NN/g wizard guidance), and which patterns carry over to Garage's guided maintenance step screen. Research date: 2026-12-06. Note on sources: several products (NYT Cooking Cook Mode, Apple Fitness, Nike Training Club, Strong, IKEA app, Kitchen Stories) lack public design write-ups. App Store listings and reviews are self-described or anecdotal and are marked that way. Anything I could not source is under Gaps.

## 1. iFixit: step layout, image-first design, markers, bullets, tools/parts, completion

### Takeaway
iFixit's step is a strict formula: a short title, up to three photos, and up to eight one-idea bullets whose colors match colored circle or rectangle markers on the photo (red first, then orange, then yellow). Typed bullets carry caution, note and reminder content. Tools and parts are set per guide in a Details section, and difficulty and time are guide-level metadata. The visual-to-text color link is the single most transferable pattern for Garage's "numbered marks on photos" design.

### Cited Findings
- Marker shapes are circles and rectangles. Authors should "choose the shape that best matches what you are marking up" (circles for screws, rectangles for microchips). Markers should be large enough to show the whole part "but no larger" — [iFixit Help: Markers](https://www.ifixit.com/Help/Markers)
- Marker colors go in a fixed order: the first markup in a step is red, the second orange, then yellow and so on, which keeps markups from getting confusing — [iFixit Help: Markers](https://www.ifixit.com/Help/Markers)
- Step text uses colored bullets that match the markers. Example: a red circle on the photo matches a red bullet naming the "EZ Roller top" — [iFixit Help: Markers](https://www.ifixit.com/Help/Markers)
- The style guidance discourages arrows and heavy markup. Markup is for what the photo cannot show on its own — [iFixit EDU: Include Visual Elements](https://edu.ifixit.com/include-visual-elements) (from a search-result summary; I did not fetch the full page)
- Steps start with one black bullet and allow up to eight bullets. Each bullet holds one idea or action. Indent sub-bullets that relate to the bullet above, and leave bullets that apply to the whole step unindented — [iFixit Help: Guide Steps](https://www.ifixit.com/Help/Guide_Steps) (search-result summary)
- Bullet types besides colored ones: caution (important or dangerous steps), note, and reminder (post-procedure tips such as reassembly) — [iFixit Help: Guide Steps](https://about.ifixit.com/Help/Guide_Steps); [Parts of a Guide Page](https://about.ifixit.com/Wiki/Parts_of_a_Guide_Page)
- "Each step may have up to three images." The step title field sits directly above the step's images — [iFixit: Parts of a Guide Page](https://about.ifixit.com/Wiki/Parts_of_a_Guide_Page)
- Tools and parts are entered per guide on a Details tab, with optional type, quantity and notes. Tools are items "you'll still have after the procedure", parts are items you usually won't. Difficulty (drop-down) and time estimate are also on Details. The Introduction holds outline, advice and safety, and a Conclusion note closes the guide. Comments are collapsed at the bottom ("Expand Comments") — [iFixit: Parts of a Guide Page](https://about.ifixit.com/Wiki/Parts_of_a_Guide_Page)
- An earlier iFixit iPad app used a full-screen guide view: swipe to move to the next step, tap a photo to zoom, pinch for fine detail. It mixed a native full-screen guide view with web views for browsing the site — [iFixit News: iFixit on iPad](https://www.ifixit.com/News/ifixit-on-ipad-lets-kick-start-a-mobile-repair-revolution) (older app, so the current one may differ)
- The new iFixit app (launched December 9, 2025) adds a "workbench" that tracks your repairs and saves your devices so you never look up model numbers again. It also adds FixBot, an AI assistant you can use by voice or text, added because "it's hard to use a device while you're turning a screw" (voice is Alpha). It routes you from an identified device to the matching part and guide — [iFixit News: The iFixit app is here](https://www.ifixit.com/News/114706/the-ifixit-app-is-here)

### Inferences
- iFixit's step anatomy maps directly onto Garage's: **title, then image with numbered or colored marks, then 1 to 8 short bullets, each tied to a mark, plus typed caution and note bullets.** Garage already has numbered marks in `photo-views.json`. Giving each mark a matching number or color chip at the start of its instruction bullet creates the same scan link without extra copy.
- Typed caution bullets are iFixit's way to keep safety inside the step rather than in banners. They fit the owner's "safety inside the steps, never banners or blockers" decision exactly. Garage stop conditions can render as a caution-style bullet in the flow of the step.
- Caps (3 images, 8 bullets, one idea per bullet) are an authoring discipline that keeps a step glanceable. A similar cap in Garage (one primary image view, alternate views behind thumbnails, at most about 5 instruction lines) would directly reduce the current density.
- The "workbench" and "save your device so you never look it up again" idea parallels Garage's vehicle selection and saved configuration. iFixit treats the device as remembered context, not a question.

### Gaps
- I found no authoritative description of the current (2025-2026) iFixit app's step screen. I could not confirm whether it shows one step per screen or a scroll, how it lays out thumbnails, or whether it has a completion control (the web guide has historically had a "Complete"/"I did it"-style button, but I could not confirm this in current documentation).
- iFixit offers no in-step photo capture for readers that I could verify.

## 2. Cooking "cook mode" UIs (NYT Cooking, Paprika, Crouton, Mela, Kitchen Stories, SideChef, screen-awake)

### Takeaway
Dedicated cook modes converge on one step per screen with large type. Navigation is by swipe or by large bottom arrow buttons. The current step's ingredient quantities are surfaced in place or one tap away, so the user never scrolls back to the list. Timers are started from the step and persist globally, the screen stays awake, and some apps add optional hands-free input (winks, voice). On the web, the Screen Wake Lock API now works in all major browsers.

### Cited Findings
- Crouton's cooking mode shows one step at a time. You navigate by swiping or with arrow buttons at the bottom of the screen. On iPad, ingredients sit on the left and instructions on the right — [MacStories: Crouton review](https://www.macstories.net/reviews/crouton-review-an-elegant-modern-recipe-manager-and-cooking-aid/)
- Crouton hands-free: on TrueDepth devices, a right wink goes forward and a left wink goes back. An eye icon in the top-right corner of cooking mode toggles it, and the device must be able to see your face — [MacStories: Crouton review](https://www.macstories.net/reviews/crouton-review-an-elegant-modern-recipe-manager-and-cooking-aid/)
- Crouton per-step ingredients: you can tap an ingredient within a step to see its quantity, so you don't go back and forth to the ingredient list. Cooking mode shows only the current step, its ingredients and measurements. The app detects times in steps and starts timers from them, with a heads-up display keeping timers visible elsewhere in the app — [Crouton App Store listing](https://apps.apple.com/app/id1461650987) (self-described, via search summary)
- Mela cook mode uses "a larger font to make sure everything stays readable even when you're not right in front of your device" — [Mela App Store listing](https://apps.apple.com/gb/app/id1548466041). Steps show one at a time on the left with ingredients on the right on larger screens. On iPhone you swipe between instructions and ingredients. You can add several recipes to cook mode and create timers without leaving it — [MacStories: Mela review](https://www.macstories.net/reviews/mela-an-elegant-and-innovative-recipe-and-cooking-app-for-iphone-ipad-and-mac/)
- SideChef: step-by-step mode with "hands-free voice commands, step-by-step photos, how-to videos, built-in timers," and an image or video at every step — [SideChef About](https://www.sidechef.com/about-us/); [SideChef App Store listing](https://apps.apple.com/us/app/sidechef/id905229928). A third-party showcase says timers start from within a specific step, so you don't leave the app — [screensdesign showcase](https://screensdesign.com/showcase/sidehef-easy-cooking-recipes). The 2018 Alexa integration supported "next step", "repeat instructions", ingredient and measurement questions, and timers — [Digital Trends](https://www.digitaltrends.com/home/amazon-sidechef-cook-with-alexa/) (old, so it may not reflect the current app)
- America's Test Kitchen Cook Mode is described only as an app-only "video-guided cooking experience" with "step-by-step instruction, plus expert tips and tricks" — [ATK Cook Mode](https://www.americastestkitchen.com/collections/explore-our-cook-mode-feature-with-these-delicious-recipes)
- Screen Wake Lock API: `navigator.wakeLock.request('screen')` returns a sentinel. It requires HTTPS, can be refused (wrap in try/catch), and is released automatically when the tab is hidden. Re-request on `visibilitychange` when visible. Support: Chrome/Edge 84, Firefox 126, Safari 16.4. Betty Crocker "saw a 300% increase in purchase intent indicators" after adding it — [Chrome for Developers: Screen Wake Lock API](https://developer.chrome.com/docs/capabilities/web-apis/wake-lock)
- NYT Cooking: the standard recipe page orders main image, then ingredients, then steps. A critique flags that users "cannot modify the recipe" and suggests serving-size scaling — [Pratt IxD: NYT Cooking critique 2025](https://ixd.prattsi.org/2025/02/design-critique-nyt-cooking-mobile-app/). The help center lists "mark as Cooked" (completion that feeds history) and scaling and metric conversion — [NYT Cooking Help: Recipe Features](https://thenewyorktimeshelpcenter.helpjuice.com/360011047512-New-York-Times-Cooking/19686556670868-Cooking-Recipe-Features)

### Inferences
- The strongest transferable pattern is **"what you need for this step, inline."** Crouton shows only the current step's ingredients and quantities. Garage's equivalent is the current step's spec (torque value, oil quantity, socket size, pressure target) as a chip or line in the step, never only in a separate prep or specs screen.
- One step per screen plus large type plus wake lock is the cook-mode baseline. Garage is a web app on Garage's private HTTPS (`garage.home.arpa`), so wake lock is available. Request it while a guided session is open, re-acquire on `visibilitychange`, and fail silently if refused.
- Swipe plus big bottom arrows: the two coexist. Swipe for speed, buttons for discoverability and gloved or greasy hands. Large bottom targets suit a phone propped on a fender.
- Timers started from the step (Crouton, SideChef, Mela) map to Garage's waits, such as oil drain time and engine cool-down before checking coolant, if the research defines them. A persistent mini timer then survives navigation between steps.
- "Mark as Cooked" maps to Garage's "record results", which feeds history. NYT keeps it a single action.
- Hands-free input (winks, voice) is a nice-to-have. On the web it is non-trivial and unreliable, so it is low priority against big touch targets and wake lock.

### Gaps
- I found no reliable public description of NYT Cooking's current Cook Mode layout (one step per screen or not, ingredient display, timers). A 2026 Nieman Lab piece about AI features in the Cooking app was in search results, but I did not verify its content.
- I found nothing usable on Paprika's cook mode, Kitchen Stories' step mode, or Google/Apple native "recipe step" modes in this pass.

## 3. Assembly instructions: LEGO Builder, IKEA/BILT

### Takeaway
LEGO Builder's 3D step-by-step instructions let users zoom and rotate the model at each step, and reviewers prefer them to the paper booklet for clarity. The recurring complaints are about navigation: hard to skip ahead or back, no way to stop the animations. That is a cautionary lesson: visual richness must not cost fast step jumping.

### Cited Findings
- LEGO Builder offers step-by-step 3D instructions you can "zoom in on and spin around" and a full 3D view of the set. "Build Together" lets each person complete a step and pass to the next — [LEGO Builder app page](https://lego.com/builder-app); [LEGO Builder App Store](https://apps.apple.com/app/id1486159728)
- Reviewers praise the 3D view ("hard to see what to do on the book, so 3D is better") but complain that navigation is "not intuitive". They ask how to skip ahead or back, how to turn off animations, and want "better skip or pages for quick access". 3D covers only selected sets, with PDFs as the fallback — [LEGO Builder App Store reviews](https://apps.apple.com/app/id1486159728) (anecdotal user reviews)

### Inferences
- Interactive images (zoom, rotate; for Garage, crop, ring, tap-to-zoom) earn their keep when they answer "where exactly is this part." Users still need a fast step list or scrubber to jump around. Garage's "Steps" link should open a compact step list sheet with done or current state, not a separate page.
- Animations and auto-advance should be skippable or absent. The user controls pacing.
- The fallback chain (3D, then PDF) parallels Garage's "interactive photo view, then manufacturer figure, then text" chain.

### Gaps
- I found no sourced current description of the IKEA app's assembly instructions or BILT's step UI (2023-2026). These are excluded rather than described from memory.

## 4. Workout apps: in-session mode, logging during the activity, rest timers, minimal chrome

### Takeaway
Hevy's in-session pattern is the best analog for Garage's measurement entry. Marking a set complete is a single tap on a pre-filled row, which triggers a rest timer. The live state (current exercise, next set, timer, previous performance) is mirrored to a lock-screen Live Activity, where you can complete sets without opening the app. Showing the "previous" value next to the entry field is a key affordance.

### Cited Findings
- Hevy's Live Activity widget shows workout duration, rest timer, current exercise and set, and the previous workout's performance on that set. You can mark sets complete from the widget, and it works on the lock screen or over other apps — [Hevy: Live Activity feature](https://www.hevyapp.com/features/live-activity/); [Hevy Help: Live Activity](https://help.hevyapp.com/hc/en-us/articles/35649846517399)
- Marking a set complete triggers the rest timer. The timer can be adjusted in ±15 s increments or skipped, and Hevy notifies at zero. Rest periods can be set per exercise (5 s to 5 min), with a default in Settings — [Hevy: Workout rest timer](https://www.hevyapp.com/features/workout-rest-timer/) (self-described)
- A competitor (Everlift) describes interactive −15s/Skip/+15s buttons on the iOS 17+ Lock Screen — [Everlift App Store](https://apps.apple.com/app/id6760033237) (self-described)

### Inferences
- **Pre-filled row plus one-tap confirm** is the workout-logging idiom. For Garage tire measurements, each corner row could show the last recorded value as a ghost or placeholder (Hevy's "previous"), with a stepper or numeric keypad for the new reading. This replaces a grid of dropdowns. Garage must not pre-fill a *measured* value as if measured (non-negotiable: never fill missing readings with defaults), so show "last: 6/32" as a reference label, not as the input's value.
- Logging happens in the step where the activity happens, not on a separate form afterward. That supports putting tread and pressure entry directly in the inspection step, one corner at a time or as a compact 4-row list.
- Minimal chrome while in-session: the workout screen is dominated by the current exercise and its sets. Garage's top bar (Steps, Review, Pause text links) could collapse to an icon close button plus a step counter or progress bar, with Review and Pause in an overflow or in the step list sheet.

### Gaps
- No sourced layout details for Apple Fitness+, Nike Training Club or Strong were found in this pass. They are excluded rather than described from memory.
- Web apps cannot create iOS Live Activities. The nearest web analog is a persistent in-page timer or notification, and I did not research web notification support on iOS PWAs.

## 5. Vehicle and bike maintenance apps (Haynes/Chilton, ProBikeGarage)

### Takeaway
Haynes' digital manuals emphasize color step-by-step photos with zoom, per-job video with narration, and printable sections. They are a manual, not a guided session. ProBikeGarage is the opposite: a usage-based component tracker with service reminders and history, and no walkthroughs. Garage's two purposes (planning/history plus guidance) sit between them, and no researched product integrates both well.

### Cited Findings
- Haynes online manuals: color step-by-step guides for 200+ jobs, 700+ photos, zoom for close-up views, video tutorials, printable sections, usable on phone or desktop. The online edition adds wiring diagrams, fault-finding and OBD code tools — [Haynes: Look inside the online manual](https://haynes.com/en-gb/tips-tutorials/take-look-inside-haynes-online-manual); [Haynes: Get help you need](https://haynes.com/en-us/tips-tutorials/get-help-you-need-haynes-now)
- Haynes OnDemand is a per-job video service following the manual's steps, with narration per procedure — [Haynes: What is Haynes OnDemand](https://us.haynes.com/blogs/tips-tutorials/what-haynes-ondemand)
- ProBikeGarage sends usage-based notifications (e.g. fork service at 120 h, waxed chain at 400 km) from Strava-synced rides. Components can be added later with retroactive mileage. It records services, upgrades and shop visits — [ProBikeGarage App Store](https://apps.apple.com/us/app/probikegarage/id1422489202). Users report catalog gaps but can define custom components — [TrainerRoad forum](https://trainerroad.com/forum/t/probikegarage-mobile-phone-app/94981) (anecdotal)

### Inferences
- Haynes shows that photo zoom is table stakes for mechanical steps. Garage already exceeds it with cropped, ringed, numbered views.
- ProBikeGarage's "log shop visits" and retroactive tracking support Garage's principle that manual and shop records update recommendations just like guided work.

### Gaps
- I found no official description of a Haynes or Chilton mobile app step UI (one step per screen, checklists, owner photos). No in-step owner photo capture was found in any vehicle manual product.

## 6. Preparation checklists, pause/resume, review at end; wizard guidance (NN/g)

### Takeaway
NN/g's wizard rules map closely to a guided procedure. Show the steps and highlight the current one. Mark completed steps. Give the next button a descriptive label rather than "Next". Allow exit and resume with saved state. Make each step self-sufficient. Put help beside the content rather than over it. Reuse previous choices as defaults. Cooking and iFixit both put tools and ingredients up front and then resurface the per-step subset inline.

### Cited Findings
- NN/g wizard guidelines: (1) use wizards for novices or infrequent processes; (2) show the list of steps and highlight the current one; (3) enforce sequential order and mark completed steps to reduce memory load; (4) label steps descriptively and include next and previous buttons, because generic "Next" gives weak information scent; (5) "Allow users to exit the wizard midway and save state. Allow them to resume the process at a later time"; (6) "Wizard steps should be self-sufficient", so users shouldn't need information from elsewhere; (7) help "should appear in a window next to the wizard and should not cover the wizard"; (8) reuse prior selections as defaults. Known costs: more clicks, hard to compare information across steps, not gracefully interruptible — [NN/g: Wizards](https://www.nngroup.com/articles/wizards/)
- iFixit lists tools and parts once per guide (Details), with an Introduction for safety and a Conclusion with reassembly reminders — [iFixit: Parts of a Guide Page](https://about.ifixit.com/Wiki/Parts_of_a_Guide_Page)
- Crouton's step view shows the step's own ingredients so users don't return to the master list — [Crouton App Store listing](https://apps.apple.com/app/id1461650987)

### Inferences
- Rule 6 (self-sufficient steps) plus the Crouton pattern argues that Garage's consolidated preparation screen is the *gathering* moment, and each step repeats only the tool, part or spec it uses. NN/g rule 3 conflicts with Garage's need to jump around (and LEGO users complain about rigid navigation). Garage should *suggest* sequence and mark completion but allow free jumping. NN/g's strictness targets data-entry wizards, not physical procedures where the user may already have done a step.
- Rule 4: replace a bare "Next" with a descriptive primary button such as "Done: drain plug out" or "Next: install filter". That also removes the need for the current helper caption in the bottom bar.
- Rule 5 plus wake lock: pause should be implicit. Leaving the session saves state automatically, so the Pause link can become a plain close (X) with "resume" offered on the dashboard. This matches Garage's existing draft/session model.
- Rule 7: tap-to-zoom, provenance and "why" content belong in bottom sheets that leave the step's primary action visible, not in full-page detours.

### Gaps
- NN/g's article does not address mobile wizards specifically. I found no NN/g article on hands-busy or glanceable mobile instructions in this pass.

## 7. Images with annotations and photo capture during a step

### Takeaway
Annotated photos are standard in the best procedure UIs. iFixit's colored shapes match bullets, LEGO's models zoom and rotate, and Haynes zooms photos. None of the researched products offers frictionless *owner* photo capture inside a step. Garage's capture-and-note feature is a differentiator, so it should be a single persistent camera affordance in the step, not a form.

### Cited Findings
- iFixit: circle and rectangle markers, color sequence red, orange, yellow, matched to bullet colors. Arrows and over-marking are discouraged — [iFixit Help: Markers](https://www.ifixit.com/Help/Markers); [iFixit EDU: Include Visual Elements](https://edu.ifixit.com/include-visual-elements)
- Up to three images per step (alternate views of the same step) — [iFixit: Parts of a Guide Page](https://about.ifixit.com/Wiki/Parts_of_a_Guide_Page)
- Tap to zoom and pinch for detail in iFixit's full-screen guide view — [iFixit News: iPad app](https://www.ifixit.com/News/ifixit-on-ipad-lets-kick-start-a-mobile-repair-revolution)
- Zoom and rotate in LEGO Builder — [LEGO Builder](https://lego.com/builder-app). Zoom in Haynes online manuals — [Haynes](https://haynes.com/en-gb/tips-tutorials/take-look-inside-haynes-online-manual)
- SideChef places an image or video at every step — [SideChef App Store](https://apps.apple.com/us/app/sidechef/id905229928)

### Inferences (synthesis: a concrete step layout for Garage)
The following combines the cited patterns into a proposed phone step screen, top to bottom, replacing the current dense layout:

1. **Slim top bar:** close (X; auto-saves, so it replaces "Pause"), a step counter "4 of 9" or a thin segmented progress bar, and a list icon that opens the step list sheet (current and done states, free jump, Review at the bottom). Sources: NN/g rules 2 and 5; the LEGO skip complaints.
2. **Image first, about 40 to 50% of viewport height:** the interactive photo view, cropped, with the part ringed and numbered marks. Tap opens full-screen zoom. Small thumbnails or dots switch among up to 3 views (iFixit's 3-image cap). The owner-photo camera button floats on the image corner, one tap to capture and tagged automatically.
3. **Title** (the action, e.g. "Remove the drain plug").
4. **Instruction lines, at most about 5,** each beginning with the matching mark number or color chip (iFixit bullet-marker link). No intro sentence. Caution-styled line(s) for stop conditions inline (iFixit caution bullet).
5. **"For this step" chips:** tool and socket size, torque, quantity (Crouton per-step ingredients). Tap for detail in a bottom sheet (NN/g rule 7).
6. **Measurement entry, when the step has one:** one row per corner with "last: x" reference label, a large numeric or stepper input, and a condition toggle (Hevy previous-value plus one-tap logging). This replaces the dropdown grid. The car diagram can be a small corner selector or a header for the rows rather than a large separate block.
7. **Notes:** a collapsed "Add note" affordance next to the camera, not an open text field.
8. **Sticky bottom bar:** Back (icon or secondary) plus a large primary button with a descriptive label ("Next: Drain oil"). Remove the helper caption. Swipe left and right as a parallel gesture (Crouton, iFixit). Wake lock on while the session is open (Chrome wake lock docs).
- Sub-tabs within a step likely signal that the step should be split into two steps or that secondary content belongs in a sheet. Cook modes and iFixit have no in-step tabs.

### Gaps
- I found no product with in-step owner photo capture tied to procedure context to use as a direct reference. Mobbin and Screenlane screenshots were not accessible in this pass, so I could not verify exact pixel-level layouts for any app.
