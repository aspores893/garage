/* Run against a disposable, empty database. This script creates synthetic service records. */
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:390,height:844},baseURL:process.env.GARAGE_TEST_URL});
const version=process.env.GARAGE_MEASURE??'content';
const edited=version==='content';
const modern=version!=='before';
const root='/api/vehicle/';
const date='2026-11-30';
const metrics={};
const btn=name=>page.getByRole('button',{name,exact:true}).first();
const option=name=>page.getByRole('option',{name,exact:true});
const fields=label=>page.getByLabel(label,{exact:true}).first();
let clicks=0,fieldsEdited=0,offscreen=0;
async function target(l){const b=await l.boundingBox();if(b&&(b.y<60||b.y+b.height>785))offscreen++;}
async function tap(l){await target(l);await l.click();clicks++;}
async function fill(l,v){await target(l);await l.fill(v);fieldsEdited++;}
async function measure(name,action){clicks=fieldsEdited=offscreen=0;const t=performance.now();await action();metrics[name]={clicks,fieldEdits:fieldsEdited,controlsOutsideWorkArea:offscreen,ms:Math.round(performance.now()-t)};}
async function home(vid='camry'){await page.goto('/');await page.evaluate(v=>localStorage.setItem('garage.vehicle',v),vid);await page.reload();await page.locator('main h1').first().waitFor();}
async function fixture(task,vid='camry',extra={}){
 const id=crypto.randomUUID(),res=await page.request.post(root+vid+'/sessions',{data:{id,historical:false,work:{date,odometer:80000,performedBy:'DIY',...extra},tasks:[{id:task,reason:'Scripted workflow',milestone:null}]}});
 if(!res.ok())throw Error(await res.text());return id;
}
async function resume(vid){await home(vid);await btn('Resume session').click();await btn(edited?'Review session':'Task outline').waitFor();}
try{
 await home();
 await measure('Start routine oil and filter session',async()=>{
 if(modern){await tap(btn('Oil change'));}else{await tap(btn('Plan service'));await tap(btn('Add other work'));await tap(page.getByRole('combobox',{name:'Add catalog task'}));await tap(option('Replace engine oil and filter'));await tap(btn('Add task'));}
 await tap(btn('Start session'));await btn(edited?'Review session':'Task outline').waitFor();
 });
 await home('crv');
 await measure('Build Honda B167 plan',async()=>{await tap(btn(modern?'Enter Minder code':'Plan service'));await fill(fields(edited?'Dashboard code':'Observed code'),'B167');if(!modern)await tap(btn('Generate checklist'));await page.getByRole('checkbox',{name:'Include Replace brake fluid',exact:true}).waitFor();});
 await home();
 await measure('Prepare Toyota 80,000-mile service',async()=>{await tap(btn('Service'));await tap(btn(edited?'By mileage':'Choose milestone'));if(!edited)await tap(btn('Generate checklist'));await tap(edited?btn('Tools and parts'):modern?btn('Prepare tools and parts'):page.getByRole('button',{name:/^Tools and supplies/}).first());});
 await home('crv');
 await measure('Find AWD CVT fluid specification',async()=>{if(modern){await tap(btn('Fluid specifications'));}else{await tap(btn('Library'));await fill(fields('Search procedures and specifications'),'HCF-2');await tap(page.getByRole('button',{name:/Replace AWD CVT fluid/}));}await page.getByText(/4.5 US qt/).first().waitFor();});
 await fixture('tires');await resume('camry');
 await measure('Inspect four tires with three matching depths and cold pressure',async()=>{
 for(let i=0;i<4;i++){await fill(fields('Inner tread (/32 in)'),'7');
 if(modern){await tap(btn('Same across this tire'));}else{await fill(fields('Center tread (/32 in)'),'7');await fill(fields('Outer tread (/32 in)'),'7');}
 await fill(fields('Cold pressure (psi)'),'34');if(modern){await tap(page.getByRole('button',{name:/^✓ Acceptable & (next|review)$/}));}else{await tap(page.getByRole('button',{name:/^✓ Acceptable$/}));await tap(btn(i===3?'Record & review':'Record & next'));}}
 await page.getByRole('heading',{name:'Session review'}).waitFor();
 });
 await measure('Finish and generate PDF from review',async()=>{await tap(btn('Finish session'));await btn('Correct record').waitFor();await tap(btn('Generate PDF'));await page.getByRole('link',{name:'Download PDF'}).waitFor();});
 await fixture('brakes');await resume('camry');
 await measure('Inspect and measure both front brakes',async()=>{for(let i=0;i<2;i++){await fill(fields('Inboard pad (mm)'),'7');await fill(fields('Outboard pad (mm)'),'8');if(modern){await tap(page.getByRole('button',{name:/^✓ Acceptable & (next|review)$/}));}else{await tap(page.getByRole('button',{name:/^✓ Acceptable$/}));await tap(btn('Record & next'));}}});
 const earlier=await fixture('cv','crv',{date:'2026-10-10',odometer:59000});const png=await sharp({create:{width:100,height:75,channels:3,background:'#42576a'}}).png().toBuffer();
 await page.request.post(root+'crv/sessions/'+earlier+'/media',{multipart:{id:crypto.randomUUID(),task:'cv',step:'boot',position:'LF outer',kind:'photo',notes:'Outer boot fold',file:{name:'earlier.png',mimeType:'image/png',buffer:png}}});
 await fixture('cv','crv');await home('crv');
 await measure('Resume interrupted session',async()=>{await tap(btn('Resume session'));await btn(edited?'Review session':'Task outline').waitFor();});
 await measure('Record and photograph damaged CV boot',async()=>{await tap(page.getByRole('button',{name:/^× Action required$/}));if(!await fields('Step notes').isVisible())await tap(btn('Add note'));await fill(fields('Step notes'),'Split in outer boot');await tap(btn('Photos'));await fields('Choose image').setInputFiles({name:'current.png',mimeType:'image/png',buffer:png});fieldsEdited++;await tap(btn('Upload'));await (edited?btn('Remove current.png'):page.getByText('current.png',{exact:true})).waitFor();});
 await measure('Compare current and earlier photo once photo panel is open',async()=>{await page.locator('img[src$="/thumb"]').nth(1).waitFor();await tap(page.getByRole('button',{name:/Zoom photo from/}).nth(1));await btn('Close').waitFor();await tap(btn('Close'));});
 const entry={id:crypto.randomUUID(),vehicleId:'crv',kind:'issue',title:'Axle boot follow-up',date,odometer:60000,notes:'Recheck the outer boot fold.',state:'Open',component:'cv',position:'LF outer',quantity:null,unit:'',cents:null,sku:'',vendor:'',link:'',revision:0};
 await page.request.put(root+'crv/entries',{data:entry});await home('crv');
 await measure('Review and resolve existing issue',async()=>{if(modern){await tap(btn('Open findings'));await tap(btn('Resolve finding'));await tap(btn('Save resolution'));}else{await tap(btn('History'));await tap(page.getByRole('combobox',{name:'Record type'}));await tap(option('Issues'));await tap(btn('Edit Axle boot follow-up'));await tap(page.getByRole('combobox',{name:'Status'}));await tap(option('Resolved'));await tap(btn('Save record'));}await page.getByText(/^Resolved /).first().waitFor();});
}finally{await writeFile('evidence/workflows-'+version+'.json',JSON.stringify(metrics,null,2)+'\n');await browser.close();}
