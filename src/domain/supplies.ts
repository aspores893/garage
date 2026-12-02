import {z} from 'zod';
import type {Entry,VehicleId} from './model';
import specs from '../content/preparation-specs.json';

export const partNames={
  'oil-filter':'Engine oil filter','drain-washer':'Drain plug washer','engine-filter':'Engine air filter',
  'cabin-filter':'Cabin air filter','spark-plugs':'Spark plugs','battery-12v':'12 V battery',
  'diff-drain-washer':'Differential drain seal','diff-fill-washer':'Differential fill seal',
} as const;
const fluidNames={
  'engine-oil':'Engine oil','engine-coolant':'Engine coolant','cvt-fluid':'CVT fluid',
  'diff-fluid':'Rear differential fluid','transaxle-fluid':'Hybrid transaxle fluid','brake-fluid':'Brake fluid',
} as const;
export const supplyNames={...partNames,...fluidNames};
export type SupplyKey=keyof typeof supplyNames;
export const supplyKey=z.enum(Object.keys(supplyNames) as [SupplyKey,...SupplyKey[]]);
export const stockFitment=z.object({key:supplyKey,grade:z.string().trim().max(80).optional()});
export type StockFitment=z.infer<typeof stockFitment>;

export const fitmentSources={
  'vin-catalog':'VIN-matched parts catalog','vehicle-label':'Vehicle or product label','shop-record':'Shop record',
} as const;
const supplyConfirmation=z.object({
  identifier:z.string().trim().min(1).max(100),
  source:z.enum(['vin-catalog','vehicle-label','shop-record']),
  reference:z.string().trim().min(1).max(300),
  grade:z.string().trim().max(80).optional(),
});
export const verifiedSupplies=z.partialRecord(supplyKey,supplyConfirmation);
export type VerifiedSupplies=z.infer<typeof verifiedSupplies>;
export type SupplyConfirmation=z.infer<typeof supplyConfirmation>;

export const maintenanceSpecs=specs;
export function fluidGrades(vid:VehicleId,key:SupplyKey):{id:string;label:string}[]{
  const data=specs[vid];
  switch(key){
    case 'engine-oil':return [{id:vid+'-engine-oil',label:vid==='camry'?
      'SAE '+data.oilGrade.value+' with certification approved for this build':'API-certified SAE '+data.oilGrade.value}];
    case 'engine-coolant':return [{id:vid+'-coolant',label:data.coolant.value}];
    case 'cvt-fluid':return vid==='crv'?[{id:'hcf-2',label:specs.crv.cvt.value}]:[];
    case 'diff-fluid':return vid==='crv'?[{id:'dpsf-ii',label:specs.crv.differential.value}]:[];
    case 'transaxle-fluid':return vid==='camry'?[{id:'atf-ws',label:specs.camry.transaxle.value}]:[];
    case 'brake-fluid':return vid==='crv'?[{id:'honda-dot3',label:specs.crv.brakeFluid.value}]:[];
    default:return [];
  }
}
export function supplyType(key:SupplyKey){return Object.hasOwn(partNames,key)?'Part':'Fluid';}
export function applicableSupply(vid:VehicleId,key:SupplyKey){
  return supplyType(key)==='Part'?(vid==='crv'||!key.startsWith('diff-')):fluidGrades(vid,key).length>0;
}
export function supplyFitmentError(vid:VehicleId,key:SupplyKey,grade?:string){
  if(!applicableSupply(vid,key))return 'This item does not match the selected vehicle.';
  if(supplyType(key)==='Part')return grade?'Choose a part number for this item.':null;
  return fluidGrades(vid,key).some(option=>option.id===grade)?null:'Choose the verified specification from the product label.';
}

const volumeInQuarts:Record<string,number>={qt:1,'us qt':1,l:1/.946352946,ml:.001/.946352946};
export function inPlannedUnits(quantity:number,unit:string,planned:'qt'|'each'){
  const normalized=unit.trim().toLowerCase();
  if(planned==='each')return ['each','ea'].includes(normalized)&&Number.isInteger(quantity)?quantity:null;
  const rate=volumeInQuarts[normalized];
  return rate===undefined?null:quantity*rate;
}
export const normalizedNumber=(value:string)=>value.trim().toUpperCase();
export function stockFitmentError(record:Pick<Entry,'kind'|'state'|'vehicleId'|'stockFitment'|'sku'|'quantity'|'unit'>){
  const match=record.stockFitment;
  if(!match)return null;
  if(record.kind!=='inventory'&&record.kind!=='shopping')return 'Fitment belongs to stock or shopping items.';
  const error=supplyFitmentError(record.vehicleId,match.key,match.grade);
  if(error)return error;
  const type=supplyType(match.key);
  if(record.kind==='inventory'&&record.state!==type)return 'Choose the stock type that matches this item.';
  if(type==='Part'&&!record.sku.trim())return 'Enter the part number on the item.';
  return record.quantity===null||inPlannedUnits(record.quantity,record.unit,type==='Fluid'?'qt':'each')===null?
    type==='Fluid'?'Enter a quantity in qt, L or mL.':'Enter a whole count in each.':null;
}
