import {expect,test} from '@playwright/test';
import sharp from 'sharp';
import type {Session} from '../src/domain/model';
import { openPlanner,prepareButton } from './helpers';

// Owner decision 2026-12-03: the oil change is a guided walkthrough with its specs and stop conditions inside the steps;
// recording without the guide stays available. Synthetic data on a fresh disposable database.
test('guides the Camry oil change with specs, stop conditions and step photos on a phone',async({page,request})=>{
  const root='/api/vehicle/camry';
  const {sessions}=await (await request.get(root)).json();
  test.skip(sessions.length>0,'Use a fresh disposable garage for service history verification.');
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await openPlanner(page,'Oil change');
  await expect(page.getByRole('checkbox',{name:'Change oil and filter',exact:true})).toBeChecked();
  const created=page.waitForResponse(response=>response.url().endsWith(root+'/sessions')&&response.request().method()==='POST');
  await prepareButton(page).click();
  const draft:Session=await (await created).json();
  expect(draft.tasks.find(task=>task.procedure.id==='oil-filter')?.mode??'guided').toBe('guided');
  await page.getByRole('button',{name:'Start oil change',exact:true}).click();
  const heading=page.getByRole('heading',{level:1});
  const next=async(until:string)=>{
    for(let i=0;i<20&&(await heading.innerText()).trim()!==until;i++){await page.getByRole('button',{name:/^(Next: .+|Review)$/}).click();await page.waitForTimeout(150);}
    await expect(heading).toHaveText(until);
  };
  await next('Get the oil, filter and washer');
  await expect(page.getByText('With filter: 4.8 US qt (4.5 L)',{exact:true})).toBeVisible();
  await expect(page.getByText(/technician|record instead|not verified/i)).toHaveCount(0);
  await next('Raise and support the front');
  await expect(page.getByText(/driveway|level floor/i)).toHaveCount(0);
  await expect(page.getByRole('alert').filter({hasText:'Never work under a car held only by the jack.'})).toBeVisible();
  const gallery=page.getByRole('group',{name:'Reference images'});
  await expect(gallery.getByRole('button',{name:/^Full screen: Front center jack point/})).toBeVisible();
  await gallery.getByRole('button',{name:'Next image',exact:true}).click();
  await expect(gallery.getByRole('button',{name:/^Full screen: Front center lift point/})).toBeVisible();
  await gallery.getByRole('img',{name:/^Front center lift point/}).evaluate((image:HTMLImageElement)=>image.decode());
  await gallery.getByRole('button',{name:/^Full screen: Front center lift point/}).click();
  await expect(page.getByRole('dialog').getByRole('button',{name:'Zoom in'})).toBeVisible();
  await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
  await next('Torque the drain plug');
  await expect(page.getByText('Drain plug: 40 N·m (30 lbf·ft), new washer',{exact:true})).toBeVisible();

  const caption='Synthetic step photo';
  const image=await sharp({create:{width:32,height:24,channels:3,background:'#486251'}}).png().toBuffer();
  await page.getByRole('button',{name:/^Photo/}).click();
  await page.getByLabel('Choose image',{exact:true}).setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:image});
  await page.getByRole('textbox',{name:'Caption (optional)'}).fill(caption);
  await page.getByRole('button',{name:'Upload',exact:true}).click();
  await expect(page.getByText(caption,{exact:true})).toBeVisible();

  await next('Run the leak check');
  await expect(page.getByRole('button',{name:'Run the engine with Techstream'}).first()).toBeVisible();
  for(let i=0;i<20&&!(await page.getByRole('button',{name:'Finish',exact:true}).isVisible());i++){
    await page.getByRole('button',{name:/^(Next: .+|Review)$/}).click();await page.waitForTimeout(150);
  }
  await page.getByLabel('Odometer (mi)').fill('80000');
  await page.getByRole('button',{name:'Finish',exact:true}).click();
  await expect(page.getByRole('button',{name:'View service record'})).toBeVisible();

  const {session,photos}=await (await request.get(root+'/sessions/'+draft.id)).json();
  expect(session).toMatchObject({status:'finished',work:{odometer:80000,taskEvidence:{'oil-filter':'guided'}}});
  expect(photos).toEqual([expect.objectContaining({task:'oil-filter',step:'torque-drain',odometer:80000,notes:caption})]);
});

test('records an oil change without the guide, with research fields and no defaults',async({page,request})=>{
  const root='/api/vehicle/crv';
  const overview=await (await request.get(root)).json();
  test.skip(overview.sessions.some((row:Session)=>row.status==='draft'),'Use a fresh disposable garage.');
  const date=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Indiana/Indianapolis',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const create=await request.post(root+'/sessions',{data:{id:crypto.randomUUID(),historical:false,
    work:{date,odometer:60000,performedBy:'DIY',stage:'work'},tasks:[{id:'oil-filter',reason:'Synthetic test',milestone:null,mode:'record'}]}});
  expect(create.ok()).toBeTruthy();
  const draft:Session=await create.json();
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:/^CR-V/}).first().click();
  await page.getByRole('button',{name:/^Resume/}).first().click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Change oil and filter');
  await expect(page.getByText(/technician|not verified/i)).toHaveCount(0);
  const added=page.getByLabel('Drain plug torque (N·m)');
  await expect(added).toHaveValue('');
  await added.fill('40');
  await page.getByRole('button',{name:/More details/}).click();
  const washer=page.getByRole('group',{name:'New drain washer fitted'});
  await expect(washer.getByRole('button',{name:'Yes'})).toHaveAttribute('aria-pressed','false');
  await washer.getByRole('button',{name:'Yes'}).click();
  await expect(washer.getByRole('button',{name:'Yes'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Steps and specs'}).click();
  await page.getByRole('button',{name:'Drain and replace',exact:true}).click();
  await expect(page.getByText('Drain bolt: 40 N·m (30 lbf·ft), new washer').first()).toBeVisible();
  await page.getByRole('button',{name:'Work completed'}).click();
  await page.getByRole('button',{name:'Review',exact:true}).click();
  await page.locator('summary').filter({hasText:'Done'}).click();
  await expect(page.getByText(/Drain plug torque: 40 N·m/)).toBeVisible();
  await page.getByRole('button',{name:'Finish',exact:true}).click();
  await expect(page.getByRole('button',{name:'View service record'})).toBeVisible();
  const {session}=await (await request.get(root+'/sessions/'+draft.id)).json();
  expect(session).toMatchObject({status:'finished',work:{taskEvidence:{'oil-filter':'recorded'},recordFields:{'oil-filter':{'drain-torque':40,'washer-replaced':true}}}});
  expect(Object.keys(session.work.recordFields['oil-filter']).sort()).toEqual(['drain-torque','washer-replaced']);
});
