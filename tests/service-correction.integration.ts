import {origin,serviceContext} from './service-context';
import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium,expect } from '@playwright/test';
import { eq } from 'drizzle-orm';
import sharp from 'sharp';
import { emptyResult,resultKey,work } from '../src/domain/model';
import { blankCoverage,tireStep } from '../src/domain/tire-inspection';
import { walkthroughSteps } from '../src/domain/walkthrough';
import { db } from '../src/server/db';
import {checkIn} from '../src/server/planning';
import { saveAndReport,upload,uploadReadingPhoto,viewReport } from '../src/server/files';
import { sessionAudit } from '../src/server/schema';
import { createSession,deleteDraft,getSession,saveSession,sessionDetails } from '../src/server/store';

assert.equal(new URL(process.env.DATABASE_URL??'http://local').pathname,'/garage_dev_servicedits_test');
const vid='crv';
const fixture=(id:string)=>({id,reason:'Synthetic correction test',milestone:null});
test.after(async()=>{await db().$client.end();});

test('edit past steps and save one revision, preserving tire evidence and refreshing the PDF',async t=>{
  const draft=await createSession(crypto.randomUUID(),vid,['tires','cabin-filter'].map(fixture),
    work.parse({stage:'work',date:'2026-12-05',odometer:60100,performedBy:'DIY',notes:'Synthetic original'}),false);
  const position='Left front';
  const tireKey=resultKey('tires',tireStep,position);
  const steps=walkthroughSteps(draft);
  const filter=steps.find(step=>step.procedure.id==='cabin-filter')!;
  const results=Object.fromEntries(steps.map(step=>[step.key,{...emptyResult(),done:true}]));
  results[tireKey]={...results[tireKey],status:'red',tireCoverage:{...blankCoverage,outer:'stop'},readings:{inner:6,center:7,outer:5,psi:31}};
  const saved=await saveSession(draft.id,vid,draft.revision,{...draft.work,results,taskStates:{tires:'skipped','cabin-filter':'done'}},false,false);
  const form=new FormData();
  for(const [name,value] of Object.entries({id:crypto.randomUUID(),task:'tires',step:tireStep,position,kind:'photo',notes:'Synthetic tire photo'}))
    form.set(name,value);
  const pixels=await sharp({create:{width:32,height:32,channels:3,background:'#778860'}}).png().toBuffer();
  form.set('file',new File([new Uint8Array(pixels)],'synthetic.png',{type:'image/png'}));
  await upload(new Request('http://local/',{method:'POST',body:form}),vid,saved.id);
  const original=await saveAndReport(saved.id,vid,saved.revision,saved.work,true,false);
  const before=await sessionDetails(original.id,vid);
  assert.equal(before.reports.length,1);
  const pdf=async()=>Buffer.from(await (await viewReport(before.reports[0].id,false)).arrayBuffer());
  const originalPdf=await pdf();
  const active=await createSession(crypto.randomUUID(),vid,[fixture('wipers')],
    work.parse({stage:'work',date:'2026-12-07',odometer:60300,performedBy:'DIY',notes:'Synthetic active service'}),false);
  t.after(async()=>{await deleteDraft(active.id,vid);});

  const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  try{
    const page=await (await serviceContext(browser,vid,original.id)).newPage();
    page.setDefaultTimeout(8000);
    await page.goto(`${origin}/?car=${vid}&view=history`);
    await page.getByRole('button',{name:/Cabin air filter/i}).first().click();
    // Editing lives in the record's top-bar menu (UI council M1).
    const more=page.getByRole('button',{name:'More actions'});
    const edit={click:async()=>{await more.click();await page.getByRole('menuitem',{name:'Edit service record'}).click();}};
    const chooseStep=async(name:RegExp)=>{
      await page.getByRole('button',{name:'Edit steps',exact:true}).click();
      await page.getByRole('dialog',{name:'Service steps'}).getByRole('button',{name}).first().click();
    };
    await edit.click();
    await page.getByRole('button',{name:'Review changes',exact:true}).click();
    await page.getByRole('textbox',{name:'Note',exact:true}).fill('Synthetic canceled edit');
    await page.getByRole('button',{name:'Discard changes',exact:true}).click();
    await expect(more).toBeVisible();
    assert.deepEqual(await getSession(original.id,vid),original);

    await edit.click();
    await page.getByRole('spinbutton',{name:/^Inner/}).fill('8');
    await page.getByRole('button',{name:/^Next:.*right front/i}).click();
    await page.getByRole('button',{name:'Previous step'}).click();
    await expect(page.getByRole('spinbutton',{name:/^Inner/})).toHaveValue('8');
    await page.getByRole('button',{name:'Review changes',exact:true}).click();
    await chooseStep(new RegExp(filter.step.label,'i'));
    await page.getByRole('button',{name:'Note',exact:true}).click();
    await page.getByRole('textbox',{name:'Notes',exact:true}).fill('Synthetic filter step correction');
    await page.getByRole('button',{name:'Review changes',exact:true}).click();
    assert.deepEqual(await getSession(original.id,vid),original);
    await page.getByRole('button',{name:'Save changes',exact:true}).click();
    await expect(more).toBeVisible();
    const after=await sessionDetails(original.id,vid);
    assert.equal(after.session.status,'finished');
    assert.equal(after.session.revision,original.revision+1);
    assert.deepEqual(after.session.work,{...original.work,results:{...original.work.results,
      [tireKey]:{...results[tireKey],readings:{...results[tireKey].readings,inner:8}},
      [filter.key]:{...results[filter.key],notes:'Synthetic filter step correction'},
    }});
    assert.deepEqual(after.photos,before.photos);
    assert.equal(after.reports.length,1);
    assert.notEqual(after.reports[0].id,before.reports[0].id);
    assert.notDeepEqual(Buffer.from(await (await viewReport(after.reports[0].id,false)).arrayBuffer()),originalPdf);
    await assert.rejects(pdf(),/Report not found/);
    const [audit]=await db().select().from(sessionAudit).where(eq(sessionAudit.id,original.id));
    assert.deepEqual(audit.data,original);

    await page.setViewportSize({width:1200,height:900});
    await page.reload();
    await edit.click();
    await page.getByRole('button',{name:'Review changes',exact:true}).click();
    const notes=page.getByRole('textbox',{name:'Note',exact:true});
    await expect(notes).toHaveValue('Synthetic original');
    await notes.fill('Synthetic stale edit');
    await saveSession(original.id,vid,after.session.revision,{...after.session.work,notes:'Synthetic concurrent correction'},false,true);
    await page.getByRole('button',{name:'Save changes',exact:true}).click();
    await expect(page.getByRole('alert').filter({hasText:'changed in another tab'})).toBeVisible();
    await expect(notes).toHaveValue('Synthetic stale edit');
    await page.getByRole('button',{name:'Reload saved record',exact:true}).click();
    await expect(page.getByText('Synthetic concurrent correction')).toBeVisible();
    assert.equal((await getSession(original.id,vid)).work.notes,'Synthetic concurrent correction');
    assert.deepEqual(await getSession(active.id,vid),active);
  }finally{await browser.close();}
});

