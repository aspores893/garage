// evaluateNeeds with clearly synthetic fixtures (no real service history).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog } from '../src/content/catalog';
import rules from '../src/content/schedule-rules.json';
import { deferral, entry, flagNames, minderObservation, odometerReading, session, vehicle, type Flag, type MinderObservation, type Session } from '../src/domain/model';
import { diyGate, missingRecordFields, recordValueError, shopByDefault } from '../src/domain/execution';
import { observationStep, recordStep, walkthroughSteps } from '../src/domain/walkthrough';
import { guidedTask } from '../src/content/guided';
import { addMonths, carePolicy, evaluateNeeds, serviceIntervals, type NeedsInput, type NeedsResult } from '../src/domain/needs';
import { hondaCodes, resettable, toyotaMilestone } from '../src/domain/schedule';

const asOf = '2026-12-01';
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const camry = vehicle.parse({id:'camry', vin:'', trim:'LE', asOf:null, inService:null, odometer:null, flags:[]});
const crv = vehicle.parse({id:'crv', vin:'', trim:'', asOf:null, inService:null, odometer:null, flags:[]});
const reading = (vehicleId: 'camry' | 'crv', miles: number, observedOn = asOf) =>
  odometerReading.parse({id:uid(9000 + miles % 1000), vehicleId, observedOn, miles, source:'owner', sessionId:null, note:'synthetic'});
type Options = { status?: 'draft' | 'finished'; milestone?: Record<string, number>; provider?: string; performedBy?: 'DIY' | 'Dealership' | 'Independent shop';
  resets?: string[]; provenance?: { text: string; task: string | null; qualifier?: 'replaced-or-cleaned' | 'visit-level' }[]; results?: Record<string, unknown> };
let next = 1;
function service(vehicleId: 'camry' | 'crv', date: string, odometer: number | null, done: string[], options: Options = {}): Session {
  return session.parse({
    id:uid(next++), vehicleId, version:'synthetic', revision:1, status:options.status ?? 'finished', updatedAt:date,
    tasks:done.map(key => ({procedure:catalog[vehicleId][key], reason:'Synthetic fixture', milestone:options.milestone?.[key] ?? null})),
    work:{date, odometer, performedBy:options.performedBy ?? 'DIY', provider:options.provider ?? '', resets:options.resets ?? [],
      taskStates:Object.fromEntries(done.map(key => [key, 'done'])), results:options.results ?? {},
      ...(options.provenance ? {provenance:{source:'import', sourceId:'synthetic', importKey:'synthetic:' + date, provider:options.provider ?? '', items:options.provenance}} : {})},
  });
}
const input = (over: Partial<NeedsInput> & Pick<NeedsInput, 'vehicle'>): NeedsInput =>
  ({asOf, odometer:null, minder:null, sessions:[], entries:[], deferrals:[], ...over});
const find = (result: ReturnType<typeof evaluateNeeds>, key: string) => result.items.find(item => item.requirementKey === key);

test('generated crosswalk targets real catalog tasks and every performer is defined', () => {
  for (const vehicleId of ['camry', 'crv'] as const) {
    const vehicleRules = rules[vehicleId];
    for (const [id, task] of Object.entries(vehicleRules.crosswalk)) assert.ok(catalog[vehicleId][task], `${id} -> ${task}`);
    for (const task of new Set(Object.values(vehicleRules.crosswalk))) assert.ok(vehicleRules.performer[task as keyof typeof vehicleRules.performer], task);
    for (const row of vehicleRules.notRepresented) assert.ok(!(row.id in vehicleRules.crosswalk) && row.reason, row.id);
  }
  assert.equal(rules.camry.performer['brake-fluid' as keyof typeof rules.camry.performer] ?? 'professional', 'professional');
  assert.equal(rules.crv.performer.cvt, 'professional');
  assert.equal(rules.crv.performer['oil-filter'], 'either');
  assert.equal(rules.camry.performer.fluids, 'diy');
  assert.equal(rules.camry.performer.plugs, 'either', 'spark plugs stay plannable as an optional DIY job');
  assert.equal(rules.crv.performer.plugs, 'either');
});

test('toyotaMilestone agrees with the generated rules (transaxle leak check at every printed milestone)', () => {
  for (const row of rules.camry.milestones) {
    const tasks = toyotaMilestone(row.miles, []).tasks;
    assert.ok(tasks.includes('trans-leak'), String(row.miles));
    for (const task of row.tasks) assert.ok(tasks.includes(task), `${row.miles} ${task}`);
  }
  assert.ok(toyotaMilestone(5000, ['otherOil']).tasks.includes('oil-filter'));
  assert.equal(toyotaMilestone(125000, []).page, null);
  assert.ok(!toyotaMilestone(180000, ['heavy']).tasks.includes('transaxle'));
  assert.deepEqual(hondaCodes['1'], ['rotate']);
});

test('Camry at 80,000 with no history: 80k work due with unknown history, missed earlier-only work unknown', () => {
  const result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000), earliestRecordDate:'2021-05-25'}));
  for (const task of ['oil-filter', 'rotate', 'cabin-filter', 'hv-clean', 'trans-leak']) {
    const item = find(result, `camry:toyota:${task}`);
    assert.equal(item?.category, 'due', task);
    assert.equal(item?.confidence, 'history-unknown', task);
    assert.equal(item?.due.milestone, 80000);
    assert.equal(item?.defaultSelected, true);
  }
  const filter = find(result, 'camry:toyota:engine-filter');
  assert.equal(filter?.category, 'unknown');
  assert.equal(filter?.due.milestone, 60000);
  assert.ok(!find(result, 'camry:toyota:hv-inspect'), 'intake cleaning covers the intake inspection at 80k');
  assert.equal(result.counts.overdue, 0);
  assert.deepEqual(result.blockers, [{kind:'in-service-unknown', hint:'Earliest record on file: 2021-05-25'}]);
  assert.ok(!result.items.some(item => item.category === 'conditional' && item.taskId === 'additive'), 'Hawaii/Puerto Rico additive is not listed');
  // Recommended care with no record is pre-selected; fluids and wipers are already due on the 80k grid.
  const care = result.items.filter(item => item.category === 'optional');
  assert.deepEqual(care.map(item => item.taskId).sort(), ['air-check', 'battery', 'lights', 'tires']);
  assert.ok(care.every(item => item.basis === 'owner-care' && item.recommended && item.defaultSelected && item.reasons[0] === 'No record'));
  assert.equal(result.policy.upcomingHorizonMiles, 5000);
});

test('documented work is credited to the point current when it was done and keeps the source qualifier', () => {
  const oil = service('camry', '2026-10-01', 79612, ['oil-filter']);
  const cabin = service('camry', '2025-11-03', 72041, ['cabin-filter'], {performedBy:'Dealership', provider:'Example Dealer (synthetic)',
    provenance:[{text:'Cabin air filter replaced/cleaned', task:'cabin-filter', qualifier:'replaced-or-cleaned'}]});
  const result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000), sessions:[oil, cabin]}));
  assert.ok(!result.items.some(item => item.taskId === 'oil-filter' && ['due', 'overdue', 'unknown'].includes(item.category)));
  assert.equal(result.lastDocumented['oil-filter'].odometer, 79612);
  // The owner's 10,000-mile schedule replaces Toyota's 80,000 point once a replacement is on record (cleanup chunk 3).
  assert.equal(find(result, 'camry:toyota:cabin-filter'), undefined);
  const item = find(result, 'camry:owner-routine:cabin-filter');
  assert.equal(item?.category, 'upcoming');
  assert.equal(item?.due.miles, 82041);
  assert.equal(item?.confidence, 'established');
  assert.deepEqual(item?.gaps, []);
  assert.equal(item?.lastPerformed?.qualifier, 'replaced-or-cleaned');
  assert.equal(item?.lastPerformed?.provider, 'Example Dealer (synthetic)');
  assert.equal(item?.lastPerformed?.evidence, 'import');
  assert.equal(result.lastDocumented['cabin-filter'].qualifier, 'replaced-or-cleaned');
});

