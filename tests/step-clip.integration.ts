// scripts/test-db.sh clips node --import tsx --test tests/step-clip.integration.ts
// Step video clips (docs/STEP-VIDEO-PLAN.md; round 4 watch-along, frames B1 to B3): the screen's video leads, Play video
// plays its clip with captions, a checklist line plays from its chapter, and the video stops on leaving the step. Chromium loads the UI and the local clips from
// :8031 (dev); API reads are answered in this process against the disposable database, and only the synthetic session is writable.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import test from 'node:test';
import {chromium,expect,type Browser} from '@playwright/test';
import {NextRequest} from 'next/server';
import {GET,PUT} from '../src/app/api/[[...path]]/route';
import {sql} from 'drizzle-orm';
import {db} from '../src/server/db';
import {createSession,deleteDraft} from '../src/server/store';
import {checkIn} from '../src/server/planning';
import {work} from '../src/domain/model';
import {journeySteps} from '../src/ui/journey-steps';
import {stepClips} from '../src/content/step-clips';
import {clock} from '../src/ui/step-clip';

assert.equal(new URL(process.env.DATABASE_URL??'http://local').pathname,'/garage_clips_test');
const origin=process.env.GARAGE_UI??'http://127.0.0.1:8031';
const evidence='evidence/ui-progress/screens';
let browser:Browser;
test.before(async()=>{
  browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  await mkdir(evidence,{recursive:true});
  await checkIn('camry',{id:crypto.randomUUID(),date:'2026-12-03',miles:80000});
});
test.after(async()=>{await browser?.close();await db().$client.end();});

test('Camry drain step: Play video plays the clip with captions, pauses, and stops on the next step',async()=>{
  const id=crypto.randomUUID();
  const draft=await createSession(id,'camry',[{id:'oil-filter',reason:'Synthetic clip acceptance',milestone:null}],
    work.parse({date:'2026-12-08',odometer:80100,performedBy:'DIY',stage:'work'}),false);
  const run=journeySteps(draft),cursor=run.findIndex(row=>row.step.id==='drain-oil');
  assert.ok(cursor>=0);
  await db().execute(sql`update service_sessions set work=jsonb_set(work,'{cursor}',${String(cursor)}::jsonb) where id=${id}`);
  const clips=stepClips('camry','oil-filter','drain-oil');
  assert.deepEqual(clips.map(clip=>clip.id),['camry-oil-filter-drain-oil']);
  // A combined screen plays one clip: each video's footage for the screen unbroken (owner, 2026-12-14).
  assert.deepEqual(stepClips('camry','oil-filter','fit-filter').map(clip=>clip.id),['camry-oil-filter-fit-filter']);
  const own='/api/vehicle/camry/sessions/'+id;
  try{for(const colorScheme of ['light','dark'] as const){
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,colorScheme,serviceWorkers:'block'});
    await context.route('**/api/**',async route=>{
      const request=route.request(),url=new URL(request.url()),method=request.method();
      if(method!=='GET'&&!(method==='PUT'&&url.pathname===own))return route.abort();
      const handler=method==='GET'?GET:PUT;
      const raw=method==='GET'?null:request.postDataBuffer();
      const response=await handler(new NextRequest(url,{method,body:raw?new Uint8Array(raw):undefined,headers:{'content-type':'application/json'}}),
        {params:Promise.resolve({path:url.pathname.slice(5).split('/')})});
      await route.fulfill({status:response.status,contentType:response.headers.get('content-type')??'application/json',body:Buffer.from(await response.arrayBuffer())});
    });
    const page=await context.newPage();
    await page.goto(origin+'/?view=service&car=camry&session='+id);
    await expect(page.getByRole('heading',{level:1,name:run[cursor].step.label})).toBeVisible();
    const watch=page.getByRole('button',{name:'Play video'});
    await expect(watch).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    if(colorScheme==='light')await page.screenshot({path:`${evidence}/step-clip-watch-390-light.png`,animations:'disabled'});
    await watch.click();
    const video=page.locator('video');
    await expect.poll(()=>video.evaluate(element=>(element as HTMLVideoElement).currentTime),{timeout:15000}).toBeGreaterThan(1.5);
    // The browser's own captions, always on (owner, 2026-12-14: "just always use built in subtitles").
    await expect.poll(()=>video.evaluate(element=>!!(element as HTMLVideoElement).textTracks[0]?.activeCues?.length)).toBe(true);
    await expect.poll(()=>video.evaluate(element=>(element as HTMLVideoElement).textTracks[0]?.mode)).toBe('showing');
    await page.waitForTimeout(3500);
    await page.screenshot({path:`${evidence}/step-clip-playing-390-${colorScheme}.png`,animations:'disabled'});
    // As on YouTube: a tap shows the controls, play and pause sit in the middle, and there is no Close.
    await video.click();
    await page.getByRole('button',{name:'Pause',exact:true}).click();
    assert.equal(await video.evaluate(element=>(element as HTMLVideoElement).paused),true);
    await expect(page.getByText(new RegExp(` / ${clock(clips.reduce((sum,clip)=>sum+clip.duration,0))}$`))).toBeVisible();
    await expect(page.getByRole('button',{name:'Close video'})).toHaveCount(0);
    const left=await video.evaluate(element=>(element as HTMLVideoElement).currentTime);
    // Leaving the step and coming back opens the video paused where it was left.
    await page.getByRole('button',{name:/^Next:/}).click();
    await expect(page.getByRole('heading',{level:1,name:run[cursor+1].step.label})).toBeVisible();
    await expect(video).toHaveCount(0);
    await page.getByRole('button',{name:'Previous step'}).click();
    await expect(page.getByRole('heading',{level:1,name:run[cursor].step.label})).toBeVisible();
    await expect.poll(()=>video.evaluate(element=>(element as HTMLVideoElement).currentTime)).toBeCloseTo(left,0);
    assert.equal(await video.evaluate(element=>(element as HTMLVideoElement).paused),true);
    // The place is kept on the phone: a reload opens the video paused at the same moment.
    await page.reload();
    await expect(page.getByRole('heading',{level:1,name:run[cursor].step.label})).toBeVisible();
    await expect.poll(()=>video.evaluate(element=>(element as HTMLVideoElement).currentTime)).toBeCloseTo(left,0);
    assert.equal(await video.evaluate(element=>(element as HTMLVideoElement).paused),true);
    await context.close();
    await db().execute(sql`update service_sessions set work=jsonb_set(work,'{cursor}',${String(cursor)}::jsonb) where id=${id}`);
  }}finally{await deleteDraft(id,'camry');}
});

