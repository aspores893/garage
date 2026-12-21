import {expect,test} from '@playwright/test';
import type {Session} from '../src/domain/model';
import { clearDrafts,openGarage,openJobTasks,openPlanner,openStepList,prepareButton,showPhotos } from './helpers';

test('the Camry coolant job covers both circuits, resumes where it stopped and shows the step photos',async({page,request},testInfo)=>{
  test.setTimeout(180_000);
  const root='/api/vehicle/camry';
  await clearDrafts(request,'camry');
  await page.setViewportSize({width:390,height:844});
  await openGarage(page,'camry');
  await openPlanner(page,'Coolant change');
  const tasks=await openJobTasks(page,'Coolant change');
  const engine=tasks.getByRole('checkbox',{name:'Replace engine coolant',exact:true});
  const inverter=tasks.getByRole('checkbox',{name:'Replace inverter coolant',exact:true});
  await expect(engine).toBeChecked();
  await expect(inverter).toBeChecked();
  await inverter.uncheck();
  await expect(engine).toBeChecked();
  await expect(prepareButton(page)).toHaveText('Prepare 1 task');
  await inverter.check();
  await page.screenshot({path:testInfo.outputPath('camry-coolant-plan-390.png')});

  const created=page.waitForResponse(response=>response.url().endsWith(root+'/sessions')&&response.request().method()==='POST');
  await prepareButton(page).click();
  const response=await created;
  expect(response.ok()).toBe(true);
  const draft:Session=await response.json();
  try{
    expect(draft.tasks.map(task=>task.procedure.id)).toEqual(['engine-coolant','inverter']);
    await expect(page.getByRole('heading',{level:1})).toHaveText('Prepare');
    await page.getByRole('button',{name:'Start coolant change',exact:true}).click();
    const heading=page.getByRole('heading',{level:1});
    await expect(heading).toHaveText('Open the engine coolant caps');
    // One visit: the step list holds both circuits' screens, grouped by where the car is.
    const list=await openStepList(page);
    await expect(list.getByRole('heading',{name:'Car raised',exact:true})).toBeVisible();
    await expect(list.getByRole('button',{name:/^Bleed the inverter coolant Replace inverter coolant$/})).toBeVisible();
    await list.getByRole('button',{name:/^Open the inverter reservoir\b/}).click();
    await expect(heading).toHaveText('Open the inverter reservoir');
    await page.getByRole('button',{name:'Next: Raise the car',exact:true}).click();
    await expect(heading).toHaveText('Raise the car');
    await page.getByRole('button',{name:'Save and quit',exact:true}).click();
    await expect(page.getByRole('button',{name:/^Resume\b/})).toBeVisible();
    const saved:Session=(await (await request.get(root+'/sessions/'+draft.id)).json()).session;
    expect(saved.work.taskStates['engine-coolant']).not.toBe('done');
    await page.getByRole('button',{name:/^Resume\b/}).click();
    await expect(heading).toHaveText('Raise the car');
    await openStepList(page,'Open the inverter reservoir');
    await expect(heading).toHaveText('Open the inverter reservoir');

    const gallery=await showPhotos(page);
    const slides=gallery.locator('[aria-roledescription="slide"]');
    expect(await slides.count()).toBeGreaterThan(1);
    const full=gallery.getByRole('button',{name:/^Full screen: /});
    const firstName=await full.getAttribute('aria-label');
    await gallery.getByRole('button',{name:'Next image',exact:true}).click();
    await expect(full).not.toHaveAttribute('aria-label',firstName!);
    await gallery.screenshot({path:testInfo.outputPath('camry-coolant-carousel-390.png')});
    await full.click();
    const zoom=page.getByRole('dialog');
    await expect(zoom).toBeVisible();
    await zoom.getByRole('button',{name:'Next image',exact:true}).click();
    await zoom.getByRole('button',{name:'Close',exact:true}).click();
    await expect(zoom).toHaveCount(0);
  }finally{
    expect((await request.delete(root+'/sessions/'+draft.id)).ok()).toBe(true);
  }
});
