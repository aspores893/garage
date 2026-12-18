import { test } from 'node:test';
import assert from 'node:assert/strict';
import { navSearch,parseNav,type Nav } from '../src/ui/nav';

const id='3f2b8c1e-5d4a-4c7b-9e2f-1a2b3c4d5e6f';
const base:Nav={car:'camry',screen:'Garage',session:null,visit:null,job:'schedule',seed:null,stamp:0};

test('the URL round-trips car, screen, session, visit and job',()=>{
  const nav:Nav={...base,car:'crv',screen:'History',visit:id,job:'issues'};
  const search=navSearch(nav);
  assert.equal(search,`?car=crv&view=history&visit=${id}&job=issues`);
  assert.deepEqual(parseNav(search,null),nav);
  assert.equal(navSearch(base),'?car=camry');
  assert.equal(navSearch({...base,screen:'Service',session:id},'defer'),`?car=camry&view=service&session=${id}&sheet=defer`);
});

test('unknown or malformed values fall back instead of failing',()=>{
  assert.deepEqual(parseNav('?car=tesla&view=nope&session=../../etc&job=<script>',null),base);
  // Without a car in the URL the remembered car applies.
  assert.equal(parseNav('?view=library',null,'crv').car,'crv');
  assert.equal(parseNav('?car=camry',null,'crv').car,'camry');
});

test('the plan seed and tab stamp ride in history state, not the URL',()=>{
  const seed={value:{tasks:[{id:'oil-filter'}],keepDefaults:true},version:2};
  const nav=parseNav('?car=camry&view=service',{garageSeed:seed,garageStamp:4});
  assert.deepEqual(nav.seed,seed);
  assert.equal(nav.stamp,4);
  assert.ok(!navSearch(nav).includes('oil-filter'));
});
