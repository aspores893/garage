// scripts/test-db.sh setuplinks node --import tsx --test tests/setup-links.integration.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium,expect} from '@playwright/test';
import {db} from '../src/server/db';
import {createSession,getSession,getVehicle,saveSession,saveVehicle} from '../src/server/store';
import {getSetup,saveSetup} from '../src/server/setup';
import {emptyStages,makePlan} from '../src/domain/rotation';
import {work} from '../src/domain/model';
import {serviceContext,origin} from './service-context';

assert.equal(new URL(process.env.DATABASE_URL!).pathname,'/garage_setuplinks_test');
test.after(()=>db().$client.end());

test('set missing pressures from a tire inspection without losing the current wheel',async()=>{
  const id=crypto.randomUUID();
  const draft=await createSession(id,'crv',[{id:'tires',reason:'Synthetic setup link test',milestone:null}],
    work.parse({date:'2026-12-03',stage:'work',performedBy:'DIY',odometer:60100}),false);
  const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  try{
    const context=await serviceContext(browser,'crv',id);
    const page=await context.newPage();
    page.setDefaultTimeout(12000);
    await page.goto(origin+'/?car=crv&view=service&session='+id);
    const hint=page.getByRole('link',{name:'Set them up'});
    await expect(hint).toBeVisible({timeout:15000});
    await page.getByRole('spinbutton',{name:/^Inner/}).fill('8');
    await page.screenshot({path:'/tmp/garage-setup-link.png',animations:'disabled'});
    const [settings]=await Promise.all([context.waitForEvent('page'),hint.click()]);
    await expect(settings).toHaveURL(/car=crv&view=settings&job=setup-tires/);
    await expect(settings.getByLabel('Front cold pressure (psi)')).toBeInViewport({timeout:12000});
    await settings.screenshot({path:'/tmp/garage-setup-page.png',animations:'disabled'});
    await settings.getByLabel('Front cold pressure (psi)').fill('34');
    await settings.getByLabel('Rear cold pressure (psi)').fill('32');
    await settings.getByRole('button',{name:'Save vehicle setup'}).click();
    await expect(settings.getByText('Saved.',{exact:true})).toBeVisible();
    await settings.close();
    await page.bringToFront();
    await expect(page.getByRole('spinbutton',{name:/^Inner/})).toHaveValue('8');
    const target=page.getByRole('button',{name:'Cold at 34 psi'});
    await expect(target).toBeVisible();
    await expect(hint).toHaveCount(0);
    await target.click();
    await expect.poll(async()=> (await getSession(id,'crv')).work.inspectionSet?.frontPsi).toBe(34);
    const saved=await getSession(id,'crv');
    assert.equal(saved.work.inspectionSet?.rearPsi,32);
    assert.equal(saved.work.inspectionSet?.setId,draft.work.inspectionSet?.setId);
    assert.equal(Object.values(saved.work.results)[0].readings.psi,34);
    await assert.rejects(saveSession(id,'crv',saved.revision,{...saved.work,inspectionSet:{...saved.work.inspectionSet!,frontPsi:40}},false,false),/starting tire set/);
    await page.goto(origin+'/?car=camry&view=settings&job=setup-oil');
    await expect(page.getByLabel('Build month')).toBeInViewport({timeout:12000});
  }finally{await browser.close();}
});

test('the Tire wear section saves when the tires went on, then a new set',async()=>{
  await saveVehicle({...await getVehicle('crv'),odometer:60100,asOf:'2026-12-03'});
  const before=await getSetup('crv');
  const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  try{
    const context=await serviceContext(browser,'crv',crypto.randomUUID());
    const page=await context.newPage();
    page.setDefaultTimeout(12000);
    await page.goto(origin+'/?car=crv');
    const section=page.getByRole('region',{name:'Tire wear'});
    await section.getByRole('button',{name:/When were the tires installed/}).click({timeout:15000});
    const sheet=page.getByRole('dialog',{name:'Tires installed'});
    await expect(sheet.getByRole('button',{name:'Save',exact:true})).toBeDisabled();
    // The odometer and the miles on the tires are one fact: typing either fills the other.
    const on=sheet.getByLabel('Miles on these tires (mi)'),then=sheet.getByLabel('Odometer that day (mi)');
    await on.fill('20000');
    const at=Number((await then.inputValue()).replace(/\D/g,''));
    await sheet.getByLabel('Installed').fill('2024-05-10');
    await sheet.getByRole('button',{name:'Save',exact:true}).click();
    await expect(section.getByText('20,000 mi on these tires')).toBeVisible();
    await expect(section.getByText(/^New tires in \w+ 20\d\d$/)).toBeVisible();
    const saved=await getSetup('crv');
    assert.equal(saved.setup!.installedMiles,at);
    assert.equal(saved.setup!.installedDate,'2024-05-10');
    assert.equal(saved.setup!.setId,before.setup?.setId??saved.setup!.setId);
    assert.equal(saved.setup!.frontPsi,before.setup?.frontPsi??null);
    await section.getByRole('button',{name:/on these tires/}).click();
    await sheet.getByRole('button',{name:'New tires',exact:true}).click();
    await expect(sheet.getByText('The wear prediction will start over for the new tires. Past tread readings will stay in History.')).toBeVisible();
    await sheet.getByRole('button',{name:'Save new tires'}).click();
    await expect(section.getByText('0 mi on these tires')).toBeVisible();
    const fresh=await getSetup('crv');
    assert.notEqual(fresh.setup!.setId,saved.setup!.setId);
    assert.equal(fresh.setup!.installedMiles,at+20000);
    assert.equal(fresh.setup!.frontPsi,saved.setup!.frontPsi);
  }finally{await browser.close();}
});

test('pressures and the installation date preserve the active rotation but a different tire set still invalidates it',async()=>{
  const id=crypto.randomUUID();
  const draft=await createSession(id,'camry',[{id:'rotate',reason:'Synthetic rotation test',milestone:null}],
    work.parse({date:'2026-12-03',stage:'work',performedBy:'DIY',odometer:80100}),false);
  const {setup,setupRevision}=await getSetup('camry');
  assert.ok(setup);
  const rotation={plan:makePlan('camry',setup,[]),stages:emptyStages(),grounded:false,tpms:false};
  const first=await saveSession(id,'camry',draft.revision,{...draft.work,rotation},false,false);
  const pressures={...setup,frontPsi:34,rearPsi:32,pressureSource:'door-placard'};
  const {revision}=await saveSetup('camry',setupRevision,pressures);
  const next=await saveSession(id,'camry',first.revision,{...first.work,rotation:{...rotation,focus:'RF'}},false,false);
  assert.deepEqual(next.work.rotation?.plan,rotation.plan);
  const dated={...pressures,installedDate:'2024-05-10',installedMiles:60000};
  const {revision:after}=await saveSetup('camry',revision,dated);
  const kept=await saveSession(id,'camry',next.revision,{...next.work,rotation:{...rotation,focus:'LF'}},false,false);
  assert.deepEqual(kept.work.rotation?.plan,rotation.plan);
  await saveSetup('camry',after,{...dated,setId:crypto.randomUUID()});
  await assert.rejects(saveSession(id,'camry',kept.revision,{...kept.work,rotation:{...rotation,focus:'LR'}},false,false),/Tire positions changed/);
});
