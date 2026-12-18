import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ago,resumeSummary } from '../src/domain/resume';

const steps=['Raise the car','Remove the drain plug','Drain the oil','Torque the drain plug'].map((label,index)=>({key:`oil/s${index}/Vehicle`,label}));
const session=(cursor:number,done:number[],stage:'work'|'prepare'='work')=>({updatedAt:'2026-12-01T10:00:00.000Z',
  work:{stage,cursor,results:Object.fromEntries(done.map(index=>[steps[index].key,{done:true}]))}} as unknown as Parameters<typeof resumeSummary>[0]);

test('names the last saved step, the next one and the position',()=>{
  assert.deepEqual(resumeSummary(session(2,[0,1]),steps),{started:true,step:3,total:4,lastDone:'Remove the drain plug',next:'Drain the oil',updatedAt:'2026-12-01T10:00:00.000Z'});
  // The cursor step already saved: next is the first unsaved step after it.
  assert.equal(resumeSummary(session(2,[0,1,2]),steps).next,'Torque the drain plug');
  assert.equal(resumeSummary(session(3,[0,1,2,3]),steps).next,null);
});

test('a plan not yet started has no last step and starts at the first',()=>{
  const summary=resumeSummary(session(0,[],'prepare'),steps);
  assert.equal(summary.started,false);
  assert.equal(summary.lastDone,null);
  assert.equal(summary.next,'Raise the car');
});

test('paused time reads naturally',()=>{
  const now=Date.parse('2026-12-01T10:25:00.000Z');
  assert.equal(ago('2026-12-01T10:00:00.000Z',now),'25 min ago');
  assert.equal(ago('2026-12-01T07:00:00.000Z',now),'3 h ago');
  assert.equal(ago('2026-11-28T10:00:00.000Z',now),'3 days ago');
  assert.equal(ago('2026-12-01T10:25:00.000Z',now),'just now');
});
