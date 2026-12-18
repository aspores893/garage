import { test,expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { openPlanner,startWork } from './helpers';

// Guided rotation (owner decision 2026-12-03: no execution gates). Synthetic tire setup on a fresh disposable database.
test('guides an actual rotation and records each wheel at its new corner',async({page,request})=>{
  const root='/api/vehicle/crv';
  const overview=await (await request.get(root)).json();
  test.skip(overview.sessions.some((row:{status:string})=>row.status==='draft')||!!overview.setup,'Run against a fresh disposable database.');
  const saved=await request.put(root+'/setup',{data:{revision:overview.setupRevision,data:{setId:randomUUID(),frontSize:'235/60R18',rearSize:'235/60R18',
    tireModel:'Synthetic test tire',direction:'unmarked',fit:'original-interchangeable',installedDate:'',installedMiles:null,frontPsi:33,rearPsi:33,
    pressureSource:'door-placard',oil:'',oilFilter:'',battery:'',fluids:'',preferences:''}}});
  expect(saved.ok()).toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:/^CR-V/}).first().click();
  const button=(name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'});
  await openPlanner(page,'Rotate tires');
  await startWork(page);
  await expect(button('Practice on screen')).toHaveCount(0);
  await expect(page.getByRole('group',{name:'Rotation pattern'})).toBeVisible();
  await button(/^Next:/).click();
  await button(/^Next:/).click();
  await button('Confirm all four removed').click();
  await button('Confirm all four installed').click();
  await button('Confirm car lowered').click();
  await expect(page.getByText(/N·m/)).toHaveCount(0);
  for(const corner of ['Left front','Right front','Left rear'])await button(`Confirm torque, ${corner.toLowerCase()}`).click();
  await expect(button('Right front, Torqued')).toBeVisible();
  await button('Confirm right rear torqued').click();
  await button('Cold at 33 psi').click();
  await expect(button('Left front, 33 psi')).toBeVisible();
  await button('Confirm TPMS calibration started').click();
  await button('Mark tire rotation complete').click();
  await expect.poll(async()=>{
    const {sessions}=await (await request.get(root)).json();
    return sessions.find((row:{status:string})=>row.status==='draft')?.work.taskStates.rotate;
  }).toBe('done');
  const {sessions}=await (await request.get(root)).json();
  const draft=sessions.find((row:{status:string})=>row.status==='draft');
  expect(draft.work.rotation).toMatchObject({stages:{LF:4,RF:4,LR:4,RR:4},grounded:true,tpms:true,observations:{LF:{psi:33}}});
  expect(draft.tasks).toEqual(expect.arrayContaining([expect.objectContaining({procedure:expect.objectContaining({id:'rotate'})})]));
  expect(draft.tasks.find((task:{procedure:{id:string}})=>task.procedure.id==='rotate').mode??'guided').toBe('guided');
});
