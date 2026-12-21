// scripts/test-db.sh kit node --import tsx --test tests/prepare-ui.integration.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import {origin,serviceContext} from './service-context';
import {db} from '../src/server/db';
import {createSession,getOverview} from '../src/server/store';
import {saveEntry} from '../src/server/records';
import {saveSetup} from '../src/server/setup';
import {entry,work} from '../src/domain/model';
import {preparation} from '../src/domain/preparation';

assert.equal(new URL(process.env.DATABASE_URL!).pathname,'/garage_kit_test');
test.after(()=>db().$client.end());
// Inventory never verifies fit (owner, 2026-12-18): an item counts by its type, with no "Set for car" choice or
// confirmation wording. This replaced the test of verified versus unverified imports.
test('Prepare counts shelf stock by type and shows no fitment checks',async()=>{
  const date='2026-12-06';
  const stock={vehicleId:'crv',kind:'inventory',date,state:'Part',quantity:1,unit:'each',notes:'',revision:0,vendor:'',component:'',link:'',position:'',cents:null,odometer:null};
  await saveEntry(entry.parse({...stock,id:crypto.randomUUID(),sku:'SYN001',title:'Oil filter',quantity:5,
    purchase:{order:'123456',line:1,ordered:5,scope:'vehicle',brand:'DEMO',category:'oil-filter'}}));
  await saveEntry(entry.parse({...stock,id:crypto.randomUUID(),sku:'SYN002',title:'Cabin filter',stockFitment:{key:'cabin-filter'}}));
  await saveSetup('equipment',0,[{name:'Floor jack',quantity:1,details:''},{name:'Wheel chocks',quantity:1,details:''}]);
  const draft=await createSession(crypto.randomUUID(),'crv',['oil-filter','engine-filter','cabin-filter','wipers'].map(id=>({id,reason:'Synthetic test',milestone:null})),
    work.parse({plan:2,date,odometer:60000,performedBy:'DIY',stage:'prepare'}),false);
  const data=await getOverview('crv');
  const materials=preparation('crv',draft.tasks,data.entries,data.equipment,data.setup);
  assert.equal(materials.find(item=>item.key==='oil-filter')?.available,5);
  assert.equal(materials.find(item=>item.key==='cabin-filter')?.available,1);
  assert.equal(materials.find(item=>item.key==='engine-filter')?.toBuy,1);
  const empty=preparation('crv',draft.tasks,data.entries.map(e=>({...e,quantity:0})),data.equipment,data.setup);
  assert.equal(empty.find(item=>item.key==='cabin-filter')?.status,'Buy');
  assert.equal(empty.find(item=>item.key==='oil-filter')?.toBuy,1);
  const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  try{
    for(const color of ['light','dark'] as const){
      const context=await serviceContext(browser,'crv',draft.id,color);
      const page=await context.newPage();
      page.setDefaultTimeout(12000);
      await page.goto(origin+'/?view=service&car=crv&session='+draft.id);
      const supplies=page.getByRole('region',{name:'Parts and supplies'});
      const oil=supplies.getByRole('button',{name:/^DEMO Engine oil filter SYN001 5 in stock/});
      await expect(oil).toBeVisible();
      await expect(supplies.getByRole('button',{name:/^Cabin air filter SYN002 1 in stock/})).toBeVisible();
      await expect(page.getByText(/confirm part|\bVIN\b|verif|unconfirmed/i)).toHaveCount(0);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.screenshot({path:'/tmp/prepare-'+color+'.png',animations:'disabled'});
      await oil.click();
      const sheet=page.getByRole('dialog');
      await expect(sheet).toBeVisible();
      await expect(sheet.getByText(/^On hand 5( qt)?$/)).toBeVisible();
      await expect(sheet.getByText(/confirm part|\bVIN\b|verif|unconfirmed/i)).toHaveCount(0);
      await expect(sheet.getByRole('button',{name:'Set for car'})).toHaveCount(0);
      await context.close();
    }
  }finally{await browser.close();}
});
