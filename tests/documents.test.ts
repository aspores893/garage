import assert from 'node:assert/strict';
import { test } from 'node:test';
import { documentInput, productKey, samePart } from '../src/domain/documents';
import { publicAddress } from '../src/server/net-guard';

const row=(over:object)=>({title:'Floor jack',sku:'',...over}) as Parameters<typeof productKey>[0];

test('a document belongs to the catalog product: maker and model, part number or SKU',()=>{
  assert.equal(productKey(row({product:{maker:'Daytona',model:'70482'}})),'daytona/70482');
  assert.equal(productKey(row({sku:'252-1001',purchase:{brand:'BECK/ARNLEY'}})),'beckarnley/2521001');
  assert.equal(productKey(row({title:'Clear safety glasses',product:{maker:'Milwaukee'}})),'milwaukee/clearsafetyglasses');
  // Two inventory rows of one product share its documents.
  assert.equal(productKey(row({product:{maker:'Kobalt',model:'KF1500PP'},sku:'5697567'})),productKey(row({product:{maker:'kobalt',model:'kf-1500pp'}})));
});

test('part numbers match across punctuation and suffixes, short ones only exactly',()=>{
  assert.ok(samePart('252-1001','2521001'));
  assert.ok(samePart('ESI6','ESI6-32N'));
  assert.ok(samePart('30040096953','30040096-95300C020'));
  assert.ok(!samePart('331','3311'));
  assert.ok(!samePart('3311','3323'));
  assert.ok(!samePart('',''));
});

test('the PDF cache reaches public addresses only (SSRF)',()=>{
  for(const address of ['127.0.0.1','10.0.0.5','172.16.3.4','192.168.1.20','169.254.169.254','100.64.0.1','0.0.0.0','224.0.0.1','::1','::','fe80::1','fd00::1','::ffff:192.168.1.1','not-an-ip'])
    assert.equal(publicAddress(address),false,address);
  for(const address of ['8.8.8.8','151.101.1.69','2606:4700::6810:84e5','::ffff:8.8.8.8'])
    assert.equal(publicAddress(address),true,address);
});

test('documents link over https only and keep the owner fields',()=>{
  const base={id:'00000000-0000-4000-8000-000000000001',productKey:'daytona/70482',type:'manual',revision:0};
  assert.ok(documentInput.safeParse({...base,url:'https://manuals.harborfreight.com/manuals/70000-70999/70482.pdf'}).success);
  assert.ok(!documentInput.safeParse({...base,url:'http://example.com/a.pdf'}).success);
  assert.ok(!documentInput.safeParse({...base,url:'file:///etc/passwd'}).success);
  assert.ok(!documentInput.safeParse({...base,type:'brochure'}).success);
  assert.ok(!documentInput.safeParse({...base,upc:'12ab'}).success);
  assert.ok(!documentInput.safeParse({...base,file:{sha256:'x',size:1}}).success,'Only the server sets the cached file.');
});
