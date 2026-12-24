import assert from 'node:assert/strict';
import test from 'node:test';
import {blankSetup,cornerNames,corners,emptyStages,makePlan,type Corner} from '../src/domain/rotation';
import {resultKey,type Entry,type Session} from '../src/domain/model';
import {tireStep} from '../src/domain/tire-inspection';
import {dateAt,drivingRate,estimateWear as estimate,tireWear,wearMiles,type WearReading} from '../src/domain/tire-wear';

// Synthetic tires and visits only.
const setup={...blankSetup(),setId:'11111111-1111-4111-8111-111111111111',direction:'unmarked' as const};
const estimateWear=(readings:WearReading[],odometer:number,limit:number,installedMiles:number|null=null)=>estimate([{readings,installedMiles}],odometer,limit)[0];
type Depths=Partial<Record<Corner,number>>;
const visit=(id:string,date:string,odometer:number,tires:Record<Corner,string>,depths:Depths,work:object={})=>({id,vehicleId:'crv',status:'finished',updatedAt:date,tasks:[],
  work:{date,odometer,taskStates:{},inspectionSet:{setId:setup.setId,previous:null,tires,frontPsi:null,rearPsi:null},
    results:Object.fromEntries(corners.flatMap(corner=>depths[corner]===undefined?[]:[[resultKey('tires',tireStep,cornerNames[corner]),{readings:{inner:depths[corner]!+1,center:depths[corner]!+1,outer:depths[corner]}}]])),...work}}) as unknown as Session;
const all=(depth:number)=>({LF:depth,RF:depth,LR:depth,RR:depth});

