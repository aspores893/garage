import { writeFile } from 'node:fs/promises';
import { test,expect,type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import sharp from 'sharp';
import { localDate,resultKey,work } from '../src/domain/model';
import {tireStep} from '../src/domain/tire-inspection';

const baseURL=process.env.GARAGE_TEST_URL??'http://127.0.0.1:3207';
async function openGarage(page:Page){
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Garage',exact:true})).toBeVisible();
}
test('local access without sign-in, readiness, and typed input validation',async({page,request})=>{
  expect((await request.get('/api/health/ready')).status()).toBe(200);
  expect((await request.put('/api/vehicle/camry',{data:{}})).status()).toBe(422);
  await openGarage(page);
  expect((await page.request.get('/api/vehicle/crv')).ok()).toBeTruthy();
  const fleet=await (await request.get('/api/vehicle/camry/fleet')).json();
  expect(fleet).toContainEqual(expect.objectContaining({id:'crv',due:0,historyNeeded:2}));
  await expect(page.getByRole('group',{name:'Choose a vehicle'}).getByRole('button',{name:/^CR-V/})).toBeVisible();
});
test('Honda B167, persistence, photo conversion, PDF revision and vehicle isolation',async({page})=>{
  await openGarage(page);
  await page.getByRole('group',{name:'Choose a vehicle'}).getByRole('button',{name:/^CR-V/}).click();
  await page.getByRole('button',{name:'Update odometer and Minder',exact:true}).click();
  const sheet=page.getByRole('dialog');
  await sheet.getByLabel('Odometer (mi)').fill('60263');
  // The code is tapped as chips (mockup r2 01), so an invalid code can't be entered.
  for(const item of ['B','1','6','7'])await sheet.getByRole('checkbox',{name:new RegExp('^'+item)}).click();
  await expect(sheet.getByText('B167',{exact:true})).toBeVisible();
  await sheet.getByRole('button',{name:'Save',exact:true}).click();
  await expect(sheet).toBeHidden();
  // The code shown drives the work: B plus sub-items 1 (rotation), 6 (rear differential) and 7 (brake fluid). Never derived from mileage.
  const needs=await (await page.request.get('/api/vehicle/crv/needs')).json();
  const due=JSON.stringify(needs);
  for(const task of ['diff','brake-fluid','rotate','oil-filter'])expect(due).toContain(`"taskId":"${task}"`);
  await page.getByRole('button',{name:/^Plan\b/}).first().click();
  await expect(page.getByRole('button',{name:'Search tasks',exact:true})).toBeVisible();
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:'evidence/honda-planner.png',fullPage:true});

  // A guided inspection: notes save, photos convert to WebP, offline edits stay on the device, the PDF revises.
  const root='/api/vehicle/crv/sessions';
  const id=crypto.randomUUID();
  expect((await page.request.post(root,{data:{id,historical:false,tasks:[{id:'steering',reason:'B167 sample',milestone:null}],
    work:work.parse({date:localDate(),odometer:60263,performedBy:'DIY'})}})).status()).toBe(201);
  await openGarage(page);
  await page.getByRole('button',{name:/^Resume/}).first().click();
  await expect(page.getByRole('heading',{name:'Tie rods and steering rack boots',level:1})).toBeVisible();
  await page.getByRole('button',{name:'Add note',exact:true}).click();
  await page.getByLabel('Notes',{exact:true}).fill('LF sample check.');
  await expect(page.getByRole('status')).toHaveText('Saved');
  const png=await sharp({create:{width:80,height:60,channels:3,background:'#578473'}}).png().toBuffer();
  await page.getByRole('button',{name:/^Photo/}).first().click();
  await page.getByLabel('Choose image').setInputFiles({name:'check.png',mimeType:'image/png',buffer:png});
  await page.getByRole('button',{name:'Upload',exact:true}).click();
  await expect(page.getByRole('button',{name:'Remove check.png'})).toBeVisible();
  await expect.poll(()=>page.locator('img[src$="/thumb"]').first().evaluate((image:HTMLImageElement)=>image.naturalWidth)).toBeGreaterThan(0);
  await page.setViewportSize({width:390,height:900});
  await page.screenshot({path:'evidence/garage-inspection-photos-390.png'});
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:'evidence/garage-inspection-390.png'});
  const details=await (await page.request.get(root+'/'+id)).json();
  const asset=await page.request.get('/api/file/'+details.photos[0].id+'/full');
  expect(asset.headers()['content-type']).toContain('image/webp');
  expect((await asset.body()).toString('ascii',8,12)).toBe('WEBP');
  expect((await page.request.get('/api/vehicle/camry/sessions/'+id)).status()).toBe(404);
  const interrupted=await page.context().newCDPSession(page);
  await interrupted.send('Network.enable');
  await interrupted.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await page.getByLabel('Notes',{exact:true}).fill('Retained offline LF note.');
  await expect(page.getByRole('status')).toHaveText('Offline. Saved on this device');
  await interrupted.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await expect(page.getByRole('status')).toHaveText('Saved');
  await page.reload();
  await page.getByRole('button',{name:/^Resume/}).first().click();
  await expect(page.getByRole('heading',{name:'Tie rods and steering rack boots',level:1})).toBeVisible();
  await page.getByRole('button',{name:'Notes',exact:true}).click();
  await expect(page.getByLabel('Notes',{exact:true})).toHaveValue('Retained offline LF note.');
  await page.getByRole('button',{name:'Review',exact:true}).first().click();
  await page.getByRole('button',{name:/PDF report/}).click();
  await page.getByLabel('Include photos').check();
  await page.getByRole('button',{name:'Generate PDF',exact:true}).click();
  await expect(page.getByText(/Version 1/)).toBeVisible();
  const href=await page.getByRole('link',{name:'Download PDF'}).getAttribute('href');
  expect((await (await page.request.get(href!)).body()).subarray(0,5).toString()).toBe('%PDF-');
  const exportResponse=await page.request.get('/api/vehicle/crv/csv/measurements');
  expect(exportResponse.headers()['content-type']).toContain('text/csv');
  // Drafts with photos or reports can't be removed; finish it with both positions left uninspected.
  const open=(await (await page.request.get(root+'/'+id)).json()).session;
  const unread={done:true,status:'gray',notes:'',followUp:'',readings:{}};
  const results={...open.work.results,...Object.fromEntries(['Left front','Right front'].map(position=>[resultKey('steering','rod',position),{...unread,...open.work.results[resultKey('steering','rod',position)],done:true,status:'gray'}]))};
  expect((await page.request.put(root+'/'+id,{data:{revision:open.revision,work:{...open.work,results,taskStates:{steering:'skipped'}},finish:true}})).status()).toBe(200);
});
test('API integration rejects an out-of-range result and makes repeated completion idempotent',async({page})=>{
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
  const completion={revision:saved.revision,work:{...saved.work,results,taskStates:{tires:'skipped'}},finish:true};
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
  const newer=await saveReport();
  expect([original.revision,newer.revision]).toEqual([1,2]);
  expect((await download(original.id)).equals(originalPdf)).toBe(true);
  expect((await download(newer.id)).equals(originalPdf)).toBe(false);
  type ArchivedReport={id:string;sessionId:string;data:{session:{work:{notes:string}}}};
  const archive=await (await page.request.get('/api/export')).json() as {reports:ArchivedReport[]};
  const snapshots=archive.reports.filter(row=>row.sessionId===id);
  expect(snapshots).toHaveLength(2);
  expect(snapshots.find(row=>row.id===original.id)?.data.session.work.notes).toBe('');
  expect(snapshots.find(row=>row.id===newer.id)?.data.session.work.notes).toBe('Corrected tire service note.');
});
test('captures live mobile, tablet and desktop widths with both themes and checks accessibility',async({page})=>{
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
  const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(results.violations.map(item=>({id:item.id,targets:item.nodes.map(node=>node.target)}))).toEqual([]);
  // The theme follows the system by default (Settings can pin it).
  await page.emulateMedia({colorScheme:'dark'});
  await page.screenshot({path:'evidence/garage-1440-dark.png',fullPage:true});
  for(const width of [360,390,768]){
    await page.setViewportSize({width,height:width>500?980:860});
    await page.screenshot({path:`evidence/garage-${width}-dark.png`});
  }
});

