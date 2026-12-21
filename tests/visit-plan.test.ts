// node --import tsx --test tests/visit-plan.test.ts
// The visit organizer (owner, 2026-12-12): every selected job's steps in one run, organized around the car's state.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog } from '../src/content/catalog';
import { emptyResult,resultKey,session as sessionSchema,work,type VehicleId } from '../src/domain/model';
import { liftOnce } from '../src/domain/run-order';
import { planVisit } from '../src/domain/visit-plan';
import { carStateText,journeySteps,nextServiceStep } from '../src/ui/journey-steps';
import { walkthroughSteps } from '../src/domain/walkthrough';

const itemsFor=(car:VehicleId,ids:string[])=>ids.flatMap(id=>{
  const procedure=catalog[car][id];
  assert.ok(procedure,`${car}:${id}`);
  return procedure.steps.flatMap(step=>step.positions.map(position=>({procedure,step,position,key:resultKey(id,step.id,position)})));
});
function plan(car:VehicleId,ids:string[]){
  const items=itemsFor(car,ids);
  const rows=planVisit({vehicleId:car},items,()=>true);
  assert.ok(rows,`no plan for ${car} ${ids.join(' ')}`);
  return {items,rows};
}
const lines=(row:{step:{guide?:{checklist:(string|{label:string})[]}}})=>(row.step.guide?.checklist??[]).map(line=>typeof line==='string'?line:line.label);
const at=(rows:ReturnType<typeof plan>['rows'],pattern:RegExp)=>rows.findIndex(row=>lines(row).some(line=>pattern.test(line))||pattern.test(row.step.label));
const moves=(rows:ReturnType<typeof plan>['rows'],kind:string)=>rows.filter(row=>row.move===kind).length;

function invariants(car:VehicleId,ids:string[]){
  const {items,rows}=plan(car,ids);
  // Every step is completed exactly once, and each job's steps complete in the job's own order.
  const finished=rows.flatMap(row=>row.finishes.map(item=>item.key));
  assert.deepEqual([...finished].sort(),items.map(item=>item.key).sort(),`${ids.join(' ')}: every step completes once`);
  // A check another step's reading completes (the dipstick, the brake fluid level) completes on that step's screen.
  const mirrored=new Set(rows.flatMap(row=>row.mirrors?.map(item=>item.key)??[]));
  for(const id of ids){
    const own=items.filter(item=>item.procedure.id===id&&!mirrored.has(item.key)).map(item=>item.key);
    assert.deepEqual(finished.filter(key=>own.includes(key)),own,`${id} keeps its order`);
  }
  return rows;
}

test('a single job keeps its own screens', () => {
  for(const [car,id] of [['crv','oil-filter'],['camry','oil-filter'],['crv','rotate'],['camry','rotate'],['crv','engine-filter']] as [VehicleId,string][]){
    const {items,rows}=plan(car,[id]);
    assert.deepEqual([...new Set(rows.map(row=>row.key))],items.map(item=>item.key),`${car}:${id}`);
    // Each step as researched, except that raising and lowering the car are screens of their own (owner, 2026-12-12).
    for(const item of items.filter(item=>!(item.step.guide?.checklist??[]).some(line=>typeof line!=='string'&&line.state))){
      const own=lines(item);
      assert.ok(rows.some(row=>row.key===item.key&&own.every((line,index)=>lines(row)[index]===line)),`${car}:${id} ${item.step.id} shows as researched`);
    }
  }
});

test('raising and lowering the car are screens of their own', () => {
  for(const [car,ids] of [['camry',['rotate']],['crv',['oil-filter','rotate']],['camry',['oil-filter','engine-coolant']]] as [VehicleId,string[]][]){
    const {rows}=plan(car,ids);
    // Fluid jobs and rotations raise all four corners, level (owner, 2026-12-19); the rear comes down first.
    for(const row of rows.filter(row=>row.move==='lower'))assert.deepEqual(lines(row),['Lower the rear','Lower the car'],`${car} ${ids.join(' ')}`);
    const torque=rows.find(row=>lines(row).includes('Torque each wheel'));
    if(torque)assert.equal(torque.move,undefined,'torquing the nuts is its own screen');
  }
});

