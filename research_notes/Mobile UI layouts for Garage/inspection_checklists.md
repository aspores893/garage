# Mobile UI patterns of field inspection and checklist apps

Scope: how leading inspection, DVIR, dealership digital-vehicle-inspection (DVI/MPI) and tire tools lay out item checks, rapid result entry, numeric readings, photos and notes, spatial selection, progress, "not inspected" handling and the summary report. The goal is to inform a beginner-friendly, mobile-first redesign of Garage inspections (four tire corners, brakes, wheel area, fluids, lights, wipers, 12V battery).

Method note: 18 tool calls (searches and help-doc fetches). Several vendor help centers blocked automated fetches (Samsara KB returned 403). SafetyCulture's help center now redirects to "Mitti Help Center", which describes itself as "by SafetyCulture". Many findings come from vendor help docs, which are primary for UI behavior. Vendor marketing claims are labeled as such. No screenshots were inspected, so pixel-level layout claims (button sizes, exact colors) are mostly gaps.

## 1. SafetyCulture (iAuditor): question cards, response chips, per-item media, notes and actions, progress, summary

### Takeaway
SafetyCulture's model is a question with a reusable response set. Each response can be flagged, and notes, media and actions attach to individual answers. The mobile app captures data and the web app handles administration and analytics. A per-question "History / Flagged items" button shows earlier answers at the same site, which is a strong pattern for comparing against last time.

