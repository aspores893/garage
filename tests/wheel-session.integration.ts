import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { db } from '../src/server/db';
import { createSession,deleteDraft,getOverview,getSession,saveSession,sessionDetails,wholeExport } from '../src/server/store';
import { saveSetup } from '../src/server/setup';
import { saveEntry } from '../src/server/records';
import { createReport,deleteMedia,priorPhotos,upload,viewMedia,viewReport } from '../src/server/files';
import { startWheelDemo,saveWheelDemo } from '../src/server/wheel-demo';
import { work,resultKey,entry,emptyResult,servicePhotoStep } from '../src/domain/model';
import { blankCoverage,tireStep } from '../src/domain/tire-inspection';
import { blankSetup } from '../src/domain/rotation';

assert.equal(new URL(process.env.DATABASE_URL??'http://local/').pathname,'/garage_wheel_test',
  'Use a fresh disposable garage_wheel_test database.');
const date='2026-12-01';
const job=(id:string)=>[{id,reason:'Synthetic integration test only',milestone:null}];
const newWork=()=>work.parse({date,odometer:null,performedBy:'DIY'});
test.after(async()=>{await db().$client.end();});

async function addPhoto(sessionId:string,task:string,step:string,position:string,moment='before'){
  const bytes=await sharp({create:{width:160,height:100,channels:3,background:'#355468'}}).png().toBuffer();
  const form=new FormData();
  for(const [key,val] of Object.entries({id:crypto.randomUUID(),task,step,position,notes:'Synthetic integration test',moment,kind:'photo'}))form.set(key,val);
  form.set('file',new File([new Uint8Array(bytes)],'synthetic.png',{type:'image/png'}));
  return upload(new Request('http://local/',{method:'POST',body:form}),'crv',sessionId);
}

test('tire observations and photographs persist with their measured corner and tire identity',async()=>{
  const vid='crv';
  const draft=await createSession(crypto.randomUUID(),vid,job('tires'),newWork(),false);
  const snapshot=draft.work.inspectionSet!;
  assert.equal(new Set(Object.values(snapshot.tires)).size,4);
  const position='Left front', key=resultKey('tires',tireStep,position);
  // The inner sidewall is recorded too (owner, 2026-12-14: with the wheel off for a rotation it can be seen).
  const observation={...emptyResult(),done:true,tireCoverage:{...blankCoverage,outer:'stop' as const,inner:'clear' as const},status:'red' as const,readings:{inner:6,center:7,outer:5,psi:31}};
  await assert.rejects(saveSession(draft.id,vid,0,{...draft.work,taskStates:{tires:'done'}},false,false),/every corner/);
  await assert.rejects(saveSession(draft.id,vid,0,{...draft.work,results:{[key]:{...observation,status:'green'}}},false,false),/doesn’t match/);
  const saved=await saveSession(draft.id,vid,0,{...draft.work,results:{[key]:observation}},false,false);
  await assert.rejects(saveSession(draft.id,vid,0,draft.work,false,false),/changed in another tab/);
  assert.deepEqual((await getSession(draft.id,vid)).work.results[key].readings,observation.readings);

  const first=await addPhoto(draft.id,'tires',tireStep,position);
  const second=await addPhoto(draft.id,'tires',tireStep,position,'finding');
  assert.equal(first.instance,snapshot.tires.LF);
  assert.equal(second.position,position);
  assert.equal(second.odometer,null);
  assert(first.evidence?.attachedAt);
  const {attachedAt,...evidence}=first.evidence;
  assert(Number.isFinite(Date.parse(attachedAt)));
  assert.deepEqual(evidence,{moment:'before',resultKey:key,status:'red',readings:observation.readings,findingId:null});
  const issue=await saveEntry(entry.parse({id:crypto.randomUUID(),vehicleId:vid,kind:'issue',title:'Synthetic tire finding',
    date,odometer:null,notes:'Synthetic integration test',state:'Open',component:'tires',position,quantity:null,unit:'',cents:null,sku:'',vendor:'',
    link:'',revision:0,linkedSessionId:draft.id}));
  assert((await sessionDetails(draft.id,vid)).photos.every(photo=>photo.evidence?.findingId===issue.id));
  const matched=await priorPhotos(vid,'tires',tireStep,'Right front',0,10,snapshot.tires.LF);
  assert.equal(matched.length,2);
  assert(matched.every(photo=>photo.position==='Left front'));
  for(const size of ['full','medium','thumb']){
    const response=await viewMedia(first.id,size);
    assert.equal(response.headers.get('content-type'),'image/webp');
    assert.equal((await sharp(Buffer.from(await response.arrayBuffer())).metadata()).format,'webp');
  }

  const results={...saved.work.results};
  for(const at of ['Right front','Left rear','Right rear'])results[resultKey('tires',tireStep,at)]={...emptyResult(),done:true};
  const finished=await saveSession(draft.id,vid,1,{...saved.work,odometer:61234,taskStates:{tires:'skipped'},results},true,false);
  assert.equal(finished.status,'finished');
  assert((await sessionDetails(draft.id,vid)).photos.every(photo=>photo.odometer===61234));
  await assert.rejects(saveSession(draft.id,vid,2,{...finished.work,results:{...results,[key]:emptyResult()}},false,true),/every corner|can’t be changed/);
  await assert.rejects(deleteMedia(first.id,vid,draft.id),/can’t be changed/);
  await assert.rejects(addPhoto(draft.id,'tires',tireStep,position,'after'),/can’t be changed/);
  const report=await createReport(vid,draft.id,{id:crypto.randomUUID(),photos:true,costs:false,detailed:true});
  assert.equal((await viewReport(report.id,false)).headers.get('content-type'),'application/pdf');

  const shop=await createSession(crypto.randomUUID(),vid,job('rotate'),{...newWork(),performedBy:'Independent shop'},true);
  const manual=await addPhoto(shop.id,'rotate',servicePhotoStep,'Right front','after');
  assert.equal(manual.evidence?.moment,'after');
  assert.equal(manual.instance,'untracked');
  assert.equal(manual.position,'Right front');
  const another=await createSession(crypto.randomUUID(),vid,job('tires'),newWork(),false);
  assert.notEqual(another.work.inspectionSet?.tires.LF,snapshot.tires.LF);
  assert.equal((await priorPhotos(vid,'tires',tireStep,position,0,10,snapshot.tires.LF)).length,2);
});