test('a CR-V 30,000-mile visit raises the car once, plus the CVT recheck after its drive', () => {
  const rows=invariants('crv',['oil-filter','cvt','coolant-drain-fill','brake-fluid','rotate','diff']);
  // Honda: after the drive that runs the CVT pump, raise level again and repeat the level check.
  assert.equal(moves(rows,'raise-all')+moves(rows,'raise-front'),2);
  assert.equal(moves(rows,'lower'),2);
  const drive=at(rows,/^Drive to run the CVT pump/),second=rows.findLastIndex(row=>row.move==='raise-all');
  assert.ok(drive>=0&&drive<second&&at(rows,/^Recheck the CVT level/)>second);
  // The drive comes after everything that needs the car parked: the bleed, the wheel torque, the AWD check.
  for(const pattern of [/^Check the pedal/,/^Torque each wheel/,/^Run Honda/])assert.ok(at(rows,pattern)<drive,String(pattern));
  // The differential is never empty while the engine runs.
  const filled=at(rows,/^Pump in DPSF-II/);
  assert.ok(at(rows,/^Drain the old fluid/)<filled);
  for(const pattern of [/^Cycle the selector/,/^Start the engine and let it run/,/^Run until the fan/])assert.ok(at(rows,pattern)<at(rows,/^Drain the old fluid/)||at(rows,pattern)>filled,String(pattern));
  // The coolant opens cold, before anything warms the engine; the oil drains cold (owner, 2026-12-12).
  assert.ok(at(rows,/^Open the coolant tank/)<at(rows,/^Run until the fan/));
  assert.ok(at(rows,/let the oil drain/)<at(rows,/^Start the engine and let it run|^Run until the fan/));
  // Every fill happens on four stands, level (owner, 2026-12-19).
  for(const pattern of [/^Fill the tank to MAX/,/^Fill through the top opening/,/^Pump in DPSF-II/,/^Add the new oil/]){
    const index=at(rows,pattern),lift=rows.slice(0,index).findLast(row=>/^(raise|lower)/.test(row.move??''));
    assert.ok(index>=0&&lift?.move==='raise-all',String(pattern));
  }
  assert.equal(at(rows,/^Warm up/),-1,'no separate warm-up: the coolant bleed already warmed the engine');
  // The brakes are bled while the rotation has the wheels off.
  assert.ok(at(rows,/^Remove each wheel/)<at(rows,/^Pump and hold the pedal/));
  assert.ok(at(rows,/^Pump and hold the pedal/)<at(rows,/^Fit each wheel/));
  // The engine never runs while a fluid it needs is out: the oil's leak check waits for the CVT refill.
  for(const pattern of [/^Start the engine and let it run/,/^Run until the fan/]){
    const run=at(rows,pattern);
    assert.ok(run<at(rows,/^Drain the CVT fluid/)||run>at(rows,/^Fill through the top opening/),String(pattern));
  }
  // The cold coolant check comes after the coolant run, once the engine cools.
  assert.ok(at(rows,/^Run until the fan/)<at(rows,/^Check the cold coolant level/));
});

test('the wheel nuts are loosened once for a rotation and a brake bleed', () => {
  const rows=invariants('crv',['brake-fluid','rotate']);
  assert.equal(rows.filter(row=>lines(row).some(line=>/^Loosen/.test(line))||/^Loosen the wheel nuts$/.test(row.step.label)).length,1);
  assert.equal(at(rows,/^Refit the wheels$/),-1,'the rotation refits the wheels');
});

test('a Toyota coolant and transaxle visit removes the shared under cover once', () => {
  const rows=invariants('camry',['engine-coolant','inverter','transaxle']);
  assert.ok(rows.flatMap(lines).filter(line=>/under cover/i.test(line)&&/^(Lower|Remove)/.test(line)).length<=1);
  assert.ok(at(rows,/^Drain the engine coolant/)<at(rows,/^Start in maintenance mode/),'the coolant opens cold');
  assert.equal(moves(rows,'raise-all')+moves(rows,'raise-front'),1);
});

test('a Toyota oil and coolant change refills both on stands and checks the oil for drips during the coolant bleed', () => {
  // Owner, 2026-12-12: drain the oil cold while the coolant drains, refill both, check the oil for drips during the bleed.
  // Owner, 2026-12-19: fills happen with the car level on four stands; it comes down for the dipstick and the cold level.
  const {items,rows}=plan('camry',['oil-filter','engine-coolant']);
  const finished=rows.flatMap(row=>row.finishes.map(item=>item.key));
  assert.deepEqual([...finished].sort(),items.map(item=>item.key).sort());
  assert.equal(moves(rows,'raise-all')+moves(rows,'raise-front'),1);
  assert.equal(moves(rows,'lower'),1);
  assert.equal(at(rows,/^Run the engine in maintenance mode/),-1,'the coolant bleed is the oil leak run');
  const lower=rows.findIndex(row=>row.move==='lower');
  assert.ok(at(rows,/^Remove the drain plug$|let the oil drain/)<lower&&at(rows,/^Drain the engine coolant/)<lower);
  assert.ok(at(rows,/^Refit the center under cover/)>0&&at(rows,/^Refit the center under cover/)<lower,'the oil under cover goes back before lowering');
  assert.ok(at(rows,/^Add the new oil/)<at(rows,/^Start in maintenance mode/)&&at(rows,/^Fill the radiator/)<lower);
  assert.ok(at(rows,/^Start in maintenance mode/)<at(rows,/^Check the drain plug and filter for drips/)&&at(rows,/^Check the drain plug and filter for drips/)<lower);
  assert.ok(lower<at(rows,/^Read the dipstick/)&&lower<at(rows,/^Read the cold/));
  assert.ok(at(rows,/let the engine cool/i)<at(rows,/^Read the cold/));
  assert.equal(at(rows,/^Warm up/),-1,'no warm-up before an oil change (owner, 2026-12-12)');
});

