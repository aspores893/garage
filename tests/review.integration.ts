// scripts/test-db.sh review node --import tsx --test tests/review.integration.ts
// Chromium uses the running UI on :8031 (dev). API handlers run in this process against the disposable database.
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import test from 'node:test';
import {chromium,expect,type Browser,type Page} from '@playwright/test';
import {NextRequest} from 'next/server';
import {GET,POST,PUT,DELETE} from '../src/app/api/[[...path]]/route';
import {db} from '../src/server/db';
import {createSession,deleteDraft,getSession,saveSession,sessionDetails} from '../src/server/store';
import {checkIn} from '../src/server/planning';
import {upload} from '../src/server/files';
import {loadFile} from '../src/server/media';
import {emptyResult,resultKey,work} from '../src/domain/model';
import {blankCoverage,tireStep} from '../src/domain/tire-inspection';
import {cornerNames,corners} from '../src/domain/rotation';

assert.equal(new URL(process.env.DATABASE_URL??'http://local').pathname,'/garage_review_test');
const origin=process.env.GARAGE_UI??'http://127.0.0.1:8031',date='2026-12-06',car='crv';
const evidence='evidence/ui-progress/screens';
let browser:Browser;
test.before(async()=>{
  browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  await mkdir(evidence,{recursive:true});
  await checkIn(car,{id:crypto.randomUUID(),date:'2026-12-03',miles:60000});
});
test.after(async()=>{await browser?.close();await db().$client.end();});

