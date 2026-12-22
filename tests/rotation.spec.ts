import { test,expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import type {Session} from '../src/domain/model';
import { button,clearDrafts,openGarage,openJobTasks,openPlanner,startWork } from './helpers';

// Guided rotation (owner decision 2026-12-03: no execution gates). Synthetic tire setup on a disposable database.
test('guides an actual rotation and records each wheel at its new corner',async({page,request})=>{
  test.setTimeout(240_000);
  const root='/api/vehicle/crv';
  await clearDrafts(request,'crv');
  const overview=await (await request.get(root)).json();
  const saved=await request.put(root+'/setup',{data:{revision:overview.setupRevision??0,data:{setId:randomUUID(),frontSize:'235/60R18',rearSize:'235/60R18',
    tireModel:'Synthetic test tire',direction:'unmarked',fit:'original-interchangeable',installedDate:'',installedMiles:null,frontPsi:33,rearPsi:33,
    pressureSource:'door-placard',oil:'',oilFilter:'',battery:'',fluids:'',preferences:''}}});
  expect(saved.ok(),await saved.text()).toBeTruthy();
  await page.setViewportSize({width:390,height:844});
  await openGarage(page,'crv');
  await openPlanner(page,'Tire rotation');
  const tasks=await openJobTasks(page,'Tire rotation');
  // The rotation alone: leave the suggested tire inspection out.
  await tasks.getByRole('checkbox',{name:'Check tire pressure and tread',exact:true}).uncheck();
  await expect(tasks.getByRole('checkbox',{name:'Tire rotation',exact:true})).toBeChecked();
  await startWork(page);
  const heading=page.getByRole('heading',{level:1});
  await expect(heading).toHaveText('Check the rotation pattern');
  await expect(page.getByText(/N·m/)).toHaveCount(0);

  const seen:string[]=[];
  for(let i=0;i<40;i++){
    const dialog=page.getByRole('dialog');
    if(await dialog.count()){
      await dialog.last().getByRole('button',{name:'Mark tire rotation complete'}).click();
      break;
    }
    const title=(await heading.first().innerText()).trim();
    if(seen.at(-1)!==title)seen.push(title);
    const lines=page.locator('main [role=checkbox][aria-checked=false]');
    for(let k=await lines.count();k>0;k--)await lines.first().click();
    await button(page,/^(Next: .+|Review|Confirm .+|Cold at .+)$/).first().click();
    await page.waitForTimeout(300);
  }
  expect(seen).toEqual(expect.arrayContaining(['Remove the wheels','Mount the wheels in new positions','Lower the car',
    'Torque the wheel nuts','Set pressures and calibrate TPMS']));
  await expect.poll(async()=>{
    const {sessions}=await (await request.get(root)).json();
    return sessions.find((row:Session)=>row.status==='draft')?.work.taskStates.rotate;
  }).toBe('done');
  const {sessions}=await (await request.get(root)).json();
  const draft=sessions.find((row:Session)=>row.status==='draft');
  expect(draft.work.rotation).toMatchObject({stages:{LF:4,RF:4,LR:4,RR:4},grounded:true,tpms:true});
  expect(draft.tasks.map((task:Session['tasks'][number])=>[task.procedure.id,task.mode??'guided'])).toEqual([['rotate','guided']]);
});
