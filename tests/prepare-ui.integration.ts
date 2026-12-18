// scripts/test-db.sh kit node --import tsx --test tests/prepare-ui.integration.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import {NextRequest} from 'next/server';
import {PUT} from '../src/app/api/[[...path]]/route';
import {origin,serviceContext} from './service-context';
import {db} from '../src/server/db';
import {createSession,getOverview} from '../src/server/store';
import {saveEntry} from '../src/server/records';
import {saveSetup} from '../src/server/setup';
import {blankSetup} from '../src/domain/rotation';
import {entry,work} from '../src/domain/model';
import {preparation} from '../src/domain/preparation';

assert.equal(new URL(process.env.DATABASE_URL!).pathname,'/garage_kit_test');
test.after(()=>db().$client.end());
test('Prepare uses assigned stock, keeps unverified imports distinct, and saves a selection without notes',async()=>{
  const date='2026-12-06';
  const stock={vehicleId:'crv',kind:'inventory',date,state:'Part',quantity:1,unit:'each',notes:'',revision:0,vendor:'',component:'',link:'',position:'',cents:null,odometer:null};
  await saveEntry(entry.parse({...stock,id:crypto.randomUUID(),sku:'SYN001',title:'Oil filter',quantity:5,
    purchase:{order:'123456',line:1,ordered:5,scope:'vehicle',brand:'DEMO',category:'oil-filter'}}));
  await saveEntry(entry.parse({...stock,id:crypto.randomUUID(),sku:'SYN002',title:'Cabin filter',stockFitment:{key:'cabin-filter'}}));
  await saveEntry(entry.parse({...stock,id:crypto.randomUUID(),sku:'SYN003',title:'Air filter'}));
  await saveSetup('crv',0,{...blankSetup(),verifiedSupplies:{'engine-filter':{identifier:'SYN003',source:'owner'}}});
  await saveSetup('equipment',0,[{name:'Floor jack',quantity:1,details:''},{name:'Wheel chocks',quantity:1,details:''}]);
  const draft=await createSession(crypto.randomUUID(),'crv',['oil-filter','engine-filter','cabin-filter','wipers'].map(id=>({id,reason:'Synthetic test',milestone:null})),
    work.parse({plan:2,date,odometer:60000,performedBy:'DIY',stage:'prepare'}),false);
  const data=await getOverview('crv');
  const materials=preparation('crv',draft.tasks,data.entries,data.equipment,data.setup);
  assert.equal(materials.find(item=>item.key==='cabin-filter')?.available,1);
  assert.equal(materials.find(item=>item.key==='oil-filter')?.available,0);
  assert.equal(materials.find(item=>item.key==='engine-filter')?.available,1);
  const empty=preparation('crv',draft.tasks,data.entries.map(e=>({...e,quantity:0})),data.equipment,data.setup);
  assert.equal(empty.find(item=>item.key==='cabin-filter')?.status,'Out of stock');
  assert.equal(empty.find(item=>item.key==='cabin-filter')?.detail,undefined);
  assert.equal(empty.find(item=>item.key==='engine-filter')?.toBuy,1);
  const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  try{
    for(const color of ['light','dark'] as const){
      const context=await serviceContext(browser,'crv',draft.id,color);
      await context.route('**/api/vehicle/crv/setup',async route=>{
        const response=await PUT(new NextRequest(route.request().url(),{method:'PUT',body:route.request().postData(),headers:{'content-type':'application/json'}}),
          {params:Promise.resolve({path:['vehicle','crv','setup']})});
        await route.fulfill({status:response.status,json:await response.json()});
      });
      const page=await context.newPage();
      page.setDefaultTimeout(12000);
      await page.goto(origin+'/?view=service&car=crv&session='+draft.id);
      await expect(page.getByText('DEMO SYN001')).toBeVisible();
      await expect(page.getByText('SYN002')).toBeVisible();
      await expect(page.getByText('SYN003')).toBeVisible();
      await expect(page.getByText(/confirm part|\bVIN\b/i)).toHaveCount(0);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.screenshot({path:'/tmp/prepare-'+color+'.png',animations:'disabled'});
      await page.getByText('DEMO SYN001').click();
      const sheet=page.getByRole('dialog');
      await expect(sheet.getByText(/confirm part|\bVIN\b/i)).toHaveCount(0);
      if(color==='light'){
        await sheet.getByRole('button',{name:'Set for car'}).click();
        await expect(sheet.getByLabel(/Link or note/)).toHaveCount(0);
        await sheet.getByRole('button',{name:'Save',exact:true}).click();
        await expect(sheet).toHaveCount(0);
        const updated=await getOverview('crv');
        assert.equal(updated.setup?.verifiedSupplies?.['oil-filter']?.identifier,'SYN001');
        assert.equal(preparation('crv',draft.tasks,updated.entries,updated.equipment,updated.setup).find(i=>i.key==='oil-filter')?.available,5);
      }else await expect(sheet.getByText(/Saved for this car/)).toBeVisible();
      await context.close();
    }
  }finally{await browser.close();}
});
