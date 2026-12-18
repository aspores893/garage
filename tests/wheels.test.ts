import assert from 'node:assert/strict';
import test from 'node:test';
import { catalog } from '../src/content/catalog';
import { wheelGuide } from '../src/content/wheels';
import { emptyResult } from '../src/domain/model';
import { blankSetup, corners, makePlan, type Corner } from '../src/domain/rotation';
import { blankCoverage, missingTireChecks, tireCondition, tireStep } from '../src/domain/tire-inspection';
import { applyWheelAction, wheelProgress, type WheelAction } from '../src/domain/wheel-demo';

test('wheel research maps fresh catalog tasks to authoritative limits and covers both vehicles',()=>{
  for(const [id,prefix,nm,lb] of [['camry','T',103,76],['crv','H',108,80]] as const){
    const guide=wheelGuide(id);
    assert.equal(guide.operations.rotate.operation,prefix+'-ROTATE');
    assert.equal(guide.operations.tires.operation,prefix+'-TREAD');
    assert.equal(guide.operations.support.operation,prefix+'-LIFT');
    assert.equal(guide.torque,nm);
    assert.equal(guide.torqueLbFt,lb);
    assert.equal(guide.treadLimit,2);
    assert.equal(catalog[id].tires.steps[0].id,tireStep);
    assert.match(catalog[id].rotate.specs[0].text,new RegExp(String(lb)+".ft.lbs"),"Torque shows in ft-lbs only (owner, 2026-12-18).");
  }
});

test('demo refuses phase jumps and moves to a wrong physical corner',()=>{
  for(const id of ['camry','crv'] as const){
    let actions:WheelAction[]=[];
    assert.throws(()=>applyWheelAction(id,actions,{type:'torque',corner:'LF'}),/current phase/);
    for(const corner of corners)actions=applyWheelAction(id,actions,{type:'remove',corner});
    assert.throws(()=>applyWheelAction(id,actions,{type:'move',origin:'LF',destination:'RR'}),/left rear/);
    const progress=wheelProgress(id,actions);
    assert.equal(progress.route.LR,id==='camry'?'LF':'RF');
    assert.equal(progress.origin.RF,id==='camry'?'RR':'LR');
    assert.equal(applyWheelAction(id,actions,{type:'undo'}).length,3);
  }
});

test('final torque belongs to the installed corner, then pressure and TPMS advance separately',()=>{
  const id='crv', actions:WheelAction[]=[];
  function run(action:WheelAction){actions.splice(0,actions.length,...applyWheelAction(id,actions,action));}
  for(const corner of corners)run({type:'remove',corner});
  for(const origin of corners)run({type:'move',origin,destination:wheelProgress(id,actions).route[origin]});
  for(const corner of corners)run({type:'install',corner});
  run({type:'ground'});
  run({type:'torque',corner:'RF'});
  const torque=wheelProgress(id,actions);
  assert.equal(torque.origin.RF,'LR');
  assert(torque.torqued.has('RF'));
  assert(!torque.torqued.has('LR'));
  assert.throws(()=>run({type:'pressure',corner:'RF',psi:35}),/current phase/);
  for(const corner of ['LF','LR','RR'] as Corner[])run({type:'torque',corner});
  for(const corner of corners)run({type:'pressure',corner,psi:corner.endsWith('F')?35:33});
  assert.throws(()=>run({type:'tpms-verify'}),/current phase/);
  run({type:'tpms-start'});
  assert.equal(wheelProgress(id,actions).tpms,'learning');
  run({type:'tpms-verify'});
  assert.equal(wheelProgress(id,actions).phase,'complete');
  assert.throws(()=>run({type:'undo'}),/complete/);
});

test('missing checks stay uninspected while serious or measured damage stays visible',()=>{
  const blank=emptyResult();
  assert.equal(tireCondition('camry',blank,null),'gray');
  const partial={...blank,tireCoverage:{...blankCoverage,tread:'clear' as const},readings:{center:6}};
  assert(missingTireChecks(partial).includes('Inner sidewall'));
  assert.equal(tireCondition('crv',partial,null),'gray');
  assert.equal(tireCondition('crv',{...partial,readings:{center:2}},null),'red');
  assert.equal(tireCondition('camry',{...partial,readings:{center:6,psi:20}},35),'yellow');
  assert.equal(tireCondition('camry',{...partial,tireCoverage:{...blankCoverage,outer:'stop'}},null),'red');
});

test('an unknown shop rotation starts a new identity baseline without inventing a pattern',()=>{
  const setup=blankSetup(),id=crypto.randomUUID(),previous=makePlan('crv',setup,[]);
  const next=makePlan('crv',setup,[{id,status:'finished',work:{date:'2026-12-01',taskStates:{rotate:'done'}}}]);
  assert.equal(next.baseline,id);
  assert.equal(next.previous,null);
  for(const corner of corners)assert.notEqual(next.tires[corner],previous.tires[corner]);
});
