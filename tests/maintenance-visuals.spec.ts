import {expect,test,type Locator} from '@playwright/test';
import { button,clearDrafts,closeDialogs,howItsDone,openGarage,openJobTasks,openPlanner } from './helpers';

/** The gallery's first image decodes (served from the local cache, not a broken link). */
async function decodesFirstImage(gallery:Locator){
  await gallery.getByRole('img').first().evaluate((img:HTMLImageElement)=>img.decode());
}

test('Plan and Library show local step photos and manufacturer diagrams on a phone',async({page,request},testInfo)=>{
  test.setTimeout(120_000);
  await clearDrafts(request,'camry');
  await page.setViewportSize({width:390,height:844});
  await openGarage(page,'camry');
  await openPlanner(page,'Air filters');
  await openJobTasks(page,'Air filters');
  const guide=await howItsDone(page,'Replace engine air filter');
  const gallery=guide.getByRole('group',{name:'Reference images',exact:true}).first();
  await decodesFirstImage(gallery);
  const full=gallery.getByRole('button',{name:/^Full screen: /});
  const first=await full.getAttribute('aria-label');
  await gallery.getByRole('button',{name:'Next image',exact:true}).click();
  await expect(full).not.toHaveAttribute('aria-label',first!);
  await page.screenshot({path:testInfo.outputPath('camry-plan-filter-390.png')});
  await closeDialogs(page);

  await openGarage(page,'crv');
  await button(page,'Search guides').click();
  await page.getByRole('textbox',{name:'Search guides'}).fill('drive belt');
  await button(page,'Inspect engine drive belt').click();
  const belt=page.getByRole('dialog',{name:'Inspect engine drive belt'});
  const photos=belt.getByRole('group',{name:'Reference images',exact:true}).first();
  await decodesFirstImage(photos);
  const tensioner=photos.getByRole('img',{name:'Honda 1.5T belt tensioner pointer and normal range'});
  await tensioner.evaluate((img:HTMLImageElement)=>img.decode());
  await page.screenshot({path:testInfo.outputPath('crv-library-belt-390.png')});
});