test('a CVT change on its own warms up before the car goes up', () => {
  const {rows}=plan('crv',['cvt']);
  const warm=rows.findIndex(row=>row.move==='warm');
  assert.ok(warm>=0&&warm<rows.findIndex(row=>row.move==='raise-all'));
});

test('a screen built from parts of steps shows only its own lines\' photos and no jack tools off a raise or lower', () => {
  const {rows}=plan('camry',['transaxle','inverter','oil-filter']);
  for(const row of rows.filter(row=>row.built)){
    const guide=row.step.guide!;
    const shown=new Set((guide.checklist as {views?:string[]}[]).flatMap(line=>line.views??[]));
    for(const view of guide.views)assert.ok(shown.has(view.mark?`${view.id}#${view.mark}`:view.id)||shown.has(view.id),`${row.step.label}: ${view.id}`);
    if(row.move!=='lower'&&!row.move?.startsWith('raise'))assert.ok(!guide.tools.some(tool=>/jack|stand|chock/i.test(tool)),`${row.step.label} tools`);
  }
});

test('a built screen lists the tools of its own lines, not of lines moved elsewhere', () => {
  const {rows}=plan('camry',['oil-filter','engine-coolant','engine-filter']);
  for(const row of rows.filter(row=>row.built)){
    const lines=row.step.guide!.checklist as {label:string;tools?:string[]}[];
    const own=new Set(lines.flatMap(line=>line.tools??[]));
    if(lines.every(line=>line.tools))assert.deepEqual(new Set(row.step.guide!.tools),own,row.step.label);
  }
  const dipstick=rows.find(row=>(row.step.guide!.checklist as {label:string}[]).some(line=>line.label==='Read the dipstick'))!;
  assert.ok(!dipstick.step.guide!.tools.includes('Under-cover fastener tools'),'the under cover went back on an earlier screen');
});

test('fill-in work happens while the oil drains', () => {
  const rows=invariants('crv',['oil-filter','engine-filter']);
  const drain=at(rows,/^Remove the drain plug$|let the oil drain/),filter=at(rows,/^Lift out the filter/),refit=at(rows,/^Remove the old filter/);
  assert.ok(drain<filter&&filter<refit);
});

test('a Toyota brake bleed during a rotation uses the wheels-off window', () => {
  const rows=invariants('camry',['brake-fluid','rotate','oil-filter']);
  assert.ok(at(rows,/^Remove each wheel/)<at(rows,/^Connect the bleeder hose/));
  assert.ok(at(rows,/^Connect the bleeder hose/)<at(rows,/^Fit each wheel/));
  assert.equal(moves(rows,'raise-all')+moves(rows,'raise-front'),1);
  assert.equal(rows.findIndex(row=>row.move==='warm'),-1,'no warm-up before an oil change (owner, 2026-12-12)');
});

test('the differential check runs on the ground after a lower the job never wrote', () => {
  const rows=invariants('crv',['diff']);
  assert.equal(moves(rows,'lower'),1);
  assert.ok(at(rows,/^Lower the car$/)<at(rows,/^Run Honda/));
});

test('only new visits are organized; a draft saved before keeps its run order', () => {
  const base={id:'0b0c0f7e-7b6a-4d2c-9a55-3c0b9f0d6a11',vehicleId:'crv',version:'test',revision:1,status:'draft',updatedAt:'2026-12-12',
    tasks:['oil-filter','rotate'].map(id=>({procedure:catalog.crv[id],reason:'test'}))};
  const old=sessionSchema.parse({...base,work:work.parse({date:'2026-12-12',odometer:null,performedBy:'DIY'})});
  const steps=walkthroughSteps(old);
  assert.deepEqual(journeySteps(old).map(row=>row.key),liftOnce(old,steps,()=>true).map(row=>row.key));
  const fresh=sessionSchema.parse({...base,work:work.parse({date:'2026-12-12',odometer:null,performedBy:'DIY',plan:1})});
  const rows=journeySteps(fresh);
  assert.ok(rows.every(row=>row.finishes));
  // Deferring the oil change skips its screens but keeps the rotation's raise and lower.
  const next=(index:number)=>nextServiceStep(rows,index,{taskStates:{'oil-filter':'deferred'},results:{}});
  const visited:number[]=[];
  for(let index=next(-1);index>=0;index=next(index))visited.push(index);
  assert.ok(visited.every(index=>rows[index].procedure.id==='rotate'||rows[index].move),'only the rotation and the car moves');
  assert.ok(visited.some(index=>rows[index].move==='raise-all')&&visited.some(index=>rows[index].move==='lower'));
});

