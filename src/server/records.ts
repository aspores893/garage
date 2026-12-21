import {canShareStock} from '../domain/rockauto';
import {sharedStock} from '../domain/stock';
import { and,eq,sql } from 'drizzle-orm';
import { db } from './db';
import {normalizeImage,put,sha256} from './media';
import { entries,media,productDocuments,sessions,stockMovements } from './schema';
import {productKey} from '../domain/documents';
import {mirroredObservation,recordMinder,recordReading,withdrawLoggedObservation} from './planning';
import { vehicleEntries,currentTireSet,lockWheelSetup,RequestError } from './store';
import { catalog } from '../content/catalog';
import {preparation} from '../domain/preparation';
import {stockFitmentError} from '../domain/supplies';
import {getSetup} from './setup';
import { parseMinder } from '../domain/schedule';
import {roadPositions,wheelPart,wheelPartPositions,wheelResearch} from '../domain/wheel-area';
import { entry,localDate,type Entry,type VehicleId } from '../domain/model';

export async function saveEntry(input:Entry){
  const fitmentError=stockFitmentError(input);
  if(fitmentError)throw new RequestError(fitmentError);
  if(input.kind==='minder'){
    if(input.vehicleId!=='crv'||(input.quantity!==null&&(!Number.isInteger(input.quantity)||input.quantity>100)))throw new RequestError('Enter oil life as a whole number from 0 to 100. Minder entries apply only to the CR-V.');
    parseMinder(input.title);
  }
  const part=wheelPart(input.component);
  const wheelReplacement=input.kind==='replacement'&&(!!part||input.component==='tires');
  return db().transaction(async tx=>{
    for(const id of [...new Set([input.linkedSessionId,input.resolutionSessionId].filter((id):id is string=>!!id))].sort()){
      // FOR SHARE holds the linked record against deletion and concurrent saves without blocking the KEY SHARE that
      // resolveDeferrals takes on it while holding the deferral lock.
      const [linked]=await tx.select({status:sessions.status,work:sessions.work}).from(sessions).where(and(eq(sessions.id,id),eq(sessions.vehicleId,input.vehicleId))).for('share');
      if(!linked||linked.work.removedAt||id===input.resolutionSessionId&&linked.status!=='finished')throw new RequestError('Choose a finished service for this vehicle.');
    }
    if(input.kind==='shopping')await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'shopping/'+input.vehicleId}))`);
    if(wheelReplacement)await lockWheelSetup(tx,input.vehicleId);
    const [existing]=await tx.select().from(entries).where(eq(entries.id,input.id)).for('update');
    if(existing&&sharedStock(existing.data)&&!canShareStock(input.state))
      throw new RequestError('Choose one car before changing the item type.');
    if(input.kind==='inventory'&&input.state==='Fluid'&&!input.purchase&&!input.capacity&&input.quantity)
      input={...input,capacity:input.quantity};
    if(existing){
      if(existing.vehicleId!==input.vehicleId || existing.kind!==input.kind || existing.revision!==input.revision)throw new RequestError('This record changed. Reload and try again.',409);
      if(existing.data.purchase)input={...input,purchase:existing.data.purchase};
      // The product photo hash belongs to the stored file: only the photo upload sets it.
      if(existing.data.product)input={...input,product:{...existing.data.product,...input.product,photo:existing.data.product.photo}};
      if(existing.kind==='replacement'&&(existing.data.component!==input.component||existing.data.position!==input.position||existing.data.date!==input.date||
        existing.data.tireSetId!==input.tireSetId||existing.data.recordedAt!==input.recordedAt))
        throw new RequestError('The part, position and date of a replacement can’t be changed.');
      // Odometer and Minder history is append-only; the log entry mirrors the observation with the same id.
      // A check-in's Minder entry carries an id derived from its observation.
      const observed=await mirroredObservation(tx,input.vehicleId,input.id,existing.kind);
      if(observed&&(existing.data.date!==input.date||existing.data.odometer!==input.odometer||
        existing.kind==='minder'&&(existing.data.title!==input.title||existing.data.quantity!==input.quantity)))
        throw new RequestError('Saved readings can’t be edited. Add a new one to correct it.');
      const revised={...input,revision:input.revision+1};
      await tx.update(entries).set({data:revised,revision:revised.revision}).where(eq(entries.id,input.id));
      // Documents belong to the product (maker and model). Correcting the maker or model takes them along unless another
      // row is still that product (cleanup plan chunk 4: the floor jack's documents stayed under its old maker).
      const before=productKey(existing.data),after=productKey(revised);
      if(existing.kind==='inventory'&&before!==after){
        const others=await tx.select({data:entries.data}).from(entries).where(and(eq(entries.kind,'inventory'),sql`${entries.id}<>${input.id}`));
        if(!others.some(row=>productKey(row.data)===before))
          await tx.update(productDocuments).set({productKey:after}).where(eq(productDocuments.productKey,before));
      }
      return revised;
    }
    if(input.kind==='replacement'){
      const validPart=part&&wheelResearch(input.vehicleId,part)&&wheelPartPositions(input.vehicleId,part).includes(input.position);
      if(!validPart&&!catalog[input.vehicleId][input.component]?.steps.some(step=>step.positions.includes(input.position)))
        throw new RequestError('Choose the replaced part and its position.');
    }
    if(input.revision!==0)throw new RequestError('This record was deleted.',409);
    if(input.tireSetId||input.recordedAt)throw new RequestError('This record can’t be changed this way.');
    if(wheelReplacement){
      input={...input,recordedAt:new Date().toISOString()};
      if(input.component==='tires'){
        if(!roadPositions.includes(input.position))throw new RequestError('Choose left front, right front, left rear or right rear.');
        const setup=await currentTireSet(tx,input.vehicleId);
        if(setup.installedDate&&input.date<setup.installedDate)throw new RequestError('This replacement is dated before the current tires were installed.');
        input={...input,tireSetId:setup.setId};
      }
    }
    await tx.insert(entries).values({id:input.id,vehicleId:input.vehicleId,kind:input.kind,data:input});
    // New log observations go through the single odometer / Minder paths (same id as the entry).
    if(input.kind==='odometer'&&input.odometer!==null)
      await recordReading(tx,input.vehicleId,{id:input.id,observedOn:input.date,miles:input.odometer,source:'owner',note:input.notes.slice(0,500)});
    if(input.kind==='minder')await recordMinder(tx,input.vehicleId,{id:input.id,observedOn:input.date,miles:input.odometer,rawCode:input.title,
      oilLifePct:input.quantity===null?null:Math.round(input.quantity)});
    if(input.kind==='issue'&&input.linkedSessionId){
      await tx.update(media).set({data:sql`jsonb_set(${media.data}, '{evidence,findingId}', to_jsonb(${input.id}::text))`})
        .where(and(eq(media.sessionId,input.linkedSessionId),eq(media.vehicleId,input.vehicleId),
          part?sql`${media.data}->>'component'=${input.component}`:eq(media.task,input.component),eq(media.position,input.position),sql`${media.data}->'evidence'->>'resultKey' is not null`,
          sql`${media.data}->'evidence'->>'findingId' is null`));
    }
    return input;
  });
}
/** A product photo for an inventory item: replaces the earlier one; the item keeps the hash of the stored thumbnail. */
export async function saveProductPhoto(vid:VehicleId,id:string,image:Buffer){
  const thumb=(await normalizeImage(image)).thumb;
  const hash=sha256(thumb);
  return db().transaction(async tx=>{
    const [row]=await tx.select().from(entries).where(and(eq(entries.id,id),eq(entries.vehicleId,vid),eq(entries.kind,'inventory'))).for('update');
    if(!row)throw new RequestError('Inventory item not found.',404);
    await put(id,'thumb',thumb);
    const data=entry.parse({...row.data,revision:row.revision+1,product:{...row.data.product??{maker:row.data.purchase?.brand??''},photo:hash}});
    await tx.update(entries).set({data,revision:data.revision}).where(eq(entries.id,id));
    return data;
  });
}

export async function deleteEntry(id:string,vid:VehicleId){
  await db().transaction(async tx=>{
    const [removed]=await tx.delete(entries).where(and(eq(entries.id,id),eq(entries.vehicleId,vid),sql`kind <> 'replacement'`)).returning({kind:entries.kind});
    // The observation mirrored by a deleted odometer or Minder entry is withdrawn with it.
    if(removed)await withdrawLoggedObservation(tx,vid,id,removed.kind);
  });
}

export async function consume(vid:VehicleId, id:string, inventory:string, amount:number){
  return db().transaction(async tx=>{
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${id}, 35))`);
    const [event]=await tx.select().from(stockMovements).where(eq(stockMovements.id,id));
    if(event){
      if(event.vehicleId!==vid||event.inventoryId!==inventory||Number(event.amount)!==amount)throw new RequestError('This use was already saved with a different amount. Reload the page.',409);
      return {ok:true};
    }
    const [row]=await tx.select().from(entries).where(and(eq(entries.id,inventory),eq(entries.vehicleId,vid),eq(entries.kind,'inventory'))).for('update');
    if(!row || row.data.state==='Tool' || row.data.quantity===null || row.data.quantity<amount)throw new RequestError('You don’t have that much in stock.');
    const revised={...row.data,...row.data.state==='Fluid'&&!row.data.purchase&&!row.data.capacity&&{capacity:row.data.quantity},quantity:Math.round((row.data.quantity-amount)*1e6)/1e6,revision:row.revision+1};
    const fitmentError=stockFitmentError(revised);
    if(fitmentError)throw new RequestError(fitmentError);
    await tx.update(entries).set({data:revised,revision:revised.revision}).where(eq(entries.id,inventory));
    await tx.insert(stockMovements).values({id,vehicleId:vid,inventoryId:inventory,amount:String(amount)});
    return {ok:true};
  });
}

