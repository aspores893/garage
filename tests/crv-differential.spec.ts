import {expect,test} from '@playwright/test';
import {resultKey,type Session} from '../src/domain/model';
import { closeTaskSheet,howItsDone,openPlanner,prepareButton } from './helpers';

const endpoint='/api/vehicle/crv/sessions';

test('opens and records the CR-V rear differential service',async({page,request},testInfo)=>{
  const overview=await (await request.get('/api/vehicle/crv')).json();
  test.skip(overview.sessions.some((row:Session)=>row.status==='draft'),'Use an isolated CR-V without an open service.');
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('group',{name:'Choose a vehicle'}).getByRole('button',{name:/^CR-V/}).click();

  const button=(name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'});
  const nav=page.getByRole('navigation',{name:'Mobile navigation'});
  const title='Replace rear differential fluid';
  const locate='Find the fill and drain plugs';
  const housing='Rear differential housing between the rear axles';

  await nav.getByRole('button',{name:'Library',exact:true}).click();
  await page.getByRole('textbox',{name:'Search guides'}).fill('rear differential fluid');
  await page.getByRole('button',{name:new RegExp('^'+title)}).click();
  await button('Images for '+locate).click();
  await expect(page.getByRole('img',{name:housing})).toBeVisible();
  await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
  await nav.getByRole('button',{name:'Garage',exact:true}).click();

  await openPlanner(page,'Rear differential fluid change');
  await expect(page.getByRole('checkbox',{name:title,exact:true})).toBeChecked();
  const preview=await howItsDone(page,title);
  await preview.getByRole('button',{name:'Images for '+locate}).click();
  await expect(preview.getByRole('img',{name:housing})).toBeVisible();
  await preview.getByRole('button',{name:'Close',exact:true}).click();
  await closeTaskSheet(page,title);

  const created=page.waitForResponse(res=>res.url().endsWith(endpoint)&&res.request().method()==='POST');
  await prepareButton(page).click();
  const started=await created;
  expect(started.ok(),await started.text()).toBe(true);
  const draft:Session=await started.json();
  expect(draft.tasks.map(task=>[task.procedure.id,task.mode])).toEqual([['diff','guided']]);
  for(const supply of ['Level vehicle lift','Rear differential fluid','Differential drain seal','Differential fill seal']){
    await expect(page.getByText(supply,{exact:true}).first()).toBeVisible();
  }
  await expect(page.getByText(/Honda DPSF-II\. Refill amounts differ between sources/)).toBeVisible();

  await button('Start').click();
  const heading=page.getByRole('heading',{level:1});
  const next=async(title:string)=>{
    await button(/^Next: /).click();
    await expect(heading).toHaveText(title);
  };
  const gallery=page.getByRole('group',{name:'Reference images'});
  await expect(heading).toHaveText('Gather the fluid and washers');
  await next('Raise and support the car level');
  await expect(page.getByRole('alert').filter({hasText:'Never work under a car held only by a jack.'})).toBeVisible();
  await next(locate);
  await gallery.getByRole('img',{name:housing}).evaluate((image:HTMLImageElement)=>image.decode());
  await gallery.getByRole('button',{name:'Next image',exact:true}).click();
  await expect(gallery.getByRole('img',{name:'Recessed fill plug below the axle'})).toBeVisible();
  await gallery.getByRole('button',{name:'Next image',exact:true}).click();
  await gallery.getByRole('button',{name:'Full screen: Honda fill plug (A) and new sealing washer (B)'}).click();
  const full=page.getByRole('dialog');
  await full.getByRole('img',{name:'Honda fill plug (A) and new sealing washer (B)'}).evaluate((image:HTMLImageElement)=>image.decode());
  await full.getByRole('button',{name:'Close',exact:true}).click();
  await page.screenshot({path:testInfo.outputPath('diff-plugs-390.png')});

  await next('Open the fill plug first');
  await expect(page.getByRole('alert').filter({hasText:'Leave the drain plug installed'})).toBeVisible();
  await next('Drain the old fluid');
  await next('Wipe the drain plug magnet');
  await next('Install the drain plug');
  await expect(page.getByText('Drain plug: 47 N·m (35 lbf·ft)',{exact:true})).toBeVisible();
  await next('Pump in DPSF-II to the fill opening');
  await expect(page.getByText(/fluid reaches the bottom edge of the opening/)).toBeVisible();
  await expect(page.getByText('Owner’s manual change reference: 1.32 US qt (1.247 L)',{exact:true})).toBeVisible();
  await expect(page.getByText('Honda owner’s manual p651',{exact:true})).toBeVisible();
  await expect(page.getByText('Service manual change reference: 1.2 L',{exact:true})).toBeVisible();
  await page.getByLabel('Fluid added (L)').fill('1.21');
  await page.screenshot({path:testInfo.outputPath('diff-fill-390.png')});
  await next('Install the fill plug');
  await expect(page.getByText('Fill plug: 47 N·m (35 lbf·ft)',{exact:true})).toBeVisible();

  await next('Run Honda’s grounded AWD check');
  await expect(page.getByText(/Apply the parking brake, chock all wheels/)).toBeVisible();
  await expect(page.getByText(/idle for more than 6 seconds/)).toBeVisible();
  await expect(page.getByText(/press the accelerator for 2 seconds/)).toBeVisible();
  await button('Add note').click();
  await page.getByRole('textbox',{name:'Notes',exact:true}).fill('Not inspected. Synthetic walkthrough.');
  await next('Record the result and handle Minder 6');
  await expect(page.getByText(/reset item 6 on the dash if it was shown/)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await button('Review').click();
  await page.getByLabel('Odometer (mi)').fill('60200');
  await button('Finish').click();
  await expect(button('View service record')).toBeVisible();

  const {session}=await (await request.get(`${endpoint}/${draft.id}`)).json();
  expect(session).toMatchObject({status:'finished',work:{taskStates:{diff:'done'},taskEvidence:{diff:'guided'},resets:[],results:{
    [resultKey('diff','diff-fill','Vehicle')]:{readings:{'amount-added':1.21}},
    [resultKey('diff','diff-awd-check','Vehicle')]:{notes:'Not inspected. Synthetic walkthrough.'},
  }}});
});
