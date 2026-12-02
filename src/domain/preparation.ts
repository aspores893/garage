import type {Entry, Procedure, TaskSnapshot, VehicleId} from './model';
import type {Equipment,InstalledSetup} from './rotation';
import {fluidGrades,inPlannedUnits,maintenanceSpecs,normalizedNumber,supplyNames,supplyType,type StockFitment,type SupplyKey} from './supplies';

const phases = [
  ['Cold vehicle / on the ground','tires','cool-inspect','fluids','belt','air-check'],
  ['Cabin and engine bay','floor','wipers','lights','hv-clean','hv-inspect','cabin-filter','engine-filter','plugs','valves','battery','battery-replace'],
  ['Oil service / verify access','oil','oil-filter'],
  ['Wheel and underbody access','brake-visual','brakes','hoses','cv','steering','ball','suspension','underbody','exhaust','fuel','fuel-toyota','awd-check','trans-leak','diff','transaxle','cvt','brake-fluid','pads-replace','chassis'],
  ['Refit and check on the ground','rotate'],
  ['Final checks and dashboard','idle-check','reset'],
];
export function phase(p:Procedure){return phases.find(([, ...ids])=>ids.includes(p.id))?.[0]??p.category;}
const dependencies:Record<string,string[]>={
  'oil-filter':['tires','cool-inspect','fluids','belt'],oil:['tires','cool-inspect','fluids','belt'],
  rotate:['tires','brakes','brake-visual','hoses','cv','suspension','steering','ball','pads-replace'],
  'brake-fluid':['hoses'],transaxle:['trans-leak'],diff:['awd-check'],
};
export function physicalOrder<T extends TaskSnapshot>(tasks:T[]){
  const rank=(p:Procedure)=>{const n=phases.findIndex(([label])=>label===phase(p));return n<0?2:n;};
  const pending=[...tasks].sort((a,b)=>rank(a.procedure)-rank(b.procedure));
  const ordered:T[]=[];
  while(pending.length){
    const index=pending.findIndex(({procedure:p})=>!pending.some(({procedure:q})=>q.id!==p.id&&(p.id==='reset'||dependencies[p.id]?.includes(q.id))));
    if(index<0)throw new Error('Circular procedure dependency.');
    ordered.push(pending.splice(index,1)[0]);
  }
  return ordered;
}
export type ToolStatus='Ready'|'Missing'|'Check condition'|'Unavailable'|'Check torque range'|'Verify access';
const precisionTools=new Set(['Torque wrench','Tread-depth gauge','Tire pressure gauge','Brake pad gauge','Compatible 12V battery tester']);
export function toolStatus(name:string,kit:Equipment,entries:Entry[]=[],torqueNm?:number):ToolStatus{
  const saved=kit.find(item=>item.name===name);
  if(!saved){
    const inStock=entries.some(row=>row.kind==='inventory'&&row.state==='Tool'&&row.title.toLowerCase()===name.toLowerCase()&&(row.quantity??1)>0);
    return inStock?(precisionTools.has(name)?'Check condition':'Ready'):'Missing';
  }
  if(saved.condition==='unavailable')return 'Unavailable';
  if(saved.condition==='service-due'||precisionTools.has(name)&&saved.condition!=='ready')return 'Check condition';
  if(torqueNm!==undefined&&(!saved.torqueRange||torqueNm<saved.torqueRange.min||torqueNm>saved.torqueRange.max))return 'Check torque range'|'Verify access';
  return 'Ready';
}

type Requirement={key:string;title:string;unit:'qt'|'each';quantity:number|null;kind:'tool'|'part'|'fluid'|'other';
  sku?:string;stockFitment?:StockFitment;detail?:string;torqueNm?:number};