test('every organizer rule still matches the research it describes', async () => {
  // A reworded line would silently lose its rule (a drain no longer blocking the engine, a cold check no longer cold).
  const {ruleTables,moveSources}=await import('../src/content/visit-rules');
  const {guidedTask}=await import('../src/content/guided');
  type Checklist={guide?:{checklist:(string|{label:string})[]}};
  const linesOf=(car:VehicleId,task:string)=>((guidedTask(car,task)?.steps??[]) as unknown as Checklist[])
    .flatMap(step=>(step.guide?.checklist??[]).flatMap(line=>typeof line==='string'?[]:[line.label]));
  // The tire and wheel checks are catalog steps (src/domain/wheel-area.ts), not guided research.
  const stepsOf=(car:VehicleId,task:string)=>[...(guidedTask(car,task)?.steps??[]).map(step=>step.key),...(catalog[car][task]?.steps??[]).map(step=>step.id)];
  const check=(cars:VehicleId[],task:string,rule:import('../src/content/visit-rules').JobRule)=>{
    const present=cars.filter(car=>guidedTask(car,task)||catalog[car][task]);
    const withLines=Object.values(rule.with??{}).flatMap(row=>[...(row.lines??[]).map(line=>line.match),...(row.before??[]).flat()]);
    for(const match of [...(rule.lines??[]).map(line=>line.match),...withLines])
      assert.ok(present.some(car=>linesOf(car,task).some(label=>match.test(label))),`${cars.join('/')}:${task} has no line ${match}`);
    for(const [key,step] of Object.entries(rule.steps??{})){
      assert.ok(present.some(car=>stepsOf(car,task).includes(key)),`${cars.join('/')}:${task} has no step ${key}`);
      for(const pattern of step.order??[])
        assert.ok(present.some(car=>linesOf(car,task).some(label=>pattern.test(label))),`${task}:${key} order ${pattern}`);
    }
  };
  for(const [key,rule] of Object.entries(ruleTables.rules)){
    const [car,task]=key.split(':') as [VehicleId,string];
    assert.ok(guidedTask(car,task),`${key} is not a guided job`);
    check([car],task,rule);
  }
  for(const [task,rule] of Object.entries(ruleTables.shared))if(rule.lines?.length||rule.steps)check(['camry','crv'],task,rule);
  for(const sources of Object.values(moveSources))for(const source of sources)
    assert.ok((['camry','crv'] as VehicleId[]).some(car=>stepsOf(car,source.task).includes(source.step)),`${source.task}:${source.step}`);
});

test('each screen plays the clips of its own lines, and each clip plays on one screen (owner, 2026-12-14)', async () => {
  const { runClips } = await import('../src/content/step-clips');
  const visits:[VehicleId,string[]][]=[['camry',['oil-filter']],['camry',['oil-filter','rotate','transaxle','engine-coolant']],
    ['crv',['oil-filter','rotate','cvt','diff']],['crv',['oil-filter','rotate']],['crv',['cvt']]];
  for(const [car,ids] of visits){
    const {rows}=plan(car,ids);
    const placed=runClips(car,rows as never);
    const where=new Map<string,number>();
    placed.forEach((list,screen)=>{for(const clip of list){
      assert.ok(!where.has(clip.id),`${car} ${ids.join('+')}: ${clip.id} on screens ${where.get(clip.id)} and ${screen}`);
      where.set(clip.id,screen);
      // A clip only plays where one of the screen's lines comes from one of its sub-steps.
      const row=rows[screen];
      const subs=new Set([row.step.id,...(row.step.guide?.checklist??[]).flatMap(line=>typeof line==='string'?[]:line.from??[]),
        ...(row.covers??[]).map(c=>c.step.id),...((row.step.guide as {from?:string[]}|undefined)?.from??[])]);
      assert.ok(clip.steps.some(sub=>subs.has(sub)),`${car} ${ids.join('+')}: ${clip.id} on "${row.step.label}"`);
    }});
    assert.ok(Math.max(...placed.map(list=>list.length))<=5,`${car} ${ids.join('+')}: at most 5 clips on a screen`);
  }
  // The oil filter screen that borrows "Refit the under cover" no longer plays the dipstick and recycling footage.
  const {rows}=plan('camry',['oil-filter','rotate','transaxle','engine-coolant']);
  const placed=runClips('camry',rows as never);
  const filter=rows.findIndex(row=>/oil filter/i.test(row.step.label));
  assert.ok(filter>=0);
  assert.ok(!placed[filter].some(clip=>clip.steps.includes('final-level')||clip.steps.includes('close-up')),placed[filter].map(clip=>clip.id).join(' '));
});

test('a visit is named by its highest milestone, as the plan names it (audit 2026-12-14: "75,000" on the 80,000 plan)', async () => {
  const { draftTitle } = await import('../src/ui/journey-steps');
  const task=(id:string,milestone:number|null)=>({procedure:{id,title:id},milestone});
  const session={vehicleId:'camry',work:{code:''},tasks:[task('engine-filter',75000),task('fluids',80000),task('lights',null)]} as unknown as Parameters<typeof draftTitle>[0];
  assert.equal(draftTitle(session),'80,000-mile service');
});

