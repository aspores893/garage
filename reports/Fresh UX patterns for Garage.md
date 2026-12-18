# Fresh UX patterns for Garage

Research date: 2026-12-07. Sources are product pages, help centers, App Store listings, platform docs and human-factors material (list at the end). Where a claim comes from a listing or a secondhand summary rather than the vendor's documentation, it is marked as such. Excluded on purpose: gamification, social, cost, AI chat, ads, accounts.

---

## 1. Visual history of a physical thing over time

### 1.1 Ghost overlay of the previous photo in the viewfinder
**What:** When retaking a photo of something already photographed, the last photo appears semi-transparent over the live camera so the new shot matches angle and framing.
**Who:** CompanyCam's "Take After Photo" opens the camera with an overlay of the Before photo, and a control switches the overlay between a **blurry image and an outline** (CompanyCam help center). ProgressCam puts "a ghost of your starting photo" in the viewfinder, with a one-time tip pointing to an **opacity slider** (App Store listing). PlantReel and Evogram use the same overlay for plants (listings).
**Why it works:** Alignment happens at capture, so comparisons line up without editing, and the owner never has to remember how the last shot was framed.
**Garage:** In a step that already has a photo slot (tread, pads, a leak spot), show "Retake from last time" when a prior photo exists for the same component instance and position, and open the camera with that photo ghosted at about 35% plus an outline toggle. Store the pairing so history can show the two together automatically.

### 1.2 Three compare modes: side by side, slide to reveal, tap to toggle
**What:** One compare view with three ways to see change.
**Who:** ProgressCam: "Side by side, slide to reveal, or tap to toggle between two moments" (listing). Molely offers a slider or side by side (listing). Miiskin offers in-app side-by-side and a larger "Web Compare" for tablets and computers (Miiskin listing and site).
**Why it works:** Side by side suits overall change. The slider suits a boundary, such as a wear line. Tap-to-toggle uses the eye's sensitivity to flicker and shows small changes best when photos are aligned. A drag-only slider fails WCAG 2.2's dragging criterion, so the standard fix is visible "Before" and "After" buttons that swap the whole image (dev.to WCAG write-up; Cody House accessible compare slider).
**Garage:** Opening any two photos of the same tire corner or brake position goes to a compare view. Default to tap-to-toggle on phones (one thumb, no precision dragging, which fits dirty hands) and offer side by side as the second option.

### 1.3 Spatial index first, then a photo series per spot
**What:** A map of the object is the entry point. Each marked spot has its own dated photo series.
**Who:** Miiskin: "pinpoint the mole or mark on the body map, take a close-up photo and get reminded to follow up". Its premium mapping compares later photos against the highlighted map (listings, Miiskin site). Miiskin sizing also has users put a coin in close-ups for scale.
**Why it works:** People remember *where* something is, not when it was photographed. The map turns a large photo pile into a short list of places.
**Garage:** The tire corner strip and wheel map already act as this map. Make each corner (and fixed positions such as front pads or the oil drain area) open its own photo series. For tires, keep the rule that a photo follows the tire instance and records the corner where it was taken. For tread photos, suggest a reference object in frame (a tread gauge or coin) as an optional caption tag, not a requirement.

### 1.4 Label the gap, not just the dates
**What:** A comparison says how much time passed between the two photos.
**Who:** ReShoot labels each pair with "an exact timeline showing how much time passed" and finds the old photo of a spot from GPS and compass heading (listing). ProgressCam keeps photos "in true date order, with the earliest as your starting point" (listing).
**Why it works:** The interval is the fact that matters, and the owner shouldn't have to subtract dates.
**Garage:** Caption compares as "7 months, 4,120 mi apart". The odometer is the more meaningful axis for wear. Use the session odometer and date already stored, and never fill in a missing reading.

