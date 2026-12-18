import {desc,eq,sql} from 'drizzle-orm';
import {equipment,installedSetup,type SettingsBundle} from '../domain/rotation';
import {supplyFitmentError,type SupplyKey} from '../domain/supplies';
import type {VehicleId} from '../domain/model';
import {db} from './db';
import {stockKey} from '../domain/stock';
import {entry} from '../domain/model';
import {stockFitmentError} from '../domain/supplies';
import {entries,settings} from './schema';
import {RequestError} from './store';
export async function getSetup(id:VehicleId,connection:Pick<ReturnType<typeof db>,'select'>=db()):Promise<SettingsBundle>{
  const latest=(scope:string)=>connection.select().from(settings).where(eq(settings.scope,scope)).orderBy(desc(settings.revision)).limit(1);
  const [[car],[kit]]=await Promise.all([latest(id),latest('equipment')]);
  return {setup:car?installedSetup.parse(car.data):null,setupRevision:car?.revision??0,equipment:kit?equipment.parse(kit.data):[],equipmentRevision:kit?.revision??0};
}
export async function saveSetup(scope:VehicleId|'equipment',revision:number,input:unknown,stock?:{id:string;revision:number;key:SupplyKey}){
  const data=scope==='equipment'?equipment.parse(input):installedSetup.parse(input);
  if(scope!=='equipment'&&!Array.isArray(data)){
    if(data.pressureSource==='fitment-spec'&&(data.frontPsi!==null||data.rearPsi!==null)&&!data.pressureReference)
      throw new RequestError('Enter where the cold pressures came from.');
    for(const [key,fitment] of Object.entries(data.verifiedSupplies??{})){
      const error=supplyFitmentError(scope,key as SupplyKey,fitment.grade);
      if(error)throw new RequestError(error);
    }
  }
  return db().transaction(async tx=>{
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'setup/'+scope}))`);
    const [prior]=await tx.select().from(settings).where(eq(settings.scope,scope)).orderBy(desc(settings.revision)).limit(1);
    if((prior?.revision??0)!==revision)throw new RequestError('Settings changed in another tab. Reload the page before saving.',409);
    if(stock&&scope!=='equipment'&&!Array.isArray(data)){
      const [row]=await tx.select().from(entries).where(eq(entries.id,stock.id)).for('update');
      const choice=data.verifiedSupplies?.[stock.key];
      if(!row||row.revision!==stock.revision||!choice||stockKey(row.data,scope)!==stock.key)
        throw new RequestError('Stock changed. Reopen the item and try again.',409);
      const revised=entry.parse({...row.data,revision:row.revision+1,stockFitment:{key:stock.key,grade:choice.grade}});
      const error=stockFitmentError(revised);
      if(error)throw new RequestError(error);
      await tx.update(entries).set({revision:revised.revision,data:revised}).where(eq(entries.id,row.id));
    }
    await tx.insert(settings).values({scope,revision:revision+1,data});
    return {revision:revision+1};
  });
}
