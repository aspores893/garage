// Imported service history mapping and plan (docs/PLANNING-CONTRACTS.md §5). Synthetic data only.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {buildImportPlan,importKey,importSessionId,mapDescription,namedServiceMilestone,performedBy,type PlannedService} from '../src/domain/history-import';
import {catalog} from '../src/content/catalog';
import {importedSession} from '../src/server/history-import';

const fixture=JSON.parse(readFileSync(new URL('./fixtures/history-synthetic.json',import.meta.url),'utf8'));
const today='2026-12-02';
const file=(vehicles:object)=>({format:'homebase-garage.history-import/1',source:{id:'synthetic-unit'},vehicles});
const visit=(items:string[],extra:object={})=>({date:'2025-01-01',odometer:20000,provider:'Synthetic Elm Toyota',items,...extra});
const only=(vehicle:'camry'|'crv',items:string[])=>{
  const plan=buildImportPlan(file({[vehicle]:{services:[visit(items)]}}),{today});
  assert.deepEqual(plan.errors,[]);
  return plan.events[0] as PlannedService;
};

test('every contract mapping row maps to its catalog task and qualifier',()=>{
  const rows:[string,'camry'|'crv',string[],string?][]=[
    ['Oil and filter changed','camry',['oil-filter']],
    ['Tires rotated','crv',['rotate']],
    ['Cabin air filter replaced/cleaned','camry',['cabin-filter'],'replaced-or-cleaned'],
    ['Air filter replaced','crv',['engine-filter'],'interpreted'],
    ['Brake fluid flushed/changed','crv',['brake-fluid']],
    ['Rear differential fluid flushed/changed','crv',['diff']],
    ['Brakes checked','camry',['brake-visual']],
    ['Fluids checked','crv',['fluids']],
    ['Floor mat(s) checked','camry',['floor']],
    ['Wipers/washers checked','camry',['wipers']],
    ['Exhaust system checked','camry',['exhaust']],
    ['Steering/suspension checked','camry',['steering','suspension']],
    ['Cooling system checked','camry',['cool-inspect']],
    ['Radiator checked','camry',['cool-inspect']],
    ['Antifreeze/coolant checked','camry',['cool-inspect']],
    ['Driveshaft checked','camry',['cv'],'interpreted'],
    ['Maintenance reminder reset','crv',['reset']],
  ];
  for(const [text,vehicle,tasks,qualifier] of rows){
    const mapping=mapDescription(vehicle,text);
    assert.equal(mapping.kind,'task',text);
    if(mapping.kind!=='task')continue;
    assert.deepEqual(mapping.tasks,tasks,text);
    assert.equal(mapping.qualifier,qualifier,text);
    for(const task of tasks)assert.ok(catalog[vehicle][task],`${task} is a ${vehicle} catalog task`);
  }
  for(const text of ['Vehicle serviced','Maintenance inspection completed','Pre-delivery inspection completed'])
    assert.deepEqual(mapDescription('camry',text),{kind:'visit-level',milestone:null});
  assert.deepEqual(mapDescription('camry','15,000 mile service performed'),{kind:'visit-level',milestone:15000});
  // Other spellings stay visit-level, but claim a milestone only where the needs engine reads one from the stored text.
  for(const text of ['15000 mile service performed.','15,000  Mile Service Performed.'])
    assert.deepEqual(mapDescription('crv',text),{kind:'visit-level',milestone:null},text);
  assert.equal(namedServiceMilestone(' 15,000 Mile service performed '),15000);
  assert.equal(namedServiceMilestone('15000 mile service performed'),null);
  for(const text of ['Engine/powertrain computer/module checked','Glass repaired','Mud flaps/splash guards installed','Something new entirely'])
    assert.equal(mapDescription('camry',text).kind,'unmapped',text);
  assert.equal(mapDescription('camry','  oil AND filter changed. ').kind,'task','Matching ignores case, spacing and a final period.');
});

test('the duplicated differential description is one diff task with both descriptions in provenance, and no CVT service',()=>{
  const event=only('crv',['Vehicle serviced','Differential fluid flushed/changed','Rear differential fluid flushed/changed']);
  assert.deepEqual(event.tasks.map(task=>task.id),['diff']);
  const items=event.provenance.items.filter(item=>item.task==='diff');
  assert.deepEqual(items.map(item=>item.text),['Differential fluid flushed/changed','Rear differential fluid flushed/changed']);
  assert.equal(items[0].qualifier,'duplicate-description');
  assert.equal(items[1].qualifier,undefined);
  assert.ok(!event.tasks.some(task=>task.id==='cvt'));
  // Alone, the generic description is not credited to the differential or the CVT.
  const alone=only('crv',['Differential fluid flushed/changed']);
  assert.equal(alone.tasks.length,1);
  assert.match(alone.tasks[0].id,/^custom-[0-9a-f-]{36}$/);
  assert.equal(alone.provenance.items[0].qualifier,'unmapped');
});

test('a Minder reset never records Minder codes',()=>{
  const event=only('crv',['Oil and filter changed','Maintenance reminder reset']);
  assert.deepEqual(event.tasks.map(task=>task.id).sort(),['oil-filter','reset']);
  const record=importedSession(event);
  assert.deepEqual(record.work.resets,[]);
  assert.equal(record.work.code,'');
  assert.equal(record.work.oilLife,null);
  assert.equal(record.work.taskStates.reset,'done');
  assert.equal(record.work.taskEvidence.reset,'import');
  assert.match(event.provenance.items.find(item=>item.task==='reset')?.note??'',/No Maintenance Minder codes/);
  assert.deepEqual(importedSession(only('camry',['Maintenance reminder reset'])).work.resets,['scheduled'],'Toyota has one scheduled reminder');
});

