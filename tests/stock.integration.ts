// scripts/test-db.sh stock node --import tsx --test tests/stock.integration.ts
import {NextRequest} from 'next/server';
import {POST,PUT} from '../src/app/api/[[...path]]/route';
import {orderLine} from '../src/domain/rockauto';
import {blankSetup} from '../src/domain/rotation';
import {catalog} from '../src/content/catalog';
import {preparation} from '../src/domain/preparation';
import {saveSetup} from '../src/server/setup';
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import {origin,serviceContext} from './service-context';
import {db} from '../src/server/db';
import {deleteDraft,createSession,getOverview,getSession,saveSession,sessionDetails} from '../src/server/store';
import {saveAndReport} from '../src/server/files';
import {saveEntry,moveStock} from '../src/server/records';
import {entry,work,type Entry} from '../src/domain/model';
import {usedLine,remaining,stockName} from '../src/domain/stock';
import {decideJob} from '../src/domain/job-decisions';
import {mileageFromText} from '../src/ui/odometer';
import {checkIn} from '../src/server/planning';

assert.equal(new URL(process.env.DATABASE_URL!).pathname,'/garage_stock_test');
test.after(()=>db().$client.end());
const make=(sku:string)=>saveEntry(entry.parse({id:crypto.randomUUID(),vehicleId:'crv',kind:'inventory',date:'2026-12-03',sku,title:'Oil Filter',
  state:'Part',quantity:3,unit:'each',notes:'',revision:0,vendor:'',component:'',link:'',position:'',cents:null,odometer:null,
  purchase:{order:'123456',line:1,ordered:3,scope:'vehicle',brand:'DEMO',category:'oil-filter'}}));
const amount=async(row:Entry)=>(await getOverview('crv')).entries.find(item=>item.id===row.id)?.quantity;
const start=(cursor=0)=>createSession(crypto.randomUUID(),'crv',[{id:'oil-filter',reason:'Synthetic stock test',milestone:null}],
  work.parse({date:'2026-12-06',odometer:60400,performedBy:'DIY',stage:'work',cursor}),false);
test('odometer excludes range, decimal trip, ambiguous or implausible values',()=>{
  assert.equal(mileageFromText('Range 249 mi\nTrip 1024.3\n60,235 miles',60000),60235);
  for(const line of ['Trip 61000.0','60234 60235','123456 mi','Range 60000','60400 km',''])assert.equal(mileageFromText(line,60000),null);
});
test('stock on finish, idempotency, corrections, stale assignments and rollback',async()=>{
  await checkIn('crv',{id:crypto.randomUUID(),date:'2026-12-03',miles:60000});
  const first=await make('SYN1'),second=await make('SYN2');
  assert.equal(remaining({...first,state:'Fluid',quantity:1.5}),50);
  const draft=await start();
  const item=(row:Entry)=>({inventoryId:row.id,name:stockName(row),key:'oil-filter' as const,task:'oil-filter',quantity:1,unit:row.unit});
  const working=await saveSession(draft.id,'crv',0,{...draft.work,stockUsed:[item(first)]},false,false);
  assert.equal(await amount(first),3);
  assert.deepEqual(decideJob(working,working.work,'oil-filter','skipped').stockUsed,[]);
  const done=decideJob(working,working.work,'oil-filter','done');
  const finish=()=>saveAndReport(draft.id,'crv',working.revision,done,true,false);
  await finish();await finish();
  assert.equal(await amount(first),2);
  const saved=await getSession(draft.id,'crv');
  const correct=(row:Entry,quantity=1)=>saveAndReport(draft.id,'crv',saved.revision,{...saved.work,stockUsed:[{...item(row),quantity}]},false,true);
  await assert.rejects(correct(second,5),/Not enough/);
  assert.equal(await amount(first),2);
  const moved=await moveStock('crv',second.id,0,'camry');
  await assert.rejects(moveStock('crv',second.id,0,'camry'),/changed/);
  await assert.rejects(correct(second),/changed/);
  await moveStock('camry',second.id,moved.revision,'crv');
  await correct(second);
  assert.equal(await amount(first),3);
  assert.equal(await amount(second),2);
  assert.equal((await sessionDetails(draft.id,'crv')).reports.length,1);
});
test('phone oil filter choice saves to the draft and check-in reads local pixels',async()=>{
  const draft=await start(3);
  const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  try{
    const context=await serviceContext(browser,'crv',draft.id,'dark');
    const page=await context.newPage();
    page.setDefaultTimeout(12000);
    await page.goto(origin+'/?view=service&car=crv&session='+draft.id);
    await page.getByRole('combobox',{name:/oil filter used/i}).click();
    await page.screenshot({path:'/tmp/stock-picker.png',animations:'disabled'});
    await page.getByRole('option',{name:/SYN2/}).click();
    await expect.poll(async()=> (await getSession(draft.id,'crv')).work.stockUsed?.[0]?.name).toContain('SYN2');
    await page.goto(origin+'/?car=crv');
    await page.getByRole('button',{name:/60,400 mi/}).first().click();
    const image=await page.evaluate(()=>{
      const c=document.createElement('canvas');c.width=850;c.height=300;
      const ctx=c.getContext('2d')!;ctx.fillRect(0,0,850,300);ctx.fillStyle='white';ctx.font='70px Arial';ctx.fillText('ODO 60555 miles',100,180);
      return c.toDataURL().split(',')[1];
    });
    await page.getByRole('dialog').locator('input[type=file]').setInputFiles({name:'demo.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')});
    await expect(page.getByLabel('Odometer (mi)',{exact:true})).toHaveValue('60,555',{timeout:22000});
    await page.getByRole('dialog').locator('input[type=file]').setInputFiles({name:"bad.png",mimeType:"image/png",buffer:Buffer.from("synthetic unreadable image")});
    await expect(page.getByText(/Couldn’t read the odometer/)).toBeVisible();
    await page.getByLabel('Odometer (mi)',{exact:true}).fill('60556');
    await expect(page.getByLabel('Odometer (mi)',{exact:true})).toHaveValue('60,556');
  }finally{await browser.close();await deleteDraft(draft.id,'crv');}
});

