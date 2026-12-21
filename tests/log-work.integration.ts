// scripts/test-db.sh logwork node --import tsx --test tests/log-work.integration.ts
// Log work (mockup r2 10): a sheet over Home with what is due as checklist rows, Other work for the rest, the date (Today),
// the odometer with the last reading, Photo and Note, and Save naming the count. Chromium loads the UI from :8031 (dev);
// every API call is answered in this process against the disposable database, and only new records may write.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import test from 'node:test';
import sharp from 'sharp';
import {chromium,expect,type Browser,type Page} from '@playwright/test';
import {NextRequest} from 'next/server';
import {eq} from 'drizzle-orm';
import {GET,POST,PUT,PATCH,DELETE} from '../src/app/api/[[...path]]/route';
import {db} from '../src/server/db';
import {media,sessions} from '../src/server/schema';
import {checkIn} from '../src/server/planning';
import type {VehicleId} from '../src/domain/model';

assert.equal(new URL(process.env.DATABASE_URL??'http://local').pathname,'/garage_logwork_test');
const origin=process.env.GARAGE_UI??'http://127.0.0.1:8031';
const evidence='evidence/ui-progress/screens';
const handlers={GET,POST,PUT,PATCH,DELETE} as const;
let browser:Browser;
test.before(async()=>{
  browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  await mkdir(evidence,{recursive:true});
  await checkIn('camry',{id:crypto.randomUUID(),date:'2026-12-06',miles:80020});
  await checkIn('crv',{id:crypto.randomUUID(),date:'2026-12-06',miles:60100,minder:{rawCode:'B1',oilLifePct:15}});
});
test.after(async()=>{await browser?.close();await db().$client.end();});

async function open(car:VehicleId,colorScheme:'light'|'dark'='light'){
  const context=await browser.newContext({viewport:{width:390,height:844},colorScheme,serviceWorkers:'block'});
  await context.route('**/api/**',async route=>{
    const request=route.request(),url=new URL(request.url()),method=request.method() as keyof typeof handlers;
    if(method!=='GET'&&!(method==='POST'&&url.pathname.startsWith('/api/vehicle/'+car+'/sessions')))return route.abort();
    const raw=method==='GET'?null:request.postDataBuffer();
    const body=raw?new Uint8Array(raw):undefined;
    const response=await handlers[method](new NextRequest(url,{method,body,headers:{'content-type':request.headers()['content-type']??'application/json'}}),
      {params:Promise.resolve({path:url.pathname.slice(5).split('/')})});
    await route.fulfill({status:response.status,contentType:response.headers.get('content-type')??'application/json',body:Buffer.from(await response.arrayBuffer())});
  });
  const page=await context.newPage();
  await page.goto(origin+'/?car='+car);
  return page;
}
async function shot(page:Page,name:string){
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:`${evidence}/log-work-${name}.png`,animations:'disabled'});
}

test('Camry: check two due rows, odometer, a photo and a note, Save 2 tasks',async()=>{
  const page=await open('camry');
  await page.getByRole('button',{name:'Log work',exact:true}).click();
  const sheet=page.getByRole('dialog');
  await expect(sheet.getByRole('heading',{name:'Log work'})).toBeVisible();
  await expect(sheet.getByText('Today',{exact:true})).toBeVisible();
  await expect(sheet.getByText('Last 80,020 mi, Dec 6')).toBeVisible();
  const rows=sheet.getByRole('checkbox');
  assert.ok(await rows.count()>=2);
  const first=(await rows.nth(0).innerText()).trim(),second=(await rows.nth(1).innerText()).trim();
  await rows.nth(0).click();
  await rows.nth(1).click();
  await sheet.getByLabel('Odometer (mi)').fill('80250');
  await shot(page,'camry-390-light');
  const jpeg=await sharp({create:{width:640,height:480,channels:3,background:{r:90,g:80,b:70}}}).jpeg().toBuffer();
  await sheet.getByLabel('Photo',{exact:true}).setInputFiles({name:'filter.jpg',mimeType:'image/jpeg',buffer:jpeg});
  await sheet.getByRole('button',{name:'Note',exact:true}).click();
  await sheet.getByLabel('Note',{exact:true}).fill('Synthetic Log work acceptance');
  await shot(page,'camry-filled-390-light');
  await sheet.getByRole('button',{name:'Save 2 tasks'}).click();
  await expect(sheet).toBeHidden({timeout:15000});
  const saved=(await db().select().from(sessions).where(eq(sessions.vehicleId,'camry'))).find(row=>row.work.notes==='Synthetic Log work acceptance');
  assert.ok(saved);
  assert.equal(saved.status,'finished');
  assert.equal(saved.work.odometer,80250);
  assert.equal(saved.work.performedBy,'DIY');
  assert.deepEqual(saved.tasks.map(task=>task.procedure.title).sort(),[first,second].sort());
  assert.equal((await db().select().from(media).where(eq(media.sessionId,saved.id))).length,1);
  await page.context().close();
});

// The Me / Shop choice and the shop name were removed: no shop options for new work (owner decision).
test('CR-V: Other work shows the rest and search; no shop choice',async()=>{
  const page=await open('crv','dark');
  await page.getByRole('button',{name:'Log work',exact:true}).click();
  const sheet=page.getByRole('dialog');
  await shot(page,'crv-390-dark');
  await sheet.getByRole('button',{name:/^Other work/}).click();
  await expect(sheet.getByLabel('Find other work')).toBeVisible();
  await expect(sheet.getByRole('button',{name:'Shop',exact:true})).toHaveCount(0);
  await expect(sheet.getByLabel('Shop name')).toHaveCount(0);
  await page.context().close();
});
