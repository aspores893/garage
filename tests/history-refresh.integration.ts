// scripts/test-db.sh historyrefresh node --import tsx --test tests/history-refresh.integration.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {NextRequest} from 'next/server';
import {POST,DELETE,PUT,PATCH} from '../src/app/api/[[...path]]/route';
import {work,unassignedPhoto} from '../src/domain/model';
import {db} from '../src/server/db';
import {getOverview,sessionDetails} from '../src/server/store';
import {checkIn} from '../src/server/planning';
import {loadFile} from '../src/server/media';
import {csv} from '../src/server/csv';

assert.equal(new URL(process.env.DATABASE_URL!).pathname,'/garage_historyrefresh_test');
test.after(async()=>{await db().$client.end();});
const call=async(path:string,body:unknown,method:'POST'|'DELETE'|'PUT'|'PATCH'='POST',status?:number)=>{
  const result=await ({POST,DELETE,PUT,PATCH})[method](new NextRequest('http://localhost/api/vehicle/crv/'+path,
    {method,body:body instanceof FormData?body:JSON.stringify(body),headers:body instanceof FormData?{}:{'Content-Type':'application/json'}}),
    {params:Promise.resolve({path:['vehicle','crv',...path.split('/')]})});
  const value=await result.json();
  if(status)assert.equal(result.status,status,JSON.stringify(value));
  else assert.ok(result.ok,JSON.stringify(value));
  return value;
};
test('Dashboard gallery, one current PDF and reversible removal',async()=>{
  const id=crypto.randomUUID(),path='sessions/'+id,date='2026-11-01',reading=crypto.randomUUID();
  const bytes=await sharp({create:{width:100,height:100,channels:3,background:'blue'}}).png().toBuffer();
  function photo(){
    const form=new FormData();
    form.set('id',crypto.randomUUID());
    form.set('file',new Blob([new Uint8Array(bytes)],{type:'image/png'}),'synthetic.png');
    return form;
  }
  await checkIn('crv',{id:reading,date,miles:60000});
  const dashboard=await call('check-in/'+reading+'/photo',photo());
  await call('sessions',{id,historical:true,tasks:[{id:'wipers',reason:'Synthetic',milestone:null}],
    work:work.parse({date,stage:'work',performedBy:'DIY',odometer:60000,notes:'Synthetic history test'})});
  const details=()=>sessionDetails(id,'crv');
  const report=async()=>{
    const {reports,session}=await details();
    assert.equal(reports.length,1);
    assert.equal(reports[0].sessionRevision,session.revision);
    assert.equal((await loadFile(reports[0].id,'report')).subarray(0,5).toString(),'%PDF-');
    return reports[0].id;
  };
  const first=await report();
  const original=(await details()).session;
  await call(path,{revision:original.revision,work:{...original.work,notes:'Synthetic corrected visit'},correct:true},'PUT');
  const corrected=await report();
  assert.notEqual(corrected,first);
  await assert.rejects(loadFile(first,'report'),{code:'ENOENT'});
  const form=photo();
  for(const [key,value] of Object.entries({...unassignedPhoto,kind:'photo',notes:'Synthetic'}))form.set(key,value);
  const uploaded=await call(path+'/media',form);
  const withPhoto=await report();
  assert.notEqual(withPhoto,corrected);
  await call(path+'/media',{photos:[{id:uploaded.id,revision:uploaded.revision??0}],notes:'Updated caption'},'PATCH');
  const captioned=await report();
  assert.notEqual(captioned,withPhoto);
  await call(path+'/media/'+uploaded.id,undefined,'DELETE');
  assert.notEqual(await report(),captioned);
  const saved=(await details()).session;
  await call(path+'/history',{revision:0,removed:true},'POST',409);
  await call(path+'/history',{revision:saved.revision,removed:true});
  const removed=await getOverview('crv');
  assert.equal(removed.sessions.length,0);
  assert.doesNotMatch(await (await csv('crv','history')).text(),/Synthetic corrected/);
  const archived=removed.removedServices[0];
  assert.equal(archived.id,id);
  await call(path,{revision:archived.revision,correct:true,work:saved.work},'PUT',404);
  await call(path+'/history',{revision:archived.revision,removed:false});
  assert.deepEqual((await details()).session.work,saved.work);
  await report();
  for(let i=2;i<=23;i++)await checkIn('crv',{id:crypto.randomUUID(),date:'2026-11-'+String(i).padStart(2,'0'),miles:60000+i});
  const overview=await getOverview('crv');
  assert.equal(overview.readings.some(item=>item.id===reading),false);
  assert.equal(overview.readingPhotos[0].id,dashboard.id);
  assert.equal(overview.readingPhotos[0].miles,60000);
});
