// Milestone 3 planning persistence and session crediting; Milestone 4 walkthroughs without gates and record fields. Synthetic data only.
// Run: scripts/test-db.sh plan node --import tsx --test tests/planning.integration.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import {and,eq,isNull,sql} from 'drizzle-orm';
import {db} from '../src/server/db';
import {checkIn,createDeferral,loadNeedsInput,needs,needsAvailable,withdrawDeferral} from '../src/server/planning';
import {createSession,deleteDraft,getOverview,saveSession,saveVehicle,setServiceRemoved,wholeExport,RequestError} from '../src/server/store';
import {performerLabel} from '../src/server/report';
import {saveEntry} from '../src/server/records';
import {deferrals,entries,minderObservations,odometerReadings,sessions,vehicles} from '../src/server/schema';
import {entry,localDate,resultKey,work,type Procedure,type VehicleId,type Work} from '../src/domain/model';
import {diyGate} from '../src/domain/execution';
import {observationStep} from '../src/domain/walkthrough';
import {catalog} from '../src/content/catalog';
import {reportRows,serviceDetails} from '../src/server/report-rows';

assert.equal(new URL(process.env.DATABASE_URL??'http://local/').pathname,'/garage_plan_test','Use the disposable garage_plan_test database.');
const reason='Synthetic planning integration test';
const newWork=(date:string,odometer:number|null,extra:Partial<Work>={})=>work.parse({date,odometer,performedBy:'DIY',...extra});
const task=(id:string,mode?:'guided'|'record'|'professional')=>({id,reason,milestone:null,...mode&&{mode}});
const car=async(vid:VehicleId)=>(await db().select().from(vehicles).where(eq(vehicles.id,vid)))[0].data;
const reading=async(id:string)=>(await db().select().from(odometerReadings).where(eq(odometerReadings.id,id)))[0];
const rejects=(promise:Promise<unknown>,status:number,pattern?:RegExp)=>assert.rejects(promise,(cause:unknown)=>{
  assert(cause instanceof RequestError,`Expected RequestError, got ${String(cause)}`);
  assert.equal(cause.status,status,cause.message);
  if(pattern)assert.match(cause.message,pattern);
  return true;
});
/** One service in progress per vehicle: clear the earlier test's draft (the owner's "Clear session") before starting another. */
const clearDrafts=async(vid:VehicleId)=>{
  for(const row of await db().select({id:sessions.id}).from(sessions).where(and(eq(sessions.vehicleId,vid),eq(sessions.status,'draft'))))await deleteDraft(row.id,vid);
};
const start=async(vid:VehicleId,tasks:Parameters<typeof createSession>[2],value:Work)=>{
  await clearDrafts(vid);
  return createSession(crypto.randomUUID(),vid,tasks,value,false);
};
/** Every step of a guided walkthrough done; observation steps take the condition, action steps none. */
const walked=(procedure:Procedure,status:'green'|'gray'='green',readings:Record<string,Record<string,number>>={}):Work['results']=>
  Object.fromEntries(procedure.steps.flatMap(step=>step.positions.map(position=>[resultKey(procedure.id,step.id,position),
    {done:true,status:observationStep(step)?status:'gray' as const,notes:'',followUp:'',readings:readings[step.id]??{}}])));
test.after(()=>db().$client.end());

test('odometer readings are monotonic by date, idempotent, correctable, and keep the vehicle cache current',async()=>{
  const first=crypto.randomUUID(),lower=crypto.randomUUID();
  const saved=await checkIn('camry',{id:first,date:'2026-03-01',miles:50000});
  assert.equal(saved.reading.miles,50000);
  assert.equal(saved.minder,null);
  assert.deepEqual([(await car('camry')).odometer,(await car('camry')).asOf],[50000,'2026-03-01']);
  const again=await checkIn('camry',{id:first,date:'2026-03-01',miles:50000});
  assert.deepEqual(again.reading,saved.reading);
  assert.equal((await db().select().from(odometerReadings).where(eq(odometerReadings.id,first))).length,1);
  await rejects(checkIn('camry',{id:first,date:'2026-03-01',miles:50001}),409,/already saved with different numbers/);

  await assert.rejects(checkIn('camry',{id:lower,date:'2026-04-01',miles:49000}),(cause:unknown)=>{
    assert(cause instanceof RequestError&&cause.status===409);
    assert.equal((cause.details?.conflict as {id:string}).id,first);
    return true;
  });
  await rejects(checkIn('camry',{id:crypto.randomUUID(),date:'2026-02-01',miles:51000}),409,/later date/);
  await rejects(checkIn('camry',{id:crypto.randomUUID(),date:'2999-01-01',miles:60000}),400,/future/);
  await rejects(checkIn('camry',{id:crypto.randomUUID(),date:'2026-03-02',miles:50010,minder:{rawCode:'B1',oilLifePct:null}}),400,/only to the Honda/);
  assert.equal(await reading(lower),undefined,'A refused check-in writes nothing.');

  const corrected=await checkIn('camry',{id:lower,date:'2026-04-01',miles:49000,correction:true});
  assert.equal(corrected.reading.id,lower);
  assert.equal((await reading(first)).supersededBy,lower);
  assert.deepEqual([(await car('camry')).odometer,(await car('camry')).asOf],[49000,'2026-04-01']);

  // The profile path writes an owner reading and keeps the legacy log entry for history views.
  const profile=await car('camry');
  const updated=await saveVehicle({...profile,trim:'LE',odometer:49500,asOf:'2026-04-15'});
  assert.deepEqual([updated.odometer,updated.asOf],[49500,'2026-04-15']);
  await rejects(saveVehicle({...updated,odometer:40000,asOf:'2026-04-20'}),409);
  const overview=await getOverview('camry');
  assert.deepEqual(overview.readings.map(row=>row.miles),[49500,49000]);
  assert(overview.entries.some(row=>row.kind==='odometer'&&row.odometer===49500));
  assert.equal(overview.minder,null);
});

