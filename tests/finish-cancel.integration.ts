// scripts/test-db.sh finishui node --import tsx --test tests/finish-cancel.integration.ts
// Save and quit leaves a resumable job. Cancel is available on Garage.
// Chromium loads the UI from :8031 (dev); every API call is answered in this process against the disposable database, and
// writes are allowed only under the synthetic session. Nothing reaches the app database.
import {origin,serviceContext} from './service-context';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import test from 'node:test';
import {chromium,expect,type Browser,type Page} from '@playwright/test';
import {NextRequest} from 'next/server';
import {PUT} from '../src/app/api/[[...path]]/route';
import {db} from '../src/server/db';
import {createSession,getSession,sessionDetails,deleteDraft} from '../src/server/store';
import {checkIn} from '../src/server/planning';
import {work} from '../src/domain/model';

assert.equal(new URL(process.env.DATABASE_URL??'http://local').pathname,'/garage_finishui_test');
const evidence='evidence/ui-progress/screens';

let browser:Browser;
test.before(async()=>{
  browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  await mkdir(evidence,{recursive:true});
  await checkIn('crv',{id:crypto.randomUUID(),date:'2026-12-03',miles:60000});
  await checkIn('camry',{id:crypto.randomUUID(),date:'2026-12-03',miles:80000});
});
test.after(async()=>{await browser?.close();await db().$client.end();});

async function open(car:'crv'|'camry',id:string,colorScheme:'light'|'dark'='light'){
  const context=await serviceContext(browser,car,id,colorScheme);
  const page=await context.newPage();
  await page.goto(origin+'/?view=service&car='+car+'&session='+id);
  return page;
}
async function shot(page:Page,name:string){
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:`${evidence}/finish-cancel-${name}.png`,animations:'disabled'});
}
const plan=(car:'crv'|'camry',ids:string[],odometer:number)=>createSession(crypto.randomUUID(),car,
  ids.map(id=>({id,reason:'Synthetic finish/cancel acceptance',milestone:null})),work.parse({date:'2026-12-06',odometer,performedBy:'DIY',stage:'work'}),false);

