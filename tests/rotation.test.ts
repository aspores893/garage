import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankSetup,emptyStages,formatTireSize,makePlan,pattern,setupGaps,rotationError,type InstalledSetup,type RotationRecord} from '../src/domain/rotation';
test('owner diagrams, incompatible sets, physical tire continuity and support/torque invariants',()=>{
  const setup:InstalledSetup={...blankSetup(),direction:'unmarked',fit:'original-interchangeable',frontSize:'235/60R18',rearSize:'235/60R18'};
  assert.equal(pattern('camry',setup)?.LR,'LF');
  assert.equal(pattern('crv',setup)?.LR,'RF');
  assert.equal(pattern('crv',{...setup,direction:'directional'})?.LR,'LF');
  // Owner decision 2026-12-03: the tires are always the right size on matching wheels, so only the CR-V's arrow matters.
  assert.equal(pattern('crv',{...setup,direction:'unknown'}),null);
  for(const patch of [{rearSize:'other'},{fit:'other'},{frontSize:'',rearSize:''},{fit:'unknown'}] as const)assert.notEqual(pattern('crv',{...setup,...patch}),null);
  assert.deepEqual(pattern('camry',blankSetup()),{LF:'LR',RF:'RR',LR:'LF',RR:'RF'},'Toyota swaps same-side, arrow or not.');
  assert.deepEqual(setupGaps('crv',{...setup,frontSize:'',direction:'unknown',fit:'unknown'}),['sidewall arrow']);
  // Sidewall readings as typed (kept for the Settings record): spacing, case and the load/speed rating are tidied.
  assert.equal(formatTireSize(' 235 65 r17 104h'),'235/65R17 104H');
  assert.equal(formatTireSize('P225/45ZR18'),'P225/45R18');
  assert.equal(formatTireSize('unknown'),'unknown');
  const first=makePlan('crv',setup,[]);
  const r:RotationRecord={plan:first,stages:emptyStages(),grounded:false,tpms:false};
  assert.ok(rotationError({...r,stages:{...r.stages,LF:3}}));
  assert.ok(rotationError({...r,grounded:true}));
  const history=[{id:crypto.randomUUID(),status:'finished',work:{date:'2026-10-01',taskStates:{rotate:'done'},rotation:{...r,grounded:true,tpms:true,stages:{LF:4,RF:4,LR:4,RR:4}}}}];
  assert.equal(makePlan('crv',setup,history).tires.RF,first.tires.LR);
  assert.equal(makePlan('crv',{...setup,setId:crypto.randomUUID()},history).previous,null);
  const shop={id:crypto.randomUUID(),status:'finished',work:{date:'2026-10-05',taskStates:{rotate:'done'}}};
  const reset=makePlan('crv',setup,[...history,shop]);
  assert.equal(reset.previous,null);
  assert.equal(reset.baseline,shop.id);
  assert.notEqual(reset.tires.LF,first.tires.LF);
});
