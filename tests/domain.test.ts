import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog } from '../src/content/catalog';
import { readFileSync } from 'node:fs';
import { procedure,vehicle,session,work } from '../src/domain/model';
import { addMonths,planToyota,planHonda,parseMinder,resettable,toyotaMilestone,scheduledToyotaPages } from '../src/domain/schedule';
import { ownsTool,physicalOrder,preparation,recordChecklist,setupNotes,taskSpecs,toolLine,toolStatus } from '../src/domain/preparation';
import { blankSetup,equipmentNames,installedSetup } from '../src/domain/rotation';
import { applicableSupply,fluidGrades,stockFitmentError,camryOilCertification,maintenanceSpecs,partCandidates } from '../src/domain/supplies';
import { padNewThickness,padWearLimit } from '../src/domain/wheel-area';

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
  assert.ok(!rows.some(row=>row.procedure.id==='engine-filter'),'No dusty-roads filter exception (owner 2026-12-20).');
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
test('preparation counts stock by type alone and converts supported units (owner, 2026-12-18: no grade or part-number checks)',()=>{
  const stock={id:'810ee70f-681a-47e8-9061-dbc2bf476994',vehicleId:'camry',kind:'inventory',title:'0W-16 engine oil',date:'2026-11-30',odometer:null,notes:'',state:'Fluid',component:'',position:'',quantity:2,unit:'qt',cents:null,sku:'',vendor:'',link:'',revision:0,linkedSessionId:'',resolvedOn:''} as const;
  const tasks=[{procedure:catalog.camry['oil-filter'],reason:'Test',milestone:null}];
  assert.equal(preparation('camry',tasks,[stock]).find(row=>row.key==='engine-oil')?.needed,4.8);
  const matched={...stock,stockFitment:{key:'engine-oil' as const,grade:'camry-engine-oil'}};
  const otherGrade={...stock,stockFitment:{key:'engine-oil' as const,grade:'crv-engine-oil'}};
  const rows=preparation('camry',tasks,[matched,otherGrade,{...matched,unit:'L',quantity:1}]);
  const oil=rows.find(row=>row.key==='engine-oil')!;
  assert.equal(oil.quantity,4.8);
  assert.equal(oil.available,5.057,'A saved grade never decides whether an item counts.');
  assert.equal(oil.needed,0);
  assert.equal(oil.status,'In stock');
  const low=preparation('camry',tasks,[matched]).find(row=>row.key==='engine-oil')!;
  assert.equal(low.status,'Low');
  assert.equal(low.toBuy,2.8);
  const filter=rows.find(row=>row.key==='oil-filter')!;
  assert.equal(filter.status,'Buy');
  assert.equal(filter.toBuy,1);
  const shelf={...stock,title:'Oil filter',state:'Part' as const,unit:'each',quantity:3,stockFitment:{key:'oil-filter' as const}};
  assert.equal(preparation('camry',tasks,[shelf]).find(row=>row.key==='oil-filter')?.status,'In stock','A typed part counts without a part number.');
  const bottle={...matched,unit:'bottle',quantity:1};
  assert.equal(preparation('camry',tasks,[bottle]).find(row=>row.key==='engine-oil')?.status,'In stock','A unit that does not convert still counts as on hand.');
});

test('having a tool is enough; only a recorded torque range that misses the spec is flagged (owner, 2026-12-20)',()=>{
  const tool={name:'Torque wrench' as const,quantity:1,details:'Reported wrench'};
  assert.equal(toolStatus(tool.name,[tool],[],40),'Ready');
  assert.equal(toolStatus(tool.name,[{...tool,condition:'service-due'}],[],40),'Ready');
  assert.equal(toolStatus(tool.name,[{...tool,condition:'ready',torqueRange:{min:55,max:200}}],[],40),'Check torque range');
  assert.equal(toolStatus(tool.name,[{...tool,condition:'ready',torqueRange:{min:20,max:100}}],[],40),'Ready');
  const tasks=[{procedure:catalog.crv.cvt,reason:'Test',milestone:null}];
  const fluid=preparation('crv',tasks,[]).find(row=>row.key==='cvt-fluid');
  assert.equal(fluid?.quantity,null);
  assert.equal(fluid?.toBuy,0);
});

