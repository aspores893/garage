# Mobile UI layouts and information architecture of car maintenance / vehicle tracking apps

Research date: 2026-12-06. Method: about 25 web searches and fetches. Sources were official docs and sites, App Store listings (Google Play pages would not render), review aggregators and one competitor's comparison guide. Limits that shape these notes:
- I could not view screenshots (Mobbin, store screenshots, LubeLogger demo), so exact on-screen element order is documented only where docs or reviews state it in text.
- I found no Reddit threads with layout critiques for these apps; the search tools returned none.
- Exact tap counts are not published for any app. Form length is inferred from documented field lists.

## Per-app layouts: navigation, home, odometer, logging, reminders, history

### Takeaway
The personal trackers (LubeLogger, Drivvo, Simply Auto, Fuelio, aCar) share one IA: a garage or vehicle selector, then one vehicle's area containing a dashboard, record-type lists (fuel / service / expense / reminders) and a merged timeline. OEM and data-provider apps (CARFAX, myToyota, HondaLink, FIXD) lead with a "what's due" dashboard filled automatically from external data (service history, telematics, OBD), and logging your own work is secondary or clumsy. None of the researched apps offers guided DIY walkthroughs as a core feature. Carly and MECH AI put repair guides behind premium tiers.

### Cited Findings

