import {jobLabel} from './job-names';
import {rankProducts,servesTool,sharedStock,stockKeys} from './stock';
import type {Entry, Procedure, TaskSnapshot, VehicleId} from './model';
import {equipmentNames,type Equipment,type EquipmentName,type InstalledSetup} from './rotation';
import {needsRaisedVehicle} from './execution';
import {applicableSupply,fluidGrades,fluidNames as fluidKeys,inPlannedUnits,maintenanceSpecs,supplyNames,type StockFitment,type SupplyKey} from './supplies';

/**
 * Physical order of a session, by phase. The under-hood phases follow research workflows/dependencies.json WF-UNDERHOOD
 * ("cold coolant and brake levels", "cold visual inspection", "filters while OFF", "warm/off/wait oil level"; never cold
 * coolant together with warm oil, never READY with hands in the bay): every engine-off task comes first. 'fluids' (cold
 * reservoir steps, then the warm-engine, off-and-wait dipstick step) normally follows the wheel work; when an oil service is
 * selected it moves ahead of it (WF-OIL phase 1: "Cold underhood checks first ... before warming engine"), and the oil
 * job's own final-level step is the T-OIL / H-OIL final level on the ground. Resets come last.
 * Within a phase the selection order is kept, so wheel work keeps its existing order.
 */
const phases = [
  ['Cold vehicle / on the ground','tires','cool-inspect','belt','coolant-drain-fill'],
  ['Engine off: cabin and engine bay','floor','hv-clean','hv-inspect','cabin-filter','cabin-check','air-check','engine-filter','battery','battery-replace','plugs','valves','wipers','lights'],
  ['Oil service','oil','oil-filter'],
  ['Wheel and underbody access','brake-visual','brakes','hoses','cv','steering','ball','suspension','underbody','exhaust','fuel','fuel-toyota','awd-check','trans-leak','diff','transaxle','cvt','brake-fluid','pads-replace','pads-front','pads-rear','chassis'],
  ['Refit and check on the ground','rotate'],
  ['Fluid levels, then warm oil level','fluids'],
  ['Final checks and dashboard','idle-check','reset'],
];
export function phase(p:Procedure){return phases.find(([, ...ids])=>ids.includes(p.id))?.[0]??p.category;}
const dependencies:Record<string,string[]>={
  'oil-filter':['tires','cool-inspect','belt','fluids'],oil:['tires','cool-inspect','belt','fluids'],
  'coolant-drain-fill':['cool-inspect'],
  fluids:['rotate'],
  rotate:['tires','brakes','brake-visual','hoses','cv','suspension','steering','ball','pads-replace','pads-front','pads-rear'],
  'brake-fluid':['hoses'],transaxle:['trans-leak'],diff:['awd-check'],
};
const oilService=['oil','oil-filter'];
export function physicalOrder<T extends TaskSnapshot>(tasks:T[]){
  const withOil=tasks.some(({procedure:p})=>oilService.includes(p.id));
  const oilRank=phases.findIndex(([, ...ids])=>ids.includes('oil'));
  // With an oil service, the cold reservoir checks run just before it (and so before any rotation that follows it).
  const rank=(p:Procedure)=>{
    if(withOil&&p.id==='fluids')return oilRank-0.5;
    const n=phases.findIndex(([label])=>label===phase(p));return n<0?2:n;
  };
  const needs=(p:Procedure)=>withOil&&p.id==='fluids'?[]:dependencies[p.id];
  const pending=[...tasks].sort((a,b)=>rank(a.procedure)-rank(b.procedure));
  const ordered:T[]=[];
  while(pending.length){
    const index=pending.findIndex(({procedure:p})=>!pending.some(({procedure:q})=>q.id!==p.id&&(p.id==='reset'||needs(p)?.includes(q.id))));
    if(index<0)throw new Error('Circular procedure dependency.');
    ordered.push(pending.splice(index,1)[0]);
  }
  return ordered;
}
// Having the tool is enough (owner, 2026-12-20: "i just have the tool. i dont need to check the condition"). The only other
// status is a torque wrench whose recorded range can't reach the job's torque. A saved condition is kept, never shown.
export type ToolStatus='Ready'|'Missing'|'Check torque range';
export function toolStatus(name:string,kit:Equipment,entries:Entry[]=[],torqueNm?:number):ToolStatus{
  const saved=kit.find(item=>item.name===name);
  if(!saved)return entries.some(row=>row.kind==='inventory'&&row.state==='Tool'&&servesTool(row,name)&&(row.quantity??1)>0)?'Ready':'Missing';
  const range=saved.torqueRange;
  if(torqueNm!==undefined&&range&&range.max>0&&(torqueNm<range.min||torqueNm>range.max))return 'Check torque range';
  return 'Ready';
}

