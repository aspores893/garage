# crv-awd — routine maintenance guide

Machine-readable operation JSON is authoritative. Professional operations describe the service and measurements; no unrelated repairs. Exact installed components and physical setup remain prerequisites.



## H-AIR-FILTER — Engine air filter

Schedule: {'codes': ['2'], 'has_exception': True, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: conditional_on_exact_access_and_source

Location: Airbox connected to intake duct in engine bay

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, correct clip or screw tool

Parts/consumables: Correct dry filter when replacement scheduled

1. Engine OFF, identify air cleaner housing in exploded view and remove housing cover as required. Remove element, inspect damage or clogging. Do not clean Honda element with compressed air.

2. Remove debris from box without introducing dirt downstream. Fit correct element and restore covers/ducts. If idle fluctuates, perform H-IDLE diagnosis. Reset code 2 only when all represented items completed.

Measurements: Visual; do not judge solely by color or light transmission

Acceptable: Intact pleats and seal; no gaps

Developing: Loaded dust, distorted pleats or damaged seal

Stop: Torn or missing element, debris past clean side; correct before use

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual clips/fasteners and correct filter part need physical confirmation.

Sources: H-MM, GEN, H-OFFLINE-20538, H-OFFLINE-20539, H-OFFLINE-20540



## H-BALL-JOINT — Ball joint and dust cover inspection

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_professional_for_play_test

Location: Front lower control arm to steering knuckle; rear joints if specified

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror; play test needs correct support

Parts/consumables: None for inspection

1. With secure support per OEM and qualified equipment (vehicle can shake strongly), remove front wheel. Inspect suspension fasteners and bushings for looseness/deterioration. Hold outer lower arm and move up/down to detect abnormal noise/wobble.

2. Inspect ball joint boot for weakness, cracks, damage or grease leakage; factory directs replacement for abnormal joint/boot. Restore wheel.

Measurements: Visual plus factory loaded play test

Acceptable: Intact sealed boot, no abnormal movement established

Developing: Cracks or grease seepage

Stop: Separation, obvious looseness or steering instability; tow/evaluate

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: User support equipment not established for strong-shaking test; professional for joint movement test.

Sources: H-MM, GEN, H-OFFLINE-18159



## H-BATTERY — 12 V battery condition

Schedule: supporting owner care, not scheduled as a standalone operation

Scope: supporting_owner_care_or_prerequisite

Execution: owner_visual_professional_if_damage

Location: Underhood 12 V starting battery; read installed label.

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Vehicle-specific tools; see steps

Parts/consumables: None for inspection

1. Engine OFF, identify underhood 12V battery and negative-terminal monitoring sensor. Monthly check terminals for corrosion; inspect case, hold-down and connections, no shorting. If sensor warning, professional inspection. Use protection and no sparks.

2. Record actual label chemistry/CCA and temperature before suitable battery test. Do not disconnect merely to inspect; Honda p606 requires both cables disconnected for charging, negative first and reconnected last. Disconnect can reset audio/clock and trigger reinitialization.

Measurements: Qualitative; battery values only with appropriate test method

Acceptable: Secure clean terminals, tester pass

Developing: Corrosion, weak test or repeated low voltage

Stop: Swollen or leaking case, hot terminal, HV warning or uncertain polarity; stop. No HV battery work.

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual battery label and safe tester procedure, initializations after disconnect.

Sources: H-MM, GEN, H-OM



## H-BELT — Drive belt inspection

Schedule: {'codes': ['2'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_or_simple_owner_check; not a safety certification

Location: Accessory drive belt and auto-tensioner at accessory end of engine; use light from safe upper access or verified lower access.

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Flashlight, inspection mirror; no tools near moving belt.

Parts/consumables: None for inspection

1. Engine stopped and cool; locate belt and tensioner, inspect visible belt for cracks/damage and tensioner pointer A within range B in GHH426708.

2. If damaged or pointer outside range, replace belt. Avoid moving pulleys, do not put fingers near tensioner pinch point. Do not reset code 2 until all indicated tasks done.

Measurements: Tensioner pointer within specified marks; qualitative belt condition. No invented numerical crack threshold.

Acceptable: Intact ribs and edges, no damage or contamination, pointer within marks.

Developing: Polished surface, abrasion, age-related deterioration, uncertain pointer position.

Stop: Missing ribs, severe fraying, damaged tensioner or belt off track; arrange evaluation before use.

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Exact view/access and complete belt length depend on installed configuration; replacement is conditional repair.

Sources: H-MM, GEN, H-ENGINE, H-OFFLINE-20339



## H-BRAKE-FLUID — Brake fluid replacement

Schedule: {'codes': ['7'], 'has_exception': True, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: professional_or_supervised_qualified_setup

Location: Reservoir, hydraulic unit, each wheel bleeder

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Correct fluid, approved bleed equipment, catch bottle

Parts/consumables: Honda DOT 3

1. Professional or supervised two-person service on secure lift, Honda DOT 3 fluid, clear tube, catch bottle with clean fluid, proper wrench and low-range torque wrench. Protect paint; remove dirt around reservoir and strainer, reinstall strainer, fill MAX.

2. Sequence is driver front, passenger front, passenger rear, driver rear. Attach tube to bleeder; immerse outlet in fluid in bottle. Assistant slowly pumps several times then maintains pressure; open screw slowly; close before releasing pedal. Repeat until fresh and bubble-free; torque bleeder 8.5 N·m.

3. Check/top up reservoir after each wheel; never allow reservoir to empty. Do not combine pressure bleeder and pedal pumping. Normal replacement uses same procedure with VSA. Rear caliper hydraulic disconnect/overhaul triggers special bleed procedure, not part of normal fluid exchange.

4. Set reservoir level, fit cap, clean spills, confirm no leaks, firm pedal and safe brake operation; do not drive with spongy pedal/warnings. Reset only completed code 7.

Measurements: 8.5 N·m each bleed screw; sequence LF, RF, RR, LR.

Acceptable: Correct fluid, firm normal pedal, no leaks

Developing: Old/contaminated fluid or uncertain history

Stop: Soft pedal, air, leak, warning or wrong fluid; no driving

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Confirm actual brake assembly and brake fluid label; special rear-caliper bleed is a repair not a routine exchange.

Sources: H-MM, H-SPEC, GEN, H-OFFLINE-17496, H-OFFLINE-17498, H-OFFLINE-19217



## H-BRAKE-HOSE — Flexible brake hoses

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_or_simple_owner_check; not a safety certification

Location: Between rigid body line and caliper at every wheel

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. On safely supported vehicle, use light and mirror to follow hoses and rigid lines end-to-end, including hose bends, connections, clamps, master cylinder and VSA unit. Check hose damage, aging, leakage, interference and twist; rigid pipes for rust, bends and leaks.

2. Check joints for wetness and secure routing. Do not loosen hydraulic joints during inspection; leaks or damaged pipes/hoses require repair. Inspect caliper for leakage and abnormal pad wear.

Measurements: Visual; no universal crack size limit

Acceptable: Dry, smooth hose with intact mounting

Developing: Surface cracking, abrasion, corrosion at crimp

Stop: Bulging, wet brake fluid, exposed reinforcement or damaged fitting; tow

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Exact hidden routing access and repair torque applicability depend on installed assemblies; no line disconnection authorized for routine inspection.

Sources: H-MM, GEN, H-OFFLINE-17498



## H-BRAKE-LEVEL — Brake fluid level and condition

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: owner_visual

Location: Translucent reservoir at master cylinder/brake actuator area near firewall

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light; clean exterior rag

Parts/consumables: None for inspection

1. Park level, engine OFF. View translucent brake reservoir MIN/MAX, do not contaminate fluid. Honda Heavy Duty Brake Fluid DOT 3; temporary sealed DOT3/4 only if needed; never DOT5. If below MIN, have vehicle inspected for leaks/worn pads. Abnormal braking: do not drive. Fluid color alone not a pass.

Measurements: MIN/MAX; fluid moisture testing if appropriate by trained technician

Acceptable: Between marks, no leak

Developing: Declining level may reflect pad wear or leak; discoloration not conclusive

Stop: Below MIN or brake warning/soft pedal/leak: no driving until evaluated

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual fluid level/condition and pad wear; top-up does not resolve leaks.

Sources: H-MM, GEN, H-OM



## H-BRAKE-LINE — Rigid brake lines and ABS/VSA plumbing

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_or_simple_owner_check; not a safety certification

Location: Underbody runs from brake hydraulic unit to each wheel; unions and clips

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. On safely supported vehicle, use light and mirror to follow hoses and rigid lines end-to-end, including hose bends, connections, clamps, master cylinder and VSA unit. Check hose damage, aging, leakage, interference and twist; rigid pipes for rust, bends and leaks.

2. Check joints for wetness and secure routing. Do not loosen hydraulic joints during inspection; leaks or damaged pipes/hoses require repair. Inspect caliper for leakage and abnormal pad wear.

Measurements: Visual; pressure testing professional

Acceptable: Secure dry lines, superficial discoloration only

Developing: Corrosion at brackets or coating loss

Stop: Wet brake fluid, deep pitting or damaged line; tow

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Exact hidden routing access and repair torque applicability depend on installed assemblies; no line disconnection authorized for routine inspection.

Sources: H-MM, GEN, H-OFFLINE-17498



## H-CABIN-FILTER — Cabin dust/pollen filter

Schedule: {'codes': ['2'], 'has_exception': True, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: conditional_access

Location: Behind glove box in passenger dashboard

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light; usually no tools for routine filter access

Parts/consumables: Correct cabin element

1. Switch ignition and HVAC OFF. Empty passenger glovebox. Support it, release right-side damper link, press side stops inward and lower bin to expose the rectangular filter housing. Do not pry or remove dashboard trim for routine filter access.

2. Release tabs at each end of the cover and withdraw filter horizontally, avoiding dropped debris. Note orientation markings. Install correct element: airflow arrow down as shown in supplemental guide; an UP arrow instead identifies the top. Follow actual filter instructions.

3. Seat cover fully, raise bin past stops, reconnect damper and check normal closing. Operate blower and check for abnormal noise or leakage.

Measurements: Visual, airflow qualitative

Acceptable: Fits flush, normal airflow

Developing: Dust, leaves, odor or reduced airflow

Stop: Wet/moldy filter or rodent debris; address source and use protective handling

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Confirm actual filter dimensions, markings and glovebox clips; do not force damaged or different hardware.

Sources: H-MM, GEN, H-OFFLINE-17155, H-OFFLINE-17113, H-FILTER-ACCESS



## H-CALIPER — Caliper and visible brake hardware

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: owner_external_visual; technician_if_abnormal

Location: At each wheel hub, caliper straddles rotor; rear calipers have EPB actuators. Inspect outer housing, visible slide boots, dust boot if accessible, hose union/bleed screw and pad support hardware.

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. With wheel removed using H-LIFT, illuminate caliper outer body and inboard face with mirror. Check for wet brake fluid around hose joint, bleeder and piston dust boot; do not loosen anything.

2. Check slide-pin rubber boots for tears, detachment or obvious deformation; check caliper bracket for damage, visible loose hardware and pads for unequal wear. Inspect rear EPB connector and actuator housing externally.

3. Do not retract pistons, apply EPB maintenance mode, or dismantle a caliper during routine B inspection. Abnormal drag, hot wheel, fluid leak or uneven pad wear requires qualified evaluation.

Measurements: Qualitative condition and H-PADS thickness comparison; no universal visible corrosion limit.

Acceptable: Dry housing, intact visible boots and secure hardware; no unusual drag or uneven pad wear.

Developing: Damaged boots, corrosion around guides or unequal inner/outer pad wear.

Stop: Brake fluid leakage, loose caliper, obvious mechanical damage or loss of braking: stop driving until evaluated.

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Hidden internal piston/guide condition is not proven by external observation; professional assessment if abnormal.

Sources: H-MM, GEN, H-OFFLINE-17498, H-OFFLINE-17537, H-OFFLINE-17543



## H-COOL-HOSE — Cooling system hose inspection

Schedule: supporting owner care, not scheduled as a standalone operation

Scope: supporting_owner_care_or_prerequisite

Execution: visual_only_or_simple_owner_check; not a safety certification

Location: Radiator and reservoir hoses, coolant connections, heater hoses and accessible turbocharger coolant plumbing

Access: Cold engine OFF; never open hot pressurized system

Tools: Light, mirror

Parts/consumables: None

1. Cold engine OFF, identify radiator/expansion tank/heater and turbo cooling lines via GHH426704. Inspect accessible hose lengths and connections for wetness, deposits, cracks, swelling, abrasion, kinks or loose clamps.

2. Do not open hot pressurized tank or remove hoses for routine inspection; abnormal loss or deterioration needs professional pressure test.

Measurements: Qualitative, pressure test separate

Acceptable: Dry intact hose and connections

Developing: Hardening, rubbing, residue or cracking

Stop: Active leak, bulge, empty reservoir or overheat; stop

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Hidden routes and actual hardware; no invented rubber-life interval.

Sources: H-MM, GEN, H-OFFLINE-19863, H-OFFLINE-20328



## H-COOL-LEVEL — Engine coolant level

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: owner_cold_level_only

Location: Engine coolant expansion reservoir

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, clean funnel only if needed

Parts/consumables: None for inspection

1. Engine fully cold, vehicle level, inspect expansion tank MIN/MAX (GHH426666). At/below MIN check for leaks and add Honda Type 2 premix to MAX, do not dilute. Open cap only when fully cool following owner p583, slowly relieve any residual pressure.

2. Restore cap, monitor level and leaks after cool-down. If recurrent loss, overheating or empty tank, stop and seek service.

Measurements: Cold level between marks; no color-only condition diagnosis

Acceptable: Between cold marks, stable level

Developing: Repeated loss, residue or hose deterioration

Stop: Overheat warning, steam, empty reservoir or active major leak; stop driving

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual coolant type and leak status; no hot opening.

Sources: H-MM, GEN, H-OFFLINE-20328



## H-CV-BOOT — Driveshaft CV boots

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_professional_play_test

Location: Inner and outer boots on front halfshafts; Honda AWD also rear halfshafts

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. Use H-LIFT or shop lift; identify inboard and outboard boots on each applicable halfshaft, inspect folds around circumference, bands, grease sling and shaft/joint damage. Do not force boot open or ignore inner boot.

2. If joint or boot damaged, grease leaking or band loose, replace applicable boot/bands or joint/shaft professionally. Factory play check holds inboard joint and turns front wheel by hand; qualified setup must prevent vehicle movement.

Measurements: Visual, no generic play limit

Acceptable: Dry supple intact boot, clamps seated

Developing: Cracked folds, fresh grease film

Stop: Torn boot, grease sling, clicking or vibration; prompt repair; stop if severe vibration/looseness

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Rear AWD axle access and safe manual rotation setup; record unseen areas.

Sources: H-MM, GEN, H-OFFLINE-18205



## H-CVT-LEVEL — CVT fluid level and condition

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'individual fluid inspection within all fluid levels and condition of fluids'}

Scope: manufacturer_scheduled

Execution: professional_only_per_owner_manual

Location: CVT case under engine/transmission assembly; level check bolt on case and filler cap location varies by selector/assembly, GHH423247/258/259/260.

Access: Hard level surface; follow specific power state and access in steps; no unsupported underbody access.

Tools: Professional level lift, tools for undercover/bolt, new check-bolt washer, HCF-2, clean funnel, torque wrench.

Parts/consumables: New check-bolt sealing washer; HCF-2 only if needed

1. Honda owner p584 directs that checking/changing CVT fluid be done by dealer; do not attempt as beginner. Record technician result.

2. Factory 20250: lift level, remove engine undercover lid. Start engine, hold brake firmly, move through P→R→N→D→S→L→S→D→N→R→P (verify actual selector), wait ≥3 s at each position; engine OFF. Check immediately.

3. Remove check bolt and washer; gradual drip indicates level correct. No drip: examine for leaks and have corrected; temporarily fit bolt, lower, add appropriate HCF-2 through filler, install cap lever toward front, repeat shift/check sequence. Excess flow: wait until gradual drip.

4. Install new washer and torque check bolt 20 N·m; reinstall undercover. Assess sample for contamination or abnormal appearance; do not infer remaining life from color alone. No code 3 reset for level inspection only.

Measurements: Gradual drip; check bolt 20 N·m; HCF-2 only.

Acceptable: Gradual drip after exact sequence; no leaks/abnormal contamination.

Developing: Incorrect level, seepage, uncertain fluid history; technician review.

Stop: Wrong fluid, significant leak, warning or severe contamination: no continued driving until evaluated.

Final checks: Record observed result; do not pass an unobserved part.; Restore all covers or controls to normal state; verify safe operation before driving.

Remaining conditions: Actual vehicle condition and equipment/fitment must be confirmed.

Sources: H-MM, H-OM, H-OFFLINE-20250



## H-DIFF-FLUID — AWD rear differential fluid replacement

Schedule: {'codes': ['6'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: professional_recommended_for_required_post_service_check

Location: AWD rear differential housing centered between rear axles; distinct filler and lower magnetic drain plugs.

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Level lift/support, drain pan, hand tools, torque wrench, dedicated clean fluid pump, new seals; verify plug drive size and fill torque.

Parts/consumables: DPSF-II; new specified washers

1. Confirm AWD indicator is off and identify rear differential housing and plugs using OEM figures. Level lift; clean around filler. Remove fill plug before drain and collect fluid.

2. Remove drain plug and washer, clean magnet, install with new washer and torque 47 N·m. Fill with Honda DPSF-II to bottom lip of filler hole; nominal 1.2 L. Install filler plug with new washer and torque 47 N·m.

3. Factory post-service test involves parking brake, all wheels blocked, four engine idle/start-stop cycles (>6 seconds each), followed by four controlled D-mode brake-held accelerator applications (2 seconds each), AWD indicator check. This is a qualified-shop check, not a beginner driveway procedure. If indicator appears, diagnose DTCs.

4. Verify leak-free and correct level, record actual volume and completion; reset code 6 only when complete.

Measurements: 1.2 L change; 1.5 L overhaul; both plugs 47 N·m; fluid at bottom of filler opening.

Acceptable: Correct fluid and level

Developing: Unexpected amount or seepage

Stop: Wrong fluid, plug or level; stop

Final checks: Verify both plugs sealed, housing dry, no AWD warnings; qualified functional check completed.; Record fluid type, actual quantity and reset.

Remaining conditions: Exact washer part and plug drive size confirm by actual vehicle; qualified-shop dynamic verification and level support.

Sources: H-MM, H-SPEC, GEN, H-OM-TEXT, H-DRIVE, H-DIFF-TSB, H-OFFLINE-20205, H-OFFLINE-20206



## H-DIFF-LEVEL — AWD differential fluid level and condition

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'individual fluid inspection within all fluid levels and condition of fluids'}

Scope: manufacturer_scheduled

Execution: professional_recommended_level_support

Location: Rear differential centered between rear wheels; filler plug in housing per GHH423760.

Access: Hard level surface; follow specific power state and access in steps; no unsupported underbody access.

Tools: Level shop lift, fitting wrench, new filler washer, torque wrench, clean sample container, Honda DPSF-II.

Parts/consumables: New filler washer; DPSF-II if needed

1. Raise level with approved lift. Clean area around filler plug without allowing dirt or solvent into housing. Remove filler plug and washer.

2. Inspect fluid for dirty or burnt condition; factory calls for replacement if dirty or burnt. Correct level reaches bottom of filler opening. Low level requires leak inspection and correction before adding.

3. Use Honda DPSF-II if adding fluid, fill to opening; install new washer and torque plug 47 N·m. Check exterior for leak, reinstall any access parts and record result. Do not reset code 6 unless replacement completed.

Measurements: Level at filler-hole bottom; filler plug 47 N·m.

Acceptable: Correct level at bottom of opening; fluid not dirty/burnt; no leakage.

Developing: Low level, contamination or burnt odor requires service; check case and seals.

Stop: Significant loss, abnormal AWD warning or wrong fluid: technician evaluation before driving.

Final checks: Record observed result; do not pass an unobserved part.; Restore all covers or controls to normal state; verify safe operation before driving.

Remaining conditions: Actual vehicle condition and equipment/fitment must be confirmed.

Sources: H-MM, H-OFFLINE-20205, H-OFFLINE-20206



## H-ENGINE-COOLANT — Engine coolant replacement

Schedule: {'codes': ['5'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: advanced_professional_recommended

Location: Pressurized coolant expansion tank, radiator lower drain, cylinder block drain; 1.5 turbo cooling circuit.

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Drain pan, hose if specified, correct tools for block drain, new sealing washer, Honda Type 2 premix; exact torque pending.

Parts/consumables: Specified coolant premix; applicable seals

1. Start fully cold, never open hot expansion tank cap. Identify radiator drain and engine block drain from exact diagrams. Drain radiator, block and expansion tank into clean disposal container. Fit new block drain washer; torque 80 N·m; close radiator drain securely.

2. Fill expansion tank to MAX using Honda Type 2 premix (normal US climate). Factory change quantity 6.3 L with cooler valve body or 6.2 L without; 7.6 L overhaul. Confirm configuration and do not overfill.

3. Install expansion cap loosely and run engine outdoors with A/C off until fan has operated at least twice. Stop; allow safe cooling before opening cap, check tank and top up as needed. Secure cap, restart and check for leaks.

4. Stop for overheating, no circulation, persistent level loss or leaks. Recheck cold level, clean spills, document/reset code 5 only on completion.

Measurements: 6.2/6.3 L depending on cooler valve; 80 N·m block drain.

Acceptable: Stable cold level, normal temperature

Developing: Repeated level drop or air noises

Stop: Overheating, steam, unstable temperature, loss of coolant; stop

Final checks: Coolant level cold at specified mark; no leakage, overheating or warning.; Record amount added and follow-up cold level.

Remaining conditions: Actual cooler valve configuration, exact expansion tank drain access and fastener/washer fitment must be confirmed; cold-weather concentration branch is a separate qualified procedure.

Sources: H-MM, H-OM, GEN, H-OM-TEXT, H-ENGINE, H-OFFLINE-20323, BASE



## H-EXHAUST — Exhaust pipes and mountings

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_or_simple_owner_check; not a safety certification

Location: Manifold area through catalytic converter, pipes, muffler and rubber hangers

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. Engine OFF, exhaust cold; use safe lift or shop. Identify AWD exhaust pipe, catalyst, muffler/tailpipe, flanges, rubber hangers and heat shields from AWD figure GHH427504. Inspect accessible length for cracks, holes, severe corrosion, impact, loose/missing hangers, flange soot and loose shields.

2. Do not touch hot exhaust; listen from a safe ventilated location for unusual leakage/noise during normal operation, no engine running in closed garage. Cabin exhaust odor, damaged or hanging exhaust: stop and seek service. Do not remove or retighten hot flanges during visual inspection.

Measurements: Visual; leak test professional

Acceptable: Secure, no holes, ordinary surface rust possible

Developing: Flaking rust, loose shield, sagging hanger

Stop: Fumes in cabin, hanging pipe, severe leak or contact with fuel/brakes; stop

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Internal exhaust leakage and hidden areas not proven by visual check; professional smoke/leak diagnosis if suspected.

Sources: H-MM, GEN, H-OFFLINE-18172, H-OFFLINE-19127



## H-FUEL-LINES — Fuel lines and connections

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_or_simple_owner_check; not a safety certification

Location: Visible supply lines along underside and engine connections; avoid high-pressure system

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. No sparks/flames/smoking; engine OFF and cool. Inspect accessible lines and hoses for damage, deterioration and leakage. Check clamps positioned and secure, hose marks aligned and hoses fully seated.

2. US routing diagrams GHH427935 and GHH427936 identify specific lines. Do not disturb direct-injection fuel fittings; suspected leak requires professional pressure/leak-detector procedure.

Measurements: Visual only; no opening pressurized connections

Acceptable: Dry secure lines

Developing: Coating wear, corrosion, loose clip

Stop: Fuel odor with leak, wet fuel or crushed line: do not start; tow

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Hidden fuel rail/pump joints require disassembly and professional leak test; ordinary visual check cannot establish internal integrity.

Sources: H-MM, GEN, H-OFFLINE-20364



## H-IDLE — Idle speed inspection

Schedule: {'codes': [], 'has_exception': True, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: professional_recommended_HDS

Location: Honda engine control system; tachometer/scan data

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Compatible scan tool; verified factory procedure

Parts/consumables: None for inspection

1. At 160k miles or applicable diagnosis: check MIL/DTCs, plugs, air filter and PCV; set parking brake and connect HDS.

2. In ventilated space hold engine at 3000 rpm in P/N until radiator fan operates; let idle. Turn off headlights, blower, radiator fan, audio and A/C for no-load test; compare 720 ±50 rpm, or high-altitude 975 ±50 when BARO <563 mmHg.

3. Idle one minute with A/C max cool, blower high, high-beam headlights on; compare 720 ±50 rpm. If out of specification perform PCM idle learn and diagnose if still abnormal.

4. If idle learn is required, technician uses HDS to reset PCM, turns all electrical loads off, switches ignition ON for 2 seconds, runs 3000 rpm in P/N until radiator fan operates or ECT reaches 90°C, idles with throttle closed for 5 minutes excluding fan running time. Switch OFF, use HDS to jump SCS, wait 60 seconds and exit SCS. Clearing DTCs alone does not require idle learning.

Measurements: 720 ±50 rpm in P/N; no-load altitude exception 975 ±50 rpm.

Acceptable: Stable factory-range idle

Developing: Surge, vibration or unstable reading

Stop: Stalling, severe misfire or warning; diagnose before use

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual HDS capability and diagnosis if idle remains outside specification; professional service.

Sources: H-MM, GEN, H-OFFLINE-20513, H-OFFLINE-20520



## H-LAMPS — Exterior lighting function

Schedule: supporting owner care, not scheduled as a standalone operation

Scope: supporting_owner_care_or_prerequisite

Execution: owner_function_check

Location: Front/rear lamps, turn signals, brake lamps, reverse lights

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Vehicle-specific tools; see steps

Parts/consumables: None for inspection

1. Park safely, use helper/reflection to check headlights low/high, DRL, parking, stop/center brake, tail, reverse, turn/hazard, markers, license and fog lamps if equipped; check lenses for damage/condensation. Keep driver in control for reverse check.

2. Honda pp587–591 distinguishes bulb and LED assemblies by equipment; many LED assemblies require dealer service. Replace only correct type if needed, do not assume trim or LED conversion. Record exact failed function.

Measurements: Function and visible condition of each installed lamp; qualitative, no invented brightness limit.

Acceptable: All required lamps function

Developing: Fogging, intermittent light

Stop: Failed required lighting; correct before use

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual trim lamp type; precise aim/electrical diagnosis if failed.

Sources: H-MM, GEN, H-OM



## H-LIFT — Vehicle lifting and support

Schedule: supporting owner care, not scheduled as a standalone operation

Scope: supporting_owner_care_or_prerequisite

Execution: conditional_on_equipment_and_verified_physical_setup

Location: Central front and rear jacking brackets plus side support points; factory figures are controlling.

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Rated floor jack, matched safety stands, wheel chocks, level hard surface, OEM point diagrams

Parts/consumables: None for inspection

1. On a hard level floor, inspect jack and stands, check rated loads and saddle fit. Never use sloped driveway. For front lifting set parking brake; for rear lifting select P. Chock wheels remaining on floor.

2. Identify front central bracket A or rear central bracket B from factory illustration GHH428400. Do not lift on oil pan, differential casing, floor sheet metal, or any point not designated in the illustration.

3. Center jack platform under bracket, lift only enough to place matched stands beneath factory side support points shown in GHH428399; adjust to level side-to-side. Lower slowly to stands and confirm full contact and stability before access.

4. For all-four-wheel support or running/gear-shift checks use a suitably rated level vehicle lift unless a qualified safe setup has been established. Do not improvise. Reverse the sequence to lower; remove stands only while supported by the jack.

Measurements: Exact factory lifting/support points; actual equipment capacity and contact compatibility. Qualitative stability, no improvised slope use.

Acceptable: Stable supported vehicle

Developing: Uncertain point or pad fit

Stop: Slope, instability, missing chocks/stands or unsupported vehicle; stop

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual garage clearance, floor, jack/stand saddle compatibility and rated load still require physical confirmation; no verified all-four-stand sequence.

Sources: H-MM, H-FSM, GEN, H-OFFLINE-17608, H-OFFLINE-17609, H-OFFLINE-17610, H-OFFLINE-17607



## H-OIL — Engine oil replacement

Schedule: {'codes': ['A', 'B'], 'has_exception': True, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: conditional_on_exact_access_and_source

Location: Engine filler, dipstick, engine oil pan drain (not transmission)

Access: Verify underside access and safe support before draining

Tools: Drain pan, gloves, funnel, torque wrench, correct socket

Parts/consumables: Specified oil, new drain gasket, filter if scheduled

1. Confirm code A/B and whether filter is being replaced. Warm in P/N in ventilated space at approximately 3000 rpm until fan operates, then stop engine. Wait until safe to handle hot parts.

2. Use verified lift points and remove undercover lid. Identify engine oil pan drain by GHH429277, not transmission drain. Remove bolt and drain into pan; install new washer and torque bolt to 40 N·m.

3. If B or elected filter service, complete H-OIL-FILTER. Refill 0W-20 per owner manual, reference 3.2 L without filter or 3.5 L with filter. Do not fill overhaul capacity.

4. Run more than 3 minutes; shut off and check level and leaks, top up cautiously; install undercover lid. Reset only completed code(s) via applicable gauge or HDS.

Measurements: 3.2 L without filter; 3.5 L with filter; 4.0 L overhaul; 40 N·m drain bolt.

Acceptable: Correct level, dry drain and filter

Developing: Seepage or unexpected drained amount

Stop: Wrong drain identified, cross-threading, stripped threads, oil warning or major leak

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Exact actual cover fastener drive and drain wrench size not specified in this article; verify physically; confirm owner oil specification and fitted parts.

Sources: H-MM, H-OIL, GEN, H-OFFLINE-18176, H-SPEC



## H-OIL-FILTER — Engine oil filter replacement

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: conditional_on_exact_access_and_source

Location: Spin-on filter adjacent to engine lower access area; confirm exact part

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Correct cup wrench, drain pan, torque wrench if required

Parts/consumables: VIN-compatible filter and seal

1. Safely lift, remove undercover lid; position catch pan. Remove filter with fitted filter wrench. Do not remove feed pipe for ordinary filter replacement.

2. Ensure old rubber seal is not stuck to oil pan mounting face. Check new filter threads and gasket; use a correct filter with internal bypass. Clean face, lubricate seal lightly with clean new oil.

3. Thread by hand to contact; use 12 N·m or 3/4 clockwise turn for OEM filter. If aftermarket instructions differ, verify filter fitment and installation instructions.

4. Refill engine to prescribed level, run more than 3 minutes, check filter and drain for leaks; shut down and recheck level before closing cover. Reset B only after all represented work is complete.

Measurements: 12 N·m or 3/4 turn; 3.5 L with filter per service article.

Acceptable: Dry joint, correct filter

Developing: Old gasket sticks, damaged seal or debris

Stop: Double gasket, stripped threads, leakage; stop engine immediately

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Installed filter part/size and aftermarket instructions must be confirmed.

Sources: H-MM, H-OIL, GEN, H-OFFLINE-18086, H-OFFLINE-18087



## H-OIL-LEVEL — Engine oil level and visible leakage

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: owner

Location: Dipstick and filler cap on engine; oil pan, filter area

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Rag, light, funnel

Parts/consumables: None for inspection

1. On level ground in P, engine warmed to operating temperature then OFF. Factory controlled check holds 3000 rpm in P/N until fan runs, then waits more than 3 minutes. Owner routine check after at least 3 minutes. Wipe dipstick, fully reinsert, withdraw and compare upper/lower marks.

2. If low, look for leaks, add correct 0W-20 in small increments and recheck. Do not exceed upper mark; close cap and reinstall dipstick.

Measurements: Dipstick min/max; log level, amount added; oil color not a service limit

Acceptable: Between marks, stable level

Developing: Falling or rising level; seepage; fuel odor is a lead not diagnosis

Stop: Oil pressure warning, no readable oil, major leak, overfill; stop and assess

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual level and oil history; abnormal loss requires diagnosis.

Sources: H-MM, GEN, H-OFFLINE-18182



## H-PADS — Disc brake pad lining inspection

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_or_simple_owner_check; not a safety certification

Location: Each caliper straddles rotor behind wheel; inner pad against inboard face

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, inspection mirror, pad gauge or ruler

Parts/consumables: None for inspection

1. Remove wheels with vehicle supported according to H-LIFT. Use light and pad gauge to measure each inner and outer friction lining, excluding backing plate. Inspect tapered or uneven wear and compare paired pads.

2. Front standard 11.0 mm; rear standard 10.0 mm; both service limits 1.6 mm. If any point is below limit, replace pads as a set on that axle. If inaccessible, mark not measured rather than assume.

3. Inspect hardware, leaks and rotor surfaces before reinstalling wheels; verify brake pedal/normal braking before road use.

Measurements: Front 11.0 mm new; rear 10.0 mm new; both 1.6 mm service limit.

Acceptable: All accessible linings above factory limit, no contamination or abnormal wear; this does not predict remaining life.

Developing: Asymmetric or taper wear, cracking or low lining; evaluate cause.

Stop: Below service limit, metal contact, leaks or unsafe braking: do not drive until evaluated.

Final checks: Record inner and outer pad thickness independently, and rotor thickness/runout if measured. Mark inaccessible surfaces unobserved.; Restore wheels and torque to OEM specification; verify normal brake operation before driving.

Remaining conditions: Actual brake hardware/access and equipment to be confirmed. Shop performs measurements requiring pad removal or access not safely available. No unrelated brake repairs required.

Sources: H-MM, GEN, H-OFFLINE-17537, H-OFFLINE-17543



## H-PARK-BRAKE — Parking brake functional check

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: owner_switch_check_professional_holding_test

Location: Electronic parking brake switch and rear brake actuators

Access: Grounded vehicle; foot brake and safe area

Tools: Vehicle controls

Parts/consumables: None

1. On level ground with service brake applied, pull up EPB switch to apply and push down with pedal held to release. Verify indicators and no faults; note abnormal sound. Do not test on steep slope or defeat automatic roll-away prevention.

2. Rear calipers contain electric actuators; factory EPB automatically adjusts when applied, no routine mechanical adjustment. If unable to hold, fails to release, warning or abnormal actuator operation, professional diagnosis.

3. Maintenance mode via HDS is for rear pad service, not required for external routine inspection; do not retract pistons or service rear calipers as part of ordinary B inspection.

Measurements: Qualitative; holding force test professional

Acceptable: Normal indication and function

Developing: Unusual noise or intermittent indication

Stop: Brake warning or inability to secure vehicle; do not rely on EPB

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Manufacturer B says parking brake adjustment check; electric parking brake automatically adjusts. Holding-force diagnosis needs professional setup.

Sources: H-MM, GEN, H-OFFLINE-18233, H-OFFLINE-17651



## H-PLUGS — Spark plug replacement

Schedule: {'codes': ['4'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: intermediate

Location: Four coil-on-plug assemblies on cylinder head

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Correct spark plug socket, extension, torque wrench, connector tool

Parts/consumables: Four VIN-correct plugs

1. Engine OFF, cool; remove only necessary intake resonator parts per diagram, disconnect coils, remove coil bolts and lift out coils. Clean around plug wells, remove plugs with correctly fitted socket.

2. Inspect insulator and electrodes for wear/damage/fouling. Use correct plug NGK ILZKAR8J8SY per owner specifications; verify against actual vehicle. Replace if gap out of 0.70–0.75 mm or electrode rounded. Never adjust iridium gap or use plug cleaner.

3. Factory explicitly specifies small amount anti-seize on threads, hand-start then torque to 22 N·m. Confirm replacement is original type; resolve differing aftermarket installation instructions rather than combining incompatible methods. Install coil bolts at 12 N·m, connect coils, restore resonator.

4. Start and verify normal operation; code 4 also includes valve clearance, so do not clear code 4 until all represented work completed.

Measurements: NGK ILZKAR8J8SY, 0.70–0.75 mm new gap, 22 N·m plug and 12 N·m coil bolts per applicable 1.5L articles and owner specification. Confirm original-type fitment.

Acceptable: Smooth running; no misfire

Developing: Oil or deposits on plugs may suggest underlying issue

Stop: Cross-thread, dropped plug, damaged coil connector, persistent misfire; stop

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Correct original plug fitment and actual resonator clips/fasteners; technician if aftermarket instructions conflict.

Sources: H-MM, GEN, H-OM-TEXT, H-GENSPEC, H-OFFLINE-17432, H-OFFLINE-17427



## H-PRESSURE — Cold tire inflation

Schedule: supporting owner care, not scheduled as a standalone operation

Scope: supporting_owner_care_or_prerequisite

Execution: owner

Location: Valve stems and driver-door placard

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Reliable pressure gauge, inflator

Parts/consumables: None for inspection

1. With tires cold (parked at least 3 h or driven less than 1 mile), read pressure from driver-door placard, not sidewall maximum. Remove valve cap, seat gauge straight, record each tire including spare where fitted; add/release air to placard cold pressure. Refit caps.

2. Do not bleed hot tires to cold pressure; inspect valve for leakage; repeat when cold. Calibrate/init TPMS as prescribed after pressure changes. Persistent loss needs puncture/valve diagnosis.

Measurements: psi or kPa, per wheel; use placard, not sidewall maximum

Acceptable: Matches verified placard targets

Developing: Repeated pressure loss or damaged cap

Stop: Rapid loss, bulge, exposed cords; do not drive on compromised tire

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual placard pressure, tire type and spare fitment; store per axle and cold condition.

Sources: H-MM, GEN, H-OM



## H-RACK — Steering gearbox/rack housing

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_professional_for_play

Location: Steering gearbox mounted to front subframe

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. Engine OFF, safely supported or accessible from wheel well; identify Steering gearbox mounted to front subframe.

2. Check mounting hardware and steering joint motion; EPS has no hydraulic power steering reservoir.

3. Record loose hardware, abnormal motion, deterioration or damage. Do not tighten steering fasteners blindly; steering play or missing hardware requires professional evaluation before use.

Measurements: Visual, no hydraulic reservoir assumed (electric assist)

Acceptable: Secure housing, no damage

Developing: Corrosion, noise or loose-looking mount

Stop: Cracked housing, loose mount or steering warning with abnormal control; stop

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Hidden steering joint and safe loaded play test access; OEM diagram defines locations.

Sources: H-MM, GEN, H-OFFLINE-18549



## H-RACK-BOOT — Steering rack bellows

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_professional_for_play

Location: Accordion boots at each end of steering gearbox

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. Engine OFF, safely supported or accessible from wheel well; identify Accordion boots at each end of steering gearbox.

2. Check deterioration, tears and insecure clamps; do not pull boots off.

3. Record loose hardware, abnormal motion, deterioration or damage. Do not tighten steering fasteners blindly; steering play or missing hardware requires professional evaluation before use.

Measurements: Visual; leakage appearance not definitive

Acceptable: Intact folds and clamps

Developing: Weathered rubber, small splits

Stop: Torn boot with contamination, steering looseness or abnormal control; prompt evaluation

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Hidden steering joint and safe loaded play test access; OEM diagram defines locations.

Sources: H-MM, GEN, H-OFFLINE-18549



## H-RADIATOR — Radiator/condenser and accessible heat exchangers

Schedule: supporting owner care, not scheduled as a standalone operation

Scope: supporting_owner_care_or_prerequisite

Execution: visual_only_or_simple_owner_check; not a safety certification

Location: Engine radiator, condenser and turbo charge-air cooler at front; exact routing pending.

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light

Parts/consumables: None for inspection

1. Cold engine OFF; identify radiator and expansion tank via GHH426704, inspect front stack for debris, damaged fins, corrosion, wetness or obstruction. Check accessible hoses and supports. Do not reach fans or open hot cap.

2. Gentle accessible debris removal only; suspected blockage, persistent coolant loss or overheating requires technician.

Measurements: Visual; pressure/leak tests separate

Acceptable: Clear airflow, dry core

Developing: Localized bent fins, debris or crust

Stop: Major leakage, obstruction, overheating; professional assessment

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: OEM article maps cooling system; specific condenser visual criteria are general inspection guidance, not factory numerical limit.

Sources: H-MM, GEN, H-OFFLINE-19863



## H-RESET — Maintenance reminder reset

Schedule: supporting owner care, not scheduled as a standalone operation

Scope: supporting_owner_care_or_prerequisite

Execution: owner

Location: Instrument cluster or infotainment maintenance menu

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Vehicle controls

Parts/consumables: None for inspection

1. Record displayed codes and oil-life percent before service. Vehicle stopped, ignition ON. With MID select Maintenance Minder icon and remaining oil life, hold ENTER at least 10 s, select completed individual item and ENTER; choose All Due Items only if all completed.

2. Without MID use SEL/RESET knob to display oil life, hold at least 10 s until blinking, select individual item by rotating knob then hold ≥5 s; all-item reset only for complete work. HDS can independently reset oil life/items.

3. Confirm completed item disappears and oil life reset where applicable; preserve remaining codes and actual recorded work. No reset if partial A/B or 2/4 group remains incomplete.

Measurements: Date, odometer, before/after display

Acceptable: Correct reset after actual service

Developing: Unknown reset history

Stop: Do not reset incomplete code to silence reminder

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual instrument type; model-specific UI from owner p574 preferred over generic family branch.

Sources: H-MM, GEN, H-OFFLINE-17439, H-OFFLINE-17443



## H-ROTATE — Tire rotation

Schedule: {'codes': ['1'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: conditional_equipment

Location: Four road wheels; tire sidewalls and hub mounting faces

Access: Verified lifting and wheel removal support; do not work under jack alone

Tools: Torque wrench, correctly fitting socket, pressure gauge, chocks, rated lift/support

Parts/consumables: No routine parts; replace damaged fasteners only to verified spec

1. Verify actual tire size, directional arrows, wheel/nut compatibility; owner p603 diagram nondirectional fronts straight to rear, rears cross to front. Directional tires same-side front/rear; maintain asymmetric OUTSIDE marking.

2. Loosen nuts slightly on ground; use H-LIFT with verified equipment and level support. Remove wheel(s), inspect tires/brakes and clean mating surfaces; do not apply lubricant to nuts/studs.

3. Hand-start all nuts, snug star pattern, lower and torque 108 N·m; set cold placard pressure. Perform H-TPMS calibration. Record each tire move; do not include temporary spare.

Measurements: Per wheel: cold psi, three tread readings, torque and source

Acceptable: All wheels secure and appropriate direction; no warnings

Developing: Uneven wear, corroded mounting face, damaged nut or stud

Stop: Unverified support points, instability, incompatible wheels, cross-threading, damaged studs or tire damage

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual tire compatibility, equipment, safe all-wheel support; professional rotation if unavailable.

Sources: H-MM, BASE, GEN, H-OFFLINE-18231



## H-ROTORS — Disc brake rotor condition

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: professional_for_pad_removal_and_runout

Location: Circular friction disc at each hub; inspect both faces where accessible

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror, micrometer for measured service

Parts/consumables: None for inspection

1. During wheel-off inspection inspect both rotor faces for cracks, scoring, overheating, corrosion and contamination. Do not confuse a thin rust film with severe pitting.

2. Factory quantitative inspection requires pad removal. A qualified technician measures at eight equally spaced points 10 mm inward from outer edge using micrometer. Record minimum and max-minus-min; compare with axle-specific figures.

3. Clean seating surface, secure disc to hub using suitable flat washers and wheel nuts torqued to specified wheel torque, then use dial indicator 10 mm from edge. Check runout. Honda-approved on-car lathe refinishing only within minimum thickness requirement; otherwise replacement. Restore pads, calipers, wheels and pedal function.

Measurements: Front 25 mm nominal, 23 mm max refinishing limit; rear 10/8 mm. Both max variation 0.015 mm and runout 0.04 mm.

Acceptable: Smooth reasonably even contact band; light temporary rust after rain can be normal

Developing: Pitting, persistent rust, lip, scoring, uneven contact

Stop: Cracks, severe loss of material, thickness below limit or braking vibration requiring evaluation

Final checks: Record inner and outer pad thickness independently, and rotor thickness/runout if measured. Mark inaccessible surfaces unobserved.; Restore wheels and torque to OEM specification; verify normal brake operation before driving.

Remaining conditions: Actual brake hardware/access and equipment to be confirmed. Shop performs measurements requiring pad removal or access not safely available. No unrelated brake repairs required.

Sources: H-MM, GEN, H-OFFLINE-17533, H-OFFLINE-17539



## H-SUSPENSION — Suspension components

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_professional_for_play

Location: Front strut/lower arm and AWD rear multi-link

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. Use appropriate safe wheel access, compare left and right at axle. Identify Front strut/lower arm and AWD rear multi-link.

2. Check all mounts, links, bushings, boots, springs and dampers; use component-specific records.

3. Record location and photo of defects. No invented numeric service limit for visual condition; unstable/loose/broken load-bearing component: stop driving. Do not dismantle spring assemblies for scheduled visual inspection.

Measurements: Qualitative; ride height/play measurements require factory conditions

Acceptable: Intact springs, mounts and rubber; secure geometry

Developing: Cracked rubber, persistent wet shock, cupping, noise

Stop: Broken spring near tire, bent arm, detached link or unsafe instability; stop/evaluate

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Full loaded play/damper tests require qualified setup; visual cues not numerical OEM limits.

Sources: H-MM, GEN, H-OFFLINE-18162, H-OFFLINE-18159, H-OFFLINE-18165



## H-SUSPENSION-ARM — Control arms and bushings

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_professional_for_play

Location: Front lower arms and AWD rear upper/lower A/lower B/trailing arms

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. Use appropriate safe wheel access, compare left and right at axle. Identify Front lower arms and AWD rear upper/lower A/lower B/trailing arms.

2. Look for bent arms, rust-through, damaged or separated bushings and loose mounts; inspect both sides.

3. Record location and photo of defects. No invented numeric service limit for visual condition; unstable/loose/broken load-bearing component: stop driving. Do not dismantle spring assemblies for scheduled visual inspection.

Measurements: Qualitative; ride height/play measurements require factory conditions

Acceptable: Intact springs, mounts and rubber; secure geometry

Developing: Cracked rubber, persistent wet shock, cupping, noise

Stop: Broken spring near tire, bent arm, detached link or unsafe instability; stop/evaluate

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Full loaded play/damper tests require qualified setup; visual cues not numerical OEM limits.

Sources: H-MM, GEN, H-OFFLINE-18162, H-OFFLINE-18159, H-OFFLINE-18165



## H-SUSPENSION-LINK — Stabilizer links and bushings

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_professional_for_play

Location: Front and rear stabilizer bars and links

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. Use appropriate safe wheel access, compare left and right at axle. Identify Front and rear stabilizer bars and links.

2. Inspect link ball-joint boots, link rods, bar bushings, bracket mounts and obvious looseness; do not lever against unapproved surfaces.

3. Record location and photo of defects. No invented numeric service limit for visual condition; unstable/loose/broken load-bearing component: stop driving. Do not dismantle spring assemblies for scheduled visual inspection.

Measurements: Qualitative; ride height/play measurements require factory conditions

Acceptable: Intact springs, mounts and rubber; secure geometry

Developing: Cracked rubber, persistent wet shock, cupping, noise

Stop: Broken spring near tire, bent arm, detached link or unsafe instability; stop/evaluate

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Full loaded play/damper tests require qualified setup; visual cues not numerical OEM limits.

Sources: H-MM, GEN, H-OFFLINE-18162, H-OFFLINE-18159, H-OFFLINE-18165



## H-SUSPENSION-SPRING — Coil springs and seats

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_professional_for_play

Location: Front coil-over springs and separate AWD rear springs

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. Use appropriate safe wheel access, compare left and right at axle. Identify Front coil-over springs and separate AWD rear springs.

2. Inspect accessible coils and seats for broken ends, cracks, severe corrosion, displacement or uneven ride height; compressed springs hazardous.

3. Record location and photo of defects. No invented numeric service limit for visual condition; unstable/loose/broken load-bearing component: stop driving. Do not dismantle spring assemblies for scheduled visual inspection.

Measurements: Qualitative; ride height/play measurements require factory conditions

Acceptable: Intact springs, mounts and rubber; secure geometry

Developing: Cracked rubber, persistent wet shock, cupping, noise

Stop: Broken or displaced spring near tire; no driving

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Full loaded play/damper tests require qualified setup; visual cues not numerical OEM limits.

Sources: H-MM, GEN, H-OFFLINE-18162, H-OFFLINE-18159, H-OFFLINE-18165



## H-SUSPENSION-STRUT — Struts and shock absorbers

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_professional_for_play

Location: Front damper/strut and separate AWD rear damper

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. Use appropriate safe wheel access, compare left and right at axle. Identify Front damper/strut and separate AWD rear damper.

2. Inspect oil leakage, bent shaft/body, torn dust cover, loose mounts or abnormal bounce/noise. Full stroke/compression/extension inspection is removed-component professional procedure.

3. Record location and photo of defects. No invented numeric service limit for visual condition; unstable/loose/broken load-bearing component: stop driving. Do not dismantle spring assemblies for scheduled visual inspection.

Measurements: Visual; damping test professional

Acceptable: Intact springs, mounts and rubber; secure geometry

Developing: Cracked rubber, persistent wet shock, cupping, noise

Stop: Broken spring near tire, bent arm, detached link or unsafe instability; stop/evaluate

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Full loaded play/damper tests require qualified setup; visual cues not numerical OEM limits.

Sources: H-MM, GEN, H-OFFLINE-18162, H-OFFLINE-18159, H-OFFLINE-18165



## H-TIE-ROD — Tie rod ends and steering linkage

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_only_professional_for_play

Location: Inner/outer steering tie rods to front knuckles

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. Engine OFF, safely supported or accessible from wheel well; identify Inner/outer steering tie rods to front knuckles.

2. Check tie rod locknuts, outer ball joint boots, movement or damage; professional play test if looseness suspected.

3. Record loose hardware, abnormal motion, deterioration or damage. Do not tighten steering fasteners blindly; steering play or missing hardware requires professional evaluation before use.

Measurements: Visual; play requires manufacturer method

Acceptable: Straight intact linkage, dry boots

Developing: Boot split, corrosion, abnormal wear pattern

Stop: Loose joint, bent rod or steering instability; tow

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Hidden steering joint and safe loaded play test access; OEM diagram defines locations.

Sources: H-MM, GEN, H-OFFLINE-18549



## H-TPMS — Tire pressure system initialization/calibration

Schedule: supporting owner care, not scheduled as a standalone operation

Scope: supporting_owner_care_or_prerequisite

Execution: owner

Location: Driver information interface or Display Audio settings; indirect TPMS using wheel-speed information.

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Accurate tire pressure gauge, inflator; vehicle controls.

Parts/consumables: None for inspection

1. Set all four cold tire pressures to placard, stop in P, ignition ON; no compact spare or chains. Color audio: driver display Vehicle Settings > TPMS Calibration > ENTER > Calibrate > ENTER. Display Audio: Home > Settings > Vehicle > TPMS Calibration > Calibrate.

2. Confirm started; if failed repeat selection. Drive cumulatively ~30 min at 30–65 mph in safe legal conditions; finishes automatically. Brief low-pressure indicator during incomplete calibration may be normal. Persistent indicator after correct pressure requires diagnosis.

Measurements: Approximately 30 min cumulative driving at 30–65 mph; cold placard pressure, not tire sidewall maximum.

Acceptable: No persistent warning after valid learning

Developing: Warning recurs, check pressures and system status

Stop: Do not reset to hide a low tire; stop for unsafe pressure or warning

Final checks: Calibration initiated; verify no abnormal warning following drive cycle.; Record pressure, tire movement/replacement and calibration event.

Remaining conditions: Actual display interface; no sensor ID registration for indirect TPMS calibration.

Sources: H-MM, BASE, GEN, H-OM-TEXT, H-OM



## H-TRANS-FLUID — Transmission fluid replacement

Schedule: {'codes': ['3'], 'has_exception': True, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: professional_only_per_Honda_owner_manual_p584

Location: AWD gasoline CVT beside engine; top fill cap, lower magnetic drain and separate level-check bolt above drain. Identify all three in exact diagram before opening.

Access: Level vehicle; remove lower shield; qualified technician if idle-stop auxiliary pump bleed or level check cannot be executed safely.

Tools: Safe level lift, torque wrench, drain pan, new drain and check seals, clean funnel, HDS if idle stop equipped; exact drive sizes pending.

Parts/consumables: Exact fluid and new specified sealing washers

1. Record code 3 and verify actual selector, auto idle-stop fitment, correct HCF-2, new drain/check washers and all three ports with OEM diagrams. Use a level lift; professional recommended. Remove undercover lid. Warm engine at about 3000 rpm until fan operates, then stop; heed cool-engine drain warning and protect against hot components.

2. Remove magnetic drain plug and washer; drain at least five minutes. Clean magnet; install new washer and torque 49 N·m. Lower vehicle, remove filler cap, fill Honda HCF-2 at reference quantity 4.2 L (factory) vs owner reference 4.3 L. Do not assume capacity equals proper level. Cap lever toward front.

3. For idle-stop-equipped vehicles bleed auxiliary pump per 20245: check level, warm engine at about 3000 rpm until fan, stop; use HDS A/T Function Test for at least 15 seconds, no more than 160 seconds at a time; or factory no-HDS method: check level, warm, achieve auto idle stop for at least 15 seconds, retry or use HDS if it cannot. Recheck level after bleeding.

4. For fitted P/R/N/D/S/L selector, with engine running and brake firmly applied, cycle P-R-N-D-S-L-S-D-N-R-P, waiting >=3 seconds per position; stop engine and immediately remove check bolt. If the actual selector differs, confirm applicable sequence before proceeding.

5. Gradual drip is correct. No drip: check for leaks and rectify before adding fluid through filler cap and rechecking. Stream: wait until slow drip. Fit new sealing washer and torque check bolt 20 N·m. Restore covers; check leaks/normal operation and record/reset code only when complete.

Measurements: 4.2 L factory AWD change reference vs 4.3 L exact owner manual; 8.4 L overhaul; 49 N·m drain; 20 N·m check. Final level by gradual drip.

Acceptable: Correct fluid and level, no leaks

Developing: Seepage or unexpected drain volume

Stop: Wrong fluid, wrong plug, no fill access or incorrect level; stop

Final checks: Confirm slow-drip level method completed, check bolt sealed and torqued, no leaks or transmission warnings.; Record actual fluid, volume, seal replacements, bleed status, code reset and any deferred action.

Remaining conditions: Owner/service reference refill difference retained; actual trim/selector and auto-idle-stop operation, plug drive sizes and safe level-lift equipment must be confirmed before execution. Honda owner manual p584 explicitly says not to attempt CVT check/change yourself.

Sources: H-MM, H-SPEC, GEN, H-OM-TEXT, H-DRIVE, H-CVT-TSB, H-OFFLINE-20249, H-OFFLINE-20250, H-OFFLINE-20245, H-OFFLINE-18071, H-OM



## H-TRANS-LEAK — Transmission/transaxle external leak inspection

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: visual_owner_professional_fluid_checks

Location: AWD CVT case, transfer area and rear differential; check sealed components externally.

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, mirror

Parts/consumables: None for inspection

1. Engine OFF, cool; safely view transmission case, check/drain bolt areas, output seals, fluid hoses/lines and transfer assembly joint for fresh wetness, drips and traced source. Check rear differential case and plugs too; oil from above can mimic transmission leak.

2. Record CVT and rear differential external leak findings separately; see H-CVT-LEVEL and H-DIFF-LEVEL for professional level/condition checks. No separate scheduled transfer fluid inferred.

Measurements: Visual; fluid level requires separate factory method

Acceptable: Dry case

Developing: Seepage or dampness

Stop: Active leak, low fluid warning, severe driveline symptoms; stop and evaluate

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Hidden areas not observed; level checks separate. No repair/disassembly in scope.

Sources: H-MM, GEN, H-OFFLINE-20250, H-OFFLINE-20205, H-OFFLINE-20288



## H-TREAD — Tire tread and casing inspection

Schedule: supporting owner care, not scheduled as a standalone operation

Scope: supporting_owner_care_or_prerequisite

Execution: owner_visual

Location: Entire tread, both shoulders, inner and outer sidewalls, bead area when visible

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Tread-depth gauge, light, mirror

Parts/consumables: None for inspection

1. With tires stationary inspect full tread circumference where safely accessible, both sidewalls (inner requires safe lift or shop), shoulders and valve. Locate molded TWI indicators; measure tread in major grooves at inner/center/outer positions and several points around circumference, avoiding wear bars. Record minimum and distribution.

2. Replace at exposed/worn-flush treadwear indicators (2/32 inch common US wear bar reference); unequal shoulder/center wear, cupping, feathering or localized baldness needs pressure/alignment/suspension diagnosis. Bulges, exposed cords, deep cuts or separated tread: do not drive. Inspect spare separately.

3. General educational guidance: wet/snow performance can decline before wear bars; never confuse wear indicator with a recommended proactive replacement threshold.

Measurements: 32nds inch or mm; 2/32 in (1.6 mm) general US wear-bar limit, not safe wet-weather target; 4/32 planning heuristic

Acceptable: Even wear; no casing damage

Developing: One-sided wear suggests alignment; both shoulders may suggest underinflation, center wear overinflation, cupping possible damping/balance problem; patterns are not diagnoses

Stop: Wear bars flush, exposed cords, bulge, separation, rapid loss or deep damage; replace/evaluate before use

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual tire-specific damage limits and age/condition; consult tire manufacturer for repairability.

Sources: H-MM, GEN, H-OM



## H-VALVE-ADJUST — Valve adjustment if noisy

Schedule: {'codes': [], 'has_exception': True, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: professional_only

Location: Honda valve train under valve cover

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Feeler gauge, adjustment tools, torque wrench

Parts/consumables: Correct cover gasket as needed, approved liquid gasket, new break-head band if cut, clean oil for nut threads/seal lips; replacement cover only if damaged plug seals.

1. Qualified technician connects HDS, verifies ECT1 below 38 °C. Remove ignition coils, turbo water return pipe, heat shield, resonator bracket, hoses/harness and head cover as specified in 17410; protect open engine from dirt.

2. Remove right front wheel and undercover as required for timing access. Rotate crank clockwise to No.1 TDC white pulley mark aligned to pointer and VTC A UP at top, VTC timing marks aligned (20507). If timing incorrect, stop for diagnosis.

3. Measure each intake/exhaust valve at adjusting screw-to-stem interface with feeler gauge, slight drag. Intake 0.21–0.25 mm, exhaust 0.25–0.29 mm. Rotate clockwise through No.3, No.4, No.2 VTC marks at top and repeat. Record individual readings.

4. If out of range, use locknut wrench and adjuster; turn screw to correct slight drag, oil nut threads, tighten 14 N·m and recheck. Do not adjust based solely on noise.

5. Restore head cover per 17411: clean groove/gasket; replace gasket as needed, replace cover if plug seals damaged. Apply liquid gasket at specified cam chain case, fuel pump base and head mating areas (GHH426747); oil plug-seal lips, seat cover. Two-stage bolt sequence 1–10 per GHH426748, final 7 N·m. In figure with oil cap upper-left: bottom row 1,3,7 from left to right; top row 8,4,2,6 left to right; remaining left-side upper 10, lower 5, right-side 9. Use exact figure rather than guess orientation. Restore bypass solenoid pipe bolts 12 N·m (GHH426749), harness holder bolt 12 N·m (GHH426750), water return pipe/heat insulator bolts 12 N·m and air cleaner stay bolt 24 N·m (GHH426752); renew break-head band if cut, hand tighten until break-head separates and stopper contacts housing (GHH426751); restore hoses, connectors and coils. Coil bolts 12 N·m. Observe sealant wait before running; verify no leaks or abnormal operation. Code 4 is only complete with plugs and valve work done.

6. Factory liquid-gasket article 20490: specified Honda sealants 08718-0003, -0004 or -0009; remove residue and clean mating surfaces, install within 5 minutes, wait at least 30 minutes before filling oil and at least 3 hours before engine operation. Observe exact bead location and cover sequence in applicable head-cover installation illustration.

Measurements: Intake 0.21–0.25 mm; exhaust 0.25–0.29 mm; ECT1 <38 °C; locknut 14 N·m; cover 7 N·m.

Acceptable: Clearances within spec

Developing: Noise despite correct adjustment needs diagnosis

Stop: Persistent severe noise or misfire; evaluate

Final checks: Record all intake and exhaust valve readings by cylinder before/after any adjustment.; Verify cover torque sequence, ancillary fasteners, hoses/connectors, sealant cure and normal leak-free operation.; Do not reset code 4 unless plugs and valve inspection completed.

Remaining conditions: Professional valve service; confirm actual 1.5L assembly and tools, use exact numbered cover diagram and correct gasket/sealant. No unrelated timing or engine rebuild.

Sources: H-MM, GEN, H-OFFLINE-20498, H-OFFLINE-20499, H-OFFLINE-20507, H-OFFLINE-17410, H-OFFLINE-17411, H-OFFLINE-20490



## H-VALVE-CLEARANCE — Valve clearance inspection

Schedule: {'codes': ['4'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: professional_only

Location: Honda cylinder head under valve cover

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Feeler gauges, crank rotation tool, torque wrench

Parts/consumables: Correct cover gasket as needed, approved liquid gasket, new break-head band if cut, clean oil for nut threads/seal lips; replacement cover only if damaged plug seals.

1. Qualified technician connects HDS, verifies ECT1 below 38 °C. Remove ignition coils, turbo water return pipe, heat shield, resonator bracket, hoses/harness and head cover as specified in 17410; protect open engine from dirt.

2. Remove right front wheel and undercover as required for timing access. Rotate crank clockwise to No.1 TDC white pulley mark aligned to pointer and VTC A UP at top, VTC timing marks aligned (20507). If timing incorrect, stop for diagnosis.

3. Measure each intake/exhaust valve at adjusting screw-to-stem interface with feeler gauge, slight drag. Intake 0.21–0.25 mm, exhaust 0.25–0.29 mm. Rotate clockwise through No.3, No.4, No.2 VTC marks at top and repeat. Record individual readings.

4. If out of range, use locknut wrench and adjuster; turn screw to correct slight drag, oil nut threads, tighten 14 N·m and recheck. Do not adjust based solely on noise.

5. Restore head cover per 17411: clean groove/gasket; replace gasket as needed, replace cover if plug seals damaged. Apply liquid gasket at specified cam chain case, fuel pump base and head mating areas (GHH426747); oil plug-seal lips, seat cover. Two-stage bolt sequence 1–10 per GHH426748, final 7 N·m. In figure with oil cap upper-left: bottom row 1,3,7 from left to right; top row 8,4,2,6 left to right; remaining left-side upper 10, lower 5, right-side 9. Use exact figure rather than guess orientation. Restore bypass solenoid pipe bolts 12 N·m (GHH426749), harness holder bolt 12 N·m (GHH426750), water return pipe/heat insulator bolts 12 N·m and air cleaner stay bolt 24 N·m (GHH426752); renew break-head band if cut, hand tighten until break-head separates and stopper contacts housing (GHH426751); restore hoses, connectors and coils. Coil bolts 12 N·m. Observe sealant wait before running; verify no leaks or abnormal operation. Code 4 is only complete with plugs and valve work done.

6. Factory liquid-gasket article 20490: specified Honda sealants 08718-0003, -0004 or -0009; remove residue and clean mating surfaces, install within 5 minutes, wait at least 30 minutes before filling oil and at least 3 hours before engine operation. Observe exact bead location and cover sequence in applicable head-cover installation illustration.

Measurements: Intake 0.21–0.25 mm; exhaust 0.25–0.29 mm; ECT1 <38 °C; locknut 14 N·m; cover 7 N·m.

Acceptable: All measured clearances within verified limits

Developing: Out-of-spec readings or valve noise

Stop: Severe noise, misfire or mechanical damage; evaluate before driving

Final checks: Record all intake and exhaust valve readings by cylinder before/after any adjustment.; Verify cover torque sequence, ancillary fasteners, hoses/connectors, sealant cure and normal leak-free operation.; Do not reset code 4 unless plugs and valve inspection completed.

Remaining conditions: Professional valve service; confirm actual 1.5L assembly and tools, use exact numbered cover diagram and correct gasket/sealant. No unrelated timing or engine rebuild.

Sources: H-MM, GEN, H-OFFLINE-20498, H-OFFLINE-20499, H-OFFLINE-20507, H-OFFLINE-17410, H-OFFLINE-17411, H-OFFLINE-20490



## H-WASHER — Washer fluid level and operation

Schedule: {'codes': ['B'], 'has_exception': False, 'source_id': 'H-MM', 'status': 'verified main table; decomposition where applicable'}

Scope: manufacturer_scheduled

Execution: owner

Location: Washer filler with windshield spray symbol; reservoir usually hidden

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Washer fluid, funnel

Parts/consumables: None for inspection

1. Engine OFF, view washer reservoir and refill if low, no overflow. Use washer fluid suitable for ambient freezing conditions; no engine antifreeze or vinegar/water. US vehicle does not necessarily have Canadian low-fluid message. Close cap and test front/rear washers from seat.

Measurements: Qualitative; volume added

Acceptable: Spray reaches glass, no leaks

Developing: Weak or misdirected spray

Stop: Visibility cannot be maintained; repair before adverse conditions

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual fluid and installed sensor/display.

Sources: H-MM, GEN, H-OM



## H-WIPERS — Wiper blade inspection

Schedule: supporting owner care, not scheduled as a standalone operation

Scope: supporting_owner_care_or_prerequisite

Execution: owner

Location: Front windshield arms, Honda rear window arm

Access: Engine off, parked on hard level surface; access only from a safe position.

Tools: Light, damp cloth

Parts/consumables: None for inspection

1. Check wetted front/rear glass for streaks, noise and missed areas, rubber cracks or hardened edge. Front OEM insert: raise driver side first then passenger, hold tab up, slide holder off arm; protect glass. Unfasten rubber from bottom end cap, slide out opposite direction. Insert new rubber from bottom, tab seated in indent, install holder and lock tab. Lower passenger first then driver.

2. Rear OEM insert: raise arm, pivot bottom of holder to release, slide blade out, transfer retainers onto correct new rubber, slide into holder, secure and reattach. Do not drop bare arms; test on wetted glass.

Measurements: Qualitative; actual installed lengths

Acceptable: Smooth wipe, no streaks or chatter

Developing: Streaking, skipping or split rubber

Stop: Detached blade, severe visibility loss; replace before driving in rain

Final checks: Confirm all accessed covers, clips and caps restored.; Record result, measurements, evidence, parts and any incomplete steps.; Do not reset a reminder unless represented work completed.

Remaining conditions: Actual installed blade size/interface may differ.

Sources: H-MM, GEN, H-OM
