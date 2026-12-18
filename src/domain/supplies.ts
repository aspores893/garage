import {z} from 'zod';
import type {Entry,VehicleId} from './model';
import specs from '../content/preparation-specs.json';

export const partNames={
  'oil-filter':'Engine oil filter','drain-washer':'Drain plug washer','engine-filter':'Engine air filter',
  'cabin-filter':'Cabin air filter','spark-plugs':'Spark plugs','battery-12v':'12 V battery',
  'transaxle-drain-gasket':'Transaxle drain plug gasket','transaxle-fill-gasket':'Transaxle fill plug gasket',
  'cvt-drain-washer':'CVT drain bolt washer','cvt-check-seal':'CVT check bolt seal',
  'diff-drain-washer':'Differential drain seal','diff-fill-washer':'Differential fill seal',
  'wiper-driver':'Driver wiper blade','wiper-passenger':'Passenger wiper blade','wiper-rear':'Rear wiper blade',
} as const;
export const fluidNames={
  'engine-oil':'Engine oil','engine-coolant':'Engine coolant','cvt-fluid':'CVT fluid',
  'diff-fluid':'Rear differential fluid','transaxle-fluid':'Hybrid transaxle fluid','brake-fluid':'Brake fluid',
} as const;
export const supplyNames={...partNames,...fluidNames};
export type SupplyKey=keyof typeof supplyNames;
export const supplyKey=z.enum(Object.keys(supplyNames) as [SupplyKey,...SupplyKey[]]);
export const stockFitment=z.object({key:supplyKey,grade:z.string().trim().max(80).optional()});
export type StockFitment=z.infer<typeof stockFitment>;

export const fitmentSources={
  owner:'My selection',inventory:'Inventory','vin-catalog':'VIN-matched parts catalog','vehicle-label':'Vehicle or product label','shop-record':'Shop record',
} as const;
const supplyConfirmation=z.object({
  identifier:z.string().trim().min(1).max(100),
  source:z.enum(['owner','inventory','vin-catalog','vehicle-label','shop-record']),
  reference:z.string().trim().max(300).optional(),
  grade:z.string().trim().max(80).optional(),
  /** What the installed part's label says: battery type and rating, wiper length and attachment. */
  detail:z.string().trim().max(120).optional(),
});
export const verifiedSupplies=z.partialRecord(supplyKey,supplyConfirmation);
export type VerifiedSupplies=z.infer<typeof verifiedSupplies>;
export type SupplyConfirmation=z.infer<typeof supplyConfirmation>;

export const maintenanceSpecs=specs;
/**
 * Camry oil certification by build month, as research T-OIL-SPEC-1 states it: API SN/RC per the owner's manual and the
 * 10/2020–08/2021 factory article; the 08/2021-onward article specifies ILSAC GF-6B. 08/2021 itself is in both, and an
 * unknown build shows both; the build month is never guessed (tests/domain.test.ts checks the research context).
 */
export function camryOilCertification(buildMonth?:string){
  const earlier='API SN/RC',later='ILSAC GF-6B';
  if(!buildMonth||buildMonth==='2021-08')return {known:false,label:`${earlier} (built through 08/2021) or ${later} (built 08/2021 on)`};
  return {known:true,label:buildMonth<'2021-08'?earlier:later};
}
export function fluidGrades(vid:VehicleId,key:SupplyKey,buildMonth?:string):{id:string;label:string}[]{
  const data=specs[vid];
  switch(key){
    case 'engine-oil':return [{id:vid+'-engine-oil',label:vid==='camry'?
      `SAE ${data.oilGrade.value} ${camryOilCertification(buildMonth).label}`:'API-certified SAE '+data.oilGrade.value}];
    case 'engine-coolant':return [{id:vid+'-coolant',label:data.coolant.value}];
    case 'cvt-fluid':return vid==='crv'?[{id:'hcf-2',label:specs.crv.cvt.value}]:[];
    case 'diff-fluid':return vid==='crv'?[{id:'dpsf-ii',label:specs.crv.differential.value}]:[];
    case 'transaxle-fluid':return vid==='camry'?[{id:'atf-ws',label:specs.camry.transaxle.value}]:[];
    case 'brake-fluid':return vid==='crv'?[{id:'honda-dot3',label:specs.crv.brakeFluid.value}]:[
      {id:'camry-dot3',label:'DOT 3 / SAE J1703'},{id:'camry-dot4',label:'DOT 4 / SAE J1704'},
    ];
    default:return [];
  }
}
/**
 * Research parts-catalog candidates (procedure parts_plan / tool_plan part_catalog_candidates). A candidate is never a
 * confirmed fitment: it is shown as "listed in a catalog, confirm for your VIN" and never fills a part number or the
 * shopping list. tests/domain.test.ts checks each part number against the cited research procedure.
 */