async function syntheticDraft(task:string){
  return createSession(crypto.randomUUID(),car,[{id:task,reason:'Synthetic Review acceptance',milestone:null}],
    work.parse({date,odometer:null,performedBy:'DIY',cents:1234}),false);
}
async function reviewPage(id:string,width=390,colorScheme:'light'|'dark'='light',screen:'review'|'garage'='review'){
  const context=await browser.newContext({viewport:{width,height:width===1440?900:844},colorScheme,serviceWorkers:'block'});
  const path='/api/vehicle/'+car+'/sessions/'+id;
  await context.route('**/api/**',async route=>{
    if(route.request().method()!=='GET')return route.abort();
    const url=new URL(route.request().url());
    const response=await GET(new NextRequest(url),{params:Promise.resolve({path:url.pathname.slice(5).split('/')})});
    await route.fulfill({status:response.status,contentType:response.headers.get('content-type')??'application/json',body:Buffer.from(await response.arrayBuffer())});
  });
  // The only writable destination is this synthetic session in garage_review_test. No mutation reaches the UI server.
  await context.exposeFunction('saveSyntheticSession',async(url:string,method:string,body?:string)=>{
    const target=new URL(url,origin);
    const report=method==='POST'&&target.pathname===path+'/report';
    const media=method==='DELETE'&&target.pathname.startsWith(path+'/media/');
    assert(report||media||(target.pathname===path&&['PUT','DELETE'].includes(method)));
    const handler=report?POST:method==='PUT'?PUT:DELETE;
    // Next's HTTP adapter can expose an empty stream for a DELETE sent without a body.
    const requestBody=method==='DELETE'&&body==null?new Uint8Array():body;
    const response=await handler(new NextRequest(target,{method,body:requestBody}),{params:Promise.resolve({path:target.pathname.slice(5).split('/')})});
    return {status:response.status,body:await response.text()};
  });
  await context.addInitScript(({path})=>{
    const fetchReal=window.fetch.bind(window);
    window.fetch=async(input,init)=>{
      const target=typeof input==='string'?new URL(input,location.origin).pathname:'';
      if((target===path||target===path+'/report'||target.startsWith(path+'/media/'))&&init?.method&&init.method!=='GET'){
        const bridge=(window as unknown as {saveSyntheticSession:(url:string,method:string,body?:BodyInit|null)=>Promise<{status:number;body:string}>}).saveSyntheticSession;
        const response=await bridge(input as string,init!.method!,init?.body);
        return new Response(response.body,{status:response.status,headers:{'Content-Type':'application/json'}});
      }
      return fetchReal(input,init);
    };
  },{path});
  const page=await context.newPage();
  await page.goto(origin+(screen==='garage'?'/?car='+car:'/?view=service&car='+car+'&session='+id));
  if(screen==='review')await showReview(page);
  return page;
}
async function showReview(page:Page){
  await page.getByRole('button',{name:'Service steps',exact:true}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Review and finish',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Review',exact:true})).toBeVisible();
}
async function discard(page:Page){
  await page.getByRole('button',{name:'Cancel visit',exact:true}).click();
  await expect(page.getByRole('button',{name:'Undo',exact:true})).toBeVisible();
}
test('review keeps missing surfaces explicit and finishes with the entered odometer',async()=>{
  const draft=await syntheticDraft('tires');
  const results=Object.fromEntries(corners.map(corner=>{
    const coverage={...blankCoverage,tread:'clear' as const,outer:'clear' as const,valve:corner==='RF'?'monitor' as const:'clear' as const};
    const result=corner==='RR'?{...emptyResult(),done:true}:{...emptyResult(),done:true,tireCoverage:coverage,
      readings:{inner:6,center:6,outer:corner==='RF'?3:6,psi:33},status:corner==='RF'?'yellow' as const:'gray' as const};
    return [resultKey('tires',tireStep,cornerNames[corner]),result];
  }));
  await saveSession(draft.id,car,draft.revision,{...draft.work,results,taskStates:{tires:'skipped'}},false,false);
  const photo=new FormData();
  for(const [key,value] of Object.entries({id:crypto.randomUUID(),kind:'photo',task:'tires',step:tireStep,position:'Right front',moment:'finding',notes:'Synthetic review fixture using a reference photo'}))photo.set(key,value);
  photo.set('file',new File([new Uint8Array(await readFile('public/guide/local-wheel/pr0001.webp'))],'synthetic-review.webp',{type:'image/webp'}));
  await upload(new Request('http://local/',{method:'POST',body:photo}),car,draft.id);
  for(const [width,theme] of [[320,'light'],[320,'dark'],[390,'dark'],[1440,'light'],[390,'light']] as const){
    const page=await reviewPage(draft.id,width,theme);
    const finish=page.getByRole('button',{name:'Finish',exact:true});
    await expect(finish).toHaveCount(0);
    await expect(page.getByRole('button',{name:'Review job',exact:true})).toBeEnabled();
    await expect(page.getByLabel('Odometer (mi)')).toHaveValue('');
    await expect(page.getByText(/Last 60,000 mi/)).toBeVisible();
    await expect(page.getByRole('heading',{name:'Monitor',exact:true})).toBeVisible();
    await expect(page.getByText('Valve stem',{exact:true})).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:evidence+'/slice7-synthetic-review-'+width+'-'+theme+'.png',animations:'disabled'});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(width===390&&theme==='light'){
      await page.getByRole('button',{name:/^Not inspected \d+$/}).click();
      await expect(page.getByText('Inner sidewall',{exact:true}).first()).toBeVisible();
      // PDF reports are made only after Finish (owner, 2026-12-07); Review has no options menu (mockup r3 10).
      await expect(page.getByRole('button',{name:'Review options'})).toHaveCount(0);
      await page.getByRole('button',{name:'Note',exact:true}).click();
      await page.getByRole('textbox',{name:'Note',exact:true}).fill('Synthetic review note');
      await page.getByLabel('Odometer (mi)').fill('60100');
      await page.getByRole('button',{name:'Review job',exact:true}).click();
      await page.getByRole('dialog').getByRole('button',{name:'Incomplete',exact:true}).click();
      await finish.click();
      await expect(page.getByRole('link',{name:'Open PDF report'})).toBeVisible({timeout:20000});
      const recap=page.getByRole('region',{name:'Tires and brakes'});
      await expect(recap.getByRole('heading',{name:'Right front',exact:true})).toBeVisible();
      await expect(recap.getByText('6 / 6 / 3 /32 in',{exact:true})).toBeVisible();
      await expect(recap.getByText('Not measured',{exact:true}).first()).toBeVisible();
      await expect(page.getByRole('region',{name:'Findings'}).getByRole('link',{name:'Synthetic review fixture using a reference photo'})).toBeVisible();
      await expect(page.getByRole('region',{name:'Findings'}).getByText('Valve stem',{exact:true})).toBeVisible();
      await expect(page.getByRole('region',{name:'Still due'}).getByText('Incomplete',{exact:true})).toBeVisible();
      await expect(page.getByRole('button',{name:'Share'})).toHaveCount(0);
      await page.screenshot({path:evidence+'/slice7-synthetic-done-390-light.png',animations:'disabled'});
      const saved=await getSession(draft.id,car);
      assert.equal(saved.work.notes,'Synthetic review note');
      assert.equal(saved.status,'finished');assert.equal(saved.work.odometer,60100);assert.equal(saved.work.cents,1234);
      assert.equal(saved.work.jobDecisions?.tires,'incomplete');
      assert.equal(saved.work.results[resultKey('tires',tireStep,'Right rear')].status,'gray');
      await page.reload();
      await expect(page.getByRole('region',{name:'Tires and brakes'})).toBeVisible();
      await page.getByRole('button',{name:'More actions'}).click();
      await page.getByRole('menuitem',{name:'View every step'}).click();
      await expect(page.getByRole('heading',{name:'Service record',exact:true})).toBeVisible();
    }
    await page.context().close();
  }
});
test('review routes unfinished jobs to an explicit decision',async()=>{
  const draft=await syntheticDraft('tires');
  const coverage={...blankCoverage,tread:'clear' as const,outer:'clear' as const,valve:'clear' as const};
  const results={[resultKey('tires',tireStep,'Left front')]:{...emptyResult(),done:true,tireCoverage:coverage,readings:{inner:6,center:6,outer:6,psi:33},status:'gray' as const}};
  await saveSession(draft.id,car,draft.revision,{...draft.work,odometer:60050,results},false,false);
  for(const theme of ['light','dark'] as const){
    const page=await reviewPage(draft.id,390,theme);
    await expect(page.getByRole('button',{name:'Finish',exact:true})).toHaveCount(0);
    await expect(page.getByRole('button',{name:'Review job',exact:true})).toBeEnabled();
    await expect(page.getByText('60,050 mi')).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:evidence+'/review-left-to-do-390-'+theme+'.png',animations:'disabled'});
    await page.context().close();
  }
  await deleteDraft(draft.id,car);
});

