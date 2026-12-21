// Planning journey persistence: odometer readings, Honda Minder observations, deferrals and needs input
// (docs/PLANNING-CONTRACTS.md §1, §2, §4). recordReading is the only path that writes odometer history.
import {createHash,randomUUID} from 'node:crypto';
import {and,asc,desc,eq,inArray,isNull,lte,sql} from 'drizzle-orm';
import {z} from 'zod';
import {catalog} from '../content/catalog';
import {deferral,entry,historyImport,localDate,mileage,minderObservation,odometerReading,session,uuid,
  type Deferral,type MinderObservation,type OdometerReading,type VehicleId,type Work} from '../domain/model';
import * as engine from '../domain/needs';
import type {NeedsInput,NeedsResult} from '../domain/needs';
import {parseMinder} from '../domain/schedule';
import {db} from './db';
import {deferrals,entries,historyImports,minderObservations,odometerReadings,readingMedia,sessions,vehicles} from './schema';
import {RequestError,type Transaction} from './store';

type Connection=Pick<ReturnType<typeof db>,'select'>;
type ReadingRow=typeof odometerReadings.$inferSelect;
type MinderRow=typeof minderObservations.$inferSelect;
type DeferralRow=typeof deferrals.$inferSelect;

const asReading=(row:ReadingRow):OdometerReading=>odometerReading.parse({id:row.id,vehicleId:row.vehicleId,observedOn:row.observedOn,
  miles:row.miles,source:row.source,sessionId:row.sessionId,note:row.note});
const asMinder=(row:MinderRow):MinderObservation=>minderObservation.parse({id:row.id,vehicleId:row.vehicleId,observedOn:row.observedOn,
  miles:row.miles,rawCode:row.rawCode,mainCode:row.mainCode,subCodes:row.subCodes,oilLifePct:row.oilLifePct});
const asDeferral=(row:DeferralRow):Deferral=>deferral.parse({id:row.id,vehicleId:row.vehicleId,taskId:row.taskId,requirementKey:row.requirementKey,
  reason:row.reason,deferredOn:row.deferredOn,miles:row.miles,untilDate:row.untilDate,untilMiles:row.untilMiles,sessionId:row.sessionId,
  status:row.status,resolvedSessionId:row.resolvedSessionId,resolvedOn:row.resolvedOn,revision:row.revision});
// A reading saved by a service removed from History stops counting, and counts again if the service is restored
// (cleanup chunk 3: removed Camry visits kept their 80,020 mi reading).
const effective=(vid:VehicleId)=>and(eq(odometerReadings.vehicleId,vid),isNull(odometerReadings.supersededBy),
  sql`not exists (select 1 from service_sessions removed where removed.id=${odometerReadings.sessionId} and removed.work->>'removedAt' is not null)`);
