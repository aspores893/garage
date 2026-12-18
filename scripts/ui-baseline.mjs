// UI overhaul Slice 0: 390 px screenshots of every primary screen and one step of each guide family, plus tap-to-paint
// samples from the ?probe=1 probe. Run against a disposable garage only (scripts/dev-isolated.sh baseline 3031): it
// creates synthetic drafts and one synthetic finished record. Output goes to the gitignored evidence/ui-baseline/.
//   source ~/.local/share/homebase-garage-tools/env.sh && node scripts/ui-baseline.mjs [baseURL]
import { mkdir,writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from '@playwright/test';

const base=process.argv[2]??'http://127.0.0.1:3031';
const out='evidence/ui-baseline';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
const context=await browser.newContext({baseURL:base,viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:'light'});
const page=await context.newPage();
page.setDefaultTimeout(15000);
const api=context.request;
const today=new Date().toLocaleDateString('en-CA');
const shots=[];

// Never the stack's own app (dev :8030 or garage.home.arpa): this writes synthetic records.
if(/:8030\b|garage\.home\.arpa/.test(base))throw new Error('Use a disposable garage from scripts/dev-isolated.sh.');
const clearDrafts=async()=>{for(const car of ['camry','crv']){
  const {sessions}=await (await api.get('/api/vehicle/'+car)).json();
  for(const row of sessions.filter(row=>row.status==='draft'))await api.delete(`/api/vehicle/${car}/sessions/${row.id}`);
}};
await clearDrafts();
const overview=await (await api.get('/api/vehicle/camry')).json();

async function shot(name,{full=true}={}){
  await page.waitForTimeout(500);
  // Lazy images off screen never load in a screenshot pass, so wait at most 4 s.
  await page.evaluate(()=>Promise.race([new Promise(done=>setTimeout(done,4000)),
    Promise.all([...document.images].filter(image=>!image.complete&&image.loading!=='lazy').map(image=>image.decode().catch(()=>{})))]));
  await page.screenshot({path:`${out}/${name}.png`,fullPage:full});
  shots.push(name);console.log('shot',name);
}
const button=(name,exact=true)=>page.getByRole('button',{name,exact});
const nav=name=>page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('button',{name,exact:true});
const probe=[];
const collect=async()=>{if(page.url().startsWith(base))probe.push(...await page.evaluate(()=>window.__garageProbe??[]).catch(()=>[]));};
async function home(car){
  await collect();
  await page.goto('/?probe=1');
  await page.getByRole('heading',{name:'Garage',exact:true}).waitFor();
  await page.getByRole('group',{name:'Choose a vehicle'}).getByRole('button',{name:new RegExp('^'+(car==='crv'?'CR-V':'Camry'))}).click();
  await page.waitForTimeout(400);
}
const work=(odometer)=>({date:today,odometer,performedBy:'DIY',notes:'',results:{},taskStates:{},vendor:'',cost:null});

// Synthetic tire setup on both cars (rotation and tire inspection need one).
for(const [car,size,psi] of [['camry','205/65R16',35],['crv','235/60R18',33]]){
  const current=await (await api.get('/api/vehicle/'+car)).json();
  await api.put(`/api/vehicle/${car}/setup`,{data:{revision:current.setupRevision,data:{setId:randomUUID(),frontSize:size,rearSize:size,
    tireModel:'Synthetic baseline tire',direction:'unmarked',fit:'original-interchangeable',installedDate:'',installedMiles:null,frontPsi:psi,rearPsi:psi,
    pressureSource:'door-placard',oil:'',oilFilter:'',battery:'',fluids:'',preferences:''}}});
}
// One synthetic finished tire inspection, so History has a visit.
if(!overview.sessions.length){
  const id=randomUUID();const path='/api/vehicle/camry/sessions';
  await api.post(path,{data:{id,historical:false,tasks:[{id:'tires',reason:'Synthetic baseline',milestone:null}],work:{date:today,odometer:80000,performedBy:'DIY'}}});
  const saved=(await (await api.get(path+'/'+id)).json()).session;
  const measured={done:true,status:'gray',notes:'',followUp:'',readings:{inner:7,center:7,outer:7,psi:35}};
  const results=Object.fromEntries(['Left front','Right front','Left rear','Right rear'].map(p=>[`tires/grounded-tire/${p}`,measured]));
  const finish=await api.put(path+'/'+id,{data:{revision:saved.revision,work:{...saved.work,notes:'Synthetic baseline record.',results,taskStates:{tires:'skipped'}},finish:true}});
  console.log('history record',finish.status(),finish.ok()?'':await finish.text());
}

// Primary screens.
await home('camry');await shot('01-garage-camry');
await home('crv');await shot('02-garage-crv');
const checkIn=page.getByRole('button',{name:/^Update odometer/}).first();
if(await checkIn.count()){await checkIn.click();await page.getByRole('dialog').waitFor();await shot('03-check-in-crv',{full:false});await page.keyboard.press('Escape');}
await home('camry');
await nav('Service').click();await page.getByRole('textbox',{name:'Search services'}).waitFor();await shot('04-service-plan-camry');
await home('camry');await button('Oil change').click();await page.waitForTimeout(600);await shot('05-oil-shortcut-camry');
await button('Continue').click();await button('Start').waitFor();await shot('06-prepare-oil-camry');
await home('camry');await nav('History').click();await page.waitForTimeout(800);await shot('07-history-camry');
const visit=page.getByRole('main').getByRole('button').filter({hasText:/Tire/i}).first();
if(await visit.count()){await visit.click();await page.waitForTimeout(800);await shot('08-history-visit-camry');}
await home('camry');await nav('Library').click();await page.waitForTimeout(800);await shot('09-library-camry');
for(const [name,file] of [['Inventory','10-inventory-camry'],['Settings','11-settings-camry']]){
  await button('More options').click();
  await page.getByRole('menuitem',{name}).click();await page.waitForTimeout(800);await shot(file);
}

// Remove the oil draft made through the shortcut before the step captures.
await clearDrafts();

// One step of each guide family. The step is picked by title from the Steps list; the draft is removed afterwards.
const families=[
  ['camry','oil-filter',/drain plug/i,'oil'],
  ['camry','fluids',null,'under-hood-check'],
  ['camry','cabin-filter',null,'filter'],
  ['camry','transaxle',/drain/i,'drivetrain-fluid'],
  ['camry','engine-coolant',/drain/i,'coolant'],
  ['crv','steering',null,'inspection'],
  ['camry','tires',null,'tire-inspection'],
  ['camry','brakes',null,'wheel-area'],
  ['camry','rotate',/pattern|move/i,'rotation'],
];
let index=20;
for(const [car,task,title,family] of families){
  const id=randomUUID();const path=`/api/vehicle/${car}/sessions`;
  const created=await api.post(path,{data:{id,historical:false,tasks:[{id:task,reason:'Synthetic baseline',milestone:null}],work:{date:today,odometer:car==='crv'?60000:80000,performedBy:'DIY'}}});
  if(!created.ok()){console.log('skip',task,created.status(),await created.text());continue;}
  try{
  await home(car);
  await page.getByRole('button',{name:/^Resume/}).first().click();
  const start=button('Start');
  if(await start.isVisible().catch(()=>false))await start.click();
  await page.getByRole('heading',{level:1}).waitFor();
  const steps=button('Steps');
  if(await steps.isVisible().catch(()=>false)){
    await steps.click();
    const list=page.getByRole('dialog',{name:'Service steps'}).getByRole('button');
    const names=await list.allInnerTexts();
    let pick=title?names.findIndex(text=>title.test(text)):-1;
    if(pick<0)pick=Math.min(2,names.length-1);
    await list.nth(pick).click();
  }
  await shot(`${index++}-step-${family}-${car}`);
  }catch(error){console.log('failed',family,String(error).split('\n')[0]);await page.screenshot({path:`${out}/failed-${family}.png`});}
  await api.delete(`${path}/${id}`);
}

await collect();
await writeFile(`${out}/probe.json`,JSON.stringify({base,date:today,viewport:'390x844',samples:probe},null,1));
const sorted=probe.map(s=>s.ms).sort((a,b)=>a-b);
console.log('probe samples',sorted.length,'median',sorted[Math.floor(sorted.length/2)],'p90',sorted[Math.floor(sorted.length*.9)]);
await browser.close();
