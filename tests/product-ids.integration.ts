// scripts/test-db.sh productids node --import tsx --test tests/product-ids.integration.ts
// Cleanup plan chunk 4: links that used to break when a name was corrected.
import test from 'node:test';
import assert from 'node:assert/strict';
import {db} from '../src/server/db';
import {saveEntry} from '../src/server/records';
import {listDocuments,saveDocument} from '../src/server/documents';
import {productKey} from '../src/domain/documents';
import {entry} from '../src/domain/model';

assert.equal(new URL(process.env.DATABASE_URL!).pathname,'/garage_productids_test');
test.after(()=>db().$client.end());
const jack=(maker:string,id=crypto.randomUUID())=>entry.parse({id,vehicleId:'camry',kind:'inventory',date:'2026-12-03',sku:'',title:'Floor jack (synthetic)',
  state:'Tool',quantity:1,unit:'each',notes:'',revision:0,vendor:'',component:'',link:'',position:'',cents:null,odometer:null,
  product:{maker,model:'70482',serves:['Floor jack']}});

test('correcting a product’s maker moves its documents, unless another row is still that product',async()=>{
  const row=await saveEntry(jack('Daytona'));
  const doc={id:crypto.randomUUID(),productKey:productKey(row),type:'manual' as const,title:'Synthetic manual',url:'https://example.com/manual.pdf',revision:0};
  await saveDocument(doc);
  const fixed=await saveEntry({...row,product:{...row.product!,maker:'Pittsburgh'}});
  const keys=async()=>(await listDocuments()).filter(item=>item.id===doc.id).map(item=>item.productKey);
  assert.deepEqual(await keys(),['pittsburgh/70482']);

  // Two rows of one product: correcting one leaves the documents with the other.
  const twin=await saveEntry(jack('Pittsburgh'));
  await saveEntry({...fixed,product:{...fixed.product!,maker:'Daytona'}});
  assert.deepEqual(await keys(),['pittsburgh/70482']);
  assert.equal(productKey(twin),'pittsburgh/70482');
});
