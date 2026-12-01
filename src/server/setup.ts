import {desc,eq,sql} from 'drizzle-orm';
import {equipment,installedSetup,type SettingsBundle} from '../domain/rotation';
import type {VehicleId} from '../domain/model';
import {db} from './db';
import {settings} from './schema';
import {RequestError} from './store';
export async function getSetup(id:VehicleId,connection:Pick<ReturnType<typeof db>,'select'>=db()):Promise<SettingsBundle>{
  const latest=(scope:string)=>connection.select().from(settings).where(eq(settings.scope,scope)).orderBy(desc(settings.revision)).limit(1);
  const [[car],[kit]]=await Promise.all([latest(id),latest('equipment')]);
  return {setup:car?installedSetup.parse(car.data):null,setupRevision:car?.revision??0,equipment:kit?equipment.parse(kit.data):[],equipmentRevision:kit?.revision??0};
}
export async function saveSetup(scope:VehicleId|'equipment',revision:number,input:unknown){
  const data=scope==='equipment'?equipment.parse(input):installedSetup.parse(input);
  return db().transaction(async tx=>{
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'setup/'+scope}))`);
    const [prior]=await tx.select().from(settings).where(eq(settings.scope,scope)).orderBy(desc(settings.revision)).limit(1);
    if((prior?.revision??0)!==revision)throw new RequestError('Setup changed in another tab. Reload before saving.',409);
    await tx.insert(settings).values({scope,revision:revision+1,data});
    return {revision:revision+1};
  });
}