### 1.5 Scrubbable timeline for three or more photos
**What:** A slider steps through every photo of one spot in order and plays them as a flipbook.
**Who:** Recaptr: auto-align each new photo to the last, then "scrub through the progress" (Google Play listing). Dayloop: "an interactive slider that lets you explore your timelapse" (listing).
**Why it works:** With more than two photos, side by side stops working. A scrubber shows the whole history in one gesture.
**Garage:** On a component's history, once there are three or more photos, show a thumbnail strip with a scrubber, each frame stamped with date and mileage. No export or video is needed.

### 1.6 Finding first, photos attached to it
**What:** Each defect or finding is a record that holds its photos and a severity category. The summary groups findings by severity.
**Who:** Spectora, a home-inspection tool: new defects use standard categories ("Maintenance, Recommendation, Safety Hazard"), support multiple photos per defect, and the app offers an offline summary for reviewing with the client before leaving (changelog, listing).
**Why it works:** The reader of a report wants "what's wrong" first and the evidence second. Photos with no finding attached are hard to scan.
**Garage:** Garage already has OK/Watch/Repair chips. Show history the same way: a finding row (chip, position, reading) with its photo thumbnails attached, and "Watch" findings collected in one place so the next session can show "last time" beside the step.

---

## 2. Glanceable status of an owned machine

### 2.1 A status strip of only what needs attention, each item tappable
**What:** The top of the home screen is a row of icons for things that need attention or changed state. Tap one to act on it, press and hold to see details.
**Who:** Apple Home (iOS 14+) replaced its text summary with "a summary of accessories that require your attention, have important status changes to share, or can be quickly controlled". Each room gets its own strip (iDownloadBlog, Apple).
**Why it works:** The strip fills in only when something applies, so an empty strip tells the owner nothing needs attention.
**Garage:** Above each car's card, show a strip with at most three chips (for example "Oil 15%", "Rotation", "Wiper blades"). Each chip opens that job's sheet, and nothing appears when nothing is due. This becomes the "short do-now list" with no added screen.

### 2.2 Staged urgency with plain verbs
**What:** Due items move through named stages instead of one red/green state.
**Who:** Ford's oil-life reminder: **Time to Plan** (due within 30 days), **Change Engine Oil Soon** (5%), **Change Engine Oil Now** (0%), **Past Due** (at 0% for 14 days or 500 mi more) (Ford support FAQ). Ford's Vehicle Health Alerts explain "what it means, its severity level, and the actions needed next" (Ford support).
**Why it works:** Each stage tells the owner what to do (plan it, do it soon, do it now). A percentage alone doesn't. The early "plan" stage gives time to buy parts before the job is urgent.
**Garage:** Map schedule and Minder state to three labels: "Plan" (buy supplies), "Due", "Overdue". Only "Due" and "Overdue" go into the do-now list. "Plan" feeds the consolidated prep list. Consistent with the existing rule, missing history reads as plain "Due". Never derive a Honda Minder code from mileage. Use only the code the owner entered.

### 2.3 Controls and readings placed on the vehicle image
**What:** Status and actions sit on a picture of the car where the part is, not in a list.
**Who:** Tesla's large-screen app layout puts frunk, trunk, charge port and lock buttons on the vehicle visualization, and a "Show psi" button draws tire pressures onto it (Drive Tesla Canada, Not a Tesla App).
**Why it works:** The owner sees which corner or panel at once and doesn't translate a label such as "LR" into a place.
**Garage:** Garage already has a corner strip. Reuse the same top-down car outline on the car's home card for corner-specific status (last tread depth or a Watch chip at the corner). Tapping a corner opens that corner's history (pattern 1.3).