test('plan 2 visits check each wheel on one screen; each part keeps its own result (round 4, 2026-12-14)', async () => {
  const { recordStep } = await import('../src/domain/walkthrough');
  const { wheelPart } = await import('../src/domain/wheel-area');
  for(const [car,ids] of [['camry',['tires','brakes','hoses','cv','ball','steering']],['crv',['tires','brake-visual','hoses','cv','suspension']]] as [VehicleId,string[]][]){
    const base={id:'0b0c0f7e-7b6a-4d2c-9a55-3c0b9f0d6a12',vehicleId:car,version:'test',revision:1,status:'draft',updatedAt:'2026-12-14',
      tasks:ids.filter(id=>catalog[car][id]).map(id=>({procedure:catalog[car][id],reason:'test'}))};
    const make=(plan:1|2)=>sessionSchema.parse({...base,work:work.parse({date:'2026-12-14',odometer:null,performedBy:'DIY',plan})});
    const before=journeySteps(make(1)),after=journeySteps(make(2));
    const perPart=before.filter(row=>wheelPart(row.step.id)&&row.position!=='Vehicle').length;
    const wheels=after.filter(row=>row.corner);
    assert.equal(wheels.length,4,`${car}: one wheel screen per corner`);
    assert.equal(wheels.flatMap(row=>row.corner!).length,perPart,`${car}: every part is on a wheel screen`);
    assert.ok(after.length<before.length-perPart/2,`${car}: ${before.length} screens became ${after.length}`);
    // The tire check keeps its own screen per wheel.
    assert.equal(after.filter(row=>row.step.id==='tire-condition'||row.procedure.id==='tires'&&row.position!=='Vehicle').length,
      before.filter(row=>row.step.id==='tire-condition'||row.procedure.id==='tires'&&row.position!=='Vehicle').length);
    // Saving a wheel screen saves every part on it; nothing else.
    const session=make(2),screen=wheels[0];
    const saved=recordStep(session,session.work,screen,after,0);
    const done=Object.keys(saved.results).filter(key=>saved.results[key].done).sort();
    assert.deepEqual(done,screen.corner!.map(row=>row.key).sort());
  }
  // A plan 1 draft keeps a screen per part, so its saved cursor still points at the same screen.
  const old=sessionSchema.parse({id:'0b0c0f7e-7b6a-4d2c-9a55-3c0b9f0d6a13',vehicleId:'camry',version:'test',revision:1,status:'draft',updatedAt:'2026-12-14',
    tasks:['brakes','hoses'].map(id=>({procedure:catalog.camry[id],reason:'test'})),work:work.parse({date:'2026-12-14',odometer:null,performedBy:'DIY',plan:1})});
  assert.ok(!journeySteps(old).some(row=>row.corner));
});

test('with a rotation each wheel is one stop with the wheel off; pads are measured and every part is checked (owner, 2026-12-14)', async () => {
  const { wheelPart,wheelParts,wheelResultError,wheelCondition,areaSteps } = await import('../src/domain/wheel-area');
  const { emptyResult } = await import('../src/domain/model');
  for(const [car,ids] of [['camry',['oil-filter','rotate','tires','brakes','hoses','cv']],['crv',['rotate','tires','brake-visual','brakes','hoses']]] as [VehicleId,string[]][]){
    const s=sessionSchema.parse({id:'0b0c0f7e-7b6a-4d2c-9a55-3c0b9f0d6a14',vehicleId:car,version:'test',revision:1,status:'draft',updatedAt:'2026-12-14',
      tasks:ids.map(id=>({procedure:catalog[car][id],reason:'test'})),work:work.parse({date:'2026-12-14',odometer:null,performedBy:'DIY',plan:2})});
    const rows=journeySteps(s);
    assert.ok(rows.some(row=>row.move==='raise-all'),`${car}: organized, not the fallback order`);
    const off=rows.findIndex(row=>row.step.id==='remove-wheels'),on=rows.findIndex(row=>row.step.id==='mount-wheels');
    const checks=rows.map((row,at)=>({row,at})).filter(({row})=>row.corner||row.step.id==='grounded-tire'||row.step.id==='area-line');
    assert.equal(checks.filter(({row})=>row.corner).length,4,`${car}: four wheel stops`);
    for(const {row,at} of checks)assert.ok(at>off&&at<on,`${car}: ${row.step.id} ${row.position} with the wheels off`);
    // The tire shares its wheel's screen and is saved with it.
    for(const {row} of checks.filter(({row})=>row.corner)){
      assert.equal(row.tire?.position,row.position,`${car}: ${row.position} screen has its tire`);
      const saves=[...row.finishes??[],...row.group??[]].map(item=>item.key);
      assert.ok(saves.includes(row.tire!.key),`${car}: ${row.position} saves the tire`);
    }
    assert.equal(rows.filter(row=>row.step.id==='grounded-tire').length,0,`${car}: no separate tire screens`);
  }
  // Without a rotation the checks stay on the ground.
  const ground=sessionSchema.parse({id:'0b0c0f7e-7b6a-4d2c-9a55-3c0b9f0d6a15',vehicleId:'camry',version:'test',revision:1,status:'draft',updatedAt:'2026-12-14',
    tasks:['tires','brakes'].map(id=>({procedure:catalog.camry[id],reason:'test'})),work:work.parse({date:'2026-12-14',odometer:null,performedBy:'DIY',plan:2})});
  assert.equal(journeySteps(ground).filter(row=>row.corner).length,4);
  assert.ok(journeySteps(ground).every(row=>!row.tire),'wheels on: the tire keeps its own screen');
  assert.equal(journeySteps(ground).filter(row=>row.step.id==='grounded-tire').length,4);
  // The owner's own pad readings and every surface are accepted; a part chosen Acceptable with its readings is Acceptable.
  const pads=areaSteps('camry','brakes')!.find(step=>wheelPart(step.id)==='pads')!;
  const all=(value:'clear'|'monitor')=>Object.fromEntries(wheelParts.pads.surfaces.map(surface=>[surface.id,value]));
  const measured={...emptyResult(),wheelCoverage:all('clear'),readings:{inner:7,outer:7.5}};
  const status=wheelCondition('camry',pads,'pads','Left front',measured);
  assert.equal(status,'green');
  assert.equal(wheelResultError('camry',pads,'Left front',{...measured,status},'grounded'),null);
  assert.equal(wheelCondition('camry',pads,'pads','Left front',{...measured,readings:{}}),'gray','the measuring job still needs the numbers');
  const hidden=areaSteps('camry','cv')!.find(step=>wheelPart(step.id)==='cv-inner')!;
  const boot={...emptyResult(),wheelCoverage:{boot:'clear' as const}};
  assert.equal(wheelResultError('camry',hidden,'Left front',{...boot,status:wheelCondition('camry',hidden,'cv-inner','Left front',boot)},'grounded'),null);
});