test('confirmed fluid is counted during preparation, usage stays in measured units',async()=>{
  const fluid=await saveEntry(entry.parse({id:crypto.randomUUID(),vehicleId:'crv',kind:'inventory',date:'2026-12-03',sku:'SYN3',title:'Synthetic CVT Fluid',
    state:'Fluid',quantity:1,unit:'5 qt jug',notes:'',revision:0,vendor:'',component:'',link:'',position:'',cents:null,odometer:null,
    purchase:{order:'123456',line:2,ordered:1,scope:'vehicle',brand:'DEMO',category:'cvt-fluid'}}));
  const stock={id:fluid.id,revision:0,key:'cvt-fluid' as const};
  const setup={...blankSetup(),verifiedSupplies:{'cvt-fluid':{identifier:'DEMO Synthetic CVT Fluid',source:'vehicle-label',reference:'Synthetic example',grade:'hcf-2'}}};
  await saveSetup('crv',0,setup,stock);
  await assert.rejects(saveSetup('crv',1,setup,stock),/Stock changed/);
  const data=await getOverview('crv');
  const rows=preparation('crv',[{procedure:catalog.crv.cvt,reason:'test',milestone:null}],data.entries,[],data.setup);
  assert.equal(rows.find(row=>row.key==='cvt-fluid')?.available,5);
  assert.equal(data.setupRevision,1);
  const draft=await createSession(crypto.randomUUID(),'crv',[{id:'cvt',reason:'Synthetic fluid test',milestone:null,mode:'record'}],
    work.parse({date:'2026-12-06',odometer:60400,performedBy:'DIY',stage:'work'}),false);
  const item={task:'cvt',key:'cvt-fluid' as const,inventoryId:fluid.id,unit:fluid.unit,name:stockName(fluid),quantity:.7};
  const done=decideJob(draft,{...draft.work,stockUsed:[item]},'cvt','done');
  await saveSession(draft.id,'crv',0,done,true,false);
  assert.equal(await amount(fluid),.3);
  assert.equal(remaining({...fluid,quantity:.3}),30);
  assert.match(usedLine(item),/3.5 qt/);
});

