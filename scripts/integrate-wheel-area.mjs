import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const read=path=>JSON.parse(readFileSync(new URL('../research/'+path+'.json',import.meta.url)));
const inventory=read('automotive/maintenance/master-inventory');
const specs=read('automotive/specifications/specifications');
const sources=read('automotive/sources/sources');
const ledger=read('automotive/coverage/verification-ledger').operations;
const photos=read('photography/practical/recommended-primary-photographs');
const references=read('photography/photo-references');
const instructions={
  camry:{pads:'PADS',rotor:'ROTORS',caliper:'CALIPER',hose:'BRAKE-HOSE',line:'BRAKE-LINE','cv-outer':'CV-BOOT','cv-inner':'CV-BOOT',ball:'BALL-JOINT',tie:'TIE-ROD'},
  crv:{pads:'PADS',rotor:'ROTORS',caliper:'CALIPER',hose:'BRAKE-HOSE',line:'BRAKE-LINE','cv-outer':'CV-BOOT','cv-inner':'CV-BOOT',
    damper:'SUSPENSION-STRUT',spring:'SUSPENSION-SPRING',arm:'SUSPENSION-ARM',link:'SUSPENSION-LINK'},
};
const usefulSpecs=['T-PADS-SPEC-2','T-PADS-SPEC-3','H-PADS-SPEC-2','H-PADS-SPEC-4'];
const output={};
for(const [vehicle,parts] of Object.entries(instructions)){
  const folder=vehicle==='camry'?'camry-hybrid':'crv-awd';
  const prefix=vehicle==='camry'?'T':'H';
  output[vehicle]=Object.fromEntries(Object.entries(parts).map(([part,key])=>{
    const id=prefix+'-'+key;
    const operation=read('automotive/procedures/'+folder+'/'+id);
    assert.equal(operation.vehicle_id,folder);
    assert(inventory.some(row=>row.id===id&&row.procedure_ids.includes(operation.id)));
    assert.equal(ledger[id].vehicle_id,folder);
    const specification=specs.filter(row=>row.operation_id===id&&usefulSpecs.includes(row.id));
    for(const spec of specification)assert(sources.some(source=>source.id===spec.source_id));
    const sequence=photos.find(row=>row.operation_id===id);
    const primary=sequence?.primary_stages.flatMap(stage=>stage.reference_ids)??[];
    for(const ref of primary)assert(references.some(row=>row.id===ref));
    const manual=sources.find(row=>row.id===prefix+'-OM');
    assert(manual?.url);
    return [part,{operation:id,procedure:operation.id,criterion:operation.inspection_criteria_id,
      limitation:operation.unresolved,access:operation.execution_readiness,stop:operation.stop,
      primary,manual:{id:manual.id,url:manual.url},specification:specification.map(({id,value,unit,context,source_id})=>({id,value,unit,context,source_id}))}];
  }));
}
const target=new URL('../src/content/wheel-area-research.json',import.meta.url);
const value=JSON.stringify(output,null,2)+'\n';
if(process.argv.includes('--check'))assert.equal(readFileSync(target,'utf8'),value);
else writeFileSync(target,value);
