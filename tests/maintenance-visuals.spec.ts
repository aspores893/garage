import {expect,test} from '@playwright/test';
import { howItsDone } from './helpers';

test('Plan and Library show local step photos and manufacturer diagrams on a phone',async({page},testInfo)=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:/^Plan\b/}).first().click();
  await page.getByRole('button',{name:'Search tasks',exact:true}).click();
  await page.getByRole('textbox',{name:'Search tasks'}).fill('engine air filter');
  const guide=await howItsDone(page,'Replace engine air filter');
  await guide.getByRole('img',{name:'2021 Camry Hybrid LE underhood airbox orientation'}).evaluate((img:HTMLImageElement)=>img.decode());
  await guide.getByRole('button',{name:'Next image',exact:true}).click();
  await expect(guide.getByText('Airbox spring clips released',{exact:true})).toBeVisible();
  await guide.getByRole('img',{name:'Airbox spring clips released'}).evaluate((img:HTMLImageElement)=>img.decode());
  await page.screenshot({path:testInfo.outputPath('camry-plan-filter-390.png')});
  // Later phases start collapsed; the phase's first step shows its images inline.
  await guide.getByRole('button',{name:'Refit and close'}).click();
  await guide.getByRole('img',{name:'Filter sitting flat in the lower airbox'}).evaluate((img:HTMLImageElement)=>img.decode());
  await guide.getByRole('button',{name:'Close',exact:true}).click();

  await page.goto('/');
  await page.getByRole('button',{name:/^CR-V/}).first().click();
  await page.getByRole('button',{name:'Library',exact:true}).click();
  await page.getByRole('textbox',{name:'Search guides'}).fill('drive belt');
  await page.getByRole('button',{name:/^Inspect engine drive belt/}).click();
  const gallery=page.getByRole('group',{name:'Reference images',exact:true});
  await gallery.getByRole('img',{name:'New versus extensively damaged multi-rib belt'}).evaluate((img:HTMLImageElement)=>img.decode());
  for(let i=0;i<3;i++)await gallery.getByRole('button',{name:'Next image',exact:true}).click();
  await expect(gallery.getByText('Honda 1.5T belt tensioner pointer and normal range',{exact:true})).toBeVisible();
  await gallery.getByRole('img',{name:'Honda 1.5T belt tensioner pointer and normal range'}).evaluate((img:HTMLImageElement)=>img.decode());
  await page.screenshot({path:testInfo.outputPath('crv-library-belt-390.png')});
});
