import {areaSteps,groundedPrep,wheelPart,wheelParts} from '../domain/wheel-area';
import {wheelGuide} from './wheels';
import {guidedFields,guidedTask} from './guided';
import {tireStep} from '../domain/tire-inspection';
import { procedure, type Procedure, type Step, type VehicleId } from '../domain/model';

const wheels = ['Left front','Right front','Left rear','Right rear'];
const single = ['Vehicle'];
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
  {id:'floor',title:'Check driver’s floor mat',category:'Cabin',steps:[check('mat','Mat and pedal clearance','Driver’s footwell','Check that the single driver’s mat fits, is attached to both retainers where fitted, and cannot interfere with either pedal. Remove any stacked or loose mat.')]},
  {id:'wipers',title:'Inspect wipers and washer system',category:'Cabin',steps:[check('wipe','Wiper sweep and rubber','Windshield; also rear glass on CR-V','On wet glass, check for streaks, chatter, or uncleared sections. Look for split rubber, loose attachments, and washer jets that miss the sweep. Use the owner manual’s blade access procedure before lifting an arm.')]},
  {id:'lights',title:'Check exterior lighting',category:'Cabin',steps:[check('lights','Lamp operation','Front, rear, and side exterior lamps','Use a helper or reflection to confirm all fitted lights work. Check lenses for cracks, persistent moisture, and broken mounts.')]},
  {id:'tires',title:'Inspect tires and wheels',category:'Wheels',tools:['Tread-depth gauge','Tire pressure gauge','Flashlight'],steps:[check('tire','Check tread and pressure','Each road wheel','Check cold pressure with a tire gauge. Measure the inner, center and outer grooves at several points around the tire. Keep the lowest depth for each groove. Check both sidewalls for cuts, bulges and punctures.',wheels,[metric('inner','Inner tread','/32 in',32,true),metric('center','Center tread','/32 in',32,true),metric('outer','Outer tread','/32 in',32,true),metric('psi','Cold pressure','psi',150,true),metric('after','Pressure after adjustment','psi')])],stop:'A bulge, exposed cords, or rapid pressure loss requires prompt professional assessment.'},
  {id:'brake-visual',title:'Visually inspect pads and discs',category:'Wheels',steps:[check('visible','Visible brake surfaces','Behind each road wheel','Use a light to look for visible pad lining, rotor damage, uneven contact and fluid residue. Record any surface you cannot see. Leave the result uninspected when only an insufficient portion is visible.',wheels)]},
  {id:'brakes',title:'Inspect and measure front and rear brakes',category:'Wheels',tools:['Flashlight','Brake lining gauge','Rotor micrometer','Dial indicator if checking runout'],prep:[underbody],steps:[check('pads','Measure the pads and check the rotor','Behind each road wheel','Record friction material alone for each pad, rotor thickness if measured, and visible cracking, scoring, uneven contact or leakage. Keep rotor readings separate from the applicable stamped or factory minimum. Check rotor runout using the factory setup and limit.',wheels,[metric('inner','Inboard pad','mm',50,true),metric('outer','Outboard pad','mm',50,true),metric('rotor','Rotor thickness','mm',100),metric('runout','Rotor runout','mm',10)])],stop:'Stop for fluid leakage, metal-on-metal contact, or severe damage. Exact rotor and runout limits require the installed brake configuration.'},
  {id:'hoses',title:'Inspect brake hoses and lines',category:'Underbody',prep:[underbody],steps:[check('hose','Flexible hoses and visible connections','Behind each wheel, from rigid line to caliper','Look for wetness, abrasion, cracking, bulges, damaged mounts and corrosion. Document the area and distinguish a dry mark from fresh wetness.',wheels),check('hard','Rigid lines and hydraulic connections','Underbody and accessible engine-bay lines','Look for heavy scaling, chafe, wet joints and damaged brackets. Record areas concealed by panels.')]},
  {id:'steering',title:'Inspect steering gear, tie rods and boots',category:'Underbody',prep:[underbody],steps:[check('rod','Tie rods and steering rack boots','Front inner wheel wells and rack on front subframe','Compare the left and right sides. Look for a split boot, a missing clamp, a bent tie rod or leaking grease. If anything seems loose, have a shop check it for play.',['Left front','Right front'])]},
  {id:'suspension',title:'Inspect suspension',category:'Underbody',prep:[underbody],steps:[check('suspension','Springs, dampers, bushings and links','At each wheel and its suspension mounting points','Compare the left and right sides. Look for a fresh wet trail down a shock, a broken spring end or a rubber bushing pushed out of place. Check for loose bolts, bent links and marks where the tire rubs. Take each photo from the same angle every time.',wheels)]},
  {id:'ball',title:'Inspect ball joints and dust covers',category:'Underbody',prep:[underbody],steps:[check('ball','Ball joint and dust seal','At front lower control arm to steering knuckle joint','Look for tears, missing retainers and grease escape. Have a shop use the factory loading and measurement method if play is suspected.',['Left front','Right front'])]},
  {id:'cv',title:'Inspect axle CV boots',category:'Underbody',prep:[underbody],steps:[check('boot','Check the CV boot','At each driven wheel and inward along the half-shaft','Shine a light into the rubber folds and around both clamps. Look for cracks hidden in the valleys. Note any clicking or vibration.',['LF outer','LF inner','RF outer','RF inner'])]},
  {id:'fluids',title:'Inspect accessible fluid levels and condition',category:'Under hood',steps:[check('levels','Visible reservoirs and fluid levels','Engine bay, using the owner’s manual layout','With the car cold and level, record oil dipstick and visible coolant and brake reservoir levels relative to markings. Check for fresh seepage. Do not open a hot cooling system or sealed driveline assembly.')]},
  {id:'cool-inspect',title:'Inspect cooling system condition',category:'Under hood',steps:[check('cooling','Coolant reservoirs, hoses and radiator','Engine bay; radiator and condenser behind grille','Check with the car off and the engine cold. Look for a low reservoir level, crusty stains or damaged hoses. Look through the grille for blocked radiator fins. If you see signs of a leak, note where it is. A shop can test the coolant strength and the system pressure.')]},
  {id:'exhaust',title:'Inspect exhaust and mountings',category:'Underbody',prep:[underbody],steps:[check('exhaust','Exhaust pipes, hangers and heat shields','Along the underside to the rear outlet','Wait until the exhaust is cool. Look for broken hangers, loose heat shields, dents and holes. Check each joint for black soot. If you smell fumes or hear a new noise, have the exhaust checked.')]},
  {id:'fuel',title:'Inspect fuel lines and connections',category:'Underbody',prep:[underbody],steps:[check('lines','Fuel lines and connections','Underbody between fuel tank and engine compartment','Look and smell for fuel. Check for wet connections, damage and lines rubbing on the body. Don’t touch the fittings. The fuel in them is under pressure. If fuel is leaking, keep sparks and flames away and get it repaired.')]},
  {id:'fuel-toyota',title:'Inspect tank straps, vent hoses and cap seal',category:'Underbody',prep:[underbody],steps:[check('tank','Fuel tank straps and vent hoses','Rear underbody and fuel filler door','Check the fuel tank straps for rust and the vent hoses for damage. Open the fuel door and check the cap seal for tears. Take a photo of anything you find. Note any area hidden behind covers.')]},
  {id:'underbody',title:'Inspect underbody for leaks and rust',category:'Underbody',prep:[underbody],steps:[check('structure','Underbody','Visible floor, subframes, shields and pinch seams','Look for loose shields, fresh fluid, flaking rust, bent metal and holes. Look closest around the mounts that carry weight. Note exactly where you find anything. Have damage to the frame or mounts checked.')]},
  {id:'trans-leak',title:'Inspect hybrid transaxle for leaks',category:'Underbody',prep:[underbody],steps:[check('case','Transaxle case and seals','Beside the engine at the front axle outputs','Check the seals and plugs you can see for fresh fluid or a drip that keeps coming back. Note where it is. A shop can tell which fluid it is and check the level.')]},
  {id:'air-check',title:'Inspect engine air filter',category:'Under hood',steps:[check('element','Engine air filter','Under-hood intake airbox','Open the airbox and lift out the filter. Check it for debris, damaged pleats and a bent seal. Check the engine side for dirt. Put the filter back and close the airbox.')]},
  {id:'belt',title:'Inspect engine drive belt',category:'Under hood',steps:[check('belt','Drive belt','Accessory drive at the end of the Honda engine','Check with the engine off and the key away from the car. Look for fraying, missing ribs and a shiny, glazed surface. Check that the belt runs straight on each pulley. Keep your hands out from between the belt and the pulleys. Have a belt that seems loose checked, along with any part you can’t see.')]},
  {id:'battery',title:'Inspect and test the 12V battery',category:'Under hood',tools:['Compatible 12V battery tester'],steps:[check('battery','Case, terminals and tester output','Use the vehicle manual to locate the 12V battery and confirm approved test connections','Inspect for damage, loose terminals or corrosion. Read chemistry and rated CCA from the installed battery when available. Use the tester’s correct rating standard and record the readings without assuming a universal pass threshold.',single,[metric('volts','Resting voltage','V',30),metric('rated','Rated CCA','A',2500),metric('cca','Measured CCA','A',2500)])]},
  {id:'hv-inspect',title:'Inspect hybrid battery cooling intake',category:'Cabin',steps:[check('vent','Intake grille and filter','Under the rear seat cushion, at the lower side of the rear seat base; owner manual pp. 477–481','Check for luggage, covers, lint or pet hair blocking the grille. Use the cleaning procedure if dirt remains. Avoid water and never open the traction battery housing.')]},
  {id:'awd-check',title:'Inspect AWD driveline',category:'Underbody',prep:[underbody],steps:[check('diff','Driveshaft and rear differential','Along center underbody and between rear half-shafts','Look along the driveshaft and around the rear differential. Check for damage, seeping fluid, loose shields and grease thrown onto nearby parts. Don’t move the joints.')]},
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
  {id:'valves',title:'Inspect valve clearance',category:'Under hood',skill:'Factory procedure needed',steps:[check('clearance','Valve clearance','Valvetrain under cylinder head cover','From the shop’s paperwork, note the cold clearance readings and which valves were adjusted. The limits and the crank order come from this engine’s service data.')]},
  {id:'idle-check',title:'Inspect idle speed',category:'Under hood',skill:'Factory procedure needed',steps:[check('idle','Idle speed','Engine running, use appropriate scan tool','Use the factory test conditions and idle spec. Note the idle speed and the conditions you measured it under.')]},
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
  const {operations,treadLimit}=wheelGuide(id);
  const ownerSource=id==='camry'?'O':'H';
  if (def.id==='tires') {
    shaped.steps=[check(tireStep,'Inspect tires','Four road tires',operations.tires.preparation,wheels,[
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
      instruction:step.instruction.replace(/the (old|new) filter/g,'the filter')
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