test('cancel can be undone, rejects a changed draft, deletes after the undo window, and asks before deleting attached files',async()=>{
  const draft=await syntheticDraft('lights');
  const page=await reviewPage(draft.id);
  await page.getByRole('button',{name:'Save and quit'}).click();
  await discard(page);
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(page.getByRole('button',{name:/^Resume /})).toBeVisible();
  await discard(page);
  await saveSession(draft.id,car,draft.revision,{...draft.work,notes:'Synthetic change from a second tab'},false,false);
  await expect(page.getByText('This job changed on another device before it could be canceled. Reload it and try again.')).toBeVisible({timeout:15000});
  await expect(page.getByRole('button',{name:'Cancel visit',exact:true})).toBeVisible();
  await page.context().close();
  const again=await reviewPage(draft.id);
  await again.getByRole('button',{name:'Save and quit'}).click();
  await discard(again);
  await expect.poll(async()=>{try{await getSession(draft.id,car);return true;}catch{return false;}},{timeout:15000}).toBe(false);
  await again.context().close();
  const attached=await syntheticDraft('lights');
  const form=new FormData();
  for(const [key,value] of Object.entries({id:crypto.randomUUID(),kind:'document',task:'',step:'',position:'',notes:'Synthetic document'}))form.set(key,value);
  form.set('file',new File(['%PDF-1.4\n%%EOF'],'synthetic.pdf',{type:'application/pdf'}));
  await upload(new Request('http://local/',{method:'POST',body:form}),car,attached.id);
  const protectedPage=await reviewPage(attached.id);
  await protectedPage.getByRole('button',{name:'Save and quit'}).click();
  await protectedPage.getByRole('button',{name:'Cancel visit',exact:true}).click();
  const dialog=protectedPage.getByRole('dialog');
  await expect(dialog.getByText('Any photos and documents added during this visit will be deleted. This cannot be undone.')).toBeVisible();
  await dialog.getByRole('button',{name:'Cancel visit',exact:true}).click();
  await expect.poll(async()=>{try{await getSession(attached.id,car);return true;}catch{return false;}},{timeout:15000}).toBe(false);
  await protectedPage.context().close();
});

test('cancel from Garage restores the resume card with Undo and protects new attachments',async()=>{
  const draft=await syntheticDraft('lights');
  const page=await reviewPage(draft.id,390,'light','garage');
  const resume=page.getByRole('button',{name:/^Resume /});
  await expect(resume).toBeVisible({timeout:15000});
  await expect(page.getByRole('button',{name:/switch car$/i})).toBeVisible();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:evidence+'/garage-home-cancel-390-light.png',animations:'disabled'});
  await discard(page);
  await expect(resume).toHaveCount(0);
  assert.equal(new URL(page.url()).searchParams.has('session'),false);
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(resume).toBeVisible();
  assert.equal((await getSession(draft.id,car)).status,'draft');

  async function attachDocument(){
    const id=crypto.randomUUID();
    const form=new FormData();
    for(const [key,value] of Object.entries({id,kind:'document',task:'',step:'',position:'',notes:'Synthetic document'}))form.set(key,value);
    form.set('file',new File(['%PDF-1.4\n%%EOF'],'synthetic.pdf',{type:'application/pdf'}));
    await upload(new Request('http://local/',{method:'POST',body:form}),car,draft.id);
    return id;
  }
  const first=await attachDocument();
  const cancel=page.getByRole('button',{name:'Cancel visit',exact:true});
  await cancel.click();
  const dialog=page.getByRole('dialog');
  await expect(dialog.getByText('Any photos and documents added during this visit will be deleted. This cannot be undone.')).toBeVisible();
  const second=await attachDocument();
  await dialog.getByRole('button',{name:'Cancel visit',exact:true}).click();
  await expect(dialog.getByText('This job’s photos or documents changed before it could be canceled. Review them and try again.')).toBeVisible();
  assert.deepEqual(new Set((await sessionDetails(draft.id,car)).photos.map(photo=>photo.id)),new Set([first,second]));
  await dialog.getByRole('button',{name:'Keep working'}).click();
  await expect(resume).toBeVisible();
  await cancel.click();
  await dialog.getByRole('button',{name:'Cancel visit',exact:true}).click();
  await expect(resume).toHaveCount(0);
  await assert.rejects(getSession(draft.id,car),{status:404});
  for(const id of [first,second])await assert.rejects(loadFile(id,'pdf'),{code:'ENOENT'});
  await page.context().close();
});
