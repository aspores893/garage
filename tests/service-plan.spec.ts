import {expect,test} from '@playwright/test';
import type {Session} from '../src/domain/model';
import { button,clearDrafts,openGarage,openPlanner,prepareButton } from './helpers';

test('Advanced plan search starts an off-schedule task on its own',async({page,request},testInfo)=>{
  test.setTimeout(120_000);
  const root='/api/vehicle/crv';
  await clearDrafts(request,'crv');
  await page.setViewportSize({width:390,height:844});
  await openGarage(page,'crv');
  await openPlanner(page);
  await button(page,'Advanced').click();
  // Unticking every due row leaves only the off-schedule task found through search.
  for(let checked=page.getByRole('main').getByRole('checkbox',{checked:true}),i=0;i<40&&await checked.count();i++)await checked.first().uncheck();
  await button(page,'Search jobs').click();
  await page.getByRole('textbox',{name:'Search jobs'}).fill('spark plugs');
  const plugs=page.getByRole('checkbox',{name:'Replace spark plugs',exact:true});
  await plugs.check();
  await expect(prepareButton(page)).toHaveText('Prepare 1 task');
  await page.screenshot({path:testInfo.outputPath('off-schedule-plan-390.png')});
  const created=page.waitForResponse(response=>response.url().endsWith(root+'/sessions')&&response.request().method()==='POST');
  await prepareButton(page).click();
  const response=await created;
  expect(response.ok()).toBe(true);
  const manual=await response.json() as Session;
  try {
    expect(manual.tasks.map(task=>task.procedure.id)).toEqual(['plugs']);
    await button(page,/^Start\b/).click();
    await expect(page.getByRole('heading',{level:1})).toBeVisible();
    await expect(button(page,/^(Next: .+|Review)$/)).toBeVisible();
  } finally {
    expect((await request.delete(root+'/sessions/'+manual.id)).ok()).toBe(true);
  }
});
