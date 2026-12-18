// Only explicitly settled jobs can finish. Uncompleted work stays due and saved observations survive.
// Run: scripts/test-db.sh finish node --import tsx --test tests/finish-open.integration.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { db } from '../src/server/db';
import { createSession,saveSession,sessionDetails } from '../src/server/store';
import { createReport,saveAndReport,viewReport } from '../src/server/files';
import { work,resultKey,emptyResult } from '../src/domain/model';
import { blankCoverage,tireCondition,tireStep } from '../src/domain/tire-inspection';
import { decideJob,serviceNotes } from '../src/domain/job-decisions';
import { csv } from '../src/server/csv';
import { completed } from '../src/domain/schedule';

assert.equal(new URL(process.env.DATABASE_URL??'http://local/').pathname,'/garage_finish_test',
  'Use a fresh disposable garage_finish_test database.');
const date='2026-12-01';
const job=(...ids:string[])=>ids.map(id=>({id,reason:'Synthetic integration test only',milestone:null}));
const newWork=()=>work.parse({date,odometer:null,performedBy:'DIY',stage:'work'});
test.after(async()=>{await db().$client.end();});

test('Finish with explicit outcomes: each unfinished job stays due, saved readings stay, and the PDF file is written',async()=>{
  const vid='crv';
  const draft=await createSession(crypto.randomUUID(),vid,job('tires','rotate','wipers'),newWork(),false);
  const target=draft.work.inspectionSet!.frontPsi;
  const lf=resultKey('tires',tireStep,'Left front');
  const seen={...emptyResult(),done:true,tireCoverage:{...blankCoverage,tread:'clear' as const,outer:'clear' as const,valve:'clear' as const},
    readings:{inner:7,center:7,outer:7,psi:target??35}};
  const observed={...seen,status:tireCondition(vid,seen,target??null)};
  const saved=await saveSession(draft.id,vid,0,{...draft.work,results:{[lf]:observed}},false,false);

  await assert.rejects(createReport(vid,draft.id,{id:crypto.randomUUID(),photos:false,costs:false,detailed:false}),/Finish this job to create a PDF report/);
  const partial=decideJob(saved,{...saved.work,odometer:61000,jobNotes:{rotate:'Synthetic rotation note'}},'tires','incomplete');
  const pending=decideJob(saved,partial,'rotate','deferred');
  await assert.rejects(saveSession(draft.id,vid,1,{...pending,taskStates:{...pending.taskStates,wipers:'done'}},true,false),/outcome/);
  await assert.rejects(saveSession(draft.id,vid,1,{...pending,jobNotes:{other:'Unknown job'}},false,false),/Unknown task/);
  const closed=decideJob(saved,pending,'wipers','skipped');
  assert.deepEqual(closed.jobDecisions,{tires:'incomplete',rotate:'deferred',wipers:'skipped'});
  for(const task of ['tires','rotate','wipers'])assert.equal(closed.taskStates[task],'deferred');
  assert.deepEqual(closed.results,saved.work.results,'saved readings stay; nothing is invented');

  const finished=await saveAndReport(draft.id,vid,1,closed,true,false);
  assert.equal(finished.status,'finished');
  assert.deepEqual(finished.work.jobDecisions,closed.jobDecisions);
  assert.deepEqual(serviceNotes(finished),[finished.tasks.find(t=>t.procedure.id==='rotate')!.procedure.title+': Synthetic rotation note']);
  assert.match(await (await csv(vid,'history')).text(),/Synthetic rotation note/);
  for(const task of ['tires','rotate','wipers'])assert.equal(completed(task,finished),false,`${task} stays due`);
  const {reports}=await sessionDetails(draft.id,vid);
  assert.equal(reports.length,1,'finishing writes one PDF report');
  assert.equal(reports[0].photos,true);
  const pdf=await viewReport(reports[0].id,false);
  assert.equal(pdf.headers.get('content-type'),'application/pdf');
  assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
});

test('A job finished with everything done also gets its PDF; saving a draft does not',async()=>{
  const vid='camry';
  const draft=await createSession(crypto.randomUUID(),vid,job('wipers'),newWork(),false);
  const draftSave=await saveAndReport(draft.id,vid,0,{...draft.work,notes:'Synthetic note'},false,false);
  assert.equal((await sessionDetails(draft.id,vid)).reports.length,0);
  const finished=await saveAndReport(draft.id,vid,draftSave.revision,{...draftSave.work,odometer:80100,taskStates:{wipers:'done'},jobDecisions:{wipers:'done'},jobNotes:{wipers:'Synthetic finished note'}},true,false);
  assert.equal(completed('wipers',finished),true);
  assert.equal((await sessionDetails(draft.id,vid)).reports.length,1);
});
