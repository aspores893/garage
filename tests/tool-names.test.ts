// Cleanup plan chunk 4: tool names are the IDs that saved equipment, products and tool photos point at.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog } from '../src/content/catalog';
import { preparation } from '../src/domain/preparation';
import { equipment, equipmentNames, renamedTools } from '../src/domain/rotation';
import { product, toolPhoto } from '../src/domain/model';
import { hasToolIcon } from '../src/ui/tool-icons';

// Every tool name the app has shipped (2026-12-21). Add new names here; never delete one: rename it in renamedTools.
const shipped=['10 mm hex socket','10 mm socket and ratchet','12V battery tester','14 mm spark plug socket','3/8 in square-drive ratchet',
  '5 mm hex key','8 mm socket and ratchet','Bleed screw wrench','Box wrench','Brake caliper piston tool','Brake cleaner','Brake pad gauge',
  'Clear bleed hose and catch bottle','Collection bottle and clear hoses','Dedicated fluid pump and hose','Diagnostic scan tool',
  'Drain hose, 8.3 mm inside diameter','Drain hose, 9 mm inside diameter','Drain pan','Face shield','Filter wrench','Flashlight',
  'Flat-blade screwdriver','Floor jack','Fluid extractor','Fluid pump with hose','Funnel','Gloves','Hold-down socket and extension',
  'Hook or wire to hang the caliper','Impact screwdriver and hammer','Jack stands','Large channel-lock pliers','Long-nose pliers',
  'Measuring container','Other tools and supplies','Paper towels','Phillips screwdriver','Pliers','Rag','Safety glasses',
  'Six-point drain plug socket','Socket for the CVT check bolt','Socket set and ratchet','Spill-free funnel',
  'Square-drive tool for the CVT drain bolt','T45 Torx bit','Thin open-end wrench','Tire pressure gauge','Torque wrench',
  'Tread-depth gauge','Under-cover fastener tools','Vacuum with nozzle','Wheel chocks','Wheel nut socket',
  'Compatible 12V battery tester'];

function current(){
  const names=new Set<string>(equipmentNames);
  for(const vid of ['camry','crv'] as const)
    for(const item of preparation(vid,Object.values(catalog[vid]).map(procedure=>({procedure,reason:'Synthetic',milestone:null})),[]))
      if(item.kind==='tool')names.add(item.title);
  return names;
}

test('no shipped tool name disappears without an alias to its new name',()=>{
  const names=current();
  for(const name of shipped)assert.ok(names.has(name)||names.has(renamedTools[name]),`"${name}" is gone: add it to renamedTools`);
  for(const name of names)assert.ok(shipped.includes(name),`"${name}" is new: add it to the shipped list in this test`);
});

test('saved links under an old tool name read as the new one',()=>{
  const old=Object.keys(renamedTools)[0],now=renamedTools[old];
  assert.equal(equipment.parse([{name:old,quantity:1,details:''}])[0].name,now);
  assert.deepEqual(product.parse({maker:'Synthetic',serves:[old,'Rag'],primary:[old]}).serves,[now,'Rag']);
  // One pump saved under both of its names lists one.
  assert.deepEqual(product.parse({maker:'Synthetic',serves:['Dedicated fluid pump and hose','Fluid pump with hose']}).serves,['Fluid pump with hose']);
  assert.equal(toolPhoto.parse({id:crypto.randomUUID(),tool:old.toLowerCase(),name:'',width:null,height:null}).tool,now);
  assert.equal(toolPhoto.parse({id:crypto.randomUUID(),tool:old,name:'',width:null,height:null}).tool,now);
});

test('every tool the guides name has a drawing',()=>{
  for(const name of current())assert.ok(hasToolIcon(name),`"${name}" has no icon in src/ui/tool-icons.tsx`);
});
