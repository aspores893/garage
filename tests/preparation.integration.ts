import assert from 'node:assert/strict';
import test from 'node:test';
import {db} from '../src/server/db';
import {getSetup,saveSetup} from '../src/server/setup';
import {addPreparationShopping,receivePurchase,saveEntry} from '../src/server/records';
import {createSession,getOverview,saveInspectionPlacard,saveSession} from '../src/server/store';
import {blankSetup} from '../src/domain/rotation';
import {entry,emptyResult,resultKey,work} from '../src/domain/model';
import {tireStep} from '../src/domain/tire-inspection';

assert.equal(new URL(process.env.DATABASE_URL??'http://local/').pathname,'/garage_prep_test','Use the disposable garage_prep_test database.');
const date='2026-12-02';
const spare=()=>({id:crypto.randomUUID(),vehicleId:'crv',kind:'inventory',title:'Synthetic test stock',date,odometer:null,notes:'',state:'Fluid',
  component:'',position:'',quantity:1,unit:'L',cents:null,sku:'',vendor:'',link:'',revision:0});
const newWork=()=>work.parse({date,odometer:null,performedBy:'DIY'});
const job=[{id:'tires',reason:'Synthetic integration test only',milestone:null}];
test.after(()=>db().$client.end());

test('typed fitment and current stock drive idempotent shopping across concurrent retries',async()=>{
  const setup=blankSetup();
  await assert.rejects(saveSetup('crv',0,{...setup,verifiedSupplies:{'engine-oil':{
    identifier:'Synthetic product',source:'vehicle-label',reference:'Synthetic incompatible label',grade:'camry-engine-oil',
  }}}),/verified specification/);
  await saveSetup('crv',0,{...setup,verifiedSupplies:{'oil-filter':{
    identifier:'TEST-FILTER-01',source:'vin-catalog',reference:'Synthetic fitment record',
  }}});
  await assert.rejects(saveEntry(entry.parse({...spare(),stockFitment:{key:'engine-oil',grade:'camry-engine-oil'}})),/verified specification/);
  await saveEntry(entry.parse({...spare(),stockFitment:{key:'engine-oil',grade:'crv-engine-oil'}}));
  await saveEntry(entry.parse({...spare(),title:'Engine oil',state:'Fluid',quantity:2,unit:'qt'}));
  await Promise.all([addPreparationShopping('crv',['oil-filter','cvt']),addPreparationShopping('crv',['oil-filter','cvt'])]);
  const overview=await getOverview('crv');
  const shopping=overview.entries.filter(row=>row.kind==='shopping');
  assert.equal(shopping.filter(row=>row.stockFitment?.key==='engine-oil').length,1);
  const fluid=shopping.find(row=>row.stockFitment?.key==='engine-oil')!;
  assert.equal(fluid.quantity,2.643);
  assert(!shopping.some(row=>row.stockFitment?.key==='cvt-fluid'));
  assert(!shopping.some(row=>row.title==='Drain plug washer'));
  assert.equal(shopping.find(row=>row.stockFitment?.key==='oil-filter')?.sku,'TEST-FILTER-01');
  const operation=crypto.randomUUID();
  await assert.rejects(receivePurchase('crv',fluid.id,operation,'Part'),/stock type/);
  const received=await receivePurchase('crv',fluid.id,operation,'Fluid');
  assert.deepEqual(received.stockFitment,fluid.stockFitment);
  assert.equal((await receivePurchase('crv',fluid.id,operation,'Fluid')).id,received.id);
  assert.equal((await addPreparationShopping('crv',['oil-filter','cvt'])).added,0);
});

test('an actual placard fills missing targets in the active snapshot and future inspections',async()=>{
  const id=crypto.randomUUID(),vehicle='camry';
  const draft=await createSession(id,vehicle,job,newWork(),false);
  const key=resultKey('tires',tireStep,'Left front');
  const material={...emptyResult(),notes:'Synthetic observed pressure',readings:{psi:30}};
  const observed=await saveSession(id,vehicle,draft.revision,{...draft.work,results:{[key]:material}},false,false);
  const {setupRevision}=await getSetup(vehicle);
  const values={frontPsi:34,rearPsi:33};
  await assert.rejects(saveInspectionPlacard(id,vehicle,{revision:draft.revision,setupRevision,values}),/inspection changed/);
  const updated=await saveInspectionPlacard(id,vehicle,{revision:observed.revision,setupRevision,values});
  assert.equal(updated.work.inspectionSet?.frontPsi,34);
  assert.equal(updated.work.results[key].readings.psi,30);
  assert.equal(updated.work.results[key].status,'yellow');
  assert.equal(updated.work.results[key].notes,'Synthetic observed pressure');
  const installed=await getSetup(vehicle);
  assert.equal(installed.setup?.pressureSource,'door-placard');
  const next=await createSession(crypto.randomUUID(),vehicle,job,newWork(),false);
  assert.equal(next.work.inspectionSet?.rearPsi,33);
  await assert.rejects(saveInspectionPlacard(id,vehicle,{revision:updated.revision,setupRevision:installed.setupRevision,values:{...values,frontPsi:35}}),/already on file/);
  await saveSetup(vehicle,installed.setupRevision,{...installed.setup,fit:'other'});
  const other=await createSession(crypto.randomUUID(),vehicle,job,newWork(),false);
  assert.equal(other.work.inspectionSet?.frontPsi,null);
  const latest=await getSetup(vehicle);
  await assert.rejects(saveInspectionPlacard(other.id,vehicle,{revision:0,setupRevision:latest.setupRevision,values}),/installed fitment/);
});