export type Material=Requirement & {available:number;needed:number|null;pending:number;toBuy:number;status:string};
const taskParts:Record<string,SupplyKey[]>={
  oil:['drain-washer'],'oil-filter':['oil-filter','drain-washer'],'engine-filter':['engine-filter'],
  'cabin-filter':['cabin-filter'],plugs:['spark-plugs'],'battery-replace':['battery-12v'],
  diff:['diff-drain-washer','diff-fill-washer'],
};
const taskFluids:Record<string,SupplyKey>={
  oil:'engine-oil','oil-filter':'engine-oil','engine-coolant':'engine-coolant',
  cvt:'cvt-fluid',diff:'diff-fluid',transaxle:'transaxle-fluid','brake-fluid':'brake-fluid',
};
const unresolvedVolume:Partial<Record<SupplyKey,string>>={
  'cvt-fluid':'Published refill figures differ. Confirm the applicable procedure and final level with the shop.',
  'diff-fluid':'Published refill references differ. The level at the filler opening controls.',
  'transaxle-fluid':'The reference capacity does not give total fluid for the replacement procedure.',
  'engine-coolant':'Confirm the amount for the circuit and service procedure.',
  'brake-fluid':'Confirm the amount and approved fluid for the applicable bleed procedure.',
};
function partRequirement(key:SupplyKey,setup:InstalledSetup|null):Requirement{
  const confirmed=setup?.verifiedSupplies?.[key];
  return {key,title:supplyNames[key],unit:'each',quantity:key==='spark-plugs'?4:1,kind:'part',sku:confirmed?.identifier,
    stockFitment:confirmed?{key}:undefined,detail:confirmed?undefined:'Confirm the part number in vehicle setup.'};
}
function fluidRequirement(vid:VehicleId,key:SupplyKey,id:string,setup:InstalledSetup|null):Requirement{
  const grade=fluidGrades(vid,key)[0];
  const preferred=setup?.verifiedSupplies?.[key];
  const spec=key==='engine-oil'?maintenanceSpecs[vid][id==='oil'?'withoutFilter':'withFilter']:undefined;
  return {key,title:supplyNames[key],unit:'qt',quantity:spec?.value??null,kind:'fluid',sku:preferred?.identifier,
    stockFitment:grade?{key,grade:grade.id}:undefined,
    detail:[grade?.label,spec?'Drain and refill reference. Verify the final dipstick reading.':unresolvedVolume[key]].filter(Boolean).join(' / ')};
}
function matched(row:Entry,item:Requirement){
  if(item.kind==='fluid')return !!item.stockFitment&&
    row.stockFitment?.key===item.stockFitment.key&&row.stockFitment.grade===item.stockFitment.grade&&
    (row.kind==='shopping'||row.state==='Fluid');
  if(item.kind==='part')return !!item.sku&&normalizedNumber(row.sku)===normalizedNumber(item.sku)&&
    (!row.stockFitment||row.stockFitment.key===item.key)&&(row.kind==='shopping'||row.state==='Part');
  return row.title.trim().toLowerCase()===item.title.toLowerCase()&&row.state!=='Tool';
}
const rounded=(amount:number)=>Number(amount.toFixed(3));

export function preparation(vid:VehicleId,tasks:TaskSnapshot[],entries:Entry[],kit:Equipment=[],setup:InstalledSetup|null=null):Material[]{
  const materials=new Map<string,Requirement>();
  const stock=entries.filter(row=>row.vehicleId===vid);
  function add(item:Requirement){
    const prior=materials.get(item.key);
    if(prior?.quantity!==undefined&&prior.kind!=='tool')item.quantity=prior.quantity===null||item.quantity===null?null:prior.quantity+item.quantity;
    materials.set(item.key,item);
  }
  for(const {procedure} of tasks){
    if(procedure.id==='rotate'&&procedure.skill==='Factory procedure needed')continue;
    for(const name of procedure.tools)add({key:'tool/'+name,title:name,unit:'each',quantity:1,kind:'tool',
      torqueNm:name==='Torque wrench'&&['oil','oil-filter'].includes(procedure.id)?maintenanceSpecs[vid].drainTorque.value:undefined});
    const parts=taskParts[procedure.id]??[];
    for(const key of parts)add(partRequirement(key,setup));
    const fluid=taskFluids[procedure.id];
    if(fluid)add(fluidRequirement(vid,fluid,procedure.id,setup));
    if(!parts.length&&!fluid)for(const title of procedure.supplies){
      const confirmation=/matched|verify|compatible/i.test(title);
      add({key:title,title,unit:'each',quantity:confirmation?null:1,kind:'other',detail:confirmation?'Confirm fitment and quantity.':undefined});
    }
  }
  return [...materials.values()].map(item=>{
    if(item.kind==='tool'){
      const status=/lifting|lift and support/i.test(item.title)?'Verify access':toolStatus(item.title,kit,stock,item.torqueNm);
      const available=status==='Ready'?1:0;
      const needed=1-available;
      const pending=stock.some(row=>row.kind==='shopping'&&row.state!=='Received'&&row.title===item.title)?1:0;
      return {...item,available,needed,pending,toBuy:status==='Missing'&&!pending?1:0,status};
    }
    const counts=(kind:'inventory'|'shopping')=>stock.reduce((total,row)=>
      row.kind===kind&&row.state!=='Received'&&row.quantity!==null&&matched(row,item)?total+(inPlannedUnits(row.quantity,row.unit,item.unit)??0):total,0);
    const available=counts('inventory'),pending=counts('shopping');
    const needed=item.quantity===null?null:Math.max(0,item.quantity-available);
    const toBuy=item.quantity===null||item.kind==='part'&&!item.sku||item.kind==='fluid'&&!item.stockFitment?0:rounded(Math.max(0,(needed??0)-pending));
    const status=item.kind==='part'&&!item.sku?'Confirm part':needed===null?'Confirm quantity':needed<=.001?'Ready':`Need ${rounded(needed)} ${item.unit}`;
    return {...item,status,available:rounded(available),pending:rounded(pending),needed:needed===null?null:rounded(needed),toBuy};
  });
}
