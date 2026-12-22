import assert from 'node:assert/strict';
import test from 'node:test';
import {catalog} from '../src/content/catalog';
import type {NeedItem} from '../src/domain/needs';
import {quickRows,workCount} from '../src/ui/quick-jobs';

// Synthetic needs: every catalog task due at once.
const due=(taskId:string,title:string)=>({taskId,title,category:'due',defaultSelected:true,deferral:null}) as unknown as NeedItem;

for(const car of ['camry','crv'] as const)test(`${car}: every due task is in a quick job or under Other checks`,()=>{
  const items=Object.values(catalog[car]).map(item=>due(item.id,item.title));
  const rows=quickRows(car,items);
  const listed=new Set(rows.flatMap(row=>row.tasks));
  // An oil change takes the filter itself instead of its check when the filter is due; both stay listed.
  assert.deepEqual(items.filter(item=>!listed.has(item.taskId)).map(item=>item.taskId),[]);
  assert.equal(rows.at(-1)?.key,'checks');
});

test('due jobs lead, and nothing due means no Other checks row',()=>{
  const rows=quickRows('camry',[due('brake-fluid','Replace brake fluid')]);
  assert.equal(rows[0].label,'Brake fluid change');
  assert.deepEqual(rows.filter(row=>row.due).map(row=>row.key),['task:brake-fluid']);
  assert(!rows.some(row=>row.key==='checks'));
});

test('a deferred task is not due and not counted',()=>{
  const item={...due('fluids','Check fluid levels'),defaultSelected:false,deferral:{id:'x'}} as unknown as NeedItem;
  assert(!quickRows('crv',[item]).some(row=>row.due));
});

test('the count names jobs and checks',()=>{
  assert.deepEqual([workCount(1,0),workCount(5,16),workCount(0,1)],['1 job','5 jobs and 16 checks','1 check']);
});
