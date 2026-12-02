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
import {blankSetup,makePlan} from '../domain/rotation';
import {applicablePressures,cornerAt,placardValues,tireCondition,tireStep} from '../domain/tire-inspection';
import {incompleteInspection} from '../domain/walkthrough';
import {wheelDemoEnabled} from './wheel-demo';
import {settings} from './schema';
import {wheelPart,wheelResultError} from '../domain/wheel-area';
import {componentSnapshot,replacements,wheelObservationDate} from './component-history';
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
  return {vehicle:car.data,sessions:rows.map(row=>session.parse(row)), entries:records.map(row=>entry.parse(row.data)),wheelDemo:wheelDemoEnabled(),...configuration};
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
  if(work.rotation||work.inspectionSet||work.componentInstances||work.tireMoveSet||work.rotationLoggedAt||Object.keys(work.results).length||Object.keys(work.taskStates).length||work.resets.length)throw new RequestError('Start with an empty work record.');
  if(new Set(tasks.map(task=>task.id)).size!==tasks.length)throw new RequestError('Duplicate service task.');
  const selected=arrange(tasks.map(item=>{
    const standard=catalog[vehicleId][item.id];
    const custom=item.title && /^custom-[0-9a-f-]{36}$/.test(item.id) && customProcedure(item.id,item.title);
    let procedure=standard||custom;
    if(!procedure)throw new RequestError('A selected task does not apply to this vehicle.');
    if(historical&&procedure.id==='rotate')procedure={...procedure,steps:procedure.steps.map(step=>({...step,id:'historical-rotation',label:'Previously performed rotation'}))};
    return {procedure,reason:item.reason,milestone:item.milestone};
  }));
  const hasArea=selected.some(row=>row.procedure.steps.some(step=>wheelPart(step.id)));
  const logsRotation=historical&&selected.some(({procedure})=>procedure.id==='rotate');
  if(work.tireMove&&!logsRotation)throw new RequestError('Record documented movements with a completed historical rotation.');
  if(work.wheelAccess==='shop-report'&&(!hasArea||historical||!work.wheelReport||!['Dealership','Independent shop'].includes(work.performedBy)))
    throw new RequestError('Enter a shop and report reference for the documented inspection.');
  if(work.wheelReport&&work.wheelAccess!=='shop-report')throw new RequestError('A report reference belongs to a shop inspection.');
  const fresh = session.parse({id,vehicleId,revision:0,status:historical?'finished':'draft',version:contentVersion,tasks:selected,work,updatedAt:new Date().toISOString()});
  if(historical){
    for(const {procedure} of selected)if(procedure.action!=='inspect' && procedure.action!=='reset')fresh.work.taskStates[procedure.id]='done';
  }
  validateWork(fresh,fresh.work);
  return db().transaction(async tx=>{
    const hasTires=selected.some(({procedure})=>procedure.steps.some(step=>step.id===tireStep));
    if(logsRotation||hasTires||hasArea)await lockWheelSetup(tx,vehicleId);
    if(hasTires||work.tireMove){
      const setup=await currentTireSet(tx,vehicleId);
      if(work.tireMove){
        if(setup.installedDate&&work.date<setup.installedDate)throw new RequestError('The documented rotation predates the current tire set.');
        fresh.work.tireMoveSet=setup.setId;
      }
      if(hasTires&&setup.installedDate&&work.date<setup.installedDate)
        throw new RequestError('This inspection predates the saved tire set. Remove tires to record fixed components from that date.');
      if(hasTires)fresh.work.inspectionSet=await inspectionSnapshot(tx,vehicleId,setup,work.date);
    }
    if(logsRotation)fresh.work.rotationLoggedAt=new Date().toISOString();
    if(hasArea){
      fresh.work.componentInstances=await componentSnapshot(tx,vehicleId,selected,work.date);
      fresh.work.wheelAccess=work.wheelAccess??'grounded';
    }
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
  const fields=new Map(existing.tasks.flatMap(({procedure})=>procedure.steps.flatMap(step=>step.positions.map(position=>[resultKey(procedure.id,step.id,position),{step,position}] as const))));
  for(const item of known.values()){
    const state=work.taskStates[item.id];
    if(!item.steps.some(step=>step.id===tireStep||wheelPart(step.id))||(state!=='done'&&state!=='skipped'))continue;
    const checks=item.steps.flatMap(step=>step.positions.map(position=>({step,result:work.results[resultKey(item.id,step.id,position)]})));
    if(checks.some(({result})=>!result?.done)||checks.some(({step,result})=>incompleteInspection(step,result))!==(state==='skipped'))
      throw new RequestError(item.id==='tires'?'Record every corner and leave missing tire checks uninspected.':'Record every position and leave missing wheel checks uninspected.');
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
      if(!work.inspectionSet)throw new RequestError('The tire set is missing from this session.');
      if(work.performedBy==='DIY'&&value.tireCoverage?.inner&&value.tireCoverage.inner!=='unseen')throw new RequestError('Record the inner sidewall as not inspected during the grounded DIY check.');
      const target=(cornerAt(position)?.endsWith('F')?work.inspectionSet.frontPsi:work.inspectionSet.rearPsi);
      if(value.status!==tireCondition(existing.vehicleId,value,target))throw new RequestError('Tire condition must match the observations and readings.');
      if(value.readings.after!==undefined&&value.readings.psi===undefined)throw new RequestError('Enter the initial cold pressure before recording an adjustment.');
    }else if(value.tireCoverage)throw new RequestError('Tire coverage belongs to a grounded tire inspection.');
    const wheelError=wheelResultError(existing.vehicleId,step,position,value,work.wheelAccess??'grounded');
    if(wheelError)throw new RequestError(wheelError);
    if(!wheelPart(step.id)&&value.done && value.status!=='gray' && value.status!=='na'){
      const missing=step.measures.filter(field=>field.required&&!Object.hasOwn(value.readings,field.id));
      if(missing.length)throw new RequestError(`Record ${missing.map(field=>field.label).join(', ')} before completing this inspection location.`);
    }
  }
}
type Transaction=Parameters<Parameters<ReturnType<typeof db>['transaction']>[0]>[0];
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
  const {tires,previous,baseline}=makePlan(id,setup,history,await replacements(tx,id,date),date);
  return {setId:setup.setId,...applicablePressures(setup),tires,previous,...baseline&&{baseline}};
}
export const placardSave=z.object({revision:z.number().int().nonnegative(),setupRevision:z.number().int().nonnegative(),values:placardValues});
export async function saveInspectionPlacard(id:string,vehicleId:VehicleId,input:z.infer<typeof placardSave>){
  return db().transaction(async tx=>{
    const [row]=await tx.select().from(sessions).where(and(eq(sessions.id,id),eq(sessions.vehicleId,vehicleId))).for('update');
    const before=row?.work.inspectionSet;
    if(!row||!before||row.status!=='draft'||row.work.wheelAccess==='shop-report'||row.work.performedBy!=='DIY')
      throw new RequestError('Open an active DIY tire inspection to save the door placard.');
    if(row.revision!==input.revision)throw new RequestError('This inspection changed. Reload it before saving the placard.',409);
    await lockWheelSetup(tx,vehicleId);
    const {setup,setupRevision}=await getSetup(vehicleId,tx);
    if(!setup||setupRevision!==input.setupRevision||setup.setId!==before.setId)
      throw new RequestError('The saved tire setup changed. Reload it before saving the placard.',409);
    if(setup.fit==='other'||setup.pressureSource==='fitment-spec')throw new RequestError('Save the approved pressure for the installed fitment in vehicle settings.');
    const current=await inspectionSnapshot(tx,vehicleId,setup,wheelObservationDate(row.work));
    if(!isDeepStrictEqual(current.tires,before.tires))throw new RequestError('Tire positions changed. Start a new inspection before saving pressures.',409);
    const targets={...applicablePressures(setup)};
    for(const key of ['frontPsi','rearPsi'] as const){
      const reading=input.values[key];
      if(reading!==null&&(targets[key]!==null&&targets[key]!==reading||before[key]!==null&&before[key]!==reading))
        throw new RequestError('A pressure is already on file. Update it in vehicle settings for future inspections.');
      targets[key]??=reading;
    }
    const snapshot={...before,frontPsi:before.frontPsi??targets.frontPsi,rearPsi:before.rearPsi??targets.rearPsi};
    const results={...row.work.results};
    for(const [key,result] of Object.entries(results)){
      if(!key.startsWith('tires/'+tireStep+'/'))continue;
      const corner=cornerAt(key.split('/')[2]);
      if(corner)results[key]={...result,status:tireCondition(vehicleId,result,corner.endsWith('F')?snapshot.frontPsi:snapshot.rearPsi)};
    }
    if(!isDeepStrictEqual(targets,applicablePressures(setup)))await tx.insert(settings).values({
      scope:vehicleId,revision:setupRevision+1,data:{...setup,...targets,pressureSource:'door-placard'},
    });
    const [updated]=await tx.update(sessions).set({work:{...row.work,inspectionSet:snapshot,results},revision:row.revision+1,
      updatedAt:new Date().toISOString()}).where(eq(sessions.id,id)).returning();
    return session.parse(updated);
  });
}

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
    if(!isDeepStrictEqual(current.work.inspectionSet,work.inspectionSet))throw new RequestError('The starting tire set is fixed for this inspection.');
    if(!isDeepStrictEqual(current.work.componentInstances,work.componentInstances)||current.work.wheelAccess!==work.wheelAccess||
      current.work.wheelReport!==work.wheelReport||!isDeepStrictEqual(current.work.tireMove,work.tireMove)||
      current.work.tireMoveSet!==work.tireMoveSet||current.work.rotationLoggedAt!==work.rotationLoggedAt)
      throw new RequestError('The wheel access, component identities and documented moves are fixed for this record.');
    if(work.wheelAccess==='shop-report'&&work.performedBy!==current.work.performedBy)
      throw new RequestError('The performing shop is fixed for this inspection.');
    if(current.status==='finished'&&(current.work.rotationLoggedAt||current.work.componentInstances)&&work.date!==current.work.date)
      throw new RequestError('The date is fixed for completed wheel records.');
    validateWork(current,work);
    const spatial=current.tasks.some(t=>t.procedure.steps.some(s=>s.id==='rotation-map'));
    if(!isDeepStrictEqual(current.work.rotation,work.rotation)||
      spatial&&work.taskStates.rotate==='done'&&(current.status==='draft'||current.work.taskStates.rotate!=='done')){
      throw new RequestError('DIY rotation is blocked until a qualified technician verifies all-wheel support. Record completed shop work in History.');
    }
    if(spatial&&current.status==='finished'&&work.taskStates.rotate!==current.work.taskStates.rotate)throw new RequestError('Wheel positions are fixed after a rotation is finished.');
    const tireResults=(value:Work)=>Object.fromEntries(Object.entries(value.results).filter(([key])=>key.startsWith('tires/'+tireStep+'/')));
    if(current.status==='finished'&&!isDeepStrictEqual(tireResults(current.work),tireResults(work)))throw new RequestError('Completed tire observations are archived. Start a new inspection to record new observations.');
    const areaResults=(value:Work)=>Object.fromEntries(Object.entries(value.results).filter(([key])=>wheelPart(key.split('/')[1])));
    const changedArea=!isDeepStrictEqual(areaResults(current.work),areaResults(work));
    if(current.status==='finished'&&changedArea)throw new RequestError('Completed wheel observations are archived.');
    if(work.componentInstances&&current.status==='draft'&&(changedArea||finish&&current.tasks.some(({procedure})=>
      procedure.steps.some(step=>wheelPart(step.id))&&work.taskStates[procedure.id]!=='deferred'))){
      await lockWheelSetup(tx,vehicleId);
      const currentComponents=await componentSnapshot(tx,vehicleId,current.tasks,wheelObservationDate(work));
      if(!isDeepStrictEqual(currentComponents,work.componentInstances))throw new RequestError('A component was replaced since this inspection began. Defer the affected work and start a new inspection.',409);
    }
    if(work.inspectionSet&&current.status==='draft'&&
      (!isDeepStrictEqual(tireResults(current.work),tireResults(work))||finish&&work.taskStates.tires!=='deferred')){
      await lockWheelSetup(tx,vehicleId);
      const {setup}=await getSetup(vehicleId,tx);
      const latest=setup&&await inspectionSnapshot(tx,vehicleId,setup,wheelObservationDate(work));
      if(!latest||latest.setId!==work.inspectionSet.setId||!isDeepStrictEqual(latest.tires,work.inspectionSet.tires))throw new RequestError('Tire positions changed since this inspection began. Defer this task and open a new inspection.',409);
    }
    if((finish||current.status==='finished'&&current.work.odometer!==null)&&work.odometer===null)throw new RequestError('Enter the actual mileage before finishing.');
    if(finish && current.tasks.some(({procedure})=>!work.taskStates[procedure.id] || work.taskStates[procedure.id]==='pending'))throw new RequestError('Mark each task done, deferred, or skipped before finishing.');
    if(finish||current.status==='finished'&&Object.values(current.work.results).some(r=>r.done))for(const {procedure} of current.tasks){
      const state=work.taskStates[procedure.id];
      if(!state||state==='pending')throw new RequestError('A finished session must account for every task.');
      if(state!=='done'&&state!=='skipped')continue;
      const results=procedure.steps.flatMap(step=>step.positions.map(position=>({step,result:work.results[resultKey(procedure.id,step.id,position)]})));
      if(results.some(({result})=>!result?.done))throw new RequestError(`Record every required step for ${procedure.title} before finishing.`);
      const incomplete=results.some(({step,result})=>result&&incompleteInspection(step,result));
      if(state==='done'&&procedure.action==='inspect'&&incomplete)throw new RequestError(`Record or explicitly leave inaccessible positions uninspected for ${procedure.title}.`);
      if(state==='skipped'&&(procedure.action!=='inspect'||!incomplete))throw new RequestError('Skipped work must include an explicitly uninspected or inapplicable position. Use Defer for work left for later.');
    }
    if(current.status==='finished')await tx.insert(sessionAudit).values({id,revision,data:current});
    const [updated]=await tx.update(sessions).set({work,revision:revision+1,status:finish?'finished':current.status,updatedAt:new Date().toISOString()}).where(eq(sessions.id,id)).returning();
    if(updated.status==='finished'){
      await updateMileage(tx,vehicleId,work);
      if(finish&&current.status==='draft'&&work.odometer!==null){
        await tx.update(media).set({data:sql`jsonb_set(${media.data}, '{odometer}', to_jsonb(${work.odometer}::integer))`})
          .where(and(eq(media.sessionId,id),sql`${media.data}->>'date'=${work.date}`,
            sql`${media.data}->>'odometer' is null`,sql`${media.data}->'evidence' is not null`));
      }
    }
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