test('a rotation last documented at 52,000 is overdue at 66,000 with the missed points listed', () => {
  const rotation = service('camry', '2024-06-01', 52000, ['rotate']);
  const result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 66000), sessions:[rotation]}));
  const item = find(result, 'camry:toyota:rotate');
  assert.equal(item?.category, 'overdue');
  assert.equal(item?.confidence, 'established');
  assert.ok(item?.reasons.some(reason => reason.includes('2024-06-01') && reason.includes('52,000')));
  assert.deepEqual(item?.gaps.map(gap => gap.milestone), [55000, 60000]);
  assert.equal(item?.due.milestone, 65000);
});

test('early service is credited; a named milestone overrides the current point', () => {
  const early = service('camry', '2026-11-01', 79400, ['rotate']);
  let result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000), sessions:[early]}));
  assert.ok(!['due', 'overdue'].includes(find(result, 'camry:toyota:rotate')?.category ?? 'none'));
  // 77,400 is nearest to 75,000, but the visit says it was the 80,000-mile service.
  const named = service('camry', '2026-10-15', 77400, ['rotate'], {performedBy:'Dealership',
    provenance:[{text:'80,000 mile service performed', task:null, qualifier:'visit-level'}, {text:'Tires rotated', task:'rotate'}]});
  result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000), sessions:[named]}));
  assert.ok(!['due', 'overdue'].includes(find(result, 'camry:toyota:rotate')?.category ?? 'none'));
  const snapshot = service('camry', '2026-10-15', 77400, ['rotate'], {milestone:{rotate:80000}});
  result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000), sessions:[snapshot]}));
  assert.ok(!['due', 'overdue'].includes(find(result, 'camry:toyota:rotate')?.category ?? 'none'));
  const unnamed = service('camry', '2026-10-15', 77400, ['rotate']);
  result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000), sessions:[unnamed]}));
  assert.equal(find(result, 'camry:toyota:rotate')?.category, 'due');
});

test('an early oil change is credited to the point current when it was done, never forward beyond the due window', () => {
  // 75,100 + 1,000 reaches 70,000 only: 80,000 is still due.
  let result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000), sessions:[service('camry', '2026-06-01', 75100, ['oil-filter'])]}));
  let item = find(result, 'camry:toyota:oil-filter');
  // The owner's 3,000-mile oil schedule (2026-12-12) makes 75,100 overdue at 80,000; the factory point is still 80,000.
  assert.equal(item?.category, 'overdue');
  assert.equal(item?.due.milestone, 80000);
  assert.equal(item?.confidence, 'established');
  assert.deepEqual(item?.gaps, []);
  // 79,400 is within the due window of 80,000.
  result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000), sessions:[service('camry', '2026-11-01', 79400, ['oil-filter'])]}));
  item = find(result, 'camry:toyota:oil-filter');
  assert.ok(!item || item.category === 'upcoming', item?.category);
  // With the in-service date known the later of the mileage and month points is credited.
  const dated = {...camry, inService:'2020-12-20'};
  result = evaluateNeeds(input({vehicle:dated, odometer:reading('camry', 31000), sessions:[service('camry', '2026-06-01', 29000, ['oil-filter'])]}));
  item = find(result, 'camry:toyota:oil-filter');
  assert.equal(item?.category, 'due', '66 months reaches only the 50,000/60-month point; 60,000/72 months is next');
  assert.equal(item?.due.milestone, 60000);
});

test('a dealer "15,000 mile service performed" at 17,288 credits 15,000 for the listed tasks', () => {
  const tasks = ['rotate', 'cv', 'exhaust', 'steering', 'cool-inspect'];
  const visit = service('camry', '2022-03-01', 17288, tasks, {performedBy:'Dealership', provider:'Example Dealer (synthetic)',
    provenance:[{text:'15,000 mile service performed', task:null, qualifier:'visit-level'}, ...tasks.map(task => ({text:'Synthetic item', task}))]});
  const result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 26000), sessions:[visit]}));
  for (const task of ['cv', 'exhaust', 'steering', 'cool-inspect']) {
    const item = find(result, `camry:toyota:${task}`);
    assert.equal(item?.category, 'upcoming', task);
    assert.equal(item?.due.milestone, 30000, task);
  }
  // Rotation is on the 5,000 grid: 15,000 is credited, so 20,000 and 25,000 are missed (documented gap).
  const rotate = find(result, 'camry:toyota:rotate');
  assert.equal(rotate?.category, 'overdue');
  assert.deepEqual(rotate?.gaps.map(gap => gap.milestone), [20000]);
  assert.equal(rotate?.due.milestone, 25000);
  // A named milestone one spacing ahead is accepted; further ahead is not.
  const early = service('camry', '2022-02-01', 13600, ['cv'], {performedBy:'Dealership',
    provenance:[{text:'15,000 mile service performed', task:null, qualifier:'visit-level'}, {text:'Synthetic item', task:'cv'}]});
  assert.equal(find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 26000), sessions:[early]})), 'camry:toyota:cv')?.category, 'upcoming');
  // At 17,288 the mileage alone reaches 15,000; at 13,600 only the name does (the 5,000 grid would credit 10,000).
  const namedRotation = (text: string | null) => service('camry', '2022-02-01', 13600, ['rotate'], {performedBy:'Dealership',
    provenance:[...(text ? [{text, task:null, qualifier:'visit-level' as const}] : []), {text:'Tires rotated', task:'rotate'}]});
  let rotation = find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 21000), sessions:[namedRotation('15,000 mile service performed')]})), 'camry:toyota:rotate');
  assert.equal(rotation?.category, 'due', 'the named 15,000 is credited, so only 20,000 is open');
  assert.deepEqual(rotation?.gaps, []);
  rotation = find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 21000), sessions:[namedRotation(null)]})), 'camry:toyota:rotate');
  assert.equal(rotation?.category, 'overdue', 'unnamed, 13,600 credits 10,000 and 15,000 is a documented gap');
  assert.deepEqual(rotation?.gaps.map(gap => gap.milestone), [15000]);
  const tooFar = service('camry', '2022-03-01', 17288, ['rotate'], {performedBy:'Dealership',
    provenance:[{text:'30,000 mile service performed', task:null, qualifier:'visit-level'}, {text:'Tires rotated', task:'rotate'}]});
  const far = find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 26000), sessions:[tooFar]})), 'camry:toyota:rotate');
  assert.deepEqual(far?.gaps.map(gap => gap.milestone), [20000], 'credited to 15,000, not 30,000');
});