test('every screen with clips offers its video, including the Camry coolant bleed',async()=>{
  const id=crypto.randomUUID();
  const draft=await createSession(id,'camry',[{id:'engine-coolant',reason:'Synthetic clip acceptance',milestone:null}],
    work.parse({date:'2026-12-08',odometer:80100,performedBy:'DIY',stage:'work'}),false);
  const run=journeySteps(draft),cursor=run.findIndex(row=>row.step.id==='bleed');
  assert.ok(cursor>=0);
  await db().execute(sql`update service_sessions set work=jsonb_set(work,'{cursor}',${String(cursor)}::jsonb) where id=${id}`);
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
    await context.route('**/api/**',async route=>{
      const request=route.request(),url=new URL(request.url());
      if(request.method()!=='GET')return route.abort();
      const response=await GET(new NextRequest(url),{params:Promise.resolve({path:url.pathname.slice(5).split('/')})});
      await route.fulfill({status:response.status,contentType:response.headers.get('content-type')??'application/json',body:Buffer.from(await response.arrayBuffer())});
    });
    const page=await context.newPage();
    await page.goto(origin+'/?view=service&car=camry&session='+id);
    await expect(page.getByRole('heading',{level:1,name:run[cursor].step.label})).toBeVisible();
    await expect(page.getByRole('button',{name:'Play video'})).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:`${evidence}/step-clip-bleed-390-light.png`,animations:'disabled'});
    await context.close();
  }finally{await deleteDraft(id,'camry');}
});