### 2.4 Today vs trend: pinned now, highlights over time
**What:** Separate "how it is right now" (pinned, today) from "how it's changing" (highlights or trends, past 90 days).
**Who:** Apple Health's Summary shows Pinned categories for today and Highlights or Trends for change over time. "Show All Highlights" is one tap away (Apple Support, MacRumors).
**Why it works:** Current status fits a glance. Trends need a sentence and a chart. Mixing them on one surface makes both harder to read.
**Garage:** The Garage tab shows only current status. Put trends such as tread-depth decline or brake-pad thickness by mileage on the History tab, one per component, each with a one-line summary such as "Front left lost 1/32 in. per 5,000 mi". Reserve strong color for the single item that needs action, per NN/g's preattentive-dashboard guidance.

### 2.5 The primary readout at the top, service work in its own place
**What:** Range or charge and the main commands sit at the top. Service and troubleshooting have their own tab.
**Who:** Rivian App 3.0: "Range, drive mode, and remote commands are now front and center", troubleshooting moved "to a dedicated Service tab", and the design system aims to show information "at just the right size" to reduce scrolling (Rivian Stories). Rivian 2.20 added tire-mileage tracking and rotation reminders (APKMirror release notes, secondhand).
**Why it works:** The top of the screen carries the car's one key number. Everything else is a clear tap away.
**Garage:** For each car, the top readout is the odometer plus Minder code and oil life (Honda) or the next schedule mileage (Toyota), with one primary button such as "Start 5,000-mile service". Prep, history and library stay one tap away.

