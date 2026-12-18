# Dealership-style service report: what to copy for the Garage PDF

Researched 2026-12-07. Evidence tags: **[img]** means I rendered and read the form myself. **[vendor]** means vendor or dealer marketing or help text. **[snippet]** means the claim comes only from a search-result excerpt because the page itself failed to load.

## Sources examined

| # | Source | Type |
|---|---|---|
| S1 | Honda Certified Pre-Owned 112-Point Inspection Checklist, Honda item UC012 (11/21), https://www.kbb.com/content/static/file/inspectionReport/HCPV_Re-Design_112_pts_final.pdf | [img] 4-page US Letter dealer form |
| S2 | "Certified Service Multi-Point Vehicle Inspection" (fleet copy of a GM-style MPI; the OnStar/OVD/DMN rows suggest GM origin, which is my inference), https://www.purdue.edu/operations/grounds/508_purdue_fleet_vehicle_inspection_final/ | [img] 2 pages |
| S3 | Lewis County Motor Pool Multi-Point Inspection Form, filled in, https://fleet.lewiscountywa.gov/media/attachments/2024/12/16/17-721__12-2024.pdf | [img] 1 page |
| S4 | CARFAX Vehicle History Report (2006 Cayenne, public record), https://ag.hawaii.gov/afp/files/2025/02/CARFAX-Vehicle-History-Report-for-this-2006-PORSCHE-CAYENNE-TURBO_-WP1AC29P26LA90880.pdf | [img] 14 pages |
| S5 | Bob Johnson Toyota MPI page, https://www.bobjohnsontoyota.com/multipointinspection | [vendor] |
| S6 | Casey Honda MPI page, https://www.caseyhonda.com/multi-point-inspection/ | [vendor] |
| S7 | Honda Canada Maintenance Minder page, https://www.honda.ca/en/service-parts/maintenance-schedules | [vendor] |
| S8 | Shopmonkey inspection statuses, https://support.shopmonkey.io/hc/en-us/articles/38743049848852 | [snippet] (403 on fetch) |
| S9 | Solera AutoPoint multipoint, https://www.dealer.solera.com/products/autopoint/multipoint | [vendor] |
| S10 | AutoVitals digital inspections, https://www.autovitals.com/digital-inspections/ | [vendor] |
| S11 | Bolt On "red/yellow/green-light vehicle health reports", https://www.motor.com/2021/05/bolt-on-technology-now-integrates-with-protractor-shop-management-platform/ | [vendor] |
| S12 | Xtime Inspect, https://xtime.com/products/inspect/ ; myKaarma declined services, https://mykaarma.com/?p=620 | [vendor] |
| S13 | ARI, "Digital Vehicle Inspection Checklist: How to Create a Customer-Ready Report", https://ari.app/2026/07/digital-vehicle-inspection-workflow/ | [vendor] guidance |
| S14 | Ventavid on paper and video MPIs, https://www.ventavid.com/blog/video-mpi-multi-point-inspection | [vendor] |
| S15 | Toyota of Hernando, how to read a service invoice, https://www.toyotaofhernando.com/how-to-read-service-invoice/ | [vendor] |
| S16 | Jotform Multi-Point Vehicle Inspection template, https://www.jotform.com/form-templates/preview/233453696839977/classic | [vendor] template text |
| S17 | Toyota 160-point CPO check sheet, https://hub.toyota.com/wp-content/uploads/160-point-inspection-checksheet-2019.pdf | [snippet] (503 on fetch) |
| S18 | WCAG 2.2 SC 1.4.1 Use of Color, https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html | standard |

Gaps: I found no public image of a real Toyota or Honda dealer *customer* MPI sheet, and no screenshot of the customer view from Xtime, CDK, myKaarma, AutoVitals, Bolt On, Mitchell 1, Tekmetric or Shopmonkey. Their help centers either returned 403 or contained only feature text. The dealer MPI conventions below come from the Honda CPO form (S1), the GM-style MPI (S2, S16) and dealer descriptions (S5, S6). These all agree with each other.

