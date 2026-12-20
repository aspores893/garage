# UI council report

Three members reviewed the app on dev against published research and the documented practice of mature design systems. Mara covered design systems and information architecture, Theo field-service task guidance, and Ines usability research and cognitive load. Each took fresh phone screenshots and argued in two rounds ([transcript](UI%20council%20transcript.md)). Each then built a page that marks up today's screens in red pen and shows their version in the round-3/4 mockup kit, using real photos and video frames.

- Mara: [systems.html](UI%20council/systems.html), full page [systems.png](UI%20council/systems.png)
- Theo: [field.html](UI%20council/field.html), full page [field.png](UI%20council/field.png)
- Ines: [research.html](UI%20council/research.html), full page [research.png](UI%20council/research.png)

Each recommendation links to its marked-up section and embeds the proposed screen. The mockups use the app's current blue, not the green still in mockups.css. The margin notes render in plain sans here because this machine has no handwriting font. Review tick counts and Prepare counts in the mockups come from synthetic visits, and the pages say so.

Single screens are mostly good. The friction is in the visit as a whole: mid-visit, the app counts the wrong thing, never says the drain bolt is out, and stops for paperwork while the car is on stands. Most fixes are already drawn in round-4 frames you approved (A2, B2, C4). Nothing here adds a gate, shop option, cost field, drawing or unknown-history label.

## Recommendations, ranked

The ranking combines the members' top-five votes, support and evidence strength. The first three were in all three top fives.

### 1. One honest visit header: the car's state, and one count for the whole visit

The header says "Oil change, Job 3 of 7" over a bar for that job, and the body adds "Step 1 of 7". The organizer interleaves jobs, so the next screen is "Job 4 of 7" with a 2-segment bar, and then it goes back to Job 3. The visit total appears only in the step list sheet. In Ines's 24-screen visit the drain bolt is out from screen 6 to 15, through the air filter, wheel removal and four tire checks, and nothing says so. Today: [today-a-eaf.png](UI%20council/research-assets/today-a-eaf.png), [airf.png](UI%20council/field-assets/airf.png). Marked up: [Ines I1](UI%20council/research.html#I1), [Theo 1](UI%20council/field.html#s1), [Theo 2](UI%20council/field.html#s2).

Change: the subtitle carries the car's state and any open condition: "On four stands, drain bolt out". It is derived from the organizer's state in `src/domain/visit-plan.ts`, and it only appears once the drain step has run. It is never a question or a banner. One 4 px line covers the visit, with "7 of 24" by the step-list icon. The job name moves to the small label above the title, as in B2. "Job x of y" and the per-job bar go. The Home Resume card gets the same state line plus "Last done".

Why: NN/g says wizards should show the steps and mark the current one. Baymard lists "a step count that changes partway through the flow" as a mistake. GOV.UK says to give a total only when it's reliable, and this one is exact. In survey research, indicators that slip backwards do harm (Villar et al., Conrad et al.). That evidence comes from questionnaires, so the council uses it only for "never goes backwards". Trafton et al. (2003) found that resuming goes better when people rehearse the state they left, not just the next goal. In Dismukes and Berman's NASA/FAA data, items that were "deferred and later forgotten" are a common checklist error. Effort: small, medium with Resume.

The header title is open: "Minder B1237" in Ines's mockup, "7 jobs" in Theo's. It follows the naming rule you pick under Disputed.

![Ines: visit header](UI%20council/research-assets/proposed-P1-header.png)
![Theo: visit header](UI%20council/field-assets/F1-header.png)
![Theo: Resume card](UI%20council/field-assets/F2-resume.png)

### 2. Next names the next screen, and no paperwork dialog at job ends

Every step button says "Next", so moving into another job looks like a mistake. At a job's end it says "Review" and opens a modal. On the Camry hood stop that modal is titled "Review inspect cooling system condition", an internal name. Its filled primary, "Resume job", sends you back into the finished job, and the real next action is a text link. It appears even when every row is already set. The code already builds "Next: Remove the engine air filter" as a screen-reader label (`session.tsx:393`). Today: [hoodrev.png](UI%20council/field-assets/hoodrev.png), [today-b-eafend.png](UI%20council/research-assets/today-b-eafend.png). Marked up: [Ines I2](UI%20council/research.html#I2), [Theo 3](UI%20council/field.html#s3).

Change: first, a two-line primary, "Next / Remove the engine air filter", as in B2. Second, no modal mid-visit. A job that ended with rows unset gets one quiet line above the bar ("Inverter coolant and brake fluid not inspected"). You still choose each job's outcome in the final Review before Finish, as accepted on Dec 18. Outcomes start blank there; preselecting Done was dropped, because reaching a screen is only viewing it. Mara's cheaper variant keeps an optional "Mark complete" row at the job's end instead (shown in Ines's mockup).

