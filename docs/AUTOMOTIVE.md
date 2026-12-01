# Automotive source register and coverage

Each technical value in the app carries a source and section. The structured register lives in `src/content/sources.ts` and procedure content under `src/content/catalog.ts`. Source review date November 30, 2026. The Toyota guide, Toyota owner’s manual, Honda owner’s manual and factory lookups apply to the specific U.S. configurations described in the README unless a source explicitly narrows its build range.

## Toyota schedules

The locally retrieved original scan images on the manual mirror were machine-transcribed and compared against the sections linked below. Text recognition can misread numerals. The 100k/120-month and 150k/180-month distinction comes from the coolant footnote and explanation, not the generic word “engine/inverter” in the service line. The primary log ends at 120k. Later ordinary cycles are explicitly projected; for spark plugs only the published 120k service is modeled. Coolant follows its explicit first/subsequent interval.

| Printed page | Milestones | Distinct entries and checks |
|---|---|---|
| [40](https://www.carmanualsonline.info/img/14/42477/w960_42477-41.png) | 5k, 10k | Basic checks, rotation, hybrid filter inspection; 10k adds cabin filter and engine oil/filter. |
| [41](https://www.carmanualsonline.info/img/14/42477/w960_42477-42.png) | 15k | Steering, ball joints, hoses, axles, exhaust, engine/inverter cooling and radiators. |
| [42](https://www.carmanualsonline.info/img/14/42477/w960_42477-43.png) | 20k, 25k | 20k hybrid intake cleaning; 25k interim oil conditions. |
| [43](https://www.carmanualsonline.info/img/14/42477/w960_42477-44.png) | 30k | Adds engine filter; fuel tank, vent and cap checks; transaxle leaks; measured brake inspection. |
| [44](https://www.carmanualsonline.info/img/14/42477/w960_42477-45.png) | 35k, 40k | 40k hybrid intake cleaning and regular 10k items. |
| [45](https://www.carmanualsonline.info/img/14/42477/w960_42477-46.png) | 45k | Expanded 15k checks. |
| [46](https://www.carmanualsonline.info/img/14/42477/w960_42477-47.png) | 50k, 55k | Standard 10k and interim maintenance. |
| [47](https://www.carmanualsonline.info/img/14/42477/w960_42477-48.png) | 60k | Expanded 30k checks, hybrid intake cleaning; heavy-use fluid change. |
| [48](https://www.carmanualsonline.info/img/14/42477/w960_42477-49.png) | 65k, 70k | Standard interim and 10k maintenance. |
| [49](https://www.carmanualsonline.info/img/14/42477/w960_42477-50.png) | 75k | Expanded 15k checks. |
| [50](https://www.carmanualsonline.info/img/14/42477/w960_42477-51.png) | 80k, 85k | 80k hybrid intake cleaning and 10k service; 85k interim. |
| [51](https://www.carmanualsonline.info/img/14/42477/w960_42477-52.png) | 90k | Expanded 30k checks. |
| [52](https://www.carmanualsonline.info/img/14/42477/w960_42477-53.png) | 95k, 100k | Initial engine coolant at 100k, including 20k intake cleaning. |
| [53](https://www.carmanualsonline.info/img/14/42477/w960_42477-54.png) | 105k | Expanded 15k checks; exact coolant footnote. |
| [54](https://www.carmanualsonline.info/img/14/42477/w960_42477-55.png) | 110k, 115k | Standard 10k and interim maintenance. |
| [55](https://www.carmanualsonline.info/img/14/42477/w960_42477-56.png) | 120k | Spark plugs, expanded 30k checks, intake cleaning, heavy-use transaxle fluid. |

Toyota footnotes apply modifications to specific items. Dust brings air filter/underbody checks and faster oil servicing. Heavy loading adds chassis checks and the 60k/120k transaxle changes. Repeated short cold trips and extensive idling add interim oil service and do not activate the other condition branches. A regional additive is opt-in for Hawaii/Puerto Rico. The trim, VIN and factory towing authorization should be confirmed independently before buying parts or towing.

## Honda codes and service

The U.S. code table and exceptions come from the [2021 gasoline CR-V owner’s manual, pp. 572–574](https://cdn.dealereprocess.org/cdn/servicemanuals/honda/2021-crv.pdf). The Canadian table and CR-V Hybrid table were excluded. The app accepts displayed subitems individually, associates AWD item 6 with the rear differential, and records physical resets only when all mapped actions in an item are recorded as complete. This never sends a command to the car. Exceptions use prior applicable records when available, with a history-needed status where the baseline is uncertain. The Honda manual explicitly directs owners to a dealer for CVT service and describes its oil service access separately with a dealer recommendation.

| Task group | Included | Factory/fitment boundary |
|---|---|---|
| Oils and filters | Both vehicle oil grades, refill contexts, oil/filter task distinction, engine and cabin filter service entries | Final exact filter parts, torque variant and support for each build; verify Honda and Toyota diagrams |
| Driveline | Honda AWD drain/refill capacities and fluids; Toyota WS reference capacity and special-use schedule | Workshop fill/level and plug torque, build checks, suitable lifting and support |
| Coolant | Toyota independent engine/inverter schedule and Honda item 5; named fluids | Drain quantities and factory purge verification remain open |
| Brakes | Per-corner results and inner/outer thickness, rotor readings, lines/hoses; verified Toyota pad wear limit; Honda DOT 3 | Exact installed rotor limits, runout, EPB and hybrid hydraulics, caliper torques and dedicated factory procedures |
| Tires | Per-wheel pressure and three tread readings; owner’s manual torque contexts | Exact vehicle placard, installed tire type and serviceable lift/support locations |
| Suspension, steering and CV | Visual cues, axle/position-specific checks, AWD separate from Toyota | Model-specific numerical play limits, diagnostic loading and replacement work |
| Spark plugs, valves, belt | Scheduled and condition-based catalog entries applicable to each configuration | Exact part numbers, gap, torque, belt/tensioner test and valve procedure require factory/parts confirmation |
| Body and electrical | Lamp, washer/wiper, underbody corrosion, exhaust, fuel, 12 V results and battery replacement records | Verify fitted battery chemistry/location and trim-dependent wiper/lamps before ordering |
| Hybrid air intake | Inspection and cleaning steps, see Toyota hybrid owner’s manual around p. 477 | Confirm cover variant; no traction battery housing work |

For exact part interchange and condition photography, use [Toyota Parts](https://parts.toyota.com/), [Honda DreamShop](https://dreamshop.honda.com/), the installed part and any confirmed part number. Factory documents are available through [Toyota TIS](https://techinfo.toyota.com/) and [Honda TechInfo](https://techinfo.honda.com/). Some links and tools require licenses or paid subscriptions. For each unverified procedure, the app identifies the information still needed. It does not fill missing specs using neighboring model years.

## Tire rotation applicability

| Vehicle | Matching original wheels and compatible axle sizes | Factory wheel nut torque | Final verification |
|---|---|---|---|
| Camry Hybrid LE | Front and rear swap on each side, as pictured on owner’s manual p. 455. Directional tires keep their side and direction of travel. | 76 lb-ft (103 N·m), owner’s manual tire and wheel specifications | Cold placard pressure followed by tire pressure warning system initialization. See pp. 457–459 and the display-specific follow-up. |
| CR-V AWD | Unmarked tires move front to rear on the same side, with rears crossed to the front. Directional tires stay on their side. Both patterns are pictured on owner’s manual p. 603. | 80 lb-ft (108 N·m), owner’s manual wheel replacement procedure | Set cold placard pressures and calibrate TPMS. Use the fitted display’s procedure in pp. 529–531. |

The interface requires confirmed sidewall sizes, direction markings and matching interchangeable original wheels. Different axle sizes, aftermarket wheels or uncertain fitment require separate instructions. The supported DIY workspace assumes all four wheels can be raised and supported at factory points on a hard, level surface with suitable equipment. For the Toyota, verify build applicability of the Toyota factory lift/support diagram linked in the app. For the Honda, obtain the floor-jack and safety-stand procedure for the exact vehicle through Honda Service Information. Honda bulletin 22-053, distributed by NHTSA as [MC-10227775](https://static.nhtsa.gov/odi/tsbs/2022/MC-10227775-0001.pdf), illustrates workshop lift pad contact for the listed VINs. That bulletin covers a vehicle lift. The single-wheel roadside jack instructions cover emergency wheel replacement. Neither supplies a four-stand home lifting sequence.

## Imagery and PDF design

The local diagrams and educational photos are listed in [IMAGE-COVERAGE.md](IMAGE-COVERAGE.md). The owner manuals remain source links. Original orientation diagrams and actual educational photography are identified separately. Owner inspection photos retain the session’s vehicle, step and position context. The rotation workflow also identifies the tracked tire.

The inspection report uses an original layout. Reference concepts were reviewed in [Casey Honda’s multipoint overview](https://www.caseyhonda.com/multi-point-inspection/) and the [Precision Automotive completed report](https://www.autorepairpoway.com/assets/images/multi-point-inspection.pdf) and in the handoff sample. Fonts are distributed with their included DejaVu license.
