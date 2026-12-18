// scripts/test-db.sh runorder node --import tsx --test tests/run-order.integration.ts
// Lift once per service (owner, 2026-12-07; mockups r2 02 and 03): one raise and one lower for a multi-job service, the car's
// state under the service title, the job above the step title, and the steps sheet grouped by the car's state.
// Chromium loads the UI from :8030; every API call is answered in this process against the disposable database, and
// writes are allowed only under the synthetic session. Nothing reaches the app database.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import test from 'node:test';
import {chromium,expect,type Browser,type Page} from '@playwright/test';
import {NextRequest} from 'next/server';
import {GET,POST,PUT,PATCH,DELETE} from '../src/app/api/[[...path]]/route';
import {sql} from 'drizzle-orm';
import {db} from '../src/server/db';
import {createSession,deleteDraft,getSession} from '../src/server/store';
import {checkIn} from '../src/server/planning';
import {work,type VehicleId} from '../src/domain/model';
import {journeySteps} from '../src/ui/journey-steps';

assert.equal(new URL(process.env.DATABASE_URL??'http://local').pathname,'/garage_runorder_test');
const origin='http://127.0.0.1:8030';
const evidence='evidence/ui-progress/screens';
const handlers={GET,POST,PUT,PATCH,DELETE} as const;
let browser:Browser;
test.before(async()=>{
  browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  await mkdir(evidence,{recursive:true});
  await checkIn('crv',{id:crypto.randomUUID(),date:'2026-12-03',miles:60000});
  await checkIn('camry',{id:crypto.randomUUID(),date:'2026-12-03',miles:80000});
});
test.after(async()=>{await browser?.close();await db().$client.end();});

async function open(car:VehicleId,id:string,colorScheme:'light'|'dark'='light'){
  const context=await browser.newContext({viewport:{width:390,height:844},colorScheme,serviceWorkers:'block'});
  const own='/api/vehicle/'+car+'/sessions/'+id;
  await context.route('**/api/**',async route=>{
    const request=route.request(),url=new URL(request.url()),method=request.method() as keyof typeof handlers;
    if(method!=='GET'&&!url.pathname.startsWith(own))return route.abort();
    const raw=method==='GET'?null:request.postDataBuffer();
    const body=raw?new Uint8Array(raw):undefined;
    const response=await handlers[method](new NextRequest(url,{method,body,headers:{'content-type':request.headers()['content-type']??'application/json'}}),
      {params:Promise.resolve({path:url.pathname.slice(5).split('/')})});
    await route.fulfill({status:response.status,contentType:response.headers.get('content-type')??'application/json',body:Buffer.from(await response.arrayBuffer())});
  });
  const page=await context.newPage();
  await page.goto(origin+'/?view=service&car='+car+'&session='+id);
  return page;
}
async function shot(page:Page,name:string){
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:`${evidence}/run-order-${name}.png`,animations:'disabled'});
}
/** A synthetic draft opened at the merged raise screen. */
async function atRaise(car:VehicleId,ids:string[],odometer:number,code=''){
  const id=crypto.randomUUID();
  const draft=await createSession(id,car,ids.map(task=>({id:task,reason:'Synthetic lift-once acceptance',milestone:null})),
    work.parse({date:'2026-12-08',odometer,performedBy:'DIY',stage:'work',code}),false);
  const cursor=journeySteps(draft).findIndex(row=>row.covers?.length);
  assert.ok(cursor>=0);
  await db().execute(sql`update service_sessions set work=jsonb_set(work,'{cursor}',${String(cursor)}::jsonb) where id=${id}`);
  return {id,cursor,run:journeySteps(draft)};
}