test('one reading gives a prediction from typical wear, and more readings narrow it',()=>{
  const one=estimateWear([{miles:52000,depth:7}],52000,2)!;
  assert(one.low<one.left&&one.left<one.high);
  assert(one.left>25000&&one.left<40000);
  const many=estimateWear([0,5,10,15,20].map(k=>({miles:32000+k*1000,depth:11-k/5})),52000,2)!;
  assert(many.high-many.low<one.high-one.low);
  assert(many.left<one.left,'this car wears faster than typical');
});
test('miles driven since the last reading come off the prediction',()=>{
  const then=estimateWear([{miles:52000,depth:7}],52000,2)!,later=estimateWear([{miles:52000,depth:7}],57000,2)!;
  assert(Math.abs(then.left-later.left-5000)<1500);
});
test('worn tires have no miles left, and a jump in tread starts a new set',()=>{
  assert.equal(estimateWear([{miles:52000,depth:1}],52000,2)!.low,0);
  assert.deepEqual(estimateWear([{miles:52000,depth:3},{miles:55000,depth:10}],55000,2)!.readings,[{miles:55000,depth:10}]);
  assert.equal(estimateWear([],52000,2),null);
});
test('the real life falls in the range about 8 times in 10',()=>{
  let seed=7;const u=()=>(seed=seed*16807%2147483647)/2147483647,normal=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
  for(const count of [1,3]){let hits=0,runs=0;
    for(let i=0;i<600;i++){const rate=Math.exp(Math.log(1/6.5)+normal()*.4),new_=8.5+normal()*.8,now=50000+(count-1)*5000,truth=(new_-rate*(count-1)*5-2)/rate*1000;
      if(truth<=0)continue;
      const guess=estimateWear(Array.from({length:count},(_,k)=>({miles:50000+k*5000,depth:Math.round(new_-rate*k*5+normal()*.35)})),now,2)!;
      runs++;if(truth>=guess.low&&truth<=guess.high)hits++;}
    assert(hits/runs>.72&&hits/runs<.92,`${count}: ${hits/runs}`);}
});
test('each tire keeps its readings through a rotation; the shallowest groove counts',()=>{
  const start=makePlan('crv',setup,[]);
  const stages=Object.fromEntries(corners.map(corner=>[corner,4])) as ReturnType<typeof emptyStages>;
  const first=visit('a','2026-01-01',40000,start.tires,{...all(8),LR:5},{taskStates:{rotate:'done'},rotation:{plan:start,stages,grounded:true,tpms:true}});
  const wear=tireWear('crv',[first],setup,[],45000,2)!;
  const moved=corners.find(corner=>makePlan('crv',setup,[first]).tires[corner]===start.tires.LR)!;
  assert.notEqual(moved,'LR');
  assert.equal(wear.first.corner,moved);
  assert.deepEqual(wear.first.readings,[{miles:40000,depth:5}]);
  assert.equal(wear.odometer,45000);
});
test('a rotation logged without its pattern keeps one prediction for the set; a replaced tire waits for its own reading',()=>{
  const start=makePlan('crv',setup,[]),read=visit('a','2026-01-01',40000,start.tires,{...all(8),RF:6});
  const untracked=visit('b','2026-02-01',42000,start.tires,{},{taskStates:{rotate:'done'}});
  const set=tireWear('crv',[read,untracked],setup,[],42000,2)!;
  assert.equal(set.first.corner,null);
  assert.deepEqual(set.tires,{});
  assert.deepEqual(set.first.readings,[{miles:40000,depth:6}]);
  const replaced={id:'22222222-2222-4222-8222-222222222222',kind:'replacement',component:'tires',position:'Right front',date:'2026-03-01',tireSetId:setup.setId} as unknown as Entry;
  const wear=tireWear('crv',[read],setup,[replaced],41000,2)!;
  assert.equal(wear.tires.RF,undefined);
  assert.notEqual(wear.first.corner,'RF');
});
test('nothing is predicted without a finished tread reading and its mileage',()=>{
  const start=makePlan('crv',setup,[]),read=visit('a','2026-01-01',40000,start.tires,all(8));
  assert.equal(tireWear('crv',[],setup,[],40000,2),null);
  assert.equal(tireWear('crv',[{...read,status:'draft'}],setup,[],40000,2),null);
  assert.equal(tireWear('crv',[{...read,work:{...read.work,odometer:null}}],setup,[],40000,2),null);
  assert.equal(tireWear('crv',[visit('b','2026-01-01',40000,start.tires,{})],setup,[],40000,2),null);
  assert.equal(tireWear('crv',[read],null,[],40000,2),null);
});
test('predictions are rounded to what they can support',()=>{
  assert.equal(wearMiles(32417),32000);
  assert.equal(wearMiles(4260),4500);
});
test('the four tires share what they learn, and each keeps its own number',()=>{
  // Every tire wears twice as fast as typical: 1/32 in per 3,250 mi.
  const readings=[{miles:50000,depth:10},{miles:55000,depth:10-5/3.25}];
  const alone=estimateWear(readings,55000,2)!,together=estimate([{readings},{readings},{readings},{readings}],55000,2);
  const truth=(10-5/3.25-2)*3250;
  assert(Math.abs(together[0]!.left-truth)<Math.abs(alone.left-truth));
  const mixed=estimate([{readings},{readings},{readings},{readings:[{miles:50000,depth:10},{miles:55000,depth:9}]}],55000,2);
  assert(mixed[3]!.left>mixed[0]!.left);
  assert.equal(estimate([{readings},{readings:[]}],55000,2)[1],null);
});
test('the installation mileage predicts before any reading, and readings from the tires before it are left out',()=>{
  const start=makePlan('crv',setup,[]),dated={...setup,installedMiles:40000};
  const wear=tireWear('crv',[],dated,[],45000,2)!;
  assert.deepEqual(wear.first.readings,[]);
  assert.equal(wear.first.installedMiles,40000);
  assert(wear.first.left>35000&&wear.first.left<60000);
  assert.deepEqual(tireWear('crv',[visit('a','2026-01-01',39000,start.tires,all(3))],dated,[],45000,2)!.first.readings,[]);
  const one={id:'33333333-3333-4333-8333-333333333333',kind:'replacement',component:'tires',position:'Right front',date:'2026-03-01',tireSetId:setup.setId,odometer:44000} as unknown as Entry;
  assert.equal(tireWear('crv',[],dated,[one],45000,2)!.tires.RF!.installedMiles,44000);
});
test('the driving rate comes from the last year of readings, else from the car’s whole life, and gives a date',()=>{
  // Readings two weeks apart swing too much to use.
  const life=drivingRate([{date:'2026-12-02',miles:50000},{date:'2026-12-15',miles:52027}],'2021-01-01')!;
  assert.equal(Math.round(life.perDay*365.25),8741);
  const year=drivingRate([{date:'2024-12-15',miles:20000},{date:'2025-12-10',miles:40000},{date:'2026-12-15',miles:52000}],'2021-01-01')!;
  assert.equal(Math.round(year.perDay*370),12000);
  assert.equal(dateAt({perDay:40,miles:50000,date:'2026-12-01'},50400),'2026-12-11');
  assert.equal(drivingRate([],'2021-01-01'),null);
  assert.equal(drivingRate([{date:'2020-12-01',miles:10}],'2021-01-01'),null);
});
test('an installation date alone works out the mileage, never past the first reading',()=>{
  const start=makePlan('crv',setup,[]),dated={...setup,installedDate:'2026-01-01'},driving={perDay:30,miles:52000,date:'2026-04-11'};
  assert.deepEqual(tireWear('crv',[],dated,[],52000,2,driving)!.installed,{miles:49000,estimated:true});
  const read=visit('a','2026-01-02',48000,start.tires,all(9));
  const wear=tireWear('crv',[read],dated,[],52000,2,driving)!;
  assert.equal(wear.installed!.miles,48000);
  assert.equal(wear.first.readings.length,1);
});
