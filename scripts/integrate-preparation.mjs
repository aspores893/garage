import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const read=path=>JSON.parse(readFileSync(new URL('../research/automotive/'+path+'.json',import.meta.url)));
const specs=read('specifications/specifications');
const sources=read('sources/sources');
const ledger=read('coverage/verification-ledger').operations;
const ids={
  camry:{oilGrade:'T-OIL-SPEC-1',withFilter:'T-OIL-SPEC-2',withoutFilter:'T-OIL-SPEC-3',drainTorque:'T-OIL-SPEC-5',
    coolant:'T-ENGINE-COOLANT-SPEC-3',transaxle:'T-TRANS-FLUID-SPEC-1'},
  crv:{oilGrade:'H-OIL-SPEC-1',withFilter:'H-OIL-SPEC-2',withoutFilter:'H-OIL-SPEC-3',drainTorque:'H-OIL-SPEC-4',
    coolant:'H-ENGINE-COOLANT-SPEC-1',cvt:'H-TRANS-FLUID-SPEC-1',differential:'H-DIFF-FLUID-SPEC-1',brakeFluid:'H-BRAKE-FLUID-SPEC-1'},
};
const data=Object.fromEntries(Object.entries(ids).map(([vehicle,fields])=>[vehicle,Object.fromEntries(Object.entries(fields).map(([key,id])=>{
  const record=specs.find(spec=>spec.id===id);
  assert(record&&ledger[record.operation_id]);
  assert(sources.some(source=>source.id===record.source_id));
  if(['withFilter','withoutFilter'].includes(key))assert.equal(record.unit,'US qt');
  if(key==='drainTorque')assert.equal(record.unit,'N·m');
  return [key,{id,operation:record.operation_id,source:record.source_id,value:record.value,unit:record.unit,context:record.context}];
}))]));
const result=JSON.stringify(data,null,2)+'\n';
const path=new URL('../src/content/preparation-specs.json',import.meta.url);
if(process.argv.includes('--check'))assert.equal(readFileSync(path,'utf8'),result);
else writeFileSync(path,result);
