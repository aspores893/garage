// Applies an imported service-history plan (docs/PLANNING-CONTRACTS.md §5) in one transaction.
// Explicit command only (scripts/import-history.ts); nothing here runs implicitly.
import {and,eq,sql} from 'drizzle-orm';
import {catalog,customProcedure} from '../content/catalog';
import {contentVersion} from '../content/sources';
import {stableUuid,type ImportPlan,type PlannedAdministrative,type PlannedEvent,type PlannedService} from '../domain/history-import';
import {localDate,session,work as workSchema,type Session,type TaskSnapshot,type VehicleId} from '../domain/model';
import {arrange} from '../domain/schedule';
import {historicalRotation} from '../domain/execution';
import {wheelPart} from '../domain/wheel-area';
import {componentSnapshot} from './component-history';
import {db} from './db';
import {recordReading,resolveDeferrals} from './planning';
import {historyImports,sessions} from './schema';
import {lockWheelSetup,RequestError,type Transaction} from './store';

export type ImportLine={importKey:string;vehicle:VehicleId;date:string;provider:string;miles:number|null;sessionId?:string;detail?:string};
export type ImportReport={
  dryRun:boolean;sourceId:string;
  created:ImportLine[];unchanged:ImportLine[];changedInSource:ImportLine[];duplicates:ImportLine[];readingsSkipped:ImportLine[];
  administrative:{created:ImportLine[];unchanged:ImportLine[]};
};
class DryRun extends Error {}
const line=(event:PlannedEvent,extra:Partial<ImportLine>={}):ImportLine=>
  ({importKey:event.importKey,vehicle:event.vehicle,date:event.date,provider:event.provider,miles:event.miles,...extra});

/** The finished session an imported visit becomes. Mirrors the historical path in store.ts createSession. */
export function importedSession(event:PlannedService,now=new Date().toISOString()):Session{
  const tasks=arrange(event.tasks.map(({id,title,reason}):TaskSnapshot=>{
    let procedure=title===null?catalog[event.vehicle][id]:customProcedure(id,title);
    if(!procedure)throw new RequestError(`${event.importKey}: ${id} does not apply to this vehicle.`);
    // A historical rotation carries no tire positions (same step identity as a manually recorded rotation).
    if(procedure.id==='rotate')procedure=historicalRotation(procedure);
    return {procedure,reason,milestone:null,mode:'professional'};
  }));
  const ids=tasks.map(task=>task.procedure.id);
  const work=workSchema.parse({date:event.date,odometer:event.miles,performedBy:event.performedBy,provider:event.provider,stage:'work',
    taskStates:Object.fromEntries(ids.map(id=>[id,'done'])),taskEvidence:Object.fromEntries(ids.map(id=>[id,'import'])),
    provenance:event.provenance,...ids.includes('rotate')&&{rotationLoggedAt:now},
    // Toyota's reminder has one scheduled reset. A Honda reset never says which Minder items were done (§2).
    resets:event.vehicle==='camry'&&ids.includes('reset')?['scheduled']:[]});
  return session.parse({id:event.sessionId,vehicleId:event.vehicle,version:contentVersion,revision:0,status:'finished',tasks,work,updatedAt:now});
}

async function applyService(tx:Transaction,event:PlannedService,report:ImportReport){
  const [prior]=await tx.select().from(historyImports).where(eq(historyImports.importKey,event.importKey));
  if(prior){
    if(prior.sourceHash===event.hash)report.unchanged.push(line(event,{sessionId:prior.sessionId??undefined}));
    else report.changedInSource.push(line(event,{sessionId:prior.sessionId??undefined,detail:'The source record changed since it was imported. Not applied.'}));
    return;
  }
  // A record the owner entered for the same day is probably the same visit: report it and leave both alone.
  const sameDay=(await tx.select().from(sessions).where(and(eq(sessions.vehicleId,event.vehicle),eq(sessions.status,'finished'),
    sql`${sessions.work}->>'date'=${event.date}`))).map(row=>session.parse(row)).filter(row=>!row.work.provenance);
  if(sameDay.length){
    report.duplicates.push(line(event,{sessionId:sameDay[0].id,detail:`Possible duplicate of an existing record on ${event.date}. Skipped.`}));
    return;
  }
  const fresh=importedSession(event);
  const rotation=fresh.tasks.some(task=>task.procedure.id==='rotate');
  const area=fresh.tasks.some(task=>task.procedure.steps.some(step=>wheelPart(step.id)));
  if(rotation||area)await lockWheelSetup(tx,event.vehicle);
  if(area){
    fresh.work.componentInstances=await componentSnapshot(tx,event.vehicle,fresh.tasks,event.date);
    fresh.work.wheelAccess='grounded';
  }
  await tx.insert(sessions).values(fresh);
  await tx.insert(historyImports).values({importKey:event.importKey,vehicleId:event.vehicle,sourceId:event.provenance.sourceId,kind:'service',
    eventDate:event.date,miles:event.miles,provider:event.provider,descriptions:event.descriptions,sessionId:fresh.id,sourceHash:event.hash});
  report.created.push(line(event,{sessionId:fresh.id}));
  if(event.miles!==null){
    try{
      await recordReading(tx,event.vehicle,{id:stableUuid('history-import-reading/'+event.importKey),observedOn:event.date,miles:event.miles,source:'import',sessionId:fresh.id,note:'Imported service history'});
    }catch(cause){
      // recordReading refuses before writing, so the transaction stays usable.
      if(!(cause instanceof RequestError)||cause.status!==409)throw cause;
      report.readingsSkipped.push(line(event,{sessionId:fresh.id,detail:cause.message}));
    }
  }
  await resolveDeferrals(tx,event.vehicle,fresh.id,fresh.work);
}

async function applyAdministrative(tx:Transaction,event:PlannedAdministrative,report:ImportReport,sourceId:string){
  const [prior]=await tx.select().from(historyImports).where(eq(historyImports.importKey,event.importKey));
  if(prior){
    if(prior.sourceHash===event.hash)report.administrative.unchanged.push(line(event));
    else report.changedInSource.push(line(event,{detail:'The source record changed since it was imported. Not applied.'}));
    return;
  }
  await tx.insert(historyImports).values({importKey:event.importKey,vehicleId:event.vehicle,sourceId,kind:'administrative',eventDate:event.date,
    miles:event.miles,provider:event.provider,descriptions:event.descriptions,sessionId:null,sourceHash:event.hash});
  report.administrative.created.push(line(event));
}

/** Apply a plan in one transaction. A dry run performs every check and write, then rolls back. */
export async function runImport(plan:ImportPlan,{dryRun=false}:{dryRun?:boolean}={}):Promise<ImportReport>{
  if(plan.errors.length)throw new RequestError(`The history file has errors:\n${plan.errors.join('\n')}`);
  const today=localDate();
  const late=plan.events.find(event=>event.date>today);
  if(late)throw new RequestError(`${late.importKey}: dated in the future.`);
  const report:ImportReport={dryRun,sourceId:plan.sourceId,created:[],unchanged:[],changedInSource:[],duplicates:[],readingsSkipped:[],
    administrative:{created:[],unchanged:[]}};
  try{
    await db().transaction(async tx=>{
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext('history-import'))`);
      for(const event of plan.events){
        if(event.kind==='service')await applyService(tx,event,report);
        else await applyAdministrative(tx,event,report,plan.sourceId);
      }
      if(dryRun)throw new DryRun();
    });
  }catch(cause){
    if(!(cause instanceof DryRun))throw cause;
  }
  return report;
}