const miles=(value:number)=>value.toLocaleString('en-US')+' mi';
/** Deterministic UUID for a record derived from another record (retries reuse it). */
function derivedId(scope:string,id:string){
  const hex=createHash('sha256').update(scope+'/'+id).digest('hex');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-4${hex.slice(13,16)}-${(8|parseInt(hex[16],16)&3).toString(16)}${hex.slice(17,20)}-${hex.slice(20,32)}`;
}

// ---------------------------------------------------------------- odometer readings
export type ReadingInput={
  id:string; observedOn:string; miles:number; source:OdometerReading['source'];
  sessionId?:string|null; note?:string;
  /** Supersede effective readings that contradict this one (owner-confirmed correction). */
  correction?:boolean;
  /** Internal: the effective reading this one replaces (a corrected service record's own reading). */
  replaces?:string;
  /** Internal: also write the legacy odometer log entry (same id) still read by history views. */
  mirror?:boolean;
};
/**
 * Append a reading. Idempotent by id. A reading lower than an earlier-dated effective reading or higher than a
 * later-dated one is refused (409 with the conflicting reading) unless `correction`, which supersedes the
 * conflicting readings. Updates the vehicle odometer/asOf cache to the latest-dated effective reading.
 */
export async function recordReading(tx:Transaction,vid:VehicleId,input:ReadingInput):Promise<OdometerReading>{
  const value=odometerReading.parse({id:input.id,vehicleId:vid,observedOn:input.observedOn,miles:input.miles,source:input.source,
    sessionId:input.sessionId??null,note:input.note??''});
  const [car]=await tx.select().from(vehicles).where(eq(vehicles.id,vid)).for('update');
  if(!car)throw new RequestError('Vehicle not found.',404);
  const [prior]=await tx.select().from(odometerReadings).where(eq(odometerReadings.id,value.id));
  if(prior){
    if(prior.vehicleId!==vid||prior.observedOn!==value.observedOn||prior.miles!==value.miles||prior.source!==value.source||prior.sessionId!==value.sessionId)
      throw new RequestError('This reading was already saved with different numbers. Reload the page and enter it again.',409);
    return asReading(prior);
  }
  if(value.observedOn>localDate())throw new RequestError('The reading date can’t be in the future.');
  const current=await tx.select().from(odometerReadings).where(effective(vid));
  // An owner reading is "the odometer now", so a higher reading already saved for the same date contradicts it (a typo
  // entered today must be correctable today). A service record may describe earlier in the day, so for it only other
  // dates conflict; the day's highest reading is the cached one.
  const sameDay=value.source==='owner'||input.correction;
  const conflicts=current.filter(row=>row.id!==input.replaces&&(row.observedOn<value.observedOn&&row.miles>value.miles||
    row.observedOn>value.observedOn&&row.miles<value.miles||sameDay&&row.observedOn===value.observedOn&&row.miles>value.miles));
  if(conflicts.length&&!input.correction){
    const earlier=conflicts.filter(row=>row.observedOn<=value.observedOn).sort((a,b)=>b.observedOn.localeCompare(a.observedOn))[0];
    const conflict=earlier??conflicts.sort((a,b)=>a.observedOn.localeCompare(b.observedOn))[0];
    throw new RequestError(earlier
      ?`The odometer read ${miles(conflict.miles)} on ${conflict.observedOn}, more than ${miles(value.miles)}. Check the reading or confirm it as a correction.`
      :`The odometer read ${miles(conflict.miles)} on a later date, ${conflict.observedOn}. Check the reading or confirm it as a correction.`,
    409,{conflict:asReading(conflict)});
  }
  const replaced=[...conflicts.map(row=>row.id),...current.filter(row=>row.id===input.replaces).map(row=>row.id)];
  const row={id:value.id,vehicleId:vid,observedOn:value.observedOn,miles:value.miles,source:value.source,sessionId:value.sessionId,note:value.note};
  if(replaced.length){
    // One effective reading per session is a unique index, and superseded_by must reference an existing row:
    // insert the new reading as self-superseded, retire the replaced readings, then make the new one effective.
    await tx.insert(odometerReadings).values({...row,supersededBy:value.id});
    await tx.update(odometerReadings).set({supersededBy:value.id}).where(inArray(odometerReadings.id,replaced));
    await tx.update(odometerReadings).set({supersededBy:null}).where(eq(odometerReadings.id,value.id));
  }else await tx.insert(odometerReadings).values(row);
  if(input.mirror){
    const data=entry.parse({id:value.id,vehicleId:vid,kind:'odometer',title:'Odometer update',date:value.observedOn,odometer:value.miles,
      notes:value.note,state:'Observed',component:'',position:'',quantity:null,unit:'mi',cents:null,sku:'',vendor:'',link:'',revision:0});
    await tx.insert(entries).values({id:data.id,vehicleId:vid,kind:'odometer',data}).onConflictDoNothing();
  }
  await refreshOdometerCache(tx,vid);
  return value;
}
export async function refreshOdometerCache(tx:Transaction,vid:VehicleId){
  const [car]=await tx.select().from(vehicles).where(eq(vehicles.id,vid)).for('update');
  const [latest]=await tx.select().from(odometerReadings).where(effective(vid))
    .orderBy(desc(odometerReadings.observedOn),desc(odometerReadings.miles),desc(odometerReadings.recordedAt)).limit(1);
  // With no effective reading left the cache is cleared rather than keeping a withdrawn value.
  const odometer=latest?.miles??null,asOf=latest?.observedOn??null;
  if(car.data.odometer===odometer&&car.data.asOf===asOf)return;
  await tx.update(vehicles).set({data:{...car.data,odometer,asOf}}).where(eq(vehicles.id,vid));
}
/**
 * Deleting an odometer or Minder log entry withdraws the observation it mirrors, so a removed typo stops driving the
 * cache, conflicts and needs. A withdrawn reading is superseded by itself (no replacement reading exists).
 */
export async function withdrawLoggedObservation(tx:Transaction,vid:VehicleId,entryId:string,kind:string){
  if(kind==='odometer'){
    const retired=await tx.update(odometerReadings).set({supersededBy:entryId})
      .where(and(effective(vid),eq(odometerReadings.id,entryId),isNull(odometerReadings.sessionId))).returning({id:odometerReadings.id});
    if(retired.length)await refreshOdometerCache(tx,vid);
  }else if(kind==='minder'&&vid==='crv'){
    const observed=await tx.select({id:minderObservations.id}).from(minderObservations).where(eq(minderObservations.vehicleId,vid));
    const ids=observed.map(row=>row.id).filter(id=>id===entryId||derivedId('minder-entry',id)===entryId);
    if(ids.length)await tx.delete(minderObservations).where(inArray(minderObservations.id,ids));
  }
}
/** Keep one effective reading for a finished service record. A changed date or mileage replaces the record's earlier reading.
 * An owner's correction of an imported record is the owner's reading, not the import's. */
export async function syncSessionReading(tx:Transaction,vid:VehicleId,id:string,work:Pick<Work,'date'|'odometer'>,source:'session'|'record'){
  if(work.odometer===null)return null;
  const [own]=await tx.select().from(odometerReadings).where(and(effective(vid),eq(odometerReadings.sessionId,id)));
  if(own&&own.observedOn===work.date&&own.miles===work.odometer)return asReading(own);
  try{
    return await recordReading(tx,vid,{id:randomUUID(),observedOn:work.date,miles:work.odometer,source:own&&own.source!=='import'?own.source:source,sessionId:id,replaces:own?.id});
  }catch(cause){
    const conflict=cause instanceof RequestError&&cause.status===409?cause.details?.conflict as OdometerReading|undefined:undefined;
    if(!conflict)throw cause;
    throw new RequestError(`The odometer read ${miles(conflict.miles)} on ${conflict.observedOn}, which doesn’t fit ${miles(work.odometer)} on ${work.date}. Check the service date and mileage.`,409,{conflict});
  }
}

// ---------------------------------------------------------------- Honda Maintenance Minder
export type MinderInput={id:string;observedOn:string;miles:number|null;rawCode:string;oilLifePct:number|null;sessionId?:string|null};
/** What the dashboard displayed, parsed and normalized. Never derived from mileage. Idempotent by id. */
export async function recordMinder(tx:Transaction,vid:VehicleId,input:MinderInput):Promise<MinderObservation>{
  if(vid!=='crv')throw new RequestError('Maintenance Minder codes apply only to the Honda.');
  const rawCode=input.rawCode.trim();
  let codes:string[]=[];
  if(rawCode){
    try{codes=parseMinder(rawCode);}
    catch(cause){throw new RequestError(cause instanceof Error?cause.message:'Enter a valid Maintenance Minder code.');}
  }else if(input.oilLifePct===null)throw new RequestError('Enter the Minder code or the oil life.');
  const value=minderObservation.parse({id:input.id,vehicleId:vid,observedOn:input.observedOn,miles:input.miles,rawCode,
    mainCode:codes.find(code=>code==='A'||code==='B')??null,subCodes:codes.filter(code=>/^[1-7]$/.test(code)),oilLifePct:input.oilLifePct});
  const [prior]=await tx.select().from(minderObservations).where(eq(minderObservations.id,value.id));
  if(prior){
    const saved=asMinder(prior);
    if(saved.observedOn!==value.observedOn||saved.miles!==value.miles||saved.rawCode!==value.rawCode||saved.oilLifePct!==value.oilLifePct)
      throw new RequestError('This Minder reading was already saved with different values. Reload the page.',409);
    return saved;
  }
  if(value.observedOn>localDate())throw new RequestError('The Minder reading date can’t be in the future.');
  await tx.insert(minderObservations).values({...value,sessionId:input.sessionId??null});
  return value;
}

// ---------------------------------------------------------------- check-in
export const checkInInput=z.object({id:uuid,date:z.iso.date(),miles:mileage,correction:z.boolean().default(false),
  minder:z.object({rawCode:z.string().max(20).default(''),oilLifePct:z.number().int().min(0).max(100).nullable().default(null)}).optional()});
/** Odometer and (Honda) dashboard observation in one transaction, then the recalculated needs. */
export async function checkIn(vid:VehicleId,body:unknown){
  const input=checkInInput.parse(body);
  if(input.minder&&vid!=='crv')throw new RequestError('Maintenance Minder codes apply only to the Honda.');
  const saved=await db().transaction(async tx=>{
    const reading=await recordReading(tx,vid,{id:input.id,observedOn:input.date,miles:input.miles,source:'owner',correction:input.correction,mirror:true});
    let minder:MinderObservation|null=null;
    if(input.minder){
      minder=await recordMinder(tx,vid,{id:input.id,observedOn:input.date,miles:input.miles,...input.minder});
      // Legacy history entry (same id) for views that still read the Minder log.
      if(minder.rawCode){
        const data=entry.parse({id:derivedId('minder-entry',minder.id),vehicleId:vid,kind:'minder',title:minder.rawCode,date:minder.observedOn,odometer:minder.miles,notes:'',
          state:'Observed',component:'',position:'',quantity:minder.oilLifePct,unit:'',cents:null,sku:'',vendor:'',link:'',revision:0});
        await tx.insert(entries).values({id:data.id,vehicleId:vid,kind:'minder',data}).onConflictDoNothing();
      }
    }
    return {reading,minder};
  });
  return {...saved,needs:await availableNeeds(vid)};
}

// ---------------------------------------------------------------- needs
export async function loadNeedsInput(vid:VehicleId,asOf:string,connection:Connection=db()):Promise<NeedsInput>{
  const [[car],[reading],[minder],rows,records,open]=await Promise.all([
    connection.select().from(vehicles).where(eq(vehicles.id,vid)),
    connection.select().from(odometerReadings).where(and(effective(vid),lte(odometerReadings.observedOn,asOf)))
      .orderBy(desc(odometerReadings.observedOn),desc(odometerReadings.miles),desc(odometerReadings.recordedAt)).limit(1),
    connection.select().from(minderObservations).where(and(eq(minderObservations.vehicleId,vid),lte(minderObservations.observedOn,asOf)))
      .orderBy(desc(minderObservations.observedOn),desc(minderObservations.recordedAt)).limit(1),
    connection.select().from(sessions).where(eq(sessions.vehicleId,vid)),
    connection.select({data:entries.data}).from(entries).where(eq(entries.vehicleId,vid)),
    connection.select().from(deferrals).where(and(eq(deferrals.vehicleId,vid),eq(deferrals.status,'open'))),
  ]);
  if(!car)throw new RequestError('Vehicle not found.',404);
  const history=rows.filter(row=>!row.work.removedAt).map(row=>session.parse(row));
  const finishedDates=history.filter(row=>row.status==='finished').map(row=>row.work.date).sort();
  return {vehicle:car.data,asOf,odometer:reading?asReading(reading):null,minder:vid==='crv'&&minder?asMinder(minder):null,
    sessions:history,entries:records.map(row=>entry.parse(row.data)),deferrals:open.map(asDeferral),earliestRecordDate:finishedDates[0]??null};
}
// The engine track implements evaluateNeeds; read it through the namespace so this module loads before it exists.
function evaluator(){
  const evaluate=(engine as unknown as {evaluateNeeds?:(input:NeedsInput)=>NeedsResult}).evaluateNeeds;
  return typeof evaluate==='function'?evaluate:null;
}
export const needsAvailable=()=>evaluator()!==null;
export async function needs(vid:VehicleId,asOf=localDate()):Promise<NeedsResult>{
  const evaluate=evaluator();
  if(!evaluate)throw new RequestError('The plan isn’t ready yet. Try again in a moment.',503);
  return evaluate(await loadNeedsInput(vid,asOf));
}
export const availableNeeds=(vid:VehicleId,asOf=localDate())=>needsAvailable()?needs(vid,asOf):Promise.resolve(null);

// ---------------------------------------------------------------- deferrals
export const deferralCreate=z.object({id:uuid,taskId:z.string().min(1).max(100),requirementKey:z.string().max(200).nullable().default(null),
  reason:z.string().trim().min(1,'Say why this is deferred.').max(500),untilDate:z.iso.date().nullable().default(null),
  untilMiles:mileage.nullable().default(null),sessionId:uuid.nullable().default(null)});
export const deferralUpdate=z.object({revision:z.number().int().min(0),status:z.literal('withdrawn')});
/**
 * Serializes deferral changes per vehicle. A session save holds its own row FOR NO KEY UPDATE when it reaches this lock,
 * and while holding it a deferral may be pointed at another session (a foreign-key KEY SHARE). KEY SHARE does not
 * conflict with NO KEY UPDATE or FOR SHARE (log entries linked to a record), and draft deletion and media uploads, which
 * hold a session FOR UPDATE, never take this lock. So a save waiting here never holds a row that the lock holder needs.
 */
export const lockDeferrals=(tx:Transaction,vid:VehicleId)=>tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'deferral/'+vid}))`);
const deferralLock=lockDeferrals;

