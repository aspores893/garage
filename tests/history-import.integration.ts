// Imported service history applied to a database (docs/PLANNING-CONTRACTS.md §5). Synthetic fixture only.
// Run: scripts/test-db.sh hist node --import tsx --test tests/history-import.integration.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {and,count,eq,isNull} from 'drizzle-orm';
import {db} from '../src/server/db';
import {buildImportPlan,type PlannedService} from '../src/domain/history-import';
import {evaluateNeeds} from '../src/domain/needs';
import {localDate,session,work,type VehicleId} from '../src/domain/model';
import {runImport} from '../src/server/history-import';
import {checkIn,loadNeedsInput} from '../src/server/planning';
import {createSession,RequestError,saveSession} from '../src/server/store';
import {deferrals,historyImports,odometerReadings,sessions,vehicles} from '../src/server/schema';

assert.equal(new URL(process.env.DATABASE_URL??'http://local/').pathname,'/garage_hist_test','Use the disposable garage_hist_test database.');
const fixture=JSON.parse(readFileSync(new URL('./fixtures/history-synthetic.json',import.meta.url),'utf8'));
const today=localDate();
const plan=buildImportPlan(fixture,{today});
const service=(vehicle:VehicleId,date:string)=>plan.events.find((event):event is PlannedService=>event.kind==='service'&&event.vehicle===vehicle&&event.date===date)!;
const car=async(vid:VehicleId)=>(await db().select().from(vehicles).where(eq(vehicles.id,vid)))[0].data;
const totals=async()=>({
  sessions:(await db().select({n:count()}).from(sessions))[0].n,
  imports:(await db().select({n:count()}).from(historyImports))[0].n,
  readings:(await db().select({n:count()}).from(odometerReadings))[0].n,
});
const keys=(lines:{importKey:string}[])=>lines.map(item=>item.importKey).sort();
const needsOf=async(vid:VehicleId)=>evaluateNeeds(await loadNeedsInput(vid,today));
const open=(result:Awaited<ReturnType<typeof needsOf>>,task:string)=>result.items.filter(item=>item.taskId===task&&['due','overdue','unknown'].includes(item.category));
test.after(()=>db().$client.end());

