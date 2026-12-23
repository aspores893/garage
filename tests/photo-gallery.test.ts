// The photo gallery in History: photos sit under the visit and the job they were taken in (owner, 2026-12-23). Synthetic data.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sample } from './sample';
import { photo,resultKey,type Photo,type Session } from '../src/domain/model';
import { filterGallery,photoGallery,type DashboardPhoto } from '../src/domain/photo-gallery';

const latest=sample().session;
const older:Session={...latest,id:crypto.randomUUID(),work:{...latest.work,date:'2026-06-02',results:{}},tasks:latest.tasks.filter(row=>row.procedure.id==='rotate')};
const take=(session:Session,task:string,step:string,position:string,more:Partial<Photo>={})=>photo.parse({id:crypto.randomUUID(),vehicleId:'crv',sessionId:session.id,
  date:session.work.date,odometer:session.work.odometer,task,step,position,instance:'',notes:'',width:4,height:3,kind:'photo',name:'synthetic.jpg',...more});
const reading=(observedOn:string,miles:number):DashboardPhoto=>({id:crypto.randomUUID(),vehicleId:'crv',readingId:crypto.randomUUID(),observedOn,width:4,height:3,miles});
const tireStep=latest.tasks.find(row=>row.procedure.id==='tires')!.procedure.steps[0].id;

test('photos sit under their visit, newest first, and under the job and step they were taken in',()=>{
  const rear=take(latest,'tires',tireStep,'Left rear'),wrong=take(latest,'tires',tireStep,'Right front'),oil=take(latest,'oil-filter',latest.tasks[0].procedure.steps[0].id,'Vehicle');
  const loose=take(latest,'','service-photo','Vehicle',{notes:'Parking lot'}),past=take(older,'rotate',older.tasks[0].procedure.steps[0].id,'Vehicle');
  const receipt=take(latest,'oil-filter','service-photo','Vehicle',{kind:'document'});
  const groups=photoGallery([older,latest],[past,loose,wrong,rear,oil,receipt],[]);
  assert.deepEqual(groups.map(group=>group.session?.id),[latest.id,older.id]);
  assert.deepEqual(groups[0].jobs.map(job=>job.title),['Oil change','Tire check','Unassigned']);
  assert.deepEqual(groups[0].jobs[0].items.map(row=>row.id),[oil.id],'a receipt is a document, not a photo');
  // The Right front tire was recorded as Monitor, so its photo says so; the Left rear was fine.
  const tires=groups[0].jobs[1].items;
  assert.equal(tires.find(row=>row.id===wrong.id)?.finding,'yellow');
  assert.equal(tires.find(row=>row.id===rear.id)?.finding,undefined);
  assert.match(tires.find(row=>row.id===rear.id)!.caption,/^Left rear, /);
  assert.equal(groups[0].jobs[2].items[0].caption,'Parking lot');
});

test('a finding follows the visit’s final result, not the moment the photo was taken',()=>{
  const key=resultKey('tires',tireStep,'Left rear');
  const early=take(latest,'tires',tireStep,'Left rear',{evidence:{moment:'finding',resultKey:key,status:'red',readings:{},findingId:null}});
  assert.equal(photoGallery([latest],[early],[])[0].jobs[0].items[0].finding,undefined);
  const open={...latest,work:{...latest.work,results:{}}};
  assert.equal(photoGallery([open],[early],[])[0].jobs[0].items[0].finding,'red');
});

test('a dashboard photo joins the visit of its day, once, or stands on its own day',()=>{
  const twin:Session={...older,id:crypto.randomUUID(),updatedAt:'2026-11-28T18:00:00Z',work:{...older.work,date:latest.work.date}};
  const same=reading(latest.work.date,60250),alone=reading('2026-08-01',58900);
  const groups=photoGallery([latest,twin],[take(latest,'rotate','service-photo','Vehicle')],[alone,same]);
  assert.deepEqual(groups.map(group=>[group.date,group.session?.id??null]),[[latest.work.date,twin.id],[latest.work.date,latest.id],['2026-08-01',null]]);
  assert.equal(groups.flatMap(group=>group.jobs.flatMap(job=>job.items)).filter(row=>row.id===same.id).length,1);
  assert.equal(groups[2].jobs[0].items[0].caption,'58,900 mi');
});

test('the search reads the visit, job, step, note and finding',()=>{
  const wrong=take(latest,'tires',tireStep,'Right front'),oil=take(latest,'oil-filter',latest.tasks[0].procedure.steps[0].id,'Vehicle',{notes:'Seep at the pan'});
  const past=take(older,'rotate',older.tasks[0].procedure.steps[0].id,'Vehicle');
  const groups=photoGallery([older,latest],[wrong,oil,past],[]),about=(group:{date:string})=>group.date==='2026-06-02'?'Jun 2, 2026':'Nov 28, 2026';
  const ids=(query='')=>filterGallery(groups,query,about).flatMap(group=>group.jobs.flatMap(row=>row.items.map(photo=>photo.id)));
  assert.deepEqual(ids().sort(),[wrong.id,oil.id,past.id].sort());
  assert.deepEqual(ids('seep'),[oil.id]);
  assert.deepEqual(ids('jun 2'),[past.id]);
  assert.deepEqual(ids('right front monitor'),[wrong.id]);
  assert.deepEqual(ids('oil monitor'),[]);
});
