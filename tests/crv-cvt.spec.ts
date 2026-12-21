import {expect,test,type Page} from '@playwright/test';
import type {Session} from '../src/domain/model';
import { button,clearDrafts,closeDialogs,finish,howItsDone,openGarage,openJobTasks,openPlanner,openStepList,prepareButton,showPhotos } from './helpers';

const endpoint='/api/vehicle/crv/sessions';
const ftLbs=(value:number)=>`${value} ft\u2011lbs`;

async function openLibraryGuide(page:Page,query:string,title:string){
  await button(page,'Search guides').click();
  await page.getByRole('textbox',{name:'Search guides'}).fill(query);
  await button(page,title).click();
  const guide=page.getByRole('dialog',{name:title});
  await expect(guide).toBeVisible();
  return guide;
}

test('illustrates, guides and records the CR-V CVT drain and refill',async({page,request},testInfo)=>{
  test.setTimeout(240_000);
  await clearDrafts(request,'crv');
  await page.setViewportSize({width:390,height:844});
  await openGarage(page,'crv');
  const library=await openLibraryGuide(page,'CVT fluid','Replace CVT fluid');
  await library.getByRole('img',{name:'Removing the lower access panel'}).first().evaluate((image:HTMLImageElement)=>image.decode());
  await closeDialogs(page);
  await openGarage(page,'crv');

  await openPlanner(page,'CVT fluid change');
  await expect((await openJobTasks(page,'CVT fluid change')).getByRole('checkbox',{name:'Replace CVT fluid',exact:true})).toBeChecked();
  const preview=await howItsDone(page,'Replace CVT fluid');
  await expect(preview.getByText('This is a 2017 front-wheel-drive CR-V',{exact:false}).first()).toBeVisible();
  await closeDialogs(page);

  const created=page.waitForResponse(res=>res.url().endsWith(endpoint)&&res.request().method()==='POST');
  await prepareButton(page).click();
  const started=await created;
  expect(started.ok(),await started.text()).toBe(true);
  const draft:Session=await started.json();
  expect(draft.tasks.map(task=>[task.procedure.id,task.mode??'guided'])).toEqual([['cvt','guided']]);
  for(const supply of ['CVT drain bolt washer','CVT check bolt seal','Honda HCF-2'])
    await expect(page.getByText(supply,{exact:true}).first()).toBeVisible();
  await button(page,'Start CVT fluid change').click();
  await page.setViewportSize({width:320,height:740});
  const heading=page.getByRole('heading',{level:1});
  const next=async(title:string)=>{
    await button(page,/^Next: /).click();
    await expect(heading).toHaveText(title);
  };
  await expect(heading).toHaveText('Warm up the engine');
  await expect(page.getByText(/white cap marked HCF-2/)).toBeVisible();
  // The step list jumps ahead and back.
  const list=await openStepList(page);
  await expect(list.getByRole('button',{name:/^Run the CVT pump\b/})).toBeVisible();
  await list.getByRole('button',{name:/^Drain the CVT\b/}).click();
  await expect(heading).toHaveText('Drain the CVT');
  await openStepList(page,'Warm up the engine');
  await expect(heading).toHaveText('Warm up the engine');

  await next('Raise the car');
  await next('Remove the CVT access panel');
  const gallery=await showPhotos(page);
  const bolt=gallery.getByRole('button',{name:'Full screen: CVT drain bolt, square recess'});
  for(let i=0;i<8&&!(await bolt.isVisible());i++)await gallery.getByRole('button',{name:'Next image',exact:true}).click();
  await bolt.click();
  const full=page.getByRole('dialog');
  await full.getByRole('img',{name:'CVT drain bolt, square recess'}).first().evaluate((image:HTMLImageElement)=>image.decode());
  await full.getByRole('button',{name:'Close',exact:true}).click();
  await page.screenshot({path:testInfo.outputPath('cvt-bolts-320.png')});

  await next('Drain the CVT');
  await expect(page.getByText('Drain time: at least 5 minutes',{exact:true})).toBeVisible();
  await expect(page.getByText(ftLbs(36),{exact:true})).toBeVisible();
  await expect(page.getByText(/N·m/)).toHaveCount(0);
  await next('Fill and set the CVT level');
  await expect(page.getByText('Owner’s manual AWD amount, for reference: 4.5 US qt (4.3 L)',{exact:true})).toBeVisible();
  await expect(page.getByText('Service manual AWD amount, for reference: 4.2 L',{exact:true})).toBeVisible();
  await expect(page.getByText(ftLbs(15),{exact:true})).toBeVisible();
  await next('Lower the car');
  await next('Run the CVT pump');
  await expect(page.getByText(/at least 15 seconds in a row/)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.screenshot({path:testInfo.outputPath('cvt-pump-320.png')});
  await next('Raise the car');
  await next('Recheck the CVT level');
  await finish(page,60200);
  const {session}=await (await request.get(`${endpoint}/${draft.id}`)).json();
  expect(session).toMatchObject({status:'finished',work:{taskStates:{cvt:'done'},taskEvidence:{cvt:'guided'},resets:[]}});
});
