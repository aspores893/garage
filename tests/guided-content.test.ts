import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import test from 'node:test';
import {recordField,stepGuide} from '../src/domain/model';
import {catalog} from '../src/content/catalog';
import {guidePhases} from '../src/content/guided';
import {maintenanceReferenceIds} from '../src/content/maintenance-references';
import maintenanceSelection from '../src/content/maintenance-reference-selection.json';
import guideComparisons from '../src/content/guide-comparisons.json';

const root=new URL('../',import.meta.url);
const read=(path:string)=>JSON.parse(readFileSync(new URL(path,root),'utf8'));
type Spec={text:string;source:string;section:string};
type Step={key:string;researchId:string;supportingResearchIds:string[];label:string;instruction:string;location:string;support?:string;
  guide:{researchId:string;figure?:{src:string};views?:{id:string;mark?:string}[];checklist?:(string|{label:string;detail?:string;items?:{label:string;detail?:string}[];views?:string[]})[];from?:string[];timer?:{seconds:number;label:string};refs:string[];specs:Spec[];stop?:string;normal?:string;trouble?:string;photo?:string;fallback?:{label:string;instruction:string}};
  measures:{id:string;unit:string;min:number;max:number}[]};
type Task={vehicle:'camry'|'crv';taskId:string;mode:string;lift:string|null;steps:Step[];record:{id:string;kind:string;unit:string}[];shop:string[];researchOperationIds:string[]};
const guided=read('src/content/guided-research.json') as {tasks:Record<string,Task>;support:Record<string,Record<string,Step>>};
/** The screen that carries a researched sub-step: the step itself, or the combined screen whose guide lists it. */
const covering=(task:string,key:string)=>{
  const steps=guided.tasks[task].steps;
  const found=steps.find(step=>step.key===key)??steps.find(step=>step.guide.from?.includes(key));
  assert(found,`${task} ${key}`);
  return found;
};
const lineText=(line:NonNullable<Step['guide']['checklist']>[number])=>typeof line==='string'?[line]:[line.label,...(line.items??[]).map(item=>item.label)];
const assets=read('src/content/guided-photo-assets.json') as Record<string,{status:string;path:string|null;fallback:string;sourcePage:string|null;locator:string|null;rights:string;applicability:string}>;
const providedViews=read('src/content/provided-guide-views.json');
const specs=read('research/automotive/specifications/specifications.json') as {id:string;value:unknown;unit:string}[];
const procedure=(op:string)=>read(`research/automotive/procedures/${op.startsWith('T-')?'camry-hybrid':'crv-awd'}/${op}.json`);
const researchAction=(id:string)=>{
  const op=id.replace(/-P\d\d-STEP-.*$/,'');
  const record=procedure(op), action=record.guided_steps.find((step:{id:string})=>step.id===id);
  assert(action,'Unknown research action '+id);
  return {action,record};
};
const numbers=(text:string)=>[...text.matchAll(/\d+(?:\.\d+)?(?:\/\d+)?/g)].map(match=>match[0]);
const cited=(token:string,corpus:string)=>new RegExp(`(?<![\\d])(?<!\\d\\.)${token.replace(/[./]/g,c=>'\\'+c)}(?![\\d])(?!\\.\\d)`).test(corpus);
function corpusFor(step:Step){
  return JSON.stringify([step.researchId,...step.supportingResearchIds].map(researchAction))
    +JSON.stringify(step.guide.specs.map(spec=>specs.find(row=>row.id===spec.source)));
}
const allSteps=()=>Object.entries(guided.tasks).flatMap(([key,task])=>task.steps.map(step=>({key,task,step})));

