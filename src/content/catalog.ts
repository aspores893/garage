import {areaSteps,groundedPrep,wheelPart,wheelParts} from '../domain/wheel-area';
import {wheelGuide} from './wheels';
import {guidedFields,guidedTask} from './guided';
import {tireStep} from '../domain/tire-inspection';
import { procedure, type Procedure, type Step, type VehicleId } from '../domain/model';
import { ftlb,unit } from '../domain/units';

const wheels = ['Left front','Right front','Left rear','Right rear'];
const single = ['Vehicle'];
/** Check steps whose part sits in a different place on each car (catalog text is the Camry's). */
const byCar:Record<string,Record<VehicleId,string>> = {
  'cool-inspect':{
    camry:'With the engine cold, open the hood. Find the two pink coolant tanks at the front of the engine bay on the passenger side. Check that neither tank is empty. Follow each coolant hose you can see from end to end. Check the hoses and clamps for cracks, swelling, kinks, rubbing, looseness and wet or crusty spots. Look through the grille at the condenser and radiator for leaves, bent fins, corrosion and wet spots. Pick out any debris you can reach without pushing anything through the grille. Replace any hose that’s cracked, swollen or leaking.',
    crv:'With the engine cold, open the hood. Find the see-through coolant reserve tank on the passenger side, near the blue washer cap. Check that the tank isn’t empty. Follow each coolant hose you can see from end to end. Check the hoses and clamps for cracks, swelling, kinks, rubbing, looseness and wet or crusty spots. Look through the grille at the condenser and radiator for leaves, bent fins, corrosion and wet spots. Pick out any debris you can reach without pushing anything through the grille. Replace any hose that’s cracked, swollen or leaking.',
  },
  underbody:{
    camry:'Work along the underside from front to rear with a light. Look for loose or missing shields, flaking rust, bent metal and holes. Check the subframe and suspension mounts, which carry the car’s weight, most closely. Look for fresh fluid. Take a photo of anything you find. Refit or tighten any loose shield. Don’t drive the car if a mount is bent or rusted through.',
    crv:'Work along the underside from front to rear with a light. Look for loose or missing shields, flaking rust, bent metal and holes. Check the subframe and suspension mounts, which carry the car’s weight, most closely. Check the CVT case, its pan, hoses and plugs for fresh fluid and drips. Check the AWD transfer case at the CVT the same way. Tell fresh, wet fluid from old, dusty residue. Leave the filler and drain plugs closed. Take a photo of anything you find. Refit or tighten any loose shield. Don’t drive the car if fluid is dripping from the CVT, or if a mount is bent or rusted through.',
  },
};
const underbody = 'Put the car on jack stands at its lift points before you go under it.';
const metric = (id:string,label:string,unit:string,max=150,required=false) => ({id,label,unit,min:0,max,required});
function check(id:string,label:string,location:string,instruction:string,positions=single,measures:Step['measures']=[]):Step {
  return {id,label,instruction,location,positions,measures};
}
const base = {
  skill:'Owner check',action:'inspect',minutes:[5,15],tools:['Flashlight'],supplies:[],specs:[],
  prep:['Set the parking brake and turn the car fully off.'],
  stop:'Stop if you can’t reach the part or you find damage you can’t identify.', final:'Record what you observed, any inaccessible areas, and the follow-up you plan.',
  disposal:'No consumables expected.',
} as const;
type Def = Pick<Procedure,'id'|'title'|'category'|'steps'> & Partial<Omit<Procedure,'id'|'title'|'category'|'steps'>>;
const checks:Def[] = [
  {id:'floor',title:'Check driver’s floor mat',category:'Cabin',steps:[check('mat','Mat and pedal clearance','Driver’s footwell','Take out any extra mat. Check that the mat is the one made for this car and lies right side up. Lock each mat hook. Press each pedal all the way down. Neither pedal should touch the mat.')]},
  {id:'wipers',title:'Inspect wipers and washer system',category:'Cabin',steps:[check('wipe','Wiper sweep and rubber','Windshield; also rear glass on CR-V','On wet glass, check for streaks, chatter, or uncleared sections. Look for split rubber, loose attachments, and washer jets that miss the sweep. Use the owner manual’s blade access procedure before lifting an arm.')]},
  {id:'lights',title:'Check exterior lighting',category:'Cabin',steps:[check('lights','Lamp operation','Front, rear, and side exterior lamps','Have a helper watch, or watch the reflection in a window. Turn on each light, one at a time. Each light should work. Check each lens for cracks and water inside.')]},
  {id:'tires',title:'Inspect tires and wheels',category:'Wheels',tools:['Tread-depth gauge','Tire pressure gauge','Flashlight'],steps:[check('tire','Check tread and pressure','Each road wheel','Check the pressure with a tire gauge after the car has sat for at least 3 hours. Compare it with the cold pressure on the label on the driver’s door jamb. Measure the tread depth in the inner, center and outer grooves at several points around the tire. Keep the lowest reading for each groove. Check the tread and both sidewalls for bulges, cuts, cracks, showing cords and anything stuck in the tire. Leave a nail or screw in place until the tire is repaired. Replace the tire if the tread is level with the wear bars or the tire is damaged.',wheels,[metric('inner','Inner tread','/32 in',32,true),metric('center','Center tread','/32 in',32,true),metric('outer','Outer tread','/32 in',32,true),metric('psi','Cold pressure','psi',150,true),metric('after','Pressure after adjustment','psi')])],stop:'A bulge, exposed cords, or rapid pressure loss requires prompt professional assessment.'},
  {id:'brake-visual',title:'Visually inspect pads and discs',category:'Wheels',steps:[check('visible','Visible brake surfaces','Behind each road wheel','Use a light to look for visible pad lining, rotor damage, uneven contact and fluid residue. Record any surface you cannot see. Leave the result uninspected when only an insufficient portion is visible.',wheels)]},
  {id:'brakes',title:'Inspect and measure front and rear brakes',category:'Wheels',tools:['Flashlight','Brake lining gauge','Rotor micrometer','Dial indicator if checking runout'],prep:[underbody],steps:[check('pads','Measure the pads and check the rotor','Behind each road wheel','Record friction material alone for each pad, rotor thickness if measured, and visible cracking, scoring, uneven contact or leakage. Keep rotor readings separate from the applicable stamped or factory minimum. Check rotor runout using the factory setup and limit.',wheels,[metric('inner','Inboard pad','mm',50,true),metric('outer','Outboard pad','mm',50,true),metric('rotor','Rotor thickness','mm',100),metric('runout','Rotor runout','mm',10)])],stop:'Stop for fluid leakage, metal-on-metal contact, or severe damage. Exact rotor and runout limits require the installed brake configuration.'},
  {id:'hoses',title:'Inspect brake hoses and lines',category:'Underbody',prep:[underbody],steps:[check('hose','Flexible hoses and visible connections','Behind each wheel, from rigid line to caliper','Follow the hose from the metal line to the caliper. Check it for wet fluid, rubbing, cracks and bulges.',wheels),check('hard','Rigid lines and hydraulic connections','Underbody and accessible engine-bay lines','Follow the metal lines under the car. Check them for wet joints, heavy rust and loose clips.')]},
  {id:'steering',title:'Inspect steering gear, tie rods and boots',category:'Underbody',prep:[underbody],steps:[check('rod','Tie rods and steering rack boots','Behind the front wheel and in to the steering gearbox','Find the tie rod where it joins the steering knuckle behind the front wheel. Check the dust boot on the tie-rod end for tears and leaking grease. Check the tie rod for bends. Check that the locknut on the tie rod is tight. Follow the tie rod inward to the rubber rack boot at the end of the steering gearbox. Check every fold of the rack boot for splits and leaking grease. Check that both rack boot clamps are tight and in place. Check the steering gearbox and its mounts for cracks and loose bolts. Don’t drive the car if a tie rod is bent or a joint is loose.',['Left front','Right front'])]},
  {id:'suspension',title:'Inspect suspension',category:'Underbody',prep:[underbody],steps:[check('suspension','Springs, dampers, bushings and links','At each wheel and its suspension mounting points','At each wheel, find the strut or shock absorber, the coil spring, the control arms and the stabilizer link. Check the strut or shock for a fresh, wet oil trail down its body. Check the coil spring for a broken end and check that it sits in its seats. Check the rubber bushings for splits and rubber pushed out of place. Check for loose bolts, bent arms or links and marks where the tire rubs. Compare each part with the one on the other side. Take each photo from the same angle every time.',wheels)]},
  {id:'ball',title:'Inspect ball joints and dust covers',category:'Underbody',prep:[underbody],steps:[check('ball','Ball joint and dust seal','At front lower control arm to steering knuckle joint','Find the ball joint where the front lower control arm meets the steering knuckle. Check its rubber dust cover for tears, cracks and leaking grease. Check that the dust cover and its retainer sit fully in place.',['Left front','Right front'])]},
  {id:'cv',title:'Inspect axle CV boots',category:'Underbody',prep:[underbody],steps:[check('boot','Check the CV boot','At each driven wheel and inward along the half-shaft','Shine a light into each fold of the boot, all the way around. Check the bottoms of the folds for cracks and splits. Check that both clamps are tight and in place. Look for grease thrown onto the parts nearby.',['LF outer','LF inner','RF outer','RF inner'])]},
  {id:'fluids',title:'Inspect accessible fluid levels and condition',category:'Under hood',steps:[check('levels','Visible reservoirs and fluid levels','Engine bay, using the owner’s manual layout','With the car cold and level, record oil dipstick and visible coolant and brake reservoir levels relative to markings. Check for fresh seepage. Do not open a hot cooling system or sealed driveline assembly.')]},
  {id:'cool-inspect',title:'Inspect cooling system condition',category:'Under hood',steps:[check('cooling','Coolant reservoirs, hoses and radiator','Engine bay and radiator behind the grille',byCar['cool-inspect'].camry)]},
  {id:'exhaust',title:'Inspect exhaust and mountings',category:'Underbody',prep:[underbody],steps:[check('exhaust','Exhaust pipes, hangers and heat shields','Along the underside, engine to tailpipe','With the exhaust cold, follow the pipe from the engine back to the muffler and the tailpipe. Check the pipes and muffler for holes, cracks, dents and flaking rust. Ignore light, even surface rust. Check each joint for black soot, which marks a leak. Check that each rubber hanger holds the pipe up and isn’t cracked or torn. Check that each heat shield is tight. Check that the exhaust doesn’t touch the fuel lines or brake lines. Don’t drive the car if the pipe hangs loose or you smell exhaust inside the car.')]},
  {id:'fuel',title:'Inspect fuel lines and connections',category:'Underbody',prep:[underbody],steps:[check('lines','Fuel lines and connections','Under the car, fuel tank to engine','Find the fuel lines that run under the car from the fuel tank forward to the engine. Follow each line and check for wet spots, rust, cracks and dents. Check for places where a line rubs on the body. Check that each clip holds its line and each hose clamp is tight. Leave the connectors alone, because the fuel in them is under pressure. If a line is wet with fuel or crushed, keep sparks and flames away and don’t start the car until the line is repaired.')]},
  {id:'fuel-toyota',title:'Inspect tank straps, vent hoses and cap seal',category:'Underbody',prep:[underbody],steps:[check('tank','Fuel tank straps and vent hoses','Fuel tank under the car and fuel door','Find the two metal bands that hold the fuel tank under the car. Check both bands and their ends for looseness, rust that eats into the metal, bends and cracks. Follow the vapor hoses from the tank and check the bends for cracks, kinks, rubbing and wet spots. Hold the fuel door opener until the fuel door opens, which can take about 10 seconds. Loosen the fuel cap slowly and take it off. Check the rubber seal on the cap for cracks, flattening and missing pieces. Put the cap back on and tighten it until it clicks once. Replace the cap with the same type if its seal is damaged.')]},
  {id:'underbody',title:'Inspect underbody for leaks and rust',category:'Underbody',prep:[underbody],steps:[check('structure','Underbody','Visible floor, subframes, shields and pinch seams',byCar.underbody.camry)]},
  {id:'trans-leak',title:'Inspect hybrid transaxle for leaks',category:'Underbody',prep:[underbody],steps:[check('case','Transaxle case and seals','Beside the engine at the front axle outputs','Find the hybrid transaxle beside the engine, where the front axles come out. Check the case seams and the area around the drain and filler plugs for fresh fluid and drips. Check both axle seals, where the axles enter the case, for fresh fluid. Check the transaxle cooler hoses and their connections for cracks and wet spots. Tell fresh, wet fluid from old, dusty residue. Leave the filler and drain plugs closed. Take a photo of any wet spot. Don’t drive the car if fluid is dripping from the transaxle.')]},
  {id:'air-check',title:'Inspect engine air filter',category:'Under hood',steps:[check('element','Engine air filter','Airbox, driver’s side front of the engine bay','Find the airbox at the front of the engine bay on the driver’s side. Loosen the four cover screws with an 8 mm socket. Lift the cover just enough to pull the filter straight up and out. Check the pleats for heavy dirt, tears, oil and water. Check the rim for damage and gaps. Don’t clean the filter with compressed air. Replace the filter if it’s torn, oily, wet or clogged with dirt. Otherwise, put the filter back with its tab facing the same way. Tighten the four screws evenly until they’re just snug.')]},
  {id:'belt',title:'Inspect engine drive belt',category:'Under hood',steps:[check('belt','Drive belt','Passenger-side end of the engine','With the engine off and cold, find the drive belt at the passenger-side end of the engine. Find the belt tensioner and its pointer. Check that the pointer sits between the two range marks. Look along the ribs, back and edges for cracks, missing pieces, fraying or oil. Replace the belt if it’s cracked or damaged, or if the pointer is outside the marks.')]},
  {id:'battery',title:'Inspect and test the 12V battery',category:'Under hood',tools:['12V battery tester'],steps:[check('battery','Case, terminals and tester output','Use the vehicle manual to locate the 12V battery and confirm approved test connections','Inspect for damage, loose terminals or corrosion. Read chemistry and rated CCA from the installed battery when available. Use the tester’s correct rating standard and record the readings without assuming a universal pass threshold.',single,[metric('volts','Resting voltage','V',30),metric('rated','Rated CCA','A',2500),metric('cca','Measured CCA','A',2500)])]},
  {id:'hv-inspect',title:'Inspect hybrid battery cooling intake',category:'Cabin',steps:[check('vent','Intake grille and filter','Under the rear seat cushion, at the lower side of the rear seat base; owner manual pp. 477–481','Check for luggage, covers, lint or pet hair blocking the grille. Use the cleaning procedure if dirt remains. Avoid water and never open the traction battery housing.')]},
  {id:'awd-check',title:'Inspect AWD driveline',category:'Underbody',prep:[underbody],steps:[check('diff','Driveshaft and rear differential','Middle of the underside, back to the rear differential','Find the driveshaft running down the middle of the underside to the rear differential between the rear wheels. Check the driveshaft and its joints for dents, damage and thrown grease. Check that the shields near the driveshaft are tight. Check the rear differential case, its seals and the drain and filler plugs for fresh fluid and drips. Tell fresh, wet fluid from old, dusty residue. Don’t drive the car if fluid is dripping from the differential or an AWD warning is on.')]},
];
type ServiceOptions = Pick<Def,'specs'|'tools'|'supplies'|'sources'|'skill'|'prep'|'stop'|'final'|'disposal'>;
function service(id:string,title:string,category:Procedure['category'],location:string,instruction:string,opts:ServiceOptions={}):Def {
  return {id,title,category,action:'replace',skill:'Factory procedure needed',minutes:null,steps:[check('work',title,location,instruction)],...opts};
}
const common:Def[] = [
  service('rotate','Rotate tires','Wheels','Road wheels','Rotate the four road wheels in the pattern for the fitted tires and record the original and new positions.'),
  service('engine-filter','Replace engine air filter','Under hood','Engine intake airbox','Fit a new filter matched to your car, sealing edge seated evenly, and secure the airbox lid.',{supplies:['Engine air filter matched to your car']}),
  service('cabin-filter','Replace cabin air filter','Cabin','HVAC housing behind glove box','Fit a new filter matched to your car with its airflow mark the right way and confirm the glove box closes normally.',{supplies:['Cabin air filter matched to your car']}),
  service('plugs','Replace spark plugs','Under hood','Ignition coils on cylinder head','Replace the four spark plugs with plugs matched to your car and record the part number.',{supplies:['Four spark plugs matched to your car']}),
  service('engine-coolant','Replace engine coolant','Under hood','Engine cooling circuit','Get the drain points, fill amount and air bleed steps for this engine first. Afterward, note the coolant used, what was done and the leak check result.',{disposal:'Put the old coolant in a closed, labeled container and take it to a disposal site.'}),
  service('brake-fluid','Replace brake fluid','Wheels','Hydraulic brake system','Bleed in the factory order and run the scan tool steps for this car. Note the exact fluid and who did the work. A firm pedal alone doesn’t prove every step was done.',{disposal:'Keep the old brake fluid in its own container and take it to a disposal site.'}),
  service('pads-replace','Replace pads or rotors','Wheels','Wheel brakes','Buy pads and rotors that match your VIN and axle. Before you take anything apart, get the caliper, rotor and bracket specs for this car. Get its steps for the electronic parking brake or hybrid brakes too.',{prep:[underbody],supplies:['Brake pads or rotors matched to your VIN and axle']}),
  // Guided pads-and-rotors jobs, one per axle (owner #12, 2026-12-14); pads-replace stays for old records.
  service('pads-front','Replace front brake pads and rotors','Wheels','Front wheel brakes','Replace the front pads and rotors.',{prep:[underbody]}),
  service('pads-rear','Replace rear brake pads and rotors','Wheels','Rear wheel brakes','Replace the rear pads and rotors.',{prep:[underbody]}),
  service('battery-replace','Replace 12V battery','Under hood','12V battery, see owner manual location','Fit a battery that matches the old one and note its type and rating.',{disposal:'Return the old battery to a battery recycler.'}),
];
const honda:Def[] = [
  service('coolant-drain-fill','Replace engine coolant','Under hood','Engine radiator and expansion tank',
    'Drain the radiator, refill through the expansion tank and bleed the air.',{sources:['H','HC'],disposal:'Take used coolant to a disposal site in a closed, labeled container.'}),
  service('oil','Replace engine oil','Under hood','Engine sump and filler cap','Drain the engine oil, fit a new drain washer, refill and check the level.',{disposal:'Take the used oil to a recycling drop-off.'}),
  service('oil-filter','Replace engine oil and filter','Under hood','Engine sump, oil filter, and filler cap','Drain the engine oil, replace the filter and drain washer, refill and check the level.',{disposal:'Take the used oil and filter to a recycling drop-off.'}),
  service('cvt','Replace AWD CVT fluid','Underbody','CVT at front transaxle','Honda sends CVT fluid checks and changes to a dealer. From the paperwork, note the fluid, amounts and final level.',{sources:['H','HT'],supplies:['Honda HCF-2']}),
  service('diff','Replace AWD rear differential fluid','Underbody','Rear differential between rear half-shafts','Drain and refill the rear differential with new plug washers and set the level at the filler opening. Note how much went in and any leaks.',{sources:['H','HT','D'],supplies:['Honda DPSF-II']}),
  {id:'valves',title:'Inspect valve clearance',category:'Under hood',skill:'Factory procedure needed',steps:[check('clearance','Valve clearance','Under the cylinder head cover',`Let the engine cool until the coolant is below 38 °C (100 °F). Take off the ignition coils and the cylinder head cover. Take off the right front wheel and the engine undercover to reach the crankshaft pulley. Turn the crankshaft clockwise until the white mark on the pulley lines up with the pointer and the UP mark on the cam sprocket is at the top. Slide a feeler gauge between each adjusting screw and its valve stem. The gauge should drag slightly. Intake clearance should be 0.21–0.25 mm, and exhaust clearance 0.25–0.29 mm. Turn the crankshaft clockwise to bring cylinders 3, 4 and 2 to the top in that order. Check each cylinder the same way. Adjust any valve outside its range. Tighten its locknut to ${ftlb(14)}${unit} and measure it again. Write down every reading. After you refit the cover, wait at least 3 hours before you start the engine.`)]},
  {id:'idle-check',title:'Inspect idle speed',category:'Under hood',skill:'Factory procedure needed',steps:[check('idle','Idle speed','Scan tool at the data link connector','Connect a scan tool to the data link connector. Start the engine outdoors with the car in P. Hold the engine at 3,000 rpm until the radiator fan comes on. Let the engine idle. Turn off the lights, the A/C and other electrical loads. Wait until the radiator fan stops. Read the idle speed on the scan tool. The idle should be 720 ± 50 rpm. Turn on the A/C at max cool, the blower on high and the high beams. After one minute, the idle should still be 720 ± 50 rpm. If either reading is outside the range, run the idle learn procedure with the scan tool and check again.')]},
  {id:'reset',title:'Record Maintenance Minder reset',category:'Finalize',action:'reset',steps:[check('display','Physical dashboard reset','Driver information display','With ignition ON, open the wrench screen using Display/Information, press ENTER, then hold ENTER about 10 seconds. Select and confirm only completed maintenance items. Display Audio vehicles may also offer reset through settings. See owner’s manual p. 574.')]},
];
const toyota:Def[] = [
  service('oil-filter','Replace engine oil and filter','Under hood','Engine sump, spin-on oil filter, and filler cap','Drain the engine oil, replace the filter and drain plug gasket, refill and check the level.',{sources:['T','O','F','L'],disposal:'Take the used oil and filter to a recycling drop-off.'}),
  {...service('hv-clean','Clean hybrid battery cooling intake filter','Cabin','Air intake at the rear seat base','Switch the hybrid system off, vacuum the intake grille and clean the filter behind its cover.',{skill:'Owner check',sources:['T','O'],stop:'Don’t put tools into the duct. Don’t open the hybrid battery case.'}),action:'clean'},
  service('inverter','Replace inverter coolant','Under hood','Separate inverter/power control cooling circuit','Drain, refill and bleed the inverter cooling circuit. Keep the inverter and engine coolant records separate.',{sources:['T','O','TT'],supplies:['Toyota Super Long Life Coolant']}),
  service('transaxle','Replace hybrid transaxle fluid','Underbody','Hybrid transaxle at front axle','Drain and refill the P710 hybrid transaxle and set the level at the filler opening. Note whether it was done because of its condition or as an option.',{sources:['T','O','TT'],supplies:['Toyota Genuine ATF WS']}),
  {id:'chassis',title:'Check chassis and body fastener torque',category:'Underbody',action:'service',skill:'Factory procedure needed',prep:[underbody],steps:[check('torque','Chassis and body fasteners','Fastener locations from the Toyota service schedule and factory manual','Use Toyota’s list of fasteners and their torques. Note which ones you checked and any hardware that needs replacing.')]},
  {id:'additive',title:'Add scheduled regional fuel additive',category:'Under hood',action:'service',steps:[check('fuel','Fuel additive','Fuel tank filler','This is only for cars on the Hawaii and Puerto Rico schedule. Use the Toyota product or an equivalent Toyota approves, and follow the directions on the package.')]},
  {id:'reset',title:'Record scheduled maintenance reminder reset',category:'Finalize',action:'reset',steps:[check('display','Physical dashboard reset','Multi-information display','After scheduled service, use steering wheel controls to enter Settings and Vehicle Settings for the installed display, select Scheduled Maintenance and confirm. Check owner manual p. 431 for 4.2-inch and 7-inch display differences.')]},
];
/** Research-backed walkthrough, specs and record fields (src/content/guided.ts) replace the coarse catalog content. A task
 *  research gives no steps for keeps its single catalog step; its instruction takes research's notes when there are any. */
