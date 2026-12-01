import { randomUUID } from 'node:crypto';
import { and,desc,eq,sql } from 'drizzle-orm';
import { z } from 'zod';
import { catalog, customProcedure } from '../content/catalog';
import { contentVersion } from '../content/sources';
import { entry, localDate, resultKey, session, vehicleId, type Session, type Vehicle, type VehicleId, type Work } from '../domain/model';
import { arrange,parseMinder,planHonda,planToyota,resettable } from '../domain/schedule';
import { db } from './db';
import {isDeepStrictEqual} from 'node:util';
import {getSetup} from './setup';
import {makePlan,rotationError,rotationComplete,rotationReady} from '../domain/rotation';
import {settings} from './schema';
import { entries, media, reports, sessionAudit, sessions, stockMovements, vehicles } from './schema';

export class RequestError extends Error {
  constructor(message:string,readonly status=400){super(message);}
}
export async function getVehicle(id:VehicleId){
  const [row]=await db().select().from(vehicles).where(eq(vehicles.id,id));
  if(!row)throw new RequestError('Vehicle not found.',404);
  return row.data;
}
export async function getSession(id:string,vehicleId:VehicleId){
  const [row]=await db().select().from(sessions).where(and(eq(sessions.vehicleId,vehicleId),eq(sessions.id,id)));
  if(!row)throw new RequestError('Session not found for this vehicle.',404);
  return session.parse(row);
}
export async function getOverview(id:VehicleId){
  const [[car],rows,records,configuration]=await Promise.all([
    db().select().from(vehicles).where(eq(vehicles.id,id)),
    db().select().from(sessions).where(eq(sessions.vehicleId,id)).orderBy(desc(sessions.updatedAt)),
    db().select().from(entries).where(eq(entries.vehicleId,id)),
    getSetup(id),
  ]);
  return {vehicle:car.data,sessions:rows.map(row=>session.parse(row)), entries:records.map(row=>entry.parse(row.data)),...configuration};
}
export async function getFleet(){
  const [cars,work,records]=await Promise.all([
    db().select().from(vehicles),
    db().select().from(sessions),
    db().select({vehicleId:entries.vehicleId,kind:entries.kind,data:entries.data}).from(entries).where(eq(entries.kind,'issue')),
  ]);
  return cars.map(({id,data})=>{
    const vid=vehicleId.parse(id);
    const history=work.filter(row=>row.vehicleId===id).map(row=>session.parse(row));
    const plan=vid==='camry'?planToyota(data,history,localDate()):planHonda(data,history,localDate());
    return {
    id:vid,miles:data.odometer,
    drafts:history.filter(row=>row.status==='draft').length,
    findings:records.filter(row=>row.vehicleId===id&&entry.parse(row.data).state!=='Resolved').length,
    due:plan.filter(row=>row.status==='Due'||row.status==='Overdue').length,
    historyNeeded:plan.filter(row=>row.status==='History needed').length,
  };});
}
export const createTask=z.object({id:z.string().min(1).max(100),title:z.string().trim().min(1).max(160).optional(),reason:z.string().max(1000),milestone:z.number().int().positive().nullable()});
export async function createSession(id:string,vehicleId:VehicleId,tasks:z.infer<typeof createTask>[],work:Work,historical:boolean){
  if(work.rotation||Object.keys(work.results).length||Object.keys(work.taskStates).length||work.resets.length)throw new RequestError('Start with an empty work record.');
  if(new Set(tasks.map(task=>task.id)).size!==tasks.length)throw new RequestError('Duplicate service task.');
  const selected=arrange(tasks.map(item=>{
    const standard=catalog[vehicleId][item.id];
    const custom=item.title && /^custom-[0-9a-f-]{36}$/.test(item.id) && customProcedure(item.id,item.title);
    let procedure=standard||custom;
    if(!procedure)throw new RequestError('A selected task does not apply to this vehicle.');
    if(historical&&procedure.id==='rotate')procedure={...procedure,steps:procedure.steps.map(step=>({...step,id:'historical-rotation',label:'Previously performed rotation'}))};
    return {procedure,reason:item.reason,milestone:item.milestone};
  }));
  const fresh = session.parse({id,vehicleId,revision:0,status:historical?'finished':'draft',version:contentVersion,tasks:selected,work,updatedAt:new Date().toISOString()});
  if(historical){
    for(const {procedure} of selected)if(procedure.action!=='inspect' && procedure.action!=='reset')fresh.work.taskStates[procedure.id]='done';
  }
  validateWork(fresh,fresh.work);
  return db().transaction(async tx=>{
    const [row]=await tx.insert(sessions).values(fresh).onConflictDoNothing().returning();
    if(row){
      if(historical)await updateMileage(tx,vehicleId,work);
      return session.parse(row);
    }
    const [existing]=await tx.select().from(sessions).where(and(eq(sessions.id,id),eq(sessions.vehicleId,vehicleId)));
    if(!existing)throw new RequestError('Reopen the service plan for the selected vehicle.',409);
    return session.parse(existing);
  });
}
function validateWork(existing:Session,work:Work){
  if(existing.vehicleId==='camry' && work.code)throw new RequestError('Maintenance Minder codes apply only to the Honda.');
  if(work.code)parseMinder(work.code);
  const known=new Map(existing.tasks.map(({procedure})=>[procedure.id,procedure]));
  for(const key of [...Object.keys(work.taskStates),...Object.keys(work.reasons)])if(!known.has(key))throw new RequestError('Unknown task.');
  const allowed=existing.vehicleId==='crv'?resettable(work.code,work.taskStates):work.taskStates.reset==='done'?['scheduled']:[];
  if(work.resets.some(value=>!allowed.includes(value)))throw new RequestError('Finish the service for a reminder before recording its reset.');
  const fields=new Map(existing.tasks.flatMap(({procedure})=>procedure.steps.flatMap(step=>step.positions.map(position=>[resultKey(procedure.id,step.id,position),step] as const))));
  for(const [key,value] of Object.entries(work.results)){
    const step=fields.get(key);
    if(!step)throw new RequestError('Unknown inspection location.');
    for(const [metric,reading] of Object.entries(value.readings)){
      const field=step.measures.find(m=>m.id===metric);
      if(!field)throw new RequestError('This measurement does not belong to the selected step.');
      if(reading<field.min||reading>field.max)throw new RequestError(`Enter ${field.label.toLowerCase()} between ${field.min} and ${field.max} ${field.unit}.`);
    }
    if(value.done && value.status!=='gray' && value.status!=='na'){
      const missing=step.measures.filter(field=>field.required&&!Object.hasOwn(value.readings,field.id));
      if(missing.length)throw new RequestError(`Record ${missing.map(field=>field.label).join(', ')} before completing this inspection location.`);
    }
  }
}
type Transaction=Parameters<Parameters<ReturnType<typeof db>['transaction']>[0]>[0];
async function updateMileage(tx:Transaction,id:VehicleId,work:Work){
  if(work.odometer===null)return;
  const [current]=await tx.select().from(vehicles).where(eq(vehicles.id,id)).for('update');
  if(!current.data.asOf || work.date>=current.data.asOf)await tx.update(vehicles).set({data:{...current.data,asOf:work.date,odometer:work.odometer}}).where(eq(vehicles.id,id));
}
export async function saveSession(id:string,vehicleId:VehicleId,revision:number,work:Work,finish:boolean,correct:boolean){
  return db().transaction(async tx=>{
    const [row]=await tx.select().from(sessions).where(and(eq(sessions.id,id),eq(sessions.vehicleId,vehicleId))).for('update');
    if(!row)throw new RequestError('Session not found for this vehicle.',404);
    const current=session.parse(row);
    if(current.status==='finished' && finish && !correct && isDeepStrictEqual(current.work,work))return current;
    if(revision!==current.revision)throw new RequestError('This session changed in another tab. Review the saved version before replacing it.',409);
    if(current.status==='finished' && !correct)throw new RequestError('Open this service record and choose Correct record to make a change.',409);
    validateWork(current,work);
    const spatial=current.tasks.some(t=>t.procedure.steps.some(s=>s.id==='rotation-map'));
    if(work.rotation&&!spatial)throw new RequestError('This session has no wheel map.');
    if(current.work.rotation&&!work.rotation)throw new RequestError('A saved wheel map cannot be removed.');
    if(spatial&&work.rotation){
      const rotation=work.rotation;
      const error=rotationError(rotation);
      if(error)throw new RequestError(error);
      if(current.work.rotation&&!isDeepStrictEqual(current.work.rotation.plan,rotation.plan))throw new RequestError('The tire set and destinations are fixed once a rotation starts.');
      if(!current.work.rotation||finish&&current.status==='draft'&&work.taskStates.rotate==='done'){
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'setup/'+vehicleId}))`);
        const configuration=await getSetup(vehicleId,tx);
        if(!configuration.setup||!current.work.rotation&&!rotationReady(configuration.equipment))throw new RequestError('Save the tire fitment and required support equipment first.');
        const history=await tx.select().from(sessions).where(eq(sessions.vehicleId,vehicleId));
        const expected=makePlan(vehicleId,configuration.setup,history);
        if(!isDeepStrictEqual(expected.tires,rotation.plan.tires)||expected.previous!==rotation.plan.previous||expected.baseline!==rotation.plan.baseline||rotation.plan.vehicle!==vehicleId||
          !current.work.rotation&&!isDeepStrictEqual(expected.setup,rotation.plan.setup))throw new RequestError('The tire set or its last rotation changed. Reopen the rotation to check the starting positions.',409);
      }
      if(current.status==='finished'&&(!isDeepStrictEqual(current.work.rotation,rotation)||work.taskStates.rotate!==current.work.taskStates.rotate))throw new RequestError('Wheel positions are fixed after a rotation is finished.');
    }
    if(spatial&&work.taskStates.rotate==='done'&&(!work.rotation||!rotationComplete(work.rotation)))throw new RequestError('Finish every wheel and final checks before recording the rotation.');
    if((finish||current.status==='finished'&&current.work.odometer!==null)&&work.odometer===null)throw new RequestError('Enter the actual mileage before finishing.');
    if(finish && current.tasks.some(({procedure})=>!work.taskStates[procedure.id] || work.taskStates[procedure.id]==='pending'))throw new RequestError('Mark each task done, deferred, or skipped before finishing.');
    if(finish||current.status==='finished'&&Object.values(current.work.results).some(r=>r.done))for(const {procedure} of current.tasks){
      const state=work.taskStates[procedure.id];
      if(!state||state==='pending')throw new RequestError('A finished session must account for every task.');
      if(state!=='done'&&state!=='skipped')continue;
      const results=procedure.steps.flatMap(step=>step.positions.map(position=>work.results[resultKey(procedure.id,step.id,position)]));
      if(results.some(result=>!result?.done))throw new RequestError(`Record every required step for ${procedure.title} before finishing.`);
      const incomplete=results.some(result=>result&&['gray','na'].includes(result.status));
      if(state==='done'&&procedure.action==='inspect'&&incomplete)throw new RequestError(`Record or explicitly leave inaccessible positions uninspected for ${procedure.title}.`);
      if(state==='skipped'&&(procedure.action!=='inspect'||!incomplete))throw new RequestError('Skipped work must include an explicitly uninspected or inapplicable position. Use Defer for work left for later.');
    }
    if(current.status==='finished')await tx.insert(sessionAudit).values({id,revision,data:current});
    const [updated]=await tx.update(sessions).set({work,revision:revision+1,status:finish?'finished':current.status,updatedAt:new Date().toISOString()}).where(eq(sessions.id,id)).returning();
    if(updated.status==='finished')await updateMileage(tx,vehicleId,work);
    return session.parse(updated);
  });
}
export async function saveVehicle(car:Vehicle){
  return db().transaction(async tx=>{
    const [before]=await tx.select().from(vehicles).where(eq(vehicles.id,car.id)).for('update');
    await tx.update(vehicles).set({data:car}).where(eq(vehicles.id,car.id));
    if(car.odometer!==null && car.asOf && (car.odometer!==before.data.odometer || car.asOf!==before.data.asOf)){
      const id=randomUUID();
      const data=entry.parse({id,vehicleId:car.id,kind:'odometer',title:'Odometer update',date:car.asOf,odometer:car.odometer,
        notes:'',state:'Observed',component:'',position:'',quantity:null,unit:'mi',cents:null,sku:'',vendor:'',link:'',revision:0});
      await tx.insert(entries).values({id,vehicleId:car.id,kind:'odometer',data});
    }
    return car;
  });
}
export async function sessionDetails(id:string,vid:VehicleId){
  const current=await getSession(id,vid);
  const [assets,documents]=await Promise.all([
    db().select().from(media).where(and(eq(media.vehicleId,vid),eq(media.sessionId,id))),
    db().select().from(reports).where(eq(reports.sessionId,id)).orderBy(desc(reports.revision)),
  ]);
  return {session:current,photos:assets.map(row=>row.data),reports:documents.map(row=>({id:row.id,revision:row.revision,createdAt:row.createdAt,...row.options}))};
}
export async function wholeExport(){
  return db().transaction(async tx=>({
    schemaVersion:2,setupRevisions:await tx.select().from(settings), exportedAt:new Date().toISOString(),vehicles:(await tx.select().from(vehicles)).map(row=>row.data),
    sessions:await tx.select().from(sessions),sessionAudit:await tx.select().from(sessionAudit),
    entries:await tx.select().from(entries), stockMovements:await tx.select().from(stockMovements), media:await tx.select().from(media),reports:await tx.select().from(reports),
  }),{isolationLevel:'repeatable read',accessMode:'read only'});
}
export const reportLock=(id:string)=>sql`select pg_advisory_xact_lock(hashtextextended(${id}, 33))`;
