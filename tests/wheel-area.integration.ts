import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import {reportRows} from '../src/server/report-rows';
import {db} from '../src/server/db';
import {and,eq} from 'drizzle-orm';
import {createSession,deleteDraft,getSession,saveSession} from '../src/server/store';
import {sessionAudit,sessions} from '../src/server/schema';
import {saveEntry} from '../src/server/records';
import {priorPhotos,upload} from '../src/server/files';
import {emptyResult,entry,resultKey,servicePhotoStep,work} from '../src/domain/model';
import {walkthroughSteps} from '../src/domain/walkthrough';
import {tireStep} from '../src/domain/tire-inspection';
import {wheelInstance} from '../src/domain/wheel-area';

assert.equal(new URL(process.env.DATABASE_URL??'http://local/').pathname,'/garage_wheel_area_test',
  'Use a fresh disposable garage_wheel_area_test database.');
const date='2026-11-20';
const vid='crv';
const job=(...ids:string[])=>ids.map(id=>({id,reason:'Synthetic integration test only',milestone:null}));
const initial=(at=date)=>work.parse({date:at,odometer:61234,performedBy:'DIY'});
/** One service in progress per vehicle: clear the earlier draft (the owner's "Clear session") before starting another. */
const clearDrafts=async()=>{
  for(const row of await db().select({id:sessions.id}).from(sessions).where(and(eq(sessions.vehicleId,vid),eq(sessions.status,'draft'))))await deleteDraft(row.id,vid);
};
const start=async(...ids:string[])=>{await clearDrafts();return createSession(crypto.randomUUID(),vid,job(...ids),initial(),false);};
const make=start;
const ground=(status:'red'|'gray',coverage:Record<string,'clear'|'stop'>)=>({...emptyResult(),done:true,status,wheelCoverage:coverage});
test.after(async()=>{await db().$client.end();});

async function attach(sessionId:string,task:string,step:string,position:string,component?:string){
  const bytes=await sharp({create:{width:80,height:60,channels:3,background:'#778860'}}).png().toBuffer();
  const form=new FormData();
  for(const [key,value] of Object.entries({id:crypto.randomUUID(),task,step,position,kind:'photo',notes:'Synthetic test',...(component&&{component})}))form.set(key,value);
  form.set('file',new File([new Uint8Array(bytes)],'synthetic.png',{type:'image/png'}));
  return upload(new Request('http://local/',{method:'POST',body:form}),vid,sessionId);
}

test('planned wheel work shares each corner and remains limited to actual exposure',async()=>{
  const draft=await make('tires','brakes','hoses','cv','suspension');
  const group=walkthroughSteps(draft);
  assert.equal(group[0].step.id,tireStep);
  assert.equal(group[0].position,'Left front');
  assert(group.findIndex(row=>row.step.id==='area-cv-inner'&&row.position==='Left front')<
    group.findIndex(row=>row.step.id===tireStep&&row.position==='Right front'));
  assert(group.some(row=>row.step.id==='area-line'&&row.position==='Vehicle'));
  const key=resultKey('brakes','area-pads','Left front');
  const save=(result:ReturnType<typeof emptyResult>)=>saveSession(draft.id,vid,0,{...draft.work,results:{[key]:result}},false,false);
  // The owner's own pad readings and every surface are accepted (owner, 2026-12-14; tests/visit-plan.test.ts); a made-up
  // reading or a condition that doesn't follow from the checks is not.
  await assert.rejects(save({...ground('gray',{outer:'clear'}),readings:{rotor:3,thickness:1}}),/does not belong/);
  await assert.rejects(save({...ground('gray',{outer:'clear'}),status:'green'}),/doesn’t match/);
  const saved=await save({...ground('gray',{outer:'clear'}),readings:{outer:4}});
  assert.match(reportRows(saved).find(row=>row.label==='Brake pads'&&row.position==='Left front')!.result.notes,/Inner lining/);
  await assert.rejects(saveSession(draft.id,vid,1,{...saved.work,wheelAccess:'shop-report'},false,false),/can’t be changed/);
  await assert.rejects(saveSession(draft.id,vid,1,{...saved.work,taskStates:{brakes:'done'}},false,false),/every position/);
});