test('a guided rotation is never blocked, and stale demos and inspections cannot overwrite saved progress',async()=>{
  const vid='camry';
  const rotation=await createSession(crypto.randomUUID(),vid,job('rotate'),newWork(),false);
  await saveSetup('equipment',0,[{name:'Floor jack',quantity:1,details:''},{name:'Jack stands',quantity:4,details:''},
    {name:'Wheel chocks',quantity:2,details:''},{name:'Torque wrench',quantity:1,details:''},{name:'Wheel nut socket',quantity:1,details:''}]);
  // No execution gates (owner decision 2026-12-03): the owner's own support setup never blocks a guided rotation.
  await assert.rejects(saveSession(rotation.id,vid,0,{...rotation.work,taskStates:{rotate:'done'}},false,false),/Confirm installation/);
  assert.equal((await saveSession(rotation.id,vid,0,{...rotation.work,taskStates:{rotate:'pending'}},false,false)).work.taskStates.rotate,'pending');
  await deleteDraft(rotation.id,vid);

  const inspection=await createSession(crypto.randomUUID(),vid,job('tires'),newWork(),false);
  const latest=await getOverview(vid);
  await saveSetup(vid,latest.setupRevision,blankSetup());
  await assert.rejects(saveSession(inspection.id,vid,0,{...inspection.work,results:{[resultKey('tires',tireStep,'Left front')]:{...emptyResult(),done:true}}},false,false),
    /tires moved after this inspection/);
  await saveSession(inspection.id,vid,0,{...inspection.work,taskStates:{tires:'deferred'}},false,false);

  const demo=await startWheelDemo(vid);
  assert(demo);
  await assert.rejects(saveWheelDemo(vid,{revision:demo.revision,action:{type:'torque',corner:'RF'}}),/current phase/);
  const next=await saveWheelDemo(vid,{revision:demo.revision,action:{type:'remove',corner:'RF'}});
  await assert.rejects(saveWheelDemo(vid,{revision:demo.revision,action:{type:'remove',corner:'LF'}}),/changed in another tab/);
  const resumed=await startWheelDemo(vid);
  assert.deepEqual(resumed?.actions,next.actions);
  assert(!JSON.stringify(await wholeExport()).includes('"actions":[{"type":"remove"'));
});