// Milestone 4: preparation for the grounded under-hood, filter, battery, wiper and oil-record work.
const snap=(vid:'camry'|'crv',id:string)=>({procedure:catalog[vid][id],reason:'Synthetic test',milestone:null});
test('under-hood order: engine-off work first, cold reservoir checks before any oil service, resets last',()=>{
  const ids=['reset','fluids','engine-filter','oil-filter','wipers','rotate','cool-inspect','battery','cabin-filter','tires','brakes','lights','air-check'];
  const ordered=physicalOrder(ids.map(id=>snap('camry',id))).map(row=>row.procedure.id);
  assert.deepEqual(ordered.slice(0,2).sort(),['cool-inspect','tires'],'Cold checks (pressures, cooling system) come first.');
  assert.equal(ordered.at(-1),'reset');
  // WF-OIL phase 1 / WF-UNDERHOOD: the cold coolant, inverter and brake levels are read before the oil service warms the engine.
  assert.equal(ordered.indexOf('fluids')+1,ordered.indexOf('oil-filter'),'Fluids run just before the oil service.');
  for(const before of ['cool-inspect','engine-filter','cabin-filter','air-check','battery','wipers','lights'])
    assert.ok(ordered.indexOf(before)<ordered.indexOf('fluids'),before);
  for(const after of ['brakes','rotate'])assert.ok(ordered.indexOf('oil-filter')<ordered.indexOf(after),after);
  assert.ok(ordered.indexOf('engine-filter')<ordered.indexOf('oil-filter'),'Filters while off come before any oil service.');
  assert.ok(ordered.indexOf('brakes')<ordered.indexOf('rotate'),'Wheel ordering is unchanged.');
  const crv=physicalOrder(['oil','fluids','reset','engine-filter','belt'].map(id=>snap('crv',id))).map(row=>row.procedure.id);
  assert.deepEqual(crv,['belt','engine-filter','fluids','oil','reset']);
  // Without an oil service the warm dipstick check still comes after the wheel work.
  const noOil=physicalOrder(['fluids','rotate','brakes','engine-filter','reset'].map(id=>snap('crv',id))).map(row=>row.procedure.id);
  assert.deepEqual(noOil,['engine-filter','brakes','rotate','fluids','reset']);
});
test('research tool wording maps to saved equipment; optional tools are never missing or bought',()=>{
  assert.deepEqual(toolLine('8 mm socket and short hand ratchet'),{name:'8 mm socket and ratchet',optional:false});
  assert.deepEqual(toolLine('Light'),{name:'Flashlight',optional:false});
  assert.deepEqual(toolLine('Battery tester compatible with actual chemistry/rating (optional)'),{name:'12V battery tester',optional:true});
  assert.deepEqual(toolLine('Vacuum with nozzle'),{name:'Vacuum with nozzle',optional:false});
  assert.equal(toolLine('Hands (two clamps and two guides)'),null);
  assert.equal(toolLine('Vehicle controls'),null);
  for(const line of ['8 mm socket and short hand ratchet','Vacuum with nozzle','Safety glasses','Face shield','Gloves','Clean funnel'])
    assert.ok((equipmentNames as readonly string[]).includes(toolLine(line)!.name),line);
  const base=catalog.crv.battery;
  const battery=procedure.parse({...base,tools:['Flashlight','Safety glasses','12V battery tester (optional)','Hands']});
  const tasks=[{procedure:battery,reason:'Test',milestone:null},{procedure:procedure.parse({...base,id:'battery-2',tools:['Light']}),reason:'Test',milestone:null}];
  const rows=preparation('crv',tasks,[],[{name:'Flashlight',quantity:1,details:''}]);
  assert.deepEqual(rows.filter(row=>row.kind==='tool').map(row=>row.title),['Flashlight','Safety glasses','12V battery tester']);
  assert.equal(rows.find(row=>row.title==='Flashlight')?.status,'Ready');
  assert.equal(rows.find(row=>row.title==='Safety glasses')?.toBuy,1);
  const tester=rows.find(row=>row.title==='12V battery tester')!;
  assert.equal(tester.optional,true);
  assert.equal(tester.toBuy,0);
  const stocked={id:'910ee70f-681a-47e8-9061-dbc2bf476994',vehicleId:'crv',kind:'inventory',title:'12v battery tester',date:'2026-11-30',odometer:null,notes:'',state:'Tool',component:'',position:'',quantity:1,unit:'',cents:null,sku:'',vendor:'',link:'',revision:0,linkedSessionId:'',resolvedOn:''} as const;
  assert.equal(preparation('crv',tasks,[stocked]).find(row=>row.title==='12V battery tester')?.status,'Ready','An inventory tool is ready without a condition check.');
  assert.equal(ownsTool('12V battery tester',[],[stocked],'crv'),true,'An inventory tool counts as owned.');
  assert.equal(ownsTool('12V battery tester',[],[stocked],'camry'),false,'Inventory is per vehicle.');
  assert.equal(ownsTool('Drain pan',[{name:'Drain pan',quantity:1,details:''}],[],'camry'),true);
  assert.equal(ownsTool('Drain pan',[],[{...stocked,quantity:0,title:'Drain pan'}],'crv'),false,'None left in stock is not owned.');
  // A required use of the same tool elsewhere wins over the optional line.
  const required=procedure.parse({...base,id:'battery-3',tools:['12V battery tester']});
  assert.equal(preparation('crv',[...tasks,{procedure:required,reason:'Test',milestone:null}],[]).find(row=>row.title==='12V battery tester')?.optional,false);
});
test('prepare lists needs by type; nothing is verified against a saved product or catalog part',()=>{
  const tasks=['engine-filter','oil-filter','wipers'].map(id=>snap('crv',id));
  const rows=preparation('crv',tasks,[]);
  const air=rows.find(row=>row.key==='engine-filter')!;
  assert.equal(air.sku,undefined);
  assert.equal(air.toBuy,1);
  const filter=rows.find(row=>row.key==='oil-filter')!;
  assert.equal(filter.status,'Buy');
  assert.equal(filter.detail,undefined,'No catalog part number or VIN check.');
  const blades=rows.filter(row=>row.key.startsWith('wiper-'));
  assert.deepEqual(blades.map(row=>row.key),['wiper-driver','wiper-passenger','wiper-rear']);
  assert.ok(blades.every(row=>row.optional&&row.toBuy===0&&!row.buy),'Blades are bought only when the inspection finds them worn.');
  assert.equal(blades[0].status,'If needed');
  assert.match(blades[0].detail??'',/length on the old blade/);
  assert.ok(!preparation('camry',[snap('camry','wipers')],[]).some(row=>row.key==='wiper-rear'),'The Camry has no rear wiper.');
  // The oil service need covers the under-hood top-up line; a top-up alone is never a purchase.
  const both=preparation('crv',[snap('crv','oil-filter'),snap('crv','fluids')],[]).find(row=>row.key==='engine-oil')!;
  assert.equal(both.quantity,3.7);
  assert.ok(!both.optional);
  const topUp=preparation('crv',[snap('crv','fluids')],[]).find(row=>row.key==='engine-oil')!;
  assert.equal(topUp.optional,true);
  assert.equal(topUp.toBuy,0);
  assert.equal(topUp.status,'If needed');
});

