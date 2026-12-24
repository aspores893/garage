import {jobLabel,lowerFirst} from '../domain/job-names';
import {stockKey,stockName} from '../domain/stock';
import {supplyType} from '../domain/supplies';
import {jobSupplies} from '../domain/preparation';
import { randomUUID } from 'node:crypto';
import { and,desc,eq,ne,or,sql } from 'drizzle-orm';
import { z } from 'zod';
import { catalog, customProcedure } from '../content/catalog';
import { contentVersion } from '../content/sources';
import { entry, executionMode, localDate, resultKey, session, vehicleId, type Procedure, type Session, type Vehicle, type VehicleId, type Work, type WorkStage } from '../domain/model';
import { arrange,parseMinder,planHonda,planToyota,resettable } from '../domain/schedule';
import { db } from './db';
import { removeFiles } from './media';
import {isDeepStrictEqual} from 'node:util';
import {getSetup} from './setup';
import {blankSetup,makePlan,rotationComplete,rotationError,rotationPlan} from '../domain/rotation';
import {applicablePressures,cornerAt,fillPressureTargets,tireCondition,tireStep} from '../domain/tire-inspection';
import {decisionFor} from '../domain/job-decisions';
import {incompleteInspection,markableDone} from '../domain/walkthrough';
import {wheelDemoEnabled} from './wheel-demo';
import {settings} from './schema';
import {wheelPart,wheelResultError} from '../domain/wheel-area';
import {componentSnapshot,replacements,wheelObservationDate} from './component-history';
import { deferrals, entries, historyImports, media, productDocuments, minderObservations, odometerReadings, readingMedia, reports, sessionAudit, sessions, stockMovements, vehicles } from './schema';
import {historicalRotation,missingRecordFields,modeEvidence,needsStepResults,recordEvidence,recordValueError,taskMode} from '../domain/execution';
import {availableNeeds,planningOverview,recordReading,refreshOdometerCache,resolveDeferrals,syncSessionReading} from './planning';

export class RequestError extends Error {
  /** details are added to the JSON error body, e.g. {conflict} for an out-of-order odometer reading. */
  constructor(message:string,readonly status=400,readonly details?:Record<string,unknown>){super(message);}
}
export async function getVehicle(id:VehicleId){
  const [row]=await db().select().from(vehicles).where(eq(vehicles.id,id));
  if(!row)throw new RequestError('Vehicle not found.',404);
  return row.data;
}
export async function getSession(id:string,vehicleId:VehicleId){
  const [row]=await db().select().from(sessions).where(and(eq(sessions.vehicleId,vehicleId),eq(sessions.id,id)));
  if(!row||row.work.removedAt)throw new RequestError('Service not found for this vehicle.',404);
  return session.parse(row);
}
export const vehicleEntries=(id:VehicleId)=>or(eq(entries.vehicleId,id),
  and(eq(entries.kind,'inventory'),or(sql`${entries.data}->'purchase'->>'scope' in ('shared','unassigned')`,sql`${entries.data}->>'shared' = 'true'`)));
export async function getOverview(id:VehicleId){
  const [[car],rows,records,configuration]=await Promise.all([
    db().select().from(vehicles).where(eq(vehicles.id,id)),
    db().select().from(sessions).where(eq(sessions.vehicleId,id)).orderBy(desc(sessions.updatedAt)),
    db().select().from(entries).where(vehicleEntries(id)),
    getSetup(id),
  ]);
  return {vehicle:car.data,sessions:rows.filter(row=>!row.work.removedAt).map(row=>session.parse(row)),
    removedServices:rows.filter(row=>row.work.removedAt).map(({id,revision,work,tasks})=>({id,revision,date:work.date,title:tasks.map(t=>jobLabel(t.procedure)).join(', ')})), entries:records.map(row=>entry.parse(row.data)),wheelDemo:wheelDemoEnabled(),...configuration,
    ...await planningOverview(id)};
}
export async function getFleet(){
  const [cars,work,records]=await Promise.all([
    db().select().from(vehicles),
    db().select().from(sessions),
    db().select({vehicleId:entries.vehicleId,kind:entries.kind,data:entries.data}).from(entries).where(eq(entries.kind,'issue')),
  ]);
  return Promise.all(cars.map(async({id,data})=>{
    const vid=vehicleId.parse(id);
    const history=work.filter(row=>row.vehicleId===id&&!row.work.removedAt).map(row=>session.parse(row));
    // Field names stay compatible with the dashboard: due = due + overdue, historyNeeded = status unknown.
    const counts=async()=>{
      const result=await availableNeeds(vid);
      if(result)return {due:result.counts.due+result.counts.overdue,historyNeeded:result.counts.unknown,
        checkIn:result.blockers.some(blocker=>['enter-odometer','stale-odometer','enter-minder-code','minder-stale'].includes(blocker.kind))};
      const plan=vid==='camry'?planToyota(data,history,localDate()):planHonda(data,history,localDate());
      return {due:plan.filter(row=>row.status==='Due'||row.status==='Overdue').length,historyNeeded:plan.filter(row=>row.status==='History needed').length,checkIn:data.odometer===null};
    };
    return {
    id:vid,miles:data.odometer,
    drafts:history.filter(row=>row.status==='draft').length,
    findings:records.filter(row=>row.vehicleId===id&&entry.parse(row.data).state!=='Resolved').length,
    ...await counts(),
  };}));
}
export const createTask=z.object({id:z.string().min(1).max(100),title:z.string().trim().min(1).max(160).optional(),reason:z.string().max(1000),milestone:z.number().int().positive().nullable(),
  mode:executionMode.optional(),requirementKey:z.string().max(200).nullable().optional()});