test('the hood checks of every job share one screen, after any work that changes those fluids (owner, 2026-12-14, round 4 frame A2)', async () => {
  const { recordStep } = await import('../src/domain/walkthrough');
  for(const [car,ids,expected] of [
    ['camry',['oil-filter','fluids','cool-inspect','battery','wipers'],['fluids:engine-coolant-level','fluids:inverter-coolant-level','fluids:brake-fluid-level','cool-inspect:cooling']],
    ['crv',['oil-filter','fluids','cool-inspect','battery','belt','wipers'],['fluids:engine-coolant-level','fluids:brake-fluid-level','cool-inspect:cooling','battery:inspect','belt:belt']],
  ] as [VehicleId,string[],string[]][]){
    const rows=invariants(car,ids);
    const hood=rows.filter(row=>row.hood);
    assert.equal(hood.length,1,`${car}: one hood screen`);
    assert.deepEqual(hood[0].finishes.map(item=>`${item.procedure.id}:${item.step.id}`),expected);
    // Every line on it names the check it belongs to; the washer top-up rides with the brake fluid check.
    assert.equal(hood[0].lineKeys?.length,lines(hood[0]).length);
    // One dipstick reading after the leak run serves the oil change and the fluid check (2026-12-14).
    assert.equal(rows.filter(row=>lines(row).some(line=>/dipstick/i.test(line))).length,1,`${car}: one dipstick screen`);
    const dipstick=rows.find(row=>lines(row).some(line=>/dipstick/i.test(line)))!;
    assert.ok(at(rows,/^Refill and check for oil leaks/)<rows.indexOf(dipstick));
    assert.ok(dipstick.finishes.some(item=>item.key==='fluids/oil-dipstick/Vehicle'));
    // Saving the screen saves every check on it, and an unset check stays not inspected.
    const session=sessionSchema.parse({id:'0b0c0f7e-7b6a-4d2c-9a55-3c0b9f0d6a14',vehicleId:car,version:'test',revision:1,status:'draft',updatedAt:'2026-12-14',
      tasks:ids.map(id=>({procedure:catalog[car][id],reason:'test'})),work:work.parse({date:'2026-12-14',odometer:null,performedBy:'DIY',plan:2})});
    const steps=journeySteps(session),screen=steps.find(row=>row.hood)!;
    assert.equal(screen.step.label,hood[0].step.label);
    const saved=recordStep(session,session.work,screen,steps,0);
    for(const item of screen.finishes!)assert.deepEqual([saved.results[item.key].done,saved.results[item.key].status],[true,'gray']);
    assert.notEqual(saved.taskStates['cool-inspect'],'done','an unset check is never passed');
    // The oil change's condition is the fluid check's oil reading too.
    const oil=steps.find(row=>row.mirrors?.length)!;
    const read={...session.work,results:{...session.work.results,[oil.key]:{...session.work.results[oil.key]??emptyResult(),status:'green' as const}}};
    const after=recordStep(session,read,oil,steps,0);
    for(const {key} of oil.mirrors!)assert.deepEqual([after.results[key].done,after.results[key].status],[true,'green']);
  }
  // Coolant work comes first: the level checks read what that work left.
  const coolant=invariants('camry',['fluids','engine-coolant','cool-inspect']);
  assert.ok(at(coolant,/^Check the cold coolant level/)<coolant.findIndex(row=>row.hood));
  // A brake bleed reads the brake fluid level at its own final check, which completes the fluid check's reading; the hood
  // stop doesn't wait for the bleed (review board, 2026-12-18).
  for(const [car,ids,final] of [['crv',['fluids','brake-fluid','rotate'],'brake-fluid/brake-final-check/Vehicle'],
    ['camry',['fluids','brake-fluid','rotate'],'brake-fluid/finish-check/Vehicle']] as [VehicleId,string[],string][]){
    const rows=invariants(car,ids);
    const mirror=rows.find(row=>row.mirrors?.some(item=>item.key==='fluids/brake-fluid-level/Vehicle'))!;
    assert.ok(mirror,`${car}: the brake fluid level is read once`);
    assert.equal(mirror.mirrors!.find(item=>item.key==='fluids/brake-fluid-level/Vehicle')!.from,final);
    assert.ok(rows.findIndex(row=>row.hood)<rows.findIndex(row=>row.move==='raise-all'),`${car}: the hood stop comes before the raise`);
  }
});