test('both Camry coolant circuits share one premix item without assuming a refill amount',()=>{
  const tasks=['engine-coolant','inverter'].map(id=>snap('camry',id));
  const rows=preparation('camry',tasks,[]).filter(item=>item.kind!=='tool');
  assert.equal(rows.length,1);
  assert.deepEqual(rows[0].stockFitment,{key:'engine-coolant'});
  assert.equal(rows[0].buy,true,'An unknown amount still goes on the shopping list when none is on hand.');
  assert.equal(rows[0].toBuy,0);
  assert.equal(rows[0].quantity,null);
  assert.match(rows[0].detail??'',/Toyota Super Long Life Coolant/i);
});
test('Camry oil certification follows the research build-date split and is never guessed',()=>{
  assert.match(maintenanceSpecs.camry.oilGrade.context,/API SN\/RC/);
  assert.match(maintenanceSpecs.camry.oilGrade.context,/08\/2021 onward article specifies ILSAC GF-6B/);
  const unknown=camryOilCertification();
  assert.equal(unknown.known,false);
  assert.match(unknown.label,/API SN\/RC.*ILSAC GF-6B/);
  assert.equal(camryOilCertification('2021-08').known,false);
  assert.equal(camryOilCertification('2021-03').label,'API SN/RC');
  assert.equal(camryOilCertification('2021-11').label,'ILSAC GF-6B');
  const row=(month?:string)=>preparation('camry',[snap('camry','oil-filter')],[],[],{...blankSetup(),buildMonth:month}).find(item=>item.key==='engine-oil')!;
  assert.match(row().detail??'',/API SN\/RC.*ILSAC GF-6B/);
  assert.equal(row().needsBuildMonth,true);
  assert.ok(!row('2021-08').needsBuildMonth);
  assert.ok(!row('2021-02').needsBuildMonth);
  assert.match(row('2021-02').detail??'',/^SAE 0W-16 API SN\/RC\. /);
  assert.throws(()=>installedSetup.parse({...blankSetup(),buildMonth:'2021-13'}));
});
test('research part candidates match the cited procedure records',()=>{
  const folder={camry:'camry-hybrid',crv:'crv-awd'} as const;
  for(const vid of ['camry','crv'] as const)for(const [key,candidate] of Object.entries(partCandidates[vid])){
    const text=readFileSync(new URL(`../research/automotive/procedures/${folder[vid]}/${candidate!.operation}.json`,import.meta.url),'utf8');
    for(const part of candidate!.parts)assert.ok(text.includes(part),`${vid} ${key} ${part}`);
    assert.ok(text.includes(candidate!.source),`${vid} ${key} source`);
  }
});
test('new pad thickness and pad minimums match the research specifications',()=>{
  const specs=JSON.parse(readFileSync(new URL('../research/automotive/specifications/specifications.json',import.meta.url),'utf8'));
  const flat=JSON.stringify(specs);
  const value=(id:string)=>{const match=new RegExp(`\\{"id":"${id}"[^}]*?"value":([0-9.]+)`).exec(flat);return match?Number(match[1]):undefined;};
  for(const vid of ['camry','crv'] as const)for(const axle of ['front','rear'] as const){
    assert.equal(value(padNewThickness[vid][axle].spec),padNewThickness[vid][axle].value,`${vid} ${axle}`);
  }
  assert.equal(padWearLimit('camry','Left rear'),value('T-PADS-SPEC-2'));
  assert.equal(padWearLimit('crv','Right front'),value('H-PADS-SPEC-2'));
});
test('prepare specs show each value once; record and shop checklists come from procedure.record',()=>{
  const spec={text:'Synthetic 1.5 L span',source:'T',section:'Synthetic'};
  const fluids=procedure.parse({...catalog.camry.fluids,specs:[spec],steps:catalog.camry.fluids.steps.map((step,index)=>index?{...step,guide:undefined}:{...step,guide:{specs:[{...spec,text:' synthetic 1.5 L  span'},{text:'Synthetic grade',source:'T-OIL-SPEC-1'}]}})});
  const oil=procedure.parse({...catalog.camry['oil-filter'],specs:[spec],steps:catalog.camry['oil-filter'].steps.map(step=>({...step,guide:undefined})),record:[{id:'grade',label:'Oil grade',kind:'text'},{id:'quantity',label:'Quantity added',kind:'number',unit:'qt'}]});
  const groups=taskSpecs([{procedure:fluids,reason:'',milestone:null},{procedure:oil,reason:'',milestone:null}]);
  assert.deepEqual(groups.map(group=>[group.task,group.specs.map(line=>line.text)]),[['fluids',['Synthetic 1.5 L span','Synthetic grade']]],
    'A value already shown for an earlier task is not repeated, and a task with nothing new has no group.');
  assert.deepEqual(recordChecklist(oil),['Oil grade','Quantity added (qt)']);
  assert.deepEqual(recordChecklist(catalog.camry.floor),catalog.camry.floor.record?.map(field=>field.unit?`${field.label} (${field.unit})`:field.label)??[]);
  assert.deepEqual(setupNotes([snap('camry','battery')]).map(row=>row.text),['Read the type and rating on the battery label.']);
});
test('lift-dependent work lists the jack, stands and chocks as ordinary tools; owning them is the only status',()=>{
  const rows=preparation('camry',[snap('camry','oil-filter'),snap('camry','rotate'),snap('camry','air-check')],[],
    [{name:'Floor jack',quantity:1,details:''},{name:'Wheel chocks',quantity:1,details:'',condition:'unavailable'}]);
  const tools=rows.filter(row=>row.kind==='tool');
  assert.ok(!tools.some(row=>/lift|support equipment/i.test(row.title)),'A "lift and support equipment" line becomes the named tools.');
  assert.equal(tools.find(row=>row.title==='Floor jack')?.status,'Ready');
  assert.equal(tools.find(row=>row.title==='Jack stands')?.status,'Missing');
  assert.equal(tools.find(row=>row.title==='Jack stands')?.toBuy,1);
  assert.equal(tools.find(row=>row.title==='Wheel chocks')?.status,'Ready','A saved condition is never shown.');
  assert.ok(rows.every(row=>!['Verify access'].includes(row.status)),'No access gate status remains.');
  assert.ok(tools.some(row=>row.title==='Tire pressure gauge'),'Rotation lists its tools.');
  assert.equal(tools.filter(row=>row.title==='Jack stands').length,1,'Shared support equipment is listed once.');
  // A grounded task alone never lists support equipment.
  assert.ok(!preparation('crv',[snap('crv','engine-filter'),snap('crv','fluids')],[]).some(row=>row.title==='Floor jack'));
  // A guided step built from T-LIFT / H-LIFT makes any task lift-dependent.
  const raised=procedure.parse({...catalog.crv.battery,id:'synthetic-raised',tools:[],steps:[{...catalog.crv.battery.steps[0],guide:{researchId:'H-LIFT-P01-STEP-01'}}]});
  assert.deepEqual(preparation('crv',[{procedure:raised,reason:'Test',milestone:null}],[]).map(row=>row.title),['Floor jack','Jack stands','Wheel chocks','Safety glasses'],'Safety glasses go out for every visit.');
  assert.deepEqual(toolLine('Matching filter wrench'),{name:'Filter wrench',optional:false});
  assert.deepEqual(toolLine('Calibrated torque wrench covering 40 N·m'),{name:'Torque wrench',optional:false});
  assert.deepEqual(toolLine('Rated floor jack with sufficient reach/travel and correct platform'),{name:'Floor jack',optional:false});
  assert.deepEqual(toolLine('Matched rated stands with compatible saddles'),{name:'Jack stands',optional:false});
  assert.deepEqual(toolLine('14 mm thin-wall spark plug retaining socket for named original plug and extension'),{name:'14 mm spark plug socket',optional:false});
  assert.deepEqual(toolLine('Matching six-point drain socket'),{name:'Six-point drain plug socket',optional:false});
});