/** A decision not to do required work now. Idempotent by id; replaces (withdraws) an open deferral for the same task. */
export async function createDeferral(vid:VehicleId,body:unknown):Promise<Deferral>{
  const input=deferralCreate.parse(body);
  if(!catalog[vid][input.taskId])throw new RequestError('This task does not apply to this vehicle.');
  return db().transaction(async tx=>{
    // KEY SHARE keeps the linked session (a draft can be deleted) until this deferral is saved.
    if(input.sessionId){
      const [owner]=await tx.select({id:sessions.id}).from(sessions).where(and(eq(sessions.id,input.sessionId),eq(sessions.vehicleId,vid))).for('key share');
      if(!owner)throw new RequestError('Choose a service for this vehicle.');
    }
    await deferralLock(tx,vid);
    const [prior]=await tx.select().from(deferrals).where(eq(deferrals.id,input.id));
    if(prior){
      if(prior.vehicleId!==vid||prior.taskId!==input.taskId||prior.reason!==input.reason||prior.requirementKey!==input.requirementKey||
        prior.untilDate!==input.untilDate||prior.untilMiles!==input.untilMiles||prior.sessionId!==input.sessionId)
        throw new RequestError('This job was already deferred with different details. Reload the page before changing it.',409);
      return asDeferral(prior);
    }
    const today=localDate();
    if(input.untilDate&&input.untilDate<today)throw new RequestError('Choose a date from today onward.');
    const [car]=await tx.select().from(vehicles).where(eq(vehicles.id,vid));
    if(input.untilMiles!==null&&car.data.odometer!==null&&input.untilMiles<=car.data.odometer)
      throw new RequestError('Choose a mileage above the current odometer reading.');
    await tx.update(deferrals).set({status:'withdrawn',revision:sql`${deferrals.revision}+1`})
      .where(and(eq(deferrals.vehicleId,vid),eq(deferrals.taskId,input.taskId),eq(deferrals.status,'open')));
    const [row]=await tx.insert(deferrals).values({...input,vehicleId:vid,deferredOn:today,miles:car.data.odometer,status:'open',revision:0}).returning();
    return asDeferral(row);
  });
}
export async function withdrawDeferral(vid:VehicleId,id:string,body:unknown):Promise<Deferral>{
  const input=deferralUpdate.parse(body);
  return db().transaction(async tx=>{
    await deferralLock(tx,vid);
    const [row]=await tx.select().from(deferrals).where(and(eq(deferrals.id,id),eq(deferrals.vehicleId,vid))).for('update');
    if(!row)throw new RequestError('This deferred job wasn’t found.',404);
    if(row.status==='withdrawn'&&row.revision===input.revision+1)return asDeferral(row);
    if(row.revision!==input.revision)throw new RequestError('This deferred job changed on another device. Reload the page and try again.',409);
    if(row.status!=='open')throw new RequestError('This job is no longer deferred.',409);
    const [updated]=await tx.update(deferrals).set({status:'withdrawn',revision:row.revision+1}).where(eq(deferrals.id,id)).returning();
    return asDeferral(updated);
  });
}
/** Contract §2 co-satisfiers: completing the key also completes the listed tasks. */
const coSatisfied:Record<string,string[]>={'oil-filter':['oil'],brakes:['brake-visual'],'hv-clean':['hv-inspect']};
const coveredBy=(states:Work['taskStates'])=>new Set(Object.entries(states).filter(([,state])=>state==='done').flatMap(([task])=>[task,...coSatisfied[task]??[]]));
/**
 * Keep deferrals consistent with a finished session (new or corrected). A completed task resolves its open deferral
 * when the work is dated on or after the deferral. A deferral this session resolved earlier is re-examined: when a
 * correction leaves the task no longer done (or redates the work before the deferral), another finished session that
 * covers it takes over the resolution; otherwise the deferral reopens (or is withdrawn when a newer deferral for the
 * task is already open).
 */
