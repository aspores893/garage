# Presenting "what's due" calmly on mobile (maintenance, chores, tasks)

Scope note: about 20 search and fetch calls. Several primary pages blocked automated fetches: toyota.com owner dashboard (403), Ford how-to pages (the bodies came back as navigation only), LubeLogger root docs (404 at the first URL), and Planta's homepage (no UI detail). Where a finding comes only from a search-engine summary of a page, it is marked "(search summary)". No screenshots were viewed, so layout claims are limited to what the text sources describe.

## 1. How do OEM apps present maintenance? Do they group by service visit?

### Takeaway
OEM systems collapse maintenance into one or two summary signals: a single oil-life percentage plus a short code string (Honda, Ford), one "next service" item (BMW), or a numbered service package (Toyota Canada's "Service #1/#2/#3"). They escalate through two or three plain-language stages ("soon", "now", "past due") and often hide distance-to-service until it gets close. None of the sources found shows an OEM app listing dozens of individual tasks on the main screen.

### Cited Findings
- **Honda Maintenance Minder (in-car, which the app mirrors):** one screen shows the codes due at the next oil change, plus the percentage of oil life remaining. — [Honda owner's manual, To Use Maintenance Minder](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A30A2323IOM/enu/details/131236047-12935.html)
- **Honda stages:** "due soon" at 15 to 6 % oil life, "due now" at 5 to 1 %, and "past due" shown as a negative distance. The indicator blinks at 0 %. — [Honda owner's manual](https://techinfo.honda.com/rjanisis/pubs/OM/AH/AT502525IOM/enu/details/131272047-12935.html) (search summary); [Honda manual 2026](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A30B2626IOM/enu/details/6847bdc43fde97-25530563.html) (search summary)
- **Honda codes:** a main item (A or B) is always shown, and sub-items (1 to 7) appear based on time and mileage. For example, "A3" means engine oil plus transmission fluid. One code string therefore bundles the whole visit. — [Honda owner's manual](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3V02626IOM/enu/details/131237047-192706.html) (search summary); [YourMechanic explainer](https://www.yourmechanic.com/article/understanding-honda-s-maintenance-minder-system-and-service-codes-by-brent-minderler)
- **Honda fallback:** if no Minder message appears within 12 months of the last reset, change the oil yearly. — [Honda manual 2026](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A30B2626IOM/enu/details/6847bdc43fde97-25530563.html) (search summary)
- **Honda app:** no source documents how HondaLink or My Honda+ lay out the Minder screen. — searches returned only manuals and dealer pages
- **Toyota:** Toyota Canada publishes model-specific schedules by mileage and date. Depending on age or mileage, a visit is "Toyota Service #1, #2 or #3", so the schedule is grouped into numbered visit packages rather than separate tasks. — [Toyota Canada maintenance schedule](https://www.toyota.ca/en/owners/maintenance-schedule/) (search summary)
- **Toyota app requirements and data gaps:** maintenance reminders in the Toyota app require Service Connect (trial or paid). The web dashboard has shown "We don't have enough data on your Toyota to provide a maintenance schedule." — [Toyota Service Connect / Toyota app page](https://www.toyota.com/connected-services/toyotaapp) (search summary); [toyota.com vehicle dashboard](https://www.toyota.com/owners/vehicle-dashboard/) (search summary; direct fetch returned 403)
- **Toyota owner complaints:** the app's service history is incomplete (one owner saw only "hybrid system check" after a fuller dealer visit) and slow to update (4 days to several weeks). — [Toyota Owners Club thread](https://www.toyotaownersclub.com/forums/topic/229127-service-history-on-app/) (search summary)
- **FordPass 5.X:** the path is Service screen → "Vehicle Health" box → "Status" section. It shows oil-life %, estimated distance and estimated service date together. — [Ford Canada support](https://www.ford.ca/support/how-tos/oil-change/oil-change-information/where-can-i-view-my-vehicles-oil-life-in-the-fordpass-app) (search summary)
- **Ford alert stages:** "Time to Plan" appears when the estimated due date is within 30 days. "Change Engine Oil Soon" at 5 % and "Change Engine Oil Now" at 0 %. Date and distance estimates require 150 trips of driving data. — [Ford Canada FAQ](https://www.ford.ca/support/how-tos/ford-app/ford-app-supported-features/oil-life-service-reminder-faqs) (search summary)
- **BMW:** maintenance items are viewed under "Vehicle Status." Distance to next service may not display until about 2,400 miles before it, and brake-pad status may appear only at about 2,000 miles or less remaining. — [BMW MY25 Maintenance booklet](https://www.bmwusa.com/content/dam/bmw/marketUS/common/warranty-books/2025/BMW_MY25_Maintenance_with_BEVs.pdf) (search summary)
- **BMW items tracked:** engine oil and vehicle check by date and miles, brake pads by miles, brake fluid by date only. — [same booklet](https://www.bmwusa.com/content/dam/bmw/marketUS/common/warranty-books/2025/BMW_MY25_Maintenance_with_BEVs.pdf) (search summary)
- **BMW UK app:** check "Vehicle Status" to see if a service is due, then tap "Schedule Service." — [BMW UK My BMW app page](https://bmw.co.uk/en/topics/owners/bmw-apps/download-my-bmw-app.html) (search summary)

### Inferences
- The strongest OEM pattern is **one summary signal per car plus a short bundle label**, not a task list. For the CR-V that means "Oil life 30 %" with "A1" (the code shows only when the car displays it; it is never derived). For the Camry it means "Next: 85,000-mile service" or "Due: 80,000-mile service", with the task list one tap away.
- **Proximity-gated disclosure** (BMW hides distance until about 2,400 miles out; Ford shows "Time to Plan" only within 30 days) is a precedent for keeping far-off items off the home screen entirely.
- Use **three escalation words**: "Coming up" / "Due" / "Past due". This matches Honda (soon / now / past due) and Ford (plan / soon / now).
- The OEM apps' own weaknesses (Toyota's missing data, lagging history, subscription gating) leave room for a self-recorded app to be calmer and more trustworthy.

### Gaps
- No primary source describes the current myToyota app's Maintenance screen layout (cards versus list, interval grouping in-app). Toyota pages blocked fetching.
- No source on HondaLink or My Honda+ Minder screen layout.
- Tesla Service, Mercedes me, and Hyundai Bluelink maintenance screens were not researched (budget). Nothing to report.

## 2. How do aftermarket car apps show reminders?

### Takeaway
Aftermarket apps offer an interval list plus push alerts (FIXD, CARFAX) or urgency tiers by days and miles remaining (LubeLogger). CARFAX shows the risk of over-alerting: users complain that items months away still show as red reminders.

### Cited Findings
- **LubeLogger default urgency bands:**

  | Band | By date | By odometer |
  |---|---|---|
  | Not Urgent | more than 30 days | more than 100 miles |
  | Urgent | within 30 days | within 100 miles |
  | Very Urgent | within 7 days | within 50 miles |
  | Past Due | past the date | past the reading |

  The admin can change the thresholds. — [LubeLogger docs, Reminders](https://docs.lubelogger.com/Records/Reminders); [urgency table revision](https://docs.lubelogger.com/Records/Reminders/view/bbbeb5) (search summary)
- **LubeLogger calendar mismatch:** the Calendar uses only the date metric, so a reminder can show as "Very Urgent" in the Reminders tab and "Urgent" on the Calendar. — [LubeLogger docs](https://docs.lubelogger.com/Records/Reminders) (search summary)
- **LubeLogger past-due actions:** recurring reminders that are Past Due or Very Urgent offer refresh, postpone or done. An optional setting auto-refreshes Past Due reminders. — [LubeLogger commit ff6df1](https://docs.lubelogger.com/-/commit/ff6df1) (search summary)
- **CARFAX Car Care:** its "customized dashboard" covers oil, tires, filters and inspections, with alerts when work is due. — [App Store listing](https://apps.apple.com/app/id552472249)
- **CARFAX reminder timing:** oil-change reminders follow the maintenance schedule, and registration reminders follow the last reported registration plus the provincial interval. Users can adjust intervals. — [CARFAX Canada support](https://support.carfax.ca/en/support/solutions/articles/17000112983-how-are-car-care-notifications-timed-) (search summary)
- **CARFAX user complaint:** "Now I always have a red reminder on most of my cars even though the maintenance date is more than 6 month away." Users also ask to turn off schedule-based reminders. — [unitQ CARFAX scorecard](https://www.unitQ.com/unitq-scorecards/carfax/) (search summary)
- **FIXD:** the app gives the recommended schedule for a specific make, model and year, listing the services due at each interval. Mileage-based reminders and push notifications fire as an interval approaches. — [FIXD features](https://www.fixdapp.com/features) (search summary)
- **FIXD third-party review:** praises the "clear interval list" that warns when service is approaching. — [OBDeleven comparison](https://obdeleven.com/car-maintenance-apps) (search summary)

### Inferences
- If the app uses an "approaching" tier, the useful window is short (LubeLogger: 30 days or 100 miles; Ford: 30 days). Anything further out should be neutral, not colored.
- CARFAX's complaint is the core anti-pattern to avoid: **red for anything not actually due.** Reserve the warning color for past due (or the Honda Minder's own "due now" stage). Show "Due" in a neutral or accent tone with a text label.
- LubeLogger's date-versus-odometer mismatch argues for **one status per item, computed from whichever of time or mileage comes first**. Show only that one driver ("in 1,200 mi" or "in 3 months"), not both.

### Gaps
- No verifiable details found on FIXD's screen layout (gauge versus list), CARFAX's exact status labels, Drivvo, or Simply Auto. A "health score" pattern could not be confirmed for any of them.

## 3. Analogous domains (chores, plants, to-dos, home): showing due and overdue without anxiety

### Takeaway
Chore apps (Tody, Sweepy) express "dueness" as continuous progress through each task's interval, color-coded green to red per room or area. They state "Due in 8 days" or "5 days overdue" factually, without scolding. Reviewers credit them with not overwhelming users because a short daily list is generated from that state. Things 3 keeps Today separate from a time-bucketed Upcoming (the next 7 days, then by week or month).

### Cited Findings
- **Tody dueness:** "dueness" is how far a task has progressed through its interval since last completion. — [Tody site](https://www.todyapp.com/)
- **Tody home screen:** rooms are shown as tiles (Kitchen, Bathroom, Laundry…) with a color indicator, where green "can wait" and red is overdue. — [Tody site](https://www.todyapp.com/)
- **Tody task rows:** rows read "Due in 8 days", "Due in 90 days", "Due today" or "5 days overdue". The to-do list is kept short and contains only what's due. — [Tody site](https://www.todyapp.com/)
- **Tody copy tone:** "Your head is not a chore list"; "You clean when things need it, not because it's Tuesday"; "Big chores feel impossible; small ones get done." — [Tody site](https://www.todyapp.com/)
- **Sweepy features:** room cleanliness tracking, task prioritization, and an auto-generated daily schedule. A reviewer describes "an entire room filled with green icons because it's clean." An "effort" system lets users spread about equal time per day. — [Sweepy App Store listing](https://apps.apple.com/us/app/id1498897320)
- **Sweepy reviews on overwhelm:** an ADHD reviewer says it works "in a way that doesn't overstimulate us and make us shut down completely." Another says "just breaking tasks down into smaller and more achievable actions made me want to do it each day" instead of being "so overwhelmed I'd either do nothing or marathon clean for hours." A third: "I no longer have to think about how my whole house needs cleaned because I know it's going to get done." — [Sweepy App Store listing](https://apps.apple.com/us/app/id1498897320)
- **Sweepy filter:** users can filter by difficulty and dirtiness to find a task that matches their energy. — [sweepy.com](https://sweepy.com/) (search summary)
- **Sweepy counterpoint:** one reviewer complained the app assigned yellow tasks while skipping red ones and wanted to clear red first. Users expect the most-due items to lead. — [Sweepy App Store](https://apps.apple.com/us/app/id1498897320) (search summary)
- **Things 3 Today:** Today has an optional "This Evening" section that keeps evening to-dos separate on the same screen. — [MacStories review](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/)
- **Things 3 Upcoming:** Upcoming lists "the next seven days" individually, then groups later items by week or month. — [MacStories review](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/)
- **Things 3 calm design:** the app is "dominated by white space" with "thoughtful splashes of color". A tapped task pops into a card while "the rest of the list fades into the background". Past events "turn grey in Today". — [MacStories review](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/)
- **Things 3 deadlines:** deadlines (hard due dates) are separate from start dates (which control when a task appears in Today). A separate Deadlines list shows them chronologically. — [Things support](https://culturedcode.com/things/support/articles/2803579/) (search summary)
- **Planta:** reminders cover watering, fertilizing, misting, repotting and cleaning. Watering timing uses 30+ parameters plus local weather. The homepage does not describe the Today view. — [getplanta.com](https://getplanta.com/)

### Inferences
- **Dueness bar per bundle:** a thin bar for how far through its interval each service bundle is (Tody-style). This maps directly to mileage or time intervals, but only where the interval and last service are recorded. Where history is missing, the item is plainly "Due" with no bar, which fits the rule against unknown-history labels.
- **Today vs Upcoming split:** the home screen shows only "Due now" items. "Coming up" is one tap away and bucketed by distance (next 1,000 mi, next 5,000 mi, later), mirroring Things' 7 days → weeks → months.
- **Area tiles instead of task rows** (Tody rooms ↔ car areas): "Under the hood", "Wheels & brakes", "Cabin", "Shop items". Each tile shows a count and one color state, and opens to tasks.
- Factual, guilt-free copy ("Due", "Past due by 2,000 mi") with no exclamation marks or alarm language.

### Gaps
- No verified details on Centriq, HomeZada, Thumbtack home care, Oply, pet-care apps, medication apps, Apple Health Highlights, or Mobbin screenshots (not reached within budget).
- No confirmed description of Tody's horizontal "dirt bar" visual (the site describes colored tiles). Planta's Today and snooze UI could not be verified from the homepage.

## 4. Grouping many small items into a few bundles, and showing "coming up" as a timeline

### Takeaway
Manufacturer-sanctioned bundling already exists. Honda's code string bundles a visit into one token, and Toyota's schedule groups by interval visit ("Service #1/#2/#3", or a mileage service). Chore apps bundle by place (room tiles). A layered approach fits both: one bundle per visit at the top level, grouped by area underneath.

### Cited Findings
- **Honda:** a code like "A3" stands for the whole set of work due at that oil change. — [Honda owner's manual](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3V02626IOM/enu/details/131237047-192706.html) (search summary)
- **Toyota:** the schedule calls for "Toyota Service #1, #2 or #3" depending on age or mileage. — [Toyota Canada](https://www.toyota.ca/en/owners/maintenance-schedule/) (search summary)
- **FIXD:** lists "the services due at each interval", which is interval-grouped. — [FIXD features](https://www.fixdapp.com/features) (search summary)
- **Tody:** groups tasks under room tiles with a single color state per room. — [Tody](https://www.todyapp.com/)
- **Things 3:** the time-bucketed Upcoming (7 days individually, then week or month groups) is a timeline precedent. — [MacStories](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/)

### Inferences
Proposed layout for the Garage home screen (inference, not sourced):
1. **Status line per car** (one row each, or a swipeable header):
   - Camry: "Due: 80,000-mile service".
   - CR-V: "Oil life 30 %" with the code if entered, or a prompt to enter Minder code / oil life.
   - Neutral color unless past due.
2. **One primary button:** "Start 80,000-mile service" or "Plan this visit".
3. **"Do now" list, at most about 5 rows,** grouped by area and collapsed:
   - "Under the hood: 4 quick checks"
   - "Tires & brakes: rotation + inspection"
   - "Shop items: 2" (tracked, not walked through)
   - Each row expands or navigates to its tasks.
4. **Single secondary link:** "Coming up" opens a mileage timeline (85,000 → 90,000 → later), each node a service bundle with its few tasks. Conditional and optional items live there or inside the bundle detail, never as separate home-screen counters.
5. **Planner:** replace the flat 45-row checklist with the same bundle → area → task hierarchy. Bundles are preselected with defaults, and tasks are checked by default inside the selected bundle.

### Gaps
- No case study found that measures the effect of visit-bundling against task lists on beginner comprehension.

## 5. Visual encodings: progress toward interval, remaining mileage, color plus label, avoiding red overload

### Takeaway
Use color sparingly and redundantly (always with a text label or shape). Keep red for genuinely past-due items. Avoid indicators where no action is needed. Show remaining distance or time as one plain number or a thin progress bar.

### Cited Findings
- **NN/g on indicators:** indicators add clutter and can distract, so use them sparingly. Before adding one, weigh how important the information is, how often it's used, whether users expect it, and what happens if they miss it. Passive notifications such as badges are easy to miss, so they are a poor fit for critical information. — [NN/g, Indicators, Validations, and Notifications](https://www.nngroup.com/articles/indicators-validations-notifications/)
- **NN/g on alert overload:** dashboards should direct attention to critical values rather than flash endless, unprioritized alerts. — [NN/g video, Alert Fatigue in User Interfaces](https://www.nngroup.com/videos/alert-fatigue-user-interfaces/) (search summary)
- **UX Collective:** putting everything in the red category invites alert fatigue. — [UX Collective, How to design to alert users without overwhelming them](https://uxdesign.cc/how-to-design-to-alert-users-without-overwhelming-them-4bb41feda9f0) (search summary)
- **Halo Lab:** proposes four tiers: act now / act soon / note for later / suppressed. — [Halo Lab, Alert fatigue in healthcare software](https://www.halo-lab.com/blog/alert-fatigue-in-healthcare) (search summary)
- **Carbon Design System:** advises against status indicators when no user action is needed, using plain text instead. — [Carbon status indicator pattern](https://carbondesignsystem.com/patterns/status-indicator-pattern) (search summary)
- **Dynatrace:** pair color with shape, not color alone. — [Dynatrace status and health](https://developer.dynatrace.com/design/patterns/status-and-health/) (search summary)
- **Visa design system:** avoid badges where they add visual noise. — [Visa badge usage](https://design.visa.com/components/badge/usage) (search summary)
- **Ford:** shows oil-life %, estimated distance and estimated date together in one Status block. This is a precedent for a single remaining-distance readout. — [Ford Canada support](https://www.ford.ca/support/how-tos/oil-change/oil-change-information/where-can-i-view-my-vehicles-oil-life-in-the-fordpass-app) (search summary)
- **CARFAX:** permanent red reminders for items months away is a documented user complaint. — [unitQ CARFAX](https://www.unitQ.com/unitq-scorecards/carfax/) (search summary)

### Inferences
- **Status palette:**
  - Past due: warning or red, with an icon and the words "Past due".
  - Due: accent color, with the word "Due".
  - Coming up: neutral grey text ("in 4,800 mi").
  - Done: subdued, with a check icon.
  - No colored chip for "Recommended", "Conditional" or "Optional". These move into detail views as plain text.
- **Progress bar only where the data supports it** (known last service and known interval):
  - Thin, one per bundle, labeled with the single nearest driver ("1,200 mi left").
  - For the CR-V, the bar is the owner-entered oil-life %, using the Minder's own 15 % / 5 % stages for color.
  - Never derived from mileage.
- **Remove counters** like "Do now (19)", "13 more" and "More: 3 coming up, 3 conditional". Counts on many sections act as badges, which NN/g and Visa caution against when they add noise. A single "Coming up" link is enough.

### Gaps
- No quantitative study found on progress bars versus numeric countdowns for maintenance comprehension.
- Mobbin screenshot analysis was not performed.
