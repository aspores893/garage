// What each job's lines need and change, for organizing several jobs into one visit (src/domain/visit-plan.ts).
// Hand-authored. The car state on raise and lower screens comes from the guided research tags (line.state); these rules
// add what those tags cannot say: which lines need a cold or warm engine, which run the engine, which drain or refill a
// fluid the engine needs, and which actions several jobs share (warming up, loosening the wheel nuts, refitting wheels).
// Everything here restates the researched procedure; nothing changes a step's method, order inside a step, or a number.

/** A state change several jobs can share: one screen does it for every job that needs it. */
export type Move='raise-front'|'raise-all'|'lower'|'warm'|'cool'|'loosen'|'wheels-on'|
  /** Under covers by name, comma-separated: removing one another job also needs removes it once. */
  `cover-off:${string}`|`cover-on:${string}`;
type FixedMove=Exclude<Move,`cover-${string}`>;
/** Where the car must be. raised: front or all four on stands. level: on the ground or on four stands. */
export type CarNeed='ground'|'raised'|'all'|'level'|'any';
export type LineFlags={
  /** The line is this shared action. */
  ensure?:Move;
  car?:CarNeed;
  engine?:'cold'|'warm';
  /** Runs the engine: needs every engine fluid in place and leaves the engine warm. */
  runs?:boolean;
  /** Drains a fluid the engine needs; the engine cannot run until the matching refill. */
  drains?:string;
  /** Takes a while (draining): other work can fit in meanwhile. */
  waits?:boolean;
  refills?:string;
  /** Effect on the wheels: removed or refitted. */
  wheels?:'off'|'on';
  /** Screen title when a screen starts with this line partway through its step (names the part). */
  title?:string;
  /** Drives the car: comes after every other job's work that needs the car parked (brakes bled, wheel nuts torqued). */
  drives?:boolean;
  /** Part of a shared raise that another job leads: its lines still show on that screen (support level, empty car). */
  keep?:boolean;
  /** Left out of this visit (another job's line covers it). */
  skip?:boolean;
  /** Needs the wheels off, when the visit takes them off anyway (brake bleeding during a rotation). */
  wheelsOff?:boolean;
  /** A check at the under-the-hood stop: the hood checks of every job share one screen (owner, 2026-12-14; round 4 frame A2). */
  hood?:boolean;
  /** Done by another job's step in this visit ("task:step"): completes silently on that step's screen and takes its
   *  condition, so the owner reads the dipstick once (2026-12-14). */
  sameAs?:string;
  /** The shared action (ensure) applies only in a visit with a tire rotation; otherwise the line is the job's own work. */
  rotationOnly?:boolean;
};
export type LineRule=LineFlags&{
  /** Matches the line's label. */
  match:RegExp;
  /** One line that is really several actions, in order. Each part keeps the line's views and detail. */
  split?:(LineFlags&{label?:string;
    /** The part's own method, quoted from the line's research; otherwise the whole line's. */
    detail?:string;
    /** Repeat the original checklist action, including the applicable stop, kit, views and specs. */
    repeatFrom?:string})[];
};
export type StepRule={
  /** The step's lines in the order the research gives them in the step's instruction (the summary lines differ). */
  order?:RegExp[];
  /** Defaults for every line of the step, or for the step itself when it has no lines. */
  all?:LineFlags;
};
export type JobRule={lines?:LineRule[];steps?:Record<string,StepRule>;
  /** Fill-in work: done while something drains, otherwise near the end. */
  filler?:boolean;
  /** Done after every job that changes a fluid: any fluid (true) or only these (the levels the job reads). */
  afterFluids?:true|string[];
  /** Fluids the job changes without draining them (a brake bleed), for afterFluids. */
  changes?:string[];
  /** Its inspection is best done with the car up, when the visit raises it. */
  underCar?:boolean;
  /** Changes when another job is in the same visit: extra line rules (first match wins) and lines that move earlier. */
  with?:Record<string,{lines?:LineRule[];before?:[RegExp,RegExp][]}>;
};

const oilChange:JobRule={lines:[
  {match:/^Remove the drain plug$|let the oil drain/i,drains:'oil',waits:true,title:'Drain the oil'},
  {match:/^Add the new oil/i,refills:'oil',title:'Refill the oil'},
  {match:/^Run the engine|^Start the engine and let it run/i,runs:true},
]};