test('Honda Minder observations are parsed, normalized and stored with the reading in one transaction',async()=>{
  const id=crypto.randomUUID();
  const saved=await checkIn('crv',{id,date:'2026-05-01',miles:60000,minder:{rawCode:' B12 ',oilLifePct:15}});
  assert.deepEqual({raw:saved.minder?.rawCode,main:saved.minder?.mainCode,sub:saved.minder?.subCodes,oil:saved.minder?.oilLifePct},
    {raw:'B12',main:'B',sub:['1','2'],oil:15});
  assert.deepEqual((await checkIn('crv',{id,date:'2026-05-01',miles:60000,minder:{rawCode:' B12 ',oilLifePct:15}})).minder,saved.minder);
  assert((await getOverview('crv')).entries.some(row=>row.kind==='minder'&&row.title==='B12'&&row.quantity===15));

  const invalid=crypto.randomUUID();
  await rejects(checkIn('crv',{id:invalid,date:'2026-05-02',miles:60050,minder:{rawCode:'C9',oilLifePct:null}}),400,/Minder code as it shows/);
  assert.equal(await reading(invalid),undefined,'The reading rolls back with an invalid Minder code.');
  await rejects(checkIn('crv',{id:crypto.randomUUID(),date:'2026-05-02',miles:60050,minder:{rawCode:'',oilLifePct:null}}),400,/oil life/);

  const oilOnly=await checkIn('crv',{id:crypto.randomUUID(),date:'2026-05-03',miles:60100,minder:{rawCode:'',oilLifePct:40}});
  assert.deepEqual([oilOnly.minder?.mainCode,oilOnly.minder?.subCodes,oilOnly.minder?.oilLifePct],[null,[],40]);
  assert.equal((await getOverview('crv')).minder?.id,oilOnly.minder?.id);

  // The Records log path writes the same observation once.
  const logged=entry.parse({id:crypto.randomUUID(),vehicleId:'crv',kind:'minder',title:'A1',date:'2026-05-04',odometer:60150,notes:'',state:'Observed',
    component:'',position:'',quantity:30,unit:'',cents:null,sku:'',vendor:'',link:'',revision:0});
  await saveEntry(logged);
  const [observation]=await db().select().from(minderObservations).where(eq(minderObservations.id,logged.id));
  assert.deepEqual([observation.mainCode,observation.subCodes,observation.oilLifePct],['A',['1'],30]);
  await rejects(saveEntry({...logged,title:'B1'}),400,/Saved readings can’t be edited/);
});

test('historical records credit inspections as performed with results left undocumented',async()=>{
  const shop=await createSession(crypto.randomUUID(),'crv',[task('oil-filter'),task('brake-visual'),task('fluids'),task('tires'),task('reset')],
    newWork('2026-02-15',58000,{performedBy:'Dealership',provider:'Synthetic Dealer'}),true);
  assert.equal(shop.status,'finished');
  for(const id of ['oil-filter','brake-visual','fluids','tires']){
    assert.equal(shop.work.taskStates[id],'done',id);
    assert.equal(shop.work.taskEvidence[id],'shop-document',id);
  }
  assert.equal(shop.work.taskStates.reset,undefined,'A reminder reset never establishes completed items.');
  assert.deepEqual(shop.work.results,{},'No condition is inferred from a record.');
  const own=await createSession(crypto.randomUUID(),'crv',[task('wipers')],newWork('2026-03-01',59000),true);
  assert.deepEqual(own.work.taskEvidence,{wipers:'recorded'});
  const [row]=await db().select().from(odometerReadings).where(and(eq(odometerReadings.sessionId,own.id),isNull(odometerReadings.supersededBy)));
  assert.deepEqual([row.source,row.miles,row.observedOn],['record',59000,'2026-03-01']);
  assert.equal((await car('crv')).odometer,60100,'An older record does not move the current reading back.');
  await rejects(createSession(crypto.randomUUID(),'crv',[task('wipers')],newWork('2026-03-02',70000),true),409,/doesn’t fit/);
  await rejects(createSession(crypto.randomUUID(),'crv',[task('wipers')],newWork('2026-03-02',null,{stage:'plan'}),true),400,/cannot be a plan/);
});

test('clients cannot assign task evidence or import provenance',async()=>{
  await rejects(createSession(crypto.randomUUID(),'camry',[task('wipers')],newWork('2026-04-20',null,{taskEvidence:{wipers:'import'}}),true),400,/empty work record/);
  const provenance={source:'import' as const,sourceId:'synthetic',importKey:'synthetic:key',provider:'Synthetic',items:[]};
  await rejects(createSession(crypto.randomUUID(),'camry',[task('wipers')],newWork('2026-04-20',null,{provenance}),true),400,/Imported history/);
  const draft=await start('camry',[task('wipers')],newWork('2026-04-20',null));
  await rejects(saveSession(draft.id,'camry',0,{...draft.work,taskEvidence:{wipers:'guided'}},false,false),400,/can’t be changed here/);
  await rejects(saveSession(draft.id,'camry',0,{...draft.work,provenance},false,false),400,/Imported history can’t be changed/);
});

test('planned jobs move through plan, prepare and work before anything is recorded',async()=>{
  const draft=await start('camry',[task('wipers')],newWork('2026-04-20',null,{stage:'plan'}));
  assert.equal(draft.work.stage,'plan');
  const wipers=catalog.camry.wipers;
  await rejects(saveSession(draft.id,'camry',0,{...draft.work,taskStates:{wipers:'done'}},false,false),400,/Start the work/);
  const prepared=await saveSession(draft.id,'camry',0,{...draft.work,stage:'prepare'},false,false);
  const planned=await saveSession(draft.id,'camry',1,{...prepared.work,stage:'plan'},false,false);
  const again=await saveSession(draft.id,'camry',2,{...planned.work,stage:'prepare'},false,false);
  await rejects(saveSession(draft.id,'camry',3,{...again.work,odometer:49600,taskStates:{wipers:'done'}},true,false),400,/Start the work/);
  const working=await saveSession(draft.id,'camry',3,{...again.work,stage:'work'},false,false);
  await rejects(saveSession(draft.id,'camry',4,{...working.work,stage:'prepare'},false,false),400,/forward/);
  const done={...working.work,odometer:49600,taskStates:{wipers:'done' as const},results:walked(wipers)};
  const finished=await saveSession(draft.id,'camry',4,done,true,false);
  assert.deepEqual(finished.work.taskEvidence,{wipers:'guided'});
  assert.equal((await saveSession(draft.id,'camry',4,done,true,false)).revision,finished.revision,'A retried finish is idempotent.');
  await rejects(saveSession(draft.id,'camry',5,{...finished.work,stage:'plan'},false,true),400,/stays in the work stage/);
});