test('visit-level inspections: an unlisted inspection is due or unknown, never overdue; replacements keep the documented gap', () => {
  const itemized = service('camry', '2022-07-01', 20000, ['trans-leak', 'rotate']);
  const inspection = (date: string, odometer: number, performedBy: 'Dealership' | 'Independent shop' = 'Dealership') => service('camry', date, odometer, ['oil-filter'], {performedBy, provider:'Example Dealer (synthetic)',
    provenance:[{text:'Maintenance inspection completed', task:null, qualifier:'visit-level'}, {text:'Oil and filter changed', task:'oil-filter'}]});
  const visit = inspection('2023-05-01', 30500);
  // Past the 50,000 window but 50,000 is still the current service point (rule 5c): due with unknown history, never
  // overdue; the rotation is overdue on its documented gap.
  let result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 52000), sessions:[itemized, visit]}));
  let leak = find(result, 'camry:toyota:trans-leak');
  assert.equal(leak?.category, 'due');
  assert.equal(leak?.confidence, 'history-unknown');
  assert.equal(leak?.due.milestone, 50000);
  assert.equal(leak?.reasons[1], "Dealer inspection May 2023 didn't list this");
  assert.ok(leak?.reasons.some(reason => reason.includes('2022-07-01')));
  assert.equal(leak?.defaultSelected, true);
  assert.equal(find(result, 'camry:toyota:rotate')?.category, 'overdue');
  // Once the next service point's window opens, the 50,000 point is no longer current: unknown (rule 5b as written).
  // Every Camry point has the leak check, so place the last itemized check on a 15,000-mile task instead.
  const cvOnce = service('camry', '2022-07-01', 15000, ['cv']);
  const cv = find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 47000), sessions:[cvOnce, visit]})), 'camry:toyota:cv');
  assert.equal(cv?.due.milestone, 45000);
  assert.equal(cv?.category, 'due', '45,000 is the current service point at 47,000');
  const cvLater = find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 49200), sessions:[cvOnce, visit]})), 'camry:toyota:cv');
  assert.equal(cvLater?.category, 'unknown', 'the 50,000 window is open: 45,000 is no longer current');
  assert.equal(cvLater?.defaultSelected, false);
  assert.ok(cvLater?.reasons.includes("Dealer inspection May 2023 didn't list this"));
  // Within the window of the current point: due, with the gap explained; the rotation stays overdue.
  result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 50500), sessions:[itemized, visit, inspection('2024-04-01', 41000)]}));
  leak = find(result, 'camry:toyota:trans-leak');
  assert.equal(leak?.category, 'due');
  assert.equal(leak?.confidence, 'established');
  assert.equal(leak?.defaultSelected, true);
  assert.ok(leak?.reasons.includes("Dealer inspections since May 2023 didn't list this"));
  assert.equal(find(result, 'camry:toyota:rotate')?.category, 'overdue');
  // A visit-level inspection before the last itemized check changes nothing: the documented gap is overdue.
  const later = service('camry', '2023-06-01', 30200, ['trans-leak']);
  leak = find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 52000), sessions:[later, visit]})), 'camry:toyota:trans-leak');
  assert.equal(leak?.category, 'overdue');
  assert.ok(!leak?.reasons.some(reason => reason.includes("didn't list")));
  // "Vehicle serviced" is not an inspection.
  const serviced = service('camry', '2023-05-01', 30500, ['oil-filter'], {performedBy:'Dealership',
    provenance:[{text:'Vehicle serviced', task:null, qualifier:'visit-level'}, {text:'Oil and filter changed', task:'oil-filter'}]});
  assert.equal(find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 52000), sessions:[itemized, serviced]})), 'camry:toyota:trans-leak')?.category, 'overdue');
  // A reminder reset is treated like a visit-level check: dealer visits keep it from being overdue.
  const resetOnce = service('camry', '2022-07-01', 20000, ['reset']);
  let reset = find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 50500), sessions:[resetOnce, visit, inspection('2024-04-01', 41000)]})), 'camry:toyota:reset');
  assert.equal(reset?.category, 'due');
  assert.ok(reset?.reasons.includes('Not listed on dealer visits since May 2023'), reset?.reasons.join(' | '));
  assert.ok(!reset?.reasons.some(reason => reason.includes("didn't list")));
  reset = find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 50500), sessions:[resetOnce, visit]})), 'camry:toyota:reset');
  assert.ok(reset?.reasons.includes('Not listed on the dealer visit in May 2023'), reset?.reasons.join(' | '));
  reset = find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 50500), sessions:[resetOnce, visit, inspection('2024-04-01', 41000, 'Independent shop')]})), 'camry:toyota:reset');
  assert.ok(reset?.reasons.includes('Not listed on shop visits since May 2023'), reset?.reasons.join(' | '));
  // Without dealer visits a long gap list is summarized rather than listing every milestone.
  const lapsed = find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 52000), sessions:[resetOnce]})), 'camry:toyota:reset');
  assert.equal(lapsed?.category, 'overdue');
  assert.ok(lapsed?.reasons.includes('No record at 25,000 mi or the 4 milestones after it'), lapsed?.reasons.join(' | '));
});

test('current service point (rule 5c): the current milestone stays due past its grace; overdue is unchanged', () => {
  // At 81,500 the vehicle's current service point is still 80,000.
  let result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 81500)}));
  for (const task of ['oil-filter', 'rotate', 'cabin-filter', 'hv-clean', 'trans-leak']) {
    const item = find(result, `camry:toyota:${task}`);
    assert.equal(item?.category, 'due', task);
    assert.equal(item?.confidence, 'history-unknown', task);
    assert.equal(item?.due.milestone, 80000, task);
    assert.equal(item?.defaultSelected, true, task);
    assert.ok(item?.reasons.includes('No record of this service'), task);
  }
  assert.equal(find(result, 'camry:toyota:engine-filter')?.category, 'unknown', '60,000 is not the current service point');
  // At 84,000 the 85,000 window is open: 80,000-only work with no record is unknown again, 85,000 work is due.
  result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 84000)}));
  const oil = find(result, 'camry:toyota:oil-filter');
  assert.equal(oil?.category, 'unknown');
  assert.equal(oil?.due.milestone, 80000);
  assert.equal(oil?.defaultSelected, false);
  assert.equal(find(result, 'camry:toyota:rotate')?.category, 'due');
  assert.equal(find(result, 'camry:toyota:rotate')?.due.milestone, 85000);
  // A documented gap stays overdue at the current service point.
  const rotation = find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 81500), sessions:[service('camry', '2025-06-01', 70000, ['rotate'])]})), 'camry:toyota:rotate');
  assert.equal(rotation?.category, 'overdue');
  assert.deepEqual(rotation?.gaps.map(gap => gap.milestone), [75000]);
});

test('condition items list every applicable condition, condition is the first', () => {
  // Unconfirmed: chassis bolts apply with dusty roads and with heavy loads.
  let chassis = find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000)})), 'camry:conditional:chassis');
  assert.equal(chassis?.category, 'conditional');
  assert.deepEqual(chassis?.conditions, ['dust', 'heavy']);
  assert.equal(chassis?.condition, 'dust');
  assert.deepEqual(chassis?.reasons.map(reason => reason.replace(/^Applies with: (.*) \(.*$/, '$1')), [flagNames.dust, flagNames.heavy]);
  // Confirmed: the condition-branch item names both.
  chassis = find(evaluateNeeds(input({vehicle:{...camry, flags:['heavy', 'dust']}, odometer:reading('camry', 80000)})), 'camry:toyota:chassis');
  assert.equal(chassis?.basis, 'condition-branch');
  assert.deepEqual(chassis?.conditions, ['heavy', 'dust']);
  assert.equal(chassis?.condition, 'heavy');
  assert.ok(chassis?.reasons.includes(`Required for: ${flagNames.heavy}; ${flagNames.dust}`), chassis?.reasons.join(' | '));
  assert.equal(find(evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000)})), 'camry:toyota:rotate')?.conditions, undefined);
});

test('no task is gated: every job offers its walkthrough, performers are only suggestions, recording stays available', () => {
  for (const vehicleId of ['camry', 'crv'] as const) {
    for (const procedure of Object.values(catalog[vehicleId])) {
      assert.deepEqual(diyGate(vehicleId, procedure, null, []), {allowed:true}, `${vehicleId} ${procedure.id}`);
      for (const step of procedure.steps) {
        const text = [step.label, step.instruction, step.guide?.stop ?? ''].join(' ');
        assert.doesNotMatch(text, /verified support|not verified|unverified|qualified technician|record instead|have a shop inspect it/i, `${vehicleId} ${procedure.id} ${step.id}`);
      }
      assert.doesNotMatch(procedure.prep.join(' '), /verified support|have a shop|qualified technician/i, `${vehicleId} ${procedure.id} prep`);
    }
  }
  for (const [vehicleId, task] of [['camry', 'oil-filter'], ['crv', 'oil'], ['crv', 'oil-filter'], ['camry', 'rotate'], ['crv', 'rotate'],
    ['camry', 'plugs'], ['crv', 'plugs'], ['camry', 'engine-filter'], ['crv', 'engine-filter']] as const)
    // Combined screens cover several researched steps each (guide.from).
    assert.ok(catalog[vehicleId][task].steps.flatMap(step => step.guide?.from ?? [step.id]).length > 3, `${vehicleId} ${task} is a real walkthrough`);
  assert.ok(shopByDefault.has('cvt'), 'a shop is the suggested performer for CVT fluid, nothing more');
  assert.equal(rules.camry.performer['battery-replace' as keyof typeof rules.camry.performer] ?? 'either', 'either', 'still plannable as DIY');
  assert.equal(rules.crv.performer['engine-filter'], 'either');
});

