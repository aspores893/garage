# Rebuild Garage around one focused job lane

Comparable apps share one answer to "what's due": **lead with a single summary signal per car and one obvious action, keep the full schedule as reference, and run any multistep job as a full-screen, image-first mode with no global chrome.** No well-reviewed maintenance tracker shows the whole schedule as a checklist. OEM systems compress a visit into one token: Honda's code string plus oil-life percentage, Toyota's numbered or mileage service. Procedure UIs (iFixit, recipe cook modes, Hevy) put one step on each screen, with a photo whose marks match the instruction lines, the per-step spec inline and one large forward button. Field inspection tools start every item unanswered, attach photos to the item itself and leave only actionable findings on the summary. Platform guidance from Material 3, Apple's HIG and NN/g agrees with all of this. Tab bars belong on top-level pages only. Task pages swap the tab bar for one action bar rather than stacking two bars. A multistep job runs as a full-screen modal with one titled exit and a resume bar attached to the tabs. For Homebase Garage, this means seven changes. Cut the bottom nav to three tabs on primary pages only. Turn home into one status line per car plus a single "Start" bundle. Rebuild the planner as preselected bundle, then area, then task, with one bottom action. Run sessions in a focus mode with an image-first step template. Replace the tire dropdown grid with one corner screen whose fields start blank. Make History a merged timeline with full operation names. Move every "why/where/provenance" detail into a single medium-height sheet. Much of the evidence comes from vendor help text and App Store listings, not screenshots. The specific layouts proposed here are a synthesis to test on the 390px rendered app, not measured results.

## Car maintenance apps lead with what's due and treat the schedule as reference

