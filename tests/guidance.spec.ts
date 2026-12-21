import {expect,test} from '@playwright/test';
import sharp from 'sharp';
import type {Session} from '../src/domain/model';
import { button,clearDrafts,closeDialogs,finish,nextStep,onlyTask,openGarage,prepareButton,showPhotos } from './helpers';

const ftLbs=(value:number)=>`${value} ft\u2011lbs`;
const createdSession=(page:import('@playwright/test').Page,root:string)=>
  page.waitForResponse(response=>response.url().endsWith(root+'/sessions')&&response.request().method()==='POST');

// Owner decision 2026-12-03: the oil change is a guided walkthrough with its specs and stop conditions inside the steps;
// recording without the guide stays available. Synthetic data on a disposable database.
test('guides the Camry oil change with specs, stop conditions and step photos on a phone',async({page,request})=>{
  test.setTimeout(240_000);
  const root='/api/vehicle/camry';
  await clearDrafts(request,'camry');
  await page.setViewportSize({width:390,height:844});
  await openGarage(page,'camry');
  await onlyTask(page,'Oil change','Change oil and filter');
  const created=createdSession(page,root);
  await prepareButton(page).click();
  const draft:Session=await (await created).json();
  expect(draft.tasks.map(task=>[task.procedure.id,task.mode??'guided'])).toEqual([['oil-filter','guided']]);
  await expect(page.getByText('4.8 qt needed',{exact:false})).toBeVisible();
  await button(page,'Start oil change').click();
  const heading=page.getByRole('heading',{level:1});
  await expect(heading).toHaveText('Raise the car');
  await expect(page.getByText(/Never go under a car on the jack alone/)).toBeVisible();
  await expect(page.getByText(/technician|record instead|not verified|driveway|level floor/i)).toHaveCount(0);
  const gallery=await showPhotos(page);
  await expect(gallery.getByRole('button',{name:/^Full screen: Front center jack point/})).toBeVisible();
  await gallery.getByRole('button',{name:'Next image',exact:true}).click();
  await gallery.getByRole('img',{name:/^Front center lift point/}).first().evaluate((image:HTMLImageElement)=>image.decode());
  await gallery.getByRole('button',{name:/^Full screen: Front center lift point/}).click();
  await expect(page.getByRole('dialog').getByRole('img',{name:/^Front center lift point/}).first()).toBeVisible();
  await closeDialogs(page);

  await nextStep(page,'Change the oil filter and refit the drain plug');
  await expect(page.getByText(ftLbs(30),{exact:true})).toBeVisible();
  await expect(page.getByText(ftLbs(13),{exact:true})).toBeVisible();
  await expect(page.getByText(/N·m/)).toHaveCount(0);
  const image=await sharp({create:{width:320,height:240,channels:3,background:'#486251'}}).jpeg().toBuffer();
  const uploaded=page.waitForResponse(response=>response.url().includes('/media')&&response.request().method()==='POST');
  await button(page,'Photos').click();
  await page.locator('main input[type=file]').first().setInputFiles({name:'synthetic.jpg',mimeType:'image/jpeg',buffer:image});
  expect((await uploaded).ok()).toBe(true);

  await nextStep(page,'Refill and check for oil leaks');
  await expect(page.getByRole('checkbox',{name:'Run the engine in maintenance mode'})).toBeVisible();
  await expect(page.getByText('4.8 US qt',{exact:true})).toBeVisible();
  await finish(page,80000);

  const {session,photos}=await (await request.get(root+'/sessions/'+draft.id)).json();
  // The odometer is the latest reading (80,000 when the garage had none); the step photo carries the service's reading.
  expect(session).toMatchObject({status:'finished',work:{taskStates:{'oil-filter':'done'},taskEvidence:{'oil-filter':'guided'}}});
  expect(session.work.odometer).toBeGreaterThanOrEqual(80000);
  expect(photos).toEqual([expect.objectContaining({task:'oil-filter',step:expect.any(String),odometer:session.work.odometer})]);
});

test('records an oil change without the guide, with the owner’s values and no defaults',async({page,request})=>{
  test.setTimeout(180_000);
  const root='/api/vehicle/crv';
  await clearDrafts(request,'crv');
  await page.setViewportSize({width:390,height:844});
  await openGarage(page,'crv');
  await onlyTask(page,'Oil change','Change oil and filter');
  await button(page,'Change oil and filter details').click();
  await page.getByRole('dialog',{name:'Change oil and filter'}).getByRole('button',{name:'Without the guide',exact:true}).click();
  await closeDialogs(page);
  const created=createdSession(page,root);
  await prepareButton(page).click();
  const draft:Session=await (await created).json();
  expect(draft.tasks.map(task=>[task.procedure.id,task.mode])).toEqual([['oil-filter','record']]);
  await button(page,/^Start\b/).click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Change oil and filter');
  await expect(page.getByText(/technician|not verified/i)).toHaveCount(0);
  const torque=page.getByLabel('Drain plug torque (ft-lbs)');
  await expect(torque).toHaveValue('');
  await torque.fill('30');
  const washer=page.getByRole('group',{name:'New drain washer fitted'});
  await expect(washer.getByRole('button',{name:'Yes'})).toHaveAttribute('aria-pressed','false');
  await washer.getByRole('button',{name:'Yes'}).click();
  await expect(washer.getByRole('button',{name:'Yes'})).toHaveAttribute('aria-pressed','true');
  await button(page,'Work completed').click();
  await finish(page,60500);
  const {session}=await (await request.get(root+'/sessions/'+draft.id)).json() as {session:Session};
  expect(session).toMatchObject({status:'finished',work:{taskStates:{'oil-filter':'done'},taskEvidence:{'oil-filter':'recorded'},
    recordFields:{'oil-filter':{'washer-replaced':true}}}});
  // Stored in N·m, entered in ft-lbs.
  expect(session.work.recordFields['oil-filter']['drain-torque']).toBeCloseTo(40.7,0);
  expect(Object.keys(session.work.recordFields['oil-filter']).sort()).toEqual(['drain-torque','washer-replaced']);
});