test('guided oil changes come from research: support first, drain, filter, refill, leak check, lowering, final level', () => {
  for (const [vehicleId, task] of [['camry', 'oil-filter'], ['crv', 'oil-filter'], ['crv', 'oil']] as const) {
    // A combined screen covers several researched steps (guide.from); a step's place is its first screen.
    const at = (id: string) => { const index = catalog[vehicleId][task].steps.findIndex(step => step.id === id || !!step.guide?.from?.includes(id)); assert.ok(index >= 0, `${vehicleId} ${task} ${id}`); return index; };
    assert.ok(at('raise-support') < at('find-drain') && at('find-drain') < at('drain-oil') && at('drain-oil') <= at('torque-drain'));
    if (task === 'oil-filter') assert.ok(at('drain-oil') <= at('remove-filter') && at('remove-filter') <= at('fit-filter') && at('fit-filter') < at('refill') && at('torque-drain') < at('refill'));
    assert.ok(at('refill') <= at('leak-check') && at('leak-check') < at('lower-car') && at('lower-car') <= at('final-level'));
    const procedure = catalog[vehicleId][task];
    assert.doesNotMatch(procedure.steps.find(step => step.id === 'raise-support')!.instruction, /driveway|level floor/i);
    assert.match(procedure.steps.find(step => step.id === 'raise-support')!.guide!.researchId!, /^[TH]-LIFT-/);
    assert.ok(procedure.record?.some(field => field.id === 'washer-replaced' && field.kind === 'yes-no'), `${vehicleId} ${task} record fields`);
    assert.ok(guidedTask(vehicleId, task)!.shop.length >= 3, 'a shop checklist for the shop choice');
    // Torques and quantities come from research specs only; the old hand-typed catalog text is gone.
    for (const step of procedure.steps) for (const spec of step.guide?.specs ?? []) assert.match(spec.source, /^[TH]-[A-Z-]+-SPEC-\d+$/);
  }
  const camry = catalog.camry['oil-filter'];
  assert.match(camry.steps.find(step => step.id === 'refill' && !!step.guide?.from?.includes('leak-check'))!.instruction, /Put the car in maintenance mode\./);
  assert.match(camry.steps.find(step => step.id === 'raise-support')!.instruction, /press the power button twice\. READY stays off\. Press the brake pedal and shift to N\. Release the parking brake\./);
  assert.ok(camry.specs.some(spec => /13\u00a0ft\u2011lbs/.test(spec.text)), 'filter torque from T-OIL-FILTER research, in ft-lbs first');
  assert.ok(catalog.crv['oil-filter'].steps.find(step => step.id === 'fit-filter')!.guide!.specs.some(spec => /8\.9\u00a0ft\u2011lbs/.test(spec.text)));
});

test('the under-hood check reads cold reservoirs first and the oil dipstick last, warm and off', () => {
  for (const vehicleId of ['camry', 'crv'] as const) {
    // A combined screen covers several researched steps (guide.from), in order.
    const steps = catalog[vehicleId].fluids.steps.flatMap(step => step.guide?.from ?? [step.id]);
    assert.ok(steps.indexOf('engine-coolant-level') < steps.indexOf('oil-warm-off') && steps.indexOf('brake-fluid-level') < steps.indexOf('oil-warm-off'));
    assert.ok(steps.indexOf('oil-warm-off') < steps.indexOf('oil-dipstick'));
    assert.doesNotMatch(catalog[vehicleId].fluids.steps.map(step => step.instruction).join(' '), /cold[^.]*dipstick/i);
  }
  assert.ok(catalog.camry.fluids.steps.some(step => step.id === 'inverter-coolant-level'));
  assert.ok(!catalog.crv.fluids.steps.some(step => step.id === 'inverter-coolant-level'));
});

test('a guided inspection is done only when every observation step has a condition; action steps never pass anything', () => {
  const fluids = catalog.crv.fluids;
  assert.equal(observationStep(fluids.steps.find(step => step.id === 'oil-top-up')!), false);
  assert.equal(observationStep(fluids.steps.find(step => step.id === 'oil-dipstick')!), true);
  assert.equal(observationStep(catalog.crv['oil-filter'].steps.find(step => step.id === 'raise-support')!), false, 'raising the car is not an observation');
  const draft = session.parse({id:uid(8100), vehicleId:'crv', version:'synthetic', revision:0, status:'draft', updatedAt:asOf,
    tasks:[{procedure:fluids, reason:'Synthetic fixture'}], work:{date:asOf, odometer:null, performedBy:'DIY'}});
  const steps = walkthroughSteps(draft);
  const walk = (status: (id: string) => 'green' | 'gray') => steps.reduce((work, item, index) => recordStep(draft,
    {...work, results:{...work.results, [item.key]:{done:false, status:status(item.step.id), notes:'', followUp:'', readings:{}}}}, item, steps, index + 1), draft.work);
  assert.equal(walk(id => observationStep(fluids.steps.find(step => step.id === id)!) ? 'green' : 'gray').taskStates.fluids, 'done');
  assert.equal(walk(id => id === 'oil-dipstick' ? 'gray' : 'green').taskStates.fluids, 'skipped', 'an unread dipstick leaves the check unfinished');
});

test('record fields accept only values of their kind and range', () => {
  const fields = catalog.crv['oil-filter'].record!;
  const field = (id: string) => fields.find(row => row.id === id)!;
  assert.equal(field('amount-added'), undefined, 'owner: no oil quantity entry');
  assert.equal(recordValueError(field('drain-torque'), 40), null);
  assert.match(recordValueError(field('drain-torque'), -1)!, /at least 0 ft-lbs/);
  assert.match(recordValueError(field('drain-torque'), 'lots')!, /enter a number/);
  assert.equal(recordValueError(field('washer-replaced'), true), null);
  assert.match(recordValueError(field('washer-replaced'), 'yes')!, /yes or no/);
  assert.match(recordValueError(field('leak-check'), '  ')!, /leave it out/);
  assert.deepEqual(missingRecordFields(catalog.crv['oil-filter'], {recordFields:{}}), [], 'no research field is required');
  assert.deepEqual(missingRecordFields({id:'x', record:[{...field('leak-check'), required:true}]}, {recordFields:{}}).map(row => row.id), ['leak-check']);
});