test('CR-V oil and rotation: one raise, the car state in the bar, the job above the title, steps grouped by the car',async()=>{
  const {id,run,cursor}=await atRaise('crv',['oil-filter','rotate','tires','reset'],60100,'B1');
  const page=await open('crv',id);
  await expect(page.getByRole('heading',{level:1,name:run[cursor].step.label})).toBeVisible();
  await expect(page.getByText('Car on ground',{exact:true})).toBeVisible();
  await expect(page.getByText(/^Rotate tires\s*\d+ of \d+$/)).toBeVisible();
  await expect(page.getByText('Warm up and switch fully off')).toBeVisible();
  await shot(page,'raise-390-light');
  await page.getByRole('button',{name:'Service steps'}).click();
  const sheet=page.getByRole('dialog');
  for(const name of ['Car on ground','Car raised','Car lowered'])await expect(sheet.getByRole('heading',{name,exact:true})).toBeVisible();
  await expect(sheet.getByText('Check the level',{exact:true})).toBeVisible();
  await shot(page,'sheet-390-light');
  await page.context().close();
  await deleteDraft(id,'crv');
});

test('Skip job keeps the shared raise and lower available to the remaining job',async()=>{
  const {id,run,cursor}=await atRaise('crv',['oil-filter','brake-fluid'],60100);
  assert.equal(run[cursor].procedure.id,'brake-fluid');
  const page=await open('crv',id,'dark');
  await page.getByRole('button',{name:'Skip job',exact:true}).click();
  const confirmation=page.getByRole('dialog',{name:'Skip this job?'});
  await confirmation.getByLabel('Reason (optional)').fill('Synthetic skip');
  await confirmation.getByRole('button',{name:'Skip job',exact:true}).click();
  await expect(confirmation).toHaveCount(0);
  await expect(page.getByRole('heading',{level:1,name:run[cursor].step.label})).toBeVisible();
  await page.getByRole('button',{name:/^Next:/}).click();
  await expect.poll(async()=>(await getSession(id,'crv')).work.results[run[cursor].key]?.done).toBe(true);
  const raised=await getSession(id,'crv');
  assert.equal(raised.work.taskStates['brake-fluid'],'deferred');
  assert.equal(raised.work.reasons['brake-fluid'],'Synthetic skip');
  assert.equal(raised.work.results[run[cursor].covers![0].key].done,true);

  const lower=run.findIndex(row=>row.step.id==='lower-car'&&row.procedure.id==='brake-fluid');
  assert.ok(lower>cursor+1);
  await db().execute(sql`update service_sessions set work=jsonb_set(work,'{cursor}',${String(lower-1)}::jsonb) where id=${id}`);
  await page.reload();
  await page.getByRole('button',{name:'Next: Lower the car'}).click();
  await expect(page.getByRole('heading',{name:'Lower the car',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Next: Check the level'}).click();
  await expect.poll(async()=>(await getSession(id,'crv')).work.cursor).toBe(lower+1);
  const lowered=await getSession(id,'crv');
  assert.equal(lowered.work.taskStates['brake-fluid'],'deferred');
  assert.equal(lowered.work.results[run[lower].key].done,true);

  await page.getByRole('button',{name:'Service steps'}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Pause',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Garage',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:/^Resume /})).toBeVisible();
  await shot(page,'paused-390-dark');
  await page.context().close();
  await deleteDraft(id,'crv');
});

test('Camry coolant and inverter: saving the merged raise also saves the inverter raise; the inverter fill follows the lower',async()=>{
  const {id,run,cursor}=await atRaise('camry',['engine-coolant','inverter'],80100);
  const page=await open('camry',id,'dark');
  await expect(page.getByRole('heading',{level:1,name:run[cursor].step.label})).toBeVisible();
  await expect(page.getByText('Take off the inverter reservoir cap')).toBeVisible();
  await shot(page,'raise-390-dark');
  await page.getByRole('button',{name:/^Next:/}).click();
  await expect(page.getByRole('heading',{level:1,name:run[cursor+1].step.label})).toBeVisible();
  await expect.poll(async()=>(await getSession(id,'camry')).work.results['inverter/raise-support/Vehicle']?.done,{timeout:10000}).toBe(true);
  const saved=await getSession(id,'camry');
  assert.equal(saved.work.results['engine-coolant/raise-support/Vehicle']?.done,true);
  const fill=run.findIndex(row=>row.procedure.id==='inverter'&&row.split==='ground');
  assert.ok(fill>run.findIndex(row=>row.procedure.id==='engine-coolant'&&row.step.id==='fill'));
  await page.context().close();
});
