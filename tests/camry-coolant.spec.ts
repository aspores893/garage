import {expect,test} from '@playwright/test';
import type {Session} from '../src/domain/model';
import { openPlanner,prepareButton } from './helpers';

test('the Camry coolant visit resumes both circuits and shows one ordered carousel per step',async({page,request},testInfo)=>{
  const root='/api/vehicle/camry';
  const {sessions}=await (await request.get(root)).json();
  test.skip(sessions.some((row:Session)=>row.status==='draft'),'Use a disposable Camry database with no draft.');
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await openPlanner(page,'Coolant change');
  const engine=page.getByRole('checkbox',{name:'Replace engine coolant',exact:true});
  const inverter=page.getByRole('checkbox',{name:'Replace inverter coolant',exact:true});
  await expect(engine).toBeChecked();
  await expect(inverter).toBeChecked();
  await inverter.uncheck();
  await expect(engine).toBeChecked();
  await inverter.check();
  await expect(page.getByRole('heading',{level:2,name:'Coolant change'})).toBeVisible();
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
    await page.getByRole('button',{name:'Service steps',exact:true}).click();
    const stepList=page.getByRole('dialog').last();
    await expect(stepList.getByRole('heading',{name:'Replace inverter coolant',exact:true})).toBeVisible();
    await stepList.getByRole('button',{name:'Get the coolant, hose and pan',exact:true}).last().click();
    await page.getByRole('button',{name:/^Next: /}).click();
    await expect(page.getByRole('heading',{level:1})).toHaveText('Take off the inverter reservoir cap');
    await page.getByRole('button',{name:'Close',exact:true}).first().click();
    await expect(page.getByRole('navigation',{name:'Mobile navigation'})).toBeVisible();
    const saved:Session=(await (await request.get(root+'/sessions/'+draft.id)).json()).session;
    expect(Object.keys(saved.work.results)).toEqual(['inverter/coolant-parts/Vehicle']);
    expect(saved.work.taskStates['engine-coolant']).not.toBe('done');
    await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('button',{name:'Garage',exact:true}).click();
    await page.getByRole('button',{name:/^Resume engine and inverter coolant/i}).click();
    await expect(page.getByRole('heading',{level:1})).toHaveText('Take off the inverter reservoir cap');

    const gallery=page.getByRole('group',{name:'Reference images',exact:true});
    await expect(gallery).toHaveCount(1);
    await expect(gallery.getByRole('button',{name:/^Full screen: Separate inverter coolant reservoir/})).toBeVisible();
    await gallery.getByRole('button',{name:'Next image',exact:true}).click();
    const slide=gallery.getByRole('button',{name:'Full screen: Caps on the two Prius reservoirs'});
    await expect(slide).toBeVisible();
    await gallery.getByRole('img',{name:'Caps on the two Prius reservoirs'}).evaluate((img:HTMLImageElement)=>img.decode());
    await expect(page.getByRole('button',{name:'Two reservoirs on the Prius',exact:true})).toHaveCount(0);
    await gallery.screenshot({path:testInfo.outputPath('camry-coolant-carousel-390.png')});
    await slide.click();
    const zoom=page.getByRole('dialog');
    await expect(zoom.getByText(/the taller reservoir is for the inverter/)).toBeVisible();
    await zoom.getByRole('button',{name:'Next image',exact:true}).click();
    await expect(zoom.getByRole('img',{name:'Inverter reservoir reference marks'})).toBeVisible();
    await zoom.getByRole('button',{name:'Close',exact:true}).click();
    await expect(gallery.getByRole('button',{name:'Full screen: Inverter reservoir reference marks'})).toBeVisible();
  }finally{
    expect((await request.delete(root+'/sessions/'+draft.id)).ok()).toBe(true);
  }
});
