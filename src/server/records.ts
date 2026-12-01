import { and,eq,sql } from 'drizzle-orm';
import { db } from './db';
import { entries,media,sessions,stockMovements } from './schema';
import { RequestError } from './store';
import { catalog } from '../content/catalog';
import { parseMinder } from '../domain/schedule';
import { entry,type Entry,type VehicleId } from '../domain/model';

export async function saveEntry(input:Entry){
  if(input.kind==='minder'){
    if(input.vehicleId!=='crv'||(input.quantity!==null&&(!Number.isInteger(input.quantity)||input.quantity>100)))throw new RequestError('Enter a valid Honda observation.');
    parseMinder(input.title);
  }
  if(input.kind==='replacement' && !catalog[input.vehicleId][input.component]?.steps.some(step=>step.positions.includes(input.position)))throw new RequestError('Choose a valid replacement component and position.');
  return db().transaction(async tx=>{
    for(const id of [...new Set([input.linkedSessionId,input.resolutionSessionId].filter((id):id is string=>!!id))].sort()){
      const [linked]=await tx.select({status:sessions.status}).from(sessions).where(and(eq(sessions.id,id),eq(sessions.vehicleId,input.vehicleId))).for('update');
      if(!linked||id===input.resolutionSessionId&&linked.status!=='finished')throw new RequestError('Choose a service record belonging to this vehicle. Resolution requires finished service.');
    }
    const [existing]=await tx.select().from(entries).where(eq(entries.id,input.id)).for('update');
    if(existing){
      if(existing.vehicleId!==input.vehicleId || existing.kind!==input.kind || existing.revision!==input.revision)throw new RequestError('This record changed. Reload and try again.',409);
      const revised={...input,revision:input.revision+1};
      await tx.update(entries).set({data:revised,revision:revised.revision}).where(eq(entries.id,input.id));
      return revised;
    }
    if(input.revision!==0)throw new RequestError('Record no longer exists.',409);
    await tx.insert(entries).values({id:input.id,vehicleId:input.vehicleId,kind:input.kind,data:input});
    if(input.kind==='issue'&&input.linkedSessionId){
      await tx.update(media).set({data:sql`jsonb_set(${media.data}, '{evidence,findingId}', to_jsonb(${input.id}::text))`})
        .where(and(eq(media.sessionId,input.linkedSessionId),eq(media.vehicleId,input.vehicleId),
          eq(media.task,input.component),eq(media.position,input.position),sql`${media.data}->'evidence'->>'resultKey' is not null`,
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
    await tx.insert(entries).values({id:stock.id,vehicleId:vid,kind:'inventory',data:stock});
    const received=entry.parse({...source,state:'Received',revision:source.revision+1});
    await tx.update(entries).set({data:received,revision:received.revision}).where(eq(entries.id,shoppingId));
    return stock;
  });
}
