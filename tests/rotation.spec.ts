import { test,expect } from '@playwright/test';
import { corners } from '../src/domain/rotation';

test('keeps actual rotation blocked and resumes isolated practice at the installed corner',async({page,request})=>{
  const root='/api/vehicle/crv';
  const overview=await (await request.get(root)).json();
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:/CR-V AWD/}).first().click();
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await button('Rotate tires').click();
  await button('Start session').click();
  await expect(page.getByText('Professional service for now')).toBeVisible();
  const {sessions}=await (await request.get(root)).json();
  const session=sessions.find((row:{status:string;tasks:{procedure:{id:string}}[]})=>row.status==='draft'&&row.tasks.some(task=>task.procedure.id==='rotate'));
  expect((await request.put(root+'/sessions/'+session.id,{data:{revision:session.revision,work:{...session.work,taskStates:{rotate:'done'}}}})).status()).toBe(400);
  if(!overview.wheelDemo){
    await expect(button('Open rotation practice')).toHaveCount(0);
    return;
  }

  let demo=await (await request.post(root+'/wheel-demo')).json();
  test.skip(demo.actions.length>0,'Run practice verification against a fresh disposable database.');
  const act=async(action:unknown)=>{
    const response=await request.put(root+'/wheel-demo',{data:{revision:demo.revision,action}});
    expect(response.ok()).toBeTruthy();
    demo=await response.json();
  };
  for(const corner of corners)await act({type:'remove',corner});
  const routes={LF:'LR',RF:'RR',LR:'RF',RR:'LF'} as const;
  for(const origin of corners)await act({type:'move',origin,destination:routes[origin]});
  for(const corner of corners)await act({type:'install',corner});
  await act({type:'ground'});
  await button('Open rotation practice').click();
  await expect(page.getByText(/Synthetic demo/)).toBeVisible();
  await expect(page.getByRole('heading',{name:'Final torque'})).toBeVisible();
  await button('Right front').click();
  await expect(page.getByText(/Right front.*left rear tire/i)).toBeVisible();
  await button('Confirm torque').click();
  await expect(button('Right front, Torqued')).toBeVisible();
  await page.reload();
  await button('Resume session').click();
  await button('Open rotation practice').click();
  await expect(button('Right front, Torqued')).toBeVisible();
});
