// Journey helpers shared by the E2E specs, so a label change touches this file only. tests/journey.spec.ts shows the
// whole current flow; these helpers drive the same screens for the narrower per-job specs.
import { expect,type APIRequestContext,type Page } from '@playwright/test';

export const button=(page:Page,name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'});
const carNames={camry:'Camry Hybrid',crv:'CR-V'} as const;

/** Open Garage on one car and wait for its home screen. */
export async function openGarage(page:Page,car:'camry'|'crv'='camry'){
  await page.goto(`/?car=${car}`);
  await expect(page.getByRole('heading',{level:1,name:carNames[car]})).toBeVisible({timeout:20_000});
  await expect(page.getByRole('main').getByRole('button').first()).toBeVisible({timeout:20_000});
}

/** Delete every open (draft) job on a car through the API, so a spec starts without a job in progress. */
export async function clearDrafts(request:APIRequestContext,car:'camry'|'crv'){
  const {sessions}=await (await request.get(`/api/vehicle/${car}`)).json() as {sessions:{id:string;status:string}[]};
  for(const row of sessions.filter(row=>row.status==='draft')){
    // Like Cancel job: confirm the job's photos for deletion along with it.
    const path=`/api/vehicle/${car}/sessions/${row.id}`;
    const details=await (await request.get(path)).json() as {session:{revision:number};photos?:{id:string}[]};
    const removed=await request.delete(path,{data:{revision:details.session.revision,attachments:(details.photos??[]).map(photo=>photo.id)}});
    expect(removed.ok(),await removed.text()).toBe(true);
  }
}

/** From the car's home screen, open Plan (Quick mode). With a job ('Oil change'), select that job only. */
export async function openPlanner(page:Page,job?:string){
  await button(page,/^Plan\b/).first().click();
  const quick=page.getByRole('group',{name:'Quick select'});
  await expect(quick).toBeVisible();
  if(!job)return quick;
  // Clear every job, including partly selected ones (a mixed box clears in one or two taps).
  const jobs=(await quick.getByRole('button',{name:/ tasks$/}).evaluateAll(folds=>folds.map(fold=>fold.getAttribute('aria-label')??'')))
    .map(label=>label.replace(/ tasks$/,''));
  for(const name of jobs){
    const box=quick.getByRole('checkbox',{name:new RegExp(`^${name}( Due| Overdue)?$`)});
    for(let i=0;i<3;i++){
      const state=await box.getAttribute('aria-checked');
      if(state==='false')break;
      await box.click();
      await expect(box).not.toHaveAttribute('aria-checked',state!);
    }
    await expect(box).toHaveAttribute('aria-checked','false');
  }
  await quick.getByRole('checkbox',{name:new RegExp(`^${job}( Due| Overdue)?$`)}).click();
  return quick;
}

/** Fold a Quick select job open to show its task rows. */
export async function openJobTasks(page:Page,job:string){
  const fold=button(page,`${job} tasks`);
  if(await fold.getAttribute('aria-expanded')!=='true')await fold.click();
  return page.getByRole('group',{name:'Quick select'}).getByRole('group',{name:job});
}

/** The plan's bottom button: "Prepare 3 tasks". */
export const prepareButton=(page:Page)=>button(page,/^Prepare \d+ tasks?$/);
/** From the plan: Prepare, then Start the work ("Start oil change"). */
export async function startWork(page:Page){
  await prepareButton(page).click();
  await expect(page.getByRole('heading',{level:1,name:'Prepare'})).toBeVisible();
  await button(page,/^Start\b/).click();
}
/** Open a plan task row's sheet, then its full-screen "How it’s done" guide. Returns the guide dialog. */
export async function howItsDone(page:Page,title:string){
  await button(page,`${title} details`).click();
  await page.getByRole('dialog',{name:title}).getByRole('button',{name:'How it’s done',exact:true}).click();
  const guide=page.getByRole('dialog',{name:title}).last();
  await expect(guide.getByRole('heading',{level:2,name:title})).toBeVisible();
  return guide;
}

const nextButton=(page:Page)=>button(page,/^(Next: .+|Review)$/);

/** Tick the open lines on the current screen. */
export async function tickLines(page:Page){
  const lines=page.locator('main [role=checkbox][aria-checked=false]');
  for(let k=await lines.count();k>0;k--)await lines.first().click();
}

/** Move on with the screen's Next until the step heading reads `until`. */
export async function nextStep(page:Page,until:string,limit=24){
  const heading=page.getByRole('heading',{level:1});
  for(let i=0;i<limit&&(await heading.first().innerText()).trim()!==until;i++){
    await nextButton(page).click();
    await page.waitForTimeout(150);
  }
  await expect(heading.first()).toHaveText(until);
}

/** Open the step list and jump to a step by its title. */
export async function openStepList(page:Page,step?:string){
  const list=page.getByRole('dialog').last();
  // The header button can take a moment to respond right after the screen loads: retry the tap.
  await expect(async()=>{
    if(!await page.getByRole('dialog').count())await button(page,'Service steps').click({timeout:3000});
    await expect(list).toBeVisible({timeout:4000});
  }).toPass({timeout:20_000});
  if(step)await list.getByRole('button',{name:new RegExp(`^${step}\\b`)}).first().click();
  return list;
}

/** Tick every line through to Review, mark each job complete, fill the odometer if empty and Finish. */
export async function finish(page:Page,odometer=60000,limit=60){
  const review=page.getByRole('heading',{level:1,name:'Review'});
  for(let i=0;i<limit&&!(await review.isVisible());i++){
    const dialog=page.getByRole('dialog');
    if(await dialog.count()){
      const mark=dialog.last().getByRole('button',{name:/^Mark .* complete$/});
      if(await mark.waitFor({timeout:3000}).then(()=>true,()=>false)){await mark.click();await page.waitForTimeout(300);continue;}
      await expect(dialog).toHaveCount(0,{timeout:3000});
      continue;
    }
    await tickLines(page);
    const next=nextButton(page);
    await expect(next.or(review).first()).toBeVisible();
    if(await review.isVisible())break;
    await next.click();
    await page.waitForTimeout(250);
  }
  await expect(review).toBeVisible();
  const miles=page.getByLabel('Odometer (mi)');
  // A known reading shows as a collapsed "Date and odometer" row; the field shows only when there is none.
  if(await miles.isVisible()&&!(await miles.inputValue()))await miles.fill(String(odometer));
  await button(page,'Finish').click();
  await expect(page.getByRole('link',{name:'Open PDF report'})).toBeVisible({timeout:30_000});
}

/** Switch the step's media from the video to the reference photos (screens with no video show the photos already). */
export async function showPhotos(page:Page){
  const photos=page.getByRole('group',{name:'Show'}).getByRole('button',{name:/^Photos\b/});
  if(await photos.count())await photos.click();
  const gallery=page.getByRole('group',{name:'Reference images',exact:true}).first();
  await expect(gallery).toBeVisible();
  return gallery;
}

/** Close every open sheet and dialog, one at a time. */
export async function closeDialogs(page:Page){
  const dialogs=page.getByRole('dialog');
  await expect(async()=>{
    if(await dialogs.count()){
      await dialogs.last().getByRole('button',{name:'Close',exact:true}).last().click({timeout:2000});
    }
    await expect(dialogs).toHaveCount(0,{timeout:1000});
  }).toPass({timeout:15_000});
}

/** Select one job in Quick select and keep only `task` ticked inside it. */
export async function onlyTask(page:Page,job:string,task:string){
  await openPlanner(page,job);
  const tasks=await openJobTasks(page,job);
  for(const details of await tasks.getByRole('button',{name:/ details$/}).all()){
    const name=(await details.getAttribute('aria-label')??'').replace(/ details$/,'');
    const box=tasks.getByRole('checkbox',{name,exact:true});
    if(name!==task&&await box.isChecked())await box.uncheck();
  }
  await expect(tasks.getByRole('checkbox',{name:task,exact:true})).toBeChecked();
  await expect(prepareButton(page)).toHaveText('Prepare 1 task');
}
