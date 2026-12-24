import { writeFile } from 'node:fs/promises';
import { test,expect } from '@playwright/test';
import sharp from 'sharp';
import { localDate,resultKey,work,type Session } from '../src/domain/model';
import {tireStep} from '../src/domain/tire-inspection';
import { button,clearDrafts,openGarage,openPlanner } from './helpers';

const baseURL=process.env.GARAGE_TEST_URL??'http://127.0.0.1:3207';
test('local access without sign-in, readiness, and typed input validation',async({page,request})=>{
  expect((await request.get('/api/health/ready')).status()).toBe(200);
  expect((await request.put('/api/vehicle/camry',{data:{}})).status()).toBe(422);
  const fleet=await (await request.get('/api/vehicle/camry/fleet')).json() as {id:string}[];
  expect(fleet.map(row=>row.id).sort()).toEqual(['camry','crv']);
  await openGarage(page,'camry');
  await page.getByRole('button',{name:'Camry Hybrid, switch car',exact:true}).click();
  await page.getByRole('menuitem',{name:/^CR-V\b/}).click();
  await expect(page.getByRole('heading',{level:1,name:'CR-V'})).toBeVisible();
});

test('the Honda Minder code B167 decides the work, never the mileage',async({page,request})=>{
  await clearDrafts(request,'crv');
  await openGarage(page,'crv');
  await page.getByRole('button',{name:/^(Add odometer reading|[\d,]+ mi\b)/}).first().click();
  const sheet=page.getByRole('dialog').last();
  const fleet=await (await request.get('/api/vehicle/crv/fleet')).json() as {id:string;miles:number|null}[];
  await sheet.getByLabel('Odometer (mi)').fill(String((fleet.find(row=>row.id==='crv')?.miles??60000)+163));
  // The code is tapped as chips, so an invalid code can't be entered.
  for(const item of ['B','1','6','7'])await sheet.getByRole('checkbox',{name:new RegExp('^'+item+'\\b')}).click();
  await button(page,'Save').click();
  await expect(sheet).toBeHidden();
  // B plus sub-items 1 (rotation), 6 (rear differential) and 7 (brake fluid). An item drops off once its job is done on or
  // after the day it was read (as the dash shows after the reset), so jobs other specs finished today are left out.
  const {sessions}=await (await request.get('/api/vehicle/crv')).json() as {sessions:Session[]};
  const doneToday=new Set(sessions.filter(row=>row.status==='finished'&&row.work.date>=localDate())
    .flatMap(row=>row.tasks.map(task=>task.procedure.id).filter(id=>row.work.taskStates[id]==='done')));
  const needs=await (await request.get('/api/vehicle/crv/needs')).json() as {items:{taskId:string|null;category:string;reasons:string[]}[]};
  const jobs={'oil-filter':'Oil change',rotate:'Tire rotation',diff:'Rear differential fluid change','brake-fluid':'Brake fluid change'};
  const expected=Object.entries(jobs).filter(([task])=>!doneToday.has(task));
  expect(expected.length).toBeGreaterThan(0);
  for(const [task] of expected)expect(needs.items.find(item=>item.taskId===task&&['due','overdue'].includes(item.category))?.reasons.join(' ')
    ,task).toMatch(/Maintenance Minder showed B\d*/);
  await openPlanner(page);
  for(const [,job] of expected)
    await expect(page.getByRole('group',{name:'Quick select'}).getByRole('checkbox',{name:new RegExp(`^${job}\\b`)})).toBeChecked();
  await page.screenshot({path:'evidence/honda-planner.png',fullPage:true});
});