export async function createSession(id:string,vehicleId:VehicleId,tasks:z.infer<typeof createTask>[],work:Work,historical:boolean){
  if(work.stockUsed?.length||Object.keys(work.jobDecisions??{}).length||work.rotation||work.inspectionSet||work.componentInstances||work.tireMoveSet||work.rotationLoggedAt||Object.keys(work.results).length||Object.keys(work.taskStates).length||work.resets.length||
    Object.keys(work.taskEvidence).length||!historical&&Object.keys(work.recordFields).length)throw new RequestError('Start with an empty work record.');
  if(work.removedAt)throw new RequestError('Start with an empty work record.');
  if(work.provenance)throw new RequestError('Imported history can’t be added here.');
  if(historical&&work.stage!=='work')throw new RequestError('A completed service record cannot be a plan.');
  if(historical&&work.date>localDate())throw new RequestError(futureService);
  if(new Set(tasks.map(task=>task.id)).size!==tasks.length)throw new RequestError('This job is already on the visit.');
  const selected=arrange(tasks.map(item=>{
    const standard=catalog[vehicleId][item.id];
    const custom=item.title && /^custom-[0-9a-f-]{36}$/.test(item.id) && customProcedure(item.id,item.title);
    let procedure=standard||custom;
    if(!procedure)throw new RequestError('A selected task does not apply to this vehicle.');
    if(historical&&procedure.id==='rotate')procedure=historicalRotation(procedure);
    return {procedure,reason:item.reason,milestone:item.milestone,...item.mode&&{mode:item.mode},...item.requirementKey!==undefined&&{requirementKey:item.requirementKey}};
  }));
  const hasArea=selected.some(row=>row.procedure.steps.some(step=>wheelPart(step.id)));
  const logsRotation=historical&&selected.some(({procedure})=>procedure.id==='rotate');
  if(work.tireMove&&!logsRotation)throw new RequestError('Tire moves can only be recorded with a historical rotation.');
  if(work.wheelAccess==='shop-report'&&(!hasArea||historical||!work.wheelReport||!['Dealership','Independent shop'].includes(work.performedBy)))
    throw new RequestError('Enter the shop name or invoice number.');
  if(work.wheelReport&&work.wheelAccess!=='shop-report')throw new RequestError('A report reference belongs to a shop inspection.');
  const fresh = session.parse({id,vehicleId,revision:0,status:historical?'finished':'draft',version:contentVersion,tasks:selected,work,updatedAt:new Date().toISOString()});
  if(historical){
    // A record of work done elsewhere credits every operation, inspections included, as performed. Results stay
    // absent (not inspected / not documented): the record never establishes a condition.
    for(const {procedure} of selected)if(procedure.action!=='reset'){
      fresh.work.taskStates[procedure.id]='done';
      fresh.work.taskEvidence[procedure.id]=recordEvidence(work);
    }
    for(const {procedure} of selected)requireRecordFields(procedure,fresh.work);
  }
  validateWork(fresh,fresh.work);
  return db().transaction(async tx=>{
    // One service in progress per vehicle. A transcribed shop wheel report is a record being entered, not a service in
    // progress, so it neither blocks nor is blocked. A retried create (same id) returns the existing draft below.
    if(!historical&&work.wheelAccess!=='shop-report'){
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'drafts/'+vehicleId}))`);
      const [open]=await tx.select({id:sessions.id}).from(sessions).where(and(eq(sessions.vehicleId,vehicleId),eq(sessions.status,'draft'),
        ne(sessions.id,id),sql`coalesce(${sessions.work}->>'wheelAccess','') <> 'shop-report'`)).limit(1);
      if(open)throw new RequestError('This car already has a job in progress. Finish or cancel it first.',409,{draftId:open.id});
    }
    const hasTires=selected.some(({procedure})=>procedure.steps.some(step=>step.id===tireStep));
    if(logsRotation||hasTires||hasArea)await lockWheelSetup(tx,vehicleId);
    if(hasTires||work.tireMove){
      const setup=await currentTireSet(tx,vehicleId);
      if(work.tireMove){
        if(setup.installedDate&&work.date<setup.installedDate)throw new RequestError('This rotation is dated before the current tires were installed.');
        fresh.work.tireMoveSet=setup.setId;
      }
      if(hasTires&&setup.installedDate&&work.date<setup.installedDate)
        throw new RequestError('This inspection is dated before the current tires were installed. Leave out the tire inspection to record other wheel parts on that date.');
      if(hasTires)fresh.work.inspectionSet=await inspectionSnapshot(tx,vehicleId,setup,work.date);
    }
    if(logsRotation)fresh.work.rotationLoggedAt=new Date().toISOString();
    // A guided rotation follows the current tire set; the first one creates it (size and fitment are assumed, owner
    // decision 2026-12-03), so a car with nothing entered still gets its pattern.
    if(!historical&&selected.some(({procedure})=>procedure.id==='rotate')){
      if(!logsRotation&&!hasTires&&!hasArea)await lockWheelSetup(tx,vehicleId);
      await currentTireSet(tx,vehicleId);
    }
    if(hasArea){
      fresh.work.componentInstances=await componentSnapshot(tx,vehicleId,selected,work.date);
      fresh.work.wheelAccess=work.wheelAccess??'grounded';
    }
    const [row]=await tx.insert(sessions).values(fresh).onConflictDoNothing().returning();
    if(row){
      if(historical){
        await syncSessionReading(tx,vehicleId,id,fresh.work,'record');
        await resolveDeferrals(tx,vehicleId,id,fresh.work);
      }
      return session.parse(row);
    }
    const [existing]=await tx.select().from(sessions).where(and(eq(sessions.id,id),eq(sessions.vehicleId,vehicleId)));
    if(!existing)throw new RequestError('Reopen the service plan for the selected vehicle.',409);
    return session.parse(existing);
  });
}
function requireRecordFields(procedure:Procedure,work:Work){
  const missing=missingRecordFields(procedure,work);
  if(missing.length)throw new RequestError(`${jobLabel(procedure)}: enter ${missing.map(field=>field.label).join(', ')}.`);
}
function validateWork(existing:Session,work:Work){
  if(existing.vehicleId==='camry' && work.code)throw new RequestError('Maintenance Minder codes apply only to the Honda.');
  if(work.code)parseMinder(work.code);
  const known=new Map(existing.tasks.map(({procedure})=>[procedure.id,procedure]));
  for(const key of [...Object.keys(work.taskStates),...Object.keys(work.reasons),...Object.keys(work.jobNotes??{})])if(!known.has(key))throw new RequestError('Unknown task.');
  for(const id of Object.keys(work.jobDecisions??{})){
    if(!known.has(id)||!decisionFor(work,id))throw new RequestError('Review the job outcome before saving.');
  }
  const allowed=existing.vehicleId==='crv'?resettable(work.code,work.taskStates):work.taskStates.reset==='done'?['scheduled']:[];
  if(work.resets.some(value=>!allowed.includes(value)))throw new RequestError('Finish the work for this reminder before you reset it.');
  const fields=new Map(existing.tasks.flatMap(({procedure})=>procedure.steps.flatMap(step=>step.positions.map(position=>[resultKey(procedure.id,step.id,position),{step,position}] as const))));
  for(const task of existing.tasks){
    const item=task.procedure;
    const state=work.taskStates[item.id];
    if(!needsStepResults(task,work)||!item.steps.some(step=>step.id===tireStep||wheelPart(step.id))||(state!=='done'&&state!=='skipped'))continue;
    const checks=item.steps.flatMap(step=>step.positions.map(position=>({step,result:work.results[resultKey(item.id,step.id,position)]})));
    if(checks.some(({result})=>!result?.done)||checks.some(({step,result})=>incompleteInspection(step,result))!==(state==='skipped'))
      throw new RequestError(item.id==='tires'?'Save every corner before finishing. Checks you skip count as not inspected.':'Save every position before finishing. Checks you skip count as not inspected.');
  }
  // Record-only and shop evidence (procedure.record): known fields of a task in this session, each value of its kind.
  for(const [taskId,values] of Object.entries(work.recordFields)){
    const procedure=known.get(taskId);
    if(!procedure)throw new RequestError('Unknown task.');
    for(const [fieldId,value] of Object.entries(values)){
      const field=procedure.record?.find(row=>row.id===fieldId);
      if(!field)throw new RequestError(`This value does not belong to ${lowerFirst(jobLabel(procedure))}.`);
      const error=recordValueError(field,value);
      if(error)throw new RequestError(error);
    }
  }
  for(const [key,value] of Object.entries(work.results)){
    const fieldAt=fields.get(key);
    if(!fieldAt)throw new RequestError('Unknown inspection location.');
    const {step,position}=fieldAt;
    for(const [metric,reading] of Object.entries(value.readings)){
      const field=step.measures.find(m=>m.id===metric);
      if(!field)throw new RequestError('This measurement does not belong to the selected step.');
      if(reading<field.min||reading>field.max)throw new RequestError(`Enter ${field.label.toLowerCase()} between ${field.min} and ${field.max} ${field.unit}.`);
    }
    if(step.id===tireStep){
      if(!work.inspectionSet)throw new RequestError('The tire set is missing from this inspection.');
      // The inner sidewall can be recorded: with the wheel off for a rotation the owner sees it (owner, 2026-12-14: no shop-only parts).
      const target=(cornerAt(position)?.endsWith('F')?work.inspectionSet.frontPsi:work.inspectionSet.rearPsi);
      if(value.status!==tireCondition(existing.vehicleId,value,target))throw new RequestError('The tire condition doesn’t match what you recorded. Check your entries.');
      if(value.readings.after!==undefined&&value.readings.psi===undefined)throw new RequestError('Enter the cold pressure before the adjusted one.');
    }else if(value.tireCoverage)throw new RequestError('Tire coverage belongs to a grounded tire inspection.');
    const wheelError=wheelResultError(existing.vehicleId,step,position,value,work.wheelAccess??'grounded');
    if(wheelError)throw new RequestError(wheelError);
    if(!wheelPart(step.id)&&value.done && value.status!=='gray' && value.status!=='na'){
      const missing=step.measures.filter(field=>field.required&&!Object.hasOwn(value.readings,field.id));
      if(missing.length)throw new RequestError(`Enter ${missing.map(field=>field.label.toLowerCase()).join(', ')} before saving this position.`);
    }
  }
}
export type Transaction=Parameters<Parameters<ReturnType<typeof db>['transaction']>[0]>[0];
export async function lockWheelSetup(tx:Transaction,id:VehicleId){
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'setup/'+id}))`);
}
export async function currentTireSet(tx:Transaction,id:VehicleId){
  const {setup}=await getSetup(id,tx);
  if(setup)return setup;
  const initial=blankSetup();
  await tx.insert(settings).values({scope:id,revision:1,data:initial});
  return initial;
}
export async function inspectionSnapshot(tx:Transaction,id:VehicleId,setup:NonNullable<Awaited<ReturnType<typeof getSetup>>['setup']>,date:string){
  const history=await tx.select().from(sessions).where(eq(sessions.vehicleId,id));
  const {tires,previous,baseline}=makePlan(id,setup,history.filter(row=>!row.work.removedAt),await replacements(tx,id,date),date);
  return {setId:setup.setId,...applicablePressures(setup),tires,previous,...baseline&&{baseline}};
}
const futureService='A finished service can’t be dated in the future.';
/** Planned job stages: forward plan -> prepare -> work, and back from prepare to plan. */
const stageMoves:Record<WorkStage,WorkStage[]>={plan:['plan','prepare','work'],prepare:['plan','prepare','work'],work:['work']};
/** The work as the client sent it, before the server assigned task evidence and the rotation logging time. */
const withoutEvidence=(work:Work)=>({...work,taskEvidence:undefined,rotationLoggedAt:undefined});
/** Toyota's maintenance reminder has one scheduled reset: a done reset task on a finished Camry record is that reset
 *  (as in the history import). A Honda reset never says which Minder items were done, so nothing is inferred there. */
