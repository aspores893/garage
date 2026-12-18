import test from 'node:test';
import assert from 'node:assert/strict';
import { washSuggestion } from '../src/domain/wash';
import { vehicle } from '../src/domain/model';

test('a wash is suggested two weeks after the last one, and when none is recorded',()=>{
  assert.deepEqual(washSuggestion(null,'2026-12-12'),{due:true,days:null});
  assert.deepEqual(washSuggestion('2026-12-01','2026-12-12'),{due:false,days:11});
  assert.deepEqual(washSuggestion('2026-11-28','2026-12-12'),{due:true,days:14});
  assert.deepEqual(washSuggestion('2026-12-12','2026-12-12'),{due:false,days:0});
});

test('vehicles saved before the wash field still parse',()=>{
  const car={id:'camry',odometer:null,asOf:null,vin:'',trim:'',inService:null,flags:[]};
  assert.equal(vehicle.parse(car).washedOn,undefined);
  assert.equal(vehicle.parse({...car,washedOn:'2026-12-12'}).washedOn,'2026-12-12');
});