### 2.6 Mirror the car's own display
**What:** Show maintenance status the way the vehicle shows it.
**Who:** The Honda Maintenance Minder screen shows the main item (A/B) with sub-item numbers and oil life %. Sub-items appear only when due (Honda owner's manual on techinfo.honda.com).
**Why it works:** The owner checks the dashboard and the app shows the same code, so nothing needs translating. It also prompts the owner to enter the real code.
**Garage:** On the CR-V, the status block shows the code as it appears in the car (for example "B 1 3, 15%") with the job names underneath, and a "Read from dash" entry that copies the layout of the car's display.

---

## 3. Hands-busy work mode

### 3.1 Keep the screen awake for the whole session, and re-acquire it
**What:** The screen stays on during guided work.
**Who:** Paprika's cook mode lets you "keep the screen on while cooking" (listing). Crouton fixed a bug where "the screen would timeout when starting step-by-step cooking mode" (release notes). The web API for this is Screen Wake Lock: Chrome/Edge 84+, Firefox 126+, Safari 16.4+. The lock is released when the tab is hidden, so apps re-request it on `visibilitychange`, and the call must handle refusal, for example on low battery (Chrome Developers).
**Why it works:** A locked phone with greasy hands is the main reason people give up on step-by-step apps.
**Garage:** Request the wake lock when focus mode opens. Re-request it after the camera or photo picker returns, because opening the camera hides the page. Release it when the session ends. No toggle is needed.

### 3.2 Times in steps become one-tap timers, and timers persist across screens
**What:** Durations written in a step become buttons that start a named timer. Running timers stay visible as the user moves around.
**Who:** Paprika turns cooking times into blue tappable text that starts a timer (listing, PopSci). Crouton "detects times within recipes and lets you start timers straight from the steps". A heads-up display "keeps the times front of mind while you continue to use the app", and timers name themselves, such as "Bake Cookies" (listing). The GNOME Recipes "Cook Now / messy hands" design: on a page with a timer, "the next keypress will start the timer rather than proceeding to the next step" (GNOME wiki).
**Why it works:** Removes the "switch to the clock app" detour, and named timers stay understandable when two run at once.
**Garage:** Give drain and settle steps a timer chip such as "Drain 10 min". Tapping it starts a named timer ("Oil drain") that floats as a small pill above the bottom bar on every screen, Library and History included. On a timer step, the big Next button reads "Start timer" first. Use the wait (see 4.4).

### 3.3 Tap a noun in the step to get its number
**What:** Ingredient names inside a step are tappable and reveal the quantity in place.
**Who:** Crouton: "you can tap on ingredients within a step to get the quantity", which avoids scrolling back to the ingredients list (listing). Its developer: "How quickly can I get you back to preparing the meal, rather than reading?" (Apple Developer interview).
**Why it works:** The step stays short, and the number appears when it's needed.
**Garage:** In step text, "drain plug", "oil filter" and "lug nuts" become tappable and open a small sheet with the torque, quantity or part number from the manufacturer data. Numbers then live in one place and never have to be repeated in prose.

### 3.4 Large next target and optional hands-free input, with honest limits
**What:** A large stepper target. Hands-free options include gestures or voice.
**Who:** GNOME's messy-hands mode proposes a "large target stepper button" as the fallback to keyboard or voice. Crouton 2026.5 added moving between steps "by pointing your thumb left or right" (release notes). ForeFlight's Checklist Speak reads each item aloud and keeps a quick-action bar with pause, exit and speed on every screen (ForeFlight). Material asks for touch targets of at least 48×48 dp with 8 dp spacing. Google notes that a physical target of 7–10 mm is recommended (Material density guidance, Google accessibility help).
**Why it works:** With gloves or grease, users press with a knuckle, so accuracy drops and target size matters more than usual.
**Garage:** In focus mode, make the whole bottom third of the screen the Next target (about 25 mm tall), with Back as a smaller target in the corner. Voice ("next", "back", "photo") is possible through the Web Speech API, but MDN marks it as limited availability and server-based by default on some browsers, which conflicts with a private, offline LAN app. Treat voice as an experiment, enabled only if on-device recognition (`processLocally`) works on the owner's phone.

### 3.5 Progress as "where am I", and a preview of what's next
**What:** A thin progress line plus the current step's name. Steps are named, not just numbered.
**Who:** NN/g's wizard guidance: show "a list or a diagram of the steps involved and highlighting the current step", replace generic "Next" with the name of the next step, and let users "exit the wizard midway and save state" (NN/g). LEGO added an edge-to-edge progress bar along the bottom of instruction pages around 2022, "an immediate indicator of progress with a start and end point in a single glance" (Brothers Brick). GNOME's messy-hands design asks for progress so a cook can check "Have I put walnuts in yet?".
**Why it works:** The two questions people ask while working are "did I already do X?" and "how much is left?". A named Next button answers a third: "what's my hands' next job?"
**Garage:** In focus mode, show a segmented progress line (one segment per screen, grouped by phase, see 4.1), and label the Next button with the next screen's title, for example "Next: Remove the drain plug". Resume from the exact step after an interruption.

### 3.6 Several jobs in one cook session
**What:** Several recipes in one cook-mode session, with quick switching.
**Who:** Mela: "You can add multiple recipes to the cook mode, easily letting you switch between them" (listing). Crouton supports multi-recipe step-by-step sessions, and each recipe keeps its own scale (release notes).
**Why it works:** Real sessions interleave tasks, and switching apps or screens loses your place.
**Garage:** A service session already holds several jobs. In focus mode, a small job switcher in the header ("Oil, Rotation, Wipers") keeps each job's position, which helps when the owner does a side job while oil drains.

---

## 4. Ordering many tasks by physical state

### 4.1 Phase sections named by the machine's state, with an explicit transition
**What:** Checklists are grouped by phase of operation, and finishing one hands off to the next.
**Who:** Aviation normal checklists are grouped by phase. ForeFlight organizes them as preflight, inflight and post-flight, and when a checklist finishes, "the next checklist is highlighted at the bottom of the screen" (ForeFlight, ForeFlight Checklist guide via search). Degani and Wiener's NASA report on normal checklists (CR-177549) has a dedicated section on the order of checklist items.
**Why it works:** The phase name tells the operator what state the machine should be in, and the explicit handoff stops anyone skipping a phase change.
**Garage:** Sort each session's steps into state phases: **Parked, hood open → Raised (front/rear/all) → Wheels off → Wheels on, lowered → Final checks**. The transition is its own short screen ("Raise the front", with the car-specific lift-point photo and the hitch note for the CR-V rear). Each phase header lists the jobs it serves. This is the "lift once per service" ordering, shown on screen.

### 4.2 Tag every step with the state it needs, and sort by that tag
**What:** Each task card lists the zone and access panels it needs. Planners group work by zone or panel.
**Who:** Aircraft maintenance (MSG-3 zonal analysis). IFS Maintenance: "Grouping instructions and subtasks by zones and/or access panels makes it possible to plan work orders". A military task-card spec requires illustrations of "all access panels required to be opened, removed, or inspected" (IFS docs, EASA MSG-3 papers, MIL-DTL-23618).
**Why it works:** Order follows from data, not from hand-built sequences, so any mix of jobs gets a correct order.
**Garage:** Add a `requires` state to each step (e.g. `hood_open`, `raised_front`, `wheel_off:FL`) and generate the session order by grouping on it. Prep can then show "You'll raise the car once" as a fact, not a promise.

### 4.3 "While you're in there": shared-access jobs suggested at the state boundary
**What:** Labor guides list "included" and "combination" operations, extra jobs that cost little because the access work is already done.
**Who:** Mitchell 1 describes combination times as tasks "conveniently done along with" the original job (its example is a timing belt). MOTOR/CCC describe "Included" operations "performed in conjunction with another operation". Auto-body estimating defines overlap as labor that two operations share (Mitchell FAQ, CCC help, ARI).
**Why it works:** It's the cheapest moment to do the job, and suggesting it then needs no planning.
**Garage:** Offer this only from already-scheduled or Watch items, never new upsells. When an item that is due soon shares the current state (for example, the cabin filter while the glove box is out, or a brake inspection while the wheels are off), show one line at the phase start: "Brake pads are due at 5,000 mi. Inspect now while the wheels are off?" Accepting adds it to the phase.

### 4.4 Use waiting time in one state for work in another
**What:** Quick-lube shops split pit and upper-bay work and fill the drain time with other tasks.
**Who:** National Oil & Lube News: draining is the main time sink. The pit tech pulls the plug and moves on to "another vehicle or helps upstairs". The upper bay handles hood-side work, and the pit tech reports under-vehicle status upward (NOLN, Jiffy Lube job postings).
**Why it works:** The bottleneck is a wait, not effort, and doing compatible tasks during it shortens the session.
**Garage:** When the drain timer starts (3.2), the screen offers jobs compatible with the current state, such as tire tread and pressure checks while raised or the wiper blades. Each switches jobs with the timer pill still visible, and the oil job resumes when the timer ends.

### 4.5 Phases as pause-and-resume units, with the parts for each phase up front
**What:** Large builds come in numbered bags or stages. Each stage has its own parts and a picture of the finished section.
**Who:** LEGO numbered bags: users say each bag is "around 15 minutes" so builders "can stop and resume easily" (Brickset and Eurobricks comments, secondhand). The booklet's step pages show "the number of each type of piece" needed, and each bag shows how it "relates to a completed section of the toy" (UXmatters). IKEA's first page shows the tools needed and opens with an image of the finished product (Fast Company, design analyses).
**Why it works:** Gathering, then doing, then checking per stage keeps parts and tools within reach and gives natural stopping points.
**Garage:** Prep is already consolidated. In focus mode, each phase header can also show its own slice of the prep list (e.g. "Raised: jack, stands, 21 mm socket, drain pan") and a small photo of the end state of that phase. Phase ends are safe stopping points, and the session resumes there.

### 4.6 Guided (read-do) vs unguided (do-confirm) for the same phase
**What:** Two checklist styles. Read-do follows each item in order. Do-confirm works from memory, then confirms at a pause point. Aviation pairs flows done from memory with a checklist that verifies only the critical items.
**Who:** Gawande, *The Checklist Manifesto*: define a pause point, choose read-do or do-confirm, and keep lists short (summaries). Studies of airline operations describe a "flow" from memory, then a checklist that is "a subset of the flow" with only the critical items (DOT/NASA sources via search). Boeing's electronic checklist separates closed-loop items, which the aircraft senses and checks itself, from open-loop items the pilot checks, and turns completed items green (Boeing patent US5454074, FAA AC 120-64).
**Why it works:** Beginners need read-do. As they learn, read-do becomes tedious, and do-confirm keeps only the items that matter.
**Garage:** This maps to "guided or unguided work". Unguided becomes a do-confirm list per phase that shows only the items that record results (readings, torque confirmation, photos), with full steps one tap away. Items the app can verify itself, such as a photo attached or a reading entered, check off automatically (closed-loop). Inspections never check themselves just because they were viewed.

---

## Top picks for Garage

1. State-phase sections with a transition screen (4.1) generated from per-step state tags (4.2).
2. A persistent named timer pill, started by tapping times in steps (3.2), plus "use the wait" suggestions (4.4).
3. Ghost-overlay retakes tied to component instance and position (1.1), with tap-to-toggle compare (1.2) and an interval caption in miles and months (1.4).
4. An attention-only status strip on each car card (2.1) with Plan/Due/Overdue stages (2.2).
5. Wake lock that is re-acquired after camera use (3.1). Without it, focus mode isn't really hands-free.

## Sources

**Visual history**
- CompanyCam, Create a Before & After: https://intercom.help/companycamapp/en/articles/6828372-create-a-before-after-photo
- CompanyCam blog, Before/After camera: https://companycam.com/blog/new-feature-the-perfect-before-after-camera
- ProgressCam (App Store): https://apps.apple.com/app/id6760968159
- ReShoot (App Store): https://apps.apple.com/app/id6761676222
- Recaptr (Google Play): https://play.google.com/store/apps/details?id=com.recaptr.app
- Dayloop (App Store): https://apps.apple.com/app/id6740197860
- Evogram (App Store): https://apps.apple.com/ae/app/evogram/id6760971385
- PlantReel (App Store): https://apps.apple.com/app/id6763372774
- Miiskin (App Store): https://apps.apple.com/gr/app/id1214795331 and https://miiskin.com/skin-tracking
- Molely (App Store): https://apps.apple.com/app/id6766224481
- Spectora changelog: https://feedback.spectora.com/changelog/reinspection-improvements and listing https://apps.apple.com/app/id1185947333
- Drag-only compare sliders and WCAG 2.2: https://dev.to/agentkit/before-and-after-image-sliders-the-drag-only-widget-that-fails-wcag-22-1759
- Cody House accessible compare slider: https://codyhouse.co/ds/components/info/accessible-img-compare-slider

**Glanceable status**
- Apple Home visual status: https://www.idownloadblog.com/2020/08/10/homekit-home-app-visual-accessory-status/ and https://www.apple.com/ios/home/
- Ford oil-life reminder FAQ: https://www.ford.com/support/how-tos/ford-app/ford-app-supported-features/lincoln-app-oil-life-service-reminder-feature-frequently-asked-questions-faqs/
- Ford Vehicle Health Alerts: https://www.ford.com/support/how-tos/ford-app/vehicle-health-alerts/what-are-vehicle-health-alerts/
- Tesla app tablet layout: https://driveteslacanada.ca/news/tesla-app-ipad-tablet-foldable-redesign-update/ and https://notateslaapp.com/news/4859/tesla-launches-new-app-for-ipad-and-iphone-duo
- Rivian App 3.0: https://rivian.com/en-US/stories/app-software-3-0
- Rivian 2.20 notes (secondhand): https://www.apkmirror.com/?p=8615536
- Apple Health app: https://support.apple.com/104997 and https://www.macrumors.com/guide/health
- Honda Maintenance Minder (owner's manual): https://techinfo.honda.com/rjanisis/pubs/OM/AH/AT202222IOM/enu/details/131229047-12935.html
- NN/g, Dashboards and preattentive attributes: https://www.nngroup.com/articles/dashboards-preattentive/
- NN/g, Indicators, validations, notifications: https://www.nngroup.com/articles/indicators-validations-notifications/

**Hands-busy work**
- Chrome Developers, Screen Wake Lock API: https://developer.chrome.com/articles/wake-lock
- Crouton (App Store): https://apps.apple.com/app/id1461650987
- Apple Developer, Crouton interview: https://developer.apple.com/news/?id=9x75y43e
- Paprika 3 (App Store): https://apps.apple.com/us/app/-/id1303222868 ; PopSci review: https://www.popsci.com/diy/recipe-apps/
- Mela (App Store): https://apps.apple.com/gb/app/id1548466041
- GNOME Recipes, Cook Now / messy hands mode: https://wiki.gnome.org/Design(2f)Apps(2f)Recipes(2f)CookNow.html
- ForeFlight Checklist: https://foreflight.com/checklist and Checklist Speak: https://foreflight.com/enhancements/checklist-speak
- NN/g, Wizards: https://www.nngroup.com/articles/wizards/
- NN/g, Progressive disclosure: https://www.nngroup.com/articles/progressive-disclosure/
- Brothers Brick, LEGO progress bars: https://www.brothers-brick.com/2023/02/27/when-and-why-did-lego-include-progress-bars-in-instructions-guides-feature
- Material density and touch targets: https://material.io/design/layout/applying-density.html ; Google touch target size: https://support.google.com/accessibility/android/answer/7101858
- MDN, SpeechRecognition: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition
- Apple HIG, Live Activities (native reference for the timer pill): https://developer.apple.com/design/human-interface-guidelines/live-activities

**Ordering by physical state**
- Degani & Wiener, Human Factors of Flight-Deck Checklists (NASA CR-177549): https://ntrs.nasa.gov/citations/19910017830
- Barshi et al., Designing Flightdeck Procedures (NASA TM-2016-219421): https://hsi.arc.nasa.gov/publications/Barshi_Procedure_Checklist_Design_NASA_TM_2016.pdf
- Boeing electronic checklist patent US5454074: https://patents.google.com/patent/US5454074 ; FAA AC 120-64: https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_120-64_EditorialUpdate.pdf
- IFS, zones and access panels on task cards: https://docs.ifs.com/ifsclouddocs/22r2/MaintProgram/ActivityDefineZoneAccPanelForTaskCardAndSubtask.htm
- EASA MSG-3 zonal procedure (IP 196): https://www.easa.europa.eu/sites/default/files/dfu/ip_196_-_zonal_procedure_scope_adjustment.pdf
- Mitchell 1 estimate guide FAQ: https://mitchell1.com/shopconnection/estimate-guide-faqs/ ; CCC/MOTOR included operations: https://help.cccis.com/webhelp/motor/gte/Content/IncludedOperations.htm
- National Oil & Lube News, Leverage the Lower Bay: https://www.noln.net/articles/3652-leverage-the-lower-bay
- UXmatters, Inspirations from a LEGO booklet: http://www.uxmatters.com/mt/archives/2020/12/inspirations-from-a-lego-instructional-booklet.php
- Fast Company, How IKEA designs its instructions: https://www.fastcompany.com/3052604/how-ikea-designs-its-infamous-instruction-manuals
- Eurobricks numbered-bags discussion (secondhand): https://www.eurobricks.com/forum/forums/topic/68697-numbered-bags-in-sets-yay-or-nay
- Checklist Manifesto summaries (read-do / do-confirm, pause points): https://www.ycn.org/resources/all/a-checklist-for-checklists-five-things-to-tick-off-when-developing-a-checklist and https://www.shortform.com/pdf/the-checklist-manifesto-pdf-atul-gawande