function withScheduledReset(vehicleId:VehicleId,work:Work):Work{
  if(vehicleId!=='camry'||work.taskStates.reset!=='done'||work.resets.includes('scheduled'))return work;
  return {...work,resets:[...work.resets,'scheduled']};
}
// The service and its stock delta commit together. Corrections compare with the last finished
// snapshot, never a draft. Lock in ID order when two services draw on the same items.
async function reconcileStock(tx:Transaction,current:Session,work:Work){
  const before=current.status==='finished'?current.work.stockUsed??[]:[];
  const after=work.stockUsed??[];
  const slots=new Set<string>();
  for(const item of after){
    const slot=item.task+'/'+item.key;
    if(slots.has(slot)||!current.tasks.some(t=>t.procedure.id===item.task)||!jobSupplies(item.task).includes(item.key)||
        work.taskStates[item.task]!=='done')throw new RequestError('Check the parts and fluids used for this job.');
    slots.add(slot);
    if(item.quantity===null||item.quantity<.000001||supplyType(item.key)==='Part'&&!Number.isInteger(item.quantity))throw new RequestError('Enter the quantity used for '+item.name+'.');
  }
  for(const id of [...new Set([...before,...after].map(i=>i.inventoryId))].sort()){
    const old=before.filter(i=>i.inventoryId===id),next=after.filter(i=>i.inventoryId===id);
    if(isDeepStrictEqual(old,next))continue;
    const [row]=await tx.select().from(entries).where(eq(entries.id,id)).for('update');
    if(!row||row.kind!=='inventory'||row.data.quantity===null||
      old.some(i=>i.unit!==row.data.unit)||next.some(i=>stockKey(row.data,current.vehicleId)!==i.key||i.name!==stockName(row.data)||i.unit!==row.data.unit))
      throw new RequestError('Stock changed. Review the parts and fluids used.',409);
    const total=(items:typeof old)=>items.reduce((n,i)=>n+Math.round(i.quantity!*1e6),0);
    const delta=total(next)-total(old);
    if(!delta)continue;
    const quantity=(Math.round(row.data.quantity*1e6)-delta)/1e6;
    if(quantity<0)throw new RequestError('Not enough '+row.data.title+' in stock. Check the quantity used.',409);
    const data=entry.parse({...row.data,quantity,revision:row.revision+1,
      ...row.data.state==='Fluid'&&!row.data.purchase&&!row.data.capacity&&row.data.quantity>0&&{capacity:row.data.quantity}});
    await tx.update(entries).set({data,revision:data.revision}).where(eq(entries.id,id));
    // This ledger accepts withdrawals only. The audited prior service preserves returned quantities.
    if(delta>0)await tx.insert(stockMovements).values({id:randomUUID(),inventoryId:id,vehicleId:current.vehicleId,amount:String(delta/1e6)});
  }
}

