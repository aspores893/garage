import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog } from '../src/content/catalog';
import { session,work,type Session,type VehicleId } from '../src/domain/model';
import { recordStep,walkthroughSteps } from '../src/domain/walkthrough';
import { journeySteps } from '../src/ui/journey-steps';

function draft(vehicleId:VehicleId,ids:string[]):Session{
  return session.parse({id:'1ab251a7-7899-48d9-a709-a084c57702fd',vehicleId,version:'test',revision:1,status:'draft',updatedAt:'2026-12-08T00:00:00Z',
    work:work.parse({date:'2026-12-08',odometer:60100,performedBy:'DIY'}),
    tasks:ids.map(id=>({procedure:catalog[vehicleId][id],reason:'',milestone:null}))});
}
type Row=ReturnType<typeof journeySteps>[number];
const states=(row:Row)=>(row.step.guide?.checklist??[]).flatMap(line=>typeof line==='string'?[]:[line.state]);
const labels=(row:Row)=>(row.step.guide?.checklist??[]).flatMap(line=>typeof line==='string'?[line]:[line.label]);

test('a service with oil and a rotation raises the car once and lowers it once',()=>{
  const model=draft('crv',['oil-filter','rotate','tires','reset']);
  const run=journeySteps(model);
  assert.equal(run.filter(row=>states(row).includes('raise')).length,1);
  assert.equal(run.filter(row=>states(row).includes('lower')).length,1);
  const raise=run.find(row=>states(row).includes('raise'))!;
  assert.equal(raise.procedure.id,'rotate');
  assert.deepEqual(raise.covers?.map(row=>row.key),['oil-filter/raise-support/Vehicle']);
  // On the ground before the raise: loosening the nuts. No warm-up before an oil change (owner, 2026-12-12).
  assert.ok(!labels(raise).some(label=>/^Warm up/.test(label)));
  assert.ok(labels(raise).indexOf('Loosen the nuts on the ground')<labels(raise).findIndex(label=>/^Jack/.test(label)));
  // Every raised screen sits between the raise and the lower; the Minder reset is last.
  const up=run.indexOf(raise),down=run.findIndex(row=>states(row).includes('lower'));
  for(const [index,row] of run.entries())if(row.phase==='raised'&&row!==raise)assert.ok(index>up&&index<down,row.step.label);
  assert.equal(run.at(-1)!.procedure.id,'reset');
  // Oil's close-up is split around the lower: closing up while raised, the dipstick after.
  const halves=run.filter(row=>row.split);
  assert.deepEqual(halves.map(row=>[row.split,row.step.label,row.key]),[
    ['raised','Close up','oil-filter/final-level/Vehicle'],['ground','Check the oil level','oil-filter/final-level/Vehicle']]);
  assert.ok(run.indexOf(halves[0])<down&&run.indexOf(halves[1])>down);
});

test('the lift-once order keeps every step and every researched action',()=>{
  for(const [vehicle,ids] of [['crv',['oil-filter','rotate','tires','reset']],['camry',['engine-coolant','inverter']],['camry',['oil-filter','rotate','transaxle']]] as const){
    const model=draft(vehicle,[...ids]);
    const plain=walkthroughSteps(model);
    const run=journeySteps(model);
    const partial=(row:Row)=>row.split==='raised'&&run.some(item=>item.key===row.key&&item.split==='ground');
    const saved=new Set(run.flatMap(row=>[...partial(row)?[]:[row.key],...row.covers?.map(item=>item.key)??[]]));
    assert.deepEqual([...saved].sort(),plain.map(row=>row.key).sort(),`${vehicle} ${ids.join('+')}`);
    // Lines on the ground and while raised all survive; raising and lowering come from the lead job.
    const shown=new Set(run.flatMap(labels));
    for(const row of plain)for(const line of row.step.guide?.checklist??[]){
      if(typeof line==='string'||line.state==='raise'||line.state==='lower')continue;
      assert.ok(shown.has(line.label),`${row.key}: ${line.label}`);
    }
  }
});

test('one lift job, or a draft saved before the car-state tags, keeps its order',()=>{
  const single=draft('crv',['oil-filter','tires']);
  assert.deepEqual(journeySteps(single).map(row=>row.key),walkthroughSteps(single).map(row=>row.key));
  const old=draft('crv',['oil-filter','rotate']);
  const untagged:Session={...old,tasks:old.tasks.map(task=>({...task,procedure:{...task.procedure,steps:task.procedure.steps.map(step=>step.guide?
    {...step,guide:{...step.guide,checklist:step.guide.checklist.map(line=>typeof line==='string'?line:{...line,state:undefined})}}:step)}}))};
  assert.deepEqual(journeySteps(untagged).map(row=>row.key),walkthroughSteps(untagged).map(row=>row.key));
});

test('the merged raise saves the steps it covers; a split screen completes its step on its half back on the ground',()=>{
  const model=draft('crv',['oil-filter','rotate']);
  const run=journeySteps(model);
  const raise=run.findIndex(row=>row.covers?.length);
  let next=recordStep(model,model.work,run[raise],run,raise+1);
  assert.ok(next.results['rotate/'+run[raise].step.id+'/Vehicle']?.done);
  assert.ok(next.results['oil-filter/raise-support/Vehicle']?.done);
  const up=run.findIndex(row=>row.split==='raised'),down=run.findIndex(row=>row.split==='ground');
  next=recordStep(model,next,run[up],run,up+1);
  assert.equal(next.results['oil-filter/final-level/Vehicle']?.done,undefined);
  // Save every oil screen: the task is done only with the dipstick screen saved.
  for(const [index,row] of run.entries())if(row.procedure.id==='oil-filter'&&row.split!=='ground')next=recordStep(model,next,row,run,index+1);
  assert.notEqual(next.taskStates['oil-filter'],'done');
  next=recordStep(model,next,run[down],run,down+1);
  assert.ok(next.results['oil-filter/final-level/Vehicle']?.done);
  assert.equal(next.taskStates['oil-filter'],'done');
});
