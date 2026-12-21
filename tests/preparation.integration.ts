import assert from 'node:assert/strict';
import test from 'node:test';
import {db} from '../src/server/db';
import {getSetup,saveSetup} from '../src/server/setup';
import {addPreparationShopping,receivePurchase,saveEntry} from '../src/server/records';
import {createSession,deleteDraft,getOverview,getSession,saveSession} from '../src/server/store';
import {blankSetup} from '../src/domain/rotation';
import {entry,emptyResult,resultKey,work} from '../src/domain/model';
import {tireStep} from '../src/domain/tire-inspection';
import {catalog} from '../src/content/catalog';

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
  }}}),/spec printed on the product label/);
  await saveSetup('crv',0,{...setup,verifiedSupplies:{'oil-filter':{
    identifier:'TEST-FILTER-01',source:'vin-catalog',reference:'Synthetic fitment record',
  }}});
  // Removed: stock items no longer carry a checked grade (owner, 2026-12-18: inventory never verifies fit or grade).
  await saveEntry(entry.parse({...spare(),stockFitment:{key:'engine-oil',grade:'crv-engine-oil'}}));
  await saveEntry(entry.parse({...spare(),title:'Engine oil',state:'Fluid',quantity:2,unit:'qt'}));
  await Promise.all([addPreparationShopping('crv',['oil-filter','cvt']),addPreparationShopping('crv',['oil-filter','cvt'])]);
  const overview=await getOverview('crv');
  const shopping=overview.entries.filter(row=>row.kind==='shopping');
  assert.equal(shopping.filter(row=>row.stockFitment?.key==='engine-oil').length,1);
  const fluid=shopping.find(row=>row.stockFitment?.key==='engine-oil')!;
  assert.equal(fluid.quantity,2.643);
  // A fluid with no researched amount is bought once, with the amount left blank (never invented).
  assert.deepEqual(shopping.filter(row=>row.stockFitment?.key==='cvt-fluid').map(row=>row.quantity),[null]);
  // Removed the drain-washer exclusion: parts no longer need a saved part number before they're bought (owner, 2026-12-18).
  // Removed the part-number check: a shopping line no longer copies a saved part number (owner, 2026-12-18: no fitment verification).
  const operation=crypto.randomUUID();
  await assert.rejects(receivePurchase('crv',fluid.id,operation,'Part'),/type that matches this item/);
  const received=await receivePurchase('crv',fluid.id,operation,'Fluid');
  assert.deepEqual(received.stockFitment,fluid.stockFitment);
  assert.equal((await receivePurchase('crv',fluid.id,operation,'Fluid')).id,received.id);
  assert.equal((await addPreparationShopping('crv',['oil-filter','cvt'])).added,0);
});

test('vehicle pressure settings apply to new inspections without changing earlier readings',async()=>{
  const id=crypto.randomUUID(),vehicle='camry';
  const draft=await createSession(id,vehicle,job,newWork(),false);
  const key=resultKey('tires',tireStep,'Left front');
  const material={...emptyResult(),notes:'Synthetic observed pressure',readings:{psi:30}};
  const observed=await saveSession(id,vehicle,draft.revision,{...draft.work,results:{[key]:material}},false,false);
  const {setupRevision,setup}=await getSetup(vehicle);
  const values={...setup,frontPsi:34,rearPsi:33,pressureSource:'door-placard'};
  await saveSetup(vehicle,setupRevision,values);
  await assert.rejects(saveSetup(vehicle,setupRevision,values),/Settings changed/);
  const unchanged=await getSession(id,vehicle);
  assert.deepEqual(unchanged.work,observed.work);
  assert.equal(unchanged.work.inspectionSet?.frontPsi,null);
  const installed=await getSetup(vehicle);
  // One service in progress per vehicle: each later inspection starts after the earlier draft is cleared.
  await deleteDraft(id,vehicle);
  const next=await createSession(crypto.randomUUID(),vehicle,job,newWork(),false);
  assert.equal(next.work.inspectionSet?.frontPsi,34);
  assert.equal(next.work.inspectionSet?.rearPsi,33);
  await deleteDraft(next.id,vehicle);
  await saveSetup(vehicle,installed.setupRevision,{...installed.setup,fit:'other'});
  const other=await createSession(crypto.randomUUID(),vehicle,job,newWork(),false);
  assert.equal(other.work.inspectionSet?.frontPsi,null);

});

test('saved blade, battery and build-month configuration is kept; optional branch items never reach the shopping list',async()=>{
  const vehicle='camry';
  const current=await getSetup(vehicle);
  const setup={...(current.setup??blankSetup()),buildMonth:'2021-03'};
  await assert.rejects(saveSetup(vehicle,current.setupRevision,{...setup,verifiedSupplies:{'wiper-rear':{
    identifier:'TEST-REAR',source:'vehicle-label',reference:'Synthetic label'}}}),/is for the other car/);
  await assert.rejects(saveSetup(vehicle,current.setupRevision,{...setup,buildMonth:'March 2021'}));
  await saveSetup(vehicle,current.setupRevision,{...setup,verifiedSupplies:{
    'wiper-driver':{identifier:'TEST-BLADE-D',source:'vehicle-label',reference:'Synthetic label',detail:'Synthetic length'},
    'battery-12v':{identifier:'TEST-BATTERY',source:'vehicle-label',reference:'Synthetic label',detail:'Synthetic rating'},
    'engine-filter':{identifier:'TEST-AIR-02',source:'vin-catalog',reference:'Synthetic fitment record'},
  }});
  const saved=await getSetup(vehicle);
  assert.equal(saved.setup?.buildMonth,'2021-03');
  assert.equal(saved.setup?.verifiedSupplies?.['wiper-driver']?.detail,'Synthetic length');
  const {added}=await addPreparationShopping(vehicle,['wipers','fluids','battery','engine-filter']);
  const shopping=(await getOverview(vehicle)).entries.filter(row=>row.kind==='shopping');
  // Removed the part-number check: a shopping line no longer copies a saved part number (owner, 2026-12-18: no fitment verification).
  assert(!shopping.some(row=>row.stockFitment?.key?.startsWith('wiper-')),'Blades are bought only when found worn.');
  assert(!shopping.some(row=>row.stockFitment?.key==='engine-oil'||row.stockFitment?.key==='engine-coolant'),'A top-up if low is never a purchase.');
  // Research T-BATTERY lists no tester in tool_plan.required: a tester the catalog marks optional is never a purchase.
  const testerRequired=catalog.camry.battery.tools.some(line=>/tester/i.test(line)&&!/\((optional|if needed)\)\s*$/i.test(line));
  assert.equal(shopping.some(row=>/tester/i.test(row.title)),testerRequired,'Only a required tester is a purchase.');
  assert.ok(added>=1);
});
