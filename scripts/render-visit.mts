/* eslint-disable @typescript-eslint/no-explicit-any -- dev render script: dynamic imports of app modules */
// Synthetic visit render (Camry or CR-V). The visit exists only in this browser: added to GET responses, its saves answered in the browser, every other write aborted.
// node --import tsx scripts/render-visit.mts <car> <tasks,comma> <stepRegex> <outName> [light|dark] [record-task]
import { chromium } from '@playwright/test';
const m1:any=await import('../src/domain/model'),m2:any=await import('../src/ui/journey-steps'),m3:any=await import('../src/content/catalog');
const sessionSchema=(m1.session??m1.default.session),journeySteps=(m2.journeySteps??m2.default.journeySteps),catalog=(m3.catalog??m3.default.catalog);
const [car,taskList,stepPattern,name,schemeArg,recordTask]=process.argv.slice(2);
const base=process.env.GARAGE_URL??'http://127.0.0.1:8031',out=process.env.GARAGE_SHOTS??'test-results/visits',scheme=(schemeArg??'light') as 'light'|'dark';
const template=await (await fetch(`${base}/api/vehicle/crv/sessions/${process.env.GARAGE_TEMPLATE??'a303a3d2-a9aa-4277-99fd-0fd13b2c3300'}`)).json();
const id='0b0c0f7e-7b6a-4d2c-9a55-3c0b9f0d6a78';
const task0=template.session.tasks[0];
let fake=sessionSchema.parse({...template.session,id,vehicleId:car,tasks:taskList.split(',').map(t=>({...task0,procedure:catalog[car][t],reason:'Synthetic test',milestone:null,...(t===recordTask&&{mode:'record'})})),
  work:{...template.session.work,plan:2,results:{},taskStates:{},resets:[],cursor:0,stage:'work',notes:'',code:'',oilLife:null}});
const rows=journeySteps(fake);
const re=new RegExp(stepPattern,'i');
const at=rows.findIndex((r:any)=>re.test(r.step.label)||(r.step.guide?.checklist??[]).some((l:any)=>re.test(typeof l==='string'?l:l.label)));
console.log('screens',rows.map((r:any,i:number)=>`${i===at?'*':''}${r.step.label}`).join(' > '));
fake={...fake,work:{...fake.work,cursor:Math.max(0,at)}};
const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block',colorScheme:scheme});
await context.route('**/api/**',async route=>{
  const request=route.request(),url=request.url();
  if(url.includes(id)){
    if(request.method()==='PUT')fake={...fake,revision:fake.revision+1,work:request.postDataJSON().work};
    else if(request.method()!=='GET')return route.abort();
    if(/\/media|\/photos/.test(url))return route.fulfill({status:200,contentType:'application/json',body:'[]'});
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(request.method()==='PUT'?fake:{...template,session:fake})});
  }
  if(request.method()!=='GET')return route.abort();
  const response=await route.fetch();
  if(!new RegExp(`/api/vehicle/${car}$`).test(url.split('?')[0]))return route.fulfill({response});
  const body=await response.json();
  return route.fulfill({response,body:JSON.stringify({...body,sessions:[fake,...body.sessions.filter((s:any)=>s.status!=='draft')]})});
});
const page=await context.newPage();
const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
await page.goto(base+'/?car='+car);await page.waitForTimeout(5000);
await page.getByRole('button',{name:/^Resume/}).first().click();await page.waitForTimeout(4000);
await page.screenshot({path:`${out}/${name}-${scheme}.png`});
await page.screenshot({path:`${out}/${name}-${scheme}-full.png`,fullPage:true});
console.log('h1',await page.locator('h1').allTextContents(),'errors',errors);
await browser.close();