test('a screen video plays on through its chapters; full screen; the Photos switch shows the photos',async()=>{
  const id=crypto.randomUUID();
  const draft=await createSession(id,'camry',[{id:'oil-filter',reason:'Synthetic clip acceptance',milestone:null}],
    work.parse({date:'2026-12-08',odometer:80100,performedBy:'DIY',stage:'work'}),false);
  const run=journeySteps(draft),cursor=run.findIndex(row=>row.step.id==='fit-filter');
  await db().execute(sql`update service_sessions set work=jsonb_set(work,'{cursor}',${String(cursor)}::jsonb) where id=${id}`);
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
    await context.route('**/api/**',async route=>{
      const request=route.request(),url=new URL(request.url());
      if(request.method()!=='GET')return route.abort();
      const response=await GET(new NextRequest(url),{params:Promise.resolve({path:url.pathname.slice(5).split('/')})});
      await route.fulfill({status:response.status,contentType:response.headers.get('content-type')??'application/json',body:Buffer.from(await response.arrayBuffer())});
    });
    const page=await context.newPage();
    await page.goto(origin+'/?view=service&car=camry&session='+id);
    await expect(page.getByRole('heading',{level:1,name:run[cursor].step.label})).toBeVisible();
    const clips=stepClips('camry','oil-filter','fit-filter');
    const watch=page.getByRole('button',{name:'Play video'});
    const video=page.locator('video');
    const source=()=>video.evaluate(element=>(element as HTMLVideoElement).currentSrc);
    const playingAt=()=>video.evaluate(element=>{const v=element as HTMLVideoElement;return v.paused?-1:v.currentTime;});
    // The screen's one clip plays on past a chapter without a tap.
    await watch.click();
    await expect.poll(source,{timeout:15000}).toContain(clips[0].id+'.webm');
    await expect.poll(playingAt,{timeout:15000}).toBeGreaterThan(.3);
    // The line the video has reached is open, with moving bars; it closes when the video reaches the next one (owner, 2026-12-23).
    const lit=page.locator('main li').filter({has:page.getByRole('img',{name:'Playing',exact:true})});
    const opened=()=>page.locator('main li button[aria-expanded=true]').evaluateAll(rows=>rows.map(row=>row.getAttribute('aria-label')));
    const bar=()=>lit.locator('svg rect').first().evaluate(element=>getComputedStyle(element).transform);
    await expect(lit.locator('button[aria-expanded=true]')).toHaveCount(1);
    const firstOpen=await opened(),still=await bar();
    await expect.poll(bar).not.toBe(still);
    await video.evaluate((element,at)=>{(element as HTMLVideoElement).currentTime=at;},clips[0].cues['line:Check for the old gasket']-1);
    await expect.poll(playingAt,{timeout:15000}).toBeGreaterThan(clips[0].cues['line:Check for the old gasket']+.3);
    await expect(lit.locator('button[aria-expanded=true]')).toHaveCount(1);
    const nextOpen=await opened();
    assert.equal(nextOpen.length,1);assert.notDeepEqual(nextOpen,firstOpen);
    // Full screen holds the player and its controls. The controls hide a few seconds into playback (so the captions
    // show); a tap on the video brings them back.
    const controls=page.locator('[data-clip-controls]').filter({has:page.getByRole('button',{name:/^(Exit full screen|Full screen)$/})});
    const wake=async()=>{
      if(await controls.evaluate(element=>getComputedStyle(element).opacity)!=='1')await video.click();
      await expect(controls).toHaveCSS('opacity','1');
    };
    await wake();
    await page.getByRole('button',{name:'Full screen',exact:true}).click();
    await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(true);
    await page.waitForTimeout(800);
    await page.screenshot({path:`${evidence}/step-clip-fullscreen-390-light.png`,animations:'disabled'});
    await wake();
    await page.getByRole('button',{name:'Exit full screen',exact:true}).click();
    await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(false);
    // The Photos switch shows the photos in place of the video and pauses it; Video brings it back, playing on from there.
    // (From early in the clip, so it is still playing.)
    await video.evaluate(element=>{const v=element as HTMLVideoElement;v.currentTime=2;void v.play();});
    await expect.poll(playingAt,{timeout:15000}).toBeGreaterThan(2);
    const before=await video.evaluate(element=>(element as HTMLVideoElement).currentTime);
    await page.getByRole('button',{name:/^Photos \d+$/}).click();
    await expect(video).toBeHidden();
    assert.equal(await video.evaluate(element=>(element as HTMLVideoElement).paused),true);
    await expect(page.getByRole('group',{name:'Reference images'})).toBeVisible();
    await page.getByRole('button',{name:'Video',exact:true}).click();
    await expect(video).toBeVisible();
    await expect.poll(playingAt,{timeout:15000}).toBeGreaterThan(before);
    assert.ok(await video.evaluate(element=>(element as HTMLVideoElement).currentTime)<before+5,'plays on from where it was');
    // A line plays from its chapter, and the line playing is lit.
    await page.getByRole('button',{name:'Refit the drain plug with a new washer',exact:true}).click();
    await expect.poll(()=>video.evaluate(element=>(element as HTMLVideoElement).currentTime),{timeout:15000}).toBeGreaterThanOrEqual(clips[0].cues['line:Refit the drain plug with a new washer']-.1);
    await expect(page.getByLabel('Playing')).toHaveCount(1);
    await context.close();
  }finally{await deleteDraft(id,'camry');}
});