## 1. Page structure and section order

The forms and reports share this order:

1. **Header block.** Form title, dealer name, date, RO/work-order number, and odometer. S2 puts these in two ruled rows: Name, Year/Model, Date, then RO #, VIN (last 8), Odometer, Tag, License [img]. S3 places VEH#, WO# and ODOM top right in large type [img]. Invoices add advisor and invoice number (S15) [vendor].
2. **Vehicle block.** Year, model, colour, VIN, mileage (S1 p.1) [img]. CARFAX uses a left column: year/make/model in bold, then VIN, body, engine, fuel and drivetrain, one per line (S4) [img].
3. **Overall status summary.** Paper MPIs don't have one; the grid is the summary. Digital reports lead with it. A pre-purchase sample puts the verdict first, then "At a glance" counts per section, then the detail. CARFAX p.1 is a stack of icon rows with counts ("17 Service history records") [img]. Tekmetric's 2025 release put "the primary concern front and centre" [vendor].
4. **Work performed.** Invoices list operation lines with descriptions (S15) [vendor]. RO documentation uses Complaint/Cause/Correction (Karmak guide, https://dealer25237.dealeron.com/static/dealer-25237/TLS_2025_-_Karmak_s_Ultimate_Guide_to_Repair_Order_Documentation.pdf) [snippet]. CARFAX reduces each visit to a bold headline ("Vehicle serviced") over indented action lines such as "Oil and filter changed" and "Front brake pads replaced" (S4) [img].
5. **Inspection grid.** Sections are grouped by where the technician stands. S1 uses Under Hood/Fluids, Under Vehicle, Brakes/Wheels/Tires, Replacement Items and Road Test [img]. S3 uses Interior/Exterior, Under Hood, Under Vehicle, Battery, Brake Linings and Tire Depth [img]. Dealer pages describe the same groups: tires and brakes, interior/exterior, under vehicle, under hood (S5) [vendor].
6. **Tires and brakes with measurements.** This is the one block with numbers per corner (see §2).
7. **Recommendations and deferred items.** Digital systems turn yellow/red items into estimate lines (S9, Kimoby) [vendor]. Declined work stays on the vehicle's record, and myKaarma brings it back at the next visit so the technician can "verify service has been completed or that the recommendation still applies" (S12) [vendor].
8. **Next service due.** On invoices this is usually a sticker or a single line. I found no public example, so this is unverified.
9. **Photos.** These appear only in digital reports: photos and video per finding, sometimes with circles and arrows drawn on (S10) or a reference image of a good part beside the worn one (S11) [vendor]. ARI recommends a wide context shot paired with a close-up, and says each photo should answer "What am I looking at, and where is it on the vehicle?" (S13) [vendor].
10. **Technician notes.** S1 has a "Comments:" box under every section [img]. S2 has a Notes column and a "Damage/notes" line [img]. S3 has one NOTES area plus Technician and Date lines at the bottom [img].
11. **Footer.** S1: "Distribution: Sales (White), Service (Yellow), Client (Pink)", revision date, item number and "3 of 4" [img]. CARFAX adds paragraphs of disclaimer [img].

## 2. Visual conventions

**Traffic-light legend.** The three-state wording is nearly identical across sources:
- Green "Checked and OK" or "at this time" / yellow "May Require Attention Soon" or "Future Attention" / red "Requires Immediate Attention" (S2, S3, S16) [img].
- Toyota dealer: green "checked and is functioning properly", yellow "showing wear and may need attention in the near future", red "needs immediate attention" (S5) [vendor].
- Honda dealer: red "deemed unsafe and require immediate attention" (S6) [vendor].
- Shopmonkey adds icons: green check, yellow exclamation mark, red X, grey for N/A (S8) [snippet].
- Honda's CPO form uses Yes/No/N/A under "Meets standards" instead of colours (S1) [img].

**Black-and-white readability.** This varies:
- S3 relies on coloured squares with the legend printed once at the top. In grayscale only column position (left, middle, right) separates the states. Dark green and red come out as near-identical greys [img].
- S2 shades whole columns and repeats the words "Checked and OK / May Require Attention Soon / Requires Immediate Attention", with the numeric bands, in every table header. It survives photocopying [img].
- S1 prints coloured YES/NO/N/A labels above the boxes, so the words carry the meaning [img].

The rule to copy is WCAG 1.4.1: colour must not be "the only visual means of conveying information" (S18). Give each status a word and a distinct shape (✓ / ! / ✕ as in S8, or filled, half and empty marks) as well as its colour.

**Checkbox grids.** Each item is one row with a dotted leader to three narrow tick columns at the right (S1) or three coloured cells (S2, S3) [img]. Rows are numbered on CPO forms (1–112). Paper forms print every item whether or not it was checked, which is why they need N/A.

**Four-corner tire and brake block.** None of the forms I could render draw a car outline. All of them lay out corners in a fixed order:
- S2/S16 use a table of Left Front, Right Front, Left Rear, Right Rear with columns for actual depth "___/32", the three bands, "PSI@" (as found) and "Set to PSI" (as left). A summary line follows: "Lowest tread depth ___/32", a wear-pattern corner tick and "Damage/notes" [img].
- S3 uses a 2×2 grid (LF/RF over LR/RR) with one front and one rear pressure box, plus inner duals [img].
- S1 gives each corner its own sub-block (Left-Front, Right-Front, Left-Rear, Right-Rear) with mm boxes for pad, rotor and drum [img].
- A top-view car diagram is common on proprietary dealer MPI pads, but I could not get one to cite.

**Units.**
- Tread is in 32nds of an inch.
- Pad and lining thickness is in millimetres. S1 says "Record Measurements Below in Millimeters — Write N/A if not applicable" [img].
- Pressure is in psi.
- Thresholds are printed in the column header, and they differ from form to form:
  - S2: 8/32+, 7–4/32, ≤3/32. S3: 7/32+, 3–6/32, ≤2/32.
  - S1: minimum 4/32. S17: 5/32 [snippet].
  - Brake lining: S2 uses 7 / 6–4 / ≤3 mm. S3 uses >5 / 3–5 / <3 mm disc. S1 says "replace if wear exceeds 50% of minimum thickness."
  - Because the bands are not standard, Garage must use its researched values or none (see §4).

**Photos.** Vendors describe photos inline with each finding, with markup (S10) or beside a reference photo (S11) [vendor]. I found no printed layout to cite. ARI gives the caption rule: say what it is and where on the vehicle (S13).

## 3. Copy versus avoid

**Copy**
- Status words in every column header, not only colour (S2).
- Numeric bands printed beside the status where a researched value exists (S2, S3).
- Pressure as found and as left, side by side (S2 "PSI@ / Set to PSI").
- "Lowest tread depth" as a single summary number (S2).
- N/A or "not inspected" as an explicit state (S1, S8 grey).
- A comment box per section instead of one large notes block (S1).
- CARFAX's history line: date, mileage, source, a bold headline and indented actions (S4). Use the same pattern for compact "previous service" references.
- Carrying unfinished items forward and re-checking them next time (S12).
- ARI's tone rules: "Keep the language factual", and "Avoid using red simply to make a recommendation look more urgent" (S13).
- Context photo plus close-up photo (S13).

**Avoid**
- Pricing, labour, parts, tax and totals; approval, estimate or cart flows (S9, S12, S15); signature and acknowledgement lines (S17); "Distribution: White/Yellow/Pink" carbon-copy footers (S1). The owner tracks no costs, so none of these apply.
- Sales copy: "why you should perform the service today" (AutoVitals audit guidance), "these should not go unrepaired" (S6), and approval-rate framing (S14). Use "Watch" and "Repair", not "Immediate attention".
- 112-row grids of blank or N/A items. List only what this job covered.
- Legal disclaimers, mascots, ratings and reviews, value estimates (S4 p.1) [img].
- Colour as the only cue (S3).
- Drawn arrows or circles on photos. Garage's rule is that nothing is drawn over the part.

## 4. Recommended layout: US Letter, 1–2 pages

Use 0.5 in margins and a 12-column grid. Use system sans text at 9.5–10 pt and tabular figures for numbers. Keep each section header to one line. Avoid boxes inside boxes: use hairline rules and whitespace.

**Page 1**

| Section | Layout | Garage data |
|---|---|---|
| A. Header band (full width, ~0.8 in) | Left: vehicle name large ("2021 Honda CR-V"). Right: date, odometer (large, tabular), who did the work ("Owner (DIY)" or the shop name). | vehicle, date, odometer, performer |
| B. Vehicle line (one row under the header) | Engine/drivetrain, VIN last 8, tire size. No owner name or address. | vehicle record |
| C. Summary strip (one row of 3–5 count chips with icon + word + number) | "Done 4", "Left due 1", "Not inspected 2", "Watch 1", "Repair 0". The last chip is the schedule anchor: **Honda:** "Minder B13 shown, reset" or "Oil life 15% → reset". **Toyota:** the schedule milestone, such as "30,000 mi service". | task outcomes, condition counts, Minder code/oil life/reset flag, Toyota milestone |
| D. Work performed (table) | Columns: Task, Result, Note. Rows are grouped under three small headers: Done, Left due, Not inspected. Use plain verbs CARFAX-style ("Engine oil and filter replaced"). For Left due, say why in a few words where recorded. | tasks done, deferred, not inspected |
| E. Tires and brakes (half page, 2×2 corner block in top-view order, front at top, with a small "FRONT" arrow) | Each corner cell shows: LF/RF/LR/RR label, tread __/32 (lowest groove, or inner/centre/outer if recorded), pressure as found → set (psi), brake pad mm if measured, and a status mark (✓ OK / ! Watch / ✕ Repair). Unmeasured values print as "Not measured", never blank or zero. Below the block: the specified cold pressure once (placard value), "Lowest tread x/32", and the rotation pattern if one was done, with the physical corner at capture. | tread and pressure per corner, brake observations, tire identity vs. corner |

**Page 2**

| Section | Layout | Garage data |
|---|---|---|
| F. Inspection results (compact grid) | Rows are only the items this job covered, grouped (Brakes, Tires and wheels, Under hood, Under vehicle). Status columns are OK / Watch / Repair / Not inspected, with the word in each header and the mark in one column. A short observation sits in a right-hand note column. Watch and Repair rows sort first within each group. | observations with conditions |
| G. Next due (table) | Columns: Item, Due at (mi), Due by (date), Basis. Basis is "Maintenance Minder" or "Toyota schedule". Left-due items from this job appear first, tagged "Still due". Honda rows never show a predicted Minder code; they say "When the Minder shows it". | recalculated recommendations |
| H. Photos (grid of 3 columns, or 2 for before/after pairs) | Each image is ~2.3 in wide, 4:3 crop. The caption sits under it: owner caption in regular type, then a small grey line with component + corner at capture + step. Keep a photo with its caption across page breaks. | owner photos, captions, position, step |
| I. Notes | Plain paragraph(s), owner's words. | notes |
| J. Footer (every page) | "2021 Honda CR-V, 2026-12-07, 61,240 mi" left, "Page x of y" right (no decorative middle dots). No disclaimers. | — |

**Rules carried from Garage's non-negotiables**
- Show no thresholds, intervals or bands unless the app's research holds them. Where the research has no limit, the cell shows the measurement and the owner's OK/Watch/Repair choice only.
- "Not inspected" is a printed state and is never shown as OK. Skipped required work is listed under Left due and in Next due.
- Missing history prints as plain "Due" (no "unknown" labels).
- Grayscale test: print section E and the grid on a monochrome printer. Every state must still be readable from its word and mark.
- Shop records use the same layout. The performer field holds the shop name, and any items the owner did not observe print as "Not inspected".
