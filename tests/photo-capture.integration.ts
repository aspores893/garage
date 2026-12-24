// scripts/test-db.sh capture node --import tsx --test tests/photo-capture.integration.ts
// Slice 8 rendered acceptance. Chromium loads the UI from :8031 (dev), but every API call is answered in this process against
// the disposable database, and writes are limited to the synthetic session or the disposable vehicle settings. Nothing reaches the app database.
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import test from 'node:test';
import {chromium,expect,type Browser,type Page} from '@playwright/test';
import {NextRequest} from 'next/server';
import {GET,POST,PUT,PATCH,DELETE} from '../src/app/api/[[...path]]/route';
import {db} from '../src/server/db';
import {createSession,deleteDraft,sessionDetails} from '../src/server/store';
import {checkIn} from '../src/server/planning';
import {work,resultKey} from '../src/domain/model';
import {tireStep} from '../src/domain/tire-inspection';

assert.equal(new URL(process.env.DATABASE_URL??'http://local').pathname,'/garage_capture_test');
const origin=process.env.GARAGE_UI??'http://127.0.0.1:8031';
let car:'crv'|'camry'='crv';
const evidence='/tmp/garage-photo-review';
const handlers={GET,POST,PUT,PATCH,DELETE} as const;
let browser:Browser;
test.before(async()=>{
  browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  await mkdir(evidence,{recursive:true});
  await checkIn('crv',{id:crypto.randomUUID(),date:'2026-12-03',miles:60000});
  await checkIn('camry',{id:crypto.randomUUID(),date:'2026-12-03',miles:80000});
});
test.after(async()=>{await browser?.close();await db().$client.end();});

async function open(id:string,colorScheme:'light'|'dark'='light'){
  const context=await browser.newContext({viewport:{width:390,height:844},colorScheme,serviceWorkers:'block'});
  const own='/api/vehicle/'+car+(id==='settings'?'/setup':'/sessions/'+id);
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
  await page.goto(origin+(id==='settings'?'/?view=settings&car='+car:'/?view=service&car='+car+'&session='+id));
  return page;
}
const photos=async(id:string)=>(await sessionDetails(id,car)).photos.filter(item=>item.kind==='photo');
async function shot(page:Page,name:string){
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:`${evidence}/slice8-${name}.png`,animations:'disabled'});
}

async function configurePressure(){
  const page=await open('settings');
  try{
    await page.getByRole('button',{name:/Tires and wheels/}).click({timeout:10000});
    await page.getByLabel('Front cold pressure (psi)').fill('34',{timeout:5000});
    await page.getByLabel('Rear cold pressure (psi)').fill('32',{timeout:5000});
    await shot(page,'settings-pressure');
    await page.getByRole('button',{name:'Save vehicle setup'}).click();
    await expect(page.getByText('Saved.',{exact:true})).toBeVisible();
  }finally{await page.context().close();}
}

test('configure pressure in Settings, confirm the target during service and resume the selected job',async()=>{
  await configurePressure();
  const draft=await createSession(crypto.randomUUID(),car,['tires','coolant-drain-fill','rotate','reset'].map(id=>({id,reason:'Synthetic pressure check',milestone:null})),
    work.parse({date:'2026-12-06',odometer:60100,performedBy:'DIY',stage:'work'}),false);
  const page=await open(draft.id);
  try{
    const cold=page.getByLabel('Cold pressure, psi',{exact:true}),after=page.getByLabel('Pressure after adjusting, psi',{exact:true});
    await expect(cold).toHaveValue('');
    await expect(after).toHaveCount(0);
    await expect(page.getByRole('button',{name:'Add placard pressure'})).toHaveCount(0);
    await expect(page.getByRole('button',{name:'Cold at 34 psi'})).toBeVisible();
    await expect(cold).toHaveValue('');
    await shot(page,'pressure-empty');
    await page.getByRole('button',{name:'Cold at 34 psi'}).click();
    await expect(cold).toHaveValue('34');
    await expect(after).toHaveCount(0);
    await cold.fill('30');
    await page.getByRole('button',{name:'Adjusted to 34 psi'}).click();
    await expect(after).toHaveValue('34');
    await shot(page,'pressure');
    const key=resultKey('tires',tireStep,'Left front');
    await expect.poll(async()=>(await sessionDetails(draft.id,car)).session.work.results[key]?.readings).toEqual({psi:30,after:34});
    await page.getByRole('button',{name:'Visit steps'}).click();
    await page.getByRole('button',{name:'Review and finish'}).click();
    await page.getByRole('button',{name:/coolant change.*Review/i}).click({timeout:6000});
    await page.getByRole('button',{name:'Resume job'}).click();
    await expect(page.getByRole('heading',{name:'Left front tire',exact:true})).toBeHidden();
    const {journeySteps,screenJobs}=await import('../src/ui/journey-steps');
    const rows=journeySteps(draft);
    const at=async()=>rows[(await sessionDetails(draft.id,car)).session.work.cursor];
    // Resume lands on the coolant change's next screen, which may be a raise it shares with the rotation.
    await expect.poll(async()=>screenJobs(await at()).map(job=>job.id)).toContain('coolant-drain-fill');
  }finally{
    await page.context().close();
    await deleteDraft(draft.id,car);
  }
});