export const partCandidates:Record<VehicleId,Partial<Record<SupplyKey,{parts:string[];note:string;operation:string;source:string}>>>={
  camry:{
    'engine-filter':{parts:['17801-F0020','17801-77050'],note:'The 2021 Hybrid LE catalog lists 17801-F0020; 17801-77050 also appears.',operation:'T-AIR-FILTER',source:'T-B01-AIR-CATALOG'},
    'cabin-filter':{parts:['87139-0E040'],note:'The 2021 Hybrid LE catalog lists 87139-0E040.',operation:'T-CABIN-FILTER',source:'T-B01-CABIN-CATALOG'},
  },
  crv:{
    'oil-filter':{parts:['15400-RTA-003'],note:'The 2020–22 dealer catalog lists 15400-RTA-003.',operation:'H-OIL-FILTER',source:'H-TOOL-CATALOG-1'},
    'drain-washer':{parts:['94109-14000'],note:'The 2020–22 dealer catalog lists 94109-14000.',operation:'H-OIL',source:'H-TOOL-CATALOG-1'},
    'engine-filter':{parts:['17220-5AA-A00'],note:'Listed as 17220-5AA-A00 for US EX and EX-L AWD 1.5T; trim not confirmed.',operation:'H-AIR-FILTER',source:'H-B01-AIR-CATALOG'},
    'cabin-filter':{parts:['80291-T5R-A01','80291-TF3-E01'],note:'Listed as 80291-T5R-A01, superseded by 80291-TF3-E01 in a 2021 EX AWD catalog.',operation:'H-CABIN-FILTER',source:'H-B01-CABIN-CATALOG'},
  },
};
/** Lookup guidance for a part without a saved selection. */
export function fitmentHint(vid:VehicleId,key:SupplyKey){
  if(key==='cvt-check-seal')return 'Check the seal on the car and match the new one to your VIN.';
  if(key==='battery-12v')return 'Read the type and rating on the battery label.';
  if(key.startsWith('wiper-'))return 'Read the length and attachment type on the old blade.';
  const candidate=partCandidates[vid][key];
  return candidate?`${candidate.note} Check it against your VIN.`:'Look it up by VIN in a parts catalog.';
}
const camryOnly=new Set<SupplyKey>(['transaxle-drain-gasket','transaxle-fill-gasket']);
const crvOnly=new Set<SupplyKey>(['cvt-drain-washer','cvt-check-seal','diff-drain-washer','diff-fill-washer','wiper-rear']);
export function supplyType(key:SupplyKey){return Object.hasOwn(partNames,key)?'Part':'Fluid';}
export function applicableSupply(vid:VehicleId,key:SupplyKey){
  if(supplyType(key)==='Fluid')return fluidGrades(vid,key).length>0;
  return !(vid==='camry'?crvOnly:camryOnly).has(key);
}
export function supplyFitmentError(vid:VehicleId,key:SupplyKey,grade?:string){
  if(!applicableSupply(vid,key))return 'This item is for the other car.';
  if(supplyType(key)==='Part')return grade?'Choose a part number for this item.':null;
  return fluidGrades(vid,key).some(option=>option.id===grade)?null:'Choose the spec printed on the product label.';
}

const volumeInQuarts:Record<string,number>={qt:1,gal:4,'1 qt can':1,'5 qt jug':5,'us qt':1,l:1/.946352946,ml:.001/.946352946};
export function inPlannedUnits(quantity:number,unit:string,planned:'qt'|'each'){
  const normalized=unit.trim().toLowerCase();
  if(planned==='each')return ['each','ea'].includes(normalized)&&Number.isInteger(quantity)?quantity:null;
  const rate=volumeInQuarts[normalized];
  return rate===undefined?null:quantity*rate;
}
export const normalizedNumber=(value:string)=>value.trim().toUpperCase();
type StockContext=Pick<Entry,'kind'|'state'|'vehicleId'|'purchase'|'shared'>;
/** An item's type (Engine oil filter, Brake fluid) only names what it is. Fit and grade are the owner's call (owner, 2026-12-18). */
export function stockFitmentError(record:StockContext&Pick<Entry,'stockFitment'>){
  const match=record.stockFitment;
  if(!match)return null;
  if(record.kind!=='inventory'&&record.kind!=='shopping')return 'Only inventory and shopping list items have a type.';
  const both=record.kind==='inventory'&&(record.purchase?.scope==='shared'||!!record.shared);
  const cars:VehicleId[]=both?['camry','crv']:[record.vehicleId];
  if(!cars.some(car=>applicableSupply(car,match.key)))return 'This type is for the other car.';
  if(record.kind==='inventory'&&record.state!==supplyType(match.key))return 'Choose the type that matches this item.';
  return null;
}