export async function receivePurchase(vid:VehicleId,shoppingId:string,inventoryId:string,state:'Tool'|'Part'|'Fluid'|'Consumable'){
  return db().transaction(async tx=>{
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${shoppingId}, 36))`);
    const [existingInventory]=await tx.select().from(entries).where(eq(entries.id,inventoryId));
    if(existingInventory){
      if(existingInventory.vehicleId!==vid||existingInventory.kind!=='inventory')throw new RequestError('This item was already added to stock. Reload the page.',409);
      return existingInventory.data;
    }
    const [shopping]=await tx.select().from(entries).where(and(eq(entries.id,shoppingId),eq(entries.vehicleId,vid),eq(entries.kind,'shopping'))).for('update');
    if(!shopping)throw new RequestError('Shopping item not found.',404);
    const source=entry.parse(shopping.data);
    const stock=entry.parse({...source,...state==='Fluid'&&{capacity:source.quantity??1},id:inventoryId,kind:'inventory',state,quantity:source.quantity??1,revision:0,
      notes:[source.notes,`Received from shopping list ${source.date}.`].filter(Boolean).join('\n')});
    const fitmentError=stockFitmentError(stock);
    if(fitmentError)throw new RequestError(fitmentError);
    await tx.insert(entries).values({id:stock.id,vehicleId:vid,kind:'inventory',data:stock});
    const received=entry.parse({...source,state:'Received',revision:source.revision+1});
    await tx.update(entries).set({data:received,revision:received.revision}).where(eq(entries.id,shoppingId));
    return stock;
  });
}

export async function addPreparationShopping(vid:VehicleId,ids:string[]){
  const tasks=[...new Set(ids)].map(id=>{
    const procedure=catalog[vid][id];
    if(!procedure)throw new RequestError('A selected task does not apply to this vehicle.');
    return {procedure,reason:'',milestone:null};
  });
  return db().transaction(async tx=>{
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'shopping/'+vid}))`);
    const [rows,configuration]=await Promise.all([tx.select({data:entries.data}).from(entries).where(vehicleEntries(vid)),getSetup(vid,tx)]);
    const items=preparation(vid,tasks,rows.map(row=>row.data),configuration.equipment,configuration.setup).filter(item=>item.buy);
    for(const item of items){
      const data=entry.parse({id:crypto.randomUUID(),vehicleId:vid,kind:'shopping',title:item.title,date:localDate(),notes:item.detail??'',
        state:'Needed',component:'',position:'',quantity:item.toBuy||null,unit:item.unit,cents:null,sku:'',vendor:'',link:'',revision:0,
        odometer:null,stockFitment:item.stockFitment});
      await tx.insert(entries).values({id:data.id,vehicleId:vid,kind:'shopping',data});
    }
    return {added:items.length};
  });
}

export async function moveStock(vid:VehicleId,id:string,revision:number,to:import('../domain/rockauto').Assignment){
  return db().transaction(async tx=>{
    const [row]=await tx.select().from(entries).where(and(eq(entries.id,id),eq(entries.vehicleId,vid),eq(entries.kind,'inventory'))).for('update');
    if(!row||row.revision!==revision)throw new RequestError('Stock changed. Reload and try again.',409);
    const vehicleId=to==='shared'||to==='unassigned'?vid:to;
    const scope=to==='shared'||to==='unassigned'?to:'vehicle';
    if(scope==='unassigned'&&!row.data.purchase||scope==='shared'&&!canShareStock(row.data.state))throw new RequestError('Choose a car for this item.');
    const data=entry.parse({...row.data,vehicleId,revision:revision+1,
      shared:!row.data.purchase&&scope==='shared'?true:undefined,
      purchase:row.data.purchase&&{...row.data.purchase,scope}});
    if(scope==='unassigned'||stockFitmentError(data))delete data.stockFitment;
    await tx.update(entries).set({data,vehicleId,revision:data.revision}).where(eq(entries.id,id));
    return data;
  });
}