**LubeLogger (self-hosted web app, closest analog)**
- It describes itself as a "Self-Hosted, Open-Source, Web-Based Vehicle Maintenance and Fuel Mileage Tracker." Public demo at demo.lubelogger.com, resetting every 20 minutes — [GitHub README](https://github.com/hargata/lubelog)
- Top level is a **Garage** of vehicle tiles; each shows metrics such as "last reported odometer." Core features: Dashboard, Planner, Vehicle Records, Fuel Tracker, Supplies, Reminders — [lubelogger.com](https://lubelogger.com/)
- You add a vehicle with the green "+" in the Garage tab (Year, Make, Model, License Plate, optional photo). You open a vehicle by clicking its tile. The vehicle identifier sits at the top right (top center on mobile), and on mobile "Edit Vehicle" is in a menu. To sort tiles, long-press on mobile and choose "Sort" (by year) — [LubeLogger docs: Vehicle Management](https://docs.lubelogger.com/Vehicles/Vehicle%20Management)
- Inside a vehicle are per-record-type tabs. The **Dashboard tab is the default and "the only tab that cannot be hidden"**, so the other tabs can be hidden. Dashboard widgets: Expenses By Type (top-left), Total Expenses By Month / Distance Traveled (top-center), Maintenance Report Generator (top-right), Reminders (bottom-left), Fuel Mileage By Month (bottom-center), Collaborators (bottom-right). A year dropdown filters the charts. A global search box is included — [LubeLogger docs: Dashboard](https://docs.lubelogger.com/Vehicles/Dashboard)
- Service, Repair and Upgrade are three separate tabs that "work the same way" and differ only in the kind of work stored (planned maintenance, unplanned fixes, enhancements) — [LubeLogger docs: Service Records](https://docs.lubelogger.com/Records/Service%20Records)
- **Service record fields:** Date, Odometer, Description, Cost, Notes, plus attachments ("invoices and receipts") — [lubelogger.com](https://lubelogger.com/). The add form also has a "Choose Supplies" link under Cost that deducts inventory and auto-fills cost, an "Add Reminder" switch that opens a pre-filled reminder dialog, an option to attach an existing recurring reminder (pushed forward on save), and record linking. The list view has a dropdown for search and column visibility, plus bulk edit and bulk move — [LubeLogger docs: Service Records](https://docs.lubelogger.com/Records/Service%20Records)
- **Reminders** can be by date, odometer or "whichever comes first," with four urgency tiers. Not Urgent: more than 30 days / 100 mi. Urgent: under 30 days / 100 mi. Very Urgent: under 7 days / 50 mi. Past Due. Thresholds are configurable. Urgency uses the highest odometer reading across the Odometer, Service, Repair, Upgrade and Fuel tabs. Recurring reminders refresh when a Service/Repair/Upgrade/Tax record is created or a Plan record is marked done. A manual refresh button appears only when an item is Very Urgent or Past Due. A "Shop Calendar" can postpone or mark done — [LubeLogger docs: Reminders](https://docs.lubelogger.com/Records/Reminders)
- The reminder list columns are Urgency, Metric, Due Distance, Description, Notes — [lubelogger.com](https://lubelogger.com/)
- **Odometer** has its own tab, so you can log a reading without creating any other record. It exists mainly to keep reminder urgency accurate. A "Recalculate Distance" bulk action fixes readings entered out of order. A GET/POST API lets OBD or GPS apps push readings, but no integration ships with it — [LubeLogger docs: Odometer](https://docs.lubelogger.com/Records/Odometer)
- The **Planner** is a kanban board with stages "such as Planned, Doing, Testing, and Done," grouped by type, priority and progress — [lubelogger.com](https://lubelogger.com/); [screenshots page](https://github.com/hargata/lubelog/blob/main/docs/screenshots.md)
- Reception: a handful of positive comments, with no detailed UI critique found. A Lemmy selfhosted commenter adopted it and liked it. Another wired reminders to ntfy through Node-RED — [Lemmy/deddit thread](https://deddit.petersanchez.com/g/selfhosted@lemmy.world/p/67dLN3Zb2bjf31T1JX-LubeLogger-SelfHosted-OpenSource-Unconventionall); [AlternativeTo](https://alternativeto.net/software/lubelogger/about/)

**Drivvo (personal expense / maintenance, iOS, Android, web)**
- iOS: 4.7 from 994 ratings. Google Play listing cited at 4.8 with 5M+ downloads — [App Store](https://apps.apple.com/us/app/drivvo-car-expense-tracker/id1206041425); [search summary of Play listing](https://play.google.com/store/apps/details?id=br.com.ctncardoso.ctncar&hl=en)
- Record types: Refueling (a scanner reads the odometer, pump display or receipt to fill fields), Expenses (tax, insurance, parking, tolls), Service (with receipts), Income, Routes/GPS, and Reminders by mileage or date. Reports cover cost per mile, monthly spend and mileage. History is a "revamped timeline with spending insights" plus a search that finds any record — [App Store](https://apps.apple.com/us/app/drivvo-car-expense-tracker/id1206041425)
- Fill-ups, expenses, services and reminders share **one timeline** with a summary per month. **The next due date is recalculated each time you log a service** — [Drivvo site, personal use](https://www.drivvo.com/en/personal-use/)
- Free for up to 2 active vehicles, with ads. Paid tiers remove ads and add receipts, export and more vehicles. The App Store lists many plan prices up to fleet tiers — [App Store](https://apps.apple.com/us/app/drivvo-car-expense-tracker/id1206041425); [GarageHub guide](https://getgaragehub.com/learn/guides/best-car-maintenance-apps/)

**Simply Auto (iOS and Android)**
- iOS: 4.1 from 876 ratings. Note: Apple ID 893278325, which some roundups label Drivvo, is actually Simply Auto by Mrigaen Kapadia. Features: fill-up, service, expense and trip logs; reminders by mileage or date; a dashboard of fuel-efficiency, monthly-cost and service-cost-per-km graphs; voice input for fill-ups; "Highly customizable screens." Gold ($9.99 one-time) removes ads and adds sync and web. Platinum adds unlimited vehicles and drivers — [App Store](https://apps.apple.com/app/id893278325)
- The iPhone app has not been updated since March 2022. Android was last updated Oct 2024 — [GarageHub guide](https://getgaragehub.com/learn/guides/best-car-maintenance-apps/)

**CARFAX Car Care (free, iOS and Android)**
- iOS: 4.8 from 130K ratings, version 5.11 (Nov 2026). Home is a "customized dashboard" showing when oil, tires, filters or inspections are due, plus estimated car value. Also has service alerts, repair cost estimates, shop ratings, recall alerts, mileage and fuel tracking, and a trade-in/buy marketplace. The 4.10 update redesigned **My Garage** to surface open recalls and overdue services. The 5.8 update added tire rotation and tread-life tracking. The app prompts users to confirm mileage — [App Store](https://apps.apple.com/us/app/carfax-car-care/id552472249)
- Service history is auto-populated from CARFAX records after you add a vehicle. Users praise this most — [search summary of CARFAX reviews](https://appgrooves.com/app/mycarfax-car-maintenance-and-service-history-by-carfax-inc/positive)
- It has a "Self Service" shop option for DIY records, but reviewers say DIY work is poorly supported (details in the reviews section) — [App Store](https://apps.apple.com/us/app/carfax-car-care/id552472249)
- Per a competitor's guide: no parts inventory, no work photos, no project tools; essentially a reminder and history app — [GarageHub guide](https://getgaragehub.com/learn/guides/best-car-maintenance-apps/)

**Fuelly / aCar / Fuelio / Road Trip MPG (fuel-first loggers)**
- Fuelly: free with ads. The iPhone app has not been updated since June 2024, and Android has no full app. Its main draw is comparing MPG with other owners of the same model on Fuelly.com — [GarageHub guide](https://getgaragehub.com/learn/guides/best-car-maintenance-apps/)
- aCar (Fuelly LLC, Android only, last updated Jan 2025, ads): logs part specifications alongside fill-ups, services and trips — [GarageHub guide](https://getgaragehub.com/learn/guides/best-car-maintenance-apps/). One user review says "Fuelly destroyed acar which was a great app" — [search summary via AppBrain](https://www.appbrain.com/app/acar-car-management-mileage/com.zonewalker.acar)
- Fuelio (Sygic): free, no ads, no account, data stays on the device. Maintenance reminders and non-fuel expense tracking need Pro ($4.99/mo or $17.99/yr) — [GarageHub guide](https://getgaragehub.com/learn/guides/best-car-maintenance-apps/)
- Road Trip MPG: iPhone only, $6.99 one-time. Multiple vehicles and maintenance tracking need the full version — [GarageHub guide](https://getgaragehub.com/learn/guides/best-car-maintenance-apps/). An older guide says it has no maintenance tracking, so the sources conflict; the 2026 guide is likely more current — [fuelmileagecalculator.com](https://fuelmileagecalculator.com/best-fuel-tracking-apps)

**AUTOsist (fleet)**
- 14-day trial, then $9.99–$249.99 plans. Features: inspections, work orders, parts inventory, fuel-card data, desktop portal. "Built and priced for fleet managers" — [GarageHub guide](https://getgaragehub.com/learn/guides/best-car-maintenance-apps/)

**OEM apps: myToyota / Toyota app, HondaLink / My Honda+**
- Toyota: service history and maintenance reminders appear after you add a vehicle. Vehicle health and alerts need an active Service Connect subscription. Service history stays empty until you book service through Toyota. The app's "Maintenance Made Simple" feature is dealer scheduling plus health tracking — [Toyota owners dashboard](https://www.toyota.com/owners/vehicle-dashboard/); [Toyota App Store listing](https://apps.apple.com/app/id1455685357)
- HondaLink (US): reviews are mixed to negative. Complaints: remote command failures, slow response, crashes, and one user saying "mileage and oil life are always way off from what the dash says." Another says oil life was removed in an update (unverified). Another calls in-app maintenance scheduling "useless to me." Some value the fuel and oil-life status — [HondaLink Play listing](https://play.google.com/store/apps/details?id=com.honda.hondalink.connect&hl=en); [justuseapp HondaLink reviews](https://justuseapp.com/en/app/750465030/hondalink/reviews)
- My Honda+ is a UK/EU app (4.0 from ~2.5K ratings) for newer models only, including the "latest CR-V," with remote features by subscription after 3 years. It is not the US 2021 CR-V's app — [My Honda+ UK App Store](https://apps.apple.com/gb/app/my-honda/id1499650147)
- The in-car Honda Maintenance Minder screen shows codes for items due at the next oil change plus oil-life percent. "Due soon" is 15–6%, "due now" 5–1% — [Honda owner's manual: To Use Maintenance Minder](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3D42525IOM/enu/details/131229047-12935.html)

**OBD apps: FIXD, Carly, Car Scanner, MECH AI**
- FIXD: the free tier reads codes, shows severity, clears the check-engine light, shows live data and sends maintenance reminders. Reviewers call its maintenance schedules detailed. The main complaints are about the business: Premium pre-selected at checkout, unexpected ~$99–110 charges, hard cancellation. One review calls the upgrade prompts aggressive and the app cluttered — [search summary: ConsumerAffairs](https://www.consumeraffairs.com/automotive/fixd.html); [Gearpuff review](https://gearpuff.com/reviews/fixd-obd2-scanner-review)
- FIXD Premium ($12.99/mo or $99.99/yr) gates issue forecasts, emissions pre-checks and the mechanic hotline. Carly needs its own scanner, and Premium adds full-module codes and repair guides. Car Scanner is "a diagnostics tool rather than a maintenance log." MECH AI's paid tiers add repair guides, diagrams and service history — [GarageHub guide](https://getgaragehub.com/learn/guides/best-car-maintenance-apps/)

### Inferences
- The common IA is **vehicle first, then record type**. LubeLogger's tab-per-record-type model (Service, Repair, Upgrade, Fuel, Odometer, Reminders, Planner, Supplies...) mirrors the database, not the owner's task. That is the trap the current Garage app's 45-item planner and 4 tabs resemble.
- Two features recur across the well-rated personal apps and fit Garage: a single merged timeline per vehicle (Drivvo), and automatically recalculating the next due item when work is logged (Drivvo, LubeLogger recurring reminders).
- LubeLogger's 4-tier urgency (Past Due / Very Urgent / Urgent / Not Urgent) shows a better split than one long "Do now" list. Show Past Due and Very Urgent as "do now" and fold the rest away.
- No researched app combines tracking with guided DIY walkthroughs as a free core feature. Garage's walkthrough integration is a differentiator, not a convention to copy.

### Gaps
- Exact screen element order for Drivvo, Simply Auto, Fuelio, CARFAX and the Toyota app (for example, whether vehicle switching is a toolbar dropdown or a drawer) could not be confirmed without screenshots. Mobbin/screenshot galleries were not reachable.
- Whether LubeLogger's vehicle tabs collapse into a menu on mobile is not documented in the pages fetched.
- No current, specific data on the US Toyota app's maintenance tab layout or on HondaLink's Minder display. Hum (Verizon) and Jiffy-style fleet apps returned no usable material.

## How apps handle switching between a small number of vehicles

### Takeaway
The documented patterns are a **garage grid of vehicle tiles** that you open into a vehicle-scoped area (LubeLogger, CARFAX "My Garage"). Personal loggers also cap free use at two vehicles (Drivvo), which shows two cars is the normal personal case. Reviewers care about vehicle **order** (most-driven first), which suggests switching friction is real even with few vehicles.

### Cited Findings
- LubeLogger: Garage tiles → click a tile to open the vehicle; the vehicle identifier appears at the top of the vehicle page; long-press a tile to sort (by year) — [LubeLogger docs: Vehicle Management](https://docs.lubelogger.com/Vehicles/Vehicle%20Management)
- CARFAX: "My Garage" holds multiple vehicles. Its 4.10 redesign surfaces open recalls and overdue services per vehicle at garage level — [App Store](https://apps.apple.com/us/app/carfax-car-care/id552472249)
- CARFAX reviewers complain that the ability to reorder vehicles in My Garage was removed. One user orders cars by how often each is driven — [search summary of App Store reviews](https://apps.apple.com/us/app/carfax-car-care/id552472249?see-all=reviews); one reviewer tracking seven vehicles asked for changeable garage order — [App Store](https://apps.apple.com/us/app/carfax-car-care/id552472249)
- Drivvo free tier: up to 2 active vehicles — [Drivvo site](https://www.drivvo.com/en/personal-use/); Simply Auto puts unlimited vehicles behind Platinum — [App Store](https://apps.apple.com/app/id893278325)
- A Simply Auto reviewer: "it would be simpler to tap on each car or each driver and enter all the data needed" in one place, in a review titled "Useful but needs streamlining" — [App Store](https://apps.apple.com/app/id893278325)

### Inferences
- With exactly two vehicles, a full garage grid adds a navigation level. A two-segment toggle or header chip on the home screen, showing each car's most urgent item, gives the CARFAX garage-level "overdue" signal without an extra screen. The Simply Auto reviewer's wish to "tap on each car ... and enter all the data" supports per-car entry from one place.
- Showing both cars' status at once (as CARFAX's redesigned garage does with overdue and recall flags) lets the owner see which car needs attention before switching.

### Gaps
- No source documented swipe-between-vehicles or header-dropdown switching in Drivvo, Fuelio or Simply Auto, though such patterns may exist.

## How fast is "log a service" (taps / fields)?

### Takeaway
Minimal documented forms are about 5 core fields: Date, Odometer, Description/Type, Cost, Notes, with attachments optional (LubeLogger). Fast entry comes from scanning or auto-fill (Drivvo's odometer/receipt scanner, Simply Auto's voice input, LubeLogger's supplies auto-filling cost and pre-filled reminder dialog, GarageHub's AI entry from receipts). Slow entry comes from forced map or address search and restrictive type lists.

### Cited Findings
- LubeLogger service record: Date, Odometer, Description, Cost, Notes plus attachments — [lubelogger.com](https://lubelogger.com/). Optional extras on the same form: Choose Supplies (auto-fills cost), an Add Reminder toggle (pre-filled dialog), attaching a recurring reminder, record links — [LubeLogger docs: Service Records](https://docs.lubelogger.com/Records/Service%20Records)
- LubeLogger uses the highest odometer across all record tabs as current mileage, so any record with an odometer updates reminder urgency. No separate odometer entry is needed when logging work — [LubeLogger docs: Reminders](https://docs.lubelogger.com/Records/Reminders)
- Drivvo: a scanner reads the odometer, pump display or receipt to fill in fields — [App Store](https://apps.apple.com/us/app/drivvo-car-expense-tracker/id1206041425)
- Drivvo complaint: when creating a route, expense or service "you must search with the map, which is not always accurate." The developer says address entry has since improved — [App Store](https://apps.apple.com/us/app/drivvo-car-expense-tracker/id1206041425)
- Drivvo complaint: "the service type list is limited and can't be extended" — [App Store](https://apps.apple.com/us/app/drivvo-car-expense-tracker/id1206041425)
- Simply Auto: voice input for fill-up values — [App Store](https://apps.apple.com/app/id893278325)
- GarageHub (competitor, self-reported): its AI assistant drafts a service entry from a described job, a receipt photo or a forwarded invoice — [GarageHub guide](https://getgaragehub.com/learn/guides/best-car-maintenance-apps/)
- CARFAX: logging a DIY oil change still left "Start Tracking" displayed. The shop field "defaults back to Self Service." One user couldn't set their own mechanic as the shop and put it in notes — [App Store](https://apps.apple.com/us/app/carfax-car-care/id552472249)
- Drivvo reviewer praise: "have all the information needed in a matter of click" — [App Store](https://apps.apple.com/us/app/drivvo-car-expense-tracker/id1206041425)

### Inferences
- A Garage "Log work" form can match LubeLogger's 5 fields. Date defaults to today, odometer defaults to the last confirmed reading, and the operation is chosen from the due list (multi-select) rather than typed. That cuts typing to cost and notes, both optional. Logged operations should advance their own next-due item automatically, as Drivvo and LubeLogger do, with no separate "mark done" step.
- Since Garage already treats photos as a payoff, a "take photo" action on the log form is cheap and fits the owner's stated value. Scan-to-fill (Drivvo) shows camera-first entry works on mobile.

### Gaps
- No published tap-count measurements for any app. LubeLogger's date/odometer defaults are not documented in the pages fetched.

## What users praise and complain about (layout, clutter, ease)

### Takeaway
Praise goes to **automatic data** (CARFAX auto-populated history, a dashboard of what's due), **quick access** and **easy import**. Complaints go to **ads and upsells** (Drivvo, FIXD), **tiny fonts and abbreviated timelines** (Drivvo), **nagging prompts** (CARFAX weekly mileage confirmation), **DIY work treated as second-class** (CARFAX), **inaccurate synced data** (HondaLink oil life and mileage), and **un-intuitive, non-streamlined entry** (Simply Auto).

### Cited Findings
- Drivvo: "The font is TINY and the ads are HUGE and frequently take over your entire screen." Also: "When viewing the timeline, it abbreviates everything so you can't see the full list of things serviced" — [App Store](https://apps.apple.com/us/app/drivvo-car-expense-tracker/id1206041425)
- Drivvo praise: "Easy to use, fully-featured, and great support"; easy import of old data; iPad and web reports — [App Store](https://apps.apple.com/us/app/drivvo-car-expense-tracker/id1206041425)
- Simply Auto: "I wish this software was a bit more intuitive"; "There are a few moments that I feel the UI could stand some tweaking." The developer replied that most requested features already exist on the Log screen and Dashboard, which points to discoverability problems — [App Store](https://apps.apple.com/app/id893278325)
- CARFAX: "I don't like the new 'confirm mileage' that seems to want confirmation weekly"; rotation intervals too coarse; wants garage order changeable — [App Store](https://apps.apple.com/us/app/carfax-car-care/id552472249)
- CARFAX: "if you do it yourself it does not get counted"; "they force you to go to shops that they approve of" (2019 review); a self-service record the user didn't create couldn't be deleted — [App Store](https://apps.apple.com/us/app/carfax-car-care/id552472249)
- CARFAX: the layout is called clean and "very intuitive" by one reviewer, while another says the idea and layout are good but "not really designed for the DIY person." Other complaints: no data export, no web access, the app changing user-entered tire mileage, and mileage display truncation — [search summary of reviews: justuseapp](https://justuseapp.com/en/app/552472249/carfax-car-care/reviews); [AppGrooves](https://appgrooves.com/app/mycarfax-car-maintenance-and-service-history-by-carfax-inc)
- CARFAX praise: automatic population of service and registration history; a dashboard showing when oil, tires, filters and inspections are due — [AppGrooves positive reviews](https://appgrooves.com/app/mycarfax-car-maintenance-and-service-history-by-carfax-inc/positive)
- HondaLink: "mileage and oil life are always way off from what the dash says" — [HondaLink Play listing](https://play.google.com/store/apps/details?id=com.honda.hondalink.connect&hl=en)
- FIXD: aggressive upgrade prompts and a cluttered app; billing and cancellation complaints — [Gearpuff review](https://gearpuff.com/reviews/fixd-obd2-scanner-review); [ConsumerAffairs](https://www.consumeraffairs.com/automotive/fixd.html)
- Honda owner forum advice: resetting the oil life monitor early can throw off reminders. Members recommend tracking a mileage schedule alongside the Minder (forum post about 6 years old) — [Piloteers forum](https://www.piloteers.org/threads/maintenance-minder.167746/)

### Inferences
- Garage's private, ad-free, no-account model already avoids the top complaint category.
- "Confirm odometer" is central to Garage's journey, but CARFAX shows that a recurring confirmation nag annoys users. Ask for the odometer only when starting a plan or a log, prefilled with the last reading, and never on a timer.
- Drivvo's "abbreviates everything" complaint is a warning for history rows. A history entry with several operations should show the operation names (wrapped or expandable), not a truncated summary.
- CARFAX's DIY friction confirms that DIY and shop records must be equal citizens. Garage's rule that manual, shop and unguided records all update recommendations matches what users want.
- HondaLink's mismatch with the dash supports Garage's approach of having the owner read the Minder code and oil life off the dash, not deriving it.

### Gaps
- Reddit (r/cars, r/MechanicAdvice, r/selfhosted) threads with layout-specific critiques were not returned by search. Most App Store reviews visible on listing pages are 2019–2021 for CARFAX, so may predate redesigns.

## Which patterns transfer to a 2-vehicle personal app, and which are fleet/commercial bloat

### Takeaway
Transfer: a due-first dashboard (CARFAX), a merged per-vehicle timeline (Drivvo), auto-advancing reminders on log (Drivvo, LubeLogger), a 5-field log form with smart defaults (LubeLogger), urgency tiers that limit the "now" list (LubeLogger), an odometer reading captured as part of any record (LubeLogger), and photo/receipt attachments. Bloat for this owner: fleet work orders and inspections (AUTOsist), collaborators and token sign-up (LubeLogger), income, trips, GPS, installments and freight (Drivvo), fuel-economy dashboards and community MPG (Fuelly, Simply Auto), shop marketplaces and trade-in (CARFAX), OBD diagnostics upsells (FIXD, Carly), and a kanban planner with "Testing" stages (LubeLogger).

### Cited Findings
- AUTOsist: inspections, work orders, parts inventory, fuel cards; "built and priced for fleet managers" — [GarageHub guide](https://getgaragehub.com/learn/guides/best-car-maintenance-apps/)
- LubeLogger: Collaborators widget on the dashboard, admin token registration, kanban Planner (Planned / Doing / Testing / Done), Supplies inventory, Service/Repair/Upgrade split into three identical tabs — [Dashboard docs](https://docs.lubelogger.com/Vehicles/Dashboard); [screenshots page](https://github.com/hargata/lubelog/blob/main/docs/screenshots.md); [lubelogger.com](https://lubelogger.com/); [Service Records docs](https://docs.lubelogger.com/Records/Service%20Records)
- Drivvo: income, freight, installment payments, GPS routes with hard-braking detection, hour meters, fleet product — [App Store](https://apps.apple.com/us/app/drivvo-car-expense-tracker/id1206041425)
- CARFAX: estimated value, trade-in/buy marketplace, shop ratings, repair cost estimates alongside the due dashboard — [App Store](https://apps.apple.com/us/app/carfax-car-care/id552472249)
- Drivvo recalculates the next due date on each service logged — [Drivvo site](https://www.drivvo.com/en/personal-use/)
- LubeLogger reminders: "whichever comes first" date/mileage, 4 urgency tiers, refreshed by logging records — [Reminders docs](https://docs.lubelogger.com/Records/Reminders)

### Inferences
- Garage already has a Supplies/inventory concept. LubeLogger's model of linking supplies on the log form, which deducts stock and fills cost, is a reasonable pattern if kept optional and hidden by default.
- LubeLogger's Service/Repair/Upgrade split is unnecessary for a scheduled-maintenance scope. One "Log work" entry with operation chips is simpler.
- LubeLogger's tab per record type (Odometer as its own tab) is a desktop-admin pattern. For Garage, odometer belongs inline in the journey's first step and on the home header, not as a nav destination.
- A suggested IA for Garage, synthesized from the patterns above (not sourced from any single app):
  - Home is scoped to the selected car (two-segment switch with a status dot per car).
  - Odometer chip with last-confirmed date (tap to update). For the CR-V, a Minder code / oil-life chip.
  - One primary action ("Start: oil change + rotation", or "Plan service").
  - A "Do now" list capped to Past Due / Very Urgent equivalents (about 3–5 items).
  - "Coming up" collapsed behind one tap.
  - A merged history timeline one tab away.
  - The library reachable from each item rather than as a primary destination.
- A flat ~45-item checkbox planner is the opposite of every well-reviewed pattern found. No researched app presents the whole schedule as a checklist. They present due items, with the full schedule as reference.

### Gaps
- No usability studies or quantitative data comparing these IA patterns. The recommendations above are synthesized inferences, not measured results.
- GarageHub's comparison guide is published by a competitor that ranks itself. Its third-party facts (pricing, update dates) appear consistent with App Store listings, but its framing should be treated with caution.