test('synthetic history imports once, keeps owner data first, and credits needs',async()=>{
  assert.deepEqual(plan.errors,[]);
  // Owner data before the import: a newer odometer reading and a manual record of the same day as one visit.
  await checkIn('camry',{id:crypto.randomUUID(),date:'2026-06-01',miles:40000});
  const manual=crypto.randomUUID();
  await createSession(manual,'camry',[{id:'rotate',reason:'Synthetic manual record',milestone:null}],
    work.parse({date:'2026-03-02',odometer:38000,performedBy:'Independent shop'}),true);
  // Open deferrals: one made before an imported visit that did the work (resolved by it), one made after (stays open).
  const [earlier,later]=[crypto.randomUUID(),crypto.randomUUID()];
  await db().insert(deferrals).values([
    {id:earlier,vehicleId:'crv',taskId:'diff',reason:'Synthetic deferral',deferredOn:'2024-06-01',status:'open'},
    {id:later,vehicleId:'crv',taskId:'brake-fluid',reason:'Synthetic deferral',deferredOn:'2026-01-01',status:'open'}]);
  const before=await needsOf('camry');
  assert.ok(open(before,'oil-filter').length,'without history the oil change is not established');

  const empty=await totals();
  const dry=await runImport(plan,{dryRun:true});
  assert.equal(dry.created.length,7);
  assert.deepEqual(await totals(),empty,'a dry run writes nothing');

  const first=await runImport(plan);
  assert.equal(first.created.length,7,'8 visits less the same-day duplicate');
  assert.deepEqual(keys(first.duplicates),['carfax:camry:service:2026-03-02:synthetic-prairie-lube']);
  assert.equal(first.duplicates[0].sessionId,manual);
  assert.equal(first.administrative.created.length,4);
  assert.deepEqual(keys(first.readingsSkipped),['carfax:camry:service:2026-05-01:synthetic-prairie-lube'],'41,500 on May 1 contradicts 40,000 on June 1');
  assert.deepEqual([first.unchanged.length,first.changedInSource.length],[0,0]);

  // The newer owner reading stays the Camry odometer; the CR-V cache follows its latest imported visit, never the
  // later administrative event's mileage.
  assert.deepEqual([(await car('camry')).odometer,(await car('camry')).asOf],[40000,'2026-06-01']);
  assert.deepEqual([(await car('crv')).odometer,(await car('crv')).asOf],[21000,'2025-02-14']);
  const imported=await db().select().from(odometerReadings).where(eq(odometerReadings.source,'import'));
  assert.equal(imported.length,5,'six visits with mileage, one inconsistent');
  const delivery=service('camry','2025-03-04');
  const [deliveryRow]=await db().select().from(sessions).where(eq(sessions.id,delivery.sessionId));
  assert.equal(session.parse(deliveryRow).work.odometer,null,'missing mileage stays null');
  assert.equal(imported.filter(row=>row.sessionId===delivery.sessionId).length,0);

  // Records: finished, imported evidence, provenance, rotation without positions.
  const visit=service('camry','2026-04-20');
  const record=session.parse((await db().select().from(sessions).where(eq(sessions.id,visit.sessionId)))[0]);
  assert.equal(record.status,'finished');
  assert.deepEqual(record.work.provenance,visit.provenance);
  assert.ok(Object.values(record.work.taskEvidence).every(value=>value==='import'));
  assert.deepEqual(record.work.results,{});
  assert.ok(record.work.rotationLoggedAt);
  const admin=await db().select().from(historyImports).where(and(eq(historyImports.kind,'administrative'),isNull(historyImports.sessionId)));
  assert.equal(admin.length,4);
  assert.equal((await db().select().from(odometerReadings).where(eq(odometerReadings.miles,26000))).length,0,'administrative mileage is not a reading');

  // Wheel-area inspections from a shop visit follow the manual historical path.
  const brakes=session.parse((await db().select().from(sessions).where(eq(sessions.id,service('crv','2025-02-14').sessionId)))[0]);
  assert.equal(brakes.work.wheelAccess,'grounded');
  assert.ok(brakes.work.componentInstances&&Object.keys(brakes.work.componentInstances).length>0,'component instances are snapshotted');
  assert.deepEqual(brakes.work.results,{});
  assert.equal(record.work.componentInstances,undefined,'a visit without wheel-area tasks has no component snapshot');

  // Deferrals: resolved only by an imported visit on or after the deferral date.
  const deferred=Object.fromEntries((await db().select().from(deferrals).where(eq(deferrals.vehicleId,'crv'))).map(row=>[row.id,row]));
  assert.deepEqual([deferred[earlier].status,deferred[earlier].resolvedSessionId,deferred[earlier].resolvedOn],['resolved',brakes.id,'2025-02-14']);
  assert.deepEqual([deferred[later].status,deferred[later].resolvedSessionId],['open',null]);

  // Second run: nothing new.
  const after=await totals();
  const second=await runImport(plan);
  assert.equal(second.created.length,0);
  assert.equal(second.unchanged.length,7);
  assert.equal(second.administrative.unchanged.length,4);
  assert.equal(second.duplicates.length,1);
  assert.deepEqual(await totals(),after);

  // A changed source record is reported and not applied.
  const changed=structuredClone(fixture);
  changed.vehicles.camry.services[4].items.push('Brakes checked');
  const third=await runImport(buildImportPlan(changed,{today}));
  assert.deepEqual(keys(third.changedInSource),[visit.importKey]);
  assert.deepEqual(session.parse((await db().select().from(sessions).where(eq(sessions.id,visit.sessionId)))[0]).tasks,record.tasks);
  assert.deepEqual(await totals(),after);

  // Finished imported records change only through the correction path, which keeps provenance.
  const corrected=await saveSession(record.id,'camry',record.revision,{...record.work,notes:'Synthetic note'},false,true);
  assert.deepEqual(corrected.work.provenance,record.work.provenance);
  assert.deepEqual(corrected.work.taskEvidence,record.work.taskEvidence);
  await assert.rejects(saveSession(record.id,'camry',corrected.revision,{...corrected.work,provenance:undefined},false,true),
    (cause:unknown)=>cause instanceof RequestError&&/Imported history can’t be changed/.test(cause.message));
  await assert.rejects(saveSession(record.id,'camry',corrected.revision,{...corrected.work,notes:'x'},false,false),
    (cause:unknown)=>cause instanceof RequestError&&cause.status===409);
  // A correction never leaves an imported task pending or unstated.
  const {['cabin-filter']:_dropped,...withoutFilter}=corrected.work.taskStates;
  for(const taskStates of [{...corrected.work.taskStates,'cabin-filter':'pending' as const},withoutFilter])
    await assert.rejects(saveSession(record.id,'camry',corrected.revision,{...corrected.work,taskStates},false,true),
      (cause:unknown)=>cause instanceof RequestError&&cause.status===400&&/has to be done, deferred or skipped/.test(cause.message));
  // An owner's mileage correction is the owner's reading, not the import's.
  assert.ok(corrected.work.odometer!==null);
  const remeasured=await saveSession(record.id,'camry',corrected.revision,{...corrected.work,odometer:corrected.work.odometer+1},false,true);
  const [own]=await db().select().from(odometerReadings).where(and(eq(odometerReadings.sessionId,record.id),isNull(odometerReadings.supersededBy)));
  assert.equal(own.miles,corrected.work.odometer+1);
  assert.equal(own.source,'record');
  await saveSession(record.id,'camry',remeasured.revision,{...remeasured.work,odometer:corrected.work.odometer},false,true);

  // Needs: imported oil change, rotation and cabin filter at 39,600 satisfy the 40,000 point.
  const camry=await needsOf('camry');
  for(const task of ['oil-filter','rotate','cabin-filter']){
    assert.deepEqual(open(camry,task),[],`${task} is credited`);
    assert.equal(camry.lastDocumented[task]?.sessionId,visit.sessionId,task);
    assert.equal(camry.lastDocumented[task]?.evidence,'import',task);
    assert.equal(camry.lastDocumented[task]?.provider,'Synthetic Westfield Toyota',task);
  }
  assert.equal(camry.lastDocumented['cabin-filter']?.qualifier,'replaced-or-cleaned');
  assert.ok(!['due','overdue'].includes(camry.items.find(item=>item.taskId==='rotate')?.category??'upcoming'));

  const crv=await needsOf('crv');
  assert.ok(crv.blockers.some(blocker=>blocker.kind==='enter-minder-code'),'imported resets never stand in for a Minder observation');
  assert.ok(!crv.items.some(item=>item.basis==='honda-minder'));
  assert.equal(crv.lastDocumented.diff?.evidence,'import');
  assert.equal(crv.lastDocumented.cvt,undefined,'no CVT service inferred');
  assert.equal(crv.lastDocumented['engine-filter']?.qualifier,'interpreted');

  // Administrative rows never credit anything: the 2025-09-01 administrative "Tires rotated" is not a rotation, and every
  // credited record is a service session.
  assert.equal(crv.lastDocumented.rotate?.date,'2024-02-10');
  const serviceSessions=new Set([...(await db().select({id:sessions.id}).from(sessions)).map(row=>row.id)]);
  for(const result of [camry,crv])for(const last of Object.values(result.lastDocumented))assert.ok(serviceSessions.has(last.sessionId));
  const input=await loadNeedsInput('camry',today);
  assert.equal(input.sessions.length,6,'5 imported Camry visits and the manual record');
});
