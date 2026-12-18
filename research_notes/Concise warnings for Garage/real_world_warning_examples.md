# Real-world warning examples: how car-maintenance and repair instructions write short warnings attached to steps

Method note. The Toyota and Honda owner's manuals were read in full text from the project's local copies (extracted with pypdf). For the Toyota 2021 Camry Hybrid manual (`OM06188U.pdf`), the PDF page index equals the printed page number. For the Honda 2021 CR-V manual (`ATLA2121OM.pdf`), the printed page number is the PDF page index minus 2; printed pages are given below. iFixit text comes from the public iFixit API (`/api/2.0/guides/<id>`), which returns each bullet's type (`icon_caution`, `icon_note`, `icon_reminder`), so the bullet classification below is exact. Harbor Freight manuals were downloaded as PDFs and extracted. Word counts are whitespace-delimited and exclude signal words ("WARNING", "NOTICE"), headings and page cross-references unless stated. Items marked "(search summary, not verified verbatim)" came from search-engine summaries and were not fetched. Treat their wording as approximate.

Local manual paths:
- Toyota: `/home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf` (2021 Camry Hybrid Owner's Manual, US)
- Honda: `/home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf` (2021 CR-V Owner's Manual, US)

## Toyota and Honda owner's manuals: WARNING / CAUTION / NOTICE in do-it-yourself maintenance

### Takeaway
Both manuals keep each individual instruction short (median about 20 words for Toyota bullets and about 25 words for Honda boxes). They differ in structure. Toyota puts the situation in a bold "■When/If…" heading and follows it with a bare imperative plus a reason, often several bullets per box. Honda uses one hazard per box in a fixed three-part formula: hazard, consequence ("can be seriously hurt or killed"), then imperative. Both name the part explicitly and almost never use "it" for the hazard object.

### Cited Findings

**Signal-word definitions**
- Toyota defines only two levels: "WARNING: Explains something that, if not obeyed, could cause death or serious injury to people." and "NOTICE: Explains something that, if not obeyed, could cause damage to or a malfunction in the vehicle or its equipment." (Toyota OM06188U, p. 12). Toyota uses no CAUTION level. — [Toyota 2021 Camry Hybrid OM, p. 12](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Honda: "3DANGER You WILL be KILLED or SERIOUSLY HURT if you don't follow instructions. 3WARNING You CAN be KILLED or SERIOUSLY HURT if you don't follow instructions. 3CAUTION You CAN be HURT if you don't follow instructions." ("3" is the safety-alert symbol glyph.) Honda also uses an unlabeled NOTICE level for property damage. — [Honda 2021 CR-V OM, front matter p. 2 of PDF](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)

**Toyota structure: box → ■situation heading → ● imperative bullets**
- Engine compartment box (p. 439). The box opens with a 31-word lead-in: "The engine compartment contains many mechanisms and fluids that may move suddenly, become hot, or become electrically energized. To avoid death or serious injury, observe the following precautions." It then has three ■ subheads and 7 instructions covering moving parts, heat, flammables, fuel, the fan and eye protection. Examples:
  - "■When working on the engine compartment / ●Make sure that the "READY" indicator is off." (8 words)
  - "●Keep hands, clothing and tools away from the moving fan and engine drive belt." (14 words)
  - "●Be careful not to touch the engine, power control unit, radiator, exhaust manifold, etc. right after driving as they may be hot. Oil and other fluids may also be hot." (30 words, 2 sentences)
  - "■When working near the electric cooling fan or radiator grille / Be sure the power switch is off. With the power switch in ON mode, the electric cooling fan may automatically start to run if the air conditioning is on and/or the coolant temperature is high." (35 words, 2 sentences)
  - "■Safety glasses / Wear safety glasses to prevent flying or falling material, fluid spray, etc. from getting in your eyes." (17 words)
  — [Toyota OM p. 439](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Hybrid-specific box (p. 436): "■If the hybrid system is operating / Turn the hybrid system off and ensure that there is adequate ventilation before performing maintenance checks." (16 words, 1 sentence, imperative) — [Toyota OM p. 436](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Engine oil NOTICE (p. 446), the shortest examples in the manual:
  - "■When replacing the engine oil / ●Avoid overfilling, or the engine could be damaged." (8 words)
  - "●Be sure the engine oil filler cap is properly tightened." (10 words)
  - "■To prevent serious engine damage / Check the oil level on a regular basis." (8 words)
  - WARNING: "●Do not leave used engine oil within the reach of children." (11 words)
  — [Toyota OM p. 446](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Coolant WARNING (p. 448): "■When the hybrid system is hot / Do not remove the engine/power control unit coolant reservoir caps or the radiator cap. The cooling system may be under pressure and may spray hot coolant if the cap is removed, causing serious injuries, such as burns." (37 words, 2 sentences: prohibition, then mechanism and consequence) — [Toyota OM p. 448](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Radiator WARNING (p. 448): "■When the hybrid system is hot / Do not touch the radiator or condenser as they may be hot and cause serious injuries, such as burns." (19 words, 1 sentence) — [Toyota OM p. 448](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Coolant NOTICE (p. 448): "■If you spill coolant / Be sure to wash it off with water to prevent it from damaging parts or paint." (16 words). This is a rare case where the body uses "it" and leans on the heading for its referent. — [Toyota OM p. 448](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Washer fluid WARNING (p. 450): "Do not add washer fluid when the hybrid system is hot or operating as washer fluid contains alcohol and may catch fire if spilled on the engine, etc." (28 words, 1 sentence) — [Toyota OM p. 450](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- 12-volt battery WARNING (p. 453). This is the most multi-hazard box: a 38-word lead-in ("The 12-volt battery contains poisonous and corrosive sulfuric acid and may produce hydrogen gas which is flammable and explosive. To reduce the risk of death or serious injury, take the following precautions while working on or near the 12-volt battery:"), then 6 bullets and 6 more ■ subheads (charging location, charge rate, electrolyte first aid ×4, disconnecting, replacing). "12-volt battery" is repeated in full in almost every bullet instead of "it". Short bullets: "●Do not cause sparks by touching the 12-volt battery terminals with tools." (12 words); "●Never inhale or swallow electrolyte." (4 words); "■How to recharge the 12-volt battery / Only perform a slow charge (5 A or less). The 12-volt battery may explode if charged at a quicker rate." (20 words). Hybrid-specific: "■When disconnecting the 12-volt battery / Do not disconnect the negative (-) terminal on the body side. The disconnected negative (-) terminal may touch the positive (+) terminal, which may cause a short and result in death or serious injury." (34 words) — [Toyota OM p. 453](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Tire valve cap NOTICE (p. 472): "Be sure to put the tire valve caps back on. If a valve cap is not installed, dirt or moisture may get into the valve and cause an air leak, resulting in decreased tire inflation pressure." (36 words) — [Toyota OM p. 472](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- TPWS WARNING (p. 468): "■When initializing the tire pressure warning system / Do not initialize the tire pressure warning system without first adjusting the tire inflation pressure to the specified level. Otherwise, the tire pressure warning light may not come on even if the tire inflation pressure is low, or it may come on when the tire inflation pressure is actually normal." (50 words) — [Toyota OM p. 468](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Wheel nut WARNING (p. 474), the longest bullets found: "●Be sure to install the wheel nuts with the tapered ends facing inward. (P. 533) Installing the nuts with the tapered ends facing outward can cause the wheel to break and eventually cause the wheel to come off while driving, which could lead to an accident resulting in death or serious injury." (about 52 words); "●Never use oil or grease on the wheel bolts or wheel nuts. Oil and grease may cause the wheel nuts to be excessively tightened, leading to bolt or disc wheel damage. In addition, the oil or grease can cause the wheel nuts to loosen and the wheel may fall off, causing an accident and resulting in death or serious injury. Remove any oil or grease from the wheel bolts or wheel nuts." (72 words, 4 sentences: command, mechanism 1, mechanism 2 with consequence, remedial command) — [Toyota OM p. 474](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Hybrid battery vent WARNING (p. 480): "■When removing the air intake vent cover / Do not touch the service plug located near the air intake vent. (P. 86)" (12 words, no reason given) — [Toyota OM p. 480](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Floor jack (p. 442). The DIY section gives prose, not a box: "When using a floor jack, follow the instructions in the manual provided with the jack and perform the operation safely. When raising your vehicle with a floor jack, position the jack correctly. Improper placement may damage your vehicle or cause injury." The page shows the front and rear jack-point figures. — [Toyota OM p. 442](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Tire jack WARNING (flat-tire section, p. 526): a 21-word lead-in ("Observe the following precautions. Improper use of the tire jack may cause the vehicle to suddenly fall off the jack, leading to death or serious injury.") followed by 9 bullets. Each bullet is a bare imperative with no reason: "●Put the jack properly in its jack point." (8 words); "●Do not put any part of your body under the vehicle while it is supported by the jack." (18 words); "●Do not start the hybrid system or drive the vehicle while the vehicle is supported by the jack." (18 words); "●Use a jack stand if it is necessary to get under the vehicle." (13 words); "●When lowering the vehicle, make sure that there is no-one near the vehicle. If there are people nearby, warn them vocally before lowering." (23 words). NOTICE on the same page: "When jacking up the rear of the vehicle, make sure not to position the jack under the bracket shown in the illustration near the rear jack point, as the vehicle body may be damaged." (34 words; it points to the figure). — [Toyota OM p. 526](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Flat tire WARNING (p. 532): "●Do not touch the disc wheels or the area around the brakes immediately after the vehicle has been driven." (19 words), then 2 explanatory sentences. — [Toyota OM p. 532](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Conditional "stop" phrasing in Toyota: "●If the cover cannot be firmly closed, stop using the electronic key and stow the key in the place where children cannot reach, and then contact your Toyota dealer." (key battery, p. 483); "■If tire inflation pressure of each tire becomes low while driving / Do not continue driving, or your tires and/or wheels may be ruined." (p. 469). — [Toyota OM pp. 469, 483](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)

**Honda structure: one hazard per box, hazard → consequence → imperative**
- General formula boxes (Safety When Performing Maintenance, p. 567): "Improperly maintaining this vehicle or failing to correct a problem before driving can cause a crash in which you can be seriously hurt or killed. / Always follow the inspection and maintenance recommendations according to the schedules in this owner's manual." — [Honda 2021 CR-V OM p. 567](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
- Honda general maintenance safety list (p. 567) uses a hazard bullet followed by an action sub-bullet ("u" glyph): "• Be aware that hot parts can burn you. / u Make sure to let the engine and exhaust system cool thoroughly before touching vehicle parts." and "• Be aware that moving parts can injure you. / u Do not start the engine unless instructed, and keep your hands and limbs away from moving parts." The page opens with an autonomy statement: "we cannot warn you of every conceivable hazard that can arise in performing maintenance. Only you can decide whether you should perform a given task." — [Honda OM p. 567](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
- Hood support rod WARNING (p. 576): "The hood support rod can become very hot due to heat from the engine. / To ensure against possible burns, do not handle the metal section of the rod: Use the foam grip instead." (33 words; it names the safe alternative) — [Honda OM p. 576](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
- Engine oil NOTICE (p. 579): "Do not fill the engine oil above the upper mark. Overfilling the engine oil may result in leaks and engine damage." (21 words, imperative then consequence) — [Honda OM p. 579](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
- Oil disposal NOTICE (p. 580): "You may damage the environment if you do not dispose of the oil in a suitable way. If you are changing the oil by yourself, appropriately dispose of the used oil. Put the oil in a sealed container and take it to a recycling center. Do not throw the oil away into a garbage can or onto the ground." (about 60 words) — [Honda OM p. 580](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
- Coolant WARNING (p. 582): "Removing the reserve tank cap while the engine is hot can cause the coolant to spray out, seriously scalding you. / Always let the engine and radiator cool down before removing the reserve tank cap." (34 words, 2 sentences; consequence first, then action; part named twice) — [Honda OM p. 582](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
- Coolant NOTICE (p. 583): "Pour the fluid slowly and carefully so you do not spill any. Clean up any spills immediately; they can damage components in the engine compartment." (25 words) — [Honda OM p. 583](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
- Wiper NOTICEs (pp. 592, 594): "Avoid dropping the wiper arm onto the windshield, it may damage the wiper arm and/or the windshield." (17 words); "Avoid dropping the wiper arm; it may damage the rear window." (11 words; "it" refers to the act of dropping, not the part). — [Honda OM pp. 592, 594](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
- Tire WARNING (p. 596): "Using tires that are excessively worn or improperly inflated can cause a crash in which you can be seriously hurt or killed. / Follow all instructions in this owner's manual regarding tire inflation and maintenance." (34 words) — [Honda OM p. 596](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
- Battery WARNING (p. 605): "The battery gives off explosive hydrogen gas during normal operation. / A spark or flame can cause the battery to explode with enough force to kill or seriously hurt you. / When conducting any battery maintenance, wear protective clothing and a face shield, or have a skilled technician do it." (48 words, 3 sentences). The adjacent Prop 65 sidebar: "WARNING: Battery post, terminals, and related accessories contain lead and lead compounds. Wash your hands after handling." (16 words) — [Honda OM p. 605](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
- Jack WARNING (flat tire, p. 622): "The vehicle can easily roll off the jack, seriously injuring anyone underneath. / Follow the directions for changing a tire exactly and never get under the vehicle when it is supported only by the jack." (34 words) — [Honda OM p. 622](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
- Jack sidebar (p. 622), a plain list with no signal word: "Do not use the jack with people or luggage in the vehicle. … • Do not use while the engine is running. • Use only where the ground is firm and level. • Use only at the jacking points. • Do not get in the vehicle while using the jack. • Do not put anything on top of or underneath the jack." Each bullet is 6–10 words and drops the subject ("Use only at the jacking points."). — [Honda OM p. 622](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
- Jack NOTICE with a stop condition (p. 619): "Do not use the jack if it doesn't work properly. Call your dealer or a professional towing service." (18 words) — [Honda OM p. 619](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
- Tire chains NOTICE (p. 604) has an embedded stop rule: "Stop driving if they are hitting any part of the vehicle." — [Honda OM p. 604](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)

**Word-count summary (computed from the instructions quoted above)**
- Toyota, 27 individual bullets or box bodies: median 20 words, range 8–72. Honda, 13 boxes: median 25 words, range 11–48. — computed from [Toyota OM](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf) and [Honda OM](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)

### Inferences
- Toyota's ■ heading does the work of a condition ("When the hybrid system is hot", "If you spill coolant"), so the body can open with an imperative. This maps directly onto a step-attached warning: the step already supplies the situation, so the warning only needs the command and reason.
- Honda's formula reliably produces 2-sentence, 25–35-word boxes, but the stock consequence clause ("can cause a crash in which you can be seriously hurt or killed") and the generic "follow all instructions in this owner's manual" make about half of each box non-specific. The task-specific Honda boxes (coolant, hood rod, jack) are the strongest because they name the part, the hazard mechanism and one concrete action.
- Both manufacturers avoid "it" for the hazard object and repeat the full part name ("the reserve tank cap", "the 12-volt battery") even within a single box, which favors clarity over brevity. Where "it" appears, it refers to an action or to the heading's noun.
- Toyota mixes hazards inside one WARNING box (engine compartment: 5 hazards; battery: about 12 instructions). Honda keeps one hazard per box. In both, the individual imperative is short; the multi-hazard boxes are long only in aggregate.

### Gaps
- The Toyota air cleaner filter DIY content in this manual appears only as a NOTICE about driving without the filter (p. 439, 18 words). No WARNING is attached to air-filter replacement steps. The Honda CR-V manual's air cleaner section was not separately checked for a NOTICE.
- The Toyota "Owner's Manual Supplement / Scheduled Maintenance Guide" (`T-MMS-21CamryHV.pdf`) and the Honda Minder PDF were not mined. They are schedule documents and unlikely to contain step warnings.

## iFixit car guides: caution bullets in oil change, jacking and coolant guides

### Takeaway
iFixit attaches cautions as typed bullets (`icon_caution`) inside the step text, one hazard per bullet, usually 1–2 sentences of 8–30 words (median about 22). The imperative comes first and a short consequence follows. Newer guides use far fewer cautions than older ones; the 2018–2024 Camry oil change has only 2.

### Cited Findings
- iFixit's own definition: "Caution: This bullet is used to indicate when something is particularly important or dangerous. These bullets help users take heed when dealing with that step." Note bullets carry "additional (supplemental) noteworthy information beyond the step instruction(s)", and Reminder bullets carry "something in the process that they might otherwise forget." — [Dozuki/iFixit "How to Format and Use Bullets" (guide 6434)](https://about.ifixit.com/Guide/How+to+Format+and+Use+Bullets/6434)
- iFixit's education material says special bullets should be used sparingly because overuse makes them lose effect (search summary, not verified verbatim). — [iFixit EDU: Include Visual Elements](https://edu.ifixit.com/include-visual-elements)
- 2018–2024 Camry (2.5 L) oil change, all `icon_caution` bullets: Step 2 "Raise and secure the vehicle": "Leave the jack in place as backup support and shake the car to confirm stability." (15 words; two imperatives, no consequence stated). Step 5 "Drain the engine oil": "Avoid hot oil splashes when removing the plug." (8 words). The torque-related advice is filed as notes, not cautions: "Snug the plug with the ratchet only a few degrees past contact avoiding overtightening." The intro has no safety paragraph; step 1 says "Put on safety glasses and protective gloves and keep rags and paper towels handy." — [iFixit guide 185979](https://www.ifixit.com/Guide/How+To+Change+the+Engine+Oil+on+Your+2018%E2%80%932024+Toyota+Camry/185979)
- 1997–2001 Camry V6 oil change, `icon_caution` bullets:
  - Step 3: "'''Never''' work underneath a car that is only supported by a jack. The jack may slip or fail, resulting in serious injury or death." (24 words; bold "Never")
  - Step 5: "Always wear protective gloves and eyewear when working with motor oil. Be careful if your car has been running recently as the engine, transmission and exhaust may be very hot. Keep rags or towels nearby to wipe up any spills." (40 words, 3 hazards in one bullet)
  - Step 6: "Only tighten the drain plug until it is snug. Over-tightening the oil drain plug can strip the threads or crack the oil pan." (23 words)
  - Step 7: "Be careful if the engine has been running recently. The engine and exhaust manifold may be very hot." (18 words)
  - Step 9: "Do not over-tighten or you may strip the oil filter threads." (11 words)
  - Step 14: "Make sure there is no one under the car before removing the jack stand and lowering the car!" (18 words)
  — [iFixit guide 6392](https://www.ifixit.com/Guide/1997+1998+1999+2000+2001+Toyota+Camry+Oil+Change+(3.0+L+V6)/6392)
- "How to Jack Up a Car (or Truck)". The intro carries the main warning in bold prose: "AT NO POINT during this procedure should you get underneath the vehicle when it's supported only by a jack. Make sure the vehicle rests securely on jack stands before getting underneath it." In-step `icon_caution` bullets:
  - Step 1: "WARNING: Be sure to follow each step carefully. Failure to do so may result in serious injury or death." (generic)
  - Step 1: "Never try to raise your vehicle on soft or uneven terrain. If the ground shifts or the jack changes position unexpectedly, you could be seriously injured or killed." (28 words)
  - Step 3: "If your jack leaks fluid or shows other signs of disrepair, stop working and repair or replace your jack before you proceed." (22 words; "if … stop" form)
  - Step 5: "Do not place the jack under the oil pan, radiator, steering rack, or other non-structural components." (16 words; names the wrong parts)
  - Step 6: "Keep in mind that the angle of the vehicle will change as it is raised. Position your jack in such a way that it won't slip off the jack point." (30 words)
  - Step 7: "It's best to watch the jack where it makes contact with the vehicle to make sure it stays seated properly as you raise it." (24 words)
  - Step 9: "If you don't need to use the jack elsewhere, it's a good idea to leave it in place as added insurance."
  — [iFixit guide 67013](https://www.ifixit.com/Guide/How+to+Jack+Up+a+Car+(or+Truck)/67013)
- The iFixit 1996–2000 Honda Civic coolant flush guide is a video wrapper with no caution bullets. — [iFixit guide 93114](https://www.ifixit.com/Guide/1996+1997+1998+1999+2000+Honda+Civic+Coolant+Flush/93114)

### Inferences
- iFixit's best cautions name the specific part and failure ("strip the threads or crack the oil pan") in under 25 words, and the shortest ("Avoid hot oil splashes when removing the plug.") rely on the step context for everything else.
- iFixit uses "it" and "your jack" more freely than the OEMs ("make sure it stays seated properly as you raise it"), because the photo and step title establish the referent. This is the conversational register a beginner guide competes with.
- The weakest iFixit cautions are generic ("Be sure to follow each step carefully…") or bundle 3 hazards (step 5 of guide 6392), which supports one hazard per bullet.

### Gaps
- No iFixit guide specific to the 2021 Camry Hybrid or 2021 CR-V was checked; the 2018–2024 Camry guide covers the gas 2.5 L. No iFixit coolant guide with typed caution bullets was found within the search budget.

## Haynes/Chilton, retailer DIY guides, and jack/jack-stand manufacturer instructions

### Takeaway
Jack and stand manufacturers (Harbor Freight) embed short WARNING/CAUTION lines between numbered operating steps, using a purpose prefix ("TO PREVENT SERIOUS INJURY:") plus one imperative (9–16 words without the prefix). Those lines sit on top of a long, non-attached front list (19–28 numbered items). Retailer and Haynes web guides use "never/always" sentences inline instead of boxes. Their exact wording could only be partly verified.

### Cited Findings
- Harbor Freight Double Locking Pin Jack Stand (items DJS3T…/DJS6T…/DJS12T…, manual 58341):
  - Step-embedded: "WARNING! TO PREVENT SERIOUS INJURY: Use as matched pair to support one end of a vehicle only." (16 words after the signal word)
  - "WARNING! TO PREVENT SERIOUS INJURY: Set both the Jack Stands to the same height." (9 words after the prefix), placed right after step 8 "Gently lower the vehicle with the floor jack."
  - "WARNING! TO PREVENT SERIOUS INJURY: Do not use Jack Stands as a permanent stand for the vehicle. Use them only while making repairs, then immediately lower vehicle to the ground." (29 words)
  - "WARNING! TO PREVENT SERIOUS INJURY: If a vehicle drops on the Jack Stands (even if it is under the weight capacity limit), the principle of "dynamic loading" takes affect. The force of the weight falling may cause the Jack Stands to fail. …" (61 words; explanatory, not imperative)
  - Assembly: "CAUTION! Be alert to pinching hazard when lowering the Post." (9 words)
  - A check-and-remedy step written as procedure, not as a box: "9. Determine if the vehicle is stable. If not, raise the vehicle and reposition the Jack Stands." (16 words)
  - The front "IMPORTANT SAFETY INFORMATION" list has 28 numbered items, mixing core lifting rules ("2. Use only as an identical pair.", "7. Locate saddles at vehicle manufacturer's designated support points.", "8. Ensure the locking device is fully engaged with the column before lowering vehicle onto stands.") with generic shop advice ("18. Keep work area clean. Cluttered areas invite injuries.", "25. Stay alert. … use common sense.").
  — [Harbor Freight manual 58341](https://manuals.harborfreight.com/manuals/58000-58999/58341-193175439246.pdf)
- Harbor Freight Aluminum Racing Jack (item 64545):
  - Signal-word definitions follow ANSI ("Indicates a hazardous situation which, if not avoided, could result in death or serious injury." etc.; "NOTICE … Addresses practices not related to personal injury.").
  - Front list, short imperatives: "10. Never work on, under or around a load supported only by this device." (13 words); "13. Keep clear of load while lifting and lowering." (8); "14. Lower load slowly." (3); "15. Apply parking brake and chock tires before lifting vehicle." (9).
  - Step-embedded WARNING after step 5 (placing stands) is long and mixes four rules: "WARNING! The rated capacity of jack stands is per pair, not the individual capacities combined unless specifically noted on the product by the jack stand manufacturer. Do not exceed rated jack stand capacity. Ensure that the vehicle support points are fully seated in the saddle of both jack stands. Use a matched pair of jack stands per vehicle to support one end only. Failure to do so may result in the load suddenly falling, which may cause personal serious injury and/or property damage." (about 80 words)
  - Lowering, step 1: "Carefully remove all tools, parts, etc. from under the vehicle." Step 3 builds the limit into the step: "Slowly turn the Handle counterclockwise (never more than 1/2 full turn) to lower the vehicle onto the ground."
  — [Harbor Freight manual 64545](https://manuals.harborfreight.com/manuals/64000-64999/64545-193175560872.pdf)
- Harbor Freight capitalizes component names as defined terms that match the parts diagram ("the Post", "the Pawl", "the Handle", "Jack Stands"). — [Harbor Freight manual 58341](https://manuals.harborfreight.com/manuals/58000-58999/58341-193175439246.pdf)
- Torin/Big Red stand manuals (search summary, not verified verbatim) say never to use automotive jack stands to support both ends or one side of a vehicle, and that the rated capacity is per pair only. The manual page returned HTTP 403. — [Torin owner's manual listing (manualmachine)](https://manualmachine.com/torin/t46002/22133205-owners-manual)
- Haynes web tips (search summary, not verified verbatim): never rely on a jack alone while working underneath a car, always use axle stands; check the manual for jacking positions; the spare-wheel jack is only for roadside tyre changes; chock the wheels not being removed. — [Haynes: How to work under your car safely](https://us.haynes.com/blogs/tips-tutorials/how-work-under-your-car-safely); [Haynes: 5 things you must do when working under a car](https://haynes.com/en-gb/tips-tutorials/5-things-you-must-do-when-working-under-car)
- Home Depot's car-jack guide (search summary, not verified verbatim) says to never use the jack to hold the car in place while you are under it, and to lower by raising the car an inch or two, removing the stands, then lowering slowly. — [Home Depot: How to Use a Car Jack and Jack Stands](https://www.homedepot.com/c/ah/how-to-use-a-car-jack/9ba683603be9fa5395fab901084d11e)
- eBay Motors and US Army guidance (search summary, not verified verbatim): "NEVER get under a vehicle supported by a jack" and "NEVER use something like a cinder block"; push on the car from several angles to check it cannot fall; a floor jack alone is unsafe because its seals can fail. — [eBay Motors blog](https://www.ebay.com/motors/blog/?p=1155189); [army.mil article](https://www.army.mil/article-amp/172494)

### Inferences
- The manufacturer pattern most transferable to a step UI is "purpose prefix + one imperative" placed right after the step it governs ("Set both the Jack Stands to the same height."). The purpose prefix can be dropped when the UI already marks the line as a warning.
- Harbor Freight's best stop-condition text is written as a procedure step ("Determine if the vehicle is stable. If not, raise the vehicle and reposition the Jack Stands."), not as a warning box. That supports putting "if … then" checks into the step body.
- The 28-item front lists show what to avoid: generic advice ("stay alert", "keep work area clean") mixed with the few rules that matter.

### Gaps
- AutoZone and Mobil DIY oil-change pages were not retrieved (the AutoZone search returned no AutoZone page; Advance Auto's content host failed DNS). No verbatim retailer warning boxes were captured.
- Haynes and Chilton printed-manual "Safety first!" pages (the DO/DON'T list) were not found online verbatim.
- Craftsman and Big Red stand manuals were not retrieved verbatim.

## Aviation or fleet maintenance task cards: how a step-attached warning is phrased

### Takeaway
Aviation practice (ASD-STE100 Simplified Technical English) says a safety instruction should start with a clear command or condition, and instruction sentences should be 20 words or fewer. No verbatim AMM task-card warning could be retrieved within budget.

### Cited Findings
- ASD-STE100 rules as summarized on Wikipedia: "Start safety instructions with a clear command or condition."; "Write short sentences: no more than 20 words in instructions (procedures) and 25 words in descriptive texts."; "Write one instruction per sentence."; "Use the active voice." Dictionary example: "TO PREVENT ACCIDENTS, MAKE SURE THAT THE PINS ARE INSTALLED." (10 words; purpose clause plus command, the same shape as Harbor Freight's "TO PREVENT SERIOUS INJURY:"). — [Wikipedia: Simplified Technical English](https://en.wikipedia.org/wiki/ASD-STE100)
- The ASD FAQ (search summary, not verified verbatim) says STE lets writers produce WARNINGS and CAUTIONS, but legal departments sometimes control safety-instruction content. — [ASD-STE100 FAQ](https://www.asd-ste100.org/STE_faq.html)
- Non-STE "before" example of an aviation warning: "THE SYNTHETIC LUBRICATING OIL USED IN THIS ENGINE CONTAINS ADDITIVES WHICH, IF ALLOWED TO COME INTO CONTACT WITH THE SKIN FOR PROLONGED PERIODS, CAN BE TOXIC THROUGH ABSORPTION" (28 words, one sentence, no command). The article uses it to show a warning that does not start with an action. — [IEEE ProComm: Implementing STE, Part 1](https://procomm.ieee.org/how-to-implement-simplified-technical-english-and-write-clearer-documentation-with-the-thumbs-up-technique-part-13/)
- ANSI Z535.6 (product manuals) distinguishes embedded safety messages, placed within the procedure step they apply to, from grouped or section messages. It does not dictate the wording of individual messages (secondary summary via search, not verified verbatim). — [InCompliance: ANSI Z535.6 Manuals in Focus](https://incompliancemag.com/ansi-z535-6-manuals-in-focus/)
- Navy aviation safety material (search summary, not verified verbatim) defines a warning as a procedure or practice that could result in injury or death if not followed, and a caution as one that could lead to equipment damage. — [Naval Safety Command SA 26-08](https://navalsafetycommand.navy.mil/Portals/100/Documents/SA%2026-08%20Aviation%20Maintenance%20Injuries.pdf)

### Inferences
- The aviation rule "start with a command or condition" agrees with what the best automotive examples already do ("Do not remove…", "If your jack leaks fluid…, stop…"). The 20-word ceiling per sentence matches the Toyota/iFixit median of about 20–22 words per instruction.

### Gaps
- No verbatim Boeing/Airbus AMM or Cessna maintenance-manual task-card WARNING was retrieved. ManualsLib returned the 172R POH rather than the maintenance manual, and Scribd copies were not fetchable. The full ASD-STE100 text (rule section 5, safety instructions) was not accessed.
- No fleet (truck/bus) maintenance task-card examples were found.

## Patterns: length, naming vs "it", "if … stop", mixing hazards, good short examples

### Takeaway
Across all sources, a good step-attached warning is 1–2 sentences and about 8–25 words. It starts with an imperative (or an "If [condition], stop/…" clause), names the part outright, and adds a short concrete consequence or mechanism. Long warnings come from stock death-or-injury clauses, multi-hazard bundling and generic "follow all instructions" sentences, not from the core instruction.

### Cited Findings
- Length: Toyota median 20 words (8–72, n=27); Honda median 25 (11–48, n=13); iFixit median 22 (8–40, n=13); Harbor Freight step warnings median 16 (9–61, n=7). Counts are from the verbatim items above. — [Toyota OM](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf); [Honda OM](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf); [iFixit 6392](https://www.ifixit.com/Guide/1997+1998+1999+2000+2001+Toyota+Camry+Oil+Change+(3.0+L+V6)/6392); [iFixit 67013](https://www.ifixit.com/Guide/How+to+Jack+Up+a+Car+(or+Truck)/67013); [HF 58341](https://manuals.harborfreight.com/manuals/58000-58999/58341-193175439246.pdf)
- Sentence structure:
  - Toyota: an imperative first sentence followed by a reason sentence ("Do not … . The cooling system may be under pressure …"), or one sentence with "as/or" ("Avoid overfilling, or the engine could be damaged.").
  - Honda: consequence first ("Removing the reserve tank cap while the engine is hot can cause the coolant to spray out, seriously scalding you."), then "Always/never" imperative.
  - iFixit: imperative + consequence ("Do not over-tighten or you may strip the oil filter threads.").
  - Harbor Freight / STE: purpose + imperative ("TO PREVENT SERIOUS INJURY: Set both the Jack Stands to the same height.").
  — sources as above
- Imperative vs conditional: most items are imperative. Conditionals appear mainly as headings in Toyota ("■When the hybrid system is hot") or as "if … stop / do not use" rules: Honda "Do not use the jack if it doesn't work properly."; iFixit "If your jack leaks fluid or shows other signs of disrepair, stop working and repair or replace your jack before you proceed."; Harbor Freight "Determine if the vehicle is stable. If not, raise the vehicle and reposition the Jack Stands."; Toyota "If the cover cannot be firmly closed, stop using the electronic key…". — [Honda OM p. 619](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf); [iFixit 67013](https://www.ifixit.com/Guide/How+to+Jack+Up+a+Car+(or+Truck)/67013); [HF 58341](https://manuals.harborfreight.com/manuals/58000-58999/58341-193175439246.pdf); [Toyota OM p. 483](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
- Naming vs pronouns:
  - OEMs name the hazard object in full and repeat it rather than use "it" (Toyota battery box repeats "12-volt battery" about 10 times; Honda "removing the reserve tank cap" appears twice in a 34-word box).
  - "It" is used for an action or for a referent set by the heading (Honda "Avoid dropping the wiper arm; it may damage the rear window."; Toyota "■If you spill coolant / Be sure to wash it off").
  - iFixit uses "it" more freely, backed by photos ("make sure it stays seated properly as you raise it").
  - Harbor Freight capitalizes part names to match the parts diagram.
  — sources as above
- Mixing hazards:
  - Toyota bundles many hazards per box (engine compartment p. 439; battery p. 453; tire jack p. 526 with 9 bullets) but keeps one instruction per bullet.
  - Honda keeps one hazard per box.
  - iFixit mostly keeps one per bullet; the exception (guide 6392 step 5: PPE + hot parts + spills, 40 words) is its longest.
  - The Harbor Freight 64545 step warning bundles 4 rules into about 80 words.
  — sources as above
- Good short examples (≤13 words, verbatim):
  - "Avoid overfilling, or the engine could be damaged." (8) — [Toyota OM p. 446](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
  - "Avoid hot oil splashes when removing the plug." (8) — [iFixit 185979](https://www.ifixit.com/Guide/How+To+Change+the+Engine+Oil+on+Your+2018%E2%80%932024+Toyota+Camry/185979)
  - "Make sure that the "READY" indicator is off." (8) — [Toyota OM p. 439](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
  - "Put the jack properly in its jack point." (8) — [Toyota OM p. 526](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
  - "Set both the Jack Stands to the same height." (9) — [HF 58341](https://manuals.harborfreight.com/manuals/58000-58999/58341-193175439246.pdf)
  - "Be alert to pinching hazard when lowering the Post." (9) — [HF 58341](https://manuals.harborfreight.com/manuals/58000-58999/58341-193175439246.pdf)
  - "Do not over-tighten or you may strip the oil filter threads." (11) — [iFixit 6392](https://www.ifixit.com/Guide/1997+1998+1999+2000+2001+Toyota+Camry+Oil+Change+(3.0+L+V6)/6392)
  - "Avoid dropping the wiper arm; it may damage the rear window." (11) — [Honda OM p. 594](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)
  - "Do not touch the service plug located near the air intake vent." (12) — [Toyota OM p. 480](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
  - "Do not cause sparks by touching the 12-volt battery terminals with tools." (12) — [Toyota OM p. 453](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
  - "Use a jack stand if it is necessary to get under the vehicle." (13) — [Toyota OM p. 526](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
  - "Never work on, under or around a load supported only by this device." (13) — [HF 64545](https://manuals.harborfreight.com/manuals/64000-64999/64545-193175560872.pdf)
- Good two-sentence examples (command + specific consequence, ≤25 words):
  - "Only tighten the drain plug until it is snug. Over-tightening the oil drain plug can strip the threads or crack the oil pan." (23) — [iFixit 6392](https://www.ifixit.com/Guide/1997+1998+1999+2000+2001+Toyota+Camry+Oil+Change+(3.0+L+V6)/6392)
  - "Never work underneath a car that is only supported by a jack. The jack may slip or fail, resulting in serious injury or death." (24) — [iFixit 6392](https://www.ifixit.com/Guide/1997+1998+1999+2000+2001+Toyota+Camry+Oil+Change+(3.0+L+V6)/6392)
  - "Only perform a slow charge (5 A or less). The 12-volt battery may explode if charged at a quicker rate." (20) — [Toyota OM p. 453](file:///home/aspores/stacks/garage/public/guide/local-manuals/OM06188U.pdf)
  - "Do not fill the engine oil above the upper mark. Overfilling the engine oil may result in leaks and engine damage." (21) — [Honda OM p. 579](file:///home/aspores/stacks/garage/public/guide/local-manuals/ATLA2121OM.pdf)

### Inferences
- A step-attached warning template supported by all four traditions: **[Imperative naming the part/action] + [optional short reason naming the concrete failure]**, 1–2 sentences, at most about 20 words per sentence. Use "If [observable condition], stop and [action]." for stop conditions.
- The situation or heading clause (Toyota "■When the hybrid system is hot") can be supplied by the step itself, which removes the need for "When working on…" lead-ins.
- Stock severity phrases ("which could lead to an accident resulting in death or serious injury") account for 10–20 words in many OEM items. Removing them is the main lever for shortening without losing the specific hazard, as long as a concrete consequence ("can spray hot coolant", "may slip or fail") remains.
- Naming the part (not "it") is the norm in OEM text. "It" is acceptable when the step's photo or title fixes the referent (iFixit practice), but the hazard object itself is usually spelled out.

### Gaps
- No user-testing data was found on which of these phrasings beginners comprehend fastest; the patterns above are descriptive, not validated.
- The counts are a purposive sample of DIY-relevant items, not a census of every warning in each manual (Toyota has about 132 WARNING headings and Honda about 59 WARNING occurrences in total).