test('the camera uploads at once; caption and moment are edited afterwards; removal can be undone',async()=>{
  const draft=await createSession(crypto.randomUUID(),car,['tires','coolant-drain-fill','rotate','reset'].map(id=>({id,reason:'Synthetic capture acceptance',milestone:null})),
    work.parse({date:'2026-12-06',odometer:60100,performedBy:'DIY',stage:'work'}),false);
  const page=await open(draft.id);
  await expect(page.getByRole('heading',{name:'Left front tire',exact:true})).toBeVisible();
  const image=await readFile('public/guide/local-wheel/pr0001.webp');
  const camera=page.getByLabel('Take a service photo');
  await expect(camera).toHaveAttribute('capture','environment');
  assert.ok(await camera.evaluate(input=>{
    const button=input.closest('label')?.getBoundingClientRect();
    return button&&button.height>=48&&button.bottom>innerHeight-90&&button.bottom<=innerHeight;
  }));
  await camera.setInputFiles({name:'synthetic.webp',mimeType:'image/webp',buffer:image});
  await expect.poll(async()=>(await photos(draft.id)).length,{timeout:15000}).toBe(1);
  const [uploaded]=await photos(draft.id);
  assert.equal(uploaded.evidence?.moment,'progress');
  assert.equal(uploaded.task,'');
  assert.equal(uploaded.instance,'untracked');
  assert.equal(uploaded.evidence?.resultKey,null);
  await expect(page.getByRole('heading',{name:'Left front tire',exact:true})).toBeVisible();
  await expect(camera).toHaveAccessibleDescription('1 saved photo');
  await page.getByRole('button',{name:'Visit steps'}).click();
  await page.getByRole('button',{name:'Review and finish'}).click();
  const card=page.getByRole('button',{name:/Photo 1, Unassigned/});
  await expect(card).toBeVisible();
  await shot(page,'uploaded-390-light');
  await card.click();
  const sheet=page.getByRole('dialog');
  await sheet.getByLabel('Caption').fill('Outer shoulder, synthetic');
  await sheet.getByRole('button',{name:'Before',exact:true}).click();
  await shot(page,'edit-sheet-390-light');
  await sheet.getByRole('button',{name:'Save',exact:true}).click();
  await expect(sheet).toBeHidden();
  await expect.poll(async()=>(await photos(draft.id))[0]?.notes).toBe('Outer shoulder, synthetic');
  assert.equal((await photos(draft.id))[0].evidence?.moment,'before');

  await card.click();
  await page.getByRole('dialog').getByRole('button',{name:'Remove',exact:true}).click();
  await expect(card).toBeHidden();
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(card).toBeVisible();
  assert.equal((await photos(draft.id)).length,1);
  await card.click();
  await page.getByRole('dialog').getByRole('button',{name:'Remove',exact:true}).click();
  await expect.poll(async()=>(await photos(draft.id)).length,{timeout:15000}).toBe(0);
  await page.getByLabel('Add photos to service').setInputFiles(['one','two'].map(name=>({name:name+'.webp',mimeType:'image/webp',buffer:image})));
  await expect(page.getByRole('button',{name:'Unassigned (2)'})).toBeVisible({timeout:15000});
  await page.getByRole('button',{name:'Unassigned (2)'}).click();
  await page.getByRole('button',{name:'Select',exact:true}).click();
  await page.getByRole('button',{name:'Select all',exact:true}).click();
  await page.getByRole('button',{name:'Assign (2)'}).click();
  await shot(page,'jobs-390-light');
  await sheet.getByRole('searchbox').fill('right front tires');
  await sheet.getByRole('button',{name:/Right front/i}).click();
  await shot(page,'batch-390-light');
  await sheet.getByRole('button',{name:'Assign',exact:true}).click();
  await expect(page.getByText('All photos assigned.')).toBeVisible();
  const filed=await photos(draft.id);
  assert.equal(filed.length,2);
  assert(filed.every(item=>item.instance===draft.work.inspectionSet?.tires.RF&&item.evidence?.resultKey===resultKey('tires',tireStep,'Right front')));
  for(const _ of draft.tasks){
    await page.getByRole('button',{name:'Review job',exact:true}).click({timeout:6000});
    await sheet.getByRole('button',{name:'Incomplete',exact:true}).click();
  }
  await page.getByRole('button',{name:'Finish',exact:true}).click();
  await expect(page.getByRole('button',{name:'Edit service record'})).toBeVisible({timeout:20000});
  await page.reload();
  await page.setViewportSize({width:1200,height:900});
  await page.getByRole('button',{name:/Photo 1, Right front/}).click();
  await sheet.getByRole('button',{name:/Left rear/i}).click();
  await sheet.getByRole('button',{name:'Assign',exact:true}).click();
  await expect(page.getByRole('button',{name:/Photo 1, Left rear/})).toBeVisible();
  await shot(page,'finished-1200-light');
  const revised=await photos(draft.id);
  assert.deepEqual(revised.map(item=>item.position).sort(),['Left rear','Right front']);
  assert.equal(revised.find(item=>item.position==='Left rear')?.instance,draft.work.inspectionSet?.tires.LR);
  await page.context().close();
});