test('recommended care runs from the later of the last itemized check and the last visit-level inspection', () => {
  const tires = carePolicy.items.find(row => row.task === 'tires')!;
  const odometer = reading('crv', 60100);
  const checked = service('crv', '2024-01-10', 60100 - 3 * tires.everyMiles, ['tires']);
  const inspection = (date: string, miles: number) => service('crv', date, miles, ['oil-filter'], {performedBy:'Dealership', provider:'Example Dealer (synthetic)',
    provenance:[{text:'Maintenance inspection completed.', task:null, qualifier:'visit-level'}, {text:'Oil and filter changed', task:'oil-filter'}]});
  // A recent inspection anchors the interval: nothing to do yet.
  assert.ok(!find(evaluateNeeds(input({vehicle:crv, odometer, sessions:[checked, inspection('2026-11-20', 60000)]})), 'crv:owner-care:tires'));
  assert.ok(!find(evaluateNeeds(input({vehicle:crv, odometer, sessions:[inspection('2026-11-20', 60000)]})), 'crv:owner-care:tires'), 'no itemized record, recent inspection');
  // An older inspection is the anchor once its interval passes.
  const anchor = 60100 - tires.everyMiles - 500;
  let item = find(evaluateNeeds(input({vehicle:crv, odometer, sessions:[checked, inspection('2026-06-15', anchor)]})), 'crv:owner-care:tires');
  assert.equal(item?.reasons[0], 'Last dealer inspection Jun 2026');
  assert.equal(item?.confidence, 'estimated');
  assert.equal(item?.defaultSelected, true);
  assert.equal(item?.due.miles, anchor + tires.everyMiles);
  assert.equal(item?.lastPerformed?.date, '2024-01-10', 'the itemized check stays the last documented performance');
  // An itemized check after the inspection is the anchor.
  item = find(evaluateNeeds(input({vehicle:crv, odometer, sessions:[inspection('2023-06-15', 30000), checked]})), 'crv:owner-care:tires');
  assert.match(item!.reasons[0], /^Last checked /);
  assert.equal(item?.confidence, 'established');
});

test('tire tread and pressure readings at all four corners count as a tire care check, never as a completed inspection', () => {
  const tires = carePolicy.items.find(row => row.task === 'tires')!;
  const odometer = reading('crv', 60100);
  const corner = (readings: Record<string, number>) => ({done:false, status:'gray', notes:'', followUp:'', readings});
  const results = (skip?: string, miss = 'psi') => Object.fromEntries(['Left front', 'Right front', 'Left rear', 'Right rear'].map(position => {
    const readings: Record<string, number> = {inner:8, center:8, outer:7, psi:35};
    if (position === skip) delete readings[miss];
    return [`tires/grounded-tire/${position}`, corner(readings)];
  }));
  // The condition step was not completed, so the tires task is not done in this session.
  const measured = (miles: number, skip?: string, miss?: string) => service('crv', '2026-11-20', miles, [], {results:results(skip, miss)});
  const result = evaluateNeeds(input({vehicle:crv, odometer, sessions:[measured(60000)]}));
  assert.ok(!find(result, 'crv:owner-care:tires'), 'measured 100 mi ago');
  assert.equal(result.lastDocumented.tires, undefined, 'readings do not complete the tire inspection');
  // A missing pressure or a missing tread depth at one corner is not a full check.
  for (const miss of ['psi', 'inner'] as const) {
    const partial = measured(60000, 'Right rear', miss);
    if (miss === 'inner') for (const zone of ['center', 'outer']) delete (partial.work.results['tires/grounded-tire/Right rear'].readings as Record<string, number>)[zone];
    const item = find(evaluateNeeds(input({vehicle:crv, odometer, sessions:[partial]})), 'crv:owner-care:tires');
    assert.equal(item?.reasons[0], 'No record', miss);
  }
  // The readings session anchors the interval.
  const item = find(evaluateNeeds(input({vehicle:crv, odometer, sessions:[measured(60100 - tires.everyMiles - 200)]})), 'crv:owner-care:tires');
  assert.equal(item?.reasons[0], `Last checked ${(tires.everyMiles + 200).toLocaleString('en-US')} mi ago`);
  assert.equal(item?.confidence, 'established');
  assert.equal(item?.lastPerformed, null);
  assert.equal(item?.due.miles, 60100 - 200);
  // A draft never counts.
  const draft = {...measured(60000), status:'draft' as const};
  assert.equal(find(evaluateNeeds(input({vehicle:crv, odometer, sessions:[draft]})), 'crv:owner-care:tires')?.reasons[0], 'No record');
});

test('no odometer: enter-odometer blocker and no schedule items', () => {
  const result = evaluateNeeds(input({vehicle:camry, sessions:[service('camry', '2026-01-01', 70000, ['oil-filter'])]}));
  assert.ok(result.blockers.some(blocker => blocker.kind === 'enter-odometer'));
  assert.equal(result.odometer, null);
  assert.equal(result.counts.due + result.counts.overdue + result.counts.upcoming + result.counts.unknown, 0);
  assert.equal(result.lastDocumented['oil-filter'].odometer, 70000);
});

test('a deferred item keeps its category and is not pre-selected', () => {
  const open = deferral.parse({id:uid(500), vehicleId:'camry', taskId:'cabin-filter', requirementKey:'camry:toyota:cabin-filter', reason:'Waiting for the part',
    deferredOn:'2026-11-20', miles:79900, untilDate:null, untilMiles:null, sessionId:null, status:'open', resolvedSessionId:null, resolvedOn:null, revision:0});
  const result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000), deferrals:[open]}));
  const item = find(result, 'camry:toyota:cabin-filter');
  assert.equal(item?.category, 'due');
  assert.equal(item?.defaultSelected, false);
  assert.equal(item?.deferral?.reason, 'Waiting for the part');
});

test('drafts and future-dated sessions never satisfy anything', () => {
  const draft = service('camry', '2026-11-25', 79900, ['oil-filter'], {status:'draft'});
  const future = service('camry', '2027-01-15', 80900, ['oil-filter']);
  const result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000), sessions:[draft, future]}));
  assert.equal(find(result, 'camry:toyota:oil-filter')?.category, 'due');
  assert.equal(find(result, 'camry:toyota:oil-filter')?.confidence, 'history-unknown');
  assert.equal(result.lastDocumented['oil-filter'], undefined);
});

test('an inspection done with results not documented still credits the schedule', () => {
  const inspection = service('camry', '2026-11-28', 79950, ['brake-visual'], {results:{'brake-visual/visible/Left front':{status:'gray'}}});
  const result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000), sessions:[inspection]}));
  assert.ok(!['due', 'overdue'].includes(find(result, 'camry:toyota:brake-visual')?.category ?? 'none'));
  assert.equal(result.lastDocumented['brake-visual'].date, '2026-11-28');
});

test('known in-service date applies month points and removes the blocker', () => {
  const result = evaluateNeeds(input({vehicle:{...camry, inService:'2020-12-20'}, odometer:reading('camry', 30000)}));
  assert.ok(!result.blockers.some(blocker => blocker.kind === 'in-service-unknown'));
  const rotate = find(result, 'camry:toyota:rotate');
  assert.equal(rotate?.due.milestone, 60000, '72 months reached before 60,000 mi');
  assert.equal(rotate?.due.date, '2026-12-20');
  assert.equal(rotate?.category, 'due');
  const late = evaluateNeeds(input({vehicle:{...camry, inService:'2020-12-20'}, odometer:reading('camry', 30000),
    sessions:[service('camry', '2026-06-01', 29000, ['rotate'])]}));
  // Whichever comes first: a low-mileage rotation at 66 months is the 55,000-mi/66-month point, not the 30,000-mi one.
  assert.equal(find(late, 'camry:toyota:rotate')?.category, 'due');
  assert.equal(find(late, 'camry:toyota:rotate')?.confidence, 'established');
  assert.deepEqual(find(late, 'camry:toyota:rotate')?.gaps, []);
});

test('engine coolant follows its explicit first and subsequent intervals', () => {
  let result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 100000)}));
  assert.equal(find(result, 'camry:toyota:engine-coolant')?.category, 'due');
  assert.equal(find(result, 'camry:toyota:engine-coolant')?.due.milestone, 100000);
  assert.ok(!find(result, 'camry:toyota:inverter'));
  const coolant = service('camry', '2024-01-31', 101000, ['engine-coolant']);
  result = evaluateNeeds(input({vehicle:camry, asOf:'2027-01-31', odometer:reading('camry', 140000, '2027-01-31'), sessions:[coolant]}));
  assert.ok(!find(result, 'camry:toyota:engine-coolant'));
  result = evaluateNeeds(input({vehicle:camry, asOf:'2027-01-31', odometer:reading('camry', 150500, '2027-01-31'), sessions:[coolant]}));
  // Toyota's next interval ends at 151,000; the owner's 30,000-mile schedule (2026-12-12) replaces it: due at 131,000.
  assert.equal(find(result, 'camry:toyota:engine-coolant'), undefined);
  assert.equal(find(result, 'camry:owner-routine:engine-coolant')?.category, 'overdue', 'past the owner\'s 30,000-mile interval');
  assert.equal(find(result, 'camry:owner-routine:engine-coolant')?.due.miles, 131000);
});

