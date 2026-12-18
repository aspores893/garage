# How existing car-maintenance guides divide routine DIY jobs into steps

## Method notes
- **iFixit:** counts come from iFixit's public API (`https://www.ifixit.com/api/2.0/guides/<id>`, pulled 2026-12-07).
- **YouTube:** chapter lists come from yt-dlp metadata. YouTube does not label which chapters the creator wrote.
  - Lower-case sentence-fragment chapters (Scotty Kilmer, Engineering Explained, AutoZone) look like YouTube's automatic "key moments", not authored chapters.
  - Tidy two- or three-word titles on some small channels (603 Mechanic vids, Tosaw's Tips, Ultimate DIY Guy) may also be auto-generated.
- **OEM owner's manuals:** read from the project's locally cached official PDFs. Toyota is `public/guide/local-manuals/OM06188U.pdf`, the 2021 Camry Hybrid owner's manual (register ID T-OM). Honda is `ATLA2121OM.pdf`, the 2021 CR-V owner's manual (register ID H-OM).
- **Honda service information:** read from a cached LEMON Manuals page at `private-media/owner-guide-research/manual/honda2021-coolant.html`, which is register source H-OFFLINE.
- **Unreachable pages:**
  - O'Reilly: 403
  - Edmunds: 403
  - AMSOIL blog: 403
  - Valvoline and Family Handyman guessed URLs: 404
  - Advance Auto content host: DNS failure
  - ManualsLib Toyota pages: 410
  - Yahoo-syndicated Car and Driver: 403
  - Pennzoil: page returned no body text

## iFixit: step counts, bullets, images, and authoring guidance

### Takeaway
iFixit's current staff-authored car guides (the 2018–2024 Camry series) use 6–11 titled steps of 2–5 one-sentence bullets each. Every step is tied to a timestamp range in a companion video.

Community guides vary widely:
- **Micro-steps:** 13 one-line steps for a CR-V oil change.
- **Fat phase steps:** 6 steps of 7–8 bullets for an Accord oil change.
- **No steps at all:** many older car "guides" only embed a NutzAboutBolts video.

iFixit's authoring rules: up to 8 bullets per step, one idea or action per bullet, titles used sparingly, and a split when markup exceeds 4–5 items.

### Cited Findings
- **2018–2024 Camry oil change: 11 titled steps, 3.4 bullets per step on average, no sub-bullets.**
  - **Step titles:**
    1. "Gather tools parts and safety gear"
    2. "Raise and secure the vehicle"
    3. "Prepare the filter and drain plug"
    4. "Remove the under‑tray"
    5. "Drain the engine oil"
    6. "Reinstall the drain plug"
    7. "Replace the oil filter"
    8. "Reinstall the under‑tray"
    9. "Add fresh engine oil"
    10. "Check the oil level"
    11. "Reset the maintenance reminder"
  - **Gathering parts:** its own step.
  - **Parking brake and chocks:** the first bullet of step 2. The step then covers jack, stands, and "shake the car to confirm stability" (4 bullets in all).
  - **Disposal and recording mileage:** in the conclusion, not a step.
  - **Video timing:** every step carries a `[youtubetimestamp|start|end]` range. The API returned no step images for this video-led series.

  — [iFixit 185979](https://www.ifixit.com/Guide/How+To+Change+the+Engine+Oil+on+Your+2018%E2%80%932024+Toyota+Camry/185979)
- **Same guide, step 7 "Replace the oil filter": 5 single-action bullets.**
  - The bullets are "Spin off the old oil filter…", "Clean the sealing surface…", "Screw the new marked filter on until the gasket touches…", "Hand‑tighten … three‑quarters of a turn…", and a note.
  - So one step covers one component's full remove-and-install cycle.

  — [iFixit 185979](https://www.ifixit.com/Guide/How+To+Change+the+Engine+Oil+on+Your+2018%E2%80%932024+Toyota+Camry/185979)
- **2018–2024 Camry engine air filter: 6 titled steps of 2–4 bullets.**
  - **Step titles:** "Locate the engine air filter box", "Release the front retaining clips", "Remove the old air filter", "Inspect the rear locator tabs", "Install the new air filter", "Secure the air box cover".
  - There are no tools and no prep step.

  — [iFixit 186001](https://www.ifixit.com/Guide/How+To+Replace+the+Engine+Air+Filter+In+Your+2018%E2%80%932024+Toyota+Camry/186001)
- **2018–2024 Camry spark plugs: 8 titled steps of 2–5 bullets.**
  - **Step titles:** "Prepare for spark plug replacement", "Remove engine cover", "Disconnect and remove ignition coils", "Remove spark plugs", "Inspect old spark plugs", "Install new spark plugs", "Reinstall ignition coils", "Refit engine cover".
  - Starting the engine and checking for a smooth idle is in the conclusion.

  — [iFixit 185986](https://www.ifixit.com/Guide/How+To+Replace+the+Spark+Plugs+In+Your+2018%E2%80%932024+Toyota+Camry/185986)
- **2012–2016 CR-V oil change: 13 untitled steps, mostly 1 line each, 1–3 images per step (21 images in total).**
  - Many steps are micro-steps, for example "Locate the drain bolt." and "Replace the oil cap."
  - Opening the hood and letting the engine cool are steps 1–2.
  - There is no jacking step and no disposal step.

  — [iFixit 134685](https://www.ifixit.com/Guide/2012+2013+2014+2015+2016+Honda+CR-V+Oil+and+Oil+Filter+Replacement/134685)
- **2008–2012 Accord oil change: 6 titled phase steps with up to 7–8 bullets.**
  - **Step titles:** "Introduction" (jacking and safety), "Wait until oil is cool!" (dipstick and cap off, drain, filter off), "Install parts and fill with oil" (filter, plug, pour, check for leaks, clean up, lower vehicle, dipstick), "Check oil level.", "Recycle used oil", "Reset the "Oil Life" percent".
  - Lowering the car is one bullet. Disposal is its own step.

  — [iFixit 96470](https://www.ifixit.com/Guide/2008+2009+2010+2011+2012+Honda+Accord+Engine+Oil+Change/96470)
- **Cabin air filters: 6 steps each, 1–3 lines and 1–3 images per step.**
  - **2020 Camry:** open and empty the glove box, remove the filter cover from the back of the glove compartment, press the tabs and pull it off, slide the filter out, install the new one with the airflow arrow down, reinstall the cover. — [iFixit 199368](https://www.ifixit.com/Guide/2020+Toyota+Camry+Cabin+Air+Filter+Replacement/199368)
  - **2012–16 CR-V:** open the glove box, empty it, squeeze the sides to drop it, push the tabs to remove the cover, pull out the old filter, slide in the new one. — [iFixit 164772](https://www.ifixit.com/Guide/2012+2013+2014+2015+2016+Honda+CR-V+Cabin+Air+Filter+Replacement/164772)
- **2017–2022 CR-V engine air filter: 5 untitled steps, 3–5 bullets each with some indented sub-bullets, 2–3 images per step.** Releasing the hood is folded into step 1. Reinstalling and tightening are one step. — [iFixit 200476](https://www.ifixit.com/Guide/2017+2018+2019+2020+2021+2022+Honda+CR-V+Engine+Air+Filter+Replacement/200476)
- **2009–14 Maxima CVT fluid change: 6 untitled steps of 2–5 lines.** Step 1 is the warm-up: "Drive the car prior to performing the CVT fluid change. The fluid should be warm…" This is the only step-written CVT guide I found on iFixit. — [iFixit 25940](https://www.ifixit.com/Guide/2009+2010+2011+2012+2013+2014+Nissan+Maxima+CVT+Fluid+Change/25940)
- **Tire rotation:**
  - **RX-8: 7 steps.** Loosen the lug nuts, jack, place the stand, remove the nuts, remove the front wheel, then "repeat step 4 and step 5" for the rear, then swap and tighten. — [iFixit 42160](https://www.ifixit.com/Guide/2004+2005+2006+2007+2008+Mazda+RX-8+Tire+Rotation/42160)
  - **Volvo 740: 11 steps.** The jacking sequence is repeated as steps 1–3 and 4–6. It also links two prerequisite jacking guides. — [iFixit 3868](https://www.ifixit.com/Guide/1985+1986+1987+1988+Volvo+740+Tire+Rotation/3868)
- **Video-only "guides" with 0–2 placeholder steps:** 2012–17 Camry oil, cabin filter and spark plugs; 2005–12 RAV4 oil; Prius, Accord and Civic coolant; Acura RL and Mustang differential. Each embeds a NutzAboutBolts video. iFixit has no step-written coolant or differential guide for comparable cars. — [iFixit 95166](https://www.ifixit.com/Guide/2012+2013+2014+2015+2016+2017+Toyota+Camry+Oil+and+Oil+Filter+Replacement/95166), [iFixit 95587](https://www.ifixit.com/Guide/2009+2010+2011+2012+2013+2014+2015+Toyota+Prius+Coolant+Replacement/95587), [iFixit 94511](https://www.ifixit.com/Guide/2003+2004+2005+2006+2007+Honda+Accord+Coolant+Replacement/94511), [iFixit 88181](https://www.ifixit.com/Guide/2005+2006+2007+2008+2009+2010+2011+2012+Acura+RL+Rear+Differential+Fluid+Replacement/88181)
- **iFixit authoring help:**
  - "Use step titles sparingly."
  - "If you're adding more than 4-5 bits of markup, you may want to split the work into multiple steps."
  - "When in doubt, use the default!" (about bullets)

  — [iFixit Writing Guides](https://www.ifixit.com/Info/Writing_Guides)
- **iFixit edu course:**
  - "You can use up to eight bullets per step if needed."
  - "Each bullet should represent one idea or action."
  - "Use special bullet types sparingly."
  - "Don't write the words "Note" or "Reminder" when using special bullets."
  - It sets no maximum number of images per step.

  — [iFixit edu: Include Visual Elements](http://edu.ifixit.com/standard-project/include-visual-elements)
- **iFixit edu writing tips:** "Tell your audience what to do and how to do it.", "Use the active voice.", "Keep it simple." — [iFixit edu: Write Guide Text](https://edu.ifixit.com/standard-project/write-guide-text)

### Inferences
- iFixit's best current car guides follow one pattern: one step is one component or sub-phase in one place, with 2–5 single-action bullets, tied to one video segment.
- Trivial actions are handled in three ways:
  - **Folded in as first bullets:** chocks and parking brake.
  - **Moved to the conclusion:** disposal, recording mileage, the engine-start check.
  - **Given their own step:** only when they involve setup or a decision, such as gathering parts or raising the vehicle.

### Gaps
- I could not read per-step image counts for the video-led 2018–24 Camry series because the API returned empty media.

## Haynes / Chilton manual structure

### Takeaway
No primary Haynes or Chilton manual page was reachable. Haynes's own blog oil-change article uses 16 numbered steps, with jacking, lowering and disposal each as a separate step.

### Cited Findings
- **Haynes UK "Engine oil and filter change": 16 numbered steps.**
  1. Introduction: why to drain the oil warm.
  2. Gather tools and wear gloves.
  3. Handbrake on, chock the rear wheels, jack the front, axle stands, remove the undershield.
  4. Remove the filler cap.
  5. Loosen and remove the drain plug.
  6. Keep draining and reposition the container.
  7. Clean and inspect the plug and seal, then refit to torque.
  8. Place the container under the filter.
  9. Remove the filter and empty it.
  10. Clean the sealing area.
  11. Oil the seal and fit the new filter by hand.
  12. Clear under the car and lower it.
  13. Refill in stages with dipstick checks.
  14. Run the engine and check for leaks.
  15. Let the oil settle, recheck and top up.
  16. Dispose of the oil and filter.

  The page does not say these steps are extracted from a manual. — [Haynes UK](https://uk.haynes.com/blogs/tips-tutorials/engine-oil-and-filter-change)
- **Other Haynes blog pages defer to the manual.** For example: "find specific step by step instructions in the manual". — [Haynes US](https://us.haynes.com/blogs/tips-tutorials/how-to-change-your-own-oil)

### Gaps
- I found no actual numbered-paragraph page from a Haynes or Chilton manual for oil or coolant, and no Chilton or AutoZone Repair Info page. Searches for Chapter 1 text returned only blog posts.

## OEM owner's manuals and service information

### Takeaway
The manufacturers chunk these jobs in three different ways.
- **Honda's 2021 CR-V owner's manual:** a flat numbered list of 13 short steps for the oil change, with specs as "u" sub-points.
- **Honda service information:** coolant is split into 8 titled sub-procedures named "Component - Action", each with 1–3 numbered steps that restart at 1.
- **Toyota's repair manual:** only 3 ALL-CAPS top-level steps for coolant, with details on linked pages.
- **Toyota's 2021 Camry Hybrid owner's manual:** cabin filter is 5 numbered, figure-keyed steps. There is no owner oil-change or coolant procedure.

### Cited Findings
- **Honda 2021 CR-V owner's manual, "Changing the Engine Oil and Oil Filter" (printed pp. 580–581): 13 numbered steps.**
  - **Lead text:** the section opens by saying specialized equipment is required and to "Have an authorized Honda dealer replace them".
  - **The steps, in order:**
    1. "Run the engine until it reaches normal operating temperature, and then turn the engine off."
    2. "Open the hood and remove the engine oil fill cap."
    3. Remove the screws and the under cover.
    4. Remove the drain bolt and washer and drain the oil.
    5. Remove the oil filter.
    6. Check that the filter gasket is not stuck to the engine.
    7. Wipe the contact surface and install a new filter.
    8. New washer, reinstall the drain bolt.
    9. Pour in oil.
    10. Reinstall the fill cap and start the engine.
    11. Run a few minutes and check for leaks.
    12. Stop, wait three minutes, check the dipstick.
    13. "Reinstall the under cover in the same order it was removed."
  - **Sub-points:** marked "u", for example the torque spec and the capacity spec.
  - **Not covered:** raising and lowering the vehicle.
  - **Disposal:** in a sidebar NOTICE, not a step.
  - **Warm-up:** its own step (step 1).

  — [Honda 2021 CR-V Owner's Manual (ATLA2121OM)](https://techinfo.honda.com/rjanisis/pubs/OM/AH/ATLA2121OM/enu/ATLA2121OM.pdf)
- **Same Honda manual, coolant check: 3 numbered steps.** "Make sure the engine and radiator are cool.", check the reserve tank (with a "u" sub-point to add coolant to MAX), and "Inspect the cooling system for leaks." It has no owner coolant-replacement procedure. — [Honda 2021 CR-V Owner's Manual](https://techinfo.honda.com/rjanisis/pubs/OM/AH/ATLA2121OM/enu/ATLA2121OM.pdf)
- **Same Honda manual, other jobs:**
  - **Dust and pollen filter (p. 609):** no DIY steps. "Please contact a dealer for replacement."
  - **Tire rotation (p. 603):** no steps, only rotation-pattern figures for tires with and without rotation marks, plus a TPMS calibration note.

  — [Honda 2021 CR-V Owner's Manual](https://techinfo.honda.com/rjanisis/pubs/OM/AH/ATLA2121OM/enu/ATLA2121OM.pdf)
- **Honda service information, 2021 CR-V "Coolant Replacement (1.5 L Engine): Replacement": 8 titled sub-procedures, each with 1–3 numbered steps restarting at 1.**
  - **Sub-procedure headings:**
    1. "Expansion Tank Cap - Remove"
    2. "Engine Coolant - Drain"
    3. "Cylinder Block Coolant - Drain"
    4. "Expansion Tank Coolant - Drain"
    5. "Engine Coolant - Refill"
    6. "Engine Coolant - Air Bleed"
    7. "Engine Coolant Leak - Check"
    8. "Maintenance Minder - Reset (With Maintenance Minder System)"
  - **Example (Air Bleed):** three steps. Loosely install the cap; run until the fan comes on at least twice; turn off, check the level and add coolant.
  - **Format:** one heading per component and action, "Courtesy of HONDA" figures, and NOTE blocks for coolant type and mix.

  — [LEMON Manuals mirror of Honda service information, 2021 CR-V (register H-OFFLINE)](https://lemon-manuals.org.ua/Honda/2021/)
- **Toyota 2021 Camry Hybrid owner's manual, "Air conditioning filter" (pp. 475–476): "Removal method" with 5 numbered, figure-keyed steps.**
  1. "Turn the power switch off."
  2. "Open the glove box and remove the glove box cover inside the glove box."
  3. "Remove the filter cover." (with sub-lines: "Unlock the filter cover. Move the filter cover in the direction of the arrow, and then pull it out of the claws.")
  4. "Remove the filter case."
  5. "Remove the air conditioning filter from the filter case and replace it with a new one." (with the "UP" marks note)

  "Turn the power switch off" is a numbered step of its own. — [Toyota 2021 Camry Hybrid Owner's Manual OM06188U (register T-OM)](https://www.carmanualsonline.info/toyota-camry-hybrid-2021-owners-manual-in-english/)
- **Same Toyota manual, other content:**
  - **Tire rotation (p. 455):** "Rotate the tires in the order shown." It gives a figure and a TPMS initialization note, and no numbered steps.
  - **Section 6-3 "Do-it-yourself maintenance":** covers hood, floor jack positioning, engine compartment checks, 12-volt battery, tires, A/C filter, hybrid battery intake vent, key battery, fuses and bulbs. It has no oil-change or coolant-replacement procedure.

  — [Toyota OM06188U](https://www.carmanualsonline.info/toyota-camry-hybrid-2021-owners-manual-in-english/)
- **Toyota repair manual (XV70 Camry, A25A-FKS), Coolant "Replacement": 3 top-level ALL-CAPS steps.** "1. DRAIN ENGINE COOLANT", "2. ADD ENGINE COOLANT", "3. INSPECT FOR COOLANT LEAK". One CAUTION sits before the steps. The detail is behind "Click here" links, and *1–*3 callouts label figure components. — [tocamry.com mirror of Toyota repair manual](https://www.tocamry.com/coolant-3615.html)
- **Toyota repair manual, "Oil And Oil Filter" (2GR-FKS):** the mirror shows only "Replacement" with "CAUTION / NOTICE / HINT — Click here", so I could not read the steps. — [tocamry.com](https://www.tocamry.com/oil_and_oil_filter-3557.html)
- **Another Toyota manual (7M-GE engine):** the oil change starts "Remove the oil filler cap." and then "Remove the oil drain plug and drain the oil into a container" (per a search snippet, not fetched). — [ManualsLib Toyota 7M-GE](https://www.manualslib.com/manual/1068737/Toyota-7m-Ge.html?page=265)

### Inferences
- OEM structure has two levels. The top level names the phase or component as "Verb Object" (Toyota) or "Component - Action" (Honda). Under each heading sit 1–3 numbered micro-actions, with specs as indented sub-points.
- Owner's manuals number trivial actions such as switching the power off or warming up as their own steps. Retail and iFixit guides fold them into other steps.

### Gaps
- I could not read Toyota TIS step text for A25A-FXS oil, engine/inverter coolant, or transaxle fluid.
- I did not read Honda service information for oil, CVT, rear differential or spark plugs, although it is cited in local research.

## Retailer, brand and magazine DIY guides

### Takeaway
Consumer oil-change articles use 7–16 numbered top-level steps, with 10–11 typical.
- **Supplies:** an unnumbered list before step 1.
- **Lifting:** usually its own step.
- **Lowering:** its own step (especially with ramps) or folded into another step.
- **Disposal or recycling:** the last step, often combined with logging and cleanup, or omitted.

### Cited Findings
- **Mobil: 11 numbered steps, plus an unnumbered 7-bullet "Oil change equipment and supplies" list.**
  1. "Wear safety equipment"
  2. "Drive onto ramps"
  3. "Locate and remove drain plug"
  4. "Reinstall drain plug"
  5. "Locate and remove oil filter"
  6. "Install new oil filter"
  7. "Pour new oil"
  8. "Drive off ramps"
  9. "Check for oil leaks"
  10. "Check oil level"
  11. "Log info, clean up, recycle used oil"

  There is no warm-up step and no sub-bullets. Cartridge and spin-on filter variants appear as bold paragraphs. — [Mobil](https://www.mobil.com/en/lubricants/for-personal-vehicles/auto-care/vehicle-maintenance/how-to-change-oil-in-car)
- **eBay Motors: 14 numbered steps, plus a "What you'll need" list.**
  1. "Lift Vehicle"
  2. "Locate Drain Plug"
  3. "Locate Oil Filter"
  4. "Open Plug and Position Drain Pan"
  5. "Remove Plug"
  6. "Drain Oil"
  7. "Lubricate New Filter"
  8. "Inspect Oil Plug"
  9. "Reinstall Oil Drain Plug"
  10. "Remove Oil Filter"
  11. "Install New Oil Filter"
  12. "Remove Filler Cap"
  13. "Add Fresh Oil to Engine"
  14. "Verify Proper Oil Level"

  Lowering and the maintenance-light reset are folded into step 14. Warm-up and disposal are omitted. Most steps carry "Shop this step" bullet lists. — [eBay Motors](https://www.ebay.com/motors/diy/change-engine-oil)
- **Family Handyman: 7 "Step N" headings, plus separate Tools and Materials lists.**
  1. "Buy the Right Oil and Oil Filter"
  2. "Pull the Oil Plug" (includes jacking and stands)
  3. "Remove the Oil Filter"
  4. "Oil Filter Wrenches"
  5. "Add Fresh Oil"
  6. "Recycle the Old Oil"
  7. "Additional Oil Changing Tips From the Experts"

  The warm-up advice (run 5 minutes if cold, wait 30 if hot) sits in the final tips step. — [Family Handyman](https://www.familyhandyman.com/project/how-to-change-car-oil/)
- **Edmunds: 10 steps, per a search-result summary (page not fetched, 403).** Check oil type and amount, gather supplies, prepare the vehicle, locate the filter and drain plug, drain the oil, tighten the plug, change the filter, add new oil, check the level, reset the oil light. — [Edmunds](https://www.edmunds.com/how-to/how-to-change-your-oil-the-real-down-and-dirty.html?articleid=43788)
- **Car and Driver, syndicated on Yahoo (search snippet only):** opens with "Step 1: Jack It Up, Open It Up", so lifting and opening the hood are combined. — [Yahoo/Car and Driver](https://news.yahoo.com/fun-save-money-apos-change-093000805.html)
- **CarCareKiosk, 2022 Camry Hybrid coolant flush:** a video page with no numbered steps. The prose description covers drain reservoir, drain radiator, fill with water and run, drain, refill with 50/50, bleed. — [CarCareKiosk](https://www.carcarekiosk.com/video/2022_Toyota_Camry_Hybrid_XLE_2.5L_4_Cyl._FHEV/coolant_antifreeze/flush_coolant)

### Gaps
- I could not read the step lists of O'Reilly, AutoZone, Advance, Valvoline, Castrol, Pennzoil, AMSOIL ("10 Simple Steps", title only), Popular Mechanics or Car and Driver, because the pages were blocked, missing, or not found by search.

## YouTube chapter markers

### Takeaway
Creator-chaptered how-to videos use 3–12 chapters (most often 4–8), named by phase: Prep/Tools, Lifting, Remove cover, Drain, Filter, Refill, Bleed/Check, Reset, Reassembly.

Two outliers:
- **MINUTE DIY VIDEOS:** 38 micro-action chapters for one CR-V oil change.
- **Big Dog50001:** 19 chapters for a 23-minute CR-V oil change, with Lowering and Old Filter Disposal as separate chapters.

### Cited Findings

**Oil change**
- **ChrisFix "How to Change Your Oil (COMPLETE Guide)" (2015): 8 chapters.** Intro, Tools, Oil, Jack Up, Oil Drain Plug, Remove Oil Drain Plug, Remove Oil Filter, Add Oil. — [YouTube O1hF25Cowv8](https://www.youtube.com/watch?v=O1hF25Cowv8)
- **The Car Care Nut, Toyota/Lexus oil and filter (2021): 9 chapters.** Intro, Overview, Starting, Draining Oil and Filter, Canister Filter Prep, Installation, Oil Information, Oil Cap Gasket, Maintenance Light Reset. — [YouTube YvsyTNVzzXM](https://www.youtube.com/watch?v=YvsyTNVzzXM)
- **2018–24 Camry and Camry Hybrid oil changes:**
  - **Ultimate DIY Guy, 5 chapters:** Preparation and lifting, Draining the oil, Replacing the oil filter, Refilling the oil, Maintenance light reset. — [YouTube YzgVKO2-QBw](https://www.youtube.com/watch?v=YzgVKO2-QBw)
  - **Gibby's Garage, 3 chapters:** Prep, Drain, Fill. — [YouTube 4QTE-5yxAd0](https://www.youtube.com/watch?v=4QTE-5yxAd0)
  - **603 Mechanic vids, 4 chapters:** Intro, Remove Cover, Install Oil Filter, Add Oil. — [YouTube udIAjEA_fq4](https://www.youtube.com/watch?v=udIAjEA_fq4)
- **CR-V 1.5T oil changes:**
  - **Big Dog50001 Automotive, 19 chapters:** Introduction, Jacking up the CR-V, Removing bottom cover, Draining the oil, Removing Old Oil Filter, New Washer/Oil Filter Prep, New Oil Filter Install, Drain Bolt Install and Torque, Bottom Cover Install, Lowering CR-V, Old Filter Disposal, Oil Funnel, CR-V Oil Capacity Specs, Pouring in New Oil, Checking Oil Level, Oil Dipstick Location, Bonus Footage, Possible Oil Dilution, Credits. — [YouTube dMOwKtw0I34](https://www.youtube.com/watch?v=dMOwKtw0I34)
  - **MINUTE DIY VIDEOS, 38 one-action chapters.** For example "PULL HOOD RELEASE LATCH BY DRIVER DOOR", "PUT HOOD ARM IN PLACE", "PLACE A JACKSTAND FOR SAFETY", "REMOVE JACK STAND LOWER AND REMOVE JACK", "CONTAIN OLD FILTER IN NEW FILTER'S BOX". — [YouTube OFAN_BOhOXo](https://www.youtube.com/watch?v=OFAN_BOhOXo)
- **Auto-generated "key moments" (lower-case fragments):**
  - **Engineering Explained "How To Change Your Oil" (2015), 11 markers.** For example "help warm up the oil", "place chocks behind the rear wheels", "tighten the oil filter 7 / 8 of a turn", "pull the drain tub out from under the car and lower", "place the oil and a jug at the curb". — [YouTube JB_vLaD8Cb4](https://www.youtube.com/watch?v=JB_vLaD8Cb4)
  - **Scotty Kilmer (2015), 4 markers.** — [YouTube TnS53T3gcPg](https://www.youtube.com/watch?v=TnS53T3gcPg)
- **ChrisFix "Change EVERY FLUID" (2020): 10 chapters, one per fluid.** Engine Oil, Transmission Fluid, Power Steering, Engine Coolant, Brake Fluid, Differential Fluid, and so on. — [YouTube t7JCh7PHoDc](https://www.youtube.com/watch?v=t7JCh7PHoDc)

**Coolant**
- **ChrisFix Quick Flush: 5 chapters.** Preparing the car, Gathering tools and parts, Flushing with cleaner, Draining the system, Refilling with coolant. — [YouTube g8YZF5cW7-A](https://www.youtube.com/watch?v=g8YZF5cW7-A)
- **ChrisFix Super Flush: 15 chapters.** — [YouTube s--5ft5YiHg](https://www.youtube.com/watch?v=s--5ft5YiHg)
- **603 Mechanic vids, 2018–24 Camry: 6 chapters.** Preparation and lifting, Removing the splash guard, Draining the coolant, Reinstalling the shield, Refilling the system, Bleeding and final check. — [YouTube Ic89MAh_2Zg](https://www.youtube.com/watch?v=Ic89MAh_2Zg)
- **Tosaw's Tips, 2024 Camry Hybrid engine and inverter coolant: 12 chapters.** Preparation and tools, Identifying cooling systems, Removing lower engine cover, Draining and cleaning, Draining coolant systems, Setting up funnel, EGR hose air purge, Refilling engine coolant, Refilling inverter coolant, Maintenance mode and purge, Final checks and cleanup, Reassembly and conclusion. — [YouTube xnOpOdEKfao](https://www.youtube.com/watch?v=xnOpOdEKfao)
- **The Car Care Nut, Toyota hybrid inverter and engine coolant: 6 chapters.** Intro, Overview, Inverter Coolant Drain, Engine coolant drain, Bleeding, Toyota hybrid maintenance mode. — [YouTube _lWLMJ_4G24](https://www.youtube.com/watch?v=_lWLMJ_4G24)
- **Meegs304, Camry Hybrid inverter and engine coolant: 5 chapters.** Coolant replacement prep, Draining the cooling systems, Refilling the engine coolant, Refilling the inverter coolant, Maintenance mode and bleeding. — [YouTube aM0BFEWugfA](https://www.youtube.com/watch?v=aM0BFEWugfA)

**CVT fluid (CR-V)**
- **Jack of All Master of None: 5 chapters.** Introduction and tools, Draining the transmission, Refilling the transmission, Setting fluid level, Final checks and conclusion. — [YouTube qZk_d-GcUX0](https://www.youtube.com/watch?v=qZk_d-GcUX0)
- **jsRebuilds, with filter replacement: 5 chapters.** Access and drain fluid, Transmission pan removal, Filter and pan maintenance, Secondary filter replacement, Refill and final inspection. — [YouTube 7yJlT1QTZ0g](https://www.youtube.com/watch?v=7yJlT1QTZ0g)
- **Spencer's Garage and Vinnie T:** no chapters. — [YouTube yDUzuMUnHO4](https://www.youtube.com/watch?v=yDUzuMUnHO4)

**Rear differential (CR-V)**
- **603 Mechanic vids: 4 chapters.** Preparation and tools, Removing the fill plug, Draining the fluid, Refilling and finishing. — [YouTube d3pFgIFtBos](https://www.youtube.com/watch?v=d3pFgIFtBos)
- **Vortex Garage: 7 chapters.** Introduction, Lifting the vehicle, Tools and materials, Draining the fluid, Installing the drain plug, Filling the differential, Securing the fill plug. — [YouTube PktUxLb7XPg](https://www.youtube.com/watch?v=PktUxLb7XPg)

**Air filters**
- **CR-V cabin filter:**
  - **JJ Central, 5 chapters:** Introduction and preparation, Removing the glove box, Removing the old filter, Installing the new filter, Reassembling the dashboard. — [YouTube 9u3B2Cm2MkY](https://www.youtube.com/watch?v=9u3B2Cm2MkY)
  - **Do It Yourself, 3 chapters.** — [YouTube YrBkO-YDt-0](https://www.youtube.com/watch?v=YrBkO-YDt-0)
- **2021 Camry cabin and engine air filter (Filterheads): 3 named chapters each,** "Filter location", "Remove old filter", "Install new filter", plus an untitled intro. — [YouTube G3Ypj244Ib8](https://www.youtube.com/watch?v=G3Ypj244Ib8), [YouTube tOsKIrjykA8](https://www.youtube.com/watch?v=tOsKIrjykA8)
- **Oil Light Reset, 2018–23 Camry cabin filter: 3 chapters.** — [YouTube GhnkSSBKl5Y](https://www.youtube.com/watch?v=GhnkSSBKl5Y)
- **AutoZone cabin filter: 4 markers, auto-style.** — [YouTube 0eyzjVQFd-c](https://www.youtube.com/watch?v=0eyzjVQFd-c)

**Spark plugs**
- **ChrisFix: 10 chapters.** Introduction and tools, When to replace plugs, Visual inspection guide, Selecting new spark plugs, Removing old spark plugs, Gapping the new plugs, Applying lubricants, Installing new plugs, Advanced engine scenarios, Testing and conclusion. — [YouTube m_ZsWQ_WXNo](https://www.youtube.com/watch?v=m_ZsWQ_WXNo)
- **Spencer's Garage, CR-V 1.5T: 5 chapters.** Untitled, Remove the Box, Removing the Ignition Coils, Remove the Coils, Installation. — [YouTube li72HnX-j-U](https://www.youtube.com/watch?v=li72HnX-j-U)
- **603 Mechanic vids, CR-V: 8 chapters.** Intro, Tools Needed, Remove hoses, Clean coil packs, Do one at a time, What spark plugs to use, Reinstalling spark plugs, Reinstalling coil packs. — [YouTube lcLV0oFakpk](https://www.youtube.com/watch?v=lcLV0oFakpk)

**Tire rotation**
- **Home Depot: 6 numbered step chapters.** "Step 1: Determine tire type", "Step 2: Loosen lug nuts", "Step 3: Lift vehicle", "Step 4: Rotate tires", "Step 5: Lower vehicle", "Step 6: Tighten lug nuts". — [YouTube tFOuYqr65uc](https://www.youtube.com/watch?v=tFOuYqr65uc)
- **O'Reilly: 12 chapters.** Four pattern chapters (FWD, RWD, AWD, Directional), then Inspect Your Tires, Park Your Vehicle, Remove Your Wheels, Rotate Your Tires, Inspect Braking Components, Reattach Your Wheels, Tips. — [YouTube kEdY6eeaCh8](https://www.youtube.com/watch?v=kEdY6eeaCh8)
- **Royalty Auto Service: 10 chapters,** including Preparing for the job, Removing the tires, Tire inspection and depth, Performing the rotation, Reinstallation and torque. — [YouTube V6IFaHZyyCk](https://www.youtube.com/watch?v=V6IFaHZyyCk)
- **ChrisFix tire change: 6 chapters.** Preparation and safety, Loosening the lug nuts, Lifting the vehicle, Removing the tire, Installing the tire, Lowering and final torque. — [YouTube 314HE4aMG-g](https://www.youtube.com/watch?v=314HE4aMG-g)

### Gaps
- Several chapter sets may be auto-generated, and yt-dlp does not say which.
- No chapters exist for ChrisFix "How to Replace your Air Filter", the 603 Mechanic Camry engine air filter video, or Spencer's Garage / Vinnie T CVT.
- Engineering Explained and Scotty Kilmer have only auto "key moments".

## Cross-source pattern

### Takeaway
Typical top-level step counts by job:

| Job | Top-level steps | Notes |
|---|---|---|
| Oil change | 6–11 (median about 10) | Outliers: Haynes blog and Honda OM at 13–16, and 38 micro-chapters |
| Coolant | 5–8 | Hybrid adds an inverter loop and maintenance mode, giving 10–12. Toyota RM has 3 top-level steps; Honda SI has 8 sub-procedures |
| CVT drain and fill | 5–6 | |
| Rear differential | 4–7 | |
| Engine air filter | 3–6 | |
| Cabin air filter | 3–6 | Toyota OM: 5 |
| Spark plugs | 5–10 (typically 8) | |
| Tire rotation | 6–7 | Home Depot: determine pattern, loosen, lift, rotate, lower, tighten |

In every case each top-level step groups actions at one location, on one component, or in one phase. Each action is one bullet or sentence.

### Cited Findings
- See the sections above: [iFixit 185979](https://www.ifixit.com/Guide/How+To+Change+the+Engine+Oil+on+Your+2018%E2%80%932024+Toyota+Camry/185979), [Mobil](https://www.mobil.com/en/lubricants/for-personal-vehicles/auto-care/vehicle-maintenance/how-to-change-oil-in-car), [eBay Motors](https://www.ebay.com/motors/diy/change-engine-oil), [Family Handyman](https://www.familyhandyman.com/project/how-to-change-car-oil/), [Haynes UK](https://uk.haynes.com/blogs/tips-tutorials/engine-oil-and-filter-change), [Honda OM](https://techinfo.honda.com/rjanisis/pubs/OM/AH/ATLA2121OM/enu/ATLA2121OM.pdf), [tocamry Toyota RM](https://www.tocamry.com/coolant-3615.html), [YouTube tFOuYqr65uc](https://www.youtube.com/watch?v=tFOuYqr65uc), [YouTube YzgVKO2-QBw](https://www.youtube.com/watch?v=YzgVKO2-QBw)

### Inferences
- **Common phase names:** Prepare / Gather tools, Raise / Lift and secure, Remove under-cover / splash shield, Drain, Replace filter, Reinstall plug / cover, Refill / Add, Bleed (coolant), Check level / leaks, Lower, Reset maintenance reminder, Recycle / Log. Video chapters use the same names more tersely ("Prep, Drain, Fill").
- **How trivial actions are handled:**
  - **Engine off / power off and warm-up:** a numbered step in OEM owner's manuals (Toyota "Turn the power switch off", Honda "Run the engine…then turn the engine off"). In iFixit, retail and video guides they are folded in or appear as a note. Warm-up becomes its own step mainly for CVT jobs (iFixit Maxima).
  - **Chocks and parking brake:** first bullets of the lift step.
  - **Opening the hood and removing the fill cap:** folded into another step, except in micro-step guides.
  - **Gathering parts:** an unnumbered list before step 1, or iFixit's step 1.
  - **Lowering:** its own step with ramps or stands (Mobil, Haynes, Home Depot, Big Dog), otherwise a bullet (Accord, eBay).
  - **Disposal:** the last step (Mobil, Haynes, Family Handyman), the conclusion (iFixit), a sidebar NOTICE (Honda OM), or omitted (eBay, Honda SI).
- **Sub-steps:** rare in consumer guides, where variants appear as bold paragraphs or note/caution bullets. OEM documents use indented spec sub-points (Honda "u") or a two-level heading-and-numbered-step structure (Honda SI, Toyota RM).
- **The extremes are both used in practice:** 13–38 micro-steps (owner's manual, MINUTE DIY, CR-V iFixit) and 3–6 phase steps (Gibby's "Prep / Drain / Fill", Toyota RM, Accord iFixit). The authored middle ground is iFixit's current car series: 6–11 steps of 2–5 one-action bullets, each step tied to one video segment.

### Gaps
- No primary Haynes or Chilton paragraph counts.
- No Toyota TIS text for A25A-FXS oil, inverter coolant or transaxle fluid.
- No step lists from O'Reilly, AutoZone, Advance, Valvoline, Castrol, Pennzoil, Popular Mechanics or Car and Driver, because the pages were blocked or not found.