test('a failed upload stays on screen with Retry',async()=>{
  car='camry';
  const draft=await createSession(crypto.randomUUID(),car,[{id:'tires',reason:'Synthetic capture failure',milestone:null}],
    work.parse({date:'2026-12-06',odometer:80100,performedBy:'DIY',stage:'work'}),false);
  const page=await open(draft.id,'dark');
  await expect(page.getByRole('heading',{name:'Left front tire',exact:true})).toBeVisible();
  await page.context().route('**/media',route=>route.abort());
  await page.getByLabel('Take a service photo').setInputFiles({name:'synthetic.webp',mimeType:'image/webp',buffer:await readFile('public/guide/local-wheel/pr0001.webp')});
  await expect(page.getByRole('button',{name:'Retry',exact:true})).toBeVisible();
  await shot(page,'failed-390-dark');
  await expect(page.getByRole('button',{name:'Save and quit',exact:true})).toBeDisabled();
  await expect(page.getByRole('heading',{name:'Left front tire',exact:true})).toBeVisible();
  await page.context().unroute('**/media');
  await page.getByRole('button',{name:'Retry',exact:true}).click();
  await expect.poll(async()=>(await photos(draft.id)).length,{timeout:15000}).toBe(1);
  await expect(page.getByRole('button',{name:'Retry',exact:true})).toBeHidden();
  await expect(page.getByRole('button',{name:'Save and quit',exact:true})).toBeEnabled();
  await page.context().close();
});

test('the rotation reads settings and keeps destination pressure separate at all four corners',async()=>{
  car='crv';
  const {getSetup,saveSetup}=await import('../src/server/setup');
  const {blankSetup}=await import('../src/domain/rotation');
  const {setup,setupRevision}=await getSetup(car);
  await saveSetup(car,setupRevision,{...setup??blankSetup(),direction:'unmarked',frontPsi:34,rearPsi:32,pressureSource:'door-placard'});
  const draft=await createSession(crypto.randomUUID(),car,[{id:'rotate',reason:'Synthetic pressure targets',milestone:null}],
    work.parse({plan:2,date:'2026-12-07',odometer:60150,performedBy:'DIY',stage:'work'}),false);
  const page=await open(draft.id);
  page.setDefaultTimeout(8000);
  const tap=(name:RegExp)=>page.getByRole('button',{name}).click();
  try{
    await expect(page.getByRole('group',{name:'Rotation pattern'})).toBeVisible();
    await expect(page.getByText('Look for a rotation arrow')).toHaveCount(0);
    await expect(page.getByRole('button',{name:/practice/i})).toHaveCount(0);
    // On to the wheels-off screen (an organized visit adds the loosen and raise screens).
    const removed=page.getByRole('button',{name:'Confirm all four wheels removed',exact:true});
    for(let i=0;i<6&&!await removed.isVisible();i++){await tap(/^Next:/);await page.waitForTimeout(300);}
    await tap(/^Confirm all four wheels removed$/);
    await tap(/^Confirm all four wheels installed$/);
    await tap(/^Confirm car lowered$/);
    await tap(/^Confirm all four wheels torqued$/);
    for(const [name,psi] of [['Left front',34],['Right front',34],['Left rear',32],['Right rear',32]]){
      await tap(new RegExp('^'+name+'$'));
      await tap(new RegExp('^Cold at '+psi+' psi$'));
    }
    await tap(/^Save and quit$/);
    await tap(/^Resume /);
    await expect(page.getByRole('button',{name:'Right rear, 32 psi'})).toHaveAttribute('aria-pressed','true');
    const saved=(await sessionDetails(draft.id,car)).session.work.rotation!;
    assert.deepEqual(Object.fromEntries(Object.entries(saved.observations!).map(([k,v])=>[k,v.psi])),{LF:34,RF:34,LR:32,RR:32});
    assert.equal(saved.tpms,false);
  }finally{await page.context().close();}
});