test('routine guided tasks can be marked done without saving each step; per-wheel work keeps its records',async()=>{
  const { markableDone }=await import('../src/domain/walkthrough');
  for(const id of ['oil-filter','fluids','engine-filter','cabin-filter','battery','wipers'])assert(markableDone(catalog.camry[id]),id);
  for(const id of ['tires','rotate','brakes'])assert(!markableDone(catalog.camry[id]),id);
  assert(markableDone(catalog.crv.oil)&&!markableDone(catalog.crv.rotate));
});

test('brake fluid shared by both cars counts for both; transaxle gaskets stay Camry-only',()=>{
  const key='brake-fluid' as const;
  const tasks=[snap('camry',key)];
  const fluid={id:crypto.randomUUID(),vehicleId:'camry',kind:'inventory',title:'Synthetic brake fluid',date:'2026-11-30',odometer:null,notes:'',state:'Fluid',component:'',position:'',quantity:1,unit:'qt',cents:null,sku:'',vendor:'',link:'',revision:0,linkedSessionId:'',resolvedOn:''} as const;
  assert.ok(applicableSupply('camry',key));
  assert.equal(maintenanceSpecs.camry.brakeFluid.id,'T-BRAKE-LEVEL-SPEC-1');
  assert.deepEqual(fluidGrades('camry',key).map(row=>row.id),['camry-dot3','camry-dot4']);
  for(const grade of ['camry-dot3','camry-dot4']){
    const row={...fluid,stockFitment:{key,grade}};
    assert.equal(stockFitmentError(row),null);
    assert.equal(preparation('camry',tasks,[row]).find(r=>r.key===key)?.available,1);
    const shared={...row,shared:true as const,vehicleId:'camry' as const};
    assert.equal(stockFitmentError(shared),null);
    assert.equal(preparation('crv',[snap('crv',key)],[shared]).find(r=>r.key===key)?.available,1,'One DOT 5.1 bottle serves both cars (owner, 2026-12-18).');
  }
  assert.equal(stockFitmentError({...fluid,stockFitment:{key,grade:'honda-dot3'}}),null,'A grade is never checked.');
  assert.ok(stockFitmentError({...fluid,state:'Part',stockFitment:{key}}),'The type still matches the item kind.');
  assert.ok(stockFitmentError({...fluid,state:'Part',stockFitment:{key:'cvt-drain-washer'}}),'A CR-V-only part is not a Camry type.');
  const gaskets=preparation('camry',[snap('camry','transaxle')],[]).filter(r=>r.key.endsWith('-gasket'));
  assert.deepEqual(gaskets.map(r=>r.key).sort(),['transaxle-drain-gasket','transaxle-fill-gasket']);
  assert.ok(!applicableSupply('crv','transaxle-fill-gasket'));
  assert.ok(!applicableSupply('camry','cvt-drain-washer'));
});
