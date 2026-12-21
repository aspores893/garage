// Drive each car forward from a full service at 60,000 mi in 3,000-mile steps, doing exactly what the needs list
// pre-selects each time (cleanup plan chunk 3). Synthetic sessions only.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog } from '../src/content/catalog';
import { odometerReading, session, vehicle, type Session } from '../src/domain/model';
import { evaluateNeeds } from '../src/domain/needs';

const uid=(n:number)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
let next=1;
const owner={
  camry:{coolant:'engine-coolant',transmission:'transaxle'},
  crv:{coolant:'coolant-drain-fill',transmission:'cvt'},
} as const;

function drive(id:'camry'|'crv'){
  const car=vehicle.parse({id,vin:'',trim:'',asOf:null,inService:null,odometer:null,flags:[]});
  const svc=(date:string,miles:number,done:string[])=>session.parse({id:uid(next++),vehicleId:id,version:'synthetic',revision:1,status:'finished',updatedAt:date,
    tasks:done.map(key=>({procedure:catalog[id][key],reason:'Synthetic fixture',milestone:null})),
    work:{date,odometer:miles,performedBy:'DIY',provider:'',resets:[],taskStates:Object.fromEntries(done.map(key=>[key,'done'])),results:{}}});
  const {coolant,transmission}=owner[id];
  const sessions:Session[]=[svc('2026-01-02',60000,['oil-filter','engine-filter','cabin-filter',coolant,'brake-fluid',transmission])];
  const visits:{miles:number;done:string[];overdue:string[]}[]=[];
  for(let step=1;step<=10;step++){
    const miles=60000+3000*step,date=`2026-${String(1+step).padStart(2,'0')}-01`;
    const odometer=odometerReading.parse({id:uid(9000+step),vehicleId:id,observedOn:date,miles,source:'owner',sessionId:null,note:'synthetic'});
    const out=evaluateNeeds({vehicle:car,asOf:date,odometer,minder:null,sessions,entries:[],deferrals:[]});
    const done=[...new Set(out.items.filter(item=>item.defaultSelected).map(item=>item.taskId))].filter(task=>catalog[id][task]);
    visits.push({miles,done,overdue:out.items.filter(item=>item.category==='overdue').map(item=>item.taskId)});
    sessions.push(svc(date,miles,done));
  }
  return visits;
}
const at=(visits:ReturnType<typeof drive>,task:string)=>visits.filter(visit=>visit.done.includes(task)).map(visit=>visit.miles);

test('driving 3,000 mi at a time: oil every visit, filters and fluids at the visit before their mileage, nothing overdue',()=>{
  const plans={camry:drive('camry'),crv:drive('crv')};
  for(const id of ['camry','crv'] as const){
    const visits=plans[id];
    assert.deepEqual(visits.flatMap(visit=>visit.overdue),[],`${id}: nothing is ever overdue`);
    assert.equal(at(visits,'oil-filter').length,10,`${id}: oil at every visit`);
    assert.deepEqual(at(visits,'cabin-filter'),[69000,78000,87000],`${id} cabin filter`);
    assert.deepEqual(at(visits,'engine-filter'),[75000,90000],`${id} engine air filter`);
    for(const task of [owner[id].coolant,'brake-fluid',owner[id].transmission])assert.deepEqual(at(visits,task),[90000],`${id} ${task}`);
    for(const visit of visits){
      // The filter checks ride with each oil change unless that filter is replaced at the same visit.
      assert.equal(visit.done.includes('air-check'),!visit.done.includes('engine-filter'),`${id} ${visit.miles} air check`);
      assert.equal(visit.done.includes('cabin-check'),!visit.done.includes('cabin-filter'),`${id} ${visit.miles} cabin check`);
    }
  }
  const own=(id:'camry'|'crv')=>plans[id].map(visit=>visit.done.filter(task=>['oil-filter','cabin-filter','engine-filter','air-check','cabin-check'].includes(task)).sort());
  assert.deepEqual(own('camry'),own('crv'),'both cars follow the same owner schedule');
});
