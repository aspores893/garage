import { toolName } from './rotation';
import {canShareStock} from './rockauto';
import type {Entry,Session,VehicleId,Work} from './model';
import {applicableSupply,supplyKey,supplyNames,supplyType,type SupplyKey} from './supplies';

export type Usage=NonNullable<Work['stockUsed']>[number];
export function sharedStock(row:Entry){
  return row.kind==='inventory'&&canShareStock(row.state)&&(row.purchase?row.purchase.scope==='shared':!!row.shared);
}
export function stockKey(row:Entry,car:VehicleId){
  return stockKeys(row,car)[0];
}
/** Every supply this item stocks for the car: its type, plus any other supply its product serves (one washer pack can
 * cover a drain and a fill seal). */
export function stockKeys(row:Entry,car:VehicleId):SupplyKey[]{
  if(row.kind!=='inventory'||row.purchase?.scope==='unassigned'||(row.vehicleId!==car&&!sharedStock(row)))return [];
  const keys=[row.stockFitment?.key??row.purchase?.category,...row.product?.serves??[]];
  return [...new Set(keys)].filter((key):key is SupplyKey=>!!key&&supplyKey.safeParse(key).success&&supplyType(key as SupplyKey)===row.state&&applicableSupply(car,key as SupplyKey));
}
/** The item's stored product photo (an imported order photo or one added later), if any. */
export function stockPhotoUrl(row:Entry){
  return row.purchase?.hash||row.product?.photo?'/api/rockauto/photo/'+row.id:undefined;
}
/** Whether an inventory tool is, or serves as, the named tool. */
export function servesTool(row:Entry,name:string){
  const want=toolName(name).trim().toLowerCase();
  return row.title.trim().toLowerCase()===want||!!row.product?.serves?.some(item=>item.trim().toLowerCase()===want);
}
/** Whether the owner marked this product as their go-to one for the named tool. */
export function isPrimary(row:Entry,name:string){
  return !!row.product?.primary?.some(item=>item.trim().toLowerCase()===name.trim().toLowerCase());
}
/** The products for one tool in display order: the go-to one, then those with a photo, then the rest. */
export function rankProducts(rows:Entry[],name:string){
  return [...rows].sort((a,b)=>Number(isPrimary(b,name))-Number(isPrimary(a,name))||Number(!!stockPhotoUrl(b))-Number(!!stockPhotoUrl(a)));
}
/** "Craftsman 20–100 ft-lb torque wrench": the maker and product name, or for an order line its brand and part number. */
export function productName(row:Entry){
  return row.product?[row.product.maker,row.title].filter(Boolean).join(' '):[row.purchase?.brand,row.sku].filter(Boolean).join(' ')||row.title;
}
/** "Craftsman CMMT99433": maker and model, or the order's brand and SKU. */
export function productLine(row:Entry){
  return row.product?[row.product.maker,row.product.model].filter(Boolean).join(' '):[row.purchase?.brand,row.sku].filter(Boolean).join(' ');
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