/** Owned: saved in garage equipment, or an in-stock inventory tool of that name for this vehicle (the Prepare "Have it"). */
export function ownsTool(name:string,kit:Equipment,entries:Entry[],vid:VehicleId){
  return kit.some(row=>row.name===name)||entries.some(row=>(row.vehicleId===vid||sharedStock(row))&&row.purchase?.scope!=='unassigned'&&row.kind==='inventory'&&row.state==='Tool'
    &&servesTool(row,name)&&(row.quantity??1)>0);
}

type Requirement={key:string;title:string;unit:'qt'|'each';quantity:number|null;kind:'tool'|'part'|'fluid'|'other';
  sku?:string;specLabel?:string;stockFitment?:StockFitment;needsBuildMonth?:boolean;detail?:string;torqueNm?:number;
  /** Needed only in a branch of the work (a top-up if low, a blade if worn, an optional tester): never "missing", never bought. */
  optional?:boolean;
  /** Shown in place of the title, which stays the saved equipment name ("21 mm wheel nut socket"). */
  label?:string;
  /** The jobs (procedure ids) in this visit that use it, in visit order. */
  tasks?:string[]};
export type Material=Requirement & {onShelf?:Entry;shelfItems?:Entry[];available:number;needed:number|null;pending:number;
  /** Goes on the shopping list: toBuy in the planned unit, or 0 when the amount isn't known. */
  toBuy:number;buy:boolean;status:string};

/**
 * A procedure's tool line as the equipment it is saved under. Research tool_plan wording ("Light", "8 mm socket and short
 * hand ratchet", "Vacuum with nozzle", "Battery tester compatible with ...") maps to one equipment name so the "Have it"
 * toggle and owned status work; a trailing "(optional)" or "(if needed)" marks an optional tool. Lines that are not
 * equipment (hands, the vehicle's own controls, a helper) are not listed.
 */
const toolAliases:[RegExp,EquipmentName][]=[
  [/^(flash ?light|light|work light)\b/i,'Flashlight'],
  [/^(rated )?floor jack\b/i,'Floor jack'],
  [/^(matched )?(rated )?(jack )?stands\b/i,'Jack stands'],
  [/^(wheel )?chocks\b/i,'Wheel chocks'],
  [/torque wrench/i,'Torque wrench'],
  [/filter wrench/i,'Filter wrench'],
  [/six-point drain (plug )?socket|^drain plug socket\b/i,'Six-point drain plug socket'],
  [/spark plug (retaining )?socket/i,'14 mm spark plug socket'],
  [/cover fasteners? tools?/i,'Under-cover fastener tools'],
  [/lug socket|wheel nut socket/i,'Wheel nut socket'],
  [/^brake (lining|pad) gauge\b/i,'Brake pad gauge'],
  [/^tread(-| )depth gauge\b/i,'Tread-depth gauge'],
  [/^8 ?mm socket\b/i,'8 mm socket and ratchet'],
  [/^vacuum( cleaner)?\b/i,'Vacuum with nozzle'],
  [/\bbattery tester\b/i,'12V battery tester'],
  [/^(safety glasses|eye protection)\b/i,'Safety glasses'],
  [/^face shield\b/i,'Face shield'],
  [/^gloves\b/i,'Gloves'],
  [/^(clean )?funnel\b/i,'Funnel'],
  [/^phillips\b/i,'Phillips screwdriver'],
  // A clean pan and a small catch container are the drain pan too (owner, 2026-12-20: "is that not like... one thing").
  [/^(clean )?drain pan\b|^small catch container\b/i,'Drain pan'],
];
const optionalMark=/\s*\((optional|if needed)\)\s*$/i;
/** Which socket of a set fits, in the row's name (owner, 2026-12-20: "14mm drain plug socket and 21mm wheel nut socket").
 * Drain plug: the size the oil guides use. Wheel nuts: not in the manufacturer research; the commonly published sizes. */
