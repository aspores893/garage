import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import reference from '../src/content/quick-reference.json';

const specs=JSON.parse(readFileSync('research/automotive/specifications/specifications.json','utf8')) as {id:string;value:unknown;unit:string|null}[];

test('the quick reference is generated from the research specifications, unchanged',()=>{
  execFileSync(process.execPath,['scripts/integrate-quick-reference.mjs','--check']);
  for(const card of Object.values(reference))for(const row of [...card.torque,...card.fluids]){
    const spec=specs.find(item=>item.id===row.id);
    assert.ok(spec,row.id);
    assert.equal(row.value,String(spec.value),row.id);
  }
});
test('wheel nuts and oil drain torque for both cars',()=>{
  const torque=(car:'camry'|'crv',label:string)=>reference[car].torque.find(row=>row.label===label);
  assert.equal(torque('camry','Wheel nuts')?.value,'103');
  assert.equal(torque('crv','Wheel nuts')?.value,'108');
  assert.equal(torque('camry','Oil drain plug')?.value,'40');
  assert.equal(torque('crv','Oil drain bolt')?.value,'40');
  for(const card of Object.values(reference))for(const row of card.torque)assert.equal(row.unit,'N·m');
});
test('torque reads in ft-lbs only',async()=>{
  const {ftlb,torqueText}=await import('../src/domain/units');
  assert.equal(torqueText('Drain plug: 40 N·m (30 lbf·ft), new washer'),'Drain plug: 30\u00a0ft\u2011lbs, new washer');
  assert.equal(torqueText('tighten it to 17.5 N·m or turn it 3/4 turn'),'tighten it to 13\u00a0ft\u2011lbs or turn it 3/4 turn');
  assert.equal(ftlb(103),'76');assert.equal(ftlb(108),'80');assert.equal(ftlb(8.5),'6.3');
  const {catalog}=await import('../src/content/catalog');
  const text=JSON.stringify(catalog.crv['oil-filter'].steps);
  assert.match(text,/30\u00a0ft\u2011lbs/);
  assert.doesNotMatch(text,/lbf·ft|\d\sN·m/);
});

test('a liter-only spec reads in US quarts first; a recorded torque reads in ft-lbs only', async () => {
  const { specReading } = await import('../src/ui/common');
  const { recordedValues } = await import('../src/server/report-rows');
  assert.deepEqual(specReading('Low to full mark: 1.5 L'),{label:'Low to full mark',number:'1.6',unit:'US qt',note:'1.5 L'});
  assert.equal(specReading('Refill: 4.8 US qt (4.5 L)')?.unit,'US qt');
  assert.deepEqual(specReading('Drain plug: 30\u00a0ft\u2011lbs (40\u00a0N·m), new washer'),{label:'Drain plug',number:'30',unit:'ft\u2011lbs',note:'new washer'});
  const field={id:'drain-torque',label:'Drain plug torque',kind:'number' as const,unit:'N·m',required:false};
  assert.deepEqual(recordedValues({id:'oil-filter',record:[field]},{recordFields:{'oil-filter':{'drain-torque':40.7}}}),['Drain plug torque: 30 ft-lbs']);
});