const observation = (rawCode: string, mainCode: 'A' | 'B' | null, subCodes: MinderObservation['subCodes'], observedOn = '2026-11-25', oilLifePct: number | null = 10) =>
  minderObservation.parse({id:uid(700), vehicleId:'crv', observedOn, miles:60100, rawCode, mainCode, subCodes, oilLifePct});

test('Honda without a Minder observation: blocker and no Minder items', () => {
  const result = evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100)}));
  assert.ok(result.blockers.some(blocker => blocker.kind === 'enter-minder-code'));
  assert.ok(!result.items.some(item => item.basis === 'honda-minder'));
});

test('the CR-V radiator drain-and-fill clears Minder 5 (owner 2026-12-07)', () => {
  const minder=observation('A5','A',['5']);
  const after=(sessions:Session[])=>evaluateNeeds(input({vehicle:crv,odometer:reading('crv',60150),minder,sessions}));
  assert.equal(find(after([]),'crv:minder:5:coolant-drain-fill')?.category,'due');
  const drained=service('crv','2026-11-28',60150,['coolant-drain-fill']);
  assert.equal(find(after([drained]),'crv:minder:5:coolant-drain-fill'),undefined);
  assert.deepEqual(resettable('A5',drained.work.taskStates),['5']);
});

test('Minder A offers the oil and filter change (owner 2026-12-12: every oil change includes the filter)', () => {
  const result=evaluateNeeds(input({vehicle:crv,odometer:reading('crv',60150),minder:observation('A','A',[])}));
  assert.ok(!result.items.some(item=>item.taskId==='oil'),'no oil-only job');
  assert.equal(find(result,'crv:minder:A:oil')?.taskId,'oil-filter');
  const changed=service('crv','2026-11-28',60150,['oil-filter']);
  const after=evaluateNeeds(input({vehicle:crv,odometer:reading('crv',60150),minder:observation('A','A',[]),sessions:[changed]}));
  assert.equal(find(after,'crv:minder:A:oil'),undefined,'the oil and filter change clears it');
});

test('the owner schedule (2026-12-12): oil every 3,000 mi, cabin filter 10,000, engine filter 15,000', () => {
  const all=['oil-filter','engine-filter','cabin-filter','coolant-drain-fill','brake-fluid','cvt'];
  const baseline=service('crv','2026-01-10',50000,all);
  const oil=service('crv','2026-08-01',57000,['oil-filter']);
  const draft=service('crv','2026-11-12',59000,['oil-filter'],{status:'draft'});
  const result=(miles:number)=>evaluateNeeds(input({vehicle:crv,odometer:reading('crv',miles),sessions:[baseline,oil,draft]}));
  const row=(out:NeedsResult,task:string)=>out.items.find(item=>item.taskId===task&&item.sources.some(source=>source.id==='owner-routine'));
  const before=result(59500);
  assert.equal(row(before,'oil-filter')?.category,'upcoming');
  assert.equal(row(before,'oil-filter')?.due.miles,60000,'a draft does not count');
  assert.equal(row(before,'cabin-filter')?.due.miles,60000);
  assert.equal(row(before,'engine-filter'),undefined,'65,000 is beyond the upcoming horizon');
  for(const task of ['coolant-drain-fill','brake-fluid','cvt'])assert.equal(row(before,task),undefined,task);
  const due=result(60000);
  for(const task of ['oil-filter','cabin-filter']){
    assert.equal(row(due,task)?.category,'due',task);
    assert.equal(row(due,task)?.defaultSelected,true,task);
    assert.equal(due.items.filter(item=>item.taskId===task&&item.category!=='conditional').length,1,'one row for '+task);
  }
  assert.equal(row(due,'engine-filter')?.due.miles,65000);
  const later=result(80500);
  for(const task of ['coolant-drain-fill','brake-fluid','cvt'])assert.equal(row(later,task)?.category,'due',task);
});

test('the owner sets their own intervals in car settings; unset ones keep the default schedule', () => {
  const baseline=service('crv','2026-01-10',50000,['oil-filter','engine-filter','cabin-filter']);
  const own={...crv,intervals:{oil:5000,'engine-filter':20000}};
  const out=evaluateNeeds(input({vehicle:own,odometer:reading('crv',54800),sessions:[baseline]}));
  // The CR-V's oil row is the Minder's; the owner's interval joins it.
  const oil=out.items.find(item=>['oil','oil-filter'].includes(item.taskId)&&item.sources.some(source=>source.id==='owner-routine'));
  assert.equal(oil?.due.miles,55000);
  assert.match(oil?.reasons.join(' ')??'',/Every 5,000 mi/);
  assert.equal(out.items.find(item=>item.taskId==='engine-filter'&&item.category!=='conditional'),undefined,'70,000 is beyond the horizon');
  assert.deepEqual(serviceIntervals(own).map(item=>[item.id,item.miles]),
    [['oil',5000],['cabin-filter',10000],['engine-filter',20000],['coolant',30000],['brake-fluid',30000],['transmission',30000]]);
});

test('the owner routine starts with documented work and keeps earlier Honda reminders', () => {
  const base=input({vehicle:crv,odometer:reading('crv',60100)});
  const noRecords=evaluateNeeds(base);
  for(const key of ['crv:time:oil','crv:owner-routine:coolant-drain-fill']){
    const item=find(noRecords,key);
    assert.equal(item?.due.miles,null);
    assert.equal(item?.confidence,'history-unknown');
    assert(item?.sources.some(source=>source.id==='owner-routine'));
  }
  const oilAtUnknownMileage=service('crv','2026-11-30',null,['oil-filter']);
  const withEarlierMileage=service('crv','2026-04-01',50000,['oil-filter']);
  const unknown=evaluateNeeds({...base,sessions:[withEarlierMileage,oilAtUnknownMileage]});
  assert.equal(find(unknown,'crv:owner-routine:oil-filter')?.due.miles,null);
  const minder=evaluateNeeds({...base,minder:observation('A5','A',['5']),sessions:[withEarlierMileage]});
  assert.equal(find(minder,'crv:minder:A:oil')?.category,'overdue','10,100 mi since the last oil change, past the owner\'s 3,000');
  assert.equal(find(minder,'crv:minder:5:coolant-drain-fill')?.category,'due');
  assert.equal(find(minder,'crv:owner-routine:oil-filter'),undefined);
  assert.equal(find(minder,'crv:owner-routine:coolant-drain-fill'),undefined);
});

test('the Camry follows the same owner schedule, with transaxle fluid as its transmission fluid', () => {
  const sessions=[service('camry','2026-01-15',60000,['oil-filter','engine-filter','cabin-filter','engine-coolant','brake-fluid','transaxle'])];
  const result=evaluateNeeds(input({vehicle:camry,odometer:reading('camry',70500),sessions}));
  const row=(task:string)=>result.items.find(item=>item.taskId===task&&item.sources.some(source=>source.id==='owner-routine'));
  assert.equal(row('oil-filter')?.category,'overdue');
  assert.equal(row('cabin-filter')?.category,'due');
  assert.equal(row('cabin-filter')?.due.miles,70000);
  assert.equal(row('engine-filter')?.due.miles,75000);
  for(const task of ['engine-coolant','brake-fluid','transaxle'])assert.equal(row(task),undefined,task);
  assert(!result.items.some(item=>item.basis==='owner-routine'&&item.taskId==='inverter'),'inverter coolant keeps the Toyota schedule');
  const thirty=evaluateNeeds(input({vehicle:camry,odometer:reading('camry',90000),sessions}));
  for(const task of ['engine-coolant','brake-fluid','transaxle'])
    assert(thirty.items.some(item=>item.taskId===task&&['due','overdue'].includes(item.category)&&item.sources.some(source=>source.id==='owner-routine')),task);
});