const socketSize:Record<string,Record<VehicleId,string>|undefined>={
  'Wheel nut socket':{camry:'21 mm wheel nut socket',crv:'19 mm wheel nut socket'},
  'Six-point drain plug socket':{camry:'14 mm drain plug socket',crv:'17 mm drain plug socket'},
};
const notEquipment=/^(hands?|vehicle controls|helper)\b/i;
/**
 * Support equipment for work under a raised car: research T-LIFT / H-LIFT tool_plan "Rated floor jack ...", "Matched rated
 * stands ...", "Wheel chocks". Listed as ordinary tools with "Have it"; owning them is never treated as a checked setup.
 */
export const supportTools:EquipmentName[]=['Floor jack','Jack stands','Wheel chocks'];
/** A catalog line naming the whole support arrangement ("Suitable lift and support equipment", the CVT and differential
 * "Level vehicle lift"): the owner's floor jack, stands and chocks, car level on four stands (owner, 2026-12-19). */
const supportLine=/\blift(ing)?\b.*\bsupport\b|\bsupport (equipment|setup)\b|\bvehicle lift\b/i;
/** Lift-dependent work: a guided "Raise and support" step built from T-LIFT / H-LIFT, or a task done on a raised car. */
export function liftDependent(procedure:Procedure){
  return procedure.steps.some(step=>/^[TH]-LIFT\b/.test(step.guide?.researchId??''))||needsRaisedVehicle(procedure);
}
export function toolLine(line:string):{name:string;optional:boolean}|null{
  const optional=optionalMark.test(line);
  const name=line.replace(optionalMark,'').trim();
  if(!name||notEquipment.test(name))return null;
  if((equipmentNames as readonly string[]).includes(name))return {name,optional};
  return {name:toolAliases.find(([pattern])=>pattern.test(name))?.[1]??name,optional};
}

const taskParts:Record<string,SupplyKey[]>={
  oil:['drain-washer'],'oil-filter':['oil-filter','drain-washer'],'engine-filter':['engine-filter'],
  'cabin-filter':['cabin-filter'],plugs:['spark-plugs'],'battery-replace':['battery-12v'],
  transaxle:['transaxle-drain-gasket','transaxle-fill-gasket'],
  cvt:['cvt-drain-washer','cvt-check-seal'],diff:['diff-drain-washer','diff-fill-washer'],
};
const taskFluids:Record<string,SupplyKey>={
  oil:'engine-oil','oil-filter':'engine-oil','engine-coolant':'engine-coolant','coolant-drain-fill':'engine-coolant',inverter:'engine-coolant',
  cvt:'cvt-fluid',diff:'diff-fluid',transaxle:'transaxle-fluid','brake-fluid':'brake-fluid',
};
/** Branch-only items: blades only if worn (research T/H-WIPERS replacement branch); approved top-up only if low
 *  (T/H-OIL-LEVEL, T/H-COOL-LEVEL tool_plan). Brake fluid is not listed: owner top-up is not encouraged (T-BRAKE-LEVEL). */
