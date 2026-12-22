import assert from 'node:assert/strict';
import test from 'node:test';
import {catalog,pickable} from '../src/content/catalog';
import {decisionFor,decideJob,keepRestDue,undoRestDue,unfinishedJobs} from '../src/domain/job-decisions';
import {jobLabel} from '../src/domain/job-names';
import type {Session,Work} from '../src/domain/model';
import {hasJobIcon} from '../src/ui/job-icons';
import {quickJobs} from '../src/ui/quick-jobs';
import {jobName} from '../src/ui/journey-steps';

for(const car of ['camry','crv'] as const)test(`${car}: every job has one name of its own, and checks say so`,()=>{
  const jobs=pickable(car).filter(job=>car!=='crv'||job.id!=='engine-coolant');
  const names=jobs.map(job=>job.title);
  assert.equal(new Set(names).size,names.length,'two jobs share a name');
  for(const job of Object.values(catalog[car])){
    assert.equal(jobLabel({id:job.id,title:job.title}),job.title);
    assert.doesNotMatch(job.title,/^(Replace|Change|Rotate|Inspect|Check|Visually|Clean|Record) /,job.id);
    if(job.action==='inspect')assert.match(job.title,/ check$/,job.id);
  }
  // Plan's rows for one task use that task's name.
  for(const [key,label] of quickJobs[car])if(key.startsWith('task:'))assert.equal(label,jobName([key.slice(5)]));
});
test('a saved visit shows the current name; the owner’s own work keeps its wording',()=>{
  assert.equal(jobLabel({id:'oil-filter',title:'Replace engine oil and filter'}),'Oil change');
  assert.equal(jobLabel({id:'reset',title:'Record Maintenance Minder reset'}),'Minder reset');
  assert.equal(jobLabel({id:'custom-1',title:'Fix the mud flap'}),'Fix the mud flap');
});
test('Keep the rest due leaves finished and decided jobs alone, and Undo puts the rest back',()=>{
  const ids=['oil-filter','tires','wipers','fluids'];
  const tasks=ids.map(id=>({procedure:catalog.crv[id],reason:'Synthetic',milestone:null}));
  const work={taskStates:{'oil-filter':'done',tires:'pending'},results:{'tires/tire/Left front':{done:true}},reasons:{},resets:[],code:''} as unknown as Work;
  const session={vehicleId:'crv',tasks,work} as unknown as Session;
  session.work=decideJob(session,work,'wipers','skipped');
  assert.deepEqual(unfinishedJobs(session),['tires','fluids']);
  const kept=keepRestDue(session,session.work);
  assert.deepEqual(ids.map(id=>decisionFor(kept,id)),[undefined,'incomplete','skipped','deferred']);
  assert.equal(kept.taskStates['oil-filter'],'done');
  assert.deepEqual(kept.results,work.results);
  const back=undoRestDue(kept,session.work,['tires','fluids']);
  assert.deepEqual([back.taskStates,back.jobDecisions],[session.work.taskStates,session.work.jobDecisions]);
  const changed=decideJob(session,kept,'fluids','done');
  assert.equal(decisionFor(undoRestDue(changed,session.work,['tires','fluids']),'fluids'),'done');
});
test('every job the owner can pick has its own icon',()=>{
  for(const car of ['camry','crv'] as const)assert.deepEqual(pickable(car).filter(job=>!hasJobIcon(job.id)).map(job=>job.id),[]);
});
