import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog } from '../src/content/catalog';
import { vehicle,session,work } from '../src/domain/model';
import { addMonths,planToyota,planHonda,parseMinder,resettable,toyotaMilestone,scheduledToyotaPages } from '../src/domain/schedule';
import { physicalOrder,preparation,toolStatus } from '../src/domain/preparation';

const camry=vehicle.parse({id:'camry',vin:'',trim:'LE',asOf:'2026-11-30',inService:null,odometer:80000,flags:[]});
const crv=vehicle.parse({...camry,id:'crv',trim:'',odometer:60100,inService:'2021-01-30'});
test('US Honda A/B interpretation, canonical order, and invalid input',()=>{
  assert.deepEqual(parseMinder(' b 1 2 3 1 '),['B','1','2','3']);
  assert.deepEqual(parseMinder(' 6b71 '),['B','1','6','7']);
  assert.throws(()=>parseMinder('AB1'));
  assert.throws(()=>parseMinder('B019'));
  const plan=planHonda(crv,[],'2026-11-30','B167');
  const observed=plan.filter(row=>row.status==='Observed').map(row=>row.procedure.id);
  for(const key of ['oil-filter','brakes','steering','suspension','cv','hoses','fluids','exhaust','fuel','rotate','diff','brake-fluid'])assert.ok(observed.includes(key),key);
  assert.ok(!observed.includes('cvt'));
  assert.ok(!observed.includes('inverter'));
  assert.deepEqual(resettable('B1',{rotate:'done','oil-filter':'done'}),['1']);
});
test('Honda conditions are independent and 36-month reset calculation is calendar-based',()=>{
  const rows=planHonda({...crv,flags:['mountain','dust']},[],'2026-11-30');
  assert.ok(rows.some(row=>row.procedure.id==='cvt'));
  assert.ok(rows.some(row=>row.procedure.id==='engine-filter'));
  assert.ok(!rows.some(row=>row.procedure.id==='cabin-filter'));
  assert.equal(rows.find(row=>row.procedure.id==='brake-fluid')?.date,'2024-01-30');
  assert.equal(addMonths('2024-01-31',1),'2024-02-29');
  assert.equal(addMonths('2024-02-29',12),'2025-02-28');
});
test('Toyota printed schedule baseline and independent conditions',()=>{
  assert.equal(scheduledToyotaPages.length,24);
  for(const row of scheduledToyotaPages)for(const task of toyotaMilestone(row.miles,[]).tasks)assert.ok(catalog.camry[task],task);
  assert.ok(!toyotaMilestone(5000,[]).tasks.includes('oil-filter'));
  assert.ok(toyotaMilestone(5000,['cold']).tasks.includes('oil-filter'));
  assert.ok(!toyotaMilestone(5000,['cold']).tasks.includes('chassis'));
  assert.ok(toyotaMilestone(10000,[]).tasks.includes('cabin-filter'));
  for(const task of ['hv-clean','oil-filter','cabin-filter','rotate','reset'])assert.ok(toyotaMilestone(80000,[]).tasks.includes(task));
  assert.ok(!toyotaMilestone(80000,[]).tasks.includes('transaxle'));
  assert.ok(toyotaMilestone(60000,['heavy']).tasks.includes('transaxle'));
  assert.ok(toyotaMilestone(100000,[]).tasks.includes('engine-coolant'));
  assert.ok(toyotaMilestone(120000,[]).tasks.includes('plugs'));
  assert.ok(toyotaMilestone(150000,[]).tasks.includes('inverter'));
  assert.ok(!toyotaMilestone(80000,[]).tasks.includes('diff'));
});
test('Unknown and deferred Toyota work remain visible; coolant recurrence follows documented replacement',()=>{
  const base={id:'610ee70f-681a-47e8-9061-dbc2bf476994',vehicleId:'camry',version:'test',revision:1,status:'finished',updatedAt:'2026-11-30',tasks:[
    {procedure:catalog.camry['engine-coolant'],milestone:100000,reason:'Maintenance guide'},
  ]};
  const done=session.parse({...base,work:work.parse({date:'2024-01-31',odometer:101000,performedBy:'DIY',taskStates:{'engine-coolant':'done'}})});
  const deferred=session.parse({...base,work:{...done.work,taskStates:{'engine-coolant':'deferred'}}});
  const standard=planToyota(camry,[],'2026-11-30');
  assert.equal(standard.find(item=>item.procedure.id==='oil-filter')?.status,'History needed');
  const engine=planToyota({...camry,odometer:140000},[done],'2027-01-31').find(item=>item.procedure.id==='engine-coolant');
  assert.equal(engine?.date,'2029-01-31');
  assert.equal(engine?.status,'Upcoming');
  const missed=planToyota({...camry,odometer:140000},[deferred],'2027-01-31').find(item=>item.procedure.id==='engine-coolant');
  assert.equal(missed?.status,'History needed');
});
test('Future-dated records do not satisfy an earlier plan and physical dependencies stay in workshop order',()=>{
  const base={id:'710ee70f-681a-47e8-9061-dbc2bf476994',vehicleId:'camry',version:'test',revision:1,status:'finished',updatedAt:'2027-12-01',tasks:[
    {procedure:catalog.camry['oil-filter'],milestone:80000,reason:'Maintenance guide'},
  ]};
  const future=session.parse({...base,work:work.parse({date:'2027-12-01',odometer:81000,performedBy:'DIY',taskStates:{'oil-filter':'done'}})});
  assert.equal(planToyota(camry,[future],'2026-11-30').find(item=>item.procedure.id==='oil-filter')?.status,'History needed');
  const ordered=physicalOrder(['rotate','brakes','tires'].map(id=>({procedure:catalog.camry[id],reason:'Test',milestone:null})));
  assert.deepEqual(ordered.map(row=>row.procedure.id),['tires','brakes','rotate']);
});
test('preparation subtracts verified compatible stock and converts supported units',()=>{
  const stock={id:'810ee70f-681a-47e8-9061-dbc2bf476994',vehicleId:'camry',kind:'inventory',title:'0W-16 engine oil',date:'2026-11-30',odometer:null,notes:'',state:'Fluid',component:'',position:'',quantity:2,unit:'qt',cents:null,sku:'',vendor:'',link:'',revision:0,linkedSessionId:'',resolvedOn:''} as const;
  const tasks=[{procedure:catalog.camry['oil-filter'],reason:'Test',milestone:null}];
  assert.equal(preparation('camry',tasks,[stock]).find(row=>row.key==='engine-oil')?.needed,4.8);
  const matched={...stock,stockFitment:{key:'engine-oil' as const,grade:'camry-engine-oil'}};
  const wrong={...stock,stockFitment:{key:'engine-oil' as const,grade:'crv-engine-oil'}};
  const rows=preparation('camry',tasks,[matched,wrong,{...matched,unit:'L',quantity:1}]);
  assert.equal(rows.find(row=>row.key==='engine-oil')?.quantity,4.8);
  assert.equal(rows.find(row=>row.key==='engine-oil')?.available,3.057);
  assert.equal(rows.find(row=>row.key==='engine-oil')?.needed,1.743);
  assert.equal(rows.find(row=>row.key==='oil-filter')?.status,'Confirm part');
  assert.equal(rows.find(row=>row.key==='oil-filter')?.toBuy,0);
});

test('tool readiness needs the recorded condition and applicable range',()=>{
  const tool={name:'Torque wrench' as const,quantity:1,details:'Reported wrench'};
  assert.equal(toolStatus(tool.name,[tool],[],40),'Check condition');
  assert.equal(toolStatus(tool.name,[{...tool,condition:'ready',torqueRange:{min:55,max:200}}],[],40),'Check torque range');
  assert.equal(toolStatus(tool.name,[{...tool,condition:'ready',torqueRange:{min:20,max:100}}],[],40),'Ready');
  const tasks=[{procedure:catalog.crv.cvt,reason:'Test',milestone:null}];
  const fluid=preparation('crv',tasks,[]).find(row=>row.key==='cvt-fluid');
  assert.equal(fluid?.quantity,null);
  assert.equal(fluid?.toBuy,0);
});