function withResearch(shaped:Procedure,id:VehicleId):Procedure{
  const fields=guidedFields(id,shaped.id);
  if(!fields)return shaped;
  const notes=guidedTask(id,shaped.id)?.notes??[];
  const steps=fields.steps??(notes.length?shaped.steps.map(step=>({...step,instruction:notes.join(' ')})):shaped.steps);
  return {...shaped,...fields,steps,sources:[...new Set([...shaped.sources,...fields.sources??[]])],
    skill:shaped.action==='inspect'||shaped.skill==='Owner check'?shaped.skill:fields.skill??shaped.skill};
}
function tailor(def:Def, id:VehicleId):Procedure {
  const own=byCar[def.id]?.[id];
  if(own)def={...def,steps:def.steps.map((step,index)=>index===0?{...step,instruction:own}:step)};
  const main = id==='camry' ? ['T','O'] : ['H'];
  const shaped = {...base,description:def.steps[0].instruction,sources:main,...def};
  if (id==='crv' && def.id==='cv') shaped.steps=[{...shaped.steps[0],positions:[...shaped.steps[0].positions,'LR outer','LR inner','RR outer','RR inner']}];
  if (id==='camry' && def.id==='brakes') shaped.specs=[{text:'Pad wear limit: 1.0 mm (0.04 in) of friction material, not counting the backing plate.',section:'p. 561 / Brakes',source:'O'}];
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
  const {treadLimit}=wheelGuide(id);
  const ownerSource=id==='camry'?'O':'H';
  if (def.id==='tires') {
    shaped.steps=[check(tireStep,'Inspect tires','Four road tires',def.steps[0].instruction,wheels,[
      ...['inner','center','outer'].map(zone=>metric(zone,zone[0].toUpperCase()+zone.slice(1)+' tread','/32 in',40)),
      metric('psi','Cold pressure','psi',100),metric('after','Pressure after adjustment','psi',100),
    ])];
    shaped.specs=[{text:`Replace the tire when the tread is flush with the wear bars (${treadLimit}/32 in). Set the cold pressure from the door jamb label.`,section:id==='camry'?'p. 455 / Checking tires':'pp. 600–601 / Wear Indicators',source:ownerSource}];
    shaped.stop='Don’t drive on a tire with a bulge, showing cords, tread coming apart, or fast air loss.';
  }
  if (def.id==='engine-coolant') shaped.specs=id==='camry'?[{text:'Toyota Super Long Life Coolant; verify mixture equivalence in the manual.',source:'O',section:'Specifications / Cooling system'}]:[{text:'Honda Long-Life Antifreeze/Coolant Type 2.',source:'H',section:'Specifications / Engine Coolant'}];
  if (def.id==='brake-fluid') shaped.sources=[...shaped.sources,id==='camry'?'CCN':'SG'];
  if (def.id==='brake-fluid') shaped.specs=id==='camry'?[{text:'Brake fluid: FMVSS No. 116 DOT 3 or DOT 4, or SAE J1703 or J1704.',source:'O',section:'p. 561 / Brakes'}]:[{text:'Honda Heavy Duty Brake Fluid DOT 3.',source:'H',section:'Specifications / Brake Fluid'}];
  return procedure.parse(withResearch(procedure.parse(shaped),id));
}
/** The cabin filter check reuses the replacement job's screens; these keep each sentence one action or check. */
const cabinCheckWording:[string,string][] = [
  ['The whole glove box stays in. Only the small panel inside it comes out. Unclip the right side of the inner panel.','Leave the glove box in place. Unclip the right side of the small panel inside it.'],
  ['Pull the filter case straight out. Keep it level so the debris stays in it. Note the UP marks. Then unhook','Keep the filter case level as you pull it straight out. Find the UP marks on the filter and the case. Unhook'],
  ['Pull the filter straight out. Keep it level so debris doesn’t spill. Note which way its arrow or UP mark points.','Keep the filter level as you pull it straight out. Check which way the filter’s arrow or UP mark points.'],
  ['The filter lid is the narrow cover behind it. Squeeze the tabs at both ends of the lid and pull it out.','Squeeze the tabs at both ends of the narrow filter lid behind the glove box. Pull the lid out.'],
  ['A charcoal filter is dark even when it’s fine.','Don’t judge a charcoal filter by its dark color.'],
];
function build(id:VehicleId){
  const only = id==='camry' ? toyota : honda;
  // Owner 2026-12-07: the CR-V's engine coolant job is its radiator drain-and-fill (coolant-drain-fill), which clears Minder 5.
  const excluded = id==='camry' ? ['belt','awd-check'] : ['floor','hv-inspect','trans-leak','fuel-toyota','ball','engine-coolant'];
  const jobs:Record<string,Procedure>=Object.fromEntries([...checks.filter(item=>!excluded.includes(item.id)),...common,...only].map(def=>[def.id,tailor(def,id)]));
  const cabin=jobs['cabin-filter'];
  jobs['cabin-check']=procedure.parse({...tailor({id:'cabin-check',title:'Check cabin air filter',category:'Cabin',
    steps:[check('filter','Cabin air filter','Behind the glove box','Check the cabin air filter for debris and damage.')]},id),
    sources:cabin.sources,tools:cabin.tools,steps:cabin.steps.map((step,index)=>({
      id:step.id,label:index===2?'Refit the cabin air filter':index===1?'Inspect the cabin air filter':step.label,location:step.location,positions:step.positions,measures:[],
      instruction:cabinCheckWording.reduce((text,[from,to])=>text.replace(from,to),step.instruction.replace(/the (old|new) filter/g,'the filter'))
    }))});
  return jobs;
}
export const catalog:Record<VehicleId, Record<string,Procedure>> = {camry:build('camry'),crv:build('crv')};
/** Jobs kept so old records still read, but never offered (owner, 2026-12-12: every oil change includes the filter). */
// Not offered (owner): regional fuel additive (2026-12-12 schedule decision) and the chassis fastener torque check
// (factory list and torques only, not routine DIY; audit 2026-12-14). Their history still resolves through the catalog.
// Replace pads or rotors became the front and rear guided jobs (owner, 2026-12-14: "completely useless. There are no steps").
export const retiredTasks:Record<VehicleId,readonly string[]> = {camry:['additive','chassis','pads-replace'],crv:['oil','additive','chassis','pads-replace']};
/** The jobs the owner can pick: the catalog without retired ones. */
export const pickable = (id:VehicleId) => Object.values(catalog[id]).filter(p=>!retiredTasks[id].includes(p.id));
/** The job offered for a need: an oil-only need becomes the oil and filter change. */
export const offeredTask = (task:string) => task==='oil' ? 'oil-filter' : task;
export const multipoint = (id:VehicleId) => Object.values(catalog[id]).filter(p=>p.action==='inspect' && p.skill==='Owner check').map(p=>p.id);
export function customProcedure(id:string,title:string):Procedure{
  return procedure.parse({...base,id,title,category:'Finalize',action:'service',skill:'Owner record',description:'Owner-defined work',minutes:null,tools:[],sources:[],prep:[],steps:[check('work',title,'Owner-defined','Note what you did or found.')],stop:'Follow the instructions for the part you’re fitting.',disposal:'Take old parts and fluids to a local disposal or recycling site.'});
}
