// Quick reference sheet (owner, 2026-12-08: "a quick reference sheet with torque specs for things like lugs, oil drain
// nuts etc"). Every value comes from research/automotive/specifications; this file only chooses the rows, names them for
// the owner and adds the condition that goes with the number (new gasket, 3/4 turn). Writes src/content/quick-reference.json.
//   node scripts/integrate-quick-reference.mjs [--check]
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const read=path=>JSON.parse(readFileSync(new URL('../research/automotive/'+path+'.json',import.meta.url)));
const specs=read('specifications/specifications');
const sources=read('sources/sources');
const ledger=read('coverage/verification-ledger').operations;

// [label, spec id, note]. Torque rows must be N·m; the sheet adds lbf·ft.
const rows={
  camry:{
    torque:[
      ['Wheel nuts','T-ROTATE-SPEC-1',''],
      ['Oil drain plug','T-OIL-SPEC-5','New gasket'],
      ['Oil filter','T-OIL-FILTER-SPEC-1','Or 3/4 turn after the gasket touches'],
      ['Transaxle drain and fill plugs','T-TRANS-FLUID-SPEC-3','New gaskets'],
      ['Spark plugs','T-PLUGS-SPEC-1',''],
      ['Ignition coil bolts','T-PLUGS-SPEC-3',''],
    ],
    fluids:[
      ['Engine oil','T-OIL-SPEC-1',''],
      ['Oil with filter','T-OIL-SPEC-2','Check the dipstick'],
      ['Transaxle fluid','T-TRANS-FLUID-SPEC-1',''],
      ['Engine coolant','T-ENGINE-COOLANT-SPEC-3',''],
      ['Inverter coolant','T-INVERTER-COOLANT-SPEC-3',''],
      ['Spark plug gap','T-PLUGS-SPEC-2','New plugs'],
    ],
  },
  crv:{
    torque:[
      ['Wheel nuts','H-ROTATE-SPEC-1',''],
      ['Oil drain bolt','H-OIL-SPEC-4','New washer'],
      ['Oil filter','H-OIL-FILTER-SPEC-1','Or 3/4 turn after the gasket touches'],
      ['CVT drain plug','H-TRANS-FLUID-SPEC-3','New washer'],
      ['CVT level-check bolt','H-TRANS-FLUID-SPEC-6','New washer'],
      ['Rear differential drain plug','H-DIFF-FLUID-SPEC-3','No impact wrench'],
      ['Rear differential filler plug','H-DIFF-FLUID-SPEC-5','New washer'],
      ['Engine block coolant drain bolt','H-ENGINE-COOLANT-SPEC-4','New washer'],
      ['Brake bleed screws','H-BRAKE-FLUID-SPEC-2',''],
      ['Spark plugs','H-PLUGS-SPEC-1','A little anti-seize on the threads'],
      ['Ignition coil bolts','H-PLUGS-SPEC-3',''],
    ],
    fluids:[
      ['Engine oil','H-OIL-SPEC-1',''],
      ['Oil with filter','H-OIL-SPEC-2','Check the dipstick'],
      ['CVT fluid','H-TRANS-FLUID-SPEC-1',''],
      ['CVT change','H-TRANS-FLUID-SPEC-2',''],
      ['Rear differential fluid','H-DIFF-FLUID-SPEC-1',''],
      ['Rear differential change','H-DIFF-FLUID-SPEC-2','Fill to the bottom of the filler hole'],
      ['Engine coolant','H-ENGINE-COOLANT-SPEC-1',''],
      ['Brake fluid','H-BRAKE-FLUID-SPEC-1',''],
      ['Spark plug gap','H-PLUGS-SPEC-2','New plugs; don’t adjust'],
    ],
  },
};
const value=record=>{
  const text=typeof record.value==='number'?String(record.value):String(record.value);
  const unit=record.unit&&record.unit!=='None'&&record.unit!=='SAE'?record.unit:'';
  return {value:text,unit};
};
const data=Object.fromEntries(Object.entries(rows).map(([vehicle,groups])=>[vehicle,Object.fromEntries(Object.entries(groups).map(([group,list])=>[group,list.map(([label,id,note])=>{
  const record=specs.find(spec=>spec.id===id);
  assert(record,id);
  assert(ledger[record.operation_id],id);
  assert(sources.some(source=>source.id===record.source_id),id);
  if(group==='torque'){assert.equal(record.unit,'N·m',id);assert.equal(typeof record.value,'number',id);}
  return {label,id,...value(record),note,source:record.source_id};
})]))]));
const result=JSON.stringify(data,null,2)+'\n';
const path=new URL('../src/content/quick-reference.json',import.meta.url);
if(process.argv.includes('--check'))assert.equal(readFileSync(path,'utf8'),result);
else writeFileSync(path,result);