test('the washer fluid tick at the hood stop is kept with the visit and shows on the report (owner, 2026-12-14)', async () => {
  const { reportRows } = await import('../src/server/report-rows');
  const key='fluids/brake-fluid-level/Vehicle';
  const session=sessionSchema.parse({id:'0b0c0f7e-7b6a-4d2c-9a55-3c0b9f0d6a15',vehicleId:'crv',version:'test',revision:1,status:'draft',updatedAt:'2026-12-14',
    tasks:[{procedure:catalog.crv.fluids,reason:'test'}],
    work:work.parse({date:'2026-12-14',odometer:null,performedBy:'DIY',plan:2,results:{[key]:{done:true,status:'green',toppedUp:['washer']}}})});
  assert.deepEqual(session.work.results[key].toppedUp,['washer'],'the schema keeps the tick');
  const row=reportRows(session).find(item=>item.stepId==='brake-fluid-level')!;
  assert.ok(row.readings.includes('Washer fluid topped up'));
});

test('a visit\'s lower screen shows and saves only the lower; the torque screen saves the torque (owner, 2026-12-14)', async () => {
  const { screenSubSteps } = await import('../src/ui/journey-steps');
  for(const car of ['camry','crv'] as VehicleId[]){
    const session=sessionSchema.parse({id:'0b0c0f7e-7b6a-4d2c-9a55-3c0b9f0d6a16',vehicleId:car,version:'test',revision:1,status:'draft',updatedAt:'2026-12-14',
      tasks:[{procedure:catalog[car].rotate,reason:'test'}],work:work.parse({date:'2026-12-14',odometer:null,performedBy:'DIY',plan:2})});
    const steps=journeySteps(session);
    const lower=steps.find(row=>row.move==='lower'&&row.procedure.id==='rotate')!;
    assert.deepEqual(screenSubSteps(lower),['lower-car'],`${car}: lower screen`);
    const torque=steps.find(row=>lines(row).includes('Torque each wheel'))!;
    assert.deepEqual(screenSubSteps(torque),['torque-nuts'],`${car}: torque screen`);
  }
});

test('the CVT recheck repeats the applicable method, views, seal condition and original spec',()=>{
  const rows=plan('crv',['cvt']).rows;
  const repeat=rows.find(row=>row.step.label==='Recheck the CVT level')!.step.guide!;
  const list=repeat.checklist.filter(line=>typeof line!=='string');
  assert.match(list.find(line=>line.from?.includes('cycle-selector'))!.detail!,/3 seconds/);
  assert.match(list.find(line=>line.from?.includes('read-level'))!.stop!,/don’t drive/);
  const seal=list.find(line=>line.from?.includes('seal-check'))!;
  assert.match(seal.detail!,/separate washer/);
  assert.ok(seal.specs?.some(value=>value.includes('ft')));
  assert.ok(repeat.views.some(view=>view.id==='provided-crv-cvt-check-again'));
});

test('a concern on a shared hood stop appears once in review before Next',async()=>{
  const {reviewLines}=await import('../src/ui/service-review');
  const session=sessionSchema.parse({id:'0b0c0f7e-7b6a-4d2c-9a55-3c0b9f0d6a14',vehicleId:'crv',version:'test',revision:1,status:'draft',updatedAt:'2026-12-14',
    tasks:['oil-filter','fluids','belt'].map(id=>({procedure:catalog.crv[id],reason:'test'})),work:work.parse({date:'2026-12-14',odometer:null,performedBy:'DIY',plan:2})});
  const steps=journeySteps(session),hood=steps.find(row=>row.hood)!;
  const check=hood.finishes!.find(item=>item.procedure.id==='belt')!;
  session.work.results[check.key]={...emptyResult(),status:'red'};
  const {attention}=reviewLines(session,[],[]);
  assert.equal(attention.length,1);
  assert.equal(attention[0].index,steps.indexOf(hood));
  assert.equal(attention[0].issue?.component,'belt');
  session.work.results[check.key].status='green';
  assert.equal(reviewLines(session,[],[]).attention.length,0);
});