export async function saveSession(id:string,vehicleId:VehicleId,revision:number,work:Work,finish:boolean,correct:boolean){
  return db().transaction(async tx=>{
    // NO KEY UPDATE: a save never changes the key, so the KEY SHARE that a foreign-key check (a deferral resolved by this
    // session, a linked deferral) takes on this row does not wait for it. That keeps resolveDeferrals, which holds the
    // deferral lock while pointing a deferral at another session, from deadlocking with a save of that session.
    const [row]=await tx.select().from(sessions).where(and(eq(sessions.id,id),eq(sessions.vehicleId,vehicleId))).for('no key update');
    if(!row||row.work.removedAt)throw new RequestError('Service not found for this vehicle.',404);
    const current=session.parse(row);
    if(work.removedAt)throw new RequestError("Remove a service from History.");
    // A retried finish carries the work as sent, before the server assigned task evidence.
    if(current.status==='finished' && finish && !correct && isDeepStrictEqual(withoutEvidence(current.work),withoutEvidence(withScheduledReset(vehicleId,work))))return current;
    if(revision!==current.revision)throw new RequestError('This service changed in another tab. Review the saved version before replacing it.',409);
    if(current.status==='finished' && !correct)throw new RequestError('Open this service record and choose Edit service record to make a change.',409);
    if(!isDeepStrictEqual(current.work.taskEvidence,work.taskEvidence))throw new RequestError('This can’t be changed here.');
    if(!isDeepStrictEqual(current.work.provenance,work.provenance))throw new RequestError('Imported history can’t be changed.');
    if(!stageMoves[current.work.stage].includes(work.stage))throw new RequestError(current.status==='finished'?'A completed record stays in the work stage.':
      'Move the plan forward through preparation, or back from preparation to planning.');
    if(finish&&work.stage!=='work')throw new RequestError('Start the work before finishing.');
    // Future-dated work never satisfies anything, so it cannot be finished or corrected into a record.
    if((finish||current.status==='finished')&&work.date>localDate())throw new RequestError(futureService);
    if(work.stage!=='work'&&Object.values(work.taskStates).some(state=>state==='done'||state==='skipped'))
      throw new RequestError('Start the work before marking jobs done.');
    if(!isDeepStrictEqual(current.work.inspectionSet,work.inspectionSet)){
      const allowed=current.status==='draft'&&fillPressureTargets(current.work.inspectionSet,(await getSetup(vehicleId,tx)).setup);
      if(!isDeepStrictEqual(allowed,work.inspectionSet))throw new RequestError('The starting tire set is fixed for this inspection.');
    }
    if(!isDeepStrictEqual(current.work.componentInstances,work.componentInstances)||current.work.wheelAccess!==work.wheelAccess||
      current.work.wheelReport!==work.wheelReport||!isDeepStrictEqual(current.work.tireMove,work.tireMove)||
      current.work.tireMoveSet!==work.tireMoveSet||current.work.rotationLoggedAt!==work.rotationLoggedAt)
      throw new RequestError('These wheel details can’t be changed on this record.');
    if(work.wheelAccess==='shop-report'&&work.performedBy!==current.work.performedBy)
      throw new RequestError('The shop can’t be changed on this inspection.');
    if(current.status==='finished'&&(current.work.rotationLoggedAt||current.work.componentInstances)&&work.date!==current.work.date)
      throw new RequestError('The date is fixed for completed wheel records.');
    validateWork(current,work);
    // Only a guided draft can change the tire map. Historical and shop entries keep their own evidence rules.
    const guidedRotation=current.tasks.some(task=>task.procedure.id==='rotate'&&taskMode(task)==='guided');
    if(!isDeepStrictEqual(current.work.rotation,work.rotation)){
      if(current.status!=='draft'||!guidedRotation)throw new RequestError('Tire moves are recorded during a guided rotation.');
      if(work.rotation){
        await lockWheelSetup(tx,vehicleId);
        const {setup}=await getSetup(vehicleId,tx);
        const history=await tx.select().from(sessions).where(eq(sessions.vehicleId,vehicleId));
        const plan=setup&&makePlan(vehicleId,setup,history.filter(row=>!row.work.removedAt),await replacements(tx,vehicleId,work.date),work.date);
        // New pressures, or when the same tires went on, do not change an established rotation route.
        const original=current.work.rotation?.plan;
        if(plan&&original&&isDeepStrictEqual(original,work.rotation.plan)){
          const {frontPsi,rearPsi,pressureSource,pressureReference,installedDate,installedMiles}=original.setup;
          plan.setup={...plan.setup,frontPsi,rearPsi,pressureSource,pressureReference,installedDate,installedMiles};
          if(pressureReference===undefined)delete plan.setup.pressureReference;
          if(pressureSource===undefined)delete plan.setup.pressureSource;
        }
        if(!plan||!isDeepStrictEqual(rotationPlan.parse(plan),work.rotation.plan))throw new RequestError('Tire positions changed. Reload the rotation plan.',409);
        const error=rotationError(work.rotation);
        if(error)throw new RequestError(error);
      }
    }
    if(current.status==='draft'&&guidedRotation&&work.taskStates.rotate==='done'&&(!work.rotation||!rotationComplete(work.rotation)))
      throw new RequestError('Confirm installation, lowering, wheel torque and the tire pressure monitoring step before completing the rotation.');
    // Finishing a rotation resets tire identity (src/domain/rotation.ts), so on a finished record its outcome stays fixed,
    // whatever the mode; a missed rotation is recorded as its own service.
    const rotates=current.tasks.some(({procedure})=>procedure.id==='rotate');
    if(rotates&&current.status==='finished'&&work.taskStates.rotate!==current.work.taskStates.rotate)throw new RequestError('Wheel positions can’t change after a rotation is finished.');
    // A rotation finished as done (recorded or from a shop) is logged like a historical one: the date is then fixed and
    // the logging time orders it against same-day tire replacements.
    const logsRotation=rotates&&finish&&current.status==='draft'&&work.taskStates.rotate==='done';
    if(logsRotation){
      await lockWheelSetup(tx,vehicleId);
      work={...work,rotationLoggedAt:new Date().toISOString()};
    }
    const tireResults=(value:Work)=>Object.fromEntries(Object.entries(value.results).filter(([key])=>key.startsWith('tires/'+tireStep+'/')));
    const areaResults=(value:Work)=>Object.fromEntries(Object.entries(value.results).filter(([key])=>wheelPart(key.split('/')[1])));
    const changedArea=!isDeepStrictEqual(areaResults(current.work),areaResults(work));
    if(current.status==='finished'){
      // A correction uses the recorded tire and component snapshots. It cannot change which steps were completed.
      const completed=(value:Work)=>Object.entries({...tireResults(value),...areaResults(value)})
        .filter(([,result])=>result.done).map(([key])=>key).sort();
      if(!isDeepStrictEqual(completed(current.work),completed(work)))
        throw new RequestError('The completed tire and wheel steps can’t be changed.');
    }
    if(work.componentInstances&&current.status==='draft'&&(changedArea||finish&&current.tasks.some(({procedure})=>
      procedure.steps.some(step=>wheelPart(step.id))&&work.taskStates[procedure.id]!=='deferred'))){
      await lockWheelSetup(tx,vehicleId);
      const currentComponents=await componentSnapshot(tx,vehicleId,current.tasks,wheelObservationDate(work));
      if(!isDeepStrictEqual(currentComponents,work.componentInstances))throw new RequestError('A part was replaced after this inspection started. Defer this job and start a new inspection.',409);
    }
    if(work.inspectionSet&&current.status==='draft'&&
      (!isDeepStrictEqual(tireResults(current.work),tireResults(work))||finish&&work.taskStates.tires!=='deferred')){
      await lockWheelSetup(tx,vehicleId);
      const {setup}=await getSetup(vehicleId,tx);
      const latest=setup&&await inspectionSnapshot(tx,vehicleId,setup,wheelObservationDate(work));
      if(!latest||latest.setId!==work.inspectionSet.setId||!isDeepStrictEqual(latest.tires,work.inspectionSet.tires))throw new RequestError('The tires moved after this inspection started. Defer this job and start a new inspection.',409);
    }
    if((finish||current.status==='finished'&&current.work.odometer!==null)&&work.odometer===null)throw new RequestError('Enter the odometer reading before finishing.');
    // Every task of a finished record stays done, deferred or skipped, on finish and on every correction (recorded and
    // imported records included). The one exception is a task an older record never stated (a reset on a historical
    // record): a correction may leave it unstated, never clear a state.
    if(finish||current.status==='finished')for(const {procedure} of current.tasks){
      const state=work.taskStates[procedure.id];
      if(state==='done'||state==='deferred'||state==='skipped')continue;
      if(!finish&&state===undefined&&current.work.taskStates[procedure.id]===undefined)continue;
      throw new RequestError(finish?'Mark each job done, deferred or skipped before finishing.':'Each job on a finished record has to be done, deferred or skipped.');
    }
    if(finish&&work.jobDecisions&&current.tasks.some(({procedure})=>!decisionFor(work,procedure.id)))
      throw new RequestError('Choose an outcome for each job before finishing.');
    const partlyGuided=new Set<string>();
    if(finish||current.status==='finished'&&Object.values(current.work.results).some(r=>r.done))for(const task of current.tasks){
      const {procedure}=task;
      const state=work.taskStates[procedure.id];
      if(state!=='done'&&state!=='skipped')continue;
      if(!needsStepResults(task,work)){
        if(state==='skipped')throw new RequestError(`Mark ${lowerFirst(jobLabel(procedure))} done or deferred.`);
        requireRecordFields(procedure,work);
        continue;
      }
      const results=procedure.steps.flatMap(step=>step.positions.map(position=>({step,result:work.results[resultKey(procedure.id,step.id,position)]})));
      if(results.some(({result})=>!result?.done)){
        // A guided rotation has independent evidence for every physical stage, even if reference screens were skipped.
        if(state==='done'&&procedure.id==='rotate'&&work.rotation&&rotationComplete(work.rotation)&&
          !results.some(({step})=>step.measures.some(metric=>metric.required)))continue;
        if(state==='done'&&markableDone(procedure)){partlyGuided.add(procedure.id);requireRecordFields(procedure,work);continue;}
        throw new RequestError(`Complete the required steps of ${lowerFirst(jobLabel(procedure))} first.`);
      }
      const incomplete=results.some(({step,result})=>result&&incompleteInspection(step,result));
      if(state==='done'&&procedure.action==='inspect'&&incomplete)throw new RequestError(`For ${lowerFirst(jobLabel(procedure))}, record each position or mark the ones you couldn’t reach as not inspected.`);
      if(state==='skipped'&&(procedure.action!=='inspect'||!incomplete))throw new RequestError('To skip this, mark at least one position as not inspected or not applicable. To do it later, use Defer.');
    }
    if(finish||current.status==='finished')work={...withScheduledReset(vehicleId,work),taskEvidence:evidenceFor(current,work,partlyGuided)};
    if(finish||current.status==='finished')await reconcileStock(tx,current,work);
    if(current.status==='finished')await tx.insert(sessionAudit).values({id,revision,data:current});
    const [updated]=await tx.update(sessions).set({work,revision:revision+1,status:finish?'finished':current.status,updatedAt:new Date().toISOString()}).where(eq(sessions.id,id)).returning();
    if(updated.status==='finished'){
      // A correction that leaves the date and mileage alone keeps the reading history as it is, including an owner
      // correction that superseded this record's reading.
      if(current.status==='draft'||work.date!==current.work.date||work.odometer!==current.work.odometer)
        await syncSessionReading(tx,vehicleId,id,work,current.status==='draft'?'session':'record');
      await resolveDeferrals(tx,vehicleId,id,work);
      if(finish&&current.status==='draft'&&work.odometer!==null){
        await tx.update(media).set({data:sql`jsonb_set(${media.data}, '{odometer}', to_jsonb(${work.odometer}::integer))`})
          .where(and(eq(media.sessionId,id),sql`${media.data}->>'date'=${work.date}`,
            sql`${media.data}->>'odometer' is null`,sql`${media.data}->'evidence' is not null`));
      }
    }
    return session.parse(updated);
  });
}
/** Task evidence is server-controlled: a live session's done tasks take their mode's evidence; work newly marked
 *  done while correcting a finished record is a record; existing evidence is kept. A professional-mode task is the
 *  shop's work even in a session the owner performed (a mixed visit has one session-level performer). */