test('step notes survive going offline, photos convert to WebP and stay with their car',async({page,request})=>{
  test.setTimeout(120_000);
  await clearDrafts(request,'crv');
  const root='/api/vehicle/crv/sessions';
  const id=crypto.randomUUID();
  expect((await request.post(root,{data:{id,historical:false,tasks:[{id:'steering',reason:'Synthetic sample',milestone:null}],
    work:work.parse({date:localDate(),odometer:60263,performedBy:'DIY'})}})).status()).toBe(201);
  try{
    await page.setViewportSize({width:390,height:900});
    await openGarage(page,'crv');
    await page.getByRole('button',{name:/^Resume\b/}).first().click();
    await expect(page.getByRole('heading',{name:'Tie rods and steering rack boots',level:1})).toBeVisible();
    await button(page,'Note').click();
    const note=page.getByRole('main').getByRole('textbox').last();
    await note.fill('LF sample check.');
    await expect(page.getByRole('status').first()).toHaveText('Saved');
    const png=await sharp({create:{width:80,height:60,channels:3,background:'#578473'}}).png().toBuffer();
    const uploaded=page.waitForResponse(response=>response.url().includes('/media')&&response.request().method()==='POST');
    await button(page,/^Photos\b/).last().click();
    await page.locator('main input[type=file]').first().setInputFiles({name:'check.png',mimeType:'image/png',buffer:png});
    expect((await uploaded).ok()).toBe(true);
    await expect.poll(()=>page.locator('img[src$="/thumb"]').first().evaluate((image:HTMLImageElement)=>image.naturalWidth)).toBeGreaterThan(0);
    await page.screenshot({path:'evidence/garage-inspection-photos-390.png'});
    const details=await (await request.get(root+'/'+id)).json();
    const asset=await request.get('/api/file/'+details.photos[0].id+'/full');
    expect(asset.headers()['content-type']).toContain('image/webp');
    expect((await asset.body()).toString('ascii',8,12)).toBe('WEBP');
    expect((await request.get('/api/vehicle/camry/sessions/'+id)).status()).toBe(404);

    const network=await page.context().newCDPSession(page);
    await network.send('Network.enable');
    await network.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    await note.fill('Retained offline LF note.');
    await expect(page.getByRole('status').first()).toHaveText(/^Offline/);
    await network.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
    await expect(page.getByRole('status').first()).toHaveText('Saved',{timeout:20_000});
    // A reload reopens the same step; the saved note shows behind its "Notes" button.
    await page.reload();
    await expect(page.getByRole('heading',{name:'Tie rods and steering rack boots',level:1})).toBeVisible({timeout:20_000});
    await button(page,'Notes').click();
    await expect(page.getByRole('main').getByRole('textbox').last()).toHaveValue('Retained offline LF note.');
  }finally{
    await clearDrafts(request,'crv');
  }
});
test('API integration rejects an out-of-range result and makes repeated completion idempotent',async({page,request})=>{
  await clearDrafts(request,'camry');
  await openGarage(page);
  const headers={origin:baseURL};
  const id=crypto.randomUUID();
  const input=work.parse({date:localDate(),odometer:80000,performedBy:'DIY'});
  const create={id,tasks:[{id:'tires',reason:'Test',milestone:80000}],work:input,historical:false};
  const path='/api/vehicle/camry/sessions';
  expect((await page.request.post(path,{headers,data:create})).status()).toBe(201);
  const saved=(await (await page.request.get(path+'/'+id)).json()).session;
  const invalid=await page.request.put(path+'/'+id,{headers,data:{revision:saved.revision,work:{...saved.work,results:{[resultKey('tires',tireStep,'Left front')]:{readings:{psi:9999}}}}}});
  expect(invalid.status()).toBe(400);
  expect((await invalid.json()).error).toMatch(/pressure between \d+ and \d+ psi/i);
  const incomplete=await page.request.put(path+'/'+id,{headers,data:{revision:saved.revision,work:{...saved.work,taskStates:{tires:'done'}},finish:true}});
  expect(incomplete.status()).toBe(400);
  const measured={done:true,status:'gray',notes:'',followUp:'',readings:{inner:7,center:7,outer:7,psi:34}};
  const results=Object.fromEntries(['Left front','Right front','Left rear','Right rear'].map(position=>[resultKey('tires',tireStep,position),measured]));
  // Finishing needs the owner's outcome for each job (a skipped job stays due).
  const completion={revision:saved.revision,work:{...saved.work,results,taskStates:{tires:'deferred'},jobDecisions:{tires:'skipped'}},finish:true};
  const first=await page.request.put(path+'/'+id,{headers,data:completion});
  const second=await page.request.put(path+'/'+id,{headers,data:completion});
  expect(first.status()).toBe(200);
  expect(second.status()).toBe(200);
  const finished=await first.json();
  expect(finished.revision).toBe((await second.json()).revision);
  const sessionPath=path+'/'+id;
  const saveReport=async()=>{
    const response=await page.request.post(sessionPath+'/report',{data:{id:crypto.randomUUID(),photos:false,costs:false,detailed:false}});
    expect(response.status()).toBe(201);
    return response.json() as Promise<{id:string;revision:number}>;
  };
  const original=await saveReport();
  const download=(reportId:string)=>page.request.get('/api/report/'+reportId).then(response=>response.body());
  const originalPdf=await download(original.id);
  expect(originalPdf.subarray(0,5).toString()).toBe('%PDF-');
  const corrected=await page.request.put(sessionPath,{data:{
    revision:finished.revision,work:{...finished.work,notes:'Corrected tire service note.'},correct:true,finish:true,
  }});
  expect(corrected.status()).toBe(200);
  // A corrected record gets a new PDF revision that replaces the earlier one (one current report per service).
  const newer=await saveReport();
  expect(newer.revision).toBeGreaterThan(original.revision);
  expect((await page.request.get('/api/report/'+original.id)).status()).toBe(404);
  expect((await download(newer.id)).equals(originalPdf)).toBe(false);
  type ArchivedReport={id:string;sessionId:string;data:{session:{work:{notes:string}}}};
  const archive=await (await page.request.get('/api/export')).json() as {reports:ArchivedReport[]};
  const snapshots=archive.reports.filter(row=>row.sessionId===id);
  expect(snapshots.map(row=>row.id)).toEqual([newer.id]);
  expect(snapshots[0].data.session.work.notes).toBe('Corrected tire service note.');
});
test('captures live mobile, tablet and desktop widths with both themes and checks overflow',async({page})=>{
  await openGarage(page);
  for(const width of [360,390,768,1440]){
    await page.setViewportSize({width,height:width>500?980:860});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({path:`evidence/garage-${width}-light.png`});
  }
  const timing=await page.evaluate(()=>{
    const navigation=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const resources=performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    return {domContentLoadedMs:Math.round(navigation.domContentLoadedEventEnd),loadMs:Math.round(navigation.loadEventEnd),
      resourceCount:resources.length,transferredBytes:navigation.transferSize+resources.reduce((sum,resource)=>sum+resource.transferSize,0)};
  });
  await writeFile('evidence/browser-timing.json',JSON.stringify(timing,null,2)+'\n');
  // The theme follows the system by default (Settings can pin it).
  await page.emulateMedia({colorScheme:'dark'});
  await page.screenshot({path:'evidence/garage-1440-dark.png',fullPage:true});
  for(const width of [360,390,768]){
    await page.setViewportSize({width,height:width>500?980:860});
    await page.screenshot({path:`evidence/garage-${width}-dark.png`});
  }
});

