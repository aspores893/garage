// scripts/test-db.sh checkin node --import tsx --test tests/check-in-sheet.integration.ts
// Odometer and Minder sheet (mockup r2 01): the Minder code is tapped as chips, oil life sits beside the odometer, and an
// optional photo of the display is saved with the reading. Chromium loads the UI from :8031 (dev); every API call is answered in
// this process against the disposable database, and only check-ins may write. Nothing reaches the app database.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import test from 'node:test';
import sharp from 'sharp';
import {chromium,expect,type Browser,type Page} from '@playwright/test';
import {NextRequest} from 'next/server';
import {eq} from 'drizzle-orm';
import {GET,POST,PUT,PATCH,DELETE} from '../src/app/api/[[...path]]/route';
import {db} from '../src/server/db';
import {minderObservations,odometerReadings,readingMedia} from '../src/server/schema';
import {checkIn} from '../src/server/planning';
import type {VehicleId} from '../src/domain/model';

assert.equal(new URL(process.env.DATABASE_URL??'http://local').pathname,'/garage_checkin_test');
const origin=process.env.GARAGE_UI??'http://127.0.0.1:8031';
const evidence='evidence/ui-progress/screens';
const handlers={GET,POST,PUT,PATCH,DELETE} as const;
let browser:Browser;
test.before(async()=>{
  browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  await mkdir(evidence,{recursive:true});
  await checkIn('crv',{id:crypto.randomUUID(),date:'2026-12-03',miles:51000});
  await checkIn('camry',{id:crypto.randomUUID(),date:'2026-12-03',miles:80000});
});
test.after(async()=>{await browser?.close();await db().$client.end();});

async function open(car:VehicleId,colorScheme:'light'|'dark'='light'){
  const context=await browser.newContext({viewport:{width:390,height:844},colorScheme,serviceWorkers:'block'});
  await context.route('**/api/**',async route=>{
    const request=route.request(),url=new URL(request.url()),method=request.method() as keyof typeof handlers;
    if(method!=='GET'&&!url.pathname.startsWith('/api/vehicle/'+car+'/check-in'))return route.abort();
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
  await page.screenshot({path:`${evidence}/check-in-${name}.png`,animations:'disabled'});
}

test('CR-V: tap B and 1, oil life beside the odometer, a photo of the display saved with the reading',async()=>{
  const page=await open('crv');
  await page.getByRole('button',{name:/^51,000 mi/}).click();
  const sheet=page.getByRole('dialog');
  await expect(sheet.getByRole('heading',{name:'Odometer and Minder'})).toBeVisible();
  await expect(sheet.getByText('Last 51,000 mi, Dec 3')).toBeVisible();
  await sheet.getByLabel('Odometer (mi)').fill('53412');
  await expect(sheet.getByLabel('Odometer (mi)')).toHaveValue('53,412');
  await sheet.getByLabel('Oil life (%)').fill('15');
  await sheet.getByRole('checkbox',{name:/^B/}).click();
  await sheet.getByRole('checkbox',{name:/^1/}).click();
  await expect(sheet.getByText('B1',{exact:true})).toBeVisible();
  // Tapping A after B switches the letter; tapping it again clears it.
  await sheet.getByRole('checkbox',{name:/^A/}).click();
  await expect(sheet.getByText('A1',{exact:true})).toBeVisible();
  await sheet.getByRole('checkbox',{name:/^B/}).click();
  const jpeg=await sharp({create:{width:640,height:480,channels:3,background:{r:30,g:40,b:50}}}).jpeg().toBuffer();
  await sheet.getByLabel('Photo of the display').setInputFiles({name:'display.jpg',mimeType:'image/jpeg',buffer:jpeg});
  await shot(page,'crv-390-light');
  await sheet.getByRole('button',{name:'Save',exact:true}).click();
  await expect(sheet).toBeHidden({timeout:15000});
  const [minder]=await db().select().from(minderObservations).where(eq(minderObservations.miles,53412));
  assert.equal(minder.rawCode,'B1');
  assert.equal(minder.oilLifePct,15);
  const [reading]=await db().select().from(odometerReadings).where(eq(odometerReadings.miles,53412));
  const photos=await db().select().from(readingMedia).where(eq(readingMedia.readingId,reading.id));
  assert.equal(photos.length,1);
  await expect(page.getByRole('link',{name:'Photo of the display'})).toBeVisible();
  await shot(page,'crv-home-390-light');
  await page.context().close();
});

test('Camry: the odometer alone',async()=>{
  const page=await open('camry','dark');
  await page.getByRole('button',{name:/^80,000 mi/}).click();
  const sheet=page.getByRole('dialog');
  await expect(sheet.getByRole('heading',{name:'Odometer',exact:true})).toBeVisible();
  await expect(sheet.getByText('Minder code')).toHaveCount(0);
  await sheet.getByLabel('Odometer (mi)').fill('80250');
  await shot(page,'camry-390-dark');
  await page.context().close();
});

test('Home and Plan: a photo of the display opens the check-in with the mileage read from it',async()=>{
  const page=await open('camry');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="400"><rect width="1000" height="400" fill="#fff"/><text x="120" y="240" font-family="DejaVu Sans, sans-serif" font-size="110" fill="#000">ODO 80312 mi</text></svg>';
  const file={name:'display.jpg',mimeType:'image/jpeg',buffer:await sharp(Buffer.from(svg)).jpeg().toBuffer()};
  const sheet=page.getByRole('dialog');
  await page.getByLabel('Take a photo of the display').setInputFiles(file);
  await expect(sheet.getByRole('heading',{name:'Odometer',exact:true})).toBeVisible();
  await expect(sheet.getByText('Check the mileage before saving.')).toBeVisible({timeout:25000});
  await expect(sheet.getByLabel('Odometer (mi)')).toHaveValue('80,312');
  await shot(page,'camry-photo-390-light');
  await page.goto(origin+'/?car=camry&view=service');
  await page.getByLabel('Take a photo of the display').setInputFiles(file);
  await expect(sheet.getByLabel('Odometer (mi)')).toHaveValue('80,312',{timeout:25000});
  await sheet.getByRole('button',{name:'Save',exact:true}).click();
  await expect(sheet).toBeHidden({timeout:15000});
  const [reading]=await db().select().from(odometerReadings).where(eq(odometerReadings.miles,80312));
  assert.equal((await db().select().from(readingMedia).where(eq(readingMedia.readingId,reading.id))).length,1);
  await expect(page.getByText(/Last: 80,312 mi/)).toBeVisible();
  await shot(page,'camry-plan-390-light');
  await page.context().close();
});