const shared:Record<string,JobRule>={
  'oil-filter':oilChange,
  oil:oilChange,
  rotate:{lines:[
    {match:/^Loosen the nuts/i,ensure:'loosen'},
    {match:/^Remove each wheel/i,wheels:'off'},
    {match:/^Fit each wheel/i,wheels:'on'},
    {match:/^Torque each wheel/i,title:'Torque the wheel nuts'},
  ]},
  'engine-filter':{filler:true},
  'cabin-filter':{filler:true},
  'air-check':{filler:true},
  wipers:{filler:true},
  battery:{filler:true},
  lights:{filler:true},
  floor:{filler:true},
  // The cold level checks are the under-the-hood stop. An oil change in the visit warms the engine on its leak run, so the
  // dipstick reading follows that run instead of a warm-up of its own.
  fluids:{afterFluids:['coolant','inverter','brake'],lines:[
    {match:/^Let the engine cool$/i,engine:'cold',car:'ground',hood:true},
    {match:/^Warm up, switch off/i,ensure:'warm'},
  ],steps:Object.fromEntries(['engine-coolant-level','inverter-coolant-level','brake-fluid-level'].map(id=>[id,{all:{car:'ground' as const,hood:true}}])),
  with:Object.fromEntries(['oil-filter','oil'].map(id=>[id,{lines:[
    {match:/^Warm up, switch off/i,skip:true},
    {match:/^Read the dipstick$|^Top up if low/i,sameAs:`${id}:final-level`},
  ]}]))},
  'cool-inspect':{afterFluids:['coolant','inverter'],steps:{cooling:{all:{hood:true}}}},
  belt:{steps:{belt:{all:{hood:true}}}},
  ...Object.fromEntries(['hoses','steering','suspension','ball','cv','exhaust','fuel','fuel-toyota','underbody','trans-leak']
    .map(id=>[id,{underCar:true}])),
};
// The tire and wheel checks (src/domain/wheel-area.ts) happen with the wheels off when a rotation takes them off anyway:
// the pads can be measured and the parts behind the wheel seen, one stop per wheel (owner, 2026-12-14; round 4 frame A3).
// They come before the wheels go back on, so each tire is checked at the position it came from. Without a rotation they
// stay on the ground. The rigid brake lines under the car go with them, while the car is up.
const wheelsOffChecks:Record<string,string[]>={
  tires:['grounded-tire'],'brake-visual':['area-pads','area-rotor','area-caliper'],brakes:['area-pads','area-rotor','area-caliper'],
  hoses:['area-hose','area-line'],cv:['area-cv-outer','area-cv-inner'],suspension:['area-damper','area-spring','area-arm','area-link'],
  ball:['area-ball'],steering:['area-tie'],
};
for(const [task,stepIds] of Object.entries(wheelsOffChecks)){
  const steps=Object.fromEntries(stepIds.map(id=>[id,{all:{car:'any' as const,wheelsOff:true}}]));
  shared[task]={...shared[task],steps:{...shared[task]?.steps,...steps}};
}

// The Camry's coolant drains need the car raised and the engine cold, and the refill and bleed happen on the ground. With
// an oil change in the same visit, the oil drains while the coolant does, the under cover goes back before lowering, and
// the coolant bleed's engine run is the oil leak run: the drain plug and filter are checked from the ground.
const oilWithCoolant={lines:[
  {match:/^Run the engine in Inspection Mode/i,skip:true},
  {match:/^Check the drain plug and filter for drips/i,engine:'warm' as const,car:'ground' as const,title:'Check the oil drain plug and filter for drips'},
],before:[[/^Refit the center under cover/i,/^Add the new oil/i],[/^Lower the car/i,/^Add the new oil/i]] as [RegExp,RegExp][]};

// The shared raise and lower lines every lifting job uses (scripts/integrate-guided.mjs lifts), for jobs whose raise and
// lower are not tagged support steps.
const raiseLine=/^(Chock the rear wheels and shift to N|Set the parking brake and chock the rear wheels|Jack up the front|Put the car on stands|Jack up the rear|Put the rear on stands)$/i;
const lowerLine=/^(Lower the rear|Lower the car)$/i;