test('historical positions, replacement grouping and stock consumption are isolated and repeatable',async({page,request})=>{
  await clearDrafts(request,'crv');
  await openGarage(page);
  const headers={origin:baseURL};
  const root='/api/vehicle/crv';
  const fixture=await sharp({create:{width:120,height:75,channels:3,background:'#6e8791'}}).jpeg().toBuffer();
  // One service in progress per vehicle: photos before and after a recorded replacement share one session.
  const sessionId=crypto.randomUUID();
  const opened=await page.request.post(root+'/sessions',{headers,data:{id:sessionId,tasks:[{id:'steering',reason:'Fixture',milestone:null}],historical:false,work:work.parse({date:'2026-11-11',odometer:59900,performedBy:'DIY'})}});
  expect(opened.status()).toBe(201);
  async function create(position:string){
    const photo=await page.request.post(root+'/sessions/'+sessionId+'/media',{headers,multipart:{id:crypto.randomUUID(),task:'steering',step:'rod',position,kind:'photo',notes:'Same angle',file:{name:'position.jpg',mimeType:'image/jpeg',buffer:fixture}}});
    expect(photo.status()).toBe(201);
    return photo.json();
  }
  const before=await (await page.request.get(root)).json() as {entries:{kind:string;component:string;position:string}[]};
  test.skip(before.entries.some(row=>row.kind==='replacement'&&row.component==='steering'&&row.position==='Left front'),
    'Needs a disposable database without an earlier tie rod replacement (photos attach to the latest replacement).');
  const old=await create('Left front');
  const entry={id:crypto.randomUUID(),vehicleId:'crv',title:'Tie rod end',kind:'replacement',date:'2026-10-01',odometer:58000,state:'Replaced',component:'steering',position:'Left front',quantity:null,unit:'',cents:null,sku:'',vendor:'',link:'',revision:0,notes:''};
  expect((await page.request.put(root+'/entries',{headers,data:entry})).status()).toBe(200);
  const newer=await create('Left front');
  await create('Right front');
  const query=new URLSearchParams({task:'steering',step:'rod',position:'Left front'});
  const rows=await (await page.request.get(root+'/photos?'+query)).json();
  expect(rows.find((row:{id:string})=>row.id===old.id)?.instance).toBe('original');
  expect(rows.find((row:{id:string})=>row.id===newer.id)?.instance).toBe(entry.id);
  expect(rows.filter((row:{sessionId:string})=>row.sessionId===sessionId)).toHaveLength(2);
  expect(rows.every((row:{position:string})=>row.position==='Left front')).toBe(true);
  expect(await (await page.request.get('/api/vehicle/camry/photos?'+query)).json()).toEqual([]);
  const stock={...entry,id:crypto.randomUUID(),title:'Fluid',kind:'inventory',state:'Fluid',component:'',position:'',quantity:4,unit:'qt'};
  expect((await page.request.put(root+'/entries',{headers,data:stock})).status()).toBe(200);
  const operation={id:crypto.randomUUID(),inventory:stock.id,amount:1.25};
  for(let i=0;i<2;i++)expect((await page.request.post(root+'/stock',{headers,data:operation})).status()).toBe(200);
  const garage=await (await page.request.get(root)).json();
  expect(garage.entries.find((row:{id:string})=>row.id===stock.id).quantity).toBe(2.75);
  const shopping={...entry,id:crypto.randomUUID(),title:'Honda DPSF-II',kind:'shopping',state:'Ordered',component:'',position:'',quantity:2,unit:'qt',cents:3200};
  expect((await page.request.put(root+'/entries',{headers,data:shopping})).status()).toBe(200);
  const inventoryId=crypto.randomUUID();
  for(let i=0;i<2;i++)expect((await page.request.post(root+'/entries/'+shopping.id+'/receive',{headers,data:{id:inventoryId,state:'Fluid'}})).status()).toBe(201);
  const received=await (await page.request.get(root)).json();
  expect(received.entries.find((row:{id:string})=>row.id===shopping.id).state).toBe('Received');
  expect(received.entries.filter((row:{id:string})=>row.id===inventoryId)).toHaveLength(1);
  await clearDrafts(request,'crv');
});


