import {expect,test} from '@playwright/test';
import type {Session} from '../src/domain/model';
import { button,clearDrafts,closeDialogs,finish,howItsDone,openGarage,openJobTasks,openPlanner,prepareButton,showPhotos } from './helpers';

const endpoint='/api/vehicle/crv/sessions';
const ftLbs=(value:number)=>`${value} ft\u2011lbs`;

test('guides and records the CR-V rear differential fluid change',async({page,request},testInfo)=>{
  test.setTimeout(240_000);
  await clearDrafts(request,'crv');
  await page.setViewportSize({width:390,height:844});
  await openGarage(page,'crv');
  const title='Replace rear differential fluid';
  const housing='Rear differential housing between the rear axles';

  await button(page,'Search guides').click();
  await page.getByRole('textbox',{name:'Search guides'}).fill('rear differential fluid');
  await button(page,title).click();
  await expect(page.getByRole('dialog',{name:title}).getByRole('img',{name:housing}).first()).toBeAttached();
  await closeDialogs(page);
  await openGarage(page,'crv');

  await openPlanner(page,'Rear differential fluid change');
  await expect((await openJobTasks(page,'Rear differential fluid change')).getByRole('checkbox',{name:title,exact:true})).toBeChecked();
  const preview=await howItsDone(page,title);
  await expect(preview.getByRole('img',{name:housing}).first()).toBeAttached();
  await closeDialogs(page);

  const created=page.waitForResponse(res=>res.url().endsWith(endpoint)&&res.request().method()==='POST');
  await prepareButton(page).click();
  const started=await created;
  expect(started.ok(),await started.text()).toBe(true);
  const draft:Session=await started.json();
  expect(draft.tasks.map(task=>[task.procedure.id,task.mode??'guided'])).toEqual([['diff','guided']]);
  for(const supply of ['Differential drain seal','Differential fill seal','Honda DPSF-II'])
    await expect(page.getByText(supply,{exact:true}).first()).toBeVisible();

  await button(page,'Start rear differential fluid change').click();
  const heading=page.getByRole('heading',{level:1});
  const next=async(name:string)=>{
    await button(page,/^Next: /).click();
    await expect(heading).toHaveText(name);
  };
  await expect(heading).toHaveText('Check that the AWD warning is off');
  await next('Raise the car');
  await next('Drain the differential');
  await expect(page.getByText(/Loosen only the two square-hole plugs/)).toBeVisible();
  await expect(page.getByText(ftLbs(35),{exact:true})).toBeVisible();
  const gallery=await showPhotos(page);
  await gallery.getByRole('img',{name:housing}).evaluate((image:HTMLImageElement)=>image.decode());
  await gallery.getByRole('button',{name:'Next image',exact:true}).click();
  await gallery.getByRole('button',{name:'Next image',exact:true}).click();
  await gallery.getByRole('button',{name:'Full screen: Honda fill plug (A) and new sealing washer (B)'}).click();
  const full=page.getByRole('dialog');
  await full.getByRole('img',{name:'Honda fill plug (A) and new sealing washer (B)'}).first().evaluate((image:HTMLImageElement)=>image.decode());
  await full.getByRole('button',{name:'Close',exact:true}).click();
  await page.screenshot({path:testInfo.outputPath('diff-plugs-390.png')});

  await next('Fill the differential');
  await expect(page.getByText('Owner’s manual amount, for reference: 1.32 US qt (1.247 L)',{exact:true})).toBeVisible();
  await expect(page.getByText('Service manual amount, for reference: 1.2 L',{exact:true})).toBeVisible();
  await expect(page.getByText(/N·m/)).toHaveCount(0);
  await page.getByRole('main').getByLabel('Fluid added').first().fill('1.21');
  await page.screenshot({path:testInfo.outputPath('diff-fill-390.png')});
  await next('Lower the car');
  await next('Run Honda’s AWD check');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await finish(page,60200);

  const {session}=await (await request.get(`${endpoint}/${draft.id}`)).json() as {session:Session};
  expect(session).toMatchObject({status:'finished',work:{taskStates:{diff:'done'},taskEvidence:{diff:'guided'},resets:[]}});
  expect(Object.values(session.work.results).some(result=>result.readings?.['amount-added']===1.21)).toBe(true);
});
