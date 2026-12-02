import { and,eq,sql } from 'drizzle-orm';
import { db } from './db';
import { entries,media,sessions,stockMovements } from './schema';
import { currentTireSet,lockWheelSetup,RequestError } from './store';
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
    if(input.vehicleId!=='crv'||(input.quantity!==null&&(!Number.isInteger(input.quantity)||input.quantity>100)))throw new RequestError('Enter a valid Honda observation.');
    parseMinder(input.title);
  }
  const part=wheelPart(input.component);
  const wheelReplacement=input.kind==='replacement'&&(!!part||input.component==='tires');
  return db().transaction(async tx=>{
    for(const id of [...new Set([input.linkedSessionId,input.resolutionSessionId].filter((id):id is string=>!!id))].sort()){
      const [linked]=await tx.select({status:sessions.status}).from(sessions).where(and(eq(sessions.id,id),eq(sessions.vehicleId,input.vehicleId))).for('update');
      if(!linked||id===input.resolutionSessionId&&linked.status!=='finished')throw new RequestError('Choose a service record belonging to this vehicle. Resolution requires finished service.');
    }
    if(input.kind==='shopping')await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'shopping/'+input.vehicleId}))`);
    if(wheelReplacement)await lockWheelSetup(tx,input.vehicleId);
    const [existing]=await tx.select().from(entries).where(eq(entries.id,input.id)).for('update');
    if(existing){
      if(existing.vehicleId!==input.vehicleId || existing.kind!==input.kind || existing.revision!==input.revision)throw new RequestError('This record changed. Reload and try again.',409);
      if(existing.kind==='replacement'&&(existing.data.component!==input.component||existing.data.position!==input.position||existing.data.date!==input.date||
        existing.data.tireSetId!==input.tireSetId||existing.data.recordedAt!==input.recordedAt))
        throw new RequestError('The component, position and date are fixed for a replacement record.');
      const revised={...input,revision:input.revision+1};
      await tx.update(entries).set({data:revised,revision:revised.revision}).where(eq(entries.id,input.id));
      return revised;
    }
    if(input.kind==='replacement'){
      const validPart=part&&wheelResearch(input.vehicleId,part)&&wheelPartPositions(input.vehicleId,part).includes(input.position);
      if(!validPart&&!catalog[input.vehicleId][input.component]?.steps.some(step=>step.positions.includes(input.position)))
        throw new RequestError('Choose a valid replacement component and position.');
    }
    if(input.revision!==0)throw new RequestError('Record no longer exists.',409);
    if(input.tireSetId||input.recordedAt)throw new RequestError('The server assigns replacement identity.');
    if(wheelReplacement){
      input={...input,recordedAt:new Date().toISOString()};
      if(input.component==='tires'){
        if(!roadPositions.includes(input.position))throw new RequestError('Use a physical road wheel position.');
        const setup=await currentTireSet(tx,input.vehicleId);
        if(setup.installedDate&&input.date<setup.installedDate)throw new RequestError('This replacement predates the current tire set.');
        input={...input,tireSetId:setup.setId};
      }
    }
    await tx.insert(entries).values({id:input.id,vehicleId:input.vehicleId,kind:input.kind,data:input});
    if(input.kind==='issue'&&input.linkedSessionId){
      await tx.update(media).set({data:sql`jsonb_set(${media.data}, '{evidence,findingId}', to_jsonb(${input.id}::text))`})
        .where(and(eq(media.sessionId,input.linkedSessionId),eq(media.vehicleId,input.vehicleId),
          part?sql`${media.data}->>'component'=${input.component}`:eq(media.task,input.component),eq(media.position,input.position),sql`${media.data}->'evidence'->>'resultKey' is not null`,
          sql`${media.data}->'evidence'->>'findingId' is null`));
    }
    return input;
  });
}
export async function deleteEntry(id:string,vid:VehicleId){
  await db().delete(entries).where(and(eq(entries.id,id),eq(entries.vehicleId,vid),sql`kind <> 'replacement'`));
}

export async function consume(vid:VehicleId, id:string, inventory:string, amount:number){
  return db().transaction(async tx=>{
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${id}, 35))`);
    const [event]=await tx.select().from(stockMovements).where(eq(stockMovements.id,id));
    if(event){
      if(event.vehicleId!==vid||event.inventoryId!==inventory||Number(event.amount)!==amount)throw new RequestError('Reopen the stock item and enter the quantity used.',409);
      return {ok:true};
    }
    const [row]=await tx.select().from(entries).where(and(eq(entries.id,inventory),eq(entries.vehicleId,vid),eq(entries.kind,'inventory'))).for('update');
    if(!row || row.data.state==='Tool' || row.data.quantity===null || row.data.quantity<amount)throw new RequestError('The requested quantity is not available.');
    const revised={...row.data,quantity:Math.round((row.data.quantity-amount)*1e6)/1e6,revision:row.revision+1};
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
      if(existingInventory.vehicleId!==vid||existingInventory.kind!=='inventory')throw new RequestError('Reopen the shopping item before receiving this purchase.',409);
      return existingInventory.data;
    }
    const [shopping]=await tx.select().from(entries).where(and(eq(entries.id,shoppingId),eq(entries.vehicleId,vid),eq(entries.kind,'shopping'))).for('update');
    if(!shopping)throw new RequestError('Shopping item not found.',404);
    const source=entry.parse(shopping.data);
    const stock=entry.parse({...source,id:inventoryId,kind:'inventory',state,quantity:source.quantity??1,revision:0,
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
    const [rows,configuration]=await Promise.all([tx.select({data:entries.data}).from(entries).where(eq(entries.vehicleId,vid)),getSetup(vid,tx)]);
    const items=preparation(vid,tasks,rows.map(row=>row.data),configuration.equipment,configuration.setup).filter(item=>item.toBuy>0);
    for(const item of items){
      const data=entry.parse({id:crypto.randomUUID(),vehicleId:vid,kind:'shopping',title:item.title,date:localDate(),notes:item.detail??'',
        state:'Needed',component:'',position:'',quantity:item.toBuy,unit:item.unit,cents:null,sku:item.sku??'',vendor:'',link:'',revision:0,
        odometer:null,stockFitment:item.stockFitment});
      await tx.insert(entries).values({id:data.id,vehicleId:vid,kind:'shopping',data});
    }
    return {added:items.length};
  });
}