const optionalItems:Record<string,SupplyKey[]>={
  wipers:['wiper-driver','wiper-passenger','wiper-rear'],fluids:['engine-oil','engine-coolant'],
};
export function jobSupplies(task:string){
  return [...taskParts[task]??[],...taskFluids[task]?[taskFluids[task]]:[],...optionalItems[task]??[]];
}
/** A free-text supply line that a typed item above already covers. */
const coveredSupply:Partial<Record<SupplyKey,RegExp>>={
  'engine-oil':/engine oil|\b0W-\d+|\boil\b(?! filter)/i,'engine-coolant':/coolant|premix|\bSLLC\b/i,
  'wiper-driver':/wiper|blade|insert/i,'wiper-passenger':/wiper|blade|insert/i,'wiper-rear':/wiper|blade|insert/i,
};
const unresolvedVolume:Partial<Record<SupplyKey,string>>={
  'cvt-fluid':'Refill amounts differ between sources. Set the final level at the check opening.',
  'diff-fluid':'Refill amounts differ between sources. Fill until fluid reaches the filler opening.',
  'transaxle-fluid':'The listed capacity isn’t how much a drain and refill takes.',
  'engine-coolant':'Check how much this cooling system and job take.',
  'brake-fluid':'Check the amount and the right fluid for the bleed procedure.',
};
/** Detail fragments as sentences: "A. B." (undefined when there is nothing to say). */
function sentences(...parts:(string|false|undefined)[]){
  const text=parts.flatMap(part=>part?[part.trim().replace(/\.+$/,'')]:[]).filter(Boolean).join('. ');
  return text?text+'.':undefined;
}
/** What to read off the old part before buying a new one. */
const buyingHint:Partial<Record<SupplyKey,string>>={
  'battery-12v':'Read the type and rating on the battery label',
  'wiper-driver':'Read the length on the old blade','wiper-passenger':'Read the length on the old blade','wiper-rear':'Read the length on the old blade',
};
function partRequirement(key:SupplyKey,optional=false):Requirement{
  return {key,title:supplyNames[key],unit:'each',quantity:optional||key==='cvt-check-seal'?null:key==='spark-plugs'?4:1,kind:'part',
    stockFitment:{key},optional,detail:sentences(buyingHint[key],optional&&'Only if worn')};
}
function fluidRequirement(vid:VehicleId,key:SupplyKey,id:string,setup:InstalledSetup|null,optional=false):Requirement{
  const grades=fluidGrades(vid,key,setup?.buildMonth);
  const camryCoolant=vid==='camry'&&key==='engine-coolant';
  const grade=grades.length===1?grades[0]:undefined;
  const spec=key==='engine-oil'&&!optional?maintenanceSpecs[vid][id==='oil'?'withoutFilter':'withFilter']:undefined;
  const fillNote=id==='coolant-drain-fill'?'Have extra premix for topping up':unresolvedVolume[key];
  const needsBuildMonth=key==='engine-oil'&&vid==='camry'&&!setup?.buildMonth;
  return {key,...needsBuildMonth&&{needsBuildMonth},title:camryCoolant?'Coolant':supplyNames[key],unit:'qt',quantity:spec?.value??null,kind:'fluid',optional,
    specLabel:grade?.label??grades.map(g=>g.label).join(' or '),stockFitment:{key},
    detail:sentences(camryCoolant?'Toyota Super Long Life Coolant premix':grade?.label??(vid==='camry'&&key==='brake-fluid'?maintenanceSpecs.camry.brakeFluid.value:undefined),
      optional?'Top-up only if low':spec?'Drain and refill amount. Check the dipstick when you’re done':fillNote)};
}
/** Shelf items count by type alone (owner, 2026-12-18: the owner buys compatible products; the app doesn't check grade or part number). */
function matched(vid:VehicleId,row:Entry,item:Requirement){
  if(item.kind==='part'||item.kind==='fluid')return row.kind==='shopping'?row.stockFitment?.key===item.key:stockKeys(row,vid).includes(item.key as SupplyKey);
  return row.state!=='Tool'&&(row.title.trim().toLowerCase()===item.title.toLowerCase()||!!row.product?.serves?.some(name=>name.trim().toLowerCase()===item.title.toLowerCase()));
}
const rounded=(amount:number)=>Number(amount.toFixed(3));