const rules:Record<string,JobRule>={
  'camry:oil-filter':{with:{'engine-coolant':oilWithCoolant,inverter:oilWithCoolant}},
  'camry:rotate':{lines:[{match:/^Initialize TPWS/i,runs:true}]},
  'camry:engine-coolant':{lines:[
    {match:/^Take off the radiator and reservoir caps/i,engine:'cold',title:'Open the coolant caps'},
    {match:/^Lower the No\. 1 under cover/i,ensure:'cover-off:no1'},
    {match:/^Drain the engine coolant/i,engine:'cold',drains:'coolant',waits:true,title:'Drain the engine coolant'},
    {match:/^Refit the No\. 1 under cover/i,ensure:'cover-on:no1'},
    {match:/^Fill the radiator/i,refills:'coolant'},
    {match:/^Start in maintenance mode/i,runs:true},
    {match:/^Read the cold level/i,engine:'cold'},
  ]},
  'camry:inverter':{lines:[
    {match:/^Take off the inverter reservoir cap/i,engine:'cold',title:'Open the inverter reservoir'},
    {match:/^Lower the No\. 1 under cover/i,ensure:'cover-off:no1'},
    {match:/^Drain the coolant/i,drains:'inverter',waits:true,title:'Drain the inverter coolant'},
    {match:/^Refit the No\. 1 under cover/i,ensure:'cover-on:no1'},
    {match:/^Fill the inverter/i,refills:'inverter'},
    {match:/^Circulate/i,runs:true},
  ]},
  'camry:transaxle':{lines:[
    {match:raiseLine,ensure:'raise-all',keep:true},
    {match:/^Remove the under covers/i,ensure:'cover-off:no1,no2'},
    {match:/^Refit the under covers/i,ensure:'cover-on:no1,no2'},
    {match:/^Find the fill and drain plugs/i,title:'Find the transaxle plugs'},
    {match:/^Drain the fluid/i,drains:'transaxle',waits:true,title:'Drain the transaxle'},
    {match:/^Refit the drain plug/i,title:'Refit the transaxle drain plug'},
    {match:/^Fill until/i,refills:'transaxle',title:'Fill the transaxle'},
  ]},
  'crv:cvt':{lines:[
    {match:/^Find the CVT filler cap/i,car:'ground',title:'Find the CVT filler cap'},
    {match:raiseLine,ensure:'raise-all'},
    {match:/^Remove the access panel/i,car:'all',title:'Remove the CVT access panel'},
    {match:/^Clean the drain bolt magnet/i,title:'Clean the CVT drain bolt'},
    {match:/^Warm up the engine, then switch it off/i,ensure:'warm'},
    {match:/^Drain the CVT/i,drains:'cvt',waits:true,car:'all',title:'Drain the CVT'},
    {match:/^Fill through/i,refills:'cvt',car:'level',title:'Fill the CVT'},
    {match:/^Cycle the selector/i,runs:true,car:'all'},
    {match:/^Read the level|^Seal the check/i,car:'all'},
    {match:/^Refit the access panel/i,car:'all',title:'Refit the CVT access panel'},
    {match:lowerLine,ensure:'lower'},
    // The pump run below ends with its own leak check.
    {match:/^Check for leaks/i,skip:true},
    // Honda: lower, warm up and drive so Auto Idle Stop runs the pump, then raise level and repeat the level check.
    {match:/^Run the auxiliary pump/i,split:[
      {label:'Drive to run the CVT pump',runs:true,drives:true,car:'ground',title:'Run the CVT pump',
        detail:'In P, hold the engine at about 3000 rpm until the cooling fan comes on.\n\nDrive normally with Auto Idle Stop on. At a safe stop in D, hold the brake and let Auto Idle Stop shut the engine off for at least 15 seconds in a row. If the engine restarts early, drive and stop again.'},
      {ensure:'raise-all'},
      {label:'Remove the CVT access panel',runs:true,car:'all',title:'Recheck the CVT level',
        detail:'Remove the CVT access panel again.'},
      {label:'Cycle the selector and open the check port',car:'all',repeatFrom:'cycle-selector'},
      {label:'Read the CVT level',car:'all',repeatFrom:'read-level'},
      {label:'Seal the CVT check bolt',car:'all',repeatFrom:'seal-check',detail:'Check that the filler cap, drain bolt and check bolt are tight and dry.'},
      {label:'Refit the CVT access panel',car:'all',detail:'Put the access panel back.'},
      {ensure:'lower'},
      {label:'Check the CVT for leaks',car:'ground',detail:'Start the car. It should run normally with no leaks or warning lights. Note the fluid and the level check result. If the dash showed Minder item 3, reset it now. If you changed the fluid before item 3 came up, the dealer resets it with the Honda Diagnostic System.'}]},
  ],steps:{
    // Honda: refit the panel and lower the car, then warm up and drive to run the auxiliary pump.
    'bleed-auxiliary-pump':{order:[/^Refit the access panel/i,/^Lower the rear/i,/^Lower the car/i,/^Check for leaks/i,/^Run the auxiliary pump/i]},
  }},
  'crv:diff':{lines:[
    {match:/^Check that the AWD warning is off/i,car:'ground'},
    {match:raiseLine,ensure:'raise-all',keep:true},
    {match:lowerLine,ensure:'lower'},
    {match:/^Drain the old fluid/i,drains:'diff',waits:true,title:'Drain the differential'},
    {match:/^Pump in DPSF-II/i,refills:'diff',title:'Fill the differential'},
    {match:/^Run Honda/i,runs:true,car:'ground'},
    {match:/^Record the result/i,car:'ground'},
  ]},
  'crv:coolant-drain-fill':{lines:[
    {match:/^Find the radiator drain/i,car:'any'},
    {match:/^Open the coolant tank/i,engine:'cold',car:'any'},
    {match:/^Drain, then close/i,split:[
      {label:'Open the radiator drain',drains:'coolant',waits:true,car:'any',title:'Drain the radiator',
        detail:'Slide the pan under the spout and keep rags handy. The coolant splashes when it starts. Turn the plastic tab counterclockwise just until coolant flows. Don’t take the plug all the way out. Let the tank drain down with the radiator, leaving the tank and hoses installed.'},
      {label:'Close the radiator drain',car:'any',detail:'When the flow slows to a drip, turn the tab clockwise by hand until it seats.'}]},
    {match:/^Fill the tank/i,refills:'coolant',car:'ground'},
    {match:/^Run until the fan/i,runs:true,car:'ground'},
    {match:/^Top up and check/i,engine:'cold',car:'ground'},
    {match:/^Check the cold level/i,engine:'cold',car:'ground'},
  ]},
  // Toyota bleeds at each wheel with the vacuum bleeder and the wheels on; with a rotation the wheels are off anyway.
  // The CR-V's 12 V battery is under the hood (the Camry's is in the trunk): its check is part of the under-the-hood stop.
  'crv:battery':{filler:false,steps:{inspect:{all:{hood:true}}}},
  'camry:brake-fluid':{changes:['brake'],steps:{
    'check-fluid':{all:{car:'any'}},'prepare-pump':{all:{car:'any'}},'hybrid-precautions':{all:{car:'any'}},'reservoir':{all:{car:'any'}},
    'wheel-bleeder':{all:{car:'any',wheelsOff:true}},'finish-check':{all:{car:'ground'}},
  }},
  'crv:brake-fluid':{changes:['brake'],steps:{
    'brake-reservoir':{all:{car:'any'}},
    'brake-loosen-wheels':{all:{ensure:'loosen'}},
    'brake-connect':{all:{wheelsOff:true}},
    'brake-bleed':{all:{wheelsOff:true}},
    'brake-close-bleeder':{all:{wheelsOff:true}},
    // With a rotation the rotation refits the wheels; on its own the job refits them itself.
    'brake-refit-wheels':{all:{ensure:'wheels-on',rotationOnly:true}},
  }},
};

