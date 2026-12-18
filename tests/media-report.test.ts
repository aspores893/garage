import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { normalizeImage,readLimited } from '../src/server/media';
import { renderReport } from '../src/server/report';
import { reportRows, visitSummary } from '../src/server/report-rows';
import { emptyResult, photo, resultKey } from '../src/domain/model';
import { blankCoverage, tireStep } from '../src/domain/tire-inspection';
import { sample } from './sample';

test('JPEG auto-orients, outputs three WebPs, and strips input metadata',async()=>{
  const jpeg=await sharp({create:{width:1050,height:525,channels:3,background:'#146349'}}).jpeg().withMetadata({orientation:6}).toBuffer();
  const converted=await normalizeImage(jpeg);
  assert.equal(converted.width,525);
  assert.equal(converted.height,1050);
  for(const part of [converted.full,converted.medium,converted.thumb]){
    const meta=await sharp(part).metadata();
    assert.equal(meta.format,'webp');
    assert.equal(meta.exif,undefined);
  }
  assert.equal((await sharp(converted.thumb).metadata()).height,480);
  await assert.rejects(normalizeImage(Buffer.from('<svg></svg>')),/JPEG/);
  await assert.rejects(normalizeImage(Buffer.from([0xff,0xd8,0,0,0])));
  await assert.rejects(readLimited(new Request('http://localhost',{method:'POST',body:'123456'}),5),/exceeds/);
});
test('Letter PDF has multiple pages for long text and remains syntactically readable',async()=>{
  const {session,vehicle}=sample();
  assert.ok(reportRows(session).some(row=>row.result.status==='gray'));
  session.work.notes='A multi-page maintenance note describing recorded observations. '.repeat(180);
  const bytes=await renderReport({session,vehicle,id:'sample',revision:1,photos:[],costs:true,detailed:true,sample:true});
  const pdf=await PDFDocument.load(bytes);
  assert.ok(pdf.getPageCount()>1);
  assert.deepEqual(pdf.getPage(0).getSize(),{width:612,height:792});
});

test('visit recap keeps partial findings and actual corner readings without claiming unfinished checks passed',()=>{
  const {session}=sample();
  const {work}=session;
  const hose=resultKey('hoses','area-hose','Right rear');
  work.taskStates.hoses='deferred';
  work.results[hose]={...emptyResult(),status:'red',wheelCoverage:{section:'stop'}};
  work.taskStates.wipers='deferred';
  for(const key of Object.keys(work.results).filter(key=>key.startsWith('wipers/')))work.results[key]={...emptyResult(),status:'green'};
  const tire=resultKey('tires',tireStep,'Right front');
  work.results[tire]={...emptyResult(),done:true,status:'yellow',tireCoverage:{...blankCoverage,valve:'monitor'},readings:{outer:4}};
  const fuel=session.tasks.find(task=>task.procedure.id==='fuel')!.procedure;
  for(const step of fuel.steps)for(const position of step.positions)
    work.results[resultKey(fuel.id,step.id,position)]={...emptyResult(),done:true,status:'na'};
  work.taskEvidence.battery='recorded';
  for(const key of Object.keys(work.results).filter(key=>key.startsWith('battery/')))delete work.results[key];
  const attachment=photo.parse({id:crypto.randomUUID(),sessionId:session.id,vehicleId:session.vehicleId,kind:'photo',
    task:'hoses',step:'area-hose',position:'Right rear',instance:'Synthetic hose',date:work.date,odometer:work.odometer,
    notes:'',width:640,height:480,name:'Synthetic hose photo'});
  const recap=visitSummary(session,[attachment,{...attachment,id:crypto.randomUUID(),position:'Left rear'}]);
  assert.deepEqual(recap.findings[0],{tone:'red',title:'Flexible brake hose, right rear',note:'Hose',next:'',readings:[],photos:[attachment]});
  assert.equal(recap.findings.find(finding=>finding.title==='Tire, right front')?.note,'Valve stem');
  assert.equal(recap.corners.find(corner=>corner.position==='Right front')?.tread,'Outer 4/32 in');
  assert.equal(recap.corners.find(corner=>corner.position==='Right rear')?.pad,'5 mm');
  assert.equal(recap.corners.find(corner=>corner.position==='Right rear')?.extra.find(item=>item.tone==='red')?.value,'Needs service');
  assert.equal(recap.deferred.find(item=>item.id==='wipers')?.status,'Not inspected, still due');
  assert.equal(recap.deferred.find(item=>item.id==='hoses')?.status,'Inspection incomplete, still due');
  assert.equal(recap.checks.find(item=>item.taskId==='wipers')?.status,'gray');
  assert.equal(recap.notApplicable,1);
  assert.equal(recap.checks.find(item=>item.taskId==='fuel')?.status,'na');
  assert.equal(recap.checks.find(item=>item.taskId==='battery')?.detail,'Checked, result not recorded');
  assert.deepEqual(recap.done.find(item=>item.id==='oil-filter')?.details,[]);
});