test('Honda B12 lists B, 1 and 2 work until a later finished session completes it', () => {
  const minder = observation('B12', 'B', ['1', '2']);
  const result = evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100), minder}));
  const minderItems = result.items.filter(item => item.basis === 'honda-minder');
  const expected = [...rules.crv.codes.B.tasks, 'rotate', 'engine-filter', 'cabin-filter', 'belt'];
  assert.deepEqual(minderItems.map(item => item.taskId).sort(), [...expected].sort());
  assert.ok(minderItems.every(item => item.category === 'due' && item.reasons[0] === 'Maintenance Minder showed B12 on 2026-11-25'));
  assert.ok(!minderItems.some(item => item.taskId === 'oil'), 'oil and filter covers oil');
  assert.equal(find(result, 'crv:minder:1:rotate')?.due.minderCode, '1');
  assert.ok(!result.items.some(item => item.requirementKey === 'crv:time:oil'), 'B already requires the oil change');
  const partial = service('crv', '2026-11-28', 60150, [...rules.crv.codes.B.tasks, 'rotate']);
  const after = evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60150), minder, sessions:[partial]}));
  assert.deepEqual(after.items.filter(item => item.basis === 'honda-minder').map(item => item.due.minderCode), ['2', '2', '2']);
  const rest = service('crv', '2026-11-29', 60160, ['engine-filter', 'cabin-filter', 'belt']);
  const resolved = evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60160), minder, sessions:[partial, rest]}));
  assert.ok(!resolved.items.some(item => item.basis === 'honda-minder'));
  // Work before the reading: inspections the Minder lists are asked again; replacements the owner's schedule says aren't
  // due yet are not, and their item asks for the reset (owner, 2026-12-21).
  const earlier = service('crv', '2026-11-01', 59000, expected);
  const unresolved = evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60160), minder, sessions:[earlier]})).items.filter(item => item.basis === 'honda-minder');
  assert.ok(!unresolved.some(item => ['engine-filter', 'cabin-filter'].includes(item.taskId)));
  assert.ok(unresolved.find(item => item.taskId === 'belt')?.reasons.includes('Reset item 2 after this'));
});

test('filters changed before the Minder reading ask for the item 2 reset, not the work again (owner 2026-12-21)', () => {
  const minder = minderObservation.parse({id:uid(701), vehicleId:'crv', observedOn:'2026-12-15', miles:52026, rawCode:'B1237', mainCode:'B', subCodes:['1','2','3','7'], oilLifePct:90});
  const filters = service('crv', '2026-12-03', 51000, ['cabin-filter', 'engine-filter']);
  let items = evaluateNeeds(input({vehicle:crv, asOf:'2026-12-16', odometer:reading('crv', 52030, '2026-12-16'), minder, sessions:[filters]})).items;
  assert.ok(!items.some(item => item.basis === 'honda-minder' && ['engine-filter', 'cabin-filter'].includes(item.taskId)));
  assert.equal(items.find(item => item.requirementKey === 'crv:minder:2:belt')?.category, 'due', 'the belt check was not done');
  const belt = service('crv', '2026-12-04', 51010, ['belt']);
  items = evaluateNeeds(input({vehicle:crv, asOf:'2026-12-16', odometer:reading('crv', 52030, '2026-12-16'), minder, sessions:[filters, belt]})).items;
  // The belt check has no owner interval, so the Minder still asks for it; the filters alone never trigger the reset.
  assert.equal(items.find(item => item.requirementKey === 'crv:minder:2:belt')?.category, 'due');
  const later = minderObservation.parse({...minder, miles:61500});
  items = evaluateNeeds(input({vehicle:crv, asOf:'2026-12-16', odometer:reading('crv', 61500, '2026-12-16'), minder:later, sessions:[filters]})).items;
  assert.ok(items.some(item => item.requirementKey === 'crv:minder:2:cabin-filter'), 'past the owner\'s 10,000 mi the cabin filter is asked again');
});

test('a Minder item whose replacements are all done asks only for its reset', () => {
  const minder = minderObservation.parse({id:uid(702), vehicleId:'crv', observedOn:'2026-12-15', miles:52026, rawCode:'A7', mainCode:'A', subCodes:['7'], oilLifePct:10});
  const fluid = service('crv', '2026-12-01', 51500, ['brake-fluid']);
  const items = evaluateNeeds(input({vehicle:crv, asOf:'2026-12-16', odometer:reading('crv', 52030, '2026-12-16'), minder, sessions:[fluid]})).items;
  const reset = items.find(item => item.requirementKey === 'crv:minder:7:reset');
  assert.equal(reset?.title, 'Reset Minder item 7');
  assert.equal(reset?.taskId, 'reset');
  assert.ok(!items.some(item => item.requirementKey === 'crv:minder:7:brake-fluid'));
});

test('Honda oil life at 15% with no code is an estimated upcoming oil change', () => {
  const result = evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100), minder:observation('', null, [], '2026-11-25', 15)}));
  const item = find(result, 'crv:minder:oil-life');
  assert.equal(item?.category, 'upcoming');
  assert.equal(item?.confidence, 'estimated');
});

test('Honda brake fluid 36-month rule: estimated from a documented replacement, established from an item-7 reset', () => {
  const minder = observation('', null, [], '2026-11-25', 70);
  const fluid = service('crv', '2024-01-10', 40000, ['brake-fluid'], {performedBy:'Dealership'});
  let item = find(evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100), minder, sessions:[fluid]})), 'crv:time:brake-fluid');
  assert.equal(item?.confidence, 'estimated');
  assert.equal(item?.due.date, '2027-01-10');
  assert.equal(item?.category, 'upcoming');
  item = find(evaluateNeeds(input({vehicle:crv, asOf:'2027-01-05', odometer:reading('crv', 60100, '2027-01-05'), minder, sessions:[fluid]})), 'crv:time:brake-fluid');
  assert.equal(item?.category, 'due');
  item = find(evaluateNeeds(input({vehicle:crv, asOf:'2027-03-01', odometer:reading('crv', 60100, '2027-03-01'), minder, sessions:[fluid]})), 'crv:time:brake-fluid');
  assert.equal(item?.category, 'overdue');
  const reset = service('crv', '2024-01-10', 40000, ['brake-fluid'], {resets:['7']});
  item = find(evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100), minder, sessions:[reset]})), 'crv:time:brake-fluid');
  assert.equal(item?.confidence, 'established');
  assert.equal(item?.due.date, '2027-01-10');
  item = find(evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100), minder})), 'crv:time:brake-fluid');
  assert.equal(item?.category, 'unknown');
});

test('a Maintenance reminder reset task never counts as a Minder reset', () => {
  const minder = observation('', null, [], '2026-11-25', 70);
  const resetOnly = service('crv', '2026-03-01', 55000, ['reset']);
  let item = find(evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100), minder, sessions:[resetOnly]})), 'crv:time:oil');
  assert.equal(item?.category, 'unknown');
  const oil = service('crv', '2026-03-01', 55000, ['oil-filter', 'reset'], {performedBy:'Dealership'});
  item = find(evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100), minder, sessions:[oil]})), 'crv:time:oil');
  assert.equal(item?.confidence, 'estimated');
  assert.equal(item?.due.date, '2027-03-01');
  assert.equal(item?.category, 'upcoming');
});

