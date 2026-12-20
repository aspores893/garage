// Due bundle and car state for Garage home, on clearly synthetic fixtures.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog } from '../src/content/catalog';
import { areaLine,bundleFor,carState } from '../src/domain/bundle';
import { odometerReading,vehicle } from '../src/domain/model';
import { evaluateNeeds,type NeedItem,type NeedsResult } from '../src/domain/needs';

const asOf='2026-12-01';
const camry=vehicle.parse({id:'camry',vin:'',trim:'LE',asOf:null,inService:null,odometer:null,flags:[]});
const crv=vehicle.parse({id:'crv',vin:'',trim:'',asOf:null,inService:null,odometer:null,flags:[]});
const reading=(vehicleId:'camry'|'crv',miles:number)=>odometerReading.parse({id:'00000000-0000-4000-8000-000000009001',vehicleId,observedOn:asOf,miles,source:'owner',sessionId:null,note:'synthetic'});
const needs=(over:Partial<Parameters<typeof evaluateNeeds>[0]>&{vehicle:typeof camry})=>
  evaluateNeeds({asOf,odometer:null,minder:null,sessions:[],entries:[],deferrals:[],...over});

let n=0;
const item=(over:Partial<NeedItem>):NeedItem=>({requirementKey:`synthetic:${n++}`,taskId:'oil-filter',operationIds:[],title:'Synthetic task',category:'due',
  basis:'toyota-schedule',confidence:'established',reasons:[],due:{miles:null,date:null,milestone:null,minderCode:null},remaining:null,lastPerformed:null,
  gaps:[],condition:null,findingId:null,deferral:null,performer:'diy',defaultSelected:true,sources:[],...over});
const result=(items:NeedItem[],over:Partial<NeedsResult>={}):NeedsResult=>({vehicleId:'camry',asOf,odometer:null,minder:null,items,lastDocumented:{},blockers:[],
  policy:{} as NeedsResult['policy'],counts:{} as NeedsResult['counts'],...over});

test('the bundle groups preselected work by area, with professional work as Shop and missing history as due',()=>{
  const bundle=bundleFor(result([
    item({taskId:'oil-filter',title:'Change oil and filter',due:{miles:80000,date:null,milestone:80000,minderCode:null}}),
    item({taskId:'rotate',title:'Rotate tires',category:'overdue'}),
    item({taskId:'inverter',title:'Inverter coolant',performer:'professional'}),
    item({taskId:'cabin-filter',title:'Cabin air filter',category:'unknown',confidence:'history-unknown',defaultSelected:false}),
    item({taskId:'brakes',title:'Deferred brakes',category:'unknown',defaultSelected:false,deferral:{id:'x',reason:'later',deferredOn:asOf,untilDate:null,untilMiles:null}}),
    item({taskId:'plugs',title:'Upcoming plugs',category:'upcoming',defaultSelected:false,due:{miles:120000,date:null,milestone:120000,minderCode:null}}),
    item({taskId:'cabin-filter',title:'Dusty roads filter',category:'conditional',defaultSelected:false}),
  ]),catalog);
  assert.equal(bundle.title,'80,000-mile service');
  const areas=Object.fromEntries(bundle.areas.map(area=>[area.area,area.items.map(row=>row.title)]));
  assert.deepEqual(Object.keys(areas).at(-1),'Shop');
  assert.deepEqual(areas.Shop,['Inverter coolant']);
  assert.ok(Object.values(areas).flat().includes('Cabin air filter'),'missing history shows as due');
  assert.ok(!Object.values(areas).flat().includes('Deferred brakes'),'a deferred unknown item stays out');
  assert.equal(bundle.areas.find(area=>area.items.some(row=>row.title==='Rotate tires'))?.pastDue,true);
  assert.deepEqual(bundle.comingUp.map(row=>row.title),['Upcoming plugs']);
  assert.deepEqual(bundle.conditional.map(row=>row.title),['Dusty roads filter']);
});

test('the title is the owner-entered Minder code, the Toyota milestone, or Due now; never derived from mileage',()=>{
  const minder=result([item({basis:'honda-minder',taskId:'oil'})],{vehicleId:'crv',minder:{rawCode:'B12',oilLifePct:15,observedOn:asOf}});
  assert.equal(bundleFor(minder,catalog).title,'Minder B12 service');
  assert.equal(bundleFor(result([item({basis:'owner-care',due:{miles:80000,date:null,milestone:80000,minderCode:null}})]),catalog).title,'Due now');
  // A real CR-V evaluation without a Minder observation never invents a code.
  const honda=needs({vehicle:crv,odometer:reading('crv',60000)});
  assert.doesNotMatch(bundleFor(honda,catalog).title,/Minder/);
});

test('area lines name two tasks then +N, as one sentence',()=>{
  const rows=['Change oil','Check fluid levels','Inspect belts','Replace wipers'].map(title=>item({title}));
  assert.equal(areaLine(rows.slice(0,1)),'Change oil');
  assert.equal(areaLine(rows.slice(0,2)),'Change oil, check fluid levels');
  assert.equal(areaLine(rows),'Change oil, check fluid levels +2');
  assert.equal(areaLine([item({title:'Change oil'}),item({title:'CVT fluid'})]),'Change oil, CVT fluid');
});

test('car state is one word, in priority order',()=>{
  assert.equal(carState(undefined,1),'In progress');
  assert.equal(carState(undefined,0),null);
  assert.equal(carState(undefined,1,0),'Planned');
  assert.equal(carState(result([item({category:'overdue'}),item({category:'condition'})]),0),'Past due');
  assert.equal(carState(result([item({category:'condition'})]),0),'Finding');
  assert.equal(carState(result([item({})],{blockers:[{kind:'enter-odometer'}]}),0),'Needs reading');
  assert.equal(carState(result([item({category:'unknown',defaultSelected:false})]),0),'Due');
  assert.equal(carState(result([item({category:'upcoming',defaultSelected:false})]),0),'Up to date');
  // A Camry with a reading and no records: everything without history reads as Due, never "history needed".
  assert.equal(carState(needs({vehicle:camry,odometer:reading('camry',80000)}),0),'Due');
});