function evidenceFor(current:Session,work:Work,partlyGuided:Set<string>){
  const evidence:Work['taskEvidence']={};
  for(const task of current.tasks){
    const id=task.procedure.id,mode=taskMode(task);
    if(work.taskStates[id]!=='done')continue;
    // Marked done with guided steps left unsaved: filed as recorded, so it implies no observed condition.
    evidence[id]=current.work.taskEvidence[id]??(partlyGuided.has(id)?'recorded':current.status==='finished'&&mode==='guided'?recordEvidence(work):modeEvidence(mode));
  }
  return evidence;
}
/** Profile changes; an odometer change becomes an owner reading (the cache follows the latest-dated reading). */
export async function saveVehicle(car:Vehicle){
  return db().transaction(async tx=>{
    const [before]=await tx.select().from(vehicles).where(eq(vehicles.id,car.id)).for('update');
    if(!before)throw new RequestError('Vehicle not found.',404);
    await tx.update(vehicles).set({data:{...car,odometer:before.data.odometer,asOf:before.data.asOf,washedOn:before.data.washedOn??null}}).where(eq(vehicles.id,car.id));
    if(car.odometer!==null && car.asOf && (car.odometer!==before.data.odometer || car.asOf!==before.data.asOf))
      await recordReading(tx,car.id,{id:randomUUID(),observedOn:car.asOf,miles:car.odometer,source:'owner',mirror:true});
    const [after]=await tx.select().from(vehicles).where(eq(vehicles.id,car.id));
    return after.data;
  });
}
/**
 * Remove a draft and any attachments explicitly confirmed for deletion. Keep reports, deferrals and Minder observations.
 */
