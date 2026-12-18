import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const read=path=>JSON.parse(readFileSync(new URL('../research/automotive/'+path+'.json',import.meta.url)));
const specs=read('specifications/specifications');
const sources=read('sources/sources');
const ledger=read('coverage/verification-ledger').operations;
const ids={
  camry:{oilGrade:'T-OIL-SPEC-1',withFilter:'T-OIL-SPEC-2',withoutFilter:'T-OIL-SPEC-3',drainTorque:'T-OIL-SPEC-5',
    coolant:'T-ENGINE-COOLANT-SPEC-3',transaxle:'T-TRANS-FLUID-SPEC-1',brakeFluid:'T-BRAKE-LEVEL-SPEC-1',
    filterTorque:'T-OIL-FILTER-SPEC-1',wheelTorque:'T-ROTATE-SPEC-1',plugTorque:'T-PLUGS-SPEC-1',coilTorque:'T-PLUGS-SPEC-3'},
  crv:{oilGrade:'H-OIL-SPEC-1',withFilter:'H-OIL-SPEC-2',withoutFilter:'H-OIL-SPEC-3',drainTorque:'H-OIL-SPEC-4',
    coolant:'H-ENGINE-COOLANT-SPEC-1',cvt:'H-TRANS-FLUID-SPEC-1',differential:'H-DIFF-FLUID-SPEC-1',brakeFluid:'H-BRAKE-FLUID-SPEC-1',
    filterTorque:'H-OIL-FILTER-SPEC-1',wheelTorque:'H-ROTATE-SPEC-1',plugTorque:'H-PLUGS-SPEC-1',coilTorque:'H-PLUGS-SPEC-3'},
};
const data=Object.fromEntries(Object.entries(ids).map(([vehicle,fields])=>[vehicle,Object.fromEntries(Object.entries(fields).map(([key,id])=>{
  const record=specs.find(spec=>spec.id===id);
  assert(record&&ledger[record.operation_id]);
  assert(sources.some(source=>source.id===record.source_id));
  if(['withFilter','withoutFilter'].includes(key))assert.equal(record.unit,'US qt');
  if(['drainTorque','filterTorque','wheelTorque','plugTorque','coilTorque'].includes(key)){assert.equal(record.unit,'N·m');assert.equal(typeof record.value,'number');}
  return [key,{id,operation:record.operation_id,source:record.source_id,value:record.value,unit:record.unit,context:record.context}];
}))]));
const result=JSON.stringify(data,null,2)+'\n';
const path=new URL('../src/content/preparation-specs.json',import.meta.url);
if(process.argv.includes('--check'))assert.equal(readFileSync(path,'utf8'),result);
else writeFileSync(path,result);