test('Finish requires explicit job decisions and saves independent notes without requiring checks',async()=>{
  const draft=await plan('crv',['tires','wipers'],60100);
  const page=await open('crv',draft.id);
  await expect(page.getByRole('heading',{name:'Left front tire',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Save and quit',exact:true})).toBeVisible();
  await shot(page,'step-390-light');
  await page.getByRole('button',{name:'Visit steps'}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Review and finish',exact:true}).click();
  const finish=page.getByRole('button',{name:'Finish',exact:true});
  await expect(finish).toHaveCount(0);
  await shot(page,'review-390-light');
  const reviewJob=page.getByRole('button',{name:'Review job',exact:true});
  await reviewJob.click({timeout:5000});
  const dialog=page.getByRole('dialog');
  await dialog.getByLabel('Job note').fill('Synthetic tire note',{timeout:5000});
  await page.screenshot({path:'/tmp/live-job.png',animations:'disabled'});
  await dialog.getByRole('button',{name:'Defer',exact:true}).click();
  await expect(finish).toHaveCount(0);
  await reviewJob.click({timeout:5000});
  await expect(dialog.getByLabel('Job note')).toHaveValue('');
  await dialog.getByRole('button',{name:'Incomplete',exact:true}).click();
  await expect(finish).toBeEnabled();
  await page.screenshot({path:'/tmp/live-final.png',animations:'disabled'});
  await finish.click();
  await expect(page.getByRole('link',{name:'Open PDF report'})).toBeVisible({timeout:20000});
  await shot(page,'done-390-light');
  const saved=await getSession(draft.id,'crv');
  assert.equal(saved.status,'finished');
  assert.deepEqual(saved.work.jobDecisions,{tires:'deferred',wipers:'incomplete'});
  assert.deepEqual(saved.work.jobNotes,{tires:'Synthetic tire note'});
  assert.equal(saved.work.taskStates.tires,'deferred');
  assert.equal(saved.work.taskStates.wipers,'deferred');
  assert.equal((await sessionDetails(draft.id,'crv')).reports.length,1);
  await page.context().close();
});

test('Cancel goes at once with Undo; with photos it asks first and deletes them',async()=>{
  const first=await plan('camry',['wipers'],80100);
  const page=await open('camry',first.id,'dark');
  await page.getByRole('button',{name:'Save and quit',exact:true}).click();
  await page.getByRole('button',{name:'Cancel visit',exact:true}).click();
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await page.getByRole('button',{name:'Cancel visit',exact:true}).click();
  await expect.poll(async()=>getSession(first.id,'camry').then(()=>true,()=>false),{timeout:20000}).toBe(false);
  await page.context().close();

  const second=await plan('camry',['tires'],80100);
  const withPhoto=await open('camry',second.id,'dark');
  await expect(withPhoto.getByRole('heading',{name:'Left front tire',exact:true})).toBeVisible();
  await withPhoto.getByLabel('Take a service photo').setInputFiles({name:'synthetic.webp',mimeType:'image/webp',buffer:await readFile('public/guide/local-wheel/pr0001.webp')});
  await expect.poll(async()=>(await sessionDetails(second.id,'camry')).photos.length,{timeout:15000}).toBe(1);
  await withPhoto.getByRole('button',{name:'Save and quit'}).click();
  await expect(withPhoto.getByRole('button',{name:/^Resume /})).toBeVisible();
  await withPhoto.getByRole('button',{name:'Cancel visit',exact:true}).click();
  const dialog=withPhoto.getByRole('dialog');
  await expect(dialog.getByText('Any photos taken during this visit will be deleted. This cannot be undone.')).toBeVisible();
  await shot(withPhoto,'confirm-390-dark');
  await dialog.getByRole('button',{name:'Cancel visit',exact:true}).click();
  await expect.poll(async()=>getSession(second.id,'camry').then(()=>true,()=>false),{timeout:15000}).toBe(false);
  await withPhoto.context().close();
});

test('immediate quit persists the current step and a pending reading, then resumes on the same wheel',async()=>{
  const row=await plan('camry',['tires'],80200);
  const page=await open('camry',row.id);
  try{
    await page.getByRole('button',{name:/^Next: Right front/i}).click({timeout:12000});
    await expect(page.getByRole('heading',{name:'Right front tire',exact:true})).toBeVisible();
    await expect(page.getByRole('button',{name:'Cancel visit',exact:true})).toHaveCount(0);
    await page.getByLabel('Cold pressure, psi',{exact:true}).fill('31');
    await page.getByRole('button',{name:'Save and quit'}).click();
    const resume=page.getByRole('button',{name:/^Resume /});
    await expect(resume).toBeVisible();
    await expect(page.getByRole('button',{name:'Cancel visit',exact:true})).toBeVisible();
    const saved=await getSession(row.id,'camry');
    assert.equal(saved.status,'draft');
    assert.equal(saved.work.cursor,1);
    assert.ok(Object.values(saved.work.results).some(item=>item.readings.psi===31));
    await resume.click();
    await expect(page.getByRole('heading',{name:'Right front tire',exact:true})).toBeVisible();
    await expect(page.getByLabel('Cold pressure, psi',{exact:true})).toHaveValue('31');
    await page.waitForTimeout(500);
    await page.screenshot({path:'/tmp/garage-save-quit.png'});
  }finally{await page.context().close();await deleteDraft(row.id,'camry');}
});

test('job note survives changes of outcome and Finish refuses an unreviewed request',async()=>{
  const draft=await plan('crv',['oil-filter'],60200);
  const path='/api/vehicle/crv/sessions/'+draft.id;
  const withoutDecision=await PUT(new NextRequest(origin+path,{method:'PUT',headers:{'content-type':'application/json'},
    body:JSON.stringify({revision:draft.revision,finish:true,work:{...draft.work,taskStates:{'oil-filter':'done'}}})}),
    {params:Promise.resolve({path:path.slice(5).split('/')})});
  assert.equal(withoutDecision.status,400);
  const page=await open('crv',draft.id,'dark');
  page.setDefaultTimeout(8000);
  await page.getByRole('button',{name:'Visit steps'}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Review and finish'}).click();
  await page.getByRole('button',{name:'Review job',exact:true}).click();
  const dialog=page.getByRole('dialog');
  await dialog.getByLabel('Job note').fill('Synthetic oil note');
  await dialog.getByRole('button',{name:'Skip job'}).click();
  await page.getByRole('button',{name:/Oil change.*Skipped/i}).click();
  await expect(dialog.getByLabel('Job note')).toHaveValue('Synthetic oil note');
  await expect(dialog.getByRole('checkbox',{checked:true})).toHaveCount(0);
  await page.screenshot({path:'/tmp/oil-live.png',animations:'disabled'});
  await dialog.getByRole('button',{name:/^Mark .+ complete$/}).click();
  await page.getByRole('button',{name:'Finish',exact:true}).click();
  await expect(page.getByRole('link',{name:'Open PDF report'})).toBeVisible({timeout:20000});
  const saved=await getSession(draft.id,'crv');
  assert.equal(saved.work.jobDecisions?.['oil-filter'],'done');
  assert.equal(saved.work.jobNotes?.['oil-filter'],'Synthetic oil note');
  assert.equal(saved.work.taskEvidence['oil-filter'],'recorded');
  await page.context().close();
});

test('guided rotation requires separate confirmations and preserves partial torque',async()=>{
  const draft=await createSession(crypto.randomUUID(),'camry',[{id:'rotate',reason:'Synthetic rotation',milestone:null}],
    work.parse({plan:2,date:'2026-12-06',odometer:80300,performedBy:'DIY',stage:'work'}),false);
  const path='/api/vehicle/camry/sessions/'+draft.id;
  const response=await PUT(new NextRequest(origin+path,{method:'PUT',headers:{'content-type':'application/json'},
    body:JSON.stringify({revision:draft.revision,finish:true,work:{...draft.work,taskStates:{rotate:'done'},jobDecisions:{rotate:'done'}}})}),
    {params:Promise.resolve({path:path.slice(5).split('/')})});
  assert.equal(response.status,400);
  const page=await open('camry',draft.id,'dark');
  page.setDefaultTimeout(8000);
  const tap=async(name:RegExp)=>page.getByRole('button',{name}).click();
  const saved=async()=> (await getSession(draft.id,'camry')).work.rotation;
  try{
    for(const n of [1,2,3]){
      await expect(page.getByText(n+' of 8',{exact:true})).toBeVisible({timeout:15000});
      await tap(/^Next:/);
    }
    await tap(/^Confirm all four wheels removed$/);
    await tap(/^Confirm all four wheels installed$/);
    await tap(/^Confirm car lowered$/);
    await expect.poll(async()=> (await saved())?.grounded).toBe(true);
    assert.deepEqual(Object.values((await saved())!.stages),[3,3,3,3]);
    for(const name of ['left front','right front','left rear'])await tap(new RegExp('^Confirm torque, '+name+'$'));
    await expect(page.getByRole('button',{name:'Confirm right rear wheel torqued'})).toBeVisible();
    await page.screenshot({path:'/tmp/garage-torque.png',animations:'disabled'});
    await tap(/^Previous step$/);
    await tap(/^Next:/);
    await tap(/^Visit steps$/);
    await page.getByRole('dialog').getByRole('button',{name:/Set pressures/}).click();
    await tap(/^Review$/);
    await expect(page.getByRole('button',{name:/^Mark .+ complete$/})).toHaveCount(0);
    assert.equal((await saved())?.stages.RF,3);
    await tap(/^Resume job$/);
    await expect(page.getByRole('button',{name:'Confirm right rear wheel torqued'})).toBeVisible();
    await tap(/^Left front, Torqued$/);
    await tap(/^Undo$/);
    await expect(page.getByRole('button',{name:'Confirm 2 remaining wheels torqued'})).toBeVisible();
    await tap(/^Confirm torque, left front$/);
    await tap(/^Confirm right rear wheel torqued$/);
    await tap(/^Confirm TPWS initialization started$/);
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect.poll(async()=> (await saved())?.tpms).toBe(true);
    await tap(/^Mark .+ complete$/);
    await expect(page.getByRole('button',{name:'Finish',exact:true})).toBeVisible();
    await tap(/^Finish$/);
    await expect.poll(async()=> (await getSession(draft.id,'camry')).status,{timeout:15000}).toBe('finished');
  }finally{await page.context().close();}
});

test('oil and filter visit resumes the paused step, keeps notes and permits corrections',async()=>{
  const draft=await createSession(crypto.randomUUID(),'crv',['oil-filter','engine-filter'].map(id=>({id,reason:'Synthetic job switch',milestone:null})),
    work.parse({plan:2,date:'2026-12-06',odometer:60400,performedBy:'DIY',stage:'work'}),false);
  const page=await open('crv',draft.id);
  page.setDefaultTimeout(9000);
  const tap=async(name:RegExp)=>page.getByRole('button',{name}).click();
  const dialog=page.getByRole('dialog');
  try{
    await tap(/^Next:/);
    await tap(/^Next:/);
    await expect(page.getByRole('heading',{name:'Drain the oil'})).toBeVisible();
    await page.getByRole('checkbox').first().click();
    await tap(/^Visit steps$/);
    await dialog.getByRole('button',{name:/Fit the new engine air filter/}).click();
    await tap(/^Review$/);
    await dialog.getByLabel('Job note').fill('Synthetic filter');
    await tap(/^Go to oil change$/);
    await expect(page.getByRole('heading',{name:'Drain the oil'})).toBeVisible();
    await expect(page.getByRole('checkbox').first()).toBeChecked();
    await tap(/^Visit steps$/);
    await dialog.getByRole('button',{name:/Change the oil filter and refit the drain bolt/}).click();
    await expect(page.getByRole('heading',{name:'Change the oil filter and refit the drain bolt'})).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(400);
    await page.screenshot({path:'/tmp/garage-oil.png',animations:'disabled'});
    await page.emulateMedia({colorScheme:'dark'});
    await page.waitForTimeout(500);
    await page.screenshot({path:'/tmp/garage-oil-dark.png',animations:'disabled'});
    await page.emulateMedia({colorScheme:'light'});
    await page.addStyleTag({content:'body * {font-size: 120% !important} body * * {font-size: 20px !important}'});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.screenshot({path:'/tmp/garage-oil-large.png',animations:'disabled'});
    await page.reload();
    await expect(page.getByRole('heading',{name:'Change the oil filter and refit the drain bolt'})).toBeVisible();
    await tap(/^Visit steps$/);
    await dialog.getByRole('button',{name:/Read the dipstick/}).click();
    await tap(/^Review$/);
    await dialog.getByLabel('Job note').fill('Synthetic oil');
    await tap(/^Mark .+ complete$/);
    await expect(page.getByRole('heading',{name:/Remove the engine air filter/})).toBeVisible();
    await tap(/^Next:/);
    await tap(/^Review$/);
    await expect(dialog.getByLabel('Job note')).toHaveValue('Synthetic filter');
    await tap(/^Incomplete$/);
    await tap(/^Finish$/);
    await expect(page.getByRole('link',{name:'Open PDF report'})).toBeVisible({timeout:20000});
    const {csv}=await import('../src/server/csv');
    const history=await (await csv('crv','history')).text();
    assert.match(history,/Synthetic filter/);
    assert.match(history,/Synthetic oil/);
    const saved=await getSession(draft.id,'crv');
    assert.deepEqual(saved.work.jobDecisions,{'oil-filter':'done','engine-filter':'incomplete'});
    const [previous]=(await sessionDetails(draft.id,'crv')).reports;
    await tap(/^More actions$/);
    await page.getByRole('menuitem',{name:'Edit service record'}).click();
    await tap(/^Visit steps$/);
    await dialog.getByRole('button',{name:/Change the oil filter and refit the drain bolt/}).click();
    await expect(page.getByRole('heading',{name:'Change the oil filter and refit the drain bolt'})).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({path:'/tmp/garage-reopen.png',animations:'disabled'});
    await expect(page.getByRole('button',{name:'Visit steps'})).toBeVisible();
    await tap(/^Review changes$/);
    await tap(/^Oil change.*Complete/i);
    await dialog.getByLabel('Job note').fill('Corrected oil');
    await dialog.getByRole('button',{name:'Close review'}).click();
    await tap(/^Save changes$/);
    await expect.poll(async()=> (await sessionDetails(draft.id,'crv')).reports.map(item=>item.revision)).toEqual([previous.revision+1]);
    await expect.poll(async()=> (await getSession(draft.id,'crv')).work.jobNotes).toEqual({'oil-filter':'Corrected oil','engine-filter':'Synthetic filter'});
  }finally{await page.context().close();}
});

test('coolant checklist stays in place through capture, folding and reopening',async()=>{
  const draft=await plan('crv',['coolant-drain-fill'],60500);
  const page=await open('crv',draft.id,'dark');
  page.setDefaultTimeout(8000);
  try{
    await page.setViewportSize({width:340,height:790});
    // Fluid jobs start by raising the car (owner, 2026-12-19).
    await expect(page.getByRole('heading',{name:'Raise the car'})).toBeVisible();
    await page.getByRole('button',{name:'Next: Drain the radiator'}).click();
    const heading=page.getByRole('heading',{name:'Drain the radiator'});
    await expect(heading).toBeVisible();
    const row=page.locator('li button[aria-expanded]').last();
    await row.click();
    await expect(row).toHaveAttribute('aria-expanded','true');
    await page.getByRole('checkbox').first().click();
    await row.scrollIntoViewIfNeeded();
    await page.getByLabel('Take a service photo').setInputFiles({name:'synthetic.webp',mimeType:'image/webp',buffer:await readFile('public/guide/local-wheel/pr0001.webp')});
    await expect(page.getByLabel('Take a service photo')).toHaveAccessibleDescription('1 saved photo',{timeout:15000});
    await expect(row).toHaveAttribute('aria-expanded','true');
    await page.screenshot({path:'/tmp/garage-coolant.png',animations:'disabled'});
    await page.reload();
    await expect(row).toHaveAttribute('aria-expanded','true');
    await expect(page.getByRole('checkbox').first()).toBeChecked();
    await row.click();
    await expect(row).toHaveAttribute('aria-expanded','false');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }finally{await page.context().close();}
});

test('a shared dipstick screen ends both jobs without deciding either',async()=>{
  const draft=await createSession(crypto.randomUUID(),'camry',['oil-filter','fluids'].map(id=>({id,reason:'Synthetic merged checks',milestone:null})),
    work.parse({plan:2,date:'2026-12-08',odometer:80400,performedBy:'DIY',stage:'work'}),false);
  const page=await open('camry',draft.id,'dark');
  page.setDefaultTimeout(8000);
  const dialog=page.getByRole('dialog');
  const tap=(name:RegExp)=>page.getByRole('button',{name}).click();
  try{
    await tap(/^Visit steps$/);
    await dialog.getByRole('button',{name:/Read the dipstick/i}).click();
    await tap(/^Review$/);
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Job note')).toHaveValue('');
    await dialog.getByRole('button',{name:'Close review'}).click();
    await expect(page.getByRole('button',{name:'Finish',exact:true})).toHaveCount(0);
    await expect(page.getByRole('heading',{name:'Read the dipstick'})).toBeVisible();
    await tap(/^Review$/);
    await expect(dialog).toBeVisible();
    await page.locator('.MuiDialog-container').click({position:{x:6,y:12}});
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading',{name:'Read the dipstick'})).toBeVisible();
    await tap(/^Review$/);
    await dialog.getByLabel('Job note').fill('Shared check');
    await dialog.getByRole('button',{name:/^Mark .+ complete$/}).click();
    await expect(dialog.getByLabel('Job note')).toHaveValue('');
    await dialog.getByRole('button',{name:'Incomplete'}).click();
    await expect(page.getByRole('button',{name:'Finish',exact:true})).toBeVisible();
    await expect.poll(async()=> (await getSession(draft.id,'camry')).work.jobDecisions).toEqual({'oil-filter':'done',fluids:'incomplete'});
  }finally{await page.context().close();}
});