export async function deleteDraft(id:string,vid:VehicleId,revision?:number,confirmedAttachments?:string[]){
  const removed=await db().transaction(async tx=>{
    // The row lock waits for a deferral being linked to this draft (KEY SHARE) and blocks new links until the delete.
    const [row]=await tx.select({status:sessions.status,revision:sessions.revision}).from(sessions).where(and(eq(sessions.id,id),eq(sessions.vehicleId,vid))).for('update');
    if(row&&revision!==undefined&&row.revision!==revision)throw new RequestError('This job changed on another device before it could be canceled. Reload it and try again.',409);
    const [reported]=row?await tx.select({id:reports.id}).from(reports).where(eq(reports.sessionId,id)).limit(1):[];
    const attachments=row?await tx.select({id:media.id,data:media.data}).from(media).where(eq(media.sessionId,id)):[];
    if(!row||row.status!=='draft'||reported||attachments.length&&!confirmedAttachments)
      throw new RequestError('This job has photos, documents or a saved PDF report, so it can’t be canceled.',409);
    if(confirmedAttachments&&(confirmedAttachments.length!==attachments.length||attachments.some(asset=>!confirmedAttachments.includes(asset.id))))
      throw new RequestError('This job’s photos or documents changed before it could be canceled. Review them and try again.',409);
    if(attachments.length)await tx.delete(media).where(eq(media.sessionId,id));
    await tx.update(deferrals).set({sessionId:null}).where(and(eq(deferrals.vehicleId,vid),eq(deferrals.sessionId,id)));
    await tx.update(minderObservations).set({sessionId:null}).where(and(eq(minderObservations.vehicleId,vid),eq(minderObservations.sessionId,id)));
    await tx.delete(sessions).where(and(eq(sessions.id,id),eq(sessions.vehicleId,vid),eq(sessions.status,'draft')));
    return attachments;
  });
  for(const asset of removed){
    await removeFiles(asset.id,asset.data.kind==='photo'?['full','medium','thumb']:['pdf'])
      .catch(error=>console.error('A file from the canceled job could not be deleted. Try again.',error));
  }
}
export async function setServiceRemoved(id:string,vid:VehicleId,revision:number,removed:boolean){
  return db().transaction(async tx=>{
    const [row]=await tx.select().from(sessions).where(and(eq(sessions.id,id),eq(sessions.vehicleId,vid))).for('no key update');
    if(!row)throw new RequestError('Service not found.',404);
    const current=session.parse(row);
    if(current.status!=='finished'||current.revision!==revision||!!current.work.removedAt===removed)
      throw new RequestError('Refresh History and select the service again.',409);
    const work={...current.work};
    if(removed)work.removedAt=new Date().toISOString();
    else delete work.removedAt;
    await tx.insert(sessionAudit).values({id,revision,data:current});
    await tx.update(sessions).set({work,revision:revision+1}).where(eq(sessions.id,id));
    await refreshOdometerCache(tx,vid);
    return {ok:true};
  });
}
export async function sessionDetails(id:string,vid:VehicleId){
  const current=await getSession(id,vid);
  const [assets,documents]=await Promise.all([
    db().select().from(media).where(and(eq(media.vehicleId,vid),eq(media.sessionId,id))),
    db().select().from(reports).where(eq(reports.sessionId,id)).orderBy(desc(reports.revision)).limit(1),
  ]);
  // A PDF write can fail independently of a successful save. Never present a stale
  // service or a removed photo as the current report. The visit offers a retry.
  const pictures=assets.filter(asset=>asset.data.kind==='photo').sort((a,b)=>a.id.localeCompare(b.id)).slice(0,24);
  const available=documents.filter(row=>row.data.session.revision===current.revision&&(!row.options.photos||
    row.data.photos.length===pictures.length&&row.data.photos.every(photo=>pictures.some(asset=>
      asset.id===photo.id&&asset.data.revision===photo.revision))));
  return {session:current,photos:assets.map(row=>row.data),reports:available.map(row=>({id:row.id,sessionRevision:row.data.session.revision,revision:row.revision,createdAt:row.createdAt,...row.options}))};
}
export async function wholeExport(){
  return db().transaction(async tx=>({
    schemaVersion:3,setupRevisions:await tx.select().from(settings), exportedAt:new Date().toISOString(),vehicles:(await tx.select().from(vehicles)).map(row=>row.data),
    sessions:await tx.select().from(sessions),sessionAudit:await tx.select().from(sessionAudit),
    entries:await tx.select().from(entries), stockMovements:await tx.select().from(stockMovements), media:await tx.select().from(media),reports:await tx.select().from(reports),
    odometerReadings:await tx.select().from(odometerReadings), readingMedia:await tx.select().from(readingMedia), minderObservations:await tx.select().from(minderObservations),
    deferrals:await tx.select().from(deferrals), historyImports:await tx.select().from(historyImports),
    productDocuments:await tx.select().from(productDocuments),
  }),{isolationLevel:'repeatable read',accessMode:'read only'});
}
export const reportLock=(id:string)=>sql`select pg_advisory_xact_lock(hashtextextended(${id}, 33))`;
