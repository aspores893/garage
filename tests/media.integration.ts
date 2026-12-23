// scripts/test-db.sh media node --import tsx --test tests/media.integration.ts
// Slice 8: a photo uploads at once and its caption and moment are edited afterwards, only while the service is a draft.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {eq} from 'drizzle-orm';
import {NextRequest} from 'next/server';
import {GET,PATCH} from '../src/app/api/[[...path]]/route';
import {db} from '../src/server/db';
import {sessions} from '../src/server/schema';
import {createSession,sessionDetails} from '../src/server/store';
import {checkIn} from '../src/server/planning';
import {assignPhotos,priorPhotos,upload,viewMedia,visitPhotos} from '../src/server/files';
import {unassignedPhoto,work,type Photo} from '../src/domain/model';
import {tireStep} from '../src/domain/tire-inspection';

assert.equal(new URL(process.env.DATABASE_URL??'http://local').pathname,'/garage_media_test');
const car='crv';
test.before(async()=>{await checkIn(car,{id:crypto.randomUUID(),date:'2026-12-03',miles:60000});});
test.after(async()=>{await db().$client.end();});

async function patch(sessionId:string,mediaId:string,input:unknown){
  const target=new URL(`http://local/api/vehicle/${car}/sessions/${sessionId}/media/${mediaId}`);
  const response=await PATCH(new NextRequest(target,{method:'PATCH',body:JSON.stringify(input)}),{params:Promise.resolve({path:target.pathname.slice(5).split('/')})});
  return {status:response.status,data:await response.json()};
}

test('caption and moment are editable after upload, only on a draft',async()=>{
  const draft=await createSession(crypto.randomUUID(),car,[{id:'tires',reason:'Synthetic media test',milestone:null}],
    work.parse({date:'2026-12-06',odometer:60100,performedBy:'DIY'}),false);
  const form=new FormData();
  const id=crypto.randomUUID();
  for(const [key,value] of Object.entries({id,kind:'photo',task:'tires',step:tireStep,position:'Right front',notes:''}))form.set(key,value);
  form.set('file',new File([new Uint8Array(await readFile('public/guide/local-wheel/pr0001.webp'))],'synthetic.webp',{type:'image/webp'}));
  const uploaded=await upload(new Request('http://local/',{method:'POST',body:form}),car,draft.id);
  assert.equal(uploaded.evidence?.moment,'progress');

  const edited=await patch(draft.id,id,{notes:'  Outer shoulder  ',moment:'finding'});
  assert.equal(edited.status,200);
  assert.equal((edited.data as Photo).notes,'Outer shoulder');
  assert.equal((edited.data as Photo).evidence?.moment,'finding');
  assert.equal((edited.data as Photo).evidence?.attachedAt,uploaded.evidence?.attachedAt);

  assert.equal((await patch(draft.id,id,{})).status,422);
  assert.equal((await patch(draft.id,id,{moment:'sometime'})).status,422);
  assert.equal((await patch(draft.id,id,{notes:'x',sessionId:crypto.randomUUID()})).status,422);
  assert.equal((await patch(draft.id,crypto.randomUUID(),{notes:'x'})).status,404);
  assert.equal((await patch(crypto.randomUUID(),id,{notes:'x'})).status,404);

  await db().update(sessions).set({status:'finished'}).where(eq(sessions.id,draft.id));
  const locked=await patch(draft.id,id,{notes:'changed later'});
  assert.equal(locked.status,400);
  assert.match(locked.data.error,/finished/);

  const read=async()=>new Uint8Array(await (await viewMedia(id,'full')).arrayBuffer());
  const bytes=await read();
  const before=await sessionDetails(draft.id,car);
  const location={task:'tires',step:tireStep,position:'Left rear'};
  const current={id,revision:edited.data.revision};
  await assert.rejects(assignPhotos('camry',draft.id,{photos:[current],location}),/not found/);
  await assert.rejects(assignPhotos(car,draft.id,{photos:[current],location:{...location,position:'Vehicle'}}),/step and position/);
  await assert.rejects(assignPhotos(car,draft.id,{photos:[current],location:{...location,task:'other'}}),/step and position/);
  await assert.rejects(assignPhotos(car,draft.id,{photos:[current,{id:crypto.randomUUID(),revision:0}],location}),/from this service/);
  assert.deepEqual(await sessionDetails(draft.id,car),before);
  await assignPhotos(car,draft.id,{photos:[current],location});
  const after=await sessionDetails(draft.id,car);
  assert.deepEqual(after.session,before.session);
  const [moved]=after.photos;
  assert.equal(moved.originalLocation?.instance,draft.work.inspectionSet?.tires.RF);
  assert.deepEqual(moved.originalLocation?.evidence,edited.data.evidence);
  assert.equal(moved.instance,draft.work.inspectionSet?.tires.LR);
  assert.equal(moved.notes,'Outer shoulder');
  assert.equal(moved.evidence?.moment,'finding');
  assert.equal(moved.evidence?.attachedAt,uploaded.evidence?.attachedAt);
  assert.deepEqual(await read(),bytes);
  assert.equal((await priorPhotos(car,'tires',tireStep,'Right front')).length,0);
  assert.equal((await priorPhotos(car,'tires',tireStep,'Left rear'))[0].id,id);
  await assert.rejects(assignPhotos(car,draft.id,{photos:[current],location:unassignedPhoto}),/photo changed/);
  await assignPhotos(car,draft.id,{photos:[{id,revision:moved.revision!}],location:unassignedPhoto});
  const [loose]=(await sessionDetails(draft.id,car)).photos;
  assert.equal(loose.instance,'untracked');
  assert.equal(loose.evidence?.resultKey,null);
  assert.deepEqual(loose.originalLocation,moved.originalLocation);
});

test('the gallery lists every photo of the car, without receipts or removed visits',async()=>{
  const draft=await createSession(crypto.randomUUID(),'camry',[{id:'tires',reason:'Synthetic media test',milestone:null}],
    work.parse({date:'2026-12-06',odometer:80100,performedBy:'DIY'}),false);
  const image=new File([new Uint8Array(await readFile('public/guide/local-wheel/pr0001.webp'))],'synthetic.webp',{type:'image/webp'});
  const receipt=new File(['%PDF-1.4\n%%EOF'],'synthetic.pdf',{type:'application/pdf'});
  const add=async(fields:Record<string,string>)=>{
    const form=new FormData(),id=crypto.randomUUID();
    for(const [key,value] of Object.entries({id,...fields}))form.set(key,value);
    form.set('file',fields.kind==='document'?receipt:image);
    await upload(new Request('http://local/',{method:'POST',body:form}),'camry',draft.id);
    return id;
  };
  const tire=await add({kind:'photo',task:'tires',step:tireStep,position:'Right front',notes:''});
  const loose=await add({kind:'photo',task:'',step:'service-photo',position:'Vehicle',notes:''});
  await add({kind:'document',task:'',step:'',position:'',notes:'Synthetic receipt'});
  const target=new URL('http://local/api/vehicle/camry/gallery');
  const response=await GET(new NextRequest(target),{params:Promise.resolve({path:target.pathname.slice(5).split('/')})});
  assert.equal(response.status,200);
  assert.deepEqual((await response.json() as Photo[]).map(photo=>photo.id).sort(),[tire,loose].sort());
  assert.ok((await visitPhotos(car)).every(photo=>photo.vehicleId===car));
  await db().update(sessions).set({work:{...draft.work,removedAt:'2026-12-07T00:00:00Z'}}).where(eq(sessions.id,draft.id));
  assert.deepEqual(await visitPhotos('camry'),[]);
});