test('nothing gates a guided walkthrough; records and shop work stay recordable; finishing appends a session reading',async()=>{
  for(const vid of ['camry','crv'] as const)for(const procedure of Object.values(catalog[vid]))assert(diyGate(vid,procedure,null,[]).allowed,`${vid} ${procedure.id}`);

  // A guided oil change and a shop-default job done as a guided walkthrough are both accepted; owning no equipment changes nothing.
  const oil=catalog.camry['oil-filter'];
  const guided=await start('camry',[task('oil-filter'),task('brake-fluid')],newWork('2026-05-01',50000));
  // The owner records that oil went in, never how much (owner decision): an amount is refused.
  await rejects(saveSession(guided.id,'camry',0,{...guided.work,results:walked(oil,'green',{refill:{added:4.2}})},false,false),400,/does not belong to the selected step/);
  const midway=await saveSession(guided.id,'camry',0,{...guided.work,taskStates:{'oil-filter':'done'},results:walked(oil,'green')},false,false);
  assert.equal(midway.work.taskStates['oil-filter'],'done');
  const steps=oil.steps.flatMap(step=>step.guide?.from??[step.id]);
  for(const id of ['raise-support','drain-oil','torque-drain','fit-filter','refill','leak-check','lower-car','final-level'])assert(steps.includes(id),id);
  const partial={...walked(oil)};
  delete partial[resultKey('oil-filter','final-level','Vehicle')];
  const brake=catalog.camry['brake-fluid'];
  const finishedGuided=await saveSession(guided.id,'camry',1,{...midway.work,taskStates:{'oil-filter':'done','brake-fluid':'done'},
    results:{...midway.work.results,...walked(brake)}},true,false);
  assert.deepEqual(finishedGuided.work.taskEvidence,{'oil-filter':'guided','brake-fluid':'guided'});
  assert(!serviceDetails(finishedGuided,oil).some(line=>/oil added/i.test(line)),'No oil amount is recorded.');
  // Finishing needs no step-by-step completion (owner): a guided task done with steps unsaved is filed as recorded,
  // never as guided, so it implies no observed condition.
  const quick=await start('camry',[task('oil-filter')],newWork('2026-04-30',49990));
  const quickDone=await saveSession(quick.id,'camry',0,{...quick.work,taskStates:{'oil-filter':'done'},results:partial},true,false);
  assert.deepEqual(quickDone.work.taskEvidence,{'oil-filter':'recorded'});

  const recorded=await start('camry',[task('oil-filter','record'),task('brake-fluid','professional')],newWork('2026-05-01',50000));
  assert.equal(recorded.tasks.find(row=>row.procedure.id==='oil-filter')?.mode,'record');
  const states={'oil-filter':'done' as const,'brake-fluid':'done' as const};
  const finished=await saveSession(recorded.id,'camry',0,{...recorded.work,taskStates:states},true,false);
  assert.deepEqual(finished.work.taskEvidence,{'oil-filter':'recorded','brake-fluid':'shop-document'});
  const [own]=await db().select().from(odometerReadings).where(and(eq(odometerReadings.sessionId,recorded.id),isNull(odometerReadings.supersededBy)));
  assert.deepEqual([own.source,own.miles,own.observedOn],['session',50000,'2026-05-01']);
  assert.deepEqual([(await car('camry')).odometer,(await car('camry')).asOf],[50000,'2026-05-01']);

  // Correcting the record's mileage replaces its own reading rather than conflicting with it.
  const fixed=await saveSession(recorded.id,'camry',finished.revision,{...finished.work,odometer:50020},false,true);
  assert.equal(fixed.work.odometer,50020);
  assert.equal((await reading(own.id)).supersededBy!==null,true);
  assert.equal((await car('camry')).odometer,50020);

  const stale=await start('camry',[task('wipers','record')],newWork('2026-05-10',40000));
  await rejects(saveSession(stale.id,'camry',0,{...stale.work,taskStates:{wipers:'done'}},true,false),409,/doesn’t fit/);
  assert.equal((await getOverview('camry')).sessions.find(row=>row.id===stale.id)?.status,'draft','A conflicting finish is not applied.');
  await rejects(saveSession(stale.id,'camry',0,{...stale.work,odometer:50100,taskStates:{wipers:'skipped'}},true,false),400,/done or deferred/);
});

test('one open deferral per task, withdrawn by replacement or request, resolved by a later completion',async()=>{
  const first=crypto.randomUUID();
  const opened=await createDeferral('crv',{id:first,taskId:'cabin-filter',requirementKey:'crv:minder:2:cabin-filter',reason:'Synthetic: part on order'});
  assert.deepEqual([opened.status,opened.deferredOn,opened.miles],['open',localDate(),60100]);
  assert.deepEqual(await createDeferral('crv',{id:first,taskId:'cabin-filter',requirementKey:'crv:minder:2:cabin-filter',reason:'Synthetic: part on order'}),opened);
  await rejects(createDeferral('crv',{id:first,taskId:'cabin-filter',reason:'Synthetic: changed'}),409);
  await rejects(createDeferral('crv',{id:crypto.randomUUID(),taskId:'hv-clean',reason:'Synthetic'}),400,/does not apply/);
  await assert.rejects(createDeferral('crv',{id:crypto.randomUUID(),taskId:'cabin-filter',reason:'  '}),/Say why/);
  const replacement=await createDeferral('crv',{id:crypto.randomUUID(),taskId:'cabin-filter',reason:'Synthetic: waiting for a weekend'});
  const [old]=await db().select().from(deferrals).where(eq(deferrals.id,first));
  assert.deepEqual([old.status,old.revision],['withdrawn',1]);
  await rejects(withdrawDeferral('crv',replacement.id,{revision:5,status:'withdrawn'}),409);
  const withdrawn=await withdrawDeferral('crv',replacement.id,{revision:0,status:'withdrawn'});
  assert.equal(withdrawn.status,'withdrawn');
  assert.deepEqual(await withdrawDeferral('crv',replacement.id,{revision:0,status:'withdrawn'}),withdrawn);

  const oil=await createDeferral('crv',{id:crypto.randomUUID(),taskId:'oil',reason:'Synthetic: next weekend'});
  const filter=await createDeferral('crv',{id:crypto.randomUUID(),taskId:'cabin-filter',reason:'Synthetic: next weekend'});
  assert.deepEqual((await getOverview('crv')).deferrals.map(row=>row.id).sort(),[oil.id,filter.id].sort());
  const today=localDate();
  const job=await start('crv',[task('oil-filter','record'),task('cabin-filter','record')],newWork(today,61000));
  await saveSession(job.id,'crv',0,{...job.work,taskStates:{'oil-filter':'done','cabin-filter':'deferred'},reasons:{'cabin-filter':'Synthetic'}},true,false);
  const [resolved]=await db().select().from(deferrals).where(eq(deferrals.id,oil.id));
  assert.deepEqual([resolved.status,resolved.resolvedSessionId,resolved.resolvedOn],['resolved',job.id,today],'oil-filter also completes oil.');
  assert.equal((await db().select().from(deferrals).where(eq(deferrals.id,filter.id)))[0].status,'open','Deferred work is not a completion.');
});

test('needs input is assembled from persisted state',async t=>{
  const input=await loadNeedsInput('crv',localDate());
  assert.equal(input.odometer?.miles,61000);
  assert.equal(input.odometer?.source,'session');
  assert.equal(input.minder?.rawCode,'A1');
  assert.deepEqual(input.deferrals.map(row=>row.taskId),['cabin-filter']);
  assert.equal(input.earliestRecordDate,'2026-02-15');
  assert(input.sessions.length>=3);
  assert.equal((await loadNeedsInput('camry',localDate())).minder,null);
  assert.equal((await loadNeedsInput('crv','2026-05-02')).odometer?.miles,60000,'Readings after the evaluation date are ignored.');

  const exported=await wholeExport();
  assert.equal(exported.schemaVersion,3);
  assert(exported.odometerReadings.length&&exported.minderObservations.length&&exported.deferrals.length);
  assert(Array.isArray(exported.historyImports));
  assert((await db().select().from(entries)).length>0);

  if(!needsAvailable()){t.skip('evaluateNeeds is not implemented in src/domain/needs.ts yet');return;}
  const result=await needs('crv');
  assert.equal(result.vehicleId,'crv');
  assert.equal(result.odometer?.miles,61000);
  assert.equal(typeof result.counts.due,'number');
});

