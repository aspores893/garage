// GARAGE_TEST_ORIGIN=http://127.0.0.1:8031 scripts/test-db.sh orders node --import tsx --test tests/rockauto.integration.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import sharp from 'sharp';
import {serviceContext,origin} from './service-context';
import {db} from '../src/server/db';
import {getOverview} from '../src/server/store';
import {consume} from '../src/server/records';
import {importOrder,parseRockAuto} from '../src/server/rockauto';
import {imagePath,rockAutoNumber} from '../src/domain/rockauto';
import {preparation,ownsTool} from '../src/domain/preparation';
import {catalog} from '../src/content/catalog';

assert.equal(new URL(process.env.DATABASE_URL!).pathname,'/garage_orders_test');
test.after(()=>db().$client.end());
const number='123456789';
const line=(i:number,brand:string,sku:string,qty:number)=>`<tr id="shipped_line${i}" class="part0"><td>
<input id="listing_data_supplemental[${i+20}]" value="{&quot;catalogname&quot;:&quot;${brand}&quot;,&quot;partnumber&quot;:&quot;${sku}&quot;}">
<img id="inlineimg[${i+20}]" src="/info/123/sample.jpg"></td><td class="tight part0" style="">${qty}</td></tr>`;
const html=`<tr class="car"><td>2021 HONDA CR-V 1.5L L4 Turbocharged</td></tr>
<tr class="pt"><td>Engine : Oil Filter</td></tr>${line(4,'DEMO','SYN001',5)}
<tr class="car"><td>2021 TOYOTA CAMRY 2.5L L4 ELECTRIC/GAS</td></tr>
<tr class="pt"><td>Engine : Oil Filter</td></tr>${line(1,'DEMO','SYN002',3)}
<tr class="car"><td>No Vehicle Specified</td></tr>
<tr class="pt"><td>Garage Equipment : Funnel / Dispenser</td></tr>${line(3,'DEMO','SYN003',2)}
<tr class="pt"><td>Cooling System : Coolant / Antifreeze</td></tr>${line(2,'DEMO','SYN004',1)}`;
const order=parseRockAuto(html,number);
test('only accepts RockAuto order URLs and local catalog paths, rejects incomplete lists',()=>{
  assert.equal(rockAutoNumber('https://www.rockauto.com/orderstatus/?ordernum='+number+'#'),number);
  for(const host of ['rockauto.com.evil.example','www.rockauto.com@example.org','example.org','127.0.0.1'])
    assert.equal(rockAutoNumber('https://'+host+'/orderstatus/?ordernum='+number),undefined);
  assert.ok(!imagePath.safeParse('/info/1/../test.jpg').success);
  assert.ok(!imagePath.safeParse('//other.example/info/1/test.jpg').success);
  assert.throws(()=>parseRockAuto(html.replace('tight part0','unknown'),number),/complete/);
  assert.deepEqual(order.lines.map(row=>row.assignment),['crv','camry','shared','unassigned']);
  assert.deepEqual(order.lines.map(row=>row.line),[4,1,3,2]);
});
test('phone preview, stock per car, one shared tool, cached photos and retry after use',async()=>{
  const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  const thumbnail=await sharp({create:{width:30,height:30,channels:3,background:'#123456'}}).webp().toBuffer();
  try{
    const context=await serviceContext(browser,'crv','none');
    await context.route('**/api/rockauto/preview',route=>route.fulfill({json:{...order,existing:[]}}));
    await context.route('**/api/rockauto/import',async route=>{
      const input=route.request().postDataJSON();
      await route.fulfill({json:await importOrder(input,async()=>thumbnail)});
    });
    await context.route('https://www.rockauto.com/**',route=>route.fulfill({body:thumbnail,contentType:'image/webp'}));
    const page=await context.newPage();
    page.setDefaultTimeout(15000);
    await page.goto(origin+'/?view=inventory&car=crv');
    await page.getByRole('button',{name:'Import order'}).click();
    await page.getByLabel('RockAuto order link').fill('https://www.rockauto.com/orderstatus/?ordernum='+number);
    await page.getByLabel('Order email or phone').fill('synthetic@example.org');
    await page.getByRole('button',{name:'Review order'}).click();
    await expect(page.getByRole('button',{name:'Add 4 items'})).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({path:'/tmp/garage-order-preview.png'});
    await page.getByRole('button',{name:'Add 4 items'}).click();
    await expect(page.getByText('Added 4 items and 4 photos.')).toBeVisible();
    // The item reads as brand and part type, with the part number on its own line.
    await expect(page.getByText('DEMO Oil Filter')).toBeVisible();
    await expect(page.getByText('SYN001',{exact:true})).toBeVisible();
    await expect(page.getByText('SYN002',{exact:true})).toHaveCount(0);
    await page.waitForTimeout(500);
    await page.screenshot({path:'/tmp/garage-order-stock.png'});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const crv=await getOverview('crv'),camry=await getOverview('camry');
    assert.equal(crv.entries.length,3);assert.equal(camry.entries.length,3);
    assert.ok(ownsTool('Funnel',[],camry.entries,'camry'));
    assert.equal(crv.entries.find(e=>e.state==='Tool')?.id,camry.entries.find(e=>e.state==='Tool')?.id);
    const item=crv.entries.find(row=>row.sku==='SYN001')!;
    const parts=preparation('crv',[{procedure:catalog.crv['oil-filter'],reason:'',milestone:null}],crv.entries);
    const filter=parts.find(part=>part.key==='oil-filter')!;
    assert.equal(filter.onShelf?.id,item.id);
    assert.equal(filter.status,'In stock');
    await consume('crv',crypto.randomUUID(),item.id,1);
    assert.equal((await importOrder(order)).added,0);
    assert.equal((await getOverview('crv')).entries.find(e=>e.id===item.id)?.quantity,4);
  }finally{await browser.close();}
});