test('a manually logged visit opens its own work details and returns to History after saving',async()=>{
  const reading=crypto.randomUUID();
  await checkIn(vid,{id:reading,date:'2026-12-06',miles:60199});
  const image=await sharp({create:{width:160,height:90,channels:3,background:'#617083'}}).png().toBuffer();
  const form=new FormData();
  form.set('id',crypto.randomUUID());
  form.set('file',new File([new Uint8Array(image)],'synthetic.png',{type:'image/png'}));
  await uploadReadingPhoto(new Request('http://local/',{method:'POST',body:form}),vid,reading);
  const task={...fixture('custom-'+crypto.randomUUID()),title:'Synthetic shop work'};
  const original=await createSession(crypto.randomUUID(),vid,[task],
    work.parse({stage:'work',date:'2026-12-06',odometer:60200,performedBy:'Independent shop',provider:'Synthetic shop'}),true);
  const step=walkthroughSteps(original)[0];
  const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  try{
    const page=await (await serviceContext(browser,vid,original.id)).newPage();
    page.setDefaultTimeout(8000);
    await page.goto(`${origin}/?car=${vid}&view=history&visit=${original.id}`);
    await page.getByRole('button',{name:'More actions'}).click();
    await page.getByRole('menuitem',{name:'Edit service record'}).click();
    await page.getByRole('textbox',{name:'Notes',exact:true}).fill('Synthetic invoice detail');
    await page.getByRole('button',{name:'Review changes',exact:true}).first().click();
    await page.getByRole('button',{name:'Save changes',exact:true}).click();
    await expect(page.getByText('Synthetic invoice detail')).toBeVisible();
    await expect(page).toHaveURL(new RegExp('visit='+original.id));
    const saved=await getSession(original.id,vid);
    assert.equal(saved.status,'finished');
    assert.equal(saved.revision,original.revision+1);
    assert.equal(saved.work.results[step.key].notes,'Synthetic invoice detail');
    assert.deepEqual(saved.work.taskStates,original.work.taskStates);
    assert.deepEqual(saved.tasks,original.tasks);
    await expect(page.getByRole('link',{name:'Open PDF report'})).toBeVisible();
    // The visit's dashboard photo leads its photo grid, linked to the full image.
    await expect(page.getByRole('link',{name:'Dashboard, 60,199 mi'})).toBeVisible();
    await page.screenshot({path:'/tmp/garage-history-check.png',animations:'disabled'});
    await page.getByRole('button',{name:'More actions'}).click();
    await page.getByRole('menuitem',{name:'Remove from history'}).click();
    await page.getByRole('button',{name:'Remove service'}).click();
    // Disclosure rows show the count beside the title (UI council M8).
    await page.getByRole('button',{name:/^Dashboard photos\s*1$/}).click();
    await expect(page.getByRole('img',{name:'Dashboard'})).toBeVisible();
    await page.getByRole('button',{name:/^Removed services\s*1$/}).click();
    await page.getByRole('button',{name:'Restore',exact:true}).click();
    await expect(page.getByRole('button',{name:/^Removed services/})).toHaveCount(0);
    assert.deepEqual((await getSession(original.id,vid)).work,saved.work);
  }finally{await browser.close();}
});