test('generated guided research and photo manifest are in sync with research',()=>{
  const run=spawnSync(process.execPath,['scripts/integrate-guided.mjs','--check'],{cwd:root,encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
});

test('long guide sections cover each original step in saved order',()=>{
  // Combined screens (guide.from) replace sections; a task built from them has none.
  // The brake pad guides are parked half built (owner, 2026-12-18: "leave those for now"); check them once they resume.
  const parked=new Set(['pads-front','pads-rear']);
  for(const task of Object.values(guided.tasks).filter(task=>task.steps.length>=5&&!task.steps.some(step=>step.guide.from)&&!parked.has(task.taskId))){
    const procedure=catalog[task.vehicle][task.taskId];
    const phases=guidePhases(task.vehicle,procedure);
    assert(phases.length>1,`${task.vehicle} ${task.taskId}`);
    assert.deepEqual(phases.flatMap(phase=>phase.steps.map(step=>step.id)),procedure.steps.map(step=>step.id));
  }
});

test('maintenance image selections resolve to catalog or retained history steps and cached assets',()=>{
  for(const vehicle of ['camry','crv'] as const){
    const maps:Record<string,Record<string,string[]>>[]=[maintenanceSelection.shared,maintenanceSelection[vehicle]];
    for(const tasks of maps){
      for(const [task,steps] of Object.entries(tasks)){
        for(const [step,refs] of Object.entries(steps)){
          // Sessions predating the drivetrain walkthroughs keep the original work step and reference images.
          const historicalDrivetrain=vehicle==='crv'&&['cvt','diff'].includes(task)&&step==='work';
          // A combined screen looks up the selections of every sub-step it covers (guide.from).
          const historicalBrakeFluid=task==='brake-fluid'&&step==='work';
          assert(historicalDrivetrain||historicalBrakeFluid||catalog[vehicle][task]?.steps.some(row=>row.id===step||!!row.guide?.from?.includes(step)),`${vehicle} ${task} ${step}`);
          for(const ref of refs)assert(assets[ref]?.path,`No local image for ${ref}`);
        }
      }
    }
    for(const step of ['area-pads','area-rotor','area-caliper']){
      assert.deepEqual(maintenanceReferenceIds(vehicle,'brake-visual',step),maintenanceReferenceIds(vehicle,'brakes',step));
    }
  }
  assert.deepEqual(maintenanceReferenceIds('crv','brakes','area-caliper','Left front'),['PR0078']);
  assert.deepEqual(maintenanceReferenceIds('crv','brakes','area-caliper','Left rear'),['PR0104','PR0078']);
  assert(!maintenanceReferenceIds('crv','cv','area-cv-outer','Left rear').includes('PR0419'));
  assert.deepEqual(maintenanceReferenceIds('crv','cvt','work'),['PR0311','PR0308','PR0309','PR0310']);
  assert.deepEqual(maintenanceReferenceIds('crv','diff','work'),['PR0318','PR0313']);
});

test('every guide matches the step schema and record fields match the record schema',()=>{
  for(const {key,step} of allSteps()){
    stepGuide.parse(step.guide);
    assert.equal(step.guide.researchId,step.researchId,key);
  }
  for(const [key,task] of Object.entries(guided.tasks)){
    for(const field of task.record)recordField.parse(field);
    assert.equal(new Set(task.record.map(field=>field.id)).size,task.record.length,key+' record ids');
    for(const field of task.record)if(field.kind==='number')assert(field.unit,`${key} ${field.id} needs a unit`);
    assert(task.shop.length>=3,key+' shop checklist');
  }
});

test('step keys are unique, kebab-case and stable for the oil, rotation and under-hood walkthroughs',()=>{
  for(const [key,task] of Object.entries(guided.tasks)){
    const keys=task.steps.map(step=>step.key);
    assert.equal(new Set(keys).size,keys.length,key);
    for(const stepKey of keys)assert.match(stepKey,/^[a-z0-9]+(-[a-z0-9]+)*$/,key);
  }
  const keys=(key:string)=>guided.tasks[key].steps.map(step=>step.key);
  const flat=(key:string)=>guided.tasks[key].steps.flatMap(step=>step.guide.from??[step.key]);
  // Each recorded reading keeps its own screen; the CR-V top-up keeps one for its recheck timer.
  assert.deepEqual(keys('camry:fluids'),['engine-coolant-level','inverter-coolant-level','brake-fluid-level','oil-dipstick']);
  assert.deepEqual(flat('camry:fluids'),['cold-start','engine-coolant-level','inverter-coolant-level','brake-fluid-level','washer-fluid','oil-warm-off','oil-dipstick','oil-top-up']);
  assert.deepEqual(keys('crv:fluids'),['engine-coolant-level','brake-fluid-level','oil-dipstick','oil-top-up']);
  assert.deepEqual(flat('crv:fluids'),['cold-start','engine-coolant-level','brake-fluid-level','washer-fluid','oil-warm-off','oil-dipstick','oil-top-up']);
  // One screen per place and sub-goal (reports/Guided step granularity for Garage.md), in the videos' order.
  assert.deepEqual(keys('camry:oil-filter'),['raise-support','remove-undercover','drain-oil','fit-filter','refill','final-level']);
  assert.deepEqual(guided.tasks['camry:oil-filter'].steps.flatMap(step=>step.guide.from??[step.key]),
    ['raise-support','remove-undercover','find-drain','drain-oil','remove-filter','check-seat','fit-filter','drain-oil','torque-drain','refill','leak-check','oil-parts','refit-undercover','lower-car','final-level','close-up']);
  assert.deepEqual(keys('crv:oil'),['raise-support','remove-undercover','drain-oil','refill','final-level']);
  assert.deepEqual(guided.tasks['crv:oil'].steps.flatMap(step=>step.guide.from??[step.key]),
    ['raise-support','remove-undercover','find-drain','drain-oil','torque-drain','refill','leak-check','oil-parts','refit-undercover','lower-car','final-level','close-up']);
  assert.deepEqual(keys('crv:oil-filter'),['raise-support','remove-undercover','drain-oil','fit-filter','refill','final-level']);
  assert.deepEqual(guided.tasks['crv:oil-filter'].steps.flatMap(step=>step.guide.from??[step.key]),
    ['raise-support','remove-undercover','find-drain','drain-oil','remove-filter','check-seat','fit-filter','drain-oil','torque-drain','refill','leak-check','oil-parts','refit-undercover','lower-car','final-level','close-up']);
  for(const vehicle of ['camry','crv']){
    assert.deepEqual(keys(vehicle+':rotate'),['plan-pattern','raise-support-all','remove-wheels','mount-wheels','torque-nuts','set-pressure']);
    assert.deepEqual(guided.tasks[vehicle+':rotate'].steps.flatMap(step=>step.guide.from??[step.key]),
      // The first screen shows only the pattern (and the CR-V's arrow check); the tread reading comes later (owner, 2026-12-14).
      [...vehicle==='camry'?['plan-pattern','note-tires']:['note-tires','plan-pattern'],'measure-before','loosen-nuts','raise-support-all','remove-wheels','mount-wheels','lower-car','torque-nuts','set-pressure','tpms','follow-up']);
  }
});

test('every number in owner-facing text comes from the cited research',()=>{
  // The checker itself rejects an invented value.
  const drain={key:'x',researchId:'T-OIL-P01-STEP-07',supportingResearchIds:[],guide:{specs:[]}} as unknown as Step;
  assert(!cited('45',corpusFor(drain)));
  assert(cited('40',corpusFor(drain)));
  // Owner-supplied video quotes count as a source for their task only (owner decision 2026-12-04).
  const ownerVideo=(guided as unknown as {ownerVideo?:Record<string,string>}).ownerVideo??{};
  for(const {key,step} of allSteps()){
    const corpus=corpusFor(step)+(ownerVideo[key]??'');
    const texts=[step.label,step.instruction,step.location,step.guide.stop,step.guide.normal,step.guide.trouble,step.guide.photo,
      step.guide.fallback?.label,step.guide.fallback?.instruction,...step.guide.specs.map(spec=>spec.text)];
    for(const text of texts)if(text)for(const token of numbers(text))assert(cited(token,corpus),`${key} ${step.key}: ${token} in "${text}"`);
    for(const spec of step.guide.specs){
      const row=specs.find(entry=>entry.id===spec.source);
      assert(row,`${key} ${step.key}: unknown spec ${spec.source}`);
      if(typeof row.value==='number')assert(numbers(spec.text).some(token=>Number(token)===Math.abs(row.value as number)),`${key} ${step.key}: ${spec.source} value ${row.value} missing from "${spec.text}"`);
    }
  }
});

test('no drawn schematics; references and cached photos resolve or fall back honestly',()=>{
  for(const [key,task] of Object.entries(guided.tasks))for(const step of task.steps)assert.equal(step.guide.figure,undefined,`${key} ${step.key}: drawn figure`);
  for(const {key,step} of [...allSteps(),...Object.values(guided.support).flatMap(block=>Object.values(block).map(step=>({key:'support',step})))]){
    if(step.guide.figure)assert(existsSync(new URL('public'+step.guide.figure.src,root)),`${key} ${step.key}: ${step.guide.figure.src}`);
    for(const ref of step.guide.refs){
      const asset=assets[ref];
      assert(asset,`${key} ${step.key}: ${ref} not in guided-photo-assets.json`);
      assert(asset.fallback,`${ref} needs a text fallback`);
      if(asset.status==='committed')assert(existsSync(new URL('public'+asset.path,root)),ref);
      else if(asset.status==='cached'){
        assert.match(asset.path??'',/^\/guide\/local-guided\/p[rv]\d+\.webp$/,ref);
        assert.match(asset.rights,/CC BY-NC-SA|Cached locally for the owner's private use/,ref);
      }
      else{
        assert(['link-only','unavailable'].includes(asset.status),ref);
        assert.equal(asset.path,null,ref);
        if(asset.status==='link-only')assert(asset.sourcePage||asset.locator,ref);
      }
    }
  }
});

test('oil, filter and plug walkthroughs carry research-sourced torque and quantity specs',()=>{
  const spec=(key:string,stepKey:string)=>covering(key,stepKey).guide.specs.map(entry=>entry.source);
  // The Camry's filter screen also refits the drain plug, so it carries both torques.
  assert.deepEqual(spec('camry:oil-filter','torque-drain'),['T-OIL-FILTER-SPEC-1','T-OIL-SPEC-5']);
  assert.deepEqual(spec('camry:oil-filter','fit-filter'),['T-OIL-FILTER-SPEC-1','T-OIL-SPEC-5']);
  assert(spec('camry:oil-filter','refill').includes('T-OIL-SPEC-2'));
  assert.deepEqual(spec('crv:oil','torque-drain'),['H-OIL-SPEC-4']);
  assert(spec('crv:oil','refill').includes('H-OIL-SPEC-3'));
  assert.deepEqual(spec('crv:oil-filter','fit-filter'),['H-OIL-FILTER-SPEC-1','H-OIL-SPEC-4']);
  assert(spec('crv:oil-filter','refill').includes('H-OIL-SPEC-2'));
  // The install screen also refits the coils, so it carries their bolt torque.
  assert.deepEqual(spec('camry:plugs','install-plugs'),['T-PLUGS-SPEC-1','T-PLUGS-SPEC-3']);
  assert.deepEqual(spec('crv:plugs','install-plugs'),['H-PLUGS-SPEC-1','H-PLUGS-SPEC-3']);
  for(const key of ['camry:oil-filter','crv:oil','crv:oil-filter','camry:plugs','crv:plugs'])assert.equal(guided.tasks[key].mode,'guided',key);
  // Toyota's leak check is shown as information in the step, never as a block.
  const leak=covering('camry:oil-filter','leak-check');
  assert.match(leak.instruction,/Put the car in maintenance mode\./);
  assert.doesNotMatch(leak.instruction,/Techstream/);
});

// Owner 2026-12-06: no common-sense reminders such as level ground or the driveway.
test('lift-dependent walkthroughs raise first and lower before the final ground checks, with no level-floor reminder',()=>{
  for(const [key,task] of Object.entries(guided.tasks)){
    const raise=task.steps.findIndex(step=>step.support==='raise'), lower=task.steps.findIndex(step=>step.support==='lower');
    if(!task.lift){assert.equal(raise,-1,key);continue;}
    assert(raise>=0&&lower>raise,key);
    assert.doesNotMatch(JSON.stringify(task),/driveway|level floor|Level ground/i,key);
  }
  assert.match(guided.tasks['camry:oil-filter'].steps.find(step=>step.support==='raise')!.instruction,/press the power button twice\. READY stays off\. Press the brake pedal and shift to N\. Release the parking brake\./);
});

test('the under-hood check reads cold reservoirs first and the oil only warm, off and after the wait',()=>{
  for(const vehicle of ['camry','crv']){
    const steps=guided.tasks[vehicle+':fluids'].steps;
    const order=steps.flatMap(step=>step.guide.from??[step.key]);
    assert(order.indexOf('oil-warm-off')>0&&order.indexOf('oil-dipstick')===order.indexOf('oil-warm-off')+1);
    // The oil screen comes after every cold reservoir screen, and warm-off and the dipstick share it.
    const oil=steps.findIndex(step=>step.key==='oil-dipstick');
    for(const step of steps.slice(0,oil))assert.doesNotMatch(step.instruction,/dipstick/i);
    assert.match(steps[oil].instruction,/warm/i);
    assert.deepEqual(steps[oil].guide.from?.slice(0,2),['oil-warm-off','oil-dipstick']);
  }
  assert.match(covering('camry:fluids','oil-warm-off').instruction,/more than 5 minutes/);
  assert.match(covering('crv:fluids','oil-warm-off').instruction,/3 minutes/);
});

test('guidance never replaces steps with gate or referral messages',()=>{
  for(const {key,step} of allSteps()){
    for(const text of [step.label,step.instruction])assert.doesNotMatch(text,/technician|not verified|unverified|record instead|needs a shop|qualified/i,`${key} ${step.key}`);
  }
});

// Milestone 4 accuracy audit: lowering after a four-corner lift, observed checks, fluids top-up supplies, step tool lists.
test('audit fixes: rotation lowers one end at a time, pedal and hybrid-intake checks, top-up supplies, step tools',()=>{
  type Needs={tools?:string[];parts?:string[]};
  const step=(task:string,key:string)=>{const found=guided.tasks[task].steps.find(row=>row.key===key);assert(found,`${task} ${key}`);return found as Step&{guide:Needs};};
  for(const vehicle of ['camry','crv']){
    // Lowering shares the torque screen; its line keeps the one-end-at-a-time method.
    const lower=covering(`${vehicle}:rotate`,'lower-car');
    // The rear comes down first, then the front exactly as after a front-only lift (owner, 2026-12-18: one lowering per car).
    assert.deepEqual(lower.guide.checklist?.slice(0,2).map(line=>typeof line==='string'?line:line.label),['Lower the rear','Lower the car']);
    assert.ok(lower.researchId===`${vehicle==='camry'?'T':'H'}-ROTATE-P01-STEP-12`||lower.supportingResearchIds.includes(`${vehicle==='camry'?'T':'H'}-ROTATE-P01-STEP-12`));
    const fluids=guided.tasks[`${vehicle}:fluids`] as Task&{tools:string[];supplies:string[]};
    const screen=(key:string)=>covering(`${vehicle}:fluids`,key) as Step&{guide:Needs};
    assert.ok(screen('oil-dipstick').guide.tools?.includes('Rag'));
    assert.match(screen('oil-top-up').guide.parts?.join()??'',/engine oil \(only if low\)/);
    assert.match(screen('engine-coolant-level').guide.parts?.join()??'',/premix \(only if low\)/);
    assert.deepEqual(screen('washer-fluid').guide.parts,['Washer fluid']);
    assert.ok(fluids.steps.every(row=>!(row.guide as Needs).parts?.some(part=>/washer fluid/i.test(part))||row.guide.from?.includes('washer-fluid')));
    const oil=vehicle==='camry'?'camry:oil-filter':'crv:oil-filter';
    assert.ok(!(covering(oil,'leak-check').guide as Needs).tools?.includes('Six-point drain plug socket'),'The leak check uses no drain-plug socket.');
    // The parts step is absorbed into the refill screen; Prepare lists oil, filter and washer.
    if(vehicle==='crv')assert.equal((guided.tasks[oil] as Task&{supplies:string[]}).supplies.length,3,'Prepare lists oil, filter and washer.');
  }
  const pedal=step('camry:floor','pedal-clearance');
  assert.ok(pedal.guide.normal&&pedal.guide.trouble,'The pedal check is an observed condition.');
  assert.equal(step('camry:hv-inspect','clean-filter').guide.normal,undefined,'An unremoved filter is not an observation.');
  assert.ok(step('camry:hv-clean','clean-filter').guide.normal);
});

test('every step view points at a cached image, a valid crop and an existing mark',async()=>{
  const views={...read('src/content/photo-views.json'),...providedViews};
  let count=0;
  for(const {key,step} of allSteps())for(const view of step.guide.views??[]){
    count++;
    const row=views[view.id];
    assert(row,`${key} ${step.key}: view ${view.id}`);
    assert.equal(assets[row.ref]?.status,'cached',`${view.id}: ${row.ref} is not cached`);
    if(row.crop)assert(row.crop.every((n:number)=>n>=0&&n<=1)&&row.crop[0]+row.crop[2]<=1.0001&&row.crop[1]+row.crop[3]<=1.0001,view.id);
    for(const mark of row.marks)assert(mark.x>=0&&mark.x<=1&&mark.y>=0&&mark.y<=1&&mark.label,`${view.id} ${mark.id}`);
    if(view.mark)assert(row.marks.some((mark:{id:string})=>mark.id===view.mark),`${view.id}#${view.mark}`);
  }
  assert(count>=30,'steps show interactive views');
});

test('each traced outline belongs to an existing mark and contains it',()=>{
  const views={...read('src/content/photo-views.json'),...providedViews};
  const inside=([x,y]:number[],shape:number[][])=>shape.reduce((hit,[x1,y1],i)=>{
    const [x2,y2]=shape[(i+1)%shape.length];
    return (y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1?!hit:hit;
  },false);
  // Padding lets a mark sit just outside the traced edge.
  const near=(point:number[],shape:number[][])=>inside(point,shape)||shape.some(([x,y])=>Math.hypot(x-point[0],y-point[1])<.03);
  for(const [key,shape] of Object.entries(read('src/content/mark-outlines.json'))){
    if(key.startsWith('_'))continue;
    const [view,markId]=key.split('#');
    const mark=views[view]?.marks.find((row:{id:string})=>row.id===markId);
    assert(mark,`${key}: no such mark`);
    assert(Array.isArray(shape)&&shape.length>=3&&shape.every((p:number[])=>p.length===2&&p.every(n=>n>=0&&n<=1)),`${key}: bad points`);
    assert(near([mark.x,mark.y],shape as number[][]),`${key}: the mark is outside its outline`);
  }
});

test('supplied step photos lead and factory diagrams fill the location gaps',()=>{
  const step=covering;
  for(const [task,key] of [
    ['camry:oil-filter','find-drain'],['crv:oil','find-drain'],['crv:oil-filter','remove-filter'],
    ['camry:engine-coolant','fill'],['camry:inverter','open-cap'],['crv:coolant-drain-fill','locate-drain'],
    ['camry:rotate','raise-support-all'],['crv:rotate','raise-support-all'],
  ]){
    const row=step(task,key);
    // The rotation raise screen opens on loosening the nuts (a manual figure); its jack line leads with the supplied photo.
    const jack=task.endsWith(':rotate')?row.guide.checklist?.find(line=>typeof line!=='string'&&/^Jack up the front/.test(line.label)):undefined;
    const lead=jack&&typeof jack!=='string'?jack.views?.[0]:row.guide.views?.[0].id;
    const first=providedViews[(lead??'').split('#')[0]];
    assert(first,`${task} ${key}: expected a supplied photo first`);
    assert.match(assets[first.ref].locator??'',/^(research for garage|Photos-1-001)\.zip \/ /);
  }
  // All three coolant videos enter maintenance mode with the pedal sequence.
  assert.match(step('camry:engine-coolant','bleed').instruction,/press the accelerator to the floor twice/);
  assert(step('camry:inverter','open-cap').guide.refs.every(ref=>!assets[ref].locator?.includes('engine coolant.png')));
});

test('Camry coolant keeps its Hybrid instructions and orders related photos within each step',()=>{
  const engine=guided.tasks['camry:engine-coolant'].steps;
  const inverter=guided.tasks['camry:inverter'].steps;
  const attach=covering('camry:inverter','attach-hose');
  assert.match(attach.instruction,/inverter drain cock at the lower radiator/);
  assert(attach.guide.refs.includes('PR0297'));
  assert(guideComparisons['camry:inverter:attach-hose'].refs.includes('PV1142'));
  assert.deepEqual(guideComparisons['camry:inverter:open-cap'].order,['PV1067','PV1141','PR0298']);
  assert(![...engine,...inverter].some(step=>step.guide.refs.some(ref=>/^PV11(39|4[1-9]|5[0-9]|60)$/.test(ref))));
  assert.doesNotMatch(JSON.stringify(engine.map(step=>[step.instruction,step.guide.checklist])),/2,000 rpm|quick connector|retainer/i);
  // Both 2021 Camry Hybrid videos (Only Smith Stuff, camry-coolant-2) show a spring clamp on the EGR hose.
  assert.match(covering('camry:engine-coolant','egr-hose').instruction,/spring clamp/);
  const order=engine.flatMap(step=>step.guide.from??[step.key]);
  // Fills and the bleed happen on four stands, level; the car comes down only for the cold reading (owner, 2026-12-19).
  assert(order.indexOf('caps-on')<order.indexOf('lower-car')&&order.indexOf('lower-car')<order.indexOf('check-level'));
  assert.match(covering('camry:engine-coolant','fill').instruction,/When coolant runs out of the EGR pipe, plug the funnel with its stopper. Push the hose back on/);
  assert(order.indexOf('fill')<order.indexOf('bleed')&&order.indexOf('bleed')<order.indexOf('caps-on'),'the caps go on after the bleed');
  assert(!engine.some(step=>/pressure/i.test(step.label)),'no pressure test');
  assert.match(covering('camry:inverter','bleed').instruction,/As soon as the inverter pump starts, the level drops fast/);
});

test('each supplied frame is in a maintenance step',()=>{
  const refs=new Set([...allSteps().flatMap(({step})=>step.guide.refs),...Object.values(guideComparisons).flatMap(group=>group.refs)]);
  for(const archive of ['research for garage.zip','transmission.zip','hybrid coolant set (both).zip','differential.zip']){
    const photos=Object.values(assets).filter(asset=>asset.locator?.startsWith(archive+' / '));
    assert(photos.length,archive);
    const entries=Object.entries(assets).filter(([,asset])=>photos.includes(asset));
    for(const [id] of entries)assert(refs.has(id),id);
    const path=new URL(archive,root);
    if(existsSync(path)){
      const list=spawnSync('unzip',['-Z1',archive],{cwd:root,encoding:'utf8'});
      assert.equal(list.status,0,list.stderr);
      assert.deepEqual(photos.map(photo=>photo.locator!.slice(archive.length+3)).sort(),
        list.stdout.split('\n').filter(name=>/\.(png|mp4)$/.test(name)).sort(),archive);
    }
  }
});

test('the CR-V coolant guide is the radiator drain-and-fill from the owner videos, and the only CR-V coolant job',()=>{
  const partial=guided.tasks['crv:coolant-drain-fill'];
  assert.equal(guided.tasks['crv:engine-coolant'],undefined);
  assert.match((partial as {modeReason?:string}).modeReason??'',/Minder 5/);
  assert.equal(partial.mode,'guided');
  // On four stands, level, from the drain through the leak check (owner, 2026-12-19).
  assert.equal(partial.lift,'all');
  assert.equal(guided.tasks['camry:coolant-drain-fill'],undefined);
  assert.deepEqual(partial.steps.map(step=>step.key),['raise-support','drain-radiator','fill-to-max','check-leaks','lower-car','final-cold-check']);
  assert.deepEqual(partial.steps.flatMap(step=>step.guide.from??[step.key]),[
    'raise-support','locate-drain','open-tank','drain-radiator','fill-to-max','bleed-air','check-leaks','lower-car','final-cold-check',
  ]);
  assert(partial.steps.every(step=>!!step.support===['raise-support','lower-car'].includes(step.key)&&step.measures.length===0));
  assert.doesNotMatch(JSON.stringify(partial.steps.map(step=>step.instruction)),/If you rais/);
  assert(!partial.record.some(field=>field.kind==='number'));
  assert.doesNotMatch(JSON.stringify(partial.steps.map(step=>step.instruction)),/block drain|6\.2|6\.3|80 N|new washer/);
  assert.match(covering('crv:coolant-drain-fill','drain-radiator').instruction,/leaving the tank and hoses installed/);
  assert.match(covering('crv:coolant-drain-fill','bleed-air').instruction,/[Ll]oosely install.*A\/C off.*comes on, stops, and comes on again/);
  assert.equal(partial.steps[1].guide.views?.[0].id,'provided-crv-coolant-window');
  assert(partial.steps[1].guide.refs.includes('PV1103'),'Honda undertray window figure');
  assert(partial.steps.at(-1)?.guide.refs.includes('PV1104'),'Honda MIN/MAX figure');
  assert(partial.steps.every(step=>!step.guide.refs.includes('PV1102')));
});

test('oil and rotation walkthroughs carry tickable checklists and researched timers',()=>{
  const step=covering;
  for(const key of ['camry:oil-filter','crv:oil','crv:oil-filter'])for(const id of ['raise-support','drain-oil','refill','leak-check','lower-car'])
    // The CR-V raise is two actions (owner, 2026-12-12: no warm-up before an oil change).
    assert((step(key,id).guide.checklist??[]).length>=(key.startsWith('crv')&&id==='raise-support'?2:3),`${key} ${id} checklist`);
  // Lower and torque the wheel nuts is the one two-line rotation screen.
  for(const key of ['camry:rotate','crv:rotate'])for(const id of ['loosen-nuts','raise-support-all','remove-wheels','mount-wheels','lower-car','tpms'])
    assert((step(key,id).guide.checklist??[]).length>=(id==='lower-car'?2:3),`${key} ${id} checklist`);
  const timers:[string,string,number][]=[['camry:oil-filter','final-level',300],['crv:oil-filter','final-level',180],['crv:oil-filter','leak-check',180],
    ['camry:fluids','oil-warm-off',300],['crv:fluids','oil-warm-off',180],['camry:rotate','tpms',1200]];
  for(const [key,id,seconds] of timers){
    const timer=step(key,id).guide.timer;
    assert.equal(timer?.seconds,seconds,`${key} ${id} timer`);
    assert(step(key,id).instruction.includes(String(seconds/60)),`${key} ${id}: the timer matches the instruction's minutes`);
  }
  // The capacity is the line's spec; the step itself gives the first pour (owner video).
  assert.match(JSON.stringify(step('camry:oil-filter','refill').guide.specs),/4\.8 US qt \(4\.5 L\)/,'quarts first');
  assert.match(step('camry:oil-filter','refill').instruction,/Pour about 4\.5 US qt of 0W-16/);
  assert(step('camry:oil-filter','leak-check').guide.checklist!.flatMap(lineText).some(text=>/^Check again after your first short drive/.test(text)),'a second leak check after a drive');
  for(const key of ['camry:oil-filter','crv:oil','crv:oil-filter']){
    assert(guided.tasks[key].steps.every((row:{measures:unknown[]})=>row.measures.length===0),`${key}: no oil quantity entry`);
    assert(!guided.tasks[key].record.some((field:{id:string})=>['amount-added','amount-drained'].includes(field.id)),`${key}: no oil quantity record field`);
  }
});

test('each spec sits on the line that uses it, and only specs of its own screen (round 4 frame B3)', () => {
  for(const car of ['camry','crv'] as const)for(const procedure of Object.values(catalog[car]))for(const step of procedure.steps){
    const guide=step.guide;
    if(!guide)continue;
    const texts=new Set(guide.specs.map(spec=>spec.text));
    for(const line of guide.checklist)if(typeof line!=='string')for(const text of line.specs??[])
      assert.ok(texts.has(text),`${car}:${procedure.id}:${step.id} line "${line.label}" has a spec the screen lacks: ${text}`);
  }
  const line=(car:'camry'|'crv',step:string,label:RegExp)=>{
    const found=catalog[car]['oil-filter'].steps.find(row=>row.id===step)?.guide?.checklist.find(row=>typeof row!=='string'&&label.test(row.label));
    return typeof found==='string'?[]:found?.specs??[];
  };
  assert.deepEqual(line('camry','fit-filter',/^Refit the drain plug/).map(text=>/^Drain plug: 30\sft/.test(text)),[true]);
  assert.deepEqual(line('camry','fit-filter',/^Fit the new filter/).map(text=>/^Filter torque/.test(text)),[true]);
  assert.deepEqual(line('camry','fit-filter',/^Remove the old filter/),[]);
});

test('a job done without the guide shows its guide screens and numbers on the quick card',async()=>{
  const {quickSteps}=await import('../src/ui/quick-card');
  const {lineSpec}=await import('../src/ui/step-aids');
  for(const vehicle of ['camry','crv'] as const){
    const procedure=catalog[vehicle]['oil-filter'];
    const finished={id:'synthetic',vehicleId:vehicle,status:'finished',work:{oilLife:null},tasks:[{procedure,mode:'record'}]} as never;
    const steps=quickSteps(finished,procedure);
    assert.deepEqual(steps.map(step=>step.id),procedure.steps.filter(step=>step.guide).map(step=>step.id));
    assert.ok(steps.length>=5&&steps.length<=7,`${vehicle} quick card lines`);
    const numbers=steps.flatMap(step=>step.guide!.specs.map(spec=>spec.text)).filter(text=>!!lineSpec(text));
    assert.ok(numbers.some(text=>/^Drain (plug|bolt): 30\sft/.test(text)),`${vehicle} drain torque on the card`);
    assert.ok(numbers.some(text=>/US qt/.test(text)),`${vehicle} refill amount on the card`);
  }
});