export function preparation(vid:VehicleId,tasks:TaskSnapshot[],entries:Entry[],kit:Equipment=[],setup:InstalledSetup|null=null):Material[]{
  const materials=new Map<string,Requirement>();
  const stock=entries.filter(row=>row.purchase?.scope!=='unassigned'&&(row.vehicleId===vid||sharedStock(row)));
  let current='';
  function add(item:Requirement){
    const prior=materials.get(item.key);
    item.tasks=[...new Set([...prior?.tasks??[],current])];
    if(prior){
      prior.tasks=item.tasks;
      // A required need covers the same item's optional branch; an optional line never changes a required quantity.
      if(item.optional&&!prior.optional)return;
      if(!item.optional&&!prior.optional&&item.kind!=='tool')item.quantity=prior.quantity===null||item.quantity===null?null:prior.quantity+item.quantity;
      if(item.kind==='tool')item.torqueNm??=prior.torqueNm;
    }
    materials.set(item.key,item);
  }
  for(const {procedure} of tasks){
    current=procedure.id;
    const lines=procedure.tools.filter(line=>!supportLine.test(line));
    const support=liftDependent(procedure)||lines.length<procedure.tools.length;
    // Safety glasses go out for every visit (owner, 2026-12-20).
    for(const line of [...lines,...support?supportTools:[],'Safety glasses']){
      const tool=toolLine(line);
      if(tool)add({key:'tool/'+tool.name,title:tool.name,unit:'each',quantity:1,kind:'tool',optional:tool.optional,
        ...socketSize[tool.name]&&{label:socketSize[tool.name]![vid]},
        torqueNm:tool.name==='Torque wrench'&&['oil','oil-filter'].includes(procedure.id)?maintenanceSpecs[vid].drainTorque.value:undefined});
    }
    const parts=taskParts[procedure.id]??[];
    for(const key of parts)add(partRequirement(key));
    const fluid=taskFluids[procedure.id];
    if(fluid)add(fluidRequirement(vid,fluid,procedure.id,setup));
    const branch=(optionalItems[procedure.id]??[]).filter(key=>applicableSupply(vid,key));
    for(const key of branch)add(Object.hasOwn(fluidKeys,key)?fluidRequirement(vid,key,procedure.id,setup,true):partRequirement(key,true));
    if(parts.length||fluid)continue;
    for(const line of procedure.supplies){
      if(branch.some(key=>coveredSupply[key]?.test(line)))continue;
      const optional=optionalMark.test(line)||/\bonly if\b/i.test(line);
      const title=line.replace(optionalMark,'').trim();
      const confirmation=/matched|verify|compatible/i.test(title);
      add({key:title,title,unit:'each',quantity:confirmation||optional?null:1,kind:'other',optional,
        detail:confirmation?'Check that it fits and how many you need.':undefined});
    }
  }
  return [...materials.values()].map(item=>{
    if(item.kind==='tool'){
      const status=toolStatus(item.title,kit,stock,item.torqueNm);
      // Every product that is or serves as this tool, the owner's go-to one first (several can: a flashlight and a headlamp).
      const shelfItems=rankProducts(stock.filter(row=>row.kind==='inventory'&&row.state==='Tool'&&servesTool(row,item.title)&&(row.quantity??1)>0),item.title);
      const onShelf=shelfItems[0];
      const available=status==='Ready'?1:0;
      const needed=1-available;
      const pending=stock.some(row=>row.kind==='shopping'&&row.state!=='Received'&&row.title===item.title)?1:0;
      const buy=status==='Missing'&&!pending&&!item.optional;
      // One drain pan per fluid drained in the visit ("2 drain pans" for oil and coolant).
      const pans=item.title==='Drain pan'?new Set((item.tasks??[]).map(id=>taskFluids[id]??id)).size:1;
      return {...item,...onShelf&&{onShelf,shelfItems},...pans>1&&{label:pans+' drain pans',quantity:pans},available,needed,pending,toBuy:buy?1:0,buy,status};
    }
    const counts=(kind:'inventory'|'shopping')=>stock.reduce((total,row)=>
      row.kind===kind&&row.state!=='Received'&&row.quantity!==null&&matched(vid,row,item)?total+(inPlannedUnits(row.quantity,row.unit,item.unit)??0):total,0);
    const available=counts('inventory'),pending=counts('shopping');
    const shelfItems=stock.filter(row=>row.kind==='inventory'&&matched(vid,row,item))
      .sort((a,b)=>Number((b.quantity??0)>0)-Number((a.quantity??0)>0)||(b.quantity??0)-(a.quantity??0));
    const onShelf=shelfItems[0];
    // A container in a unit that doesn't convert ("bottle") still counts as some on hand.
    const someOnHand=available>0||shelfItems.some(row=>(row.quantity??0)>0&&inPlannedUnits(row.quantity!,row.unit,item.unit)===null);
    const needed=item.quantity===null?null:Math.max(0,item.quantity-available);
    const short=needed===null?!someOnHand:needed>.001&&!(someOnHand&&available===0);
    // Already on the shopping list: a line without an amount covers an item whose amount isn't known, and amounts compare
    // as saved (rounded), so a repeat tap never adds the same thing twice (cleanup chunk 2).
    const listed=stock.filter(row=>row.kind==='shopping'&&row.state!=='Received'&&matched(vid,row,item));
    const covered=needed===null||listed.some(row=>row.quantity===null)?listed.length>0:rounded(pending)>=rounded(needed);
    const buy=!item.optional&&short&&!covered;
    const toBuy=buy&&needed!==null?rounded(needed-pending):0;
    const status=item.optional?(someOnHand?'In stock':'If needed'):!short?'In stock':someOnHand?'Low':'Buy';
    return {...item,...onShelf&&{onShelf,shelfItems},status,available:rounded(available),pending:rounded(pending),needed:needed===null?null:rounded(needed),toBuy,buy};
  });
}