test('API routes expose needs, check-in conflicts and deferrals',async()=>{
  const {GET,POST,PUT}=await import('../src/app/api/[[...path]]/route');
  const {NextRequest}=await import('next/server');
  const call=async(handler:typeof GET,method:string,path:string[],body?:unknown)=>{
    const response=await handler(new NextRequest('http://local/api/'+path.join('/'),{method,...body!==undefined&&{body:JSON.stringify(body)}}),{params:Promise.resolve({path})});
    return {status:response.status,data:await response.json()};
  };
  const conflict=await call(POST,'POST',['vehicle','crv','check-in'],{id:crypto.randomUUID(),date:'2026-05-02',miles:1000});
  assert.equal(conflict.status,409);
  assert.equal(typeof conflict.data.error,'string');
  assert.equal(conflict.data.conflict.miles,60000);
  const deferred=await call(POST,'POST',['vehicle','camry','deferrals'],{id:crypto.randomUUID(),taskId:'wipers',requirementKey:null,reason:'Synthetic route test'});
  assert.equal(deferred.status,200);
  const withdrawn=await call(PUT,'PUT',['vehicle','camry','deferrals',deferred.data.id],{revision:0,status:'withdrawn'});
  assert.equal(withdrawn.data.status,'withdrawn');
  const overview=await call(GET,'GET',['vehicle','crv']);
  assert(Array.isArray(overview.data.readings)&&Array.isArray(overview.data.imports)&&'minder' in overview.data);
  const fleet=await call(GET,'GET',['vehicle','crv','fleet']);
  assert(fleet.data.every((row:{due:unknown;historyNeeded:unknown})=>typeof row.due==='number'&&typeof row.historyNeeded==='number'));
  const result=await call(GET,'GET',['vehicle','crv','needs']);
  if(!needsAvailable())assert.equal(result.status,503);
  else assert.equal(result.data.vehicleId,'crv');
});

test('review regressions: performer is never a gate, same-day corrections, superseded record readings, deleted log entries, future records',async()=>{
  const today=localDate();
  // The performer is a label, never a gate: a guided oil change saves as done whoever is named.
  const oil=await start('camry',[task('oil-filter')],newWork(today,null));
  const named=await saveSession(oil.id,'camry',0,{...oil.work,performedBy:'Dealership',taskStates:{'oil-filter':'done'}},false,false);
  assert.equal((await saveSession(oil.id,'camry',named.revision,{...named.work,performedBy:'Other'},false,false)).work.taskStates['oil-filter'],'done');
  await clearDrafts('camry');

  // A same-day owner reading lower than one saved today is a conflict; a correction supersedes the typo today.
  const typo=crypto.randomUUID();
  await checkIn('camry',{id:typo,date:today,miles:620000});
  await assert.rejects(checkIn('camry',{id:crypto.randomUUID(),date:today,miles:62000}),(cause:unknown)=>{
    assert(cause instanceof RequestError&&cause.status===409);
    assert.equal((cause.details?.conflict as {id:string}).id,typo);
    return true;
  });
  await rejects(saveVehicle({...await car('camry'),odometer:62000,asOf:today}),409);
  const fixed=crypto.randomUUID();
  await checkIn('camry',{id:fixed,date:today,miles:62000,correction:true});
  assert.equal((await reading(typo)).supersededBy,fixed);
  assert.deepEqual([(await car('camry')).odometer,(await car('camry')).asOf],[62000,today]);
  assert.equal((await loadNeedsInput('camry',today)).odometer?.miles,62000);

  // A service record may describe earlier the same day; the day's highest reading stays cached.
  const record=await createSession(crypto.randomUUID(),'camry',[task('wipers')],newWork(today,61990),true);
  assert.equal((await car('camry')).odometer,62000);
  // An owner correction superseding the record's reading does not lock the record against later corrections.
  await checkIn('camry',{id:crypto.randomUUID(),date:today,miles:61980,correction:true});
  const own=()=>db().select().from(odometerReadings).where(and(eq(odometerReadings.sessionId,record.id),isNull(odometerReadings.supersededBy)));
  assert.equal((await own()).length,0);
  const noted=await saveSession(record.id,'camry',0,{...record.work,notes:'Synthetic note'},false,true);
  assert.equal(noted.work.notes,'Synthetic note');
  assert.equal((await own()).length,0,'An unchanged date and mileage keep the owner correction.');
  assert.equal((await car('camry')).odometer,61980);

  // Deleting a log entry withdraws the reading or Minder observation it mirrors.
  const {deleteEntry}=await import('../src/server/records');
  const logged=entry.parse({id:crypto.randomUUID(),vehicleId:'camry',kind:'odometer',title:'Odometer update',date:today,odometer:900000,notes:'',
    state:'Observed',component:'',position:'',quantity:null,unit:'mi',cents:null,sku:'',vendor:'',link:'',revision:0});
  await saveEntry(logged);
  assert.equal((await car('camry')).odometer,900000);
  await deleteEntry(logged.id,'camry');
  assert.equal((await car('camry')).odometer,61980);
  assert.equal((await reading(logged.id)).supersededBy,logged.id);
  assert(!(await getOverview('camry')).readings.some(row=>row.id===logged.id));
  const code=entry.parse({id:crypto.randomUUID(),vehicleId:'crv',kind:'minder',title:'B17',date:today,odometer:null,notes:'',state:'Observed',
    component:'',position:'',quantity:null,unit:'',cents:null,sku:'',vendor:'',link:'',revision:0});
  await saveEntry(code);
  assert.equal((await getOverview('crv')).minder?.id,code.id);
  await deleteEntry(code.id,'crv');
  assert.notEqual((await getOverview('crv')).minder?.id,code.id);
  const checked=await checkIn('crv',{id:crypto.randomUUID(),date:today,miles:62000,minder:{rawCode:'A',oilLifePct:10}});
  const mirror=(await getOverview('crv')).entries.find(row=>row.kind==='minder'&&row.date===today&&row.title==='A');
  assert(mirror);
  await deleteEntry(mirror.id,'crv');
  assert.equal((await db().select().from(minderObservations).where(eq(minderObservations.id,checked.minder!.id))).length,0);

  // Future-dated work cannot become a record and never resolves a deferral.
  const pending=await createDeferral('camry',{id:crypto.randomUUID(),taskId:'cabin-filter',reason:'Synthetic: later'});
  await rejects(createSession(crypto.randomUUID(),'camry',[task('cabin-filter')],newWork('2030-01-01',null),true),400,/future/);
  const planned=await start('camry',[task('cabin-filter','record')],newWork('2030-01-01',null));
  await rejects(saveSession(planned.id,'camry',0,{...planned.work,odometer:70000,taskStates:{'cabin-filter':'done'}},true,false),400,/future/);
  assert.equal((await db().select().from(deferrals).where(eq(deferrals.id,pending.id)))[0].status,'open');
});

