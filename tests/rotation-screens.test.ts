import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankSetup,rotationComplete,type InstalledSetup} from '../src/domain/rotation';
import {rotationConfirmation} from '../src/ui/rotation';
import {catalog} from '../src/content/catalog';
import type {Session,Work} from '../src/domain/model';
import type {Overview} from '../src/ui/api';


test('combined screens require distinct physical confirmations, including the last destination',()=>{
  const setup:InstalledSetup={...blankSetup(),direction:'unmarked',fit:'original-interchangeable',frontSize:'235/60R18',rearSize:'235/60R18'};
  const session={id:'s',vehicleId:'crv',status:'draft',tasks:[],work:{rotation:null}} as unknown as Session;
  const data={setup,sessions:[],entries:[]} as unknown as Overview;
  const screens=catalog.crv.rotate.steps;
  const from=(id:string)=>screens.find(step=>step.id===id)!.guide!.from!;
  assert.deepEqual(from('torque-nuts'),['lower-car','torque-nuts']);
  assert.deepEqual(from('set-pressure'),['set-pressure','tpms','follow-up']);
  let work={rotation:null} as unknown as Work;
  const action=(id:string)=>rotationConfirmation(session,data,from(id),work);
  function confirm(id:string,label:string){
    const next=action(id);
    assert.equal(next?.label,label);
    work={...work,rotation:next!.rotation};
  }
  for(const id of ['mount-wheels','torque-nuts','set-pressure'])assert.equal(action(id),undefined);
  confirm('remove-wheels','Confirm all four wheels removed');
  assert.equal(action('remove-wheels'),undefined);
  confirm('mount-wheels','Confirm all four wheels installed');
  confirm('torque-nuts','Confirm car lowered');
  assert.deepEqual(Object.values(work.rotation!.stages),[3,3,3,3]);
  assert.equal(action('torque-nuts')?.label,'Confirm all four wheels torqued');
  for(const [corner,count] of [['LF',3],['LR',2],['RR',1]] as const){
    work.rotation!.stages[corner]=4;
    if(count>1)assert.equal(action('torque-nuts')?.label,`Confirm ${count} remaining wheels torqued`);
    assert.equal(action('set-pressure'),undefined);
  }
  assert.equal(work.rotation!.stages.RF,3);
  confirm('torque-nuts','Confirm right rear wheel torqued');
  assert.equal(action('torque-nuts'),undefined);
  assert.equal(work.rotation!.tpms,false);
  confirm('set-pressure','Confirm TPMS calibration started');
  assert(rotationComplete(work.rotation!));
});

test('unknown CR-V direction never creates a suggested move or a completion from browsing',async()=>{
  const {work}=await import('../src/domain/model');
  const {recordStep}=await import('../src/domain/walkthrough');
  const {journeySteps,screenSaved,screenSubSteps}=await import('../src/ui/journey-steps');
  const session={id:'s',vehicleId:'crv',status:'draft',tasks:[{procedure:catalog.crv.rotate,reason:'Synthetic rotation'}],
    work:work.parse({date:'2026-12-08',odometer:60100,performedBy:'DIY',plan:2})} as Session;
  const data={setup:blankSetup(),sessions:[],entries:[]} as unknown as Overview;
  const steps=journeySteps(session);
  for(const [i,row] of steps.entries()){
    assert.equal(rotationConfirmation(session,data,screenSubSteps(row),session.work),undefined);
    session.work=recordStep(session,session.work,row,steps,i);
  }
  assert.equal(session.work.rotation,undefined);
  assert.equal(session.work.taskStates.rotate,'pending');
  assert.equal(session.work.jobDecisions?.rotate,undefined);
  for(const [i,row] of steps.entries()){
    if(screenSubSteps(row).some(id=>['remove-wheels','mount-wheels','lower-car','torque-nuts','tpms'].includes(id)))
      assert.equal(screenSaved(steps,i,session.work),false);
  }
});