export type SpecLine={text:string;source:string;section:string};
/** Each task's key values (procedure specs, then the guided steps' specs), each value shown once across the session. */
export function taskSpecs(tasks:TaskSnapshot[]):{task:string;title:string;specs:SpecLine[]}[]{
  const seen=new Set<string>();
  return tasks.flatMap(({procedure})=>{
    const specs=[...procedure.specs,...procedure.steps.flatMap(step=>step.guide?.specs??[])].filter(spec=>{
      const key=spec.text.trim().toLowerCase().replace(/\s+/g,' ');
      if(!key||seen.has(key))return false;
      seen.add(key);
      return true;
    });
    return specs.length?[{task:procedure.id,title:jobLabel(procedure),specs}]:[];
  });
}
/** What a record-only or shop entry captures (procedure.record), as labels for "note these" or "ask the shop for". */
export function recordChecklist(procedure:Procedure){
  return (procedure.record??[]).map(field=>field.unit?`${field.label} (${field.unit==='N·m'?'ft-lbs':field.unit})`:field.label);
}
/** What a guided task reads at the car before work (the battery label for the battery check). */
export function setupNotes(tasks:TaskSnapshot[]):{task:string;text:string}[]{
  return tasks.flatMap(({procedure})=>procedure.id==='battery'?[{task:procedure.id,text:'Read the type and rating on the battery label.'}]:[]);
}