test('historical positions, replacement grouping and stock consumption are isolated and repeatable',async({page})=>{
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
});


test('mobile recording advances one position at a time and preserves an uninspected corner',async({page})=>{
  await page.setViewportSize({width:390,height:860});
  const id=crypto.randomUUID();
  const path='/api/vehicle/camry/sessions';
  const create=await page.request.post(path,{data:{id,historical:false,tasks:[{id:'tires',reason:'Touch workflow',milestone:null}],
    work:work.parse({date:localDate(),odometer:80020,performedBy:'DIY'})}});
  expect(create.status()).toBe(201);
  await openGarage(page);
  await page.getByRole('button',{name:/^Resume/}).first().click();
  const next=(corner:string)=>page.getByRole('button',{name:'Next: '+corner,exact:true});
  const current=(corner:string)=>page.getByRole('button',{name:corner+', current',exact:true});
  await expect(current('Left front')).toHaveAttribute('aria-pressed','true');
  await expect(page.getByRole('tab')).toHaveCount(0);
  const measure=async(value:string)=>{
    for(const zone of ['Inner','Center','Outer'])await page.getByLabel(zone+' (/32)',{exact:true}).fill(value);
  };
  await measure('7');
  const bounds=await next('Right front').boundingBox();
  expect(bounds!.height).toBeGreaterThanOrEqual(48);
  expect(bounds!.y+bounds!.height).toBeLessThanOrEqual(860);
  await page.getByLabel('Cold (psi)',{exact:true}).fill('34');
  await page.getByRole('button',{name:'Close',exact:true}).first().click();
  await openGarage(page);
  await page.getByRole('button',{name:/^Resume/}).first().click();
  await expect(current('Left front')).toHaveAttribute('aria-pressed','true');
  await expect(page.getByLabel('Cold (psi)',{exact:true})).toHaveValue('34');
  for(const corner of ['Right front','Left rear','Right rear']){
    await next(corner).click();
    await expect(current(corner)).toHaveAttribute('aria-pressed','true');
    if(corner!=='Right front')await measure(corner==='Left rear'?'6':'7');
  }
  await page.getByRole('button',{name:'Review',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Review',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Finish',exact:true}).click();
  await expect.poll(async()=>(await (await page.request.get(path+'/'+id)).json()).session.status).toBe('finished');
  const result=(await (await page.request.get(path+'/'+id)).json()).session;
  expect(result.status).toBe('finished');
  expect(result.work.taskStates.tires).toBe('skipped');
  expect(result.work.results[resultKey('tires',tireStep,'Right front')].status).toBe('gray');
  expect(result.work.results[resultKey('tires',tireStep,'Left front')].readings.center).toBe(7);
});
