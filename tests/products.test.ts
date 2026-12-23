import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog} from '../src/content/catalog';
import {preparation} from '../src/domain/preparation';
import {entry,type Entry,type TaskSnapshot} from '../src/domain/model';
import {stockKeys} from '../src/domain/stock';

const item=(over:Partial<Entry>):Entry=>entry.parse({id:crypto.randomUUID(),vehicleId:'crv',kind:'inventory',title:'Item',date:'2026-12-20',odometer:null,
  notes:'',state:'Tool',component:'',position:'',quantity:1,unit:'each',cents:null,sku:'',vendor:'',link:'',revision:0,...over});
const tasks=(vid:'crv'|'camry',ids:string[])=>ids.map(id=>({procedure:catalog[vid][id],mode:'guided'}) as unknown as TaskSnapshot);

test('a bought product serves the generic requirement it names, and several can serve one (owner, 2026-12-20)', ()=>{
  const pliers=item({title:'Oil filter pliers',shared:true,product:{maker:'Craftsman',model:'CMMT98303',serves:['Filter wrench']}});
  const light=item({title:'Drain pan',shared:true,product:{maker:'Performance Tool',model:'W4076'}});
  const lamp=item({title:'16 qt oil container with drain pan',shared:true,product:{maker:'Pittsburgh',serves:['Drain pan']}});
  const pump=item({title:'Multi-use transfer pump',shared:true,product:{maker:'Pittsburgh',serves:['Dedicated fluid pump and hose']}});
  const kit=preparation('crv',tasks('crv',['oil-filter','diff']),[pliers,light,lamp,pump]);
  const tool=(name:string)=>kit.find(row=>row.title===name)!;
  assert.equal(tool('Filter wrench').status,'Ready');
  assert.equal(tool('Filter wrench').onShelf?.id,pliers.id);
  assert.deepEqual(tool('Drain pan').shelfItems?.map(row=>row.id).sort(),[light.id,lamp.id].sort());
  // Saved under the CR-V differential's old name for the same pump (owner, 2026-12-23: it showed twice).
  assert.equal(tool('Fluid pump with hose').status,'Ready');
});

test('one washer pack stocks every seal it serves; an unrelated tool never counts', ()=>{
  const washers=item({title:'Rear differential plug washers',state:'Part',quantity:5,stockFitment:{key:'diff-drain-washer'},
    product:{maker:'PRIME AVE',serves:['diff-drain-washer','diff-fill-washer']}});
  assert.deepEqual(stockKeys(washers,'crv'),['diff-drain-washer','diff-fill-washer']);
  assert.deepEqual(stockKeys(washers,'camry'),[]);
  const kit=preparation('crv',tasks('crv',['diff']),[washers,item({title:'Folding hex key set',shared:true,product:{maker:'Kobalt'}})]);
  for(const name of ['Differential drain seal','Differential fill seal'])assert.equal(kit.find(row=>row.title===name)?.status,'In stock',name);
});

test('a product named differently still covers a plain supply line it serves (washer fluid)', ()=>{
  const fluid=item({title:'All Season 2-in-1 windshield washer fluid',state:'Fluid',shared:true,quantity:1,unit:'gal',product:{maker:'Rain-X',serves:['Washer fluid']}});
  const kit=preparation('camry',tasks('camry',['fluids']),[fluid]);
  const washer=kit.find(row=>row.title==='Washer fluid');
  assert.ok(washer,'The fluids check lists washer fluid.');
  assert.equal(washer.status,'In stock');
  assert.equal(washer.onShelf?.id,fluid.id);
});
