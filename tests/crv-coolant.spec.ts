import {expect,test} from '@playwright/test';
import type {Session} from '../src/domain/model';
import { clearDrafts,finish,openGarage,openPlanner,prepareButton,showPhotos } from './helpers';

test('guides and records the CR-V radiator drain-and-fill',async({page,request},testInfo)=>{
  test.setTimeout(180_000);
  const endpoint='/api/vehicle/crv';
  await clearDrafts(request,'crv');
  await page.setViewportSize({width:390,height:844});
  await openGarage(page,'crv');
  await openPlanner(page,'Coolant change');
  const created=page.waitForResponse(response=>response.url().endsWith(endpoint+'/sessions')&&response.request().method()==='POST');
  await prepareButton(page).click();
  const draft:Session=await (await created).json();
  expect(draft.tasks.map(task=>[task.procedure.id,task.mode??'guided'])).toEqual([['coolant-drain-fill','guided']]);
  await expect(page.getByText(/block drain washer|6\.3 L/i)).toHaveCount(0);
  await expect(page.getByText(/Honda Type 2/).first()).toBeVisible();
  await page.getByRole('button',{name:'Start coolant change',exact:true}).click();

  const heading=page.getByRole('heading',{level:1});
  await expect(heading).toHaveText('Raise the car');
  await page.getByRole('button',{name:/^Next: /}).click();
  await expect(heading).toHaveText('Drain the radiator');
  const gallery=await showPhotos(page);
  const first=gallery.getByRole('img',{name:'Radiator drain access opening in the undertray',exact:true});
  await first.evaluate((img:HTMLImageElement)=>img.decode());
  await expect(gallery.getByRole('button',{name:/^Full screen: Radiator drain access/})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({path:testInfo.outputPath('crv-radiator-drain-390.png')});
  // Check the next paint after each arrow click, including wraparound: the caption and the visible image move together.
  const arrow=async(name:string)=>gallery.evaluate(async (element,label)=>{
    const track=element.querySelector('[aria-roledescription="slide"]')?.parentElement;
    const control=element.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    if(!track||!control)throw new Error('Gallery controls are missing.');
    control.click();
    await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    return {photo:element.querySelector('button[aria-label^="Full screen:"]')?.getAttribute('aria-label'),
      position:Math.round(track.scrollLeft/track.clientWidth),count:element.querySelectorAll('[aria-roledescription="slide"]').length};
  },name);
  const lastPhoto=await arrow('Previous image');
  expect(lastPhoto.position).toBe(lastPhoto.count-1);
  const firstPhoto=await arrow('Next image');
  expect(firstPhoto.photo).toMatch(/^Full screen: Radiator drain access/);
  expect(firstPhoto.position).toBe(0);
  await gallery.getByRole('button',{name:/^Full screen: Radiator drain access/}).click();
  const dialog=page.getByRole('dialog');
  await dialog.getByRole('img',{name:'Radiator drain access opening in the undertray',exact:true}).first().evaluate((img:HTMLImageElement)=>img.decode());
  await dialog.getByRole('button',{name:'Next image',exact:true}).click();
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  await expect(dialog).toHaveCount(0);

  for(const name of ['Fill and bleed the coolant','Let the engine cool','Check for coolant leaks','Lower the car','Check the cold coolant level']){
    await page.getByRole('button',{name:/^Next: /}).click();
    await expect(heading).toHaveText(name);
  }
  await expect(page.getByRole('spinbutton')).toHaveCount(0);
  await finish(page,60100);
  const {session}=await (await request.get(endpoint+'/sessions/'+draft.id)).json();
  expect(session).toMatchObject({status:'finished',work:{taskStates:{'coolant-drain-fill':'done'},
    taskEvidence:{'coolant-drain-fill':'guided'},resets:[]}});
});