test('every description is kept in provenance and unmapped ones become deterministic owner-record tasks',()=>{
  const plan=buildImportPlan(fixture,{today});
  assert.deepEqual(plan.errors,[]);
  const services=plan.events.filter((event):event is PlannedService=>event.kind==='service');
  for(const event of services){
    assert.deepEqual(event.provenance.items.map(item=>item.text),event.descriptions,'one provenance item per original description, in order');
    assert.ok(event.tasks.length>0,'every record has at least one item');
    for(const item of event.provenance.items){
      if(item.qualifier==='visit-level'&&item.task===null)continue;
      assert.ok(item.task&&event.tasks.some(task=>task.id===item.task),`${item.text} points at a task on the record`);
    }
  }
  const big=services.find(event=>event.date==='2025-06-10')!;
  const custom=big.tasks.filter(task=>task.title!==null);
  assert.deepEqual(custom.map(task=>task.title),['Engine/powertrain computer/module checked']);
  assert.match(custom[0].id,/^custom-[0-9a-f-]{36}$/);
  assert.equal(big.tasks.filter(task=>task.id==='cool-inspect').length,1,'two cooling descriptions credit one inspection');
  assert.deepEqual(big.provenance.items.filter(item=>item.task==='cool-inspect').map(item=>item.text),['Cooling system checked','Radiator checked']);
  assert.ok(big.tasks.some(task=>task.id==='suspension')&&big.tasks.some(task=>task.id==='steering'));
  const again=buildImportPlan(fixture,{today});
  assert.deepEqual(again.events,plan.events,'the plan, its ids and hashes are deterministic');
  // A visit with only visit-level descriptions keeps one owner-record item named from them.
  const delivery=services.find(event=>event.date==='2025-03-04')!;
  assert.deepEqual(delivery.tasks.map(task=>task.title),['Pre-delivery inspection completed']);
  assert.match(delivery.tasks[0].id,/^custom-[0-9a-f-]{36}$/);
  assert.ok(delivery.provenance.items.every(item=>item.qualifier==='visit-level'&&item.task===delivery.tasks[0].id),
    'visit-level descriptions keep their qualifier and point at the placeholder item');
  assert.equal(delivery.miles,null);
});

test('keys, session ids, providers and records follow the contract',()=>{
  const key=importKey('crv','service','2025-02-14','Synthetic Riverside Honda');
  assert.equal(key,'carfax:crv:service:2025-02-14:synthetic-riverside-honda');
  assert.equal(importSessionId(key),importSessionId(key));
  assert.notEqual(importSessionId(key),importSessionId(key.replace('2025','2024')));
  assert.equal(performedBy('Synthetic Riverside Honda'),'Dealership');
  assert.equal(performedBy('Synthetic Westfield Toyota'),'Dealership');
  assert.equal(performedBy('Synthetic Lakeside Windshield'),'Independent shop');
  const plan=buildImportPlan(fixture,{today});
  const admin=plan.events.filter(event=>event.kind==='administrative');
  assert.deepEqual(admin.map(event=>event.importKey).sort(),[
    'carfax:camry:administrative:2025-03-05:synthetic-motor-vehicle-agency',
    'carfax:camry:administrative:2026-03-01:synthetic-motor-vehicle-agency',
    'carfax:crv:administrative:2024-01-05:synthetic-motor-vehicle-agency',
    'carfax:crv:administrative:2025-09-01:synthetic-auction-report']);
  const event=plan.events.find((item):item is PlannedService=>item.kind==='service'&&item.date==='2026-04-20')!;
  const record=importedSession(event);
  assert.equal(record.id,event.sessionId);
  assert.equal(record.status,'finished');
  assert.equal(record.work.provider,'Synthetic Westfield Toyota');
  assert.equal(record.work.performedBy,'Dealership');
  assert.equal(record.work.provenance?.importKey,event.importKey);
  for(const task of record.tasks){
    assert.equal(record.work.taskStates[task.procedure.id],'done');
    assert.equal(record.work.taskEvidence[task.procedure.id],'import');
  }
  assert.deepEqual(record.work.results,{},'inspections are performed with results not documented');
  const rotation=record.tasks.find(task=>task.procedure.id==='rotate')!;
  assert.deepEqual(rotation.procedure.steps.map(step=>step.id),['historical-rotation'],'no tire positions');
  assert.ok(record.work.rotationLoggedAt);
  assert.equal(record.work.rotation,undefined);
});

test('the plan rejects other vehicles, inapplicable tasks, future dates and colliding keys',()=>{
  assert.match(buildImportPlan(file({accord:{services:[]}}),{today}).errors.join(),/accord|Unrecognized/i);
  assert.match(buildImportPlan({...file({}),format:'other/1'},{today}).errors.join(),/format/);
  assert.match(buildImportPlan(file({crv:{services:[visit(['Floor mat(s) checked'])]}}),{today}).errors.join(),/floor, which does not apply to the crv/);
  assert.match(buildImportPlan(file({camry:{services:[visit(['Rear differential fluid flushed/changed'])]}}),{today}).errors.join(),/diff, which does not apply to the camry/);
  assert.match(buildImportPlan(file({camry:{services:[visit(['Tires rotated'],{date:'2027-01-01'})]}}),{today}).errors.join(),/future/);
  assert.match(buildImportPlan(file({camry:{services:[visit(['Tires rotated']),visit(['Oil and filter changed'])]}}),{today}).errors.join(),/more than one event/);
  // On the AWD Honda a driveshaft check is not read as the Toyota CV boot inspection.
  assert.equal(only('crv',['Driveshaft checked']).provenance.items[0].qualifier,'unmapped');
});