/** Every rule table, for the check that each rule still matches a line (tests/visit-plan.test.ts). */
export const ruleTables={shared,rules};
export function jobRule(vehicle:string,task:string,visit?:Set<string>):JobRule{
  const own=rules[`${vehicle}:${task}`],base=shared[task];
  const rule:JobRule=!own?base??{}:{...base,...own,lines:[...own.lines??[],...base?.lines??[]],steps:{...base?.steps,...own.steps}};
  const extra=Object.entries(rule.with??{}).filter(([other])=>visit?.has(other)).map(([,row])=>row);
  if(!extra.length)return rule;
  return {...rule,lines:[...extra.flatMap(row=>row.lines??[]),...rule.lines??[]]};
}
/** Lines that move earlier in this visit: [line, the line it goes before]. */
export const movedBefore=(vehicle:string,task:string,visit:Set<string>)=>
  Object.entries(jobRule(vehicle,task).with??{}).filter(([other])=>visit.has(other)).flatMap(([,row])=>row.before??[]);

/** Lines that show the same shared action across jobs, by preference (the jack-point lines a rotation shows first). */
export const moveSources:Record<Exclude<FixedMove,'cool'|'wheels-on'>,{task:string;step:string}[]>={
  'raise-front':[{task:'oil-filter',step:'raise-support'},{task:'oil',step:'raise-support'}],
  'raise-all':[{task:'rotate',step:'raise-support-all'}],
  lower:[{task:'rotate',step:'torque-nuts'},{task:'oil-filter',step:'final-level'}],
  warm:[{task:'cvt',step:'drain-cvt'}],
  loosen:[{task:'rotate',step:'raise-support-all'}],
};
/** Screen titles for shared actions. */
export const moveLabels:Record<FixedMove,string>={
  'raise-front':'Raise the front','raise-all':'Raise the car',lower:'Lower the car',warm:'Warm up the engine',
  cool:'Let the engine cool',loosen:'Loosen the wheel nuts','wheels-on':'Refit the wheels',
};
export const moveLabel=(move:Move)=>move.startsWith('cover-off')?'Remove the under cover':move.startsWith('cover-on')?'Refit the under cover':
  moveLabels[move as FixedMove];
