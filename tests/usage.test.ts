import test from 'node:test';
import assert from 'node:assert/strict';
import {spotFacts,usageEvent,usageReport,usageSpots,type UsageEvent} from '../src/domain/usage';

const run='11111111-1111-4111-8111-111111111111',visit='22222222-2222-4222-8222-222222222222';
/** Events at given seconds from the start. */
const log=(rows:[number,UsageEvent['kind'],string?,UsageEvent['data']?][],id=run):UsageEvent[]=>
  rows.map(([s,kind,label='',data={}],seq)=>usageEvent.parse({run:id,seq,at:new Date(Date.UTC(2026,11,24,12)+s*1000).toISOString(),kind,label,data}));
const step=(n:number,key:string)=>({car:'crv',session:visit,screen:'Step',step:key,job:'Oil change',n,of:20});

test('time on a step leaves out time away from the app',()=>{
  const [drain,refill]=usageSpots(log([
    [0,'place','Drain the oil',step(4,'drain')],[60,'away'],[180,'return','',{s:120}],[200,'tap','Oil drain bolt'],
    [220,'away'],[224,'return','',{s:4}],
    [240,'place','Refill the oil',step(5,'refill')],[250,'tap','Next'],
  ]));
  assert.equal(Math.round(drain.seconds),60+20+20+16);
  // The 4-second look away (a notification) isn't counted as looking for help.
  assert.deepEqual([drain.away,drain.awaySeconds],[1,120]);
  assert.equal(refill.seconds,10);
});
test('going back to a step adds to the same step, and counts against it only in a visit',()=>{
  const spots=usageSpots(log([
    [0,'place','Home',{car:'crv',screen:'Garage'}],[5,'place','Drain the oil',step(4,'drain')],[15,'place','Refill the oil',step(5,'refill')],
    [18,'place','Drain the oil',step(4,'drain')],[30,'place','Home',{car:'crv',screen:'Garage'}],[31,'tap','Plan'],
  ]));
  assert.deepEqual(spots.map(row=>[row.label,row.opened,row.seconds]),[['Home',2,6],['Drain the oil',2,22],['Refill the oil',1,3]]);
  assert.deepEqual(spots.map(row=>row.signs),[0,2,0]);
});
test('taps over and over, taps that did nothing, rewinds and messages are signs; ordinary use is not',()=>{
  const [spot]=usageSpots(log([
    [0,'place','Drain the oil',step(4,'drain')],
    [1,'tap','Note'],[2,'tap','Note'],[3,'tap','Note'],[4,'tap','Note'],
    [10,'miss','17 mm socket',{why:'near',gap:6}],[20,'miss','17 mm socket',{why:'near',gap:6}],[22,'miss','Empty space',{why:'space'}],[24,'miss','Notes',{why:'keyboard'}],
    [25,'sheet','steps',{open:true}],[26,'sheet','steps',{open:false}],[27,'sheet','kit',{open:true}],[29.5,'sheet','kit',{open:false}],
    [30,'play','',{at:0}],[60,'seek','',{from:30,to:10}],[70,'seek','',{from:20,to:50}],
    [80,'message','Saved.',{tone:'success'}],[90,'message','Enter the oil amount.',{tone:'error'}],
    [95,'field','Note',{s:4,erased:2}],
  ]));
  assert.deepEqual(spot.repeats,[{label:'Note',count:1}]);
  assert.deepEqual(spot.misses,[{label:'6 px beside "17 mm socket"',count:2}]);
  assert.deepEqual([spot.plays,spot.rewinds,spot.messages],[1,1,[{label:'Enter the oil amount.',count:1}]]);
  assert.deepEqual(spotFacts(spot),['Messages: "Enter the oil amount."','Tapped over and over: "Note"','Taps that did nothing: 6 px beside "17 mm socket" x2','Opened and left straight away: "steps"','Rewound the video once']);
  const [plain]=usageSpots(log([[0,'place','Drain the oil',step(4,'drain')],[900,'tap','Next: Refill the oil']]));
  assert.equal(plain.signs,0);
});
test('a step opened by mistake shows on the step it was opened from',()=>{
  const spots=usageSpots(log([
    [0,'place','Drain the oil',step(4,'drain')],[60,'place','Refill the oil',step(5,'refill')],[61,'place','Drain the oil',step(4,'drain')],
    [90,'place','Refill the oil',step(5,'refill')],[150,'place','Drain the oil',step(4,'drain')],
  ]));
  assert.deepEqual(spots.map(row=>row.mistaken),[[{label:'Refill the oil',count:1}],[]]);
});
test('a visit continued after the app was closed stays one visit',()=>{
  const later='33333333-3333-4333-8333-333333333333';
  // The server lists openings by id, so the later one can come first.
  const events=[...log([[600,'place','Drain the oil',step(4,'drain')],[610,'error','Connection lost.',{status:0}],[620,'tap','Next']],later),
    ...log([[0,'place','Drain the oil',step(4,'drain')],[30,'away']])];
  assert.equal(usageSpots(events)[0].first,'2026-12-24T12:00:00.000Z');
  const text=usageReport(events);
  assert.match(text,/2 openings of the app/);
  assert.equal(text.match(/^Visit /gm)?.length,1);
  assert.match(text,/4\/20 {2}Drain the oil {2}50 s {2}\[Oil change\]/);
  assert.match(text,/Errors: "Connection lost\."\n {4}Opened twice/);
});
test('an event with an unknown field or kind is refused',()=>{
  const event=log([[0,'tap','Next']])[0];
  assert.equal(usageEvent.safeParse(event).success,true);
  assert.equal(usageEvent.safeParse({...event,value:'typed'}).success,false);
  assert.equal(usageEvent.safeParse({...event,kind:'typing'}).success,false);
  assert.equal(usageEvent.safeParse({...event,label:'x'.repeat(161)}).success,false);
});