export async function resolveDeferrals(tx:Transaction,vid:VehicleId,id:string,work:Pick<Work,'date'|'taskStates'>){
  await deferralLock(tx,vid);
  const today=localDate();
  const done=coveredBy(work.taskStates);
  const counts=work.date<=today;
  const resolvedHere=await tx.select().from(deferrals).where(and(eq(deferrals.vehicleId,vid),eq(deferrals.status,'resolved'),eq(deferrals.resolvedSessionId,id)));
  // Most recent decision first, so it is the one that reopens when two would.
  const stale=resolvedHere.filter(row=>!counts||!done.has(row.taskId)||work.date<row.deferredOn).sort((a,b)=>b.deferredOn.localeCompare(a.deferredOn));
  if(stale.length){
    const others=(await tx.select().from(sessions).where(and(eq(sessions.vehicleId,vid),eq(sessions.status,'finished'))))
      .filter(row=>row.id!==id&&!row.work.removedAt).map(row=>session.parse(row))
      .sort((a,b)=>a.work.date.localeCompare(b.work.date)||a.id.localeCompare(b.id));
    for(const row of stale){
      const other=others.find(item=>item.work.date>=row.deferredOn&&item.work.date<=today&&coveredBy(item.work.taskStates).has(row.taskId));
      if(other){
        await tx.update(deferrals).set({resolvedSessionId:other.id,resolvedOn:other.work.date,revision:sql`${deferrals.revision}+1`}).where(eq(deferrals.id,row.id));
        continue;
      }
      const [newer]=await tx.select({id:deferrals.id}).from(deferrals)
        .where(and(eq(deferrals.vehicleId,vid),eq(deferrals.taskId,row.taskId),eq(deferrals.status,'open')));
      await tx.update(deferrals).set({status:newer?'withdrawn':'open',resolvedSessionId:null,resolvedOn:null,revision:sql`${deferrals.revision}+1`})
        .where(eq(deferrals.id,row.id));
    }
  }
  if(!counts)return;
  // A corrected date moves the resolution date with it.
  await tx.update(deferrals).set({resolvedOn:work.date,revision:sql`${deferrals.revision}+1`})
    .where(and(eq(deferrals.vehicleId,vid),eq(deferrals.status,'resolved'),eq(deferrals.resolvedSessionId,id),sql`${deferrals.resolvedOn} <> ${work.date}`));
  if(!done.size)return;
  await tx.update(deferrals).set({status:'resolved',resolvedSessionId:id,resolvedOn:work.date,revision:sql`${deferrals.revision}+1`})
    .where(and(eq(deferrals.vehicleId,vid),eq(deferrals.status,'open'),inArray(deferrals.taskId,[...done]),lte(deferrals.deferredOn,work.date)));
}