test('integration fixes: guided and recorded spark plugs and rotations, draft deletion with a deferral, reopened deferrals, mirrored Minder entries',async()=>{
  const today=localDate();
  // Spark plugs and rotation are guided walkthroughs like any other job; recording them stays available.
  const sparkPlugs=catalog.camry.plugs;
  const guidedPlugs=await start('camry',[task('plugs')],newWork(today,62000));
  assert.deepEqual((await saveSession(guidedPlugs.id,'camry',0,{...guidedPlugs.work,taskStates:{plugs:'done'},results:walked(sparkPlugs)},true,false)).work.taskEvidence,{plugs:'guided'});
  const plugs=await start('camry',[task('plugs','record')],newWork(today,62000));
  assert.deepEqual((await saveSession(plugs.id,'camry',0,{...plugs.work,taskStates:{plugs:'done'}},true,false)).work.taskEvidence,{plugs:'recorded'});

  // A guided rotation finishes like a record of one (logged, outcome fixed). Tire moves are only written during a guided
  // rotation and must match the current plan; a record or shop rotation never carries them.
  const rotate=catalog.camry.rotate;
  assert.equal(rotate.steps[0].id,'plan-pattern');
  assert(rotate.steps.some(step=>step.id==='raise-support-all')&&rotate.steps.some(step=>step.guide?.from?.includes('lower-car')));
  const guidedRotation=await start('camry',[task('rotate')],newWork(today,62000));
  const fakePlan={setup:(await import('../src/domain/rotation')).blankSetup(),vehicle:'camry' as const,tires:{LF:'a',RF:'b',LR:'c',RR:'d'},previous:null};
  const moves={plan:fakePlan,stages:{LF:0,RF:0,LR:0,RR:0},grounded:false,tpms:false};
  await rejects(saveSession(guidedRotation.id,'camry',0,{...guidedRotation.work,rotation:moves},false,false),409,/Reload the rotation plan/);
  await rejects(saveSession(guidedRotation.id,'camry',0,{...guidedRotation.work,taskStates:{rotate:'done'},results:walked(rotate)},true,false),400,/Confirm installation/);
  const {makePlan}=await import('../src/domain/rotation');
  const overview=await getOverview('camry');
  const confirmed={plan:makePlan('camry',overview.setup!,overview.sessions,overview.entries.filter(row=>row.kind==='replacement'),today),
    stages:{LF:4,RF:4,LR:4,RR:4},grounded:true,tpms:true};
  const rotated=await saveSession(guidedRotation.id,'camry',0,{...guidedRotation.work,rotation:confirmed,taskStates:{rotate:'done'},results:walked(rotate)},true,false);
  assert.deepEqual(rotated.work.taskEvidence,{rotate:'guided'});
  assert.ok(rotated.work.rotationLoggedAt);
  const shopRotation=await start('camry',[task('rotate','professional')],newWork(today,62000,{performedBy:'Dealership'}));
  await rejects(saveSession(shopRotation.id,'camry',0,{...shopRotation.work,rotation:moves},false,false),400,/guided rotation/);
  await clearDrafts('camry');
  const yesterday=new Date(Date.parse(today+'T00:00:00Z')-864e5).toISOString().slice(0,10);
  for(const mode of ['record','professional'] as const){
    const rotation=await start('camry',[task('rotate',mode)],newWork(today,62000,mode==='professional'?{performedBy:'Dealership'}:{}));
    const sent={...rotation.work,taskStates:{rotate:'done' as const}};
    const finished=await saveSession(rotation.id,'camry',0,sent,true,false);
    assert.deepEqual(finished.work.taskEvidence,{rotate:mode==='record'?'recorded':'shop-document'},mode);
    // Logged like a historical rotation: tire identity changed, so its date and outcome are fixed.
    assert.ok(finished.work.rotationLoggedAt,mode);
    assert.equal((await saveSession(rotation.id,'camry',0,sent,true,false)).revision,finished.revision,'a retried finish returns the saved record');
    await rejects(saveSession(rotation.id,'camry',finished.revision,{...finished.work,date:yesterday},false,true),400,/date is fixed/);
    await rejects(saveSession(rotation.id,'camry',finished.revision,{...finished.work,taskStates:{rotate:'deferred'},reasons:{rotate:'Synthetic'}},false,true),400,/Wheel positions can’t change/);
  }
  // A deferred rotation on a finished record cannot be corrected into one either.
  const skipped=await start('camry',[task('rotate','record'),task('wipers','record')],newWork(today,62000));
  const left=await saveSession(skipped.id,'camry',0,{...skipped.work,taskStates:{rotate:'deferred',wipers:'done'},reasons:{rotate:'Synthetic'}},true,false);
  assert.equal(left.work.rotationLoggedAt,undefined);
  await rejects(saveSession(skipped.id,'camry',left.revision,{...left.work,taskStates:{rotate:'done',wipers:'done'},reasons:{}},false,true),400,/Wheel positions can’t change/);

  // Deleting a draft a deferral names unlinks the deferral instead of failing.
  const {DELETE}=await import('../src/app/api/[[...path]]/route');
  const {NextRequest}=await import('next/server');
  const draft=await start('crv',[task('wipers','record')],newWork(today,null,{stage:'plan'}));
  const linked=await createDeferral('crv',{id:crypto.randomUUID(),taskId:'wipers',reason:'Synthetic: deferred from a plan',sessionId:draft.id});
  const path=['vehicle','crv','sessions',draft.id];
  const response=await DELETE(new NextRequest('http://local/api/'+path.join('/'),{method:'DELETE'}),{params:Promise.resolve({path})});
  assert.equal(response.status,200,JSON.stringify(await response.clone().json()));
  const [kept]=await db().select().from(deferrals).where(eq(deferrals.id,linked.id));
  assert.deepEqual([kept.status,kept.sessionId],['open',null]);
  await withdrawDeferral('crv',linked.id,{revision:kept.revision,status:'withdrawn'});

  // A deferral resolved by a session reopens when a correction makes that task no longer done.
  const deferred=await createDeferral('crv',{id:crypto.randomUUID(),taskId:'engine-filter',reason:'Synthetic: part on order'});
  const job=await start('crv',[task('engine-filter','record'),task('wipers','record')],newWork(today,62000));
  const done=await saveSession(job.id,'crv',0,{...job.work,taskStates:{'engine-filter':'done',wipers:'done'}},true,false);
  const status=async(id:string)=>(await db().select().from(deferrals).where(eq(deferrals.id,id)))[0];
  assert.deepEqual([(await status(deferred.id)).status,(await status(deferred.id)).resolvedSessionId],['resolved',job.id]);
  const undone=await saveSession(job.id,'crv',done.revision,{...done.work,taskStates:{'engine-filter':'deferred',wipers:'done'},reasons:{'engine-filter':'Synthetic: not done after all'}},false,true);
  let row=await status(deferred.id);
  assert.deepEqual([row.status,row.resolvedSessionId,row.resolvedOn],['open',null,null]);
  assert.equal((await loadNeedsInput('crv',today)).deferrals.some(item=>item.id===deferred.id),true);
  // Correcting it back resolves it again; a newer open deferral for the task makes the old one withdrawn instead.
  const redone=await saveSession(job.id,'crv',undone.revision,{...undone.work,taskStates:{'engine-filter':'done',wipers:'done'},reasons:{}},false,true);
  assert.equal((await status(deferred.id)).status,'resolved');
  const newer=await createDeferral('crv',{id:crypto.randomUUID(),taskId:'engine-filter',reason:'Synthetic: newer decision'});
  assert.equal((await status(newer.id)).status,'open');
  await saveSession(job.id,'crv',redone.revision,{...redone.work,taskStates:{'engine-filter':'deferred',wipers:'done'},reasons:{'engine-filter':'Synthetic'}},false,true);
  row=await status(deferred.id);
  assert.deepEqual([row.status,row.resolvedSessionId,row.resolvedOn],['withdrawn',null,null]);
  assert.equal((await status(newer.id)).status,'open');

  // Two corrections racing on the deferral lock: B undoes the work on the resolving session, so the other finished session
  // takes over the resolution (a foreign-key KEY SHARE on it) while A, a correction of that session, waits for the lock.
  const battery=await createDeferral('camry',{id:crypto.randomUUID(),taskId:'battery',reason:'Synthetic: tester unavailable'});
  const recordBattery=async()=>{
    const job=await start('camry',[task('battery','record')],newWork(today,62000));
    return saveSession(job.id,'camry',0,{...job.work,taskStates:{battery:'done'}},true,false);
  };
  const resolving=await recordBattery();
  const other=await recordBattery();
  assert.equal((await status(battery.id)).resolvedSessionId,resolving.id);
  let release=()=>{};
  const held=new Promise<void>(resolve=>{release=resolve;});
  let locked=()=>{};
  const holding=new Promise<void>(resolve=>{locked=resolve;});
  const blocker=db().transaction(async tx=>{
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${'deferral/camry'}))`);
    locked();
    await held;
  });
  await holding;
  const pause=()=>new Promise(resolve=>setTimeout(resolve,300));
  const b=saveSession(resolving.id,'camry',resolving.revision,{...resolving.work,taskStates:{battery:'deferred'},reasons:{battery:'Synthetic: not done'}},false,true);
  await pause();
  const a=saveSession(other.id,'camry',other.revision,{...other.work,provider:'Synthetic provider'},false,true);
  await pause();
  release();
  await blocker;
  const outcomes=await Promise.allSettled([b,a]);
  assert.deepEqual(outcomes.map(outcome=>outcome.status==='rejected'?String(outcome.reason):'ok'),['ok','ok']);
  assert.deepEqual([(await status(battery.id)).status,(await status(battery.id)).resolvedSessionId],['resolved',other.id]);

  // The Minder entry mirrored by a check-in (derived id) cannot be edited away from its observation.
  const checked=await checkIn('crv',{id:crypto.randomUUID(),date:today,miles:62010,minder:{rawCode:'B1',oilLifePct:5}});
  const mirror=(await getOverview('crv')).entries.find(item=>item.kind==='minder'&&item.date===today&&item.title==='B1');
  assert(mirror&&mirror.id!==checked.minder!.id);
  await rejects(saveEntry({...mirror,title:'B2'}),400,/Saved readings can’t be edited/);
  await rejects(saveEntry({...mirror,quantity:50}),400,/Saved readings can’t be edited/);
  await rejects(saveEntry({...mirror,odometer:62020}),400,/Saved readings can’t be edited/);
  assert.equal((await saveEntry({...mirror,notes:'Synthetic note'})).notes,'Synthetic note');
});

test('one service in progress per vehicle; records, shop wheel reports and the other vehicle are not blocked',async()=>{
  const today=localDate();
  await clearDrafts('camry');
  await clearDrafts('crv');
  const {POST}=await import('../src/app/api/[[...path]]/route');
  const {NextRequest}=await import('next/server');
  const post=async(vid:VehicleId,body:unknown)=>{
    const path=['vehicle',vid,'sessions'];
    const response=await POST(new NextRequest('http://local/api/'+path.join('/'),{method:'POST',body:JSON.stringify(body)}),{params:Promise.resolve({path})});
    return {status:response.status,data:await response.json()};
  };
  const body=(id:string)=>({id,historical:false,work:newWork(today,null,{stage:'prepare'}),tasks:[task('wipers','record')]});
  const first=crypto.randomUUID();
  assert.equal((await post('camry',body(first))).status,201);
  const second=await post('camry',body(crypto.randomUUID()));
  assert.equal(second.status,409);
  assert.deepEqual([second.data.error,second.data.draftId],['This car already has a job in progress. Finish or cancel it first.',first]);
  const retried=await post('camry',body(first));
  assert.deepEqual([retried.status,retried.data.id],[201,first],'A retried create returns the same draft.');

  const logged=await createSession(crypto.randomUUID(),'camry',[task('wipers')],newWork(today,null),true);
  assert.equal(logged.status,'finished');
  const report=await createSession(crypto.randomUUID(),'camry',[task('brakes')],
    newWork(today,null,{performedBy:'Independent shop',wheelAccess:'shop-report',wheelReport:'Synthetic shop report'}),false);
  assert.equal(report.status,'draft');
  assert.equal((await createSession(crypto.randomUUID(),'crv',[task('wipers','record')],newWork(today,null),false)).status,'draft');

  // With the shop report still open, two concurrent starts create exactly one service.
  await deleteDraft(first,'camry');
  const racing=await Promise.allSettled([1,2].map(()=>createSession(crypto.randomUUID(),'camry',[task('wipers','record')],newWork(today,null),false)));
  assert.deepEqual(racing.map(outcome=>outcome.status).sort(),['fulfilled','rejected']);
  const refused=racing.find(outcome=>outcome.status==='rejected') as PromiseRejectedResult;
  assert(refused.reason instanceof RequestError&&refused.reason.status===409);
  await clearDrafts('camry');
  await clearDrafts('crv');
});

test('a finished record keeps every task accounted for; a done Camry reset is the scheduled reminder reset',async()=>{
  const today=localDate();
  const job=await start('camry',[task('wipers','record'),task('cabin-filter','record')],newWork(today,62100));
  const done=await saveSession(job.id,'camry',0,{...job.work,taskStates:{wipers:'done','cabin-filter':'done'}},true,false);
  for(const taskStates of [{wipers:'done','cabin-filter':'pending'},{wipers:'done'}] as Work['taskStates'][])
    await rejects(saveSession(job.id,'camry',done.revision,{...done.work,taskStates},false,true),400,/has to be done, deferred or skipped/);
  const deferred=await saveSession(job.id,'camry',done.revision,{...done.work,taskStates:{wipers:'done','cabin-filter':'deferred'},reasons:{'cabin-filter':'Synthetic'}},false,true);
  assert.equal(deferred.work.taskStates['cabin-filter'],'deferred');

  // A record entered after the fact: its reset is left unstated and may stay so, but no stated task can be cleared.
  const logged=await createSession(crypto.randomUUID(),'camry',[task('wipers'),task('reset')],newWork(today,null),true);
  assert.equal(logged.work.taskStates.reset,undefined);
  await rejects(saveSession(logged.id,'camry',0,{...logged.work,taskStates:{wipers:'pending'}},false,true),400,/has to be done, deferred or skipped/);
  await rejects(saveSession(logged.id,'camry',0,{...logged.work,taskStates:{}},false,true),400,/has to be done, deferred or skipped/);
  await rejects(saveSession(logged.id,'camry',0,{...logged.work,taskStates:{wipers:'done',reset:'pending'}},false,true),400,/has to be done, deferred or skipped/);
  const noted=await saveSession(logged.id,'camry',0,{...logged.work,notes:'Synthetic note'},false,true);
  assert.deepEqual([noted.work.taskStates.reset,noted.work.resets],[undefined,[]]);
  // Correcting it to a done reset records the scheduled reset; undoing the reset removes it with the reset.
  const reset=await saveSession(logged.id,'camry',noted.revision,{...noted.work,taskStates:{...noted.work.taskStates,reset:'done'}},false,true);
  assert.deepEqual(reset.work.resets,['scheduled']);
  await rejects(saveSession(logged.id,'camry',reset.revision,{...reset.work,taskStates:{...reset.work.taskStates,reset:'deferred'}},false,true),400,/reminder/);
  const undone=await saveSession(logged.id,'camry',reset.revision,{...reset.work,resets:[],taskStates:{...reset.work.taskStates,reset:'deferred'},reasons:{reset:'Synthetic'}},false,true);
  assert.deepEqual(undone.work.resets,[]);

  const service=await start('camry',[task('reset','record'),task('wipers','record')],newWork(today,62100));
  const sent={...service.work,taskStates:{reset:'done' as const,wipers:'done' as const}};
  const finished=await saveSession(service.id,'camry',0,sent,true,false);
  assert.deepEqual(finished.work.resets,['scheduled']);
  assert.equal((await saveSession(service.id,'camry',0,sent,true,false)).revision,finished.revision,'A retried finish stays idempotent.');
  const left=await start('camry',[task('reset','record'),task('wipers','record')],newWork(today,62100));
  assert.deepEqual((await saveSession(left.id,'camry',0,{...left.work,taskStates:{reset:'deferred',wipers:'done'},reasons:{reset:'Synthetic'}},true,false)).work.resets,[]);
  // A Honda reset never says which Minder items were done.
  const honda=await start('crv',[task('reset','record'),task('wipers','record')],newWork(today,62100));
  assert.deepEqual((await saveSession(honda.id,'crv',0,{...honda.work,taskStates:{reset:'done',wipers:'done'}},true,false)).work.resets,[]);
});

test('a mixed DIY and shop visit keeps each task\'s shop through finish and correction',async()=>{
  const today=localDate();
  const mixed=await start('camry',[task('wipers','record'),task('brake-fluid','professional')],newWork(today,62100));
  const providers={'brake-fluid':'Synthetic Brake Shop'};
  const ended=await saveSession(mixed.id,'camry',0,{...mixed.work,taskProviders:providers,taskStates:{wipers:'done','brake-fluid':'done'}},true,false);
  assert.deepEqual(ended.work.taskProviders,providers);
  assert.equal(performerLabel(ended),'DIY + Synthetic Brake Shop');
  const fixed=await saveSession(mixed.id,'camry',ended.revision,{...ended.work,taskProviders:{'brake-fluid':'Synthetic Other Shop'}},false,true);
  assert.deepEqual(fixed.work.taskProviders,{'brake-fluid':'Synthetic Other Shop'});
  assert.equal(performerLabel({...fixed,work:{...fixed.work,provider:'Synthetic Named Shop'}}),'Synthetic Named Shop');
  const logged=await createSession(crypto.randomUUID(),'camry',[task('brake-fluid'),task('cabin-filter')],
    newWork(today,null,{performedBy:'Independent shop',taskProviders:{'brake-fluid':'Synthetic Brake Shop','cabin-filter':'Synthetic Filter Shop'}}),true);
  assert.deepEqual(logged.work.taskProviders,{'brake-fluid':'Synthetic Brake Shop','cabin-filter':'Synthetic Filter Shop'});
  assert.equal(performerLabel(logged),logged.tasks.map(row=>logged.work.taskProviders[row.procedure.id]).join(', '),'No DIY prefix on a shop record.');
  assert.equal(performerLabel({...logged,work:{...logged.work,taskProviders:{}}}),'Independent shop');
});

test('record fields: known fields of the right kind and range, kept with a finished record and changed only by correction',async()=>{
  const today=localDate();
  const oil=catalog.crv['oil-filter'];
  // A new draft starts empty; a record entered after the fact may carry its values.
  await rejects(createSession(crypto.randomUUID(),'crv',[task('oil-filter','record')],newWork(today,62200,{recordFields:{'oil-filter':{'drain-torque':40}}}),false),400,/empty work record/);
  const job=await start('crv',[task('oil-filter','record'),task('fluids','record')],newWork(today,62200));
  const values={'oil-grade':'0W-20 synthetic (synthetic test)','drain-torque':40,'washer-replaced':true,'leak-check':'Dry after the run'};
  const save=(recordFields:Work['recordFields'])=>saveSession(job.id,'crv',0,{...job.work,recordFields},false,false);
  await rejects(save({cvt:{fluid:'HCF-2'}}),400,/Unknown task/);
  await rejects(save({'oil-filter':{'tire-pressure':32}}),400,/does not belong to Change oil and filter/);
  await rejects(save({'oil-filter':{'drain-torque':'40'}}),400,/Drain plug torque: enter a number/);
  await rejects(save({'oil-filter':{'drain-torque':-1}}),400,/Drain plug torque: enter at least 0 ft-lbs/);
  await rejects(save({'oil-filter':{'washer-replaced':'yes'}}),400,/answer yes or no/);
  await rejects(save({'oil-filter':{'leak-check':' '}}),400,/leave it out/);
  const draft=await save({'oil-filter':values,fluids:{level:'Between the marks'}});
  const finished=await saveSession(job.id,'crv',draft.revision,{...draft.work,taskStates:{'oil-filter':'done',fluids:'done'}},true,false);
  assert.deepEqual(finished.work.recordFields['oil-filter'],values);
  assert.deepEqual(finished.work.taskEvidence,{'oil-filter':'recorded',fluids:'recorded'});
  assert.deepEqual(serviceDetails(finished,oil),['Oil used (grade and brand): 0W-20 synthetic (synthetic test)','Drain plug torque: 30 ft-lbs','New drain washer fitted: yes','Leak check result: Dry after the run']);
  // A recorded check with values shows them, never a condition.
  const fluidRow=reportRows(finished).find(row=>row.label===catalog.crv.fluids.title)!;
  assert.deepEqual([fluidRow.statusLabel,fluidRow.result.status,fluidRow.readings],['Checked, values recorded','gray',['Level against the marks: Between the marks']]);
  await rejects(saveSession(job.id,'crv',finished.revision,{...finished.work,recordFields:{}},false,false),409,/Edit service record/);
  await rejects(saveSession(job.id,'crv',finished.revision,{...finished.work,recordFields:{'oil-filter':{...values,'drain-torque':'41'}}},false,true),400,/enter a number/);
  const corrected=await saveSession(job.id,'crv',finished.revision,{...finished.work,recordFields:{'oil-filter':{...values,'drain-torque':41}}},false,true);
  assert.equal(corrected.work.recordFields['oil-filter']['drain-torque'],41);
  // Historical records validate the same way.
  await rejects(createSession(crypto.randomUUID(),'crv',[task('oil')],newWork(today,null,{recordFields:{oil:{'oil-grade':12}}}),true),400,/enter text/);
  const logged=await createSession(crypto.randomUUID(),'crv',[task('oil')],newWork(today,null,{performedBy:'Independent shop',recordFields:{oil:{'drain-torque':40}}}),true);
  assert.deepEqual([logged.work.taskEvidence.oil,logged.work.recordFields.oil],['shop-document',{'drain-torque':40}]);
});

test('a guided fluid check finishes with the oil dipstick step; an unread dipstick leaves it unfinished',async()=>{
  const today=localDate();
  const fluids=catalog.crv.fluids;
  // No warm-up step: the owner checks oil cold (owner decision), so the dipstick and top-up close the check.
  assert.deepEqual(fluids.steps.slice(-2).map(step=>step.id),['oil-dipstick','oil-top-up']);
  const job=await start('crv',[task('fluids')],newWork(today,62300));
  const unread=walked(fluids);
  unread[resultKey('fluids','oil-dipstick','Vehicle')]={...unread[resultKey('fluids','oil-dipstick','Vehicle')],status:'gray'};
  await rejects(saveSession(job.id,'crv',0,{...job.work,taskStates:{fluids:'done'},results:unread},true,false),400,/mark the ones you couldn’t reach as not inspected/);
  await rejects(saveSession(job.id,'crv',0,{...job.work,results:walked(fluids,'green',{'oil-top-up':{added:250}})},false,false),400,/does not belong to the selected step/);
  const done=await saveSession(job.id,'crv',0,{...job.work,taskStates:{fluids:'done'},results:walked(fluids,'green')},true,false);
  assert.deepEqual(done.work.taskEvidence,{fluids:'guided'});
  const rows=reportRows(done);
  const action=fluids.steps.find(step=>!observationStep(step))!;
  assert(!rows.some(row=>row.label===action.label),'Action steps are not reported as inspections.');
  assert.equal(rows.find(row=>row.label===fluids.steps.find(step=>step.id==='oil-dipstick')!.label)?.result.status,'green');
});

test('a guided rotation can record its tire moves against the current plan, and they carry into the next plan',async()=>{
  const today=localDate();
  const {getSetup,saveSetup}=await import('../src/server/setup');
  const {makePlan,pattern}=await import('../src/domain/rotation');
  const {replacements}=await import('../src/server/component-history');
  const vid='crv' as const;
  const {setupRevision,setup:saved}=await getSetup(vid);
  const base=saved??(await import('../src/domain/rotation')).blankSetup();
  await saveSetup(vid,setupRevision,{...base,frontSize:'235/60R18',rearSize:'235/60R18',direction:'unmarked',fit:'original-interchangeable',installedDate:'2026-01-01'});
  const planNow=async()=>{
    const {setup}=await getSetup(vid);
    const history=await db().select().from(sessions).where(eq(sessions.vehicleId,vid));
    return makePlan(vid,setup!,history,await replacements(db(),vid,today),today);
  };
  const plan=await planNow();
  const job=await start(vid,[task('rotate')],newWork(today,62400));
  const moves={plan,stages:{LF:4,RF:4,LR:4,RR:4},grounded:true,tpms:true};
  await rejects(saveSession(job.id,vid,0,{...job.work,rotation:{...moves,stages:{LF:4,RF:0,LR:0,RR:0},grounded:false}},false,false),400,/Take off the wheel/);
  const midway=await saveSession(job.id,vid,0,{...job.work,rotation:{...moves,tpms:false,stages:{LF:3,RF:3,LR:3,RR:3}}},false,false);
  await rejects(saveSession(job.id,vid,midway.revision,{...midway.work,taskStates:{rotate:'done'},results:walked(catalog[vid].rotate)},false,false),400,/Confirm installation/);
  const done=await saveSession(job.id,vid,midway.revision,{...midway.work,rotation:moves,taskStates:{rotate:'done'},results:walked(catalog[vid].rotate)},true,false);
  assert.deepEqual(done.work.rotation,moves);
  await rejects(saveSession(job.id,vid,done.revision,{...done.work,rotation:undefined},false,true),400,/guided rotation/);
  const route=pattern(vid,plan.setup)!;
  const next=await planNow();
  for(const corner of ['LF','RF','LR','RR'] as const)assert.equal(next.tires[route[corner]],plan.tires[corner],'each tire follows the rotation pattern');
});

test('a service removed from History stops its odometer reading counting, and restoring it brings it back',async()=>{
  // Cleanup chunk 3: removed Camry visits kept driving the odometer with their 80,020 mi reading.
  const vid='crv',asOf=localDate(),latest=async()=>(await loadNeedsInput(vid,asOf)).odometer?.miles??null;
  const before=await latest();
  const record=await createSession(crypto.randomUUID(),vid,[task('wipers')],newWork(localDate(),99_000),true);
  assert.equal(await latest(),99_000);
  assert.equal((await car(vid)).odometer,99_000);
  await setServiceRemoved(record.id,vid,record.revision,true);
  assert.equal(await latest(),before,'A removed service no longer sets the current reading.');
  assert.notEqual((await car(vid)).odometer,99_000,'The vehicle cache drops it too.');
  await setServiceRemoved(record.id,vid,record.revision+1,false);
  assert.equal(await latest(),99_000,'Restoring the service brings its reading back.');
  assert.equal((await car(vid)).odometer,99_000);
});