test('shop measurements retain evidence and fixed-component photos survive replacement',async()=>{
  await assert.rejects(createSession(crypto.randomUUID(),vid,job('brakes'),{...initial(),wheelAccess:'shop-report'},false),/invoice number/);
  const draft=await createSession(crypto.randomUUID(),vid,job('brakes'),{...initial(),performedBy:'Independent shop',
    wheelAccess:'shop-report',wheelReport:'Synthetic shop report'},false);
  const at='Left front', pad=resultKey('brakes','area-pads',at),rotor=resultKey('brakes','area-rotor',at);
  const results=Object.fromEntries(walkthroughSteps(draft).map(row=>[row.key,{...emptyResult(),done:true}]));
  results[pad]={...ground('red',{inner:'clear',outer:'clear'}),originalBrakeFit:true,readings:{inner:1.5,outer:3}};
  results[rotor]=ground('gray',{outer:'clear'});
  const observed=await saveSession(draft.id,vid,0,{...draft.work,results,taskStates:{brakes:'skipped'}},false,false);
  const first=await attach(draft.id,'brakes','area-rotor',at);
  const instance=wheelInstance(observed,'rotor',at);
  assert(instance);
  assert.equal(first.instance,instance);
  assert.equal(first.component,'area-rotor');
  assert.equal(first.evidence?.status,'gray');
  const ended=await saveSession(draft.id,vid,1,observed.work,true,false);
  const revised=await saveSession(draft.id,vid,ended.revision,{...ended.work,results:{...results,[rotor]:ground('red',{outer:'stop'})}},false,true);
  assert.equal(revised.work.results[rotor].status,'red');
  assert.equal(wheelInstance(revised,'rotor',at),instance);
  const [original]=await db().select().from(sessionAudit).where(eq(sessionAudit.id,ended.id));
  assert.deepEqual(original.data,ended);
  assert.equal((await priorPhotos(vid,'brakes','area-rotor',at,0,10,instance))[0].evidence?.status,'gray');
  const attached=await attach(ended.id,'brakes',servicePhotoStep,at,'area-rotor');
  assert.equal(attached.instance,instance);
  assert.equal(attached.component,'area-rotor');

  const prior=await make('brake-visual');
  const swap=await saveEntry(replacement('area-rotor',at,date));
  await assert.rejects(saveSession(prior.id,vid,0,{...prior.work,
    results:{[resultKey('brake-visual','area-rotor',at)]:ground('gray',{outer:'clear'})}},false,false),/replaced/);
  await assert.rejects(attach(prior.id,'brake-visual','area-rotor',at),/replaced/);
  const newer=await make('brake-visual');
  assert.equal(wheelInstance(newer,'rotor',at),swap.id);
  assert.equal(wheelInstance(newer,'pads',at),wheelInstance(ended,'pads',at));
  assert.deepEqual(new Set((await priorPhotos(vid,'brake-visual','area-rotor',at,0,10,instance)).map(photo=>photo.id)),new Set([first.id,attached.id]));
  assert.equal((await priorPhotos(vid,'brake-visual','area-rotor',at,0,10,swap.id)).length,0);
});

function replacement(component:string,position:string,at:string){
  return entry.parse({id:crypto.randomUUID(),vehicleId:vid,kind:'replacement',title:'Synthetic replacement',date:at,odometer:61234,
    notes:'Synthetic test',state:'Replaced',component,position,quantity:null,unit:'',cents:null,sku:'',vendor:'',link:'',revision:0});
}
test('one replaced tire follows a documented move while unknown moves break the trail',async()=>{
  await clearDrafts();
  const before=await createSession(crypto.randomUUID(),vid,job('tires'),initial('2026-11-21'),false);
  const change=await saveEntry(replacement('tires','Left front','2026-11-22'));
  await clearDrafts();
  const draft=await createSession(crypto.randomUUID(),vid,job('tires'),initial('2026-11-23'),false);
  const start=draft.work.inspectionSet!;
  assert.equal(start.tires.LF,change.id);
  assert.equal(start.tires.RF,before.work.inspectionSet?.tires.RF);
  const image=await attach(draft.id,'tires',tireStep,'Left front');
  const move={...initial('2026-11-24'),performedBy:'Independent shop' as const,tireMove:{
    destinations:{LF:'LR',RF:'RR',LR:'RF',RR:'LF'} as const,reference:'Synthetic service card mapping',
  }};
  await assert.rejects(createSession(crypto.randomUUID(),vid,job('rotate'),move,false),/historical rotation/);
  await createSession(crypto.randomUUID(),vid,job('rotate'),move,true);
  // The inspection with a photo cannot be cleared; it ends with the tire check deferred before the next one starts.
  const pending=await getSession(draft.id,vid);
  await saveSession(draft.id,vid,pending.revision,{...pending.work,taskStates:{tires:'deferred'},reasons:{tires:'Synthetic: inspected later'}},true,false);
  const after=await createSession(crypto.randomUUID(),vid,job('tires'),initial('2026-11-25'),false);
  assert.equal(after.work.inspectionSet?.tires.LR,change.id);
  assert.equal(after.work.inspectionSet?.tires.RF,start.tires.LR);
  assert.equal((await priorPhotos(vid,'tires',tireStep,'Left rear',0,10,change.id))[0].id,image.id);
  assert.equal(image.position,'Left front');
  await createSession(crypto.randomUUID(),vid,job('rotate'),{...initial('2026-11-26'),performedBy:'Independent shop'},true);
  await clearDrafts();
  const unknown=await createSession(crypto.randomUUID(),vid,job('tires'),initial('2026-11-27'),false);
  assert(!Object.values(unknown.work.inspectionSet!.tires).includes(change.id));
});
