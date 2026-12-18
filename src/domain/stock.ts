import {canShareStock} from './rockauto';
import type {Entry,Session,VehicleId,Work} from './model';
import {applicableSupply,supplyNames,supplyType,type SupplyKey} from './supplies';

export type Usage=NonNullable<Work['stockUsed']>[number];
export function sharedStock(row:Entry){
  return row.kind==='inventory'&&canShareStock(row.state)&&(row.purchase?row.purchase.scope==='shared':!!row.shared);
}
export function stockKey(row:Entry,car:VehicleId){
  if(row.kind!=='inventory'||row.purchase?.scope==='unassigned'||(row.vehicleId!==car&&!sharedStock(row)))return;
  const key=row.stockFitment?.key??row.purchase?.category;
  if(key&&supplyType(key)===row.state&&applicableSupply(car,key))return key;
}
export function stockName(row:Entry){
  return [row.purchase?.brand,row.title,row.sku].filter(Boolean).join(' ');
}
export function remaining(row:Entry){
  const full=row.capacity??row.purchase?.ordered;
  if(row.state!=='Fluid'||!full||row.quantity===null||row.quantity>full)return;
  return Math.round(100*row.quantity/full);
}
// Purchased quantities stay in packages. Measure service use in quarts for known quart packages.
export function measure(unit:string,quantity:number|null){
  const rate=unit==='5 qt jug'?5:unit==='1 qt can'?1:0;
  return {rate:rate||1,unit:rate?'qt':unit,quantity:quantity===null?null:Number((quantity*(rate||1)).toFixed(6))};
}
export function usedLine(item:Usage){
  const used=measure(item.unit,item.quantity);
  return item.name+(used.unit&&used.unit!=='each'?', '+used.quantity+' '+used.unit:' × '+used.quantity);
}
/** The item's type as the owner reads it: "Engine oil filter", or the group for an untyped item. */
export function stockType(row:Entry){
  const key=row.stockFitment?.key??row.purchase?.category;
  if(key&&supplyType(key)===row.state)return supplyNames[key];
  return row.state==='Consumable'?'Supplies':row.state==='Fluid'?'Other fluid':row.state==='Part'?'Other part':row.state;
}
/** What the last finished service of this car used for an item type (work.stockUsed), newest first. */
export function lastUsed(sessions:Session[],car:VehicleId,key:SupplyKey){
  let found:{item:Usage;date:string}|undefined;
  for(const session of sessions){
    if(session.vehicleId!==car||session.status!=='finished'||session.work.removedAt)continue;
    const item=session.work.stockUsed?.find(row=>row.key===key);
    if(item&&(!found||session.work.date>found.date))found={item,date:session.work.date};
  }
  return found;
}
