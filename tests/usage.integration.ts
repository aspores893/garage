// scripts/test-db.sh usage node --import tsx --test tests/usage.integration.ts
// Usage recording: what a real visit sends, that its replay plays back, and that nothing is lost without a connection.
// Chromium loads the UI from dev; every API call is answered in this process against the disposable database.
import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium,expect,type BrowserContext,type Page} from '@playwright/test';
import {NextRequest} from 'next/server';
import {GET,POST} from '../src/app/api/[[...path]]/route';
import {work} from '../src/domain/model';
import {usageSpots,type Replay,type UsageEvent} from '../src/domain/usage';
import {db} from '../src/server/db';
import {createSession} from '../src/server/store';
import {journeySteps} from '../src/ui/journey-steps';
import {origin,serviceContext} from './service-context';

assert.equal(new URL(process.env.DATABASE_URL??'http://local').pathname,'/garage_usage_test');
test.after(async()=>{await db().$client.end();});
const call=async(method:'GET'|'POST',query='',body?:unknown)=>{
  const response=await ({GET,POST})[method](new NextRequest('http://localhost/api/usage'+query,{method,body:body===undefined?undefined:JSON.stringify(body)}),{params:Promise.resolve({path:['usage']})});
  return {status:response.status,data:await response.json() as {events:UsageEvent[];replays:Replay[]}};
};
const saved=async()=>(await call('GET')).data.events;

test('a batch is saved once, however often it is sent, and a bad one is refused',async()=>{
  const event={run:crypto.randomUUID(),seq:0,at:new Date().toISOString(),kind:'tap',label:'Next',data:{}};
  const other={...event,seq:1,label:'Back'};
  assert.equal((await call('POST','',{events:[event]})).status,200);
  assert.equal((await call('POST','',{events:[event,other]})).status,200);
  assert.deepEqual((await saved()).map(row=>[row.seq,row.label]),[[0,'Next'],[1,'Back']]);
  assert.equal((await call('POST','',{events:[{...event,typed:'secret'}]})).status,422);
  // One that can't be read doesn't take the others with it.
  assert.equal((await call('POST','',{events:[{...event,typed:'secret'},{...event,seq:2}]})).status,200);
  assert.equal((await saved()).length,3);
  assert.equal((await call('GET','?since=2100-01-01')).data.events.length,0);
  await db().execute('delete from usage_events');
});

const tap=async(page:Page,name:string|RegExp)=>page.getByRole('button',{name}).first().click();
const sent=async(context:BrowserContext,page:Page)=>{
  // Putting the app away and opening it again sends what is waiting.
  await page.evaluate(()=>{for(const state of ['hidden','visible']){Object.defineProperty(document,'visibilityState',{value:state,configurable:true});document.dispatchEvent(new Event('visibilitychange'));}});
  await page.waitForTimeout(800);
  return saved();
};