/** Whether a log entry mirrors a saved observation: the same id, or the derived id of a check-in's Minder entry. */
export async function mirroredObservation(tx:Transaction,vid:VehicleId,entryId:string,kind:string){
  if(kind==='odometer')return (await tx.select({id:odometerReadings.id}).from(odometerReadings)
    .where(and(eq(odometerReadings.vehicleId,vid),eq(odometerReadings.id,entryId)))).length>0;
  if(kind!=='minder')return false;
  const observed=await tx.select({id:minderObservations.id}).from(minderObservations).where(eq(minderObservations.vehicleId,vid));
  return observed.some(row=>row.id===entryId||derivedId('minder-entry',row.id)===entryId);
}

// ---------------------------------------------------------------- overview additions
export async function planningOverview(vid:VehicleId){
  const [readings,[minder],open,imports]=await Promise.all([
    db().select().from(odometerReadings).where(effective(vid)).orderBy(desc(odometerReadings.observedOn),desc(odometerReadings.recordedAt)).limit(20),
    db().select().from(minderObservations).where(eq(minderObservations.vehicleId,vid))
      .orderBy(desc(minderObservations.observedOn),desc(minderObservations.recordedAt)).limit(1),
    db().select().from(deferrals).where(and(eq(deferrals.vehicleId,vid),eq(deferrals.status,'open'))).orderBy(asc(deferrals.deferredOn)),
    db().select().from(historyImports).where(eq(historyImports.vehicleId,vid)).orderBy(desc(historyImports.eventDate),desc(historyImports.importedAt)),
  ]);
  const photos=await db().select({data:readingMedia.data,miles:odometerReadings.miles}).from(readingMedia)
    .innerJoin(odometerReadings,eq(readingMedia.readingId,odometerReadings.id))
    .where(eq(readingMedia.vehicleId,vid)).orderBy(desc(readingMedia.createdAt));
  return {readings:readings.map(asReading),readingPhotos:photos.map(({data,miles})=>({...data,miles})),minder:minder?asMinder(minder):null,deferrals:open.map(asDeferral),imports:imports.map(row=>historyImport.parse(row))};
}