### Cited Findings
- For most response types, the inspector can also add notes, upload media (images, videos or PDFs) and create actions on the same item. In the mobile app, photos and videos can be taken directly. — [SafetyCulture public sample inspection](https://public-library.safetyculture.io/products/safetyculture-sample-inspection-kbyorsy6lwo501d0)
- Failed responses can automatically create assigned actions with due dates (vendor marketing). — [SafetyCulture inspection reporting app](https://safetyculture.com/lp/inspection-reporting-app)
- The app totals scores and pass/fail checks automatically, and alerts can be set for questions answered "Fail". — [Connecteam review of SafetyCulture](https://connecteam.com/reviews/safetyculture/)
- "Flagged" status is set per response in a custom response set (for example, "No" or "At risk"). The question's "Flagged responses" box must also be checked for the flag to apply. Changing a set updates every question that uses it. — [SafetyCulture help 000092 (search snippet)](https://help.safetyculture.com/en-US/000092); [help.safetyculture.com/000029](https://help.safetyculture.com/000029)
- On mobile, each multiple-choice question has a "History" button showing answers from earlier completed inspections of the same template and site. If any of those answers were flagged, the button reads "Flagged items". Each historical entry shows the selected answer, whether it was flagged, and the notes and media from that time. Tapping an entry opens that past inspection's report. History is not available in repeat sections. — [Mitti (by SafetyCulture) Help Center 000092](https://help.mitti.com/en-US/000092)
- Multiple-choice scoring gives each response in a custom set a numeric value. Older SafetyCulture guidance suggests valuing neutral or N/A answers so they do not affect the score. That guidance may be outdated. — [SafetyCulture help/blog via search](https://blog.safetyculture.com/?p=7489)
- The mobile app is the data-capture front end. Full administration and analytics are only in the web portal. — [UK G-Cloud listing](https://www.applytosupply.digitalmarketplace.service.gov.uk/g-cloud/services/424747490562129)
- Offline capture of photos, measurements and notes is supported (vendor). — [SafetyCulture iAuditor page](https://safetyculture.com/iAuditor)

### Inferences
- The transferable pattern is a reusable result scale (for example, OK / Attention / Replace / Not inspected) defined once. The "flag" is a property of the result, not a separate field, so the summary can collect flagged items automatically.
- The "History / Flagged items" button maps well to Garage's goal of showing earlier owner photos next to the reference photo. Each check could show "last time: 6/32, photo" inline, which takes no effort and helps a beginner judge change.
- From general product knowledge (not verified in fetched sources this session): SafetyCulture shows each question as a card with full-width colored response buttons (for example, Yes green / No red / N/A grey). Notes, media and actions sit as small icon links under the buttons. Section headers show answered counts, a progress percentage sits at the top, and a "Complete" button at the end opens the report. Verify against current screenshots before relying on it.

### Gaps
- Could not fetch the current SafetyCulture/Mitti articles on multiple-choice response buttons, required questions or the completion screen (old URL 404 after redirect). The exact button layout, colors and progress UI are unverified from primary sources.
- How N/A and unanswered questions are scored in current versions: no authoritative current source found.

## 2. Fulcrum, GoCanvas, Lumiform, Jotform, Fluix: notable patterns

### Takeaway
Little concrete, current, citable UI detail surfaced for these products. What did surface is evidence attached per item, offline capture, checklists that adapt to the selected asset, and pass/fail criteria enforced by templates.

### Cited Findings
- Fulcrum: inspection templates enforce consistent pass/fail criteria and records keep a change history. Mobile workflows adjust to context, so the checklist reflects the attributes of the asset being worked on. — [Fulcrum blog: how mobile workflows make inspections better](https://www.fulcrumapp.com/blog/how-mobile-workflows-make-inspections-better/)
- Lumiform: a reviewer notes that photo evidence attaches directly to each finding, next to its checklist item. — [Slashdot Fulcrum vs Lumiform](https://slashdot.org/software/comparison/Fulcrum-vs-Lumiform/)
- GoCanvas: positioned for mobile-first inspection forms with offline capture and evidence attachment (aggregator description). — [wifitalents list](https://wifitalents.com/best/inspection-tracking-software/)
- One-tap pass/fail buttons designed for one-handed use are described as a mobile inspection best practice (competitor marketing, Alpha Software). — [Alpha Software blog](https://www.alphasoftware.com/blog/field-inspection-checklist-template-structure-pdfs-digital-options)
- Jotform offers "Vehicle Damage Inspection" and "Digital Vehicle Inspection" app templates (exist; UI details not retrieved). — [Jotform vehicle damage inspection app](https://www.jotform.com/app-templates/vehicle-damage-inspection-app); [Jotform digital vehicle inspection app](https://www.jotform.com/app-templates/digital-vehicle-inspection-app)

### Inferences
- "Checklist adapts to the asset" (Fulcrum) supports Garage showing only the checks that apply to the selected vehicle and corner, rather than a generic grid.

### Gaps
- No primary help-doc detail was found for GoCanvas, Lumiform, Jotform mobile or Fluix on one-question-per-screen layouts versus scrolling lists, swipe gestures, or progress indicators. Searches returned only aggregator and review listings. Fluix was not covered at all.

## 3. Fleet DVIR apps (Samsara, Motive, Whip Around, Fleetio Go, Verizon Connect): pre-trip flow, vehicle diagrams, defects with photos

### Takeaway
DVIR apps are list-driven, not diagram-driven. The driver steps through items with Pass/Fail (Fleetio uses Previous/Next), or picks defects from a list (Motive), attaches photos and comments, signs and submits. The strongest shared pattern is defect continuity: open defects carry forward and are shown on the next inspection, where the driver or mechanic confirms resolution. Fleetio's submit flow blocks submission until required items are done and lists the missing ones.

### Cited Findings
- **Fleetio Go item flow:** each item shows a "Required" label above the name when mandatory, an instructions link if present, and Comment and Photo icons that show a count once content is added. Navigation uses "Previous" and "Next". Non-required items can be skipped. Results are entered with "Pass" or "Fail" buttons, which the form can relabel (for example, Yes/No). — [Fleetio: Submit Inspections in Fleetio Go](https://help.fleetio.com/en_US/submit-inspections-in-fleetio-go)
- **Fleetio meter entry:** the vehicle's current odometer is shown under the input. The app warns if the entry is lower than the current reading or higher than expected daily usage. Some meter items require a verification photo taken live. — [Fleetio: Submit Inspections in Fleetio Go](https://help.fleetio.com/en_US/submit-inspections-in-fleetio-go)
- **Fleetio required photos:** required photos must be taken with the camera, not chosen from the library. Admins can enable an N/A response and require a photo or comment on Pass and/or Fail. Required items can't be skipped; "you have to pass or fail it." — [Fleetio: Inspection Forms](https://help.fleetio.com/en_US/inspections-forms); [Fleetio: Attachments in Fleetio Go](https://help.fleetio.com/en_US/attachments-photos-documents-and-comments-in-fleetio-go)
- **Fleetio submit and review:** "Submit" is in the upper right. If required items are incomplete, an alert lists them with "Close" or "View List". Otherwise a summary appears with "Cancel" or "Submit". The signature step offers "Use My Signature", or "Sign" with a "Save as My Signature" toggle. In-progress inspections can be resumed from the Home screen with "Resume", and the index shows the current step. — [Fleetio: Submit Inspections in Fleetio Go](https://help.fleetio.com/en_US/submit-inspections-in-fleetio-go)
- **Fleetio failures and continuity:** a failed item can create an Issue, named from the item's comment if there is one, otherwise from the item name. On the next inspection the item is flagged as having an open Issue, and passing it does not resolve the Issue. Resolved Issues are reviewed with "Reject" or "Confirm" before "Sign to Continue". — [Fleetio: Submit Inspections](https://help.fleetio.com/en_US/submit-inspections-in-fleetio-go); [Fleetio: Inspections – Item Failures](https://help.fleetio.com/en_US/inspections-item-failures)
- **Samsara:** unresolved defects automatically carry over to the next DVIR for the same vehicle. In DVIR 2.0 the driver sees "Previous Defects", inspects each one and selects it to resolve, or leaves it deselected if still unresolved. Mechanics mark defects resolved and add a mechanic note, and the mechanic signature appears once all defects are resolved. — [Samsara KB 115000771767 (snippet)](https://kb.samsara.com/hc/en-us/articles/115000771767); [Samsara: Resolve an Unsafe DVIR for Mechanics](https://samsara1675703105.zendesk.com/hc/en-us/articles/20341133252621-Resolve-an-Unsafe-DVIR-for-Mechanics); [Samsara DVIR 2.0 (snippet; page returned 403)](https://kb.samsara.com/hc/en-us/articles/40227269615629-DVIR-2-0)
- **Motive:** drivers "select defects from a list", attach photos for context and sign. Maintenance marks defects "Corrected" or "Need not be corrected", and the driver sees those updates. — [Motive blog: electronic DVIRs](https://gomotive.com/blog/electronic-dvirs-with-motive/); [Motive Help: Conducting Inspections](https://helpcenter.gomotive.com/hc/en-us/articles/6189093347229)
- **Whip Around:** defects are captured during the inspection, assigned and tracked to completion. Marketing describes AI photo analysis for dents, leaks and rust, and mandatory timestamped, GPS-tagged photos. — [Whip Around pre-trip inspections](https://whiparound.com/pre-trip-inspections/); [Whip Around driver page](https://whiparound.com/driver)
- **Vehicle diagram tap-to-mark (outside the DVIR leaders):** Super Dispatch's Driver App lets the inspector pick a damage type and tap the spot on a photo or vehicle diagram. A marker with the type's letters appears (seven types: MS, S, BR, CH, CR, D, F). The screen is landscape, with types on the left and photos on the right. The summary "Damages" section shows a vehicle diagram with every marker, related photos and a count per type, for example "Broken (3)". The app warns when required photos are missing. — [Super Dispatch: Marking Damage in the Driver App](https://support.superdispatch.com/hc/en-us/articles/36325528802835-Marking-Damage-In-the-Driver-App)
- ARI Auto Repair marks damage by tapping the damaged section of a vehicle picture, with templates for sedan, SUV, pickup, motorcycle and trailer. PurCo PurInspect offers interactive diagrams to pinpoint damage and attach images and video. — [ARI detailed vehicle inspections](https://intercom.help/ari_auto_repair/en/articles/7959070-detailed-vehicle-inspections); [PurCo PurInspect App Store](https://apps.apple.com/us/app/id1610157502)

### Inferences
- Professional DVIRs keep the diagram for locating damage, not for navigating checks. Garage's four-corner diagram is useful for choosing the corner (as TireBuddy does, below). It should not have to hold sub-tabs and dropdowns. A natural split is: tap the corner, then a short linear sequence of checks for that corner.
- Fleetio's Previous/Next with skippable non-required items, plus a submit-time list of what's unanswered, fits Garage's rule that skipped checks are recorded as not inspected. Garage can be friendlier: show the list of unchecked items as "Not inspected" on the review screen instead of blocking.
- Defect carry-forward (Samsara, Fleetio) maps to Garage's "deferred/skipped required work stays due". Show the previous finding at the top of the same check next time.
- Fleetio's meter entry pattern (show last reading under the input, warn on implausible values) applies directly to odometer confirmation and to tread or pressure readings.

### Gaps
- Verizon Connect Reveal Field app DVIR UI was not researched (no results surfaced).
- Whether Whip Around, Samsara or Motive offer a tap-to-mark vehicle diagram: no source confirms it. Searches found list-based defects only.
- The exact Samsara DVIR 2.0 screens could not be read (403).

## 4. Dealership and shop digital vehicle inspections (MPI/DVI) and customer-facing reports

### Takeaway
The industry convention for non-experts is a three-level traffic light per item, with plain-language labels and photo or video evidence attached to the item. Labels are typically green "Checked OK / Okay", yellow "May need future attention / Service soon", red "Requires immediate attention / Service now". Customer reports group or filter to yellow and red items for decisions, and some systems refuse to send a report until every item has a color.

### Cited Findings
- **Tekmetric:** green/yellow/red ranks urgency. Red needs immediate action, yellow can wait until the next visit, green needs no action. Technicians attach photos and videos, and declined work is saved for follow-up. A vendor blog recommends six to eight photos or videos per inspection (vendor claim linked to higher repair-order value). — [Tekmetric: Digital Vehicle Inspection](https://tekmetric.com/feature/digital-vehicle-inspection); [Tekmetric: 7 features of DVIs](https://www.tekmetric.com/post/7-features-dvis); [Tekmetric DVI guide](https://www.tekmetric.com/post/digital-vehicle-inspection-guide)
- **Solera (AutoPoint / Service Inspection):** the customer report lists each component with a green/yellow/red status, plain-language notes, embedded photos and videos, and pricing for recommended work. The product page frames these as good (green), needs attention (yellow) and requires urgent service (red). — [Solera Service Inspection](https://www.dealer.solera.com/products/service-suite/inspection); [Solera AutoPoint MultiPoint](https://www.dealer.solera.com/products/autopoint/multipoint)
- **Kimoby labels:** "Green – Checked OK; Yellow – May need future attention; Red – Requires immediate attention". — [Kimoby: multi-point inspections](https://help.kimoby.com/multi-point-inspections)
- **ALLDATA labels:** "Green – Okay", "Yellow – Service Soon", "Red – Service Now". — [ALLDATA: Completing an Inspection](https://www.alldata.com/ca/en/support/inspections/article/completing-inspection)
- **Shopmonkey:** "Needs Attention" is a yellow exclamation mark that sits between passed and failed. — [Shopmonkey support](https://support.shopmonkey.io/hc/en-us/articles/38743049848852); [Shopmonkey Vehicle Inspections Detail Report](https://support.shopmonkey.io/hc/en-us/articles/44632017228948-Vehicle-Inspections-Detail-Report)
- **Workshop Software:** only yellow and red items are shown to the customer for approval. Emailing the inspection report requires every green/yellow/red item to be filled in. — [Workshop Software: inspection email and finalization rules](https://knowledgebase.workshopsoftware.com/how-inspection-email-and-finalization-rules-work)
- **AutoServe1:** sends photos and videos to customers by text or email. An inspection counts as completed only after the technician clicks "Finish Inspection". — [AutoServe1 description](https://slashdot.org/software/p/AutoServe1/)
- Mitchell 1 frames MPIs as a "storytelling tool" for the customer. — [Mitchell 1 ShopConnection](https://mitchell1.com/shopconnection/?p=13345)

### Inferences
- Garage's summary and history could adopt the traffic-light vocabulary with owner-manual wording (for example, "OK", "Check soon", "Replace now") plus a separate grey "Not inspected" state. Not inspected must never display as green. Shops avoid the problem by requiring a color on every item. Garage cannot force a color because skips are legitimate, so grey must be visually distinct.
- "Only yellow and red go to the decision list" (Workshop Software) matches the deciding test. The review screen shows findings that need action first, with OK and not-inspected items collapsed one tap away.
- Attaching photo evidence to the specific item (all DVI vendors) supports placing the camera button on the check itself, not in a general attachments area.

### Gaps
- No primary material was found for Xtime, CDK Service or myKaarma MPI report layouts. Searches returned nothing specific.
- No screenshots of customer-facing report layouts were inspected (for example, whether they group by system or by color, or how photos are sized).

## 5. Tire-specific tools: four corners and tread readings

### Takeaway
Anyline TireBuddy, the clearest current example, uses a four-position chooser (LF, RF, LR, RR) that can be tapped in any order. Each tire has a short capture sequence (identify the tire, then scan the tread) with results shown as per-zone tread boxes (outer, center, inner) that can be corrected by hand. A "Copy tire info" shortcut reuses the previous tire's data. The customer report fits on one page per vehicle, with per-tire zone readings, damage photos next to the relevant tire and a plain recommendation.

### Cited Findings
- TireBuddy's "Tire Diagnostic" screen shows four positions (Front Left LF, Front Right RF, Rear Left LR, Rear Right RR). The user taps any tire to start, in any order, and data is tracked separately per tire. — [TireBuddy docs: tire identification and tread measurement](https://docs-tirebuddy.anyline.com/docs/user-guide/conducting-inspections/tire-identification-and-tread-measurement)
- When selecting the next tire, the user can choose "Copy tire info" to duplicate the previous tire's identification, or "Capture new". — [TireBuddy docs](https://docs-tirebuddy.anyline.com/docs/user-guide/conducting-inspections/tire-identification-and-tread-measurement)
- Tread results appear in "Tread Depth per Zone" boxes, and tapping a box corrects the value by hand. A failed scan offers "Scan again" or typed entry. Scanned values are blue and manual values are white or black (theme-dependent), so the source of each reading stays visible. Inspection ends with "Finish Vehicle Scan" after "all four tires (or as many as needed)". The report is saved under Activity as CSV and PDF. — [TireBuddy docs](https://docs-tirebuddy.anyline.com/docs/user-guide/conducting-inspections/tire-identification-and-tread-measurement)
- The TireBuddy report is one page per vehicle. For each tire it shows tread depth in outer, center and inner zones; make, model, size and seasonal markings; age from the DOT code; estimated braking distance; rim and tire damage with photos; and a not-roadworthy flag. It ends with technician notes and recommendations. Readings are in millimeters with ±0.5 mm stated accuracy. A not-roadworthy tire is "recommended for immediate replacement" regardless of tread, and with pair replacement on, the other tire on the axle is also marked. The report is used as a visual aid while the technician explains it, for example that an inner zone 1.1 mm below the outer zone can point to alignment. — [Anyline: TireBuddy report guide](https://anyline.com/news/tirebuddy-report-guide)
- Anyline marketing describes a results screen showing the whole vehicle at once, with per-groove tread depth on a color scale and color-coded low-tread warnings on a four-tire diagram. — [Anyline TireBuddy app](https://anyline.com/products/tirebuddy-app); [Anyline TireBuddy for dealerships](https://anyline.com/products/tirebuddy-dealerships-tire-inspection)
- Anyline's developer notes say results only show the depth the product measured, with no guarantee it matches reality. — [Anyline tire inspection product page](https://anyline.com/es/products/tire-inspection)

### Inferences
- For Garage, a strong pattern is: four-corner chooser, then per corner a single screen with three tread-zone inputs (inner, center, outer), pressure, and a condition result plus camera, followed by "next corner". This replaces Tread / Pressure / Condition sub-tabs that split one physical visit across three screens. A "same as last corner" shortcut (like "Copy tire info") suits matching OEM tires.
- Showing the source of a value (TireBuddy's scanned versus manual colors) maps to Garage showing measured versus not inspected. Empty zones should read "Not inspected", not 0.
- The four-tire overview, with each corner colored by worst result and grey for not inspected, is the natural summary and progress view at once: done corners get a value and color, undone corners stay grey.
- Inner-versus-outer zone comparison is the main thing to explain to non-experts (alignment wear). It belongs in the review, not as a separate question.

### Gaps
- Michelin and Goodyear consumer tire tools were not researched (no time budget left).
- Anyline's exact color thresholds were not found.

## 6. "Not inspected / skipped" versus pass, and defaults

### Takeaway
No surveyed tool defaults an item to pass. Items start unanswered. Fleetio and Workshop Software enforce completion for required items at submit time, with a list of what's missing. Fleetio allows an optional "N/A" response per form and lets non-required items be skipped. TireBuddy allows finishing with fewer than four tires measured. SafetyCulture handles N/A through response-set scoring. None of the sources describe an explicit "Not inspected" state shown in the report the way Garage requires. That is a gap Garage must design for itself.

### Cited Findings
- Fleetio: non-required items can be skipped. Required items must be passed or failed, and submit shows an alert listing incomplete required items ("Close" / "View List"). N/A is an admin-enabled option. — [Fleetio: Submit Inspections](https://help.fleetio.com/en_US/submit-inspections-in-fleetio-go); [Fleetio: Inspection Forms](https://help.fleetio.com/en_US/inspections-forms)
- Workshop Software blocks emailing a report until every green/yellow/red item has a value. — [Workshop Software](https://knowledgebase.workshopsoftware.com/how-inspection-email-and-finalization-rules-work)
- Samsara: a previous defect left unselected stays unresolved and carries forward. Not acting on it never clears it. — [Samsara KB (snippet)](https://kb.samsara.com/hc/en-us/articles/115000771767)
- Fleetio: passing an item with an open Issue does not resolve the Issue. — [Fleetio: Submit Inspections](https://help.fleetio.com/en_US/submit-inspections-in-fleetio-go)
- TireBuddy: finish after "all four tires (or as many as needed)". No explicit skip-marking described. — [TireBuddy docs](https://docs-tirebuddy.anyline.com/docs/user-guide/conducting-inspections/tire-identification-and-tread-measurement)
- AutoServe1 counts an inspection as complete only on an explicit "Finish Inspection". — [AutoServe1](https://slashdot.org/software/p/AutoServe1/)

### Inferences
- Garage should start every check unanswered and, on finish, record each unanswered check as "Not inspected". That replaces dropdowns that default to "Not inspected", which look like answers. It matches the industry's unanswered-by-default convention while honoring the non-negotiable that skipped checks are never passed.
- The review screen should state explicitly what will be recorded as not inspected, as a collapsed count with the list one tap away, in the spirit of Fleetio's "View List". Finishing should not be blocked.
- Explicit finish (AutoServe1, Fleetio) protects against viewing a step being treated as completing it.

### Gaps
- No source documented a report that visually separates "not inspected" from "N/A" from "pass" for a non-expert reader. Garage will need to design and validate this.
- No usability studies (G2/Capterra review themes on speed versus density) were gathered in the remaining budget.
