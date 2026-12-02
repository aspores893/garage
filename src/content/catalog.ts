import {areaSteps,groundedPrep,wheelPart,wheelParts} from '../domain/wheel-area';
import {wheelGuide,supportBlock} from './wheels';
import {tireStep} from '../domain/tire-inspection';
import { procedure, type Procedure, type Step, type VehicleId } from '../domain/model';

const wheels = ['Left front','Right front','Left rear','Right rear'];
const single = ['Vehicle'];
const underbody = 'Use only approved support points on a level surface. If safe access or exact service information is unavailable, have a shop inspect it.';
const metric = (id:string,label:string,unit:string,max=150,required=false) => ({id,label,unit,min:0,max,required});
function check(id:string,label:string,location:string,instruction:string,positions=single,measures:Step['measures']=[]):Step {
  return {id,label,instruction,location,positions,measures};
}
const base = {
  skill:'Owner check',action:'inspect',minutes:[5,15],tools:['Flashlight'],supplies:[],specs:[],
  prep:['Park on a level surface, apply the parking brake, and switch the vehicle fully off.'],
  stop:'Stop if access is unsafe or a fault requires specialized diagnosis.', final:'Record what you observed, any inaccessible areas, and the follow-up you plan.',
  disposal:'No consumables expected.',
} as const;
type Def = Pick<Procedure,'id'|'title'|'category'|'steps'> & Partial<Omit<Procedure,'id'|'title'|'category'|'steps'>>;
const checks:Def[] = [
  {id:'floor',title:'Check driver’s floor mat',category:'Cabin',steps:[check('mat','Mat and pedal clearance','Driver’s footwell','Check that the single driver’s mat fits, is attached to both retainers where fitted, and cannot interfere with either pedal. Remove any stacked or loose mat.')]},
  {id:'wipers',title:'Inspect wipers and washer system',category:'Cabin',steps:[check('wipe','Wiper sweep and rubber','Windshield; also rear glass on CR-V','On wet glass, check for streaks, chatter, or uncleared sections. Look for split rubber, loose attachments, and washer jets that miss the sweep. Use the owner manual’s blade access procedure before lifting an arm.')]},
  {id:'lights',title:'Check exterior lighting',category:'Cabin',steps:[check('lights','Lamp operation','Front, rear, and side exterior lamps','Use a helper or reflection to confirm all fitted lights work. Check lenses for cracks, persistent moisture, and broken mounts.')]},
  {id:'tires',title:'Inspect tires and wheels',category:'Wheels',tools:['Tread-depth gauge','Tire pressure gauge','Flashlight'],steps:[check('tire','Check tread and pressure','Each road wheel','Check cold pressure with a tire gauge. Measure the inner, center and outer grooves at several points around the tire. Keep the lowest depth for each groove. Check both sidewalls for cuts, bulges and punctures.',wheels,[metric('inner','Inner tread','/32 in',32,true),metric('center','Center tread','/32 in',32,true),metric('outer','Outer tread','/32 in',32,true),metric('psi','Cold pressure','psi',150,true),metric('after','Pressure after adjustment','psi')])],stop:'A bulge, exposed cords, or rapid pressure loss requires prompt professional assessment.'},
  {id:'brake-visual',title:'Visually inspect pads and discs',category:'Wheels',steps:[check('visible','Visible brake surfaces','Behind each road wheel','Use a light to look for visible pad lining, rotor damage, uneven contact and fluid residue. Record any surface you cannot see. Leave the result uninspected when only an insufficient portion is visible.',wheels)]},
  {id:'brakes',title:'Inspect and measure front and rear brakes',category:'Wheels',tools:['Flashlight','Brake lining gauge','Rotor micrometer','Dial indicator if checking runout'],prep:[underbody],steps:[check('pads','Measure the pads and check the rotor','Behind each road wheel','Record friction material alone for each pad, rotor thickness if measured, and visible cracking, scoring, uneven contact or leakage. Keep rotor readings separate from the applicable stamped or factory minimum. Check rotor runout using the factory setup and limit.',wheels,[metric('inner','Inboard pad','mm',50,true),metric('outer','Outboard pad','mm',50,true),metric('rotor','Rotor thickness','mm',100),metric('runout','Rotor runout','mm',10)])],stop:'Stop for fluid leakage, metal-on-metal contact, or severe damage. Exact rotor and runout limits require the installed brake configuration.'},
  {id:'hoses',title:'Inspect brake hoses and lines',category:'Underbody',prep:[underbody],steps:[check('hose','Flexible hoses and visible connections','Behind each wheel, from rigid line to caliper','Look for wetness, abrasion, cracking, bulges, damaged mounts and corrosion. Document the area and distinguish a dry mark from fresh wetness.',wheels),check('hard','Rigid lines and hydraulic connections','Underbody and accessible engine-bay lines','Look for heavy scaling, chafe, wet joints and damaged brackets. Record areas concealed by panels.')]},
  {id:'steering',title:'Inspect steering gear, tie rods and boots',category:'Underbody',prep:[underbody],steps:[check('rod','Outer linkage and rack bellows','Front inner wheel wells and rack on front subframe','Compare sides for split bellows, missing clamps, bent links, torn dust seals and grease leakage. Suspected looseness needs the factory play check.',['Left front','Right front'])]},
  {id:'suspension',title:'Inspect suspension components',category:'Underbody',prep:[underbody],steps:[check('suspension','Springs, dampers, bushings and links','At each wheel and its suspension mounting points','Compare sides for freshly wet dampers, broken spring ends, displaced bushings, loose hardware, bent links and abnormal tire contact. Photograph the same angle at each inspection.',wheels)]},
  {id:'ball',title:'Inspect ball joints and dust covers',category:'Underbody',prep:[underbody],steps:[check('ball','Ball joint and dust seal','At front lower control arm to steering knuckle joint','Look for tears, missing retainers and grease escape. Have a shop use the factory loading and measurement method if play is suspected.',['Left front','Right front'])]},
  {id:'cv',title:'Inspect axle CV boots',category:'Underbody',prep:[underbody],steps:[check('boot','Check the CV boot','At each driven wheel and inward along the half-shaft','Shine a light into the rubber folds and around both clamps. Look for cracks hidden in the valleys. Note any clicking or vibration.',['LF outer','LF inner','RF outer','RF inner'])]},
  {id:'fluids',title:'Inspect accessible fluid levels and condition',category:'Under hood',steps:[check('levels','Visible reservoirs and fluid levels','Engine bay, using the owner’s manual layout','With the car cold and level, record oil dipstick and visible coolant and brake reservoir levels relative to markings. Check for fresh seepage. Do not open a hot cooling system or sealed driveline assembly.')]},
  {id:'cool-inspect',title:'Inspect cooling system condition',category:'Under hood',steps:[check('cooling','Reservoirs, hoses and heat exchangers','Engine bay; radiator and condenser behind grille','With the vehicle off and cold, look for low reservoir levels, staining, damaged hoses, or blocked fins. Mark signs of leakage and have concentration or pressure checked using the applicable procedure.')]},
  {id:'exhaust',title:'Inspect exhaust and mountings',category:'Underbody',prep:[underbody],steps:[check('exhaust','Exhaust tubing, hangers and shields','Along the underside to the rear outlet','When cool, look for broken hangers, loose shields, impact damage, holes and soot at joints. Note any fumes or unusual noise and refer for diagnosis.')]},
  {id:'fuel',title:'Inspect fuel lines and connections',category:'Underbody',prep:[underbody],steps:[check('lines','Fuel lines and accessible connections','Underbody between fuel tank and engine compartment','Look for fuel odor, wet connections, damage or chafe without disturbing pressurized fittings. With suspected fuel leakage, stay clear of ignition sources and arrange professional service.')]},
  {id:'fuel-toyota',title:'Inspect tank straps, vent hoses and cap seal',category:'Underbody',prep:[underbody],steps:[check('tank','Tank supports and vapor hoses','Rear underbody and fuel filler door','Record visible strap corrosion, vent hose damage or a torn cap seal. Photograph accessible findings and record anything hidden by covers.')]},
  {id:'underbody',title:'Inspect underbody, leaks and corrosion',category:'Underbody',prep:[underbody],steps:[check('structure','Underbody observations','Visible floor, subframes, shields and pinch seams','Look for loose shields, fresh fluid, scaling, deformation or perforation, especially around load-bearing mounts. Note the exact location and refer uncertain structural damage.')]},
  {id:'trans-leak',title:'Inspect hybrid transaxle for leaks',category:'Underbody',prep:[underbody],steps:[check('case','Transaxle case and seals','Beside the engine at the front axle outputs','Look for fresh wetness or a recurring drip around visible seals and plugs. Record location and have a shop identify the fluid and check level using the factory procedure.')]},
  {id:'air-check',title:'Inspect engine air filter',category:'Under hood',steps:[check('element','Filter and sealing edge','Under-hood intake airbox','Follow the applicable airbox access procedure. Check for debris, damaged pleats, a distorted seal or contamination on the clean side. Reseat the housing securely.')]},
  {id:'belt',title:'Inspect engine drive belt',category:'Under hood',steps:[check('belt','Visible belt and pulley alignment','Accessory drive at the end of the Honda engine','With the engine stopped and key away, look for fraying, missing ribs, glazing and obvious misalignment. Do not put hands between belt and pulley; refer inaccessible portions or tension concerns.')]},
  {id:'battery',title:'Inspect and test the 12V battery',category:'Under hood',tools:['Compatible 12V battery tester'],steps:[check('battery','Case, terminals and tester output','Use the vehicle manual to locate the 12V battery and confirm approved test connections','Inspect for damage, loose terminals or corrosion. Read chemistry and rated CCA from the installed battery when available. Use the tester’s correct rating standard and record the readings without assuming a universal pass threshold.',single,[metric('volts','Resting voltage','V',30),metric('rated','Rated CCA','A',2500),metric('cca','Measured CCA','A',2500)])]},
  {id:'hv-inspect',title:'Inspect hybrid battery cooling intake',category:'Cabin',steps:[check('vent','Intake grille and filter','Under the rear seat cushion, at the lower side of the rear seat base; owner manual pp. 477–481','Check for luggage, covers, lint or pet hair blocking the grille. Use the cleaning procedure if dirt remains. Avoid water and never open the traction battery housing.')]},
  {id:'awd-check',title:'Inspect AWD driveline',category:'Underbody',prep:[underbody],steps:[check('diff','Propeller shaft and rear differential','Along center underbody and between rear half-shafts','Record visible damage, fluid seepage, loose shielding or grease on nearby surfaces without disturbing moving joints.')]},
];
type ServiceOptions = Pick<Def,'specs'|'tools'|'supplies'|'sources'|'skill'|'prep'|'stop'|'final'|'disposal'>;
function service(id:string,title:string,category:Procedure['category'],location:string,instruction:string,opts:ServiceOptions={}):Def {
  return {id,title,category,action:'replace',skill:'Factory procedure needed',minutes:null,steps:[check('work',title,location,instruction)],...opts};
}
const common:Def[] = [
  service('rotate','Rotate tires','Wheels','Road wheels','Confirm tire sizes, directional markings, and the owner manual pattern for the installed set. Record original and destination positions. A shop can rotate wheels if you cannot verify the support points or have suitable equipment.',{tools:['Torque wrench','Tire pressure gauge','Vehicle-specific lifting and support equipment'],prep:[underbody],final:'Confirm cold pressures against the placard. Complete the applicable TPMS procedure only after pressures are correct.'}),
  service('engine-filter','Replace engine air filter','Under hood','Engine intake airbox','Confirm the part against the installed airbox and VIN. Compare the sealing flange and orientation to the old element. Keep debris out of the downstream intake, seat the new seal evenly, and verify the lid is secured.',{supplies:['VIN-matched engine air filter']}),
  service('cabin-filter','Replace cabin air filter','Cabin','HVAC housing behind glove box','Verify vehicle-specific glove box release, damper attachment and filter-door instructions before proceeding. Match the airflow arrow to the housing and confirm the glove box closes normally.',{supplies:['VIN-matched cabin air filter']}),
  service('plugs','Replace spark plugs','Under hood','Ignition coils on cylinder head','Use VIN-specific plug part and factory torque, access and inspection procedure. Record plug part number and service mileage.',{supplies:['VIN-matched spark plugs']}),
  service('engine-coolant','Replace engine coolant','Under hood','Engine cooling circuit','Obtain the exact drain points, fill volume and air purge procedure for this engine. Record coolant type, circuit, leak check and completed work.',{disposal:'Capture used coolant in a closed marked container for an approved facility.'}),
  service('brake-fluid','Replace brake fluid','Wheels','Hydraulic brake system','Use the factory bleed sequence and the applicable scan tool procedure. Record the exact fluid and who performed the work. A firm pedal alone does not verify the entire procedure.',{disposal:'Collect used brake fluid separately for appropriate disposal.'}),
  service('pads-replace','Replace pads or rotors','Wheels','Wheel brakes','Match pad and rotor fitment by VIN and axle. Verify exact caliper, rotor and bracket specifications and model-specific electronic parking brake or hybrid brake requirements before disassembly.',{prep:[underbody],supplies:['VIN- and axle-matched brake hardware']}),
  service('battery-replace','Replace 12V battery','Under hood','12V battery, see owner manual location','Match installed battery size, terminals, venting and chemistry to applicable service information and follow the battery replacement and relearn instructions.',{disposal:'Return the old battery to a battery recycler.'}),
];
const honda:Def[] = [
  service('oil','Replace engine oil','Under hood','Engine sump and filler cap','Honda’s U.S. manual separates Minder A oil service from Minder B oil-and-filter service. Use the owner-manual sequence, replace the drain washer, and verify the final dipstick level and absence of leaks.',{tools:['Drain pan','Torque wrench','Phillips screwdriver','Flat-blade screwdriver'],supplies:['0W-20 engine oil','VIN-matched drain plug washer'],specs:[{text:'SAE 0W-20; drain and refill without filter 3.4 US qt (3.2 L).',source:'H',section:'Specifications / Engine Oil'},{text:'New drain bolt washer; drain bolt tightening torque 30 ft-lb (40 N·m).',source:'H',section:'p. 581 / Changing the Engine Oil and Oil Filter'}],prep:['Honda states that specialized equipment and procedures are required and recommends dealer service. Work only with suitable level lifting/support equipment; never rely on a jack.'],disposal:'Take used engine oil to a recycling collection point.'}),
  service('oil-filter','Replace engine oil and filter','Under hood','Engine sump, oil filter, and filler cap','Honda publishes the location and sequence on pp. 580–581 while recommending dealer service. Confirm the fitted filter, replace the drain washer, check that the old filter gasket came off, and verify final level and leakage.',{tools:['Drain pan','Filter wrench','Torque wrench','Phillips screwdriver','Flat-blade screwdriver'],supplies:['0W-20 engine oil','VIN-matched oil filter and drain plug washer'],specs:[{text:'SAE 0W-20; drain and refill with filter 3.7 US qt (3.5 L).',source:'H',section:'Specifications / Engine Oil'},{text:'New drain bolt washer; drain bolt tightening torque 30 ft-lb (40 N·m). Filter tightening follows the filter’s supplied instruction.',source:'H',section:'p. 581 / Changing the Engine Oil and Oil Filter'}],prep:['Honda states that specialized equipment and procedures are required and recommends dealer service. Work only with suitable level lifting/support equipment; never rely on a jack.'],disposal:'Recycle used oil and filter through an approved collection point.'}),
  service('cvt','Replace AWD CVT fluid','Underbody','CVT at front transaxle','Honda directs owners to a dealer for fluid level checks and replacement. Verify the AWD-specific factory level-setting sequence and record HCF-2 service.',{sources:['H','HT'],supplies:['Honda HCF-2'],specs:[{text:'Honda HCF-2; AWD change capacity 4.5 US qt (4.3 L).',source:'H',section:'Specifications / Continuously Variable Transmission Fluid'}]}),
  service('diff','Replace AWD rear differential fluid','Underbody','Rear differential between rear half-shafts','Use the exact AWD factory procedure and confirm plug seals, torque, level and closing checks. Record the refill and any leaks.',{sources:['H','HT','D'],supplies:['Honda DPSF-II'],specs:[{text:'Honda DPSF-II; change capacity 1.32 US qt (1.247 L).',source:'H',section:'Specifications / Rear Differential Fluid'}]}),
  {id:'valves',title:'Inspect valve clearance',category:'Under hood',skill:'Factory procedure needed',steps:[check('clearance','Valve clearance','Valvetrain under cylinder head cover','Record a shop’s cold clearance measurements and whether adjustment was required. Confirm clearances and rotation sequence against exact engine data.')]},
  {id:'idle-check',title:'Inspect idle speed',category:'Under hood',skill:'Factory procedure needed',steps:[check('idle','Observed idle speed','Engine running, use appropriate scan tool','Use the factory test conditions and idle specification. Record measured speed and operating state.')]},
  {id:'reset',title:'Record Maintenance Minder reset',category:'Finalize',action:'reset',steps:[check('display','Physical dashboard reset','Driver information display','With ignition ON, open the wrench screen using Display/Information, press ENTER, then hold ENTER about 10 seconds. Select and confirm only completed maintenance items. Display Audio vehicles may also offer reset through settings. See owner’s manual p. 574.')]},
];
const toyota:Def[] = [
  service('oil-filter','Replace engine oil and filter','Under hood','Engine sump, spin-on oil filter, and filler cap','The linked Toyota procedure applies to the 2021 Camry HV build range 10/2020–08/2021. Confirm the build, filter and washer before starting; remove the No. 4 center engine under cover for access and complete Toyota’s maintenance-mode leak check.',{sources:['T','O','F','L'],tools:['Drain pan','Filter wrench','Torque wrench','Under-cover fastener tools','Suitable lift and support equipment'],supplies:['0W-16 engine oil','VIN-matched oil filter and drain plug washer'],specs:[{text:'SAE 0W-16; oil drain and refill with filter 4.8 US qt (4.5 L), without filter 4.4 US qt (4.2 L).',source:'F',section:'Replacement / US standard grade and capacity'}, {text:'Drain plug with new gasket: 30 ft-lb (40 N·m).',source:'F',section:'Replacement / Install oil pan drain plug'}, {text:'Filter installation torque 13 ft-lb (17.5 N·m), only for the factory procedure’s applicable build and filter.',source:'F',section:'Replacement / Install oil filter sub-assembly'}],prep:['Confirm the vehicle build date and linked factory-procedure applicability. Use the Toyota lift/support locations on a level surface and never work under a vehicle supported only by a jack.'],stop:'Before any task near moving components, verify READY is off. Use the exact factory maintenance-mode leak-check sequence; the engine can start automatically in READY.',disposal:'Recycle used oil and filter through an approved collection point.'}),
  service('hv-clean','Clean hybrid battery cooling intake filter','Cabin','Air intake at the rear seat base','Switch the hybrid system off. Vacuum the exterior vent to remove loose dust. If dirt remains, follow the specific cover and filter removal diagram in the owner manual, vacuum the filter, and reinstall before operating. Keep water and debris out of the opening.',{skill:'Owner check',sources:['T','O'],tools:['Vacuum cleaner'],stop:'Do not insert tools into the duct or open the traction battery housing. Replace a damaged filter according to the owner manual.'}),
  service('inverter','Replace inverter coolant','Under hood','Separate inverter/power control cooling circuit','Verify the inverter drain, fill and air purge procedure. Keep the inverter and engine service records separate. Refer to a qualified hybrid service technician if the circuit cannot be confirmed.',{sources:['T','O','TT'],supplies:['Toyota Super Long Life Coolant']}),
  service('transaxle','Replace hybrid transaxle fluid','Underbody','Hybrid transaxle at front axle','Use the P710 factory fill and level procedure only after verifying the installed transaxle and build. Record whether the work was condition-based or optional.',{sources:['T','O','TT'],supplies:['Toyota Genuine ATF WS'],specs:[{text:'Toyota Genuine ATF WS; Toyota lists 4.1 US qt (3.9 L) as a reference capacity, not a level-setting instruction.',source:'O',section:'p. 561 / Hybrid transmission'}]}),
  {id:'chassis',title:'Check chassis and body fastener torque',category:'Underbody',action:'service',skill:'Factory procedure needed',prep:[underbody],steps:[check('torque','Chassis and body fasteners','Fastener locations from the Toyota service schedule and factory manual','Use the factory list of fasteners and exact tightening torque. Record the scope and any hardware requiring replacement.')]},
  {id:'additive',title:'Add scheduled regional fuel additive',category:'Under hood',action:'service',steps:[check('fuel','Regional fuel additive','Fuel tank filler','Only applies to the Hawaii and Puerto Rico entry in this maintenance log. Verify the Toyota product or approved equivalent and its package directions.')]},
  {id:'reset',title:'Record scheduled maintenance reminder reset',category:'Finalize',action:'reset',steps:[check('display','Physical dashboard reset','Multi-information display','After scheduled service, use steering wheel controls to enter Settings and Vehicle Settings for the installed display, select Scheduled Maintenance and confirm. Check owner manual p. 431 for 4.2-inch and 7-inch display differences.')]},
];
function tailor(def:Def, id:VehicleId):Procedure {
  const main = id==='camry' ? ['T','O'] : ['H'];
  const shaped = {...base,description:def.steps[0].instruction,sources:main,...def};
  if (id==='crv' && def.id==='cv') shaped.steps=[{...shaped.steps[0],positions:[...shaped.steps[0].positions,'LR outer','LR inner','RR outer','RR inner']}];
  if (id==='camry' && def.id==='hv-clean') {
    shaped.action='clean';
    shaped.steps=[
      check('vent','Locate and clear the intake','Rear seat base; owner’s manual pp. 477–481','Switch the vehicle fully off. Move anything blocking the vent and gently vacuum the outside of the grille. Keep water and debris out of the opening.'),
      check('filter','Inspect the filter and clean if needed','Behind the intake cover','If dirt remains or the scheduled cleaning is due, use the owner manual’s removal diagrams for the fitted cover. Vacuum the removable filter, keeping debris out of the duct. Replace a damaged element.'),
      check('refit','Reinstall and verify airflow path','Rear seat base','Seat the filter and cover as shown by Toyota. Check the cover is secure and the grille stays clear during use. Refer a persistent dashboard warning for diagnosis.'),
    ];
  }
  if (id==='crv' && (def.id==='oil'||def.id==='oil-filter')) {
    const withFilter=def.id==='oil-filter';
    shaped.steps=[
      check('prepare','Warm, shut down, and prepare','Level work area and engine bay','Run the engine to normal operating temperature as Honda directs, then switch it fully off. Open the hood, remove the oil fill cap, chock the vehicle, and establish safe supported access. Hot oil and exhaust components can burn.'),
      check('access','Remove the under cover','Under the front of the engine','Remove the Phillips-head screws and turn the slotted fasteners 90° counterclockwise as shown on owner-manual p. 580. Keep the hardware organized and confirm the drain bolt before loosening anything.'),
      check('drain','Drain the engine oil','Bottom of engine sump','Place a suitable drain pan, remove the drain bolt and washer, and allow the oil to drain without contacting hot components. Fit a new washer and tighten the drain bolt to 30 ft-lb (40 N·m).'),
      ...(withFilter?[check('filter','Replace the oil filter','Lower engine, beside the sump','Remove the filter with the correct wrench. Confirm the old gasket is not stuck to the engine, clean the contact surface, lightly oil the new gasket, and install the verified filter using the instructions supplied with it.')]:[]),
      check('fill','Refill with the specified oil','Engine oil filler and dipstick','Add SAE 0W-20. The published refill is 3.7 US qt (3.5 L) with a filter or 3.4 US qt (3.2 L) without one; treat this as a refill reference and set the final level by the dipstick procedure.'),
      check('verify','Run, leak-check, and set final level','Drain bolt, filter area, and dipstick','Install the fill cap, start the engine, and confirm the low-oil-pressure indicator goes out within five seconds. Run for a few minutes, check for leakage, switch off, wait three minutes, then recheck the dipstick and top up if needed. Reinstall the under cover.'),
    ];
  }
  if (id==='camry' && def.id==='oil-filter') {
    shaped.steps=[
      check('prepare','Check the build date and supports','Level work surface','Check that the build date is October 2020 through August 2021 before using this procedure. Switch the hybrid system off, chock the wheels and support the car at Toyota’s specified points.'),
      check('access','Remove the center under cover','Center underside below the engine','Remove the No. 4 center engine under cover using the linked factory procedure. Identify the engine-oil drain plug and spin-on filter before loosening either; do not confuse them with driveline plugs.'),
      check('drain','Drain the engine oil','Engine oil pan','Position a suitable drain pan, remove the drain plug and gasket, and allow the oil to drain. Install the plug with a new gasket and tighten to 30 ft-lb (40 N·m).'),
      check('filter','Replace the spin-on filter','Lower engine beside the oil pan','Remove the filter, make sure its gasket came off, clean the sealing face, lubricate the new gasket with clean engine oil, and install the verified filter to 13 ft-lb (17.5 N·m) for the applicable factory procedure.'),
      check('fill','Refill with SAE 0W-16','Engine oil filler and dipstick','Add the 4.8 US qt (4.5 L) with-filter reference quantity, reinstall the cap, and use the Toyota level-check procedure for the final setting rather than treating capacity as a guaranteed final level.'),
      check('verify','Run the Toyota leak check','Drain plug, filter, warning display, and dipstick','Use the linked Toyota maintenance-mode sequence to run the engine for the specified leak check. Check the plug and filter, exit maintenance mode, switch the hybrid system off, wait as directed, verify the dipstick level, and reinstall the under cover.'),
    ];
  }
  if (id==='camry' && def.id==='cabin-filter') {
    shaped.steps=[
      check('access','Open the filter housing','Inside the glove box','Switch the power off, open the glove box, remove the small glove-box cover, then unlock and remove the filter cover as shown on owner-manual p. 475.'),
      check('remove','Remove and inspect the filter case','HVAC opening behind the glove box','Slide out the filter case while watching for loose debris on top. Keep leaves from falling into the blower opening and compare the new filter dimensions and sealing edge with the old one.'),
      check('install','Install the filter and close the housing','Filter case and glove box','Fit the filter in its case with both UP marks pointing upward. Reinstall the case, latch the cover, replace the glove-box cover, and verify the glove box and blower operate normally.'),
    ];
  }
  if (id==='camry' && def.id==='brakes') shaped.specs=[{text:'Pad wear limit 1.0 mm (0.04 in); use actual friction material thickness.',section:'p. 561 / Brakes',source:'O'}];
  const area=areaSteps(id,def.id);
  if(area){
    shaped.steps=area;
    shaped.prep=[groundedPrep];
    shaped.tools=['Flashlight'];
    shaped.minutes=null;
    shaped.stop=[...new Set(area.flatMap(step=>{
      const component=wheelPart(step.id);
      const stop=component&&wheelParts[component].stop;
      return stop?[stop]:[];
    }))].join(' ')||base.stop;
  }
  const {operations,torque,torqueLbFt,treadLimit}=wheelGuide(id);
  const ownerSource=id==='camry'?'O':'H';
  if (def.id==='tires') {
    shaped.steps=[check(tireStep,'Inspect tires','Four road tires',operations.tires.preparation,wheels,[
      ...['inner','center','outer'].map(zone=>metric(zone,zone[0].toUpperCase()+zone.slice(1)+' tread','/32 in',40)),
      metric('psi','Cold pressure','psi',100),metric('after','Pressure after adjustment','psi',100),
    ])];
    shaped.specs=[{text:`Replace at flush wear bars (${treadLimit}/32 in). Use the vehicle placard for cold pressure.`,section:id==='camry'?'p. 455 / Checking tires':'pp. 600–601 / Wear Indicators',source:ownerSource}];
    shaped.stop='Do not drive on a bulge, exposed cords, separated tread, or a tire rapidly losing air.';
  }
  if (def.id==='rotate') {
    shaped.skill='Factory procedure needed';
    shaped.prep=[supportBlock[id]];
    shaped.stop='No lifting on a sloped driveway or with an unverified support setup.';
    shaped.steps=[check('rotation-map','Rotate the four road wheels','Four road wheels','Preview the pattern for the fitted tires. Arrange professional service while support is unverified.')];
    shaped.specs=[{text:`Original wheel nut torque ${torqueLbFt} lb-ft (${torque} N·m).`,section:id==='camry'?'Specifications / Tires and wheels':'If a Tire Goes Flat / Changing a Flat Tire',source:ownerSource}];
  }
  if (def.id==='engine-coolant') shaped.specs=id==='camry'?[{text:'Toyota Super Long Life Coolant; verify mixture equivalence in the manual.',source:'O',section:'Specifications / Cooling system'}]:[{text:'Honda Long-Life Antifreeze/Coolant Type 2.',source:'H',section:'Specifications / Engine Coolant'}];
  if (def.id==='brake-fluid') shaped.specs=id==='camry'?[{text:'FMVSS No. 116 DOT 3/DOT 4 or SAE J1703/J1704 as specified.',source:'O',section:'p. 561 / Brakes'}]:[{text:'Honda Heavy Duty Brake Fluid DOT 3.',source:'H',section:'Specifications / Brake Fluid'}];
  return procedure.parse(shaped);
}
function build(id:VehicleId){
  const only = id==='camry' ? toyota : honda;
  const excluded = id==='camry' ? ['belt','awd-check'] : ['floor','hv-inspect','trans-leak','fuel-toyota','ball'];
  return Object.fromEntries([...checks.filter(item=>!excluded.includes(item.id)),...common,...only].map(def=>[def.id,tailor(def,id)]));
}
export const catalog:Record<VehicleId, Record<string,Procedure>> = {camry:build('camry'),crv:build('crv')};
export const multipoint = (id:VehicleId) => Object.values(catalog[id]).filter(p=>p.action==='inspect' && p.skill==='Owner check').map(p=>p.id);
export function customProcedure(id:string,title:string):Procedure{
  return procedure.parse({...base,id,title,category:'Finalize',action:'service',skill:'Owner record',description:'Owner-defined work',minutes:null,tools:[],sources:[],prep:[],steps:[check('work',title,'Owner-defined','Record the work performed or findings.')],stop:'Use verified instructions for the installed part.',disposal:'Follow local disposal requirements.'});
}
