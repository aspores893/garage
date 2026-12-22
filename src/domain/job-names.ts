// One name for each job on every screen and in the PDF (owner, 2026-12-22: "Oil change" here, "Change oil and filter"
// there). Work is named by what happens to the part; a job that only looks or measures is a check.
const names:Record<string,string>={
  'oil-filter':'Oil change',oil:'Oil change',rotate:'Tire rotation',
  'engine-filter':'Engine air filter change','cabin-filter':'Cabin air filter change',plugs:'Spark plug change',
  'engine-coolant':'Engine coolant change','coolant-drain-fill':'Coolant change',inverter:'Inverter coolant change',
  transaxle:'Transaxle fluid change',cvt:'CVT fluid change',diff:'Rear differential fluid change','brake-fluid':'Brake fluid change',
  'pads-replace':'Brake pad or rotor change','pads-front':'Front brake pad and rotor change','pads-rear':'Rear brake pad and rotor change',
  'battery-replace':'12 V battery change','hv-clean':'Hybrid filter cleaning',additive:'Fuel additive',
  floor:'Floor mat check',wipers:'Wiper and washer check',lights:'Exterior light check',tires:'Tire check',
  'brake-visual':'Visual brake check',brakes:'Brake pad and rotor check',hoses:'Brake hose and line check',
  steering:'Steering check',suspension:'Suspension check',ball:'Ball joint check',cv:'CV boot check',
  fluids:'Fluid level check','cool-inspect':'Cooling system check',exhaust:'Exhaust check',fuel:'Fuel line check',
  'fuel-toyota':'Fuel tank and cap check',underbody:'Underbody check','trans-leak':'Transaxle leak check',
  'air-check':'Engine air filter check','cabin-check':'Cabin air filter check',belt:'Drive belt check',
  battery:'12 V battery check','hv-inspect':'Hybrid battery intake check','awd-check':'AWD driveline check',
  valves:'Valve clearance check','idle-check':'Idle speed check',chassis:'Chassis fastener check',
};
/** A job's name. Saved visits keep the title they were recorded with, so screens name jobs here, not from that title.
 *  The owner's own work and unmapped imported lines have no entry and keep their wording. */
export function jobLabel({id,title}:{id:string;title:string}){
  if(id==='reset')return /Minder/i.test(title)?'Minder reset':'Maintenance reminder reset';
  return names[id]??title;
}
/** "Oil change" to "oil change"; acronyms ("CVT fluid change") and "Minder" keep their capital. */
export const lowerFirst=(text:string)=>text.startsWith('Minder ')?text:text.replace(/^[A-Z](?![A-Z0-9])/,letter=>letter.toLowerCase());