test('a visit records its steps, taps, typing and videos, and plays back',async()=>{
  const id=crypto.randomUUID();
  const draft=await createSession(id,'camry',[{id:'oil-filter',reason:'Synthetic usage test',milestone:null}],
    work.parse({date:'2026-12-08',odometer:80100,performedBy:'DIY',stage:'work'}),false);
  const steps=journeySteps(draft);
  const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
  try{
    const quiet=await serviceContext(browser,'camry',id);
    const unrecorded=await quiet.newPage();
    await unrecorded.goto(`${origin}/?view=service&car=camry&session=${id}`);
    await expect(unrecorded.getByRole('heading',{level:1})).toBeVisible({timeout:20_000});
    assert.equal((await sent(quiet,unrecorded)).length,0,'automated browsers are not recorded');
    await quiet.close();

    const context=await serviceContext(browser,'camry',id);
    await context.addInitScript(()=>{window.__garageUsage=true;});
    const page=await context.newPage();
    page.setDefaultTimeout(12_000);
    await page.goto(`${origin}/?view=service&car=camry&session=${id}`);
    await expect(page.getByRole('heading',{level:1,name:steps[0].step.label})).toBeVisible();
    await tap(page,/^Note/);
    await page.getByRole('textbox').last().fill('17 mm sockett');
    await page.getByRole('textbox').last().press('Backspace');
    // The first tap only puts the keyboard away; the second is a tap where nothing answers.
    const heading=page.getByRole('heading',{level:1});
    await heading.click();
    await page.waitForTimeout(300);
    await heading.click();
    await tap(page,'Visit steps');
    await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await tap(page,/^Next: /);
    await expect(page.getByRole('heading',{level:1,name:steps[1].step.label})).toBeVisible();
    await tap(page,'Previous step');
    await expect(page.getByRole('heading',{level:1,name:steps[0].step.label})).toBeVisible();

    // Without a connection the events wait on the phone, through closing the page.
    await context.route('**/api/usage',route=>route.abort());
    await page.waitForTimeout(300);
    assert.equal((await sent(context,page)).length,0);
    await context.unroute('**/api/usage');
    await page.reload();
    await expect(page.getByRole('heading',{level:1,name:steps[0].step.label})).toBeVisible();
    const play=page.getByRole('button',{name:'Play video'});
    if(await play.count()){await play.first().click();await page.waitForTimeout(1500);}
    const events=await sent(context,page);

    if(process.env.SHOW)for(const {seq,at,kind,label,data} of events)console.log(seq,at.slice(17,23),kind,label,JSON.stringify(data));
    assert.equal(new Set(events.map(event=>event.run)).size,2,'both openings arrived');
    const kinds=new Set(events.map(event=>event.kind));
    for(const kind of ['place','tap','miss','field','sheet','away','return'] as const)assert.ok(kinds.has(kind),kind);
    if(await play.count())assert.ok(kinds.has('play'),'play');
    const misses=events.filter(event=>event.kind==='miss');
    assert.equal(misses[0].data.why,'keyboard');
    assert.ok(misses.length>1);
    // Every tap says where it landed, inside the control it hit.
    for(const {label,data} of events.filter(event=>event.kind==='tap')){
      const [x,y,left,top,width,height]=['x','y','bx','by','bw','bh'].map(name=>Number(data[name]));
      assert.ok(x>=left&&x<=left+width&&y>=top&&y<=top+height,`${label} ${JSON.stringify(data)}`);
      assert.deepEqual([data.vw,data.vh],[390,844]);
    }
    assert.ok(events.some(event=>event.kind==='field'&&event.data.erased===1&&event.data.text==='17 mm socket'));
    const spots=usageSpots(events).filter(spot=>spot.session===id);
    assert.deepEqual(spots.map(spot=>[spot.step,spot.of,spot.opened]),[[1,steps.length,3],[2,steps.length,1]]);

    // The replay plays the same visit back, typing included.
    await page.goto(`${origin}/?car=camry`);
    await tap(page,'More options');
    await page.getByRole('menuitem',{name:'Usage'}).click();
    // A step opens to its taps, and from there to its replay.
    await page.getByRole('region',{name:'Screens and steps'}).getByRole('button',{name:new RegExp('^'+steps[0].step.label)}).click();
    await expect(page.getByRole('dialog').getByRole('img',{name:/taps worked, 1 did nothing/}).first()).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('button',{name:'Watch replay'})).toBeVisible();
    await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const replay=page.getByRole('button',{name:/^Camry Hybrid, Visit.*Steps? 1/i}).last();
    await expect(replay).toBeVisible();
    const {data}=await call('GET');
    assert.ok(data.replays.length>=2,'a replay of each opening');
    let typed=false;
    for(const {run} of data.replays){
      const response=await GET(new NextRequest('http://localhost/api/usage/replay/'+run),{params:Promise.resolve({path:['usage','replay',run]})});
      const text=await response.text();
      assert.ok((JSON.parse(text) as unknown[]).length>1);
      typed||=text.includes('17 mm socket');
    }
    assert.ok(typed,'typing is in a replay');
    await replay.click();
    const player=page.getByRole('dialog',{name:'Camry Hybrid, Visit'});
    await expect(player.frameLocator('iframe').getByRole('heading',{level:1,name:steps[0].step.label})).toBeVisible();
    await expect(player.getByRole('button',{name:'Pause'})).toBeEnabled();
    await player.getByRole('button',{name:new RegExp('\\d:\\d\\d ?'+steps[1].step.label)}).first().click();
    await expect(player.frameLocator('iframe').getByRole('heading',{level:1,name:steps[1].step.label})).toBeVisible();
    await player.getByRole('button',{name:'Close',exact:true}).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // After a long break the app counts as opened again, with a replay of its own.
    const runs=async()=>new Set((await call('GET')).data.replays.map(row=>row.run)).size,opened=await runs();
    // As text: the test runner rewrites named functions in a way the browser can't run.
    await page.evaluate(`{
      const show=state=>{Object.defineProperty(document,'visibilityState',{value:state,configurable:true});document.dispatchEvent(new Event('visibilitychange'));};
      const now=Date.now;show('hidden');Date.now=()=>now()+45*60_000;show('visible');Date.now=now;
    }`);
    await expect.poll(runs,{timeout:10_000}).toBe(opened+1);

    // Off means off, on this device.
    await page.getByRole('group',{name:'Recording'}).getByRole('button',{name:'Off'}).click();
    await page.waitForTimeout(300);
    await sent(context,page);
    const before=(await saved()).length;
    await page.goto(`${origin}/?car=camry`);
    await expect(page.getByRole('heading',{level:1})).toBeVisible();
    assert.equal((await sent(context,page)).length,before);
  }finally{await browser.close();}
});