Why: NN/g: "Generic labels such as Next and Previous have weak information scent." Altmann and Trafton's memory-for-goals model says a suspended goal returns reliably only when something cues it. Carbon allows one primary per screen, and it must be the principal action. NN/g also finds that wizards turn "annoying and overly controlling" when used over and over. On the WHO surgical checklist, the end-of-procedure sign-out was attempted in only 8.8% of operations (Pickering 2013). Surgery is a long way from one person in a garage, so that is support only. Effort: small for the button, medium for the modal. The second part needs your yes (see Questions).

![Ines: named Next, no modal](UI%20council/research-assets/proposed-P2-next.png)
![Theo: job end on the hood stop](UI%20council/field-assets/F3-hood.png)

### 3. Review shows what you recorded instead of asking you to re-tick it

The Review list is seven identical "Review" links. Inside a job, each screen title is an empty checkbox, even after you ticked every line. Those boxes are a plain `useState` (`session.tsx:109`). They are never saved and never read. Today: [review.png](UI%20council/field-assets/review.png), [today-a-oilrev.png](UI%20council/research-assets/today-a-oilrev.png). Marked up: [Ines I3](UI%20council/research.html#I3), [Theo 4](UI%20council/field.html#s4).

Change: each job row shows read-only facts: "3.7 US qt 0W-20, drain bolt 30 ft-lbs, 2 photos" or "2 of 4 tires not inspected". Inside, each screen shows "3 of 3 ticked" or "Not ticked", and tapping it opens that screen. One catch: ticks are kept in the browser's local storage, so a review on another device would miss them unless they're saved with the visit. That is a small server change.

Why: GOV.UK's Check answers pattern summarizes what was entered and gives "a second chance to notice and correct errors". Fiori's wizard review is read-only as well. In Dismukes and Berman's data, "responded to challenge without looking" accounted for 36 of 194 checklist errors, and re-ticking habitual work invites it. Effort: small, medium if ticks are saved.

![Ines: Review with recorded ticks](UI%20council/research-assets/proposed-P3-review.png)
![Theo: Review rows with facts](UI%20council/field-assets/F4-review.png)

### 4. The finished visit record follows the C4 order you approved

Mara and Theo ranked this top five, and Ines merged hers into it. The Dec 15 record opens with a full-width "Edit service record" button, an empty Photos heading, and a corner grid that says "Not inspected" or "Not measured" eight times. The work actually done starts below the first screen. The bottom of the page calls the same record "View service record". Today: [today-m1-visit.png](UI%20council/systems-assets/today-m1-visit.png). Marked up: [Mara M1](UI%20council/systems.html#M1).

Change: the bar holds the title, date, miles, the PDF icon, and a menu with Edit and Remove. Below that come "3 done, 1 still due", then findings, Done, Still due, photos and Next due. Corners that weren't looked at collapse to "Tires not inspected. Pressure set to 33 psi front, 30 psi rear." Ines first put Done first, then conceded that C4 says findings first. Theo: check what "View service record" opens before merging it into Edit. If it's the record as originally saved, keep both entries.

Why: the Fiori object page and Salesforce's highlights panel both put key facts and actions in the header. GOV.UK's summary list shows each fact once. NN/g's inverted pyramid puts what matters first. This is design-system practice, not study, but C4 is already approved. Effort: medium.

![Mara: visit record](UI%20council/systems-assets/proposed-M1-visit-record.png)

### 5. Tools get one home

Theo and Ines ranked this top five, and Mara put her own proposal next in line. Today one drain pan has three states. Inventory says "×1". Settings > Garage equipment shows it, then a generic "Drain pan / Unchecked" among 18 "Unchecked" rows, with its own "Save equipment" button. Prepare ticks it too. "Unchecked" doesn't say whether the tool is missing or unverified. Prepare for seven jobs runs 2,287 px, and the ready tools bury the few that need you. LOCAL-STATUS says they should fold, so this may be a regression. Today: [today-m2-equipment.png](UI%20council/systems-assets/today-m2-equipment.png), [prep.png](UI%20council/field-assets/prep.png). Marked up: [Mara M2](UI%20council/systems.html#M2), [Theo 6](UI%20council/field.html#s6).

Change: Inventory > Tools becomes the only list. Each tool is either there or not, with "Check condition" where research flags it. Prepare's ticks save there on tap, and Settings loses the section. Prepare then leads with Check condition, Buy, and Not in garage, a plain list that never blocks Start. The ready tools and stocked parts fold into two rows that still show shelf and last used. Nothing about fitment is added.

Why: NN/g says categories need "a unique identity", and its consistency heuristic says the same thing shouldn't carry different words. Android's settings guidance keeps frequent actions with the feature they affect. NN/g's progressive disclosure work notes that whatever is shown first reads as important. Effort: medium. Prepare depends on Inventory.

![Mara: Inventory > Tools](UI%20council/systems-assets/proposed-M2a-inventory-tools.png)
![Mara: Prepare tools](UI%20council/systems-assets/proposed-M2b-prepare-tools.png)
![Theo: Prepare](UI%20council/field-assets/F6-prepare.png)

## Second batch: small, agreed by all three

6. Outcomes say what they do. "Skip job | Defer | Incomplete" are grey 14 px text, and `job-decisions.ts` stores all three as one state, which stays due ([today-b-modal.png](UI%20council/research-assets/today-b-modal.png), [Ines I4](UI%20council/research.html#I4)). Make them body-size rows with consequence lines: "Counts as done…" for Complete and "Stays due." for the rest. If #2 lands, every outcome is chosen here. Sources: NN/g on confirmation dialogs and your consequence-copy rule.

![Ines: outcomes](UI%20council/research-assets/proposed-P4-outcomes.png)

7. Checklist rings show state only. Ring colors cycle through seven hues by position (`step-aids.tsx`). Line 1 is always red, so a finished line 1 gets a red tick, and some undone lines are tinted green ([today-c-filter.png](UI%20council/research-assets/today-c-filter.png), [Ines I5](UI%20council/research.html#I5), [Theo 7](UI%20council/field.html#s7)). Use neutral rings that turn green when ticked, and tint only the playing line, as in B2. Sources: Carbon status indicators, Polaris colors. Mara asks first whether the rainbow was part of the "Soft design" you accepted.

![Ines: neutral rings](UI%20council/research-assets/proposed-P5-rings.png)

8. Remove the wheels gets one primary. "Mark as removed" and "Confirm all four removed" are both filled buttons ([wheels.png](UI%20council/field-assets/wheels.png), [Theo 5](UI%20council/field.html#s5)). Make the corner on the car outline the control, and the bar the only primary: "Removed 2 of 4", then "Next". Source: Carbon's one-primary rule. Ines thought the bar hid the outline; Mara showed that was a full-page screenshot artifact.

![Theo: tap the wheel](UI%20council/field-assets/F5-wheels.png)

9. Save says what's missing. In the check-in, Save stays grey after you pick a Minder code and gives no reason (`needs.tsx:338`; [today-e-checkin.png](UI%20council/research-assets/today-e-checkin.png), [Ines I8](UI%20council/research.html#I8)). Log work does the same. Keep Save enabled. Tapping it with the odometer empty focuses the field and shows "Enter the odometer reading." Source: GOV.UK's button guidance, which says to avoid disabled buttons.

![Ines: Save explains](UI%20council/research-assets/proposed-P8-save.png)

10. Photos sit in the video's frame. Switching to Photos makes the media about 150 px taller, and everything below jumps ([drainph.png](UI%20council/field-assets/drainph.png), [Theo 8](UI%20council/field.html#s8)). Use one frame for both modes. The switch stays above the media, where you moved it on Dec 14. This rests on your steady-height rule; web.dev's layout-shift research is weak support here.

![Theo: photos in the video frame](UI%20council/field-assets/F8-photos.png)

11. The empty Camry history becomes a start point. "No service history yet" appears twice, and the first thing under it is "Removed services (4)" ([today-m3-history-camry.png](UI%20council/systems-assets/today-m3-history-camry.png), [Mara M3](UI%20council/systems.html#M3)). Add a quiet "Add past service" row on Home, and a "Log past service" button in the History empty state. Both open the existing Log work sheet. Hide Trends until there's data and move removed services to the bottom. Never say "no record". Sources: Carbon and Shopify empty-state guidance (moderate).

![Mara: empty history](UI%20council/systems-assets/proposed-M3-history-empty.png)

12. Visit status in words. Home's amber and blue dots have no legend, and History shows none ([today-m4-home-crv.png](UI%20council/systems-assets/today-m4-home-crv.png), [Mara M4](UI%20council/systems.html#M4)). Write "52,027 mi, 1 still due" on Home and History, and use the same words in the record. Sources: Carbon, Atlassian.

![Mara: status in words](UI%20council/systems-assets/proposed-M4-home-status.png)

13. One word per thing. Library chips say "Under hood" where Plan says "Under the hood". Plan capitalizes mid-list. Labels drift from TERMINOLOGY.md ("Start service", "Resume service", "Review and finish"): "Cancel job" cancels a 19-job service, and "Prepare 27 tasks" leads to "Start 7 jobs" ([today-m5-plan-crv.png](UI%20council/systems-assets/today-m5-plan-crv.png), [Mara M5](UI%20council/systems.html#M5)). Brand names and part numbers stay as stored. Source: NN/g consistency.

![Mara: one name per thing](UI%20council/systems-assets/proposed-M5-plan-names.png)

Polish, small and moderately sourced. The Library gets area subheaders in Plan order with routine jobs first, and the duplicate "Replace engine coolant" is hidden with a display filter so old records still read ([M6](UI%20council/systems.html#M6)). History, Settings and Inventory get the same "CR-V ⌄" switch as Home, and Settings splits into "CR-V" and "Both cars" ([M7](UI%20council/systems.html#M7)). One disclosure control, the chevron row, replaces the browser ▶ triangles ([M8](UI%20council/systems.html#M8)).

![Mara: Library](UI%20council/systems-assets/proposed-M6-library-grouped.png)
![Mara: Settings](UI%20council/systems-assets/proposed-M7-settings-groups.png)
![Mara: disclosure](UI%20council/systems-assets/proposed-M8-history-disclosure.png)

## Disputed

The visit's name. CR-V Home shows the chip "B237 90%" over "Minder B1237 service", and Plan's heading says B237 over a "Resume Minder B1237 service" button. Mara would use the draft title everywhere and keep the remaining code in the chip. Ines would use the remaining code everywhere, per your rule that finished codes come off. Theo would take the stored code minus the finished jobs, the same logic as `remainingMinder`. For this draft, Ines's rule and Theo's both give B237. Your call.

What "Photos" means. A step has a "Photos 6" switch for reference photos, a "Photos" chip for your step-tagged photos, and the bar camera. Ines proposed removing the chip. Mara opposed: you accepted the step-tagged path on Dec 18, and it keeps photos tied to the part and its position. Ines narrowed the idea. Both paths stay, the chip becomes "Your photos 2", and the camera gets a badge. The evidence is weak, so this is polish ([I9](UI%20council/research.html#I9)).

![Ines: photos, narrowed](UI%20council/research-assets/proposed-P9-photos.png)

## Questions for you

Should the job-end dialog go (#2)? Outcomes would still be chosen per job in Review.

Should Skip, Defer and Incomplete merge into "Not done (stays due)"? They have the same effect today. Mara notes the stored word may matter to you in History.

Should the hood-stop verdict icons carry words? Today the X is also the Close icon, and the triangle is also the caution icon. NN/g's icon studies and Wiedenbeck (1999) favor labels for beginners, but you approved A2/A3 with icons only. The cheap options are to show the chosen word under the row, or a small label under each icon ([I6](UI%20council/research.html#I6)).

![Ines: verdict words](UI%20council/research-assets/proposed-P6-verdicts.png)

Do you want a "Before you drive" check? It would be built only from the final actions of steps you ran. Theo proposed it. Mara and Ines opposed it as a plan: it's unrequested, and Pickering's data shows end checks get skipped. The drain-bolt state line in #1 covers the main risk during the work.

Should video pause at the end of each line's chapter? Biard et al. (2018) found system-paced segments beat learner-paced video, but your rule says nothing happens automatically.

Should Quick reference get a labeled row on Home instead of sitting behind the search icon? That touches your C1 decision.

The top-right control says "Save and quit", while your Dec 7 note asked for an easy cancel there. Left alone, because you accepted the app on Dec 18.

## Strengths worth keeping

In the guided step, video leads and each line is a tappable chapter. Lines are numbered, one action each, with specs on the line. The camera is one tap away, and Back is always there. Save and resume works and names the next step. The step list groups screens by the car's state. On the hood stop, numbered marks on the real photo match numbered rows, and "Mark the rest Acceptable" is an explicit tap, so nothing passes because it was viewed. Readings start empty, with the last value shown underneath. Home has one card and one action, Log work defaults sensibly, and destructive actions stay quiet text.

## Also noticed

The Camry's Coming up still shows "Inspect engine air filter, If dusty roads", though you dropped regional items. Chapter times on Raise the car read 0:02, 0:23, 0:00. The Camry plan selects both inspecting and replacing the engine air filter.

## About the evidence

sap.com blocked fetches, so the Fiori claims rest on indexed text. Pickering 2013 comes from its abstract. A 2017 Salesforce blog and an ISO 3864 link were dropped. Nothing relies on Hick's law. Where an approved mockup answers a question, the council treated it as settled.

## Sources

Nielsen Norman Group: [Wizards](https://www.nngroup.com/articles/wizards/), [Progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/), [Consistency and standards](https://www.nngroup.com/articles/consistency-and-standards/), [Category names](https://www.nngroup.com/articles/category-names-suck/), [Visibility of system status](https://www.nngroup.com/articles/visibility-system-status/), [Inverted pyramid](https://www.nngroup.com/articles/inverted-pyramid/), [Confirmation dialogs](https://www.nngroup.com/articles/confirmation-dialog/), [User mistakes](https://www.nngroup.com/articles/user-mistakes/), [Icon usability](https://www.nngroup.com/articles/icon-usability/), [Icon text labels](https://www.nngroup.com/videos/icon-text-labels/), [Mobile navigation](https://www.nngroup.com/articles/find-navigation-mobile-even-hamburger/), [Defaults](https://www.nngroup.com/articles/the-power-of-defaults/)

GOV.UK Design System: [Question pages](https://design-system.service.gov.uk/patterns/question-pages/), [Check answers](https://design-system.service.gov.uk/patterns/check-answers/), [Button](https://design-system.service.gov.uk/components/button/), [Summary list](https://design-system.service.gov.uk/components/summary-list/), [Accordion](https://design-system.service.gov.uk/components/accordion/), [Details](https://design-system.service.gov.uk/components/details/)

Design systems: [Carbon button](https://carbondesignsystem.com/components/button/usage), [Carbon status indicators](https://carbondesignsystem.com/patterns/status-indicator-pattern/), [Carbon empty states](https://carbondesignsystem.com/patterns/empty-states-pattern/), [Polaris colors](https://polaris.shopify.com/design/colors), [Polaris empty state](https://polaris.shopify.com/components/layout-and-structure/empty-state), [Shopify App Home empty state](https://shopify.dev/docs/api/app-home/patterns/compositions/empty-state), [Atlassian lozenge](https://atlassian.design/components/lozenge/usage), [SAP Fiori object page](https://www.sap.com/design-system/fiori-design-web/v1-145/page-types/floorplans/object-page/usage), [Fiori object page header](https://www.sap.com/design-system/fiori-design-web/v1-145/discover/frameworks/sap-fiori-elements/object-page/object-page-header-sap-fiori-elements), [Fiori wizard](https://www.sap.com/design-system/fiori-design-web/v1-154/ui-elements/wizard/usage), [Salesforce compact layouts](https://trailhead.salesforce.com/content/learn/modules/lex_customization/lex_customization_compact_layouts), [Salesforce WorkStep](https://developer.salesforce.com/docs/atlas.en-us.field_service_dev.meta/field_service_dev/sforce_api_objects_workstep.htm), [Android settings](https://developer.android.com/design/ui/mobile/guides/patterns/settings), [Android layout and navigation](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns), [Material subheaders (M1)](https://m1.material.io/components/subheaders.html), [Material lists (M2)](https://m2.material.io/go/design-lists)

Research and practice: [Baymard, progress indicators](https://baymard.com/blog/progress-indicator-ui-ux), [Baymard, buttons](https://baymard.com/learn/button-design), [Villar, Callegaro and Yang, progress indicator meta-analysis](https://openaccess.city.ac.uk/id/eprint/14427/), [Conrad et al. 2010](https://www.rti.org/publication/impact-progress-indicators-task-completion), [Trafton et al. 2003](https://interruptions.net/literature/Trafton-IJHCS03.pdf), [Altmann and Trafton 2002](https://www.interruptions.net/literature/Altmann-CogSci02.pdf), [Dismukes and Berman 2008 (NASA/FAA)](https://www.faasafety.gov/files/notices/2008/Oct/Checklists_and_Monitoring_2.pdf), [WHO Surgical Safety Checklist manual](https://www.leapfroggroup.org/sites/default/files/Files/WHO_SafeSurgeryChecklistImplementationManual.pdf), [Pickering et al. 2013](https://pubmed.ncbi.nlm.nih.gov/24264792/), [Biard, Cojean and Jamet 2018](https://hal.archives-ouvertes.fr/hal-01783949), [Wiedenbeck 1999](https://scilit.com/publications/69a8ee4f1d6cf726a650945daf8a929a), [web.dev CLS](https://web.dev/articles/cls), [Smashing Magazine, disabled buttons](https://smashingmagazine.com/2021/08/frustrating-design-patterns-disabled-buttons/)