test('the inverter cap screen plays the Prius cap clip',async()=>{
  const id=crypto.randomUUID();
  const draft=await createSession(id,'camry',[{id:'inverter',reason:'Synthetic clip acceptance',milestone:null}],
    work.parse({date:'2026-12-08',odometer:80100,performedBy:'DIY',stage:'work'}),false);
  const run=journeySteps(draft),cursor=run.findIndex(row=>row.step.id==='open-cap');
  // The cap comes off on its own cold-engine screen (src/content/visit-rules.ts), which holds the Prius cap clip.
  assert.ok(cursor>=0);
  await db().execute(sql`update service_sessions set work=jsonb_set(work,'{cursor}',${String(cursor)}::jsonb) where id=${id}`);
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
    await context.route('**/api/**',async route=>{
      const request=route.request(),url=new URL(request.url());
      if(request.method()!=='GET')return route.abort();
      const response=await GET(new NextRequest(url),{params:Promise.resolve({path:url.pathname.slice(5).split('/')})});
      await route.fulfill({status:response.status,contentType:response.headers.get('content-type')??'application/json',body:Buffer.from(await response.arrayBuffer())});
    });
    const page=await context.newPage();
    await page.goto(origin+'/?view=service&car=camry&session='+id);
    await expect(page.getByRole('heading',{level:1,name:run[cursor].step.label})).toBeVisible();
    // The cap has a screen of its own with one action (no checklist line): its video is the Prius cap clip.
    await page.getByRole('button',{name:'Play video'}).click();
    await expect.poll(()=>page.locator('video').evaluate(element=>(element as HTMLVideoElement).currentSrc),{timeout:10000}).toContain('camry-inverter-open-cap');
    // The source label shows with the controls.
    await page.locator('video').click();
    await expect(page.getByText('The Car Care Nut, 2010 Prius',{exact:true})).toBeVisible();
    await expect.poll(()=>page.locator('video').evaluate(element=>(element as HTMLVideoElement).paused)).toBe(false);
    await context.close();
  }finally{await deleteDraft(id,'camry');}
});

test('Camry brake fluid opens the selected video substep with its captions',async()=>{
  const id=crypto.randomUUID();
  const draft=await createSession(id,'camry',[{id:'brake-fluid',reason:'Synthetic video review',milestone:null}],
    work.parse({date:'2026-12-08',odometer:80100,performedBy:'DIY',stage:'work'}),false);
  const run=journeySteps(draft),cursor=run.findIndex(row=>row.step.id==='hybrid-precautions');
  assert.ok(cursor>=0);
  await db().execute(sql`update service_sessions set work=jsonb_set(work,'{cursor}',${String(cursor)}::jsonb) where id=${id}`);
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
  try{
    await page.route('**/api/**',async route=>{
      const request=route.request(),url=new URL(request.url());
      if(request.method()!=='GET')return route.abort();
      const response=await GET(new NextRequest(url),{params:Promise.resolve({path:url.pathname.slice(5).split('/')})});
      await route.fulfill({status:response.status,contentType:'application/json',body:Buffer.from(await response.arrayBuffer())});
    });
    await page.goto(origin+'/?view=service&car=camry&session='+id);
    await expect(page.getByRole('heading',{name:'Keep the brake pump from waking'})).toBeVisible();
    await page.getByRole('button',{name:'Leave the stroke simulator bleeder closed',exact:true}).click();
    const video=page.locator('video');
    const precautions=stepClips('camry','brake-fluid','hybrid-precautions')[0];
    await expect.poll(()=>video.evaluate(el=>(el as HTMLVideoElement).currentTime)).toBeGreaterThanOrEqual(precautions.cues['line:Leave the stroke simulator bleeder closed']-.1);
    await expect.poll(()=>video.evaluate(el=>(el as HTMLVideoElement).textTracks[0]?.mode)).toBe('showing');
    await page.setViewportSize({width:1200,height:850});

    const wheelCursor=run.findIndex(row=>row.step.id==='wheel-bleeder');
    assert.ok(wheelCursor>=0);
    await db().execute(sql`update service_sessions set work=jsonb_set(work,'{cursor}',${String(wheelCursor)}::jsonb) where id=${id}`);
    await page.reload();
    await expect(page.getByRole('heading',{name:'Draw brake fluid at each wheel'})).toBeVisible();
    await page.getByRole('button',{name:'Refit the dust cap',exact:true}).click();
    const wheel=stepClips('camry','brake-fluid','wheel-bleeder')[0];
    await expect.poll(()=>video.evaluate(el=>(el as HTMLVideoElement).currentTime)).toBeGreaterThanOrEqual(wheel.cues['line:Refit the dust cap']-.1);
  }finally{
    await page.close();
    await deleteDraft(id,'camry');
  }
});

