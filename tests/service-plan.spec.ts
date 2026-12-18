import {expect,test} from '@playwright/test';
import {localDate,type Session} from '../src/domain/model';
import type {NeedsResult} from '../src/domain/needs';
import { openPlanner,prepareButton } from './helpers';

test('the CR-V oil shortcut pairs the second air filter and Plan starts an off-schedule task',async({page,request},testInfo)=>{
  const root='/api/vehicle/crv';
  const overview=await (await request.get(root)).json();
  test.skip(overview.sessions.length>0,'Use a fresh disposable CR-V database.');
  const today=localDate();
  const before=(days:number)=>new Date(Date.parse(today+'T00:00:00Z')-days*86_400_000).toISOString().slice(0,10);
  for(const [days,odometer,ids] of [[120,30000,['coolant-drain-fill']],[60,50000,['oil','engine-filter']],[30,55000,['oil-filter']]] as const){
    const response=await request.post(root+'/sessions',{data:{id:crypto.randomUUID(),historical:true,
      work:{date:before(days),odometer,performedBy:'DIY'},tasks:ids.map(id=>({id,reason:'Synthetic planner review',milestone:null,mode:'record'}))}});
    expect(response.ok(),await response.text()).toBe(true);
  }
  const checkIn=await request.post(root+'/check-in',{data:{id:crypto.randomUUID(),date:today,miles:60000,minder:{rawCode:'',oilLifePct:70}}});
  expect(checkIn.ok()).toBe(true);
  const needs:NeedsResult=await (await request.get(root+'/needs')).json();
  expect(needs.items.find(item=>item.taskId==='coolant-drain-fill')).toMatchObject({category:'due',due:{miles:60000}});
  expect(needs.items.some(item=>item.taskId==='plugs')).toBe(false);

  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:/^CR-V/}).first().click();
  await openPlanner(page,'Oil change');
  await expect(page.getByRole('checkbox',{name:'Change oil and filter',exact:true})).toBeChecked();
  await expect(page.getByRole('checkbox',{name:'Replace engine air filter',exact:true})).toBeChecked();
  const submit=async()=>{
    const created=page.waitForResponse(response=>response.url().endsWith(root+'/sessions')&&response.request().method()==='POST');
    await prepareButton(page).click();
    const response=await created;
    expect(response.ok()).toBe(true);
    return await response.json() as Session;
  };
  const oil=await submit();
  try {
    expect(oil.tasks.map(task=>task.procedure.id).sort()).toEqual(['engine-filter','oil-filter']);
    await expect(page.getByRole('button',{name:'Start oil change',exact:true})).toBeVisible();
  } finally {
    expect((await request.delete(root+'/sessions/'+oil.id)).ok()).toBe(true);
  }

  await page.reload();
  await expect(page.getByRole('button',{name:/^Plan\b/}).first()).toBeVisible();
  await page.getByRole('button',{name:/^Plan\b/}).first().click();
  // Unticking every due row leaves only the off-schedule task found through search.
  for(const box of await page.getByRole('main').getByRole('checkbox',{checked:true}).all())await box.uncheck();
  await page.getByRole('button',{name:'Search tasks',exact:true}).click();
  await page.getByRole('textbox',{name:'Search tasks'}).fill('spark plugs');
  const plugs=page.getByRole('checkbox',{name:'Replace spark plugs',exact:true});
  await plugs.check();
  await expect(page.getByRole('button',{name:'Prepare 1 task',exact:true})).toBeEnabled();
  await page.screenshot({path:testInfo.outputPath('off-schedule-plan-390.png')});
  const manual=await submit();
  try {
    expect(manual.tasks.map(task=>task.procedure.id)).toEqual(['plugs']);
    await page.getByRole('button',{name:'Start',exact:true}).click();
    await expect(page.getByRole('heading',{level:1})).toBeVisible();
    await expect(page.getByRole('button',{name:/^Next: /})).toBeVisible();
  } finally {
    expect((await request.delete(root+'/sessions/'+manual.id)).ok()).toBe(true);
  }
});

test('the Camry oil shortcut also adds the air filter on the second oil change',async({page,request})=>{
  const root='/api/vehicle/camry';
  const overview=await (await request.get(root)).json();
  test.skip(overview.sessions.length>0,'Use a fresh disposable Camry database.');
  const today=localDate();
  const before=(days:number)=>new Date(Date.parse(today+'T00:00:00Z')-days*86_400_000).toISOString().slice(0,10);
  for(const [days,odometer,ids] of [[60,60000,['oil-filter','engine-filter']],[30,60500,['oil-filter']]] as const){
    const response=await request.post(root+'/sessions',{data:{id:crypto.randomUUID(),historical:true,
      work:{date:before(days),odometer,performedBy:'DIY'},tasks:ids.map(id=>({id,reason:'Synthetic Camry routine review',milestone:null,mode:'record'}))}});
    expect(response.ok(),await response.text()).toBe(true);
  }
  const checkIn=await request.post(root+'/check-in',{data:{id:crypto.randomUUID(),date:today,miles:65500}});
  expect(checkIn.ok()).toBe(true);
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await openPlanner(page,'Oil change');
  await expect(page.getByRole('checkbox',{name:'Change oil and filter',exact:true})).toBeChecked();
  await expect(page.getByRole('checkbox',{name:'Replace engine air filter',exact:true})).toBeChecked();
  await expect(page.getByText('2 tasks',{exact:true})).toBeVisible();
});