The personal trackers (LubeLogger, Drivvo, Simply Auto, Fuelio) share a vehicle-first, record-type-second structure. LubeLogger, the closest analog because it is self-hosted and web-based, opens a Garage of vehicle tiles. Each vehicle has per-record-type tabs where **Dashboard is the default and "the only tab that cannot be hidden"** ([LubeLogger docs: Dashboard](https://docs.lubelogger.com/Vehicles/Dashboard)). Service, Repair and Upgrade are three identical tabs that differ only in record type ([LubeLogger docs: Service Records](https://docs.lubelogger.com/Records/Service%20Records)), and Odometer is a tab of its own ([LubeLogger docs: Odometer](https://docs.lubelogger.com/Records/Odometer)). That arrangement mirrors the database rather than the owner's task, and Garage's 45-row planner falls into the same trap. The parts worth taking from LubeLogger are smaller. Reminders resolve "whichever comes first" of date or odometer into **four urgency tiers (Past Due, Very Urgent within 7 days/50 mi, Urgent within 30 days/100 mi, Not Urgent)**. They refresh automatically when matching work is logged ([LubeLogger docs: Reminders](https://docs.lubelogger.com/Records/Reminders)). The service form needs only Date, Odometer, Description, Cost and Notes plus attachments ([lubelogger.com](https://lubelogger.com/)). Drivvo adds the second transferable idea: fill-ups, services and reminders share **one timeline**, and "the next due date is recalculated each time you log a service" ([Drivvo](https://www.drivvo.com/en/personal-use/)).

Data-provider apps lead with a dashboard of what's due. CARFAX Car Care (4.8 from 130K ratings) opens on a "customized dashboard" of when oil, tires, filters and inspections are due. Its 4.10 redesign moved open recalls and overdue services up to the garage level ([App Store](https://apps.apple.com/us/app/carfax-car-care/id552472249)). The complaints are just as useful. Users dislike a "confirm mileage" prompt "that seems to want confirmation weekly." They report that "if you do it yourself it does not get counted." One user says "Now I always have a red reminder on most of my cars even though the maintenance date is more than 6 month away" ([App Store](https://apps.apple.com/us/app/carfax-car-care/id552472249); [unitQ CARFAX scorecard](https://www.unitQ.com/unitq-scorecards/carfax/)). Drivvo reviewers complain that "the font is TINY" and that the timeline "abbreviates everything so you can't see the full list of things serviced" ([App Store](https://apps.apple.com/us/app/drivvo-car-expense-tracker/id1206041425)). Taken together, these give Garage four rules. Ask for the odometer only when starting a plan or a log, never on a timer. Treat DIY and shop records as equal. Reserve red for genuinely past-due items. Show every operation name in history rows.

OEM systems go further and compress a visit into one or two signals. The Honda Maintenance Minder shows the codes due at the next oil change plus oil-life percentage. It escalates from "due soon" (15–6%) to "due now" (5–1%) to past due as a negative distance ([Honda owner's manual](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3D42525IOM/enu/details/131229047-12935.html)). A code such as "A3" bundles the whole visit into one token ([YourMechanic explainer](https://www.yourmechanic.com/article/understanding-honda-s-maintenance-minder-system-and-service-codes-by-brent-minderler)). Toyota Canada groups its schedule into numbered visit packages ("Toyota Service #1, #2 or #3") ([Toyota Canada](https://www.toyota.ca/en/owners/maintenance-schedule/)). Ford and BMW hold back distance-to-service until it is close: Ford shows "Time to Plan" within 30 days ([Ford Canada FAQ](https://www.ford.ca/support/how-tos/ford-app/ford-app-supported-features/oil-life-service-reminder-faqs)), and BMW may hide the distance until about 2,400 miles out ([BMW MY25 Maintenance booklet](https://www.bmwusa.com/content/dam/bmw/marketUS/common/warranty-books/2025/BMW_MY25_Maintenance_with_BEVs.pdf)). Chore apps reach the same calm by another route. Tody writes rows as plain facts ("Due in 8 days", "5 days overdue") and keeps the to-do list to what is due ([Tody](https://www.todyapp.com/)). A Sweepy reviewer credits it with working "in a way that doesn't overstimulate us and make us shut down completely" ([Sweepy App Store](https://apps.apple.com/us/app/id1498897320)). Design-system guidance agrees that indicators add clutter and badges suit only critical information ([NN/g: Indicators](https://www.nngroup.com/articles/indicators-validations-notifications/)). Carbon advises plain text instead of a status indicator when no action is needed ([Carbon](https://carbondesignsystem.com/patterns/status-indicator-pattern)).

For Garage, the home screen's counters and chips ("Do now 19", "13 more", "Recommended checks 3", "More: 3 coming up, 3 conditional", "History needed") go against every one of these precedents. Garage already allows exactly three escalation words, "Coming up", "Due" and "Past due", which match Honda's and Ford's stages. Missing history stays plain "Due", as the project rule requires. The CR-V's summary signal is the owner-entered Minder code and oil life, never derived. HondaLink reviewers report "mileage and oil life are always way off from what the dash says" ([HondaLink Play listing](https://play.google.com/store/apps/details?id=com.honda.hondalink.connect&hl=en)), which is one more reason to read the dash. No researched tracker combines planning with guided DIY walkthroughs as a core free feature, so Garage's integration is a differentiator, not a convention to copy.

## Procedure UIs converge on image first, one step per screen, spec inline

iFixit's step is a fixed formula: a short title, **up to three images**, and **up to eight one-idea bullets** ([iFixit: Parts of a Guide Page](https://about.ifixit.com/Wiki/Parts_of_a_Guide_Page); [iFixit Help: Guide Steps](https://www.ifixit.com/Help/Guide_Steps)). Circle or rectangle markers go on the photo in a fixed color order (red, orange, yellow), and **each marker matches a colored bullet** that names the part ([iFixit Help: Markers](https://www.ifixit.com/Help/Markers)). Typed caution, note and reminder bullets carry safety and reassembly content inside the step ([iFixit Help: Guide Steps](https://about.ifixit.com/Help/Guide_Steps)). That is exactly Garage's "safety inside the steps, never banners" rule, and the marker-to-bullet link is the most transferable pattern for Garage's numbered marks in `photo-views.json`. LEGO Builder shows the cost of richness without navigation. Reviewers prefer its zoomable 3D steps but call navigation "not intuitive" and ask for "better skip or pages for quick access" ([LEGO Builder App Store](https://apps.apple.com/app/id1486159728)). Interactive photos therefore need a fast step list next to them.

Recipe cook modes add three habits. They show **one step per screen with large type**, advanced by swipe or by big bottom arrow buttons ([MacStories: Crouton](https://www.macstories.net/reviews/crouton-review-an-elegant-modern-recipe-manager-and-cooking-aid/); [Mela App Store](https://apps.apple.com/gb/app/id1548466041)). They surface **only the current step's quantities**, so the cook never scrolls back to the ingredient list ([Crouton App Store](https://apps.apple.com/app/id1461650987)). They start timers from the step. The Screen Wake Lock API now works in Chrome/Edge 84, Firefox 126 and Safari 16.4 over HTTPS. It must be requested in a try/catch and reacquired on `visibilitychange` ([Chrome for Developers: Wake Lock](https://developer.chrome.com/docs/capabilities/web-apis/wake-lock)). Garage currently offers wake lock as a manual "Keep screen awake" button in `src/ui/session.tsx`. Cook modes simply turn it on when the mode opens.

Hevy, a workout logger, is the best analog for entering measurements mid-task. Marking a set complete is one tap on a row, and the row shows the previous session's value next to it ([Hevy: Live Activity](https://www.hevyapp.com/features/live-activity/)). Garage can show the last reading but cannot copy it in, because missing readings must never be filled with defaults. So "last: 6/32" appears as a reference label beside an empty input, never as its value.

NN/g's wizard guidance ties the pattern together. Wizards suit novices and infrequent processes. Show the steps and highlight the current one. Use descriptive Next/Back labels instead of a bare "Next". Allow exit with saved state and resume later. Make each step self-sufficient. Put help beside the content, not over it ([NN/g: Wizards](https://www.nngroup.com/articles/wizards/)). One rule does not carry over. NN/g says to enforce sequential order, but in a physical job the owner may already have done a step, and LEGO's complaints show how rigid order frustrates. Garage should suggest an order and mark completion while allowing free jumps. Sub-tabs inside a step (such as the current "1 Tread / 2 Pressure / 3 Condition") have no counterpart in iFixit or any cook mode. They usually mean a step should be split, or that secondary content belongs in a sheet.

## Inspection tools start blank, attach evidence to the item and keep "not inspected" distinct

No surveyed inspection tool defaults an item to pass. Fleetio Go shows each item with Pass/Fail buttons, Comment and Photo icons that gain a count once used, and Previous/Next navigation. Non-required items can be skipped, and Submit lists incomplete required items with "View List" ([Fleetio: Submit Inspections in Fleetio Go](https://help.fleetio.com/en_US/submit-inspections-in-fleetio-go)). Its meter entry shows the vehicle's current odometer under the input and warns on implausible values (same source). That is a direct template for Garage's odometer confirmation. SafetyCulture puts a "History" button on each question that shows earlier answers, notes and media for the same site. The button reads "Flagged items" when any earlier answer was flagged ([Mitti (by SafetyCulture) Help 000092](https://help.mitti.com/en-US/000092)). Samsara and Fleetio carry unresolved defects forward to the next inspection, and passing the item does not clear them ([Fleetio: Item Failures](https://help.fleetio.com/en_US/inspections-item-failures); [Samsara KB](https://kb.samsara.com/hc/en-us/articles/115000771767)). Both behaviors match Garage's rule that skipped required work stays due.

Dealership digital inspections settle the vocabulary for non-experts: a three-level traffic light with plain labels, such as ALLDATA's "Okay / Service Soon / Service Now" ([ALLDATA](https://www.alldata.com/ca/en/support/inspections/article/completing-inspection)) or Kimoby's "Checked OK / May need future attention / Requires immediate attention" ([Kimoby](https://help.kimoby.com/multi-point-inspections)). Photo evidence is attached to the item, and **only yellow and red items go to the customer for decisions** ([Workshop Software](https://knowledgebase.workshopsoftware.com/how-inspection-email-and-finalization-rules-work)). Anyline TireBuddy is the clearest tire-specific layout. A four-position chooser (LF, RF, LR, RR) can be tapped in any order. Each tire gets one capture sequence with outer/center/inner tread boxes that can be corrected by hand, and the inspection finishes after "all four tires (or as many as needed)." Scanned and manual values use different colors, so the source of each reading stays visible ([TireBuddy docs](https://docs-tirebuddy.anyline.com/docs/user-guide/conducting-inspections/tire-identification-and-tread-measurement)).

None of these sources shows a report that separates "not inspected" from "pass" for a lay reader. Shops avoid the problem by forcing a color on every item, and Garage cannot do that because skipping is legitimate. Garage has to design this state itself. The evidence points one way: start each check unanswered, record each unanswered check as "Not inspected" when the inspection is finished, and render that state grey and outlined so it never reads as green. The current dropdowns that *default* to "Not inspected" look like answers the owner already gave. They also need the bottom-bar caption to explain them, which is a symptom of the problem.

## Platform guidance: tab bar on top pages, one action bar on task pages, full screen for sessions

Material 3 limits a navigation bar to **three to five same-level destinations** and replaces it with a rail on large screens ([Android Developers: Layouts and navigation patterns](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns)). M3 Expressive says to "show the navigation bar on primary pages, and toolbars on subsequent pages with actions," and Google advises against pairing the two ([9to5Google, quoting M3](https://9to5google.com/2025/05/18/material-3-expressive-toolbars/)). That source is secondary, but Apple says the same independently. Apple says "Use a tab bar to support navigation, not to provide actions," keep it visible across sections, and the one exception is "when a modal view covers the tab bar, because a modal is temporary and self-contained" ([HIG: Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)). A "distinct, multistep task" suits a full-screen modal that "minimizes distractions," names its task and has an obvious dismiss ([HIG: Modality](https://developer.apple.com/design/human-interface-guidelines/modality)). Apple also sanctions the **tab-bar accessory** (Music's MiniPlayer), which is the native precedent for a "job in progress, Resume" bar (same Tab bars source). Garage's planner, where "22 tasks · Continue" sits on top of the four-tab bar, breaks both platforms' rules at once.

NN/g adds the structural reasons. Visible navigation beats hidden menus ([NN/g: Hamburger menus](https://www.nngroup.com/articles/hamburger-menus/)). A **hub-and-spoke** structure suits task-based apps where users stay in one branch per session ([NN/g: Mobile navigation patterns](https://www.nngroup.com/articles/mobile-navigation-patterns/)), and Garage is used that way, one car and one visit at a time. "Designs that go beyond 2 disclosure levels typically have low usability" ([NN/g: Progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/)). Bottom sheets are transient. They need a visible Close button and system Back, must never replace page-to-page flows and must never stack ([NN/g: Bottom sheets](https://www.nngroup.com/articles/bottom-sheet/)). Apple likewise says to "display only one sheet at a time" and to use a medium detent for progressive disclosure, while "complex or prolonged user flows" deserve alternatives to sheets ([HIG: Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)). Evidence on sticky CTAs is mixed. They help "when [they] shorten a path" and do nothing when they duplicate a visible button ([convertibles.dev](https://convertibles.dev/blogs/optimization/does-sticky-add-to-cart-increase-conversions)). A sticky Continue on a long selection list earns its place, but only if it replaces the tab bar.

On ergonomics, Hoober retracted the familiar thumb-zone charts. He found that people touch the center "most often, fastest and most accurately" and recommends about **7 mm targets in the center and 12 mm at edges** ([UXmatters 2017](https://www.uxmatters.com/mt/archives/2017/03/design-for-fingers-touch-and-people-part-1.php)). Grips change "every few seconds" ([UXmatters 2013](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php)). WCAG 2.2 sets 24×24 CSS px as the AA minimum and 44×44 as the enhanced target ([W3C SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)). No source tests gloves or greasy hands. Extrapolating from those figures, Garage should use 48px controls, 56px full-width primary buttons and generous spacing between "Done" and destructive actions. On the web side, fixed bottom bars should use `bottom: env(safe-area-inset-bottom)` with `viewport-fit=cover` ([Chrome edge-to-edge guide](https://developer.chrome.com/docs/css-ui/edge-to-edge)) and stable `svh` units for full-screen shells ([web.dev viewport units](https://web.dev/blog/viewport-units)). `capture="environment"` opens the rear camera but is not Baseline and can suppress the library path ([MDN: capture](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture)), so photo actions should offer both "Take photo" and "Add from library."

MUI v7 still implements Material Design 2, and MD3 support slipped past 2025 ([MUI blog 2024](https://mui.com/blog/material-ui-2024-updates/); [MUI 2026 roadmap](https://mui.com/blog/2026-and-beyond/)). Every M3 pattern above therefore has to be composed from MUI primitives. All of them exist: `Drawer anchor="bottom"`/`SwipeableDrawer` for sheets ([MUI Drawer](https://mui.com/material-ui/react-drawer/)), `Fab variant="extended"` ([MUI FAB](https://mui.com/material-ui/react-floating-action-button/)), exclusive `ToggleButtonGroup` as a segmented button ([MUI Toggle Button](https://mui.com/material-ui/react-toggle-button/)), `MobileStepper` with text/dots/progress variants ([MUI Stepper](https://mui.com/material-ui/react-stepper/)) and `useScrollTrigger` for hide-on-scroll ([MUI App Bar](https://mui.com/material-ui/react-app-bar/)). MUI's BottomNavigation shows labels permanently only with three items; with four or five, inactive items are icon-only ([MUI Bottom Navigation](https://mui.com/material-ui/react-bottom-navigation/)). That is one concrete reason to drop to three tabs.

## Current vs. proposed, screen by screen

Each comparison below starts from the coordinator's 390px observation. Nothing proposed adds a gate, invents an interval, derives a Minder code, labels missing history or adds narration.

### App shell and navigation

**Current.** A sticky top bar holds the logo, a vehicle dropdown (a title on home), a theme toggle and an overflow menu with Inventory and Settings. Below sit a four-tab bottom nav (Garage, Service, History, Library) and a desktop side rail. The same chrome appears on the planner and inside guided sessions, and the planner stacks a second bottom bar on the nav.

**Proposed.** Primary pages show three tabs: **Garage, History, Library**. Labels stay permanently visible, which MUI supports only at three items. "Service" stops being a tab. Planning is a task launched from Garage, which follows the hub-and-spoke model and removes a destination that duplicated home. Inventory and Settings stay in overflow. Inventory also appears inline in Prepare, where it matters. Task pages (planner, prepare, log work, session, inspection) hide the tab bar and show a top bar with back or close, a short title and at most one icon action, plus **one** bottom action bar. A single safe-area-aware bottom slot holds whichever bar the route needs: tabs, action bar or the resume accessory attached to the tabs. Two bars can never stack. When a draft session exists, a slim resume bar attached above the tabs reads "Oil change, step 4 of 9, Resume" and reopens the session full screen. The vehicle dropdown leaves the app bar. Vehicle choice lives in the home header and as a compact chip on History and Library, and inside a session the vehicle is fixed and the switcher is hidden. The theme toggle moves to Settings, which leaves the app bar with logo, page title and overflow. On desktop, the rail stays and focus mode keeps a narrow step list on the left.

### Home ("Garage")

**Current.** Two vehicle toggle cards (Camry "8 due", CR-V "Service in progress") sit above an odometer line with an edit pencil ("Minder not recorded"). Below come "Plan service" and "Log work", or for a CR-V draft "Resume, 8 service tasks" with Plan / Discard draft / Log work. Then four quick-operation chips, "Do now 19" rows each subtitled "80,000-mile service", "13 more", "Recommended checks 3", a "More: 3 coming up, 3 conditional" accordion and "History needed" chips on CR-V rows.

**Proposed.** A segmented two-car switch (`ToggleButtonGroup exclusive`) sits at the top. Each segment shows the car name and its single state word ("Due", "Past due", "In progress") so the owner can see which car needs attention without switching. A **reading line** follows: odometer with its date ("81,240 mi, Nov 12"), and on the CR-V the owner-entered Minder code and oil life ("A1, oil life 30%"). Tapping the line opens one entry sheet. If the CR-V has no current Minder reading, the line reads "Add Minder reading", which is an action rather than a status label, and nothing is derived. Next comes **one bundle block**: the heading "Due: 80,000-mile service" on the Camry, or "Minder A1" on the CR-V when entered, with up to four area lines ("Under the hood", "Wheels and brakes", "Cabin", "Shop") each listing two or three task names in plain text. One full-width primary button follows, "Start 80,000-mile service", or "Resume oil change" when a draft exists. "Log work" sits below it as a text button. "Discard draft" moves into the session's close menu, away from the primary button. The four quick-operation chips become a single "Just one job" row at the top of the planner, because home should have one action, not five. The per-row "80,000-mile service" subtitles disappear because the bundle header already says it. Counters, "13 more", "Recommended checks", the conditional accordion and every "History needed" chip are removed. Rows with missing history read "Due" like any other due item. One quiet link, "Coming up", opens a mileage timeline (next bundle, the one after, later) in the same sheet pattern. Conditional and optional items appear in their bundle's detail, not as home counters. Color appears only for "Past due" (warning plus icon plus text). A thin interval bar appears only where the last service and interval are both recorded, and on the CR-V only from the owner-entered oil-life percentage, colored at the Minder's own 15% and 5% stages.

### Service planner

**Current.** A four-step alternative-label stepper sits above an odometer line, a search field, "Check recommended / Uncheck all" links, a "Select both coolant circuits" link and a flat list of about 45 checkboxes with status chips (Due / History needed / Recommended / Record only), mileage subtitles and a kebab on each row. A sticky "22 tasks · Continue" bar sits on top of the bottom nav.

**Proposed.** The planner becomes a full-screen task page with no tab bar. The top bar shows a back arrow, the title "Plan", the car name and a search icon that expands into a field only when tapped. A one-line text stepper ("Plan, Prepare, Do, Done", current stage bold) replaces the circle stepper, keeping NN/g's step model at a fraction of the height. If the odometer has not been confirmed today, a confirm row comes first. Its field is **empty**, with "Last: 81,240 mi, Nov 12" below it as reference (Fleetio's meter pattern) and a warning if the entry is lower. The last reading is never prefilled as the current one. The main section is the **due bundle, preselected**, grouped under the same area headings as home. Rows show the task name and, only where it applies, "Past due" or a small "Shop" label. The Due / History needed / Recommended / Record only chip set collapses to those two cases. Mileage subtitles move into the detail sheet. Tapping a row's text opens its detail sheet, and the checkbox toggles inclusion, so the per-row kebab goes. "Just one job" chips (Oil change, Rotate tires, Inspect wheel area, Coolant change) sit above the bundle and replace the selection with that single operation. Coming-up, recommended and conditional tasks sit in one collapsed "Add more" section, grouped the same way, which keeps the page to two disclosure levels. "Check recommended / Uncheck all" disappear because defaults replace them, and "Clear selection" moves to overflow. The "Select both coolant circuits" link folds into the coolant row as its default selection, with the per-circuit choice in that row's detail sheet. The single bottom action bar carries a descriptive label, "Prepare 22 tasks", instead of "Continue".

### Guided step

**Current.** The session keeps the global app bar (vehicle dropdown, theme, overflow) and adds "Steps / Review / Pause" text links with "Saved", then a title with "1 of 4 recorded", an intro sentence and the content. The bottom bar holds Back, a helper caption and the primary button. Wake lock is a manual button.

**Proposed.** The session runs in **focus mode**: a full-screen route with no tab bar, vehicle switcher, theme toggle or global overflow. The slim top bar holds a close icon, the job title, a "4 of 9" counter with a thin progress bar, and a list icon. Close saves automatically and replaces "Pause"; it confirms only when closing would discard something. The list icon opens the step-list sheet, which shows current and done states, allows free jumps and has Review at the bottom. "Saved" shows only as a small icon, or as a message when saving fails. The body follows the iFixit/cook-mode template. The **interactive photo view comes first at roughly 40–50% of viewport height**, cropped, with the part ringed and numbered marks. Tapping opens full-screen zoom, and dots switch between up to three views. A camera button floats on the image corner and captures directly into the step's context. The **step title** is the action ("Remove the drain plug"). **At most five instruction lines** follow, each starting with its mark number. A caution-styled line carries any stop condition or support-setup content in the flow of the step. A row of **"For this step" chips** shows socket size, torque, quantity or pressure target. Tapping one opens the spec sheet with source and confidence. An "Add note" icon sits next to the camera instead of an open text field. The intro sentence goes. The bottom bar holds an icon Back and a 56px full-width primary button with a descriptive label ("Next: Drain oil", and on the last step "Review"). The helper caption goes. Horizontal swipe works alongside the buttons. Wake lock is requested automatically when the session opens, reacquired on `visibilitychange` and released on close, and fails silently.

### Inspection entry (tires)

**Current.** A large top-view car diagram with four corner buttons sits above a card for the selected corner with sub-tabs "1 Tread / 2 Pressure / 3 Condition", a grid of dropdowns defaulting to "Not inspected", and a bottom bar with Back, the caption "Checks you skip are recorded as not inspected." and "Save corner".

**Proposed.** The car diagram shrinks to a compact header strip that works as **corner selector and progress at once** (TireBuddy). Each corner shows the worst result in color once measured, stays grey while untouched and can be tapped in any order. Below it, **one corner screen** stacks the physical visit without sub-tabs. Tread shows three numeric fields (inner, center, outer, /32) with "Last: 6/32" labels beneath, never as values. Pressure shows the cold reading and, once that is entered, the after-adjustment reading. Condition shows the existing surface results rendered as `ToggleButtonGroup` chips that **start unselected**. A camera and a note icon sit on the corner itself. A collapsed "How to check" row with a thumbnail opens the reference photo and comparison examples in the sheet, so guidance is one tap away without taking over the entry screen. The bottom bar shows "Next: Right front", and after the last corner "Review". The caption goes, because its information moves to the review screen. Review lists findings that need action first. A collapsed "Not inspected (5)" row comes next, listing exactly what will be recorded that way, then a collapsed "OK" group, with the four-corner strip on top as the visual summary. Finishing is never blocked. One open question needs owner testing. Corner-first order (TireBuddy) suits one visit per wheel, but a check-first order (pressure at all four corners, then tread at all four) fits a single gauge pass. The layout above supports both, because the corner strip allows any order.

### History

**Current.** A big "Service history" title, a "Log work" button, a search field, a "Record type" select, a "Log a wheel and brake report" link, a year-grouped list (date, title, DIY, mileage) and a collapsed "Trends +".

**Proposed.** The large title goes, since the tab label already names the page, and search becomes a top-bar icon. A row of filter chips (All, DIY, Shop, Inspections) replaces the Record type select. "Log work" becomes the screen's one extended FAB, which M3 permits on a primary page. "Log a wheel and brake report" becomes a type choice inside Log work. Rows show the date, odometer, every operation name wrapped across lines as Drivvo's reviewers asked, a DIY/Shop label in text and a small photo thumbnail when photos exist. Inspection rows show colored counts only for findings that need action. Trends stays collapsed at the end of the list. Log work opens as a full-screen dialog rather than a sheet, because it has several fields and photos. Date defaults to today, the odometer field is empty with the last reading shown beneath it, operations are chosen as multi-select chips from the due list, and cost and notes are optional. Saving recalculates recommendations, as it does today.

### Sheets and details

**Current.** Detail content is spread across inline links, kebab menus, accordions and the step's own body.

**Proposed.** Garage gets **one sheet component** (`SwipeableDrawer anchor="bottom"`) with a grabber, a visible Close button, Back-to-dismiss and a medium-height default that can expand. It is used for the task detail (why it is due, interval and its source, last done, conditional notes, per-circuit options), the spec detail, the odometer/Minder entry, the step list, "Coming up" and the inspection reference. Only one sheet is ever open, so a link inside a sheet replaces its content rather than stacking a second one. Photo zoom is a full-screen dialog, not a sheet. Provenance and confidence live in these sheets and nowhere on the main surface.

## Prioritized overhaul plan

The order follows the journey and the deciding test. The shell change is cheap and removes the worst structural problems (stacked bars, global chrome in sessions). Home and planner decide whether the owner starts at all.

| Priority | Area | Change | Why first | Main files (current) |
|---|---|---|---|---|
| 1 | Shell and navigation | Three tabs on primary pages only; one safe-area bottom slot; task pages get back/close top bar plus one action bar; resume accessory above tabs; vehicle switcher out of app bar; theme to Settings | Removes two-bar stacking and session distraction in one change; every later screen depends on it | `src/ui/garage.tsx`, `src/app/layout.tsx` |
| 2 | Home | Segmented car switch with state word; reading line (odometer, owner-entered Minder/oil life); one bundle block with area lines; one primary Start/Resume; remove counters, chips, "History needed", per-row subtitles; "Coming up" link | Home is where "one obvious next action" is won or lost | `src/ui/dashboard.tsx`, `src/ui/needs.tsx` |
| 3 | Planner | Full-screen task page; text stepper; empty odometer field with last reading beneath; preselected due bundle grouped by area; "Just one job" chips; "Add more" collapsed; row tap opens sheet; status reduced to "Past due"/"Shop"; bottom "Prepare N tasks" | Replaces the 45-row flat list that no comparable app uses | `src/ui/journey.tsx`, `src/ui/planner.tsx` |
| 4 | Guided step | Focus mode; image first at 40–50% vh with camera on image; ≤5 numbered lines with inline caution; "For this step" chips; descriptive primary; step-list sheet; auto wake lock | Core differentiator; currently diluted by chrome and narration | `src/ui/session.tsx`, `src/ui/guided-step.tsx`, `src/ui/photo-view.tsx`, `src/ui/step-aids.tsx` |
| 5 | Inspection entry | Corner strip as selector and progress; one corner screen with blank fields and "Last:" labels; condition chips unselected; review with action-first findings and collapsed "Not inspected" list | Removes dropdowns that look like answers; keeps the not-inspected rule visible at review | `src/ui/tire-inspection.tsx`, `src/ui/wheel-area.tsx`, `src/ui/wheel-map.tsx` |
| 6 | History | Drop big title; filter chips; extended FAB "Log work"; full operation names; full-screen Log work dialog with defaults | Lower friction, already functional | `src/ui/records.tsx`, `src/ui/history-visit.tsx` |
| 7 | Sheets and details | One bottom-sheet component, medium default, Close + Back, never stacked; provenance only here | Consolidates scattered detail; enables 2–6 | new shared component in `src/ui/common.tsx` |

Each slice still needs the project's editorial acceptance and a rendered check at 390px in light and dark before redeploying, per `AGENTS.md`.

### MUI component mapping

| Pattern | MUI composition | Notes |
|---|---|---|
| Bottom nav, 3 tabs | `BottomNavigation` + `BottomNavigationAction`, `showLabels` | Rendered only on primary routes; `Drawer variant="permanent"` or custom rail at `md` and up |
| Single bottom slot | Fixed `Paper` with `bottom: env(safe-area-inset-bottom)` | Holds tabs, action bar or resume accessory; body padded once |
| Resume accessory | `ButtonBase` row inside the bottom slot above tabs, with `LinearProgress` | Tapping reopens focus mode |
| Task top bar | `AppBar position="sticky"` + `Toolbar` with `IconButton` back/close | Optional `useScrollTrigger` elevation |
| Car switch | `ToggleButtonGroup exclusive fullWidth` | Two segments, each with name and one state word |
| Bundle block | `List` with `ListSubheader` per area, plain `ListItemText` | No `Card` nesting; one container |
| Primary action | Full-width `Button variant="contained" size="large"` (min-height 56) | One per screen; extended `Fab` on History |
| Text stepper | `Typography` row, or `MobileStepper variant="text"` in focus mode | Replaces `Stepper alternativeLabel` |
| Planner rows | `ListItem` with `Checkbox` + `ListItemButton` for detail | Kebab removed |
| "Add more", "Not inspected" | `Accordion disableGutters` | Never nested beyond one level |
| Sheets | `SwipeableDrawer anchor="bottom"` with grabber, Close `IconButton` | `maxHeight` ~50svh default, expandable; one at a time |
| Photo zoom, Log work | `Dialog fullScreen` | Complex or camera tasks per Apple's modality guidance |
| Step progress | `LinearProgress variant="determinate"` in top bar | Plus "4 of 9" text |
| Spec chips | `Chip` (outlined, clickable) | Open spec sheet |
| Condition results | `ToggleButtonGroup exclusive`, no initial value | Unanswered recorded as not inspected at finish |
| Numeric readings | Existing `NumberField` with helper text "Last: …" | Value starts empty |
| Photo capture | Two inputs: `accept="image/*" capture="environment"` and plain `accept="image/*"` | Keeps library upload path |

## Wireframes (390px phone)

Home, Camry, nothing in progress:

```
+--------------------------------------+
| [logo]  Garage                   [:] |
+--------------------------------------+
| [ Camry  Due ]  [ CR-V  In progress ]|
|                                      |
| 81,240 mi   Nov 12                 > |
|                                      |
| Due: 80,000-mile service             |
|  Under the hood                      |
|   Engine oil, filter, air filter     |
|  Wheels and brakes                   |
|   Rotate tires, inspect brakes       |
|  Cabin                               |
|   Cabin air filter                   |
|  Shop                                |
|   Inverter coolant check             |
|                                      |
| [   Start 80,000-mile service      ] |
|              Log work                |
|                                      |
| Coming up                          > |
+--------------------------------------+
| [Garage]     [History]    [Library]  |
+--------------------------------------+
```

Home, CR-V with a draft and no current Minder reading:

```
+--------------------------------------+
| [logo]  Garage                   [:] |
+--------------------------------------+
| [ Camry  Due ]  [ CR-V  In progress ]|
|                                      |
| 61,900 mi   Nov 30                 > |
| Add Minder reading                 > |
|                                      |
| Oil change in progress               |
|  Step 4 of 9: Drain oil              |
|                                      |
| [        Resume oil change         ] |
|              Log work                |
|                                      |
| Coming up                          > |
+--------------------------------------+
| Oil change  step 4 of 9      Resume  |
| [Garage]     [History]    [Library]  |
+--------------------------------------+
```

(The resume accessory appears on History and Library too; on home it repeats the primary action and could be suppressed there.)

Planner (task page, no tabs):

```
+--------------------------------------+
| <-  Plan            Camry        [Q] |
| Plan  Prepare  Do  Done              |
+--------------------------------------+
| Odometer   [            ] mi         |
|            Last: 81,240 mi, Nov 12   |
|                                      |
| Just one job                         |
| (Oil change) (Rotate tires)          |
| (Inspect wheel area) (Coolant)       |
|                                      |
| 80,000-mile service                  |
|  UNDER THE HOOD                      |
|  [x] Engine oil and filter         > |
|  [x] Engine air filter             > |
|  [x] Coolant, both circuits        > |
|  WHEELS AND BRAKES                   |
|  [x] Rotate tires                  > |
|  [x] Inspect brakes      Past due  > |
|  SHOP                                |
|  [x] Inverter check          Shop  > |
|                                      |
| Add more                         [+] |
+--------------------------------------+
| [         Prepare 22 tasks         ] |
+--------------------------------------+
```

Guided step (focus mode):

```
+--------------------------------------+
| [X]  Oil change      4 of 9      [=] |
| ======------------------------------ |
+--------------------------------------+
|                                      |
|   +------------------------------+   |
|   |                              |   |
|   |    real photo, cropped       |   |
|   |        (1)   ( O )ring       |   |
|   |              (2)             |   |
|   |                         [cam]|   |
|   +------------------------------+   |
|              o  .  .                 |
|                                      |
| Remove the drain plug                |
| 1  Place the pan under the plug.     |
| 2  Turn the plug counterclockwise    |
|    with the 14 mm socket.            |
| !  Oil may be hot. Stop if the car   |
|    moves on its supports.            |
|                                      |
| (14 mm socket) (Pan, 5 qt+)  [note]  |
|                                      |
+--------------------------------------+
| [<]   [      Next: Drain oil       ] |
+--------------------------------------+
```

(Values in the instruction lines and chips are placeholders showing layout, not researched specs; real content comes from `research/automotive/`.)

Tire inspection, one corner:

```
+--------------------------------------+
| [X]  Inspect tires   2 of 4      [=] |
+--------------------------------------+
|   LF [6/32]  RF [ now ]              |
|   LR [ -- ]  RR [ -- ]               |
+--------------------------------------+
| Right front                  [cam]   |
|                                      |
| Tread  (/32)                         |
| [ Inner ] [ Center ] [ Outer ]       |
|  Last: 7   Last: 7    Last: 6        |
|                                      |
| Pressure  (psi)                      |
| [ Cold    ]  [ After adjusting ]     |
|  Last: 34                            |
|                                      |
| Tread surface   ( OK )(Check)(Repl.) |
| Sidewall        ( OK )(Check)(Repl.) |
|                                      |
| How to check            [thumb]    > |
| Add note                             |
+--------------------------------------+
| [<]   [     Next: Left rear        ] |
+--------------------------------------+
```

(Condition chip labels stand in for Garage's existing result options; none starts selected.)

Inspection review:

```
+--------------------------------------+
| <-  Review tires                     |
+--------------------------------------+
|   LF [ok]   RF [check]               |
|   LR [ok]   RR [ -- ]                |
|                                      |
| Needs attention                      |
|  Right front  outer 3/32       [img] |
|                                      |
| Not inspected (5)                  v |
| OK (7)                             v |
+--------------------------------------+
| [          Record inspection       ] |
+--------------------------------------+
```

History:

```
+--------------------------------------+
| [logo]  History   (Camry v)  [Q] [:] |
+--------------------------------------+
| (All) (DIY) (Shop) (Inspections)     |
|                                      |
| 2026                                 |
| Nov 12   81,240 mi            DIY    |
|  Engine oil and filter, tire         |
|  rotation, brake inspection    [img] |
| Jun 3    76,010 mi            Shop   |
|  Inverter coolant check              |
|                                      |
| Trends                             v |
|                       [+ Log work ]  |
+--------------------------------------+
| [Garage]     [History]    [Library]  |
+--------------------------------------+
```

Task detail sheet (medium height):

```
+--------------------------------------+
|                ----                  |
| Engine air filter              [X]   |
| Due                                  |
| Interval and source           >      |
| Last done: Nov 2024, 66,100 mi       |
| Guided walkthrough available        |
| [ Add to plan ]                      |
+--------------------------------------+
```

## Where the evidence is thin

The layout claims rest mostly on text: vendor help centers, App Store listings and reviews, design-system documentation and secondary reporting. Mobbin, store screenshots, the LubeLogger demo, m3.material.io, Toyota's owner dashboard (403), Samsara's DVIR 2.0 pages (403) and current SafetyCulture response-button articles were all unreachable. Exact element order for Drivvo, Simply Auto, Fuelio, CARFAX, the Toyota app and HondaLink is unknown. No source describes how HondaLink presents the Minder or how myToyota lays out its maintenance tab. The M3 rules against pairing a toolbar with a navigation bar and on bottom-app-bar deprecation come from 9to5Google's quotes of the M3 docs, though Apple's HIG independently supports the same conclusion. No current primary description of the 2025–2026 iFixit app's step screen, NYT Cooking's Cook Mode, IKEA/BILT, Apple Fitness+ or Strong was found. No study measures bundles against task lists, progress bars against countdowns, or glove use. No source shows a lay-facing report that separates "not inspected" from "pass," so Garage's grey state is original design that needs owner review. The GarageHub comparison guide is a competitor's self-ranking, and only its third-party facts were used. Many App Store reviews cited for CARFAX date from 2019–2021 and may predate redesigns. Every concrete Garage layout above is a synthesis of those patterns, not a tested result. Each should be judged on the 390px rendered app against the "no harder than googling it" test.

## Conclusion

What the comparison changes is where Garage's complexity should live. The research and data model can stay as rigorous as they are. The owner just never sees the schedule's structure unless they ask. OEMs already hand Garage the right abstraction: a bundle token per visit (the mileage service, or the owner-entered Minder code). The planner should be that bundle, preselected, not a projection of the database. Garage's genuine differentiators are ringed real photos, owner photos tied to position and instance, and a merged DIY/shop history, and they benefit most from removing chrome around them. Focus mode, an image-first step and a corner strip that doubles as progress make those features the screen rather than one more panel on it.

Two design obligations fall to Garage itself, because no comparable product solves them. First, "not inspected" must be visually unmistakable from "OK" while remaining a legitimate, unblocked outcome. Second, a reference "last" value has to sit beside every measurement without ever becoming the measurement. Both are small rendering decisions, but they carry Garage's data-integrity rules into the interface. They deserve their own focused tests alongside the layout slices.