test('Both cars shares one brake fluid balance from inventory through service',async()=>{
  const line={line:8,brand:'DEMO',sku:'SYN8',quantity:2,unit:'1 qt can',title:'Synthetic brake fluid',state:'Fluid',category:'brake-fluid',assignment:'shared'};
  assert.ok(orderLine.safeParse(line).success);
  assert.ok(!orderLine.safeParse({...line,state:'Part'}).success);
  const fluid=await saveEntry(entry.parse({...line,id:crypto.randomUUID(),vehicleId:'camry',kind:'inventory',date:'2026-12-03',
    notes:'',revision:0,vendor:'',component:'',link:'',position:'',cents:null,odometer:null,
    purchase:{order:'123456',line:8,ordered:2,scope:'vehicle',brand:'DEMO',category:'brake-fluid'}}));
  const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  try{
    const context=await serviceContext(browser,'camry','none');
    // An item changes car from its edit form: Save moves it (assign) and then saves the form.
    const own=new RegExp('/api/vehicle/camry/entries(/'+fluid.id+'/assign)?$');
    await context.route(own,async route=>{
      const request=route.request(),url=new URL(request.url()),method=request.method();
      if(method==='GET')return route.fallback();
      const handler=method==='POST'?POST:PUT;
      const response=await handler(new NextRequest(url,{method,body:request.postData(),headers:{'content-type':'application/json'}}),
        {params:Promise.resolve({path:url.pathname.slice(5).split('/')})});
      await route.fulfill({status:response.status,json:await response.json()});
    });
    const page=await context.newPage();
    page.setDefaultTimeout(15000);
    await page.goto(origin+'/?view=inventory&car=camry');
    await page.getByText(line.title).click();
    await page.getByRole('button',{name:'Edit',exact:true}).click();
    await page.getByRole('combobox',{name:'Car'}).click();
    await page.getByRole('option',{name:'Both cars'}).click();
    await page.getByRole('button',{name:'Save',exact:true}).click();
    await expect(page.getByRole('button',{name:'Save',exact:true})).toHaveCount(0);
    // The car switch in the bar: "Both cars" filters Inventory.
    await page.getByRole('button',{name:'Camry Hybrid, switch car',exact:true}).click();
    await page.getByRole('menuitem',{name:'Both cars'}).click();
    await expect(page.getByText(line.title)).toHaveCount(1);
    // Back from an unsaved edit keeps the filter and the saved item.
    await page.getByText(line.title).click();
    await page.getByRole('button',{name:'Edit',exact:true}).click();
    await page.getByRole('textbox',{name:/^Name/}).fill('Unsaved edit');
    await page.getByRole('button',{name:'Back',exact:true}).click();
    await expect(page.getByRole('button',{name:'Both cars, switch car',exact:true})).toBeVisible();
    await expect(page.getByText(line.title)).toBeVisible();
    await expect(page).toHaveURL(/view=inventory/);
    await page.getByRole('button',{name:'Both cars, switch car',exact:true}).click();
    await page.getByRole('menuitem',{name:'CR-V'}).click();
    await expect(page.getByText(line.title)).toBeVisible();
  }finally{await browser.close();}
  for(const car of ['crv','camry'] as const){
    const overview=await getOverview(car);
    const rows=preparation(car,[{procedure:catalog[car]['brake-fluid'],reason:'test',milestone:null}],overview.entries);
    assert.equal(rows.find(row=>row.key==='brake-fluid')?.onShelf?.id,fluid.id);
    const draft=await createSession(crypto.randomUUID(),car,[{id:'brake-fluid',reason:'Synthetic shared fluid',milestone:null,mode:'record'}],
      work.parse({date:'2026-12-07',odometer:car==='crv'?60500:80300,performedBy:'DIY',stage:'work'}),false);
    const item={task:'brake-fluid',key:'brake-fluid' as const,inventoryId:fluid.id,unit:fluid.unit,name:stockName(fluid),quantity:.5};
    await saveSession(draft.id,car,0,decideJob(draft,{...draft.work,stockUsed:[item]},item.task,'done'),true,false);
    assert.equal(await amount(fluid),car==='crv'?1.5:1);
  }
  const final=(await getOverview('camry')).entries.find(item=>item.id===fluid.id)!;
  assert.equal(final.quantity,1);
  await moveStock('camry',final.id,final.revision,'camry');
  assert.equal(await amount(fluid),undefined);
});