test('no driving-condition entries for the air filters, dusty or not (owner 2026-12-20)', () => {
  const minder = observation('', null, [], '2026-11-25', 70);
  for (const flags of [[], ['dust', 'soot']] as Flag[][]) {
    const result = evaluateNeeds(input({vehicle:{...crv, flags}, odometer:reading('crv', 60100), minder}));
    assert.ok(!result.items.some(item => item.condition && ['engine-filter', 'cabin-filter', 'air-check', 'cabin-check'].includes(item.taskId)));
  }
});

test('an open finding is a condition item; a resolved one is not', () => {
  const base = {vehicleId:'crv', kind:'issue', date:'2026-11-20', odometer:60000, notes:'Synthetic: torn boot on the left front axle', component:'cv',
    position:'Left front', quantity:null, unit:'', cents:null, sku:'', vendor:'', link:'', revision:0} as const;
  const open = entry.parse({...base, id:uid(800), title:'CV boot — left front', state:'Open'});
  const closed = entry.parse({...base, id:uid(801), title:'Old finding', state:'Resolved', resolvedOn:'2026-11-21'});
  const result = evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100), entries:[open, closed]}));
  const item = find(result, `finding:${open.id}`);
  assert.equal(item?.category, 'condition');
  assert.equal(item?.taskId, 'cv');
  assert.equal(item?.defaultSelected, true);
  assert.ok(!find(result, `finding:${closed.id}`));
  assert.equal(result.counts.condition, 1);
});

test('Honda reset anchors do not depend on the order sessions arrive in', () => {
  const minder = observation('', null, [], '2026-11-25', 70);
  const older = service('crv', '2025-01-01', 50000, ['reset'], {resets:['A', '7']});
  const newer = service('crv', '2026-06-01', 56000, ['reset'], {resets:['A', '7']});
  for (const sessions of [[older, newer], [newer, older]]) {
    const result = evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100), minder, sessions}));
    const oil = find(result, 'crv:time:oil');
    assert.equal(oil?.category, 'upcoming');
    assert.equal(oil?.due.date, '2027-06-01');
    assert.equal(oil?.confidence, 'established');
    assert.ok(!find(result, 'crv:time:brake-fluid'), 'item-7 reset 2026-06-01: due 2029-06-01, beyond the horizon');
  }
});

test('recommended care: pre-selected when its interval is reached or unrecorded, omitted before, suppressed by due work', () => {
  const policy = (task: string) => carePolicy.items.find(row => row.task === task)!;
  const tires = policy('tires');
  const checked = (miles: number, date: string) => service('crv', date, miles, ['tires']);
  // Within both intervals: omitted from items, still in lastDocumented.
  let result = evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100), sessions:[checked(60100 - tires.everyMiles + 100, '2026-11-20')]}));
  assert.ok(!find(result, 'crv:owner-care:tires'));
  assert.equal(result.lastDocumented.tires?.odometer, 60100 - tires.everyMiles + 100);
  // Mileage interval reached.
  result = evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100), sessions:[checked(60100 - tires.everyMiles - 200, '2026-11-20')]}));
  let item = find(result, 'crv:owner-care:tires');
  assert.equal(item?.category, 'optional');
  assert.equal(item?.defaultSelected, true);
  assert.equal(item?.reasons[0], `Last checked ${(tires.everyMiles + 200).toLocaleString('en-US')} mi ago`);
  assert.equal(item?.due.miles, 60100 - 200);
  // Time interval reached with little driving.
  const battery = policy('battery');
  result = evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100), sessions:[service('crv', '2025-08-01', 60000, ['battery'])]}));
  item = find(result, 'crv:owner-care:battery');
  assert.equal(item?.defaultSelected, true);
  assert.equal(item?.due.date, addMonths('2025-08-01', battery.everyMonths));
  assert.match(item!.reasons[0], /^Last checked 16 months ago$/);
  // A deferral keeps it in the Recommended set but unselected.
  const deferred = deferral.parse({id:uid(820), vehicleId:'crv', taskId:'lights', requirementKey:'crv:owner-care:lights', reason:'Synthetic: helper unavailable',
    deferredOn:'2026-11-30', miles:null, untilDate:null, untilMiles:null, sessionId:null, status:'open', resolvedSessionId:null, resolvedOn:null, revision:1});
  item = find(evaluateNeeds(input({vehicle:crv, odometer:reading('crv', 60100), deferrals:[deferred]})), 'crv:owner-care:lights');
  assert.equal(item?.recommended, true);
  assert.equal(item?.defaultSelected, false);
  // A due manufacturer item for the same task suppresses the care item (Camry 80k fluids and wipers).
  result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 80000)}));
  assert.equal(find(result, 'camry:toyota:fluids')?.category, 'due');
  assert.ok(!result.items.some(row => row.basis === 'owner-care' && row.taskId === 'fluids'));
  // With the 80k service done, fluids come back as recommended care once the interval passes.
  const at80 = service('camry', '2026-06-01', 80000, ['fluids', 'wipers']);
  result = evaluateNeeds(input({vehicle:camry, odometer:reading('camry', 83500), sessions:[at80]}));
  item = find(result, 'camry:owner-care:fluids');
  assert.equal(item?.defaultSelected, true);
  assert.equal(item?.lastPerformed?.odometer, 80000);
});

test('engine and cabin checks recur at 3,000 miles from inspection or replacement, independently of time',()=>{
  for(const vehicle of [crv,camry]){
    const sessions=[service(vehicle.id,'2026-02-01',60000,['engine-filter','cabin-filter','oil-filter'])];
    const care=(miles:number)=>evaluateNeeds(input({vehicle,sessions,odometer:reading(vehicle.id,miles)})).items
      .filter(item=>item.recommended&&['air-check','cabin-check'].includes(item.taskId)).map(item=>item.taskId).sort();
    assert.deepEqual(care(62999),[]);
    assert.deepEqual(care(63000),['air-check','cabin-check']);
    sessions.push(service(vehicle.id,'2026-11-30',63000,['air-check']));
    assert.deepEqual(care(63001),['cabin-check']);
  }
});

test('the filter checks come with every oil change (owner 2026-12-20)',()=>{
  for(const vehicle of [crv,camry]){
    // Filters checked at 61,000, oil and filters changed at 60,000: oil is due at 63,000 and the checks come with it.
    const sessions=[service(vehicle.id,'2026-02-01',60000,['oil-filter','engine-filter','cabin-filter']),service(vehicle.id,'2026-03-01',61000,['air-check','cabin-check'])];
    const care=(miles:number)=>evaluateNeeds(input({vehicle,sessions,odometer:reading(vehicle.id,miles)})).items
      .filter(item=>item.recommended&&['air-check','cabin-check'].includes(item.taskId)).map(item=>item.taskId).sort();
    assert.deepEqual(care(62000),[]);
    assert.deepEqual(care(63000),['air-check','cabin-check']);
  }
});

test('finished work drops its items from the shown Minder code; the observation stays as read (owner 2026-12-18)', () => {
  const minder=observation('A15','A',['1','5'],'2026-11-25',10);
  const shown=(sessions:Session[])=>evaluateNeeds(input({vehicle:crv,odometer:reading('crv',60150),minder,sessions})).minder;
  assert.deepEqual(shown([]),{rawCode:'A15',oilLifePct:10,observedOn:'2026-11-25'});
  const drained=service('crv','2026-11-28',60150,['coolant-drain-fill']);
  assert.equal(shown([drained])?.rawCode,'A1','Coolant done: 5 drops off.');
  assert.equal(shown([drained])?.oilLifePct,10);
  const oil=service('crv','2026-11-29',60160,['oil-filter','rotate']);
  assert.deepEqual(shown([drained,oil]),{rawCode:'',oilLifePct:null,observedOn:'2026-11-25'},'Everything done: nothing left; oil life is not guessed.');
  const before=service('crv','2026-11-20',60000,['oil-filter']);
  assert.equal(shown([before])?.rawCode,'A15','Work before the reading never clears it.');
  assert.equal(minder.rawCode,'A15');
});
