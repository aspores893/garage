// Journey helpers shared by the E2E specs (UI overhaul Slice 1), so a label change touches this file only.
import { expect,type Page } from '@playwright/test';

export const button=(page:Page,name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'});

/** Open Garage, optionally switching car, and wait for the home heading. */
export async function openGarage(page:Page,car?:'camry'|'crv'){
  await page.goto(car?`/?car=${car}`:'/');
  await expect(page.getByRole('heading',{name:'Garage',exact:true})).toBeVisible();
}

/** Open the planner from Garage, optionally choosing one job such as 'Oil change'. */
export async function openPlanner(page:Page,job?:string){
  await button(page,/^Plan\b/).first().click();
  if(job)await page.getByRole('group',{name:'One job'}).getByRole('button',{name:job,exact:true}).click();
}

/** The plan's bottom button: "Prepare 3 tasks". */
export const prepareButton=(page:Page)=>button(page,/^Prepare \d+ tasks?$/);
/** From the plan: Prepare, then Start the work ("Start oil change"). */
export async function startWork(page:Page){
  await prepareButton(page).click();
  await button(page,/^Start\b/).click();
}
/** Open a plan row's task sheet, then its full-screen "How it’s done" guide. Returns the guide dialog. */
export async function howItsDone(page:Page,title:string){
  await button(page,`${title} details`).click();
  await page.getByRole('dialog',{name:title}).getByRole('button',{name:'How it’s done',exact:true}).click();
  return page.getByRole('dialog',{name:title}).last();
}
/** Close the open task sheet. */
export async function closeTaskSheet(page:Page,title:string){
  await page.getByRole('dialog',{name:title}).first().getByRole('button',{name:'Close',exact:true}).click();
  await expect(page.getByRole('dialog',{name:title})).toHaveCount(0);
}

/** Save the current step and move on until the step heading reads `until`. */
export async function nextStep(page:Page,until:string,limit=24){
  const heading=page.getByRole('heading',{level:1});
  for(let i=0;i<limit&&(await heading.innerText()).trim()!==until;i++){
    await button(page,/^(Next: .+|Review|Save and (next|review))$/).click();
    await page.waitForTimeout(150);
  }
  await expect(heading).toHaveText(until);
}

/** Open the step list and jump to a step by its label. */
export async function openStepList(page:Page,step?:string){
  await button(page,'Service steps').click();
  const list=page.getByRole('dialog').last();
  await expect(list).toBeVisible();
  if(step)await list.getByRole('button',{name:step,exact:true}).click();
  return list;
}

/** Save through to review and finish the session. */
export async function finish(page:Page,limit=40){
  const done=button(page,'Finish');
  for(let i=0;i<limit&&!(await done.isVisible());i++){
    await button(page,/^(Next: .+|Review|Save and (next|review))$/).click();
    await page.waitForTimeout(150);
  }
  await expect(page.getByRole('heading',{name:'Review and finish'})).toBeVisible();
  await done.click();
}
