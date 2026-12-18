import {expect,test} from '@playwright/test';
import type {Session} from '../src/domain/model';
import { openPlanner,prepareButton } from './helpers';

test('records the CR-V radiator drain-and-fill from Garage without a quantity or factory block steps',async({page,request},testInfo)=>{
  const endpoint='/api/vehicle/crv';
  const overview=await (await request.get(endpoint)).json();
  test.skip(overview.sessions.some((row:Session)=>row.status==='draft'),'Use an isolated CR-V without an open service.');
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:/^CR-V/}).first().click();
  await openPlanner(page,'Coolant drain-and-fill');
  await expect(page.getByRole('checkbox',{name:'Radiator coolant drain-and-fill',exact:true})).toBeChecked();
  await expect(page.getByRole('checkbox',{name:'Complete engine coolant replacement',exact:true})).not.toBeChecked();
  const created=page.waitForResponse(response=>response.url().endsWith(endpoint+'/sessions')&&response.request().method()==='POST');
  await prepareButton(page).click();
  const draft:Session=await (await created).json();
  expect(draft.tasks.map(task=>[task.procedure.id,task.mode])).toEqual([['coolant-drain-fill','guided']]);
  await expect(page.getByText(/torque wrench|jack stands|block drain washer|6\.3 L/i)).toHaveCount(0);
  await expect(page.getByText(/Honda Type 2|Honda Long Life Antifreeze/).first()).toBeVisible();
  await page.getByRole('button',{name:'Start coolant drain-and-fill',exact:true}).click();

  const heading=page.getByRole('heading',{level:1});
  await expect(heading).toHaveText('Find the radiator drain');
  const gallery=page.getByRole('group',{name:'Reference images'});
  const first=gallery.getByRole('img',{name:'Radiator drain access opening in the undertray',exact:true});
  await first.evaluate((img:HTMLImageElement)=>img.decode());
  await expect(gallery.getByRole('button',{name:/^Full screen: Radiator drain access/})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await page.screenshot({path:testInfo.outputPath('crv-radiator-drain-390.png')});
  // Check the next paint after each arrow click, including wraparound across multiple slides.
  // The caption's selection and the visible image must move to the same slide together.
  const arrow=async(name:string)=>{
    const result=await gallery.evaluate(async (element,label)=>{
      const track=element.querySelector('[aria-roledescription="slide"]')?.parentElement;
      const button=element.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
      if(!track||!button)throw new Error('Gallery controls are missing.');
      button.click();
      await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
      return {
        photo:element.querySelector('button[aria-label^="Full screen:"]')?.getAttribute('aria-label'),
        position:track.scrollLeft/track.clientWidth,
      };
    },name);
    return result;
  };
  const lastPhoto=await arrow('Previous image');
  expect(lastPhoto.photo).toMatch(/^Full screen: Honda radiator drain plug/);
  expect(lastPhoto.position).toBeCloseTo(3);
  const firstPhoto=await arrow('Next image');
  expect(firstPhoto.photo).toMatch(/^Full screen: Radiator drain access/);
  expect(firstPhoto.position).toBeCloseTo(0);
  await expect(gallery.getByRole('button',{name:/^Image \d+ of \d+$/})).toHaveCount(0);
  await gallery.getByRole('button',{name:'Previous image',exact:true}).click();
  await gallery.getByRole('button',{name:/^Full screen: Honda radiator drain plug/}).click();
  const dialog=page.getByRole('dialog');
  await dialog.getByRole('img',{name:/Honda radiator drain plug/}).evaluate((img:HTMLImageElement)=>img.decode());
  await dialog.getByRole('button',{name:'Next image',exact:true}).click();
  await expect(dialog.getByRole('img',{name:'Radiator drain access opening in the undertray',exact:true})).toBeVisible();
  await dialog.getByRole('button',{name:'Close',exact:true}).click();
  await expect(gallery.getByRole('button',{name:/^Full screen: Radiator drain access/})).toBeVisible();

  for(const name of ['Open the coolant tank','Drain, then close the drain plug','Fill the tank to MAX',
    'Bleed the air','Top up and check for leaks','Check the cold level']){
    await page.getByRole('button',{name:/^Next: /}).click();
    await expect(heading).toHaveText(name);
  }
  await expect(page.getByRole('spinbutton')).toHaveCount(0);
  await page.getByRole('button',{name:'Review',exact:true}).click();
  await page.getByLabel('Odometer (mi)').fill('60100');
  await page.getByRole('button',{name:'Finish',exact:true}).click();
  await expect(page.getByRole('button',{name:'View service record',exact:true})).toBeVisible();
  const {session}=await (await request.get(endpoint+'/sessions/'+draft.id)).json();
  expect(session).toMatchObject({status:'finished',work:{taskStates:{'coolant-drain-fill':'done'},
    taskEvidence:{'coolant-drain-fill':'guided'},recordFields:{},resets:[]}});
  expect(session.tasks.map((task:Session['tasks'][number])=>task.procedure.title)).toEqual(['Radiator coolant drain-and-fill']);
  await page.getByRole('button',{name:'View service record',exact:true}).click();
  await expect(page.getByText('Radiator coolant drain-and-fill',{exact:true}).first()).toBeVisible();
});