// Real visits, built through the step list the app uses (walkthroughSteps moves every wheel-corner step together), not
// catalog order. Review board, 2026-12-18: the owner's saved 19-job CR-V service and "Select all" fell back to one job
// after another because the hoses' brake-line step joined every job between it and the corners into one.
test('real visits are organized, and in a physically sound order (review board, 2026-12-18)', () => {
  const owner='belt,tires,wipers,cabin-filter,engine-filter,lights,battery,fluids,oil-filter,brakes,cv,hoses,exhaust,fuel,steering,suspension,underbody,brake-fluid,cvt';
  const visits:[VehicleId,string[],{raises:number;hood:number}][]=[
    ['crv',owner.split(','),{raises:2,hood:1}],
    ['crv',Object.keys(catalog.crv),{raises:2,hood:2}],
    ['camry',Object.keys(catalog.camry),{raises:1,hood:1}],
    ['camry',['tires','brakes','hoses','cv','suspension','fluids','battery','oil-filter','rotate','brake-fluid','engine-filter','cabin-filter'],{raises:1,hood:1}],
  ];
  for(const [car,ids,limits] of visits){
    const name=`${car} ${ids.length} jobs`;
    const session=sessionSchema.parse({id:'0b0c0f7e-7b6a-4d2c-9a55-3c0b9f0d6a16',vehicleId:car,version:'test',revision:1,status:'draft',updatedAt:'2026-12-18',
      tasks:ids.map(id=>({procedure:catalog[car][id],reason:'test'})),work:work.parse({date:'2026-12-18',odometer:null,performedBy:'DIY',plan:2})});
    assert.ok(planVisit(session,walkthroughSteps(session),()=>true),`${name}: the organizer orders it`);
    const rows=journeySteps(session);
    const label=(row:typeof rows[number])=>[row.step.label,...lines(row)].join(' | ');
    const find=(pattern:RegExp)=>rows.findIndex(row=>pattern.test(label(row)));
    assert.ok(rows.filter(row=>row.move?.startsWith('raise')).length<=limits.raises,`${name}: at most ${limits.raises} raises`);
    assert.equal(rows.filter(row=>row.hood).length,limits.hood,`${name}: hood stops`);
    // The wheel nuts are loosened on the raise screen, and nobody drives before they are torqued.
    const loosen=rows.findIndex(row=>lines(row).includes('Loosen the wheel nuts')||row.step.label==='Loosen the wheel nuts');
    if(loosen>=0){
      const raise=rows.findIndex((row,index)=>index>=loosen&&row.move?.startsWith('raise'));
      assert.ok(raise>=0&&rows.slice(loosen+1,raise).every(row=>!row.move),`${name}: the raise follows loosening the nuts`);
      const drive=find(/Drive to run the CVT pump|Run the CVT pump/);
      const torque=rows.findIndex(row=>/torque/i.test(row.step.label)&&/wheel/i.test(label(row))||/Check the brake fluid and pedal/.test(row.step.label));
      if(drive>=0)assert.ok(torque>=0&&torque<drive,`${name}: the nuts are torqued before driving`);
    }
    // Never lowered with a drain open: between each drain and the next screen of that job, no lowering.
    for(const drain of [/^Drain the oil$/,/^Drain the CVT$/]){
      const from=rows.findIndex(row=>drain.test(row.step.label));
      if(from<0)continue;
      const to=rows.findIndex((row,index)=>index>from&&row.procedure.id===rows[from].procedure.id);
      assert.ok(rows.slice(from,to).every(row=>row.move!=='lower'),`${name}: not lowered between ${drain} and refitting the plug`);
    }
    // With the wheels off anyway (a rotation, the CR-V brake bleed), every wheel's checks are one screen, done with the wheels off.
    const corners=rows.filter(row=>row.corner);
    if(corners.length){
      assert.equal(corners.length,4,`${name}: one screen per wheel`);
      if(ids.includes('rotate')||car==='crv'&&ids.includes('brake-fluid'))
        assert.ok(corners.every(row=>row.wheelsOff&&row.tire),`${name}: wheel checks with the wheels off, tire included`);
    }
    // Under-car inspections happen with the car up.
    for(const row of rows.filter(row=>['exhaust','fuel','underbody'].includes(row.procedure.id)))
      assert.equal(row.phase,'raised',`${name}: ${row.procedure.id} with the car raised`);
  }
});

test('each screen carries the car state it starts from, and the header names the open drain (UI council, Theo 1)', () => {
  const {rows}=plan('crv',['oil-filter','engine-filter']);
  const drain=at(rows,/^Remove the drain plug$|let the oil drain/),filter=at(rows,/^Lift out the filter/),refit=at(rows,/^Remove the old filter/);
  assert.deepEqual(rows[0].state,{car:0,wheelsOff:false,drains:[]});
  assert.ok(rows[drain].state!.car>0,'raised before the drain');
  assert.deepEqual(rows[drain].state!.drains,[],'the drain screen starts with the drain closed');
  assert.deepEqual(rows[filter].state!.drains,['oil'],'the drain stays open while the air filter is done');
  assert.ok(rows.slice(refit+1).every(row=>!row.state!.drains.includes('oil')),'closed once the drain bolt is refitted');
  assert.equal(carStateText('crv',rows[filter].state),'On four stands, oil drain bolt out');
  assert.equal(carStateText('crv',rows[0].state),'');
  assert.equal(carStateText('camry',{car:2,wheelsOff:true,drains:['oil','coolant']}),'On four stands, wheels off, oil drain plug out, coolant drain cocks open');
});