test('CR-V brake fluid opens directly at the filmed wrench and hose action',async()=>{
  const id=crypto.randomUUID();
  const draft=await createSession(id,'crv',[{id:'brake-fluid',reason:'Synthetic video review',milestone:null}],
    work.parse({date:'2026-12-08',odometer:60100,performedBy:'DIY',stage:'work'}),false);
  const cursor=journeySteps(draft).findIndex(row=>row.step.id==='brake-bleed');
  assert.ok(cursor>=0);
  await db().execute(sql`update service_sessions set work=jsonb_set(work,'{cursor}',${String(cursor)}::jsonb) where id=${id}`);
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
  try{
    await page.route('**/api/**',async route=>{
      const request=route.request(),url=new URL(request.url());
      if(request.method()!=='GET')return route.abort();
      const response=await GET(new NextRequest(url),{params:Promise.resolve({path:url.pathname.slice(5).split('/')})});
      await route.fulfill({status:response.status,contentType:'application/json',body:Buffer.from(await response.arrayBuffer())});
    });
    await page.goto(origin+'/?view=service&car=crv&session='+id);
    await expect(page.getByRole('heading',{name:'Exchange fluid at each wheel'})).toBeVisible();
    await page.getByRole('button',{name:'Open the screw and watch the hose',exact:true}).click();
    const video=page.locator('video');
    // The source label shows with the controls.
    await video.click();
    await expect(page.getByText('Spencer’s Garage, 2017 CR-V',{exact:true})).toBeVisible();
    const bleed=stepClips('crv','brake-fluid','brake-bleed')[0];
    await expect.poll(()=>video.evaluate(el=>(el as HTMLVideoElement).currentTime)).toBeGreaterThanOrEqual(bleed.cues['line:Open the screw and watch the hose']-.1);
    await expect.poll(()=>video.evaluate(el=>(el as HTMLVideoElement).textTracks[0]?.mode)).toBe('showing');
  }finally{
    await page.close();
    await deleteDraft(id,'crv');
  }
});

test('the first step goes back to Prepare, and the visit stays started',async()=>{
  const id=crypto.randomUUID();
  const draft=await createSession(id,'camry',[{id:'oil-filter',reason:'Synthetic clip acceptance',milestone:null}],
    work.parse({date:'2026-12-08',odometer:80100,performedBy:'DIY',stage:'work'}),false);
  const first=journeySteps(draft)[0].step.label;
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
    const writes:string[]=[];
    await context.route('**/api/**',async route=>{
      const request=route.request(),url=new URL(request.url());
      if(request.method()!=='GET'){writes.push(request.method()+' '+url.pathname);return route.abort();}
      const response=await GET(new NextRequest(url),{params:Promise.resolve({path:url.pathname.slice(5).split('/')})});
      await route.fulfill({status:response.status,contentType:response.headers.get('content-type')??'application/json',body:Buffer.from(await response.arrayBuffer())});
    });
    const page=await context.newPage();
    await page.goto(origin+'/?view=service&car=camry&session='+id);
    const step=page.getByRole('heading',{level:1,name:first}),prepare=page.getByRole('heading',{level:1,name:'Prepare'});
    await expect(step).toBeVisible();
    // Both ways out of Prepare return to the step; neither drops the visit.
    for(const leave of [page.getByRole('button',{name:/^Resume /}),page.getByRole('button',{name:'Back',exact:true})]){
      await page.getByRole('button',{name:'Prepare',exact:true}).click();
      await expect(prepare).toBeVisible();
      await leave.click();
      await expect(step).toBeVisible();
    }
    assert.deepEqual(writes,[]);
    await context.close();
  }finally{await deleteDraft(id,'camry');}
});
