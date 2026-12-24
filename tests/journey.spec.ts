// The whole journey for each car, run by scripts/journey-check.sh on a throwaway copy of the real data (cleanup plan,
// chunk 1): check in, plan with quick select, prepare, every guided screen, review, finish, then history, the PDF and the
// recalculated plan. Any page error or failed request fails the run. Never point this at the real database.
import { expect,test,type Locator,type Page } from '@playwright/test';
import sharp from 'sharp';
import { usageSpots,type Replay,type UsageEvent } from '../src/domain/usage';

const cars=[{id:'camry',name:'Camry Hybrid'},{id:'crv',name:'CR-V'}] as const;
const button=(page:Page|Locator,name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'});

test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
test.skip(!process.env.GARAGE_TEST_URL?.includes(':8038'),'Runs only against the journey copy (scripts/journey-check.sh).');

/** Page errors and failed requests, collected for the whole run. */
function watch(page:Page){
  const problems:string[]=[];
  page.on('pageerror',error=>problems.push('Page error: '+error.message));
  page.on('response',response=>{
    if(response.status()>=400)problems.push(`${response.request().method()} ${response.status()} ${new URL(response.url()).pathname}`);
  });
  return problems;
}
const lastMiles=async(text:string)=>Number(/Last ([\d,]+) mi/.exec(text)?.[1]?.replaceAll(',','')??NaN);

async function checkIn(page:Page,car:'camry'|'crv'){
  await page.getByRole('button',{name:/^[\d,]+ mi\b/}).first().click();
  const sheet=page.getByRole('dialog').last();
  await expect(sheet.getByLabel('Odometer (mi)')).toBeVisible();
  const last=await lastMiles(await sheet.innerText());
  expect(last,'last odometer reading').toBeGreaterThan(0);
  const miles=last+25;
  await sheet.getByLabel('Odometer (mi)').fill(String(miles));
  if(car==='crv'){
    await sheet.getByLabel('Oil life (%)').fill('30');
    await sheet.getByRole('checkbox',{name:/^B\b/}).click();
  }
  await button(sheet,'Save').click();
  await expect(sheet).toBeHidden();
  return miles;
}

async function plan(page:Page){
  await button(page,/^Plan\b/).first().click();
  await expect(page.getByRole('button',{name:'Quick',exact:true})).toHaveAttribute('aria-pressed','true');
  const quick=page.getByRole('group',{name:'Quick select'});
  await expect(quick.locator('[role=checkbox][aria-checked=true]').first()).toBeVisible();
  // A job folds open to its tasks and closes again.
  const fold=quick.getByRole('button',{name:/ tasks$/}).first();
  await fold.click();
  await expect(fold).toHaveAttribute('aria-expanded','true');
  await fold.click();
  await button(page,'Advanced').click();
  await button(page,'Quick').click();
  const prepare=button(page,/^Prepare \d+ jobs?$/);
  await expect(prepare).toBeEnabled();
  await prepare.click();
  await expect(page.getByRole('heading',{level:1,name:'Prepare'})).toBeVisible();
}

async function prepare(page:Page){
  // A tool sheet and a supply sheet open and close.
  await button(page,'Safety glasses').click();
  await expect(page.getByRole('dialog').last()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const supply=page.locator('h2',{hasText:'Parts and supplies'}).locator('xpath=following::button[1]');
  await supply.click();
  await expect(page.getByRole('dialog').last()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await button(page,/^Start\b/).click();
}

/** Every screen: tick the lines, answer inspections, tap the wheels, fill readings, then Next; mark each job complete. */
async function work(page:Page){
  const heading=page.getByRole('heading',{level:1});
  // A note and a photo on the first screen.
  await button(page,'Note').click();
  await page.getByRole('textbox').last().fill('Journey test note');
  const photo=await sharp({create:{width:640,height:480,channels:3,background:'#7a7a7a'}}).jpeg().toBuffer();
  await page.locator('input[type=file]').first().setInputFiles({name:'journey.jpg',mimeType:'image/jpeg',buffer:photo});
  const seen:string[]=[];
  for(let i=0;i<220;i++){
    if(await page.getByRole('heading',{name:'Review',exact:true}).isVisible())return seen;
    const dialog=page.getByRole('dialog');
    if(await dialog.count()){
      // A closing sheet keeps its content while it fades, but takes no taps.
      if(await dialog.last().locator('[data-closing]').count()){await expect(page.locator('[data-closing]')).toHaveCount(0);continue;}
      const mark=dialog.last().getByRole('button',{name:/^Mark .* complete$/});
      if(await mark.waitFor({timeout:3000}).then(()=>true,()=>false)){await mark.click();continue;}
      // A sheet still closing after the last job: wait for it, then look again.
      await expect(dialog,`job review on "${seen.at(-1)}" offers Mark complete`).toHaveCount(0,{timeout:3000});
      continue;
    }
    const title=(await heading.first().innerText()).trim();
    seen.push(title);
    expect(seen.slice(-8).filter(item=>item===title).length,`stuck on "${title}"`).toBeLessThan(8);
    const lines=page.locator('main [role=checkbox][aria-checked=false]');
    for(let k=await lines.count();k>0;k--)await lines.first().click();
    for(const answer of await page.getByRole('button',{name:'Acceptable',exact:true}).all())
      if(await answer.isVisible()&&await answer.getAttribute('aria-pressed')!=='true')await answer.click();
    for(const corner of ['Left front','Right front','Left rear','Right rear']){
      const wheel=page.getByRole('button',{name:corner,exact:true}).first();
      if(await wheel.isVisible()&&await wheel.getAttribute('aria-pressed')!=='true')await wheel.click();
    }
    for(const field of await page.locator('main input:visible:not([type=checkbox]):not([type=file]):not([type=radio])').all()){
      if(await field.inputValue())continue;
      const label=await field.getAttribute('aria-label')??'';
      await field.fill(/tread/i.test(label)?'7':/psi|pressure/i.test(label)?'35':/mm/i.test(label)?'8':'1');
    }
    // One wheel at a time where a screen confirms each wheel ("Confirm torque, right rear"), else the screen's Next.
    // The last job's review can close straight onto Review: wait for either before clicking.
    const next=button(page,/^(Next: .+|Review|Confirm .+)$/).first(),review=page.getByRole('heading',{name:'Review',exact:true});
    await expect(next.or(review).first()).toBeVisible();
    if(await review.isVisible())return seen;
    await next.click();
    await page.waitForTimeout(250);
  }
  throw new Error('The visit did not reach Review in 220 screens: '+seen.slice(-10).join(' > '));
}

for(const {id,name} of cars)test(`${name}: check in, plan, prepare, work, finish`,async({page})=>{
  test.setTimeout(10*60_000);
  const problems=watch(page),began=Date.now();
  // Usage recording runs for the whole visit, as it does for the owner.
  await page.addInitScript(()=>{window.__garageUsage=true;});
  await page.goto(`/?car=${id}`);
  await expect(page.getByRole('heading',{level:1,name})).toBeVisible();
  // The copy may hold a job in progress: cancel it, then plan straight away (the Undo window must not block the new job).
  await expect(button(page,/^(Resume|Plan|Prepare) /).first()).toBeVisible();
  const cancel=button(page,'Cancel visit');
  if(await cancel.isVisible()){await cancel.click();await expect(page.getByText('Job canceled')).toBeVisible();}
  const miles=await checkIn(page,id);
  await plan(page);
  await prepare(page);
  const screens=await work(page);
  test.info().annotations.push({type:'screens',description:`${screens.length}: ${screens.join(' > ')}`});

  // Review: every job complete, the odometer from check-in, then Finish.
  await expect(page.getByRole('button',{name:new RegExp(`^Date and odometer: ${miles.toLocaleString('en-US')} mi`)})).toBeVisible();
  await button(page,'Finish').click();
  await expect(button(page,'Finish')).toHaveCount(0,{timeout:20_000});

  // The finished visit's PDF opens; the plan no longer asks for the oil change just done; History lists the visit.
  const report=page.getByRole('link',{name:'Open PDF report'});
  await expect(report).toBeVisible({timeout:30_000});
  const pdf=await page.request.get((await report.getAttribute('href'))!);
  expect(pdf.status(),'PDF report').toBe(200);
  expect(pdf.headers()['content-type']).toContain('application/pdf');
  const needs=await (await page.request.get(`/api/vehicle/${id}/needs`)).json() as {items:{taskId:string|null;category:string}[]};
  expect(needs.items.filter(item=>item.taskId==='oil-filter'&&['due','overdue'].includes(item.category)),'oil change still due after finishing it').toHaveLength(0);
  await page.goto(`/?car=${id}`);
  await button(page,'All history').click();
  await expect(page.getByText(/Journey test note|Dec \d+/).first()).toBeVisible();

  // The visit was recorded: every screen that was worked through, and a replay as long as the opening it belongs to.
  await page.goto(`/?car=${id}&view=usage`);
  await expect(page.getByRole('region',{name:'Replays'})).toBeVisible({timeout:20_000});
  const usage=await (await page.request.get('/api/usage')).json() as {events:UsageEvent[];replays:Replay[]};
  const mine=usageSpots(usage.events.filter(event=>Date.parse(event.at)>=began)).filter(spot=>spot.of);
  expect(new Set(mine.map(spot=>spot.step)).size,'steps recorded').toBeGreaterThanOrEqual(new Set(screens).size-1);
  const recent=usage.events.filter(event=>Date.parse(event.at)>=began),count=(run:string)=>recent.filter(event=>event.run===run).length;
  const [longest]=usage.replays.filter(row=>Date.parse(row.from)>=began).sort((a,b)=>count(b.run)-count(a.run));
  const last=Math.max(...recent.filter(event=>event.run===longest.run).map(event=>Date.parse(event.at)));
  expect((last-Date.parse(longest.to))/1000,'seconds missing from the end of the replay').toBeLessThan(4);
  const replay=await (await page.request.get('/api/usage/replay/'+longest.run)).json() as unknown[];
  test.info().annotations.push({type:'usage',description:`${mine.length} steps, ${usage.events.length} events, ${replay.length} replay changes, ${Math.round(longest.bytes/1024)} KB for ${Math.round((Date.parse(longest.to)-Date.parse(longest.from))/1000)} s`});
  console.log(test.info().annotations.at(-1)!.description);

  expect(problems,'page errors and failed requests').toEqual([]);
});