test('tire recording moves one wheel at a time and keeps an unmeasured wheel uninspected',async({page,request})=>{
  test.setTimeout(120_000);
  await clearDrafts(request,'camry');
  await page.setViewportSize({width:390,height:860});
  const id=crypto.randomUUID();
  const path='/api/vehicle/camry/sessions';
  const create=await request.post(path,{data:{id,historical:false,tasks:[{id:'tires',reason:'Touch workflow',milestone:null}],
    work:work.parse({date:localDate(),odometer:80020,performedBy:'DIY'})}});
  expect(create.status()).toBe(201);
  await openGarage(page,'camry');
  await page.getByRole('button',{name:/^Resume\b/}).first().click();
  const wheels=page.getByRole('group',{name:'Wheel positions'});
  const current=(corner:string)=>wheels.getByRole('button',{name:corner+', current',exact:true});
  await expect(current('Left front')).toHaveAttribute('aria-pressed','true');
  await expect(page.getByRole('tab')).toHaveCount(0);
  const measure=async(value:string)=>{
    for(const zone of ['Inner','Center','Outer'])await page.getByLabel(zone+' tread, /32 in',{exact:true}).fill(value);
  };
  await measure('7');
  const next=(corner:string)=>page.getByRole('button',{name:'Next: '+corner,exact:true});
  const bounds=await next('Right front').boundingBox();
  expect(bounds!.height).toBeGreaterThanOrEqual(44);
  expect(bounds!.y+bounds!.height).toBeLessThanOrEqual(860);
  await page.getByLabel('Cold pressure, psi',{exact:true}).fill('34');
  await expect(page.getByRole('status').first()).toHaveText('Saved');
  await button(page,'Save and quit').click();
  await page.getByRole('button',{name:/^Resume\b/}).first().click();
  await expect(current('Left front')).toHaveAttribute('aria-pressed','true');
  await expect(page.getByLabel('Cold pressure, psi',{exact:true})).toHaveValue('34');
  // Right front is passed over without a reading.
  for(const corner of ['Right front','Left rear','Right rear']){
    await next(corner).click();
    await expect(current(corner)).toHaveAttribute('aria-pressed','true');
    if(corner!=='Right front')await measure(corner==='Left rear'?'6':'7');
  }
  await expect(wheels.getByRole('button',{name:'Right front, not inspected'})).toBeVisible();
  await button(page,'Review').click();
  const review=page.getByRole('dialog').last();
  await expect(review.getByRole('button',{name:/^Mark .* complete$/})).toHaveCount(0);
  await review.getByRole('button',{name:'Skip job',exact:true}).click();
  await expect(page.getByRole('heading',{level:1,name:'Review'})).toBeVisible();
  await button(page,'Finish').click();
  await expect.poll(async()=>(await (await request.get(path+'/'+id)).json()).session.status).toBe('finished');
  const result=(await (await request.get(path+'/'+id)).json()).session;
  expect(result.work.jobDecisions.tires).toBe('skipped');
  expect(result.work.results[resultKey('tires',tireStep,'Right front')]?.readings?.center).toBeUndefined();
  expect(result.work.results[resultKey('tires',tireStep,'Left front')].readings.center).toBe(7);
});
