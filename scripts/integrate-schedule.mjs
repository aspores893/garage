// Generates src/content/schedule-rules.json from the research maintenance library.
// node scripts/integrate-schedule.mjs          write
// node scripts/integrate-schedule.mjs --check  fail on drift or on a research ID with no explicit mapping
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = path => JSON.parse(readFileSync(new URL('../research/automotive/' + path + '.json', import.meta.url)));
const toyota = read('maintenance/camry-hybrid-schedule');
const honda = read('maintenance/crv-maintenance-minder');
const checklist = read('maintenance/definitive-checklist');
const inventory = read('maintenance/master-inventory');
const inventoryById = new Map(inventory.map(row => [row.id, row]));

// Research condition keys -> model.ts Flag names.
const toyotaFlags = {dirt_dust:'dust', heavy_load:'heavy', short_trips_under_5mi_below_32F:'cold',
  extensive_idling_or_low_speed:'idle', previous_oil_not_0W16:'otherOil', regional_HI_PR:'islands'};
// Honda exception triggers -> Flag names. Each entry is checked against the research wording.
const hondaFlags = {'H-AIR-FILTER':['dust',/dust/i], 'H-CABIN-FILTER':['soot',/soot/i], 'H-TRANS-FLUID':['mountain',/mountain|towing/i]};

// Research operation ID -> catalog task key (src/content/catalog.ts). Several research IDs collapse into one
// catalog inspection task; that collapse is explicit here. IDs with no catalog task are listed in notRepresented.
const crosswalk = {
  camry: {
    'T-MAT':'floor', 'T-WIPERS':'wipers', 'T-WASHER':'wipers',
    'T-OIL-LEVEL':'fluids', 'T-COOL-LEVEL':'fluids', 'T-INV-LEVEL':'fluids', 'T-BRAKE-LEVEL':'fluids',
    'T-HV-INTAKE':'hv-inspect', 'T-HV-CLEAN':'hv-clean', 'T-ROTATE':'rotate',
    'T-PADS':'brake-visual', 'T-ROTORS':'brake-visual', 'T-CALIPER':'brake-visual', 'T-BRAKE-MEASURE':'brakes',
    'T-TRANS-LEAK':'trans-leak', 'T-RESET':'reset', 'T-OIL':'oil-filter', 'T-OIL-FILTER':'oil-filter',
    'T-CABIN-FILTER':'cabin-filter', 'T-AIR-FILTER':'engine-filter', 'T-AIR-FILTER-INSPECT':'air-check',
    'T-BALL-JOINT':'ball', 'T-CV-BOOT':'cv', 'T-RACK':'steering', 'T-RACK-BOOT':'steering', 'T-TIE-ROD':'steering',
    'T-BRAKE-HOSE':'hoses', 'T-BRAKE-LINE':'hoses', 'T-COOL-HOSE':'cool-inspect', 'T-RADIATOR':'cool-inspect',
    'T-EXHAUST':'exhaust', 'T-FUEL-LINES':'fuel', 'T-FUEL-CAP':'fuel-toyota', 'T-TANK-BAND':'fuel-toyota', 'T-VAPOR-HOSE':'fuel-toyota',
    'T-ENGINE-COOLANT':'engine-coolant', 'T-INVERTER-COOLANT':'inverter', 'T-PLUGS':'plugs', 'T-TRANS-FLUID':'transaxle',
    'T-FASTENERS':'chassis', 'T-ADDITIVE':'additive',
    'T-PRESSURE':'tires', 'T-TREAD':'tires', 'T-BATTERY':'battery', 'T-LAMPS':'lights',
  },
  crv: {
    'H-OIL':'oil', 'H-OIL-FILTER':'oil-filter',
    'H-PADS':'brakes', 'H-ROTORS':'brakes', 'H-CALIPER':'brakes',
    'H-TIE-ROD':'steering', 'H-RACK':'steering', 'H-RACK-BOOT':'steering',
    'H-SUSPENSION':'suspension', 'H-SUSPENSION-STRUT':'suspension', 'H-SUSPENSION-SPRING':'suspension',
    'H-SUSPENSION-ARM':'suspension', 'H-SUSPENSION-LINK':'suspension', 'H-BALL-JOINT':'suspension',
    'H-CV-BOOT':'cv', 'H-BRAKE-HOSE':'hoses', 'H-BRAKE-LINE':'hoses',
    'H-COOL-LEVEL':'fluids', 'H-BRAKE-LEVEL':'fluids', 'H-OIL-LEVEL':'fluids', 'H-WASHER':'wipers', 'H-WIPERS':'wipers',
    'H-TRANS-LEAK':'underbody', 'H-EXHAUST':'exhaust', 'H-FUEL-LINES':'fuel', 'H-ROTATE':'rotate',
    'H-AIR-FILTER':'engine-filter', 'H-CABIN-FILTER':'cabin-filter', 'H-BELT':'belt', 'H-TRANS-FLUID':'cvt',
    'H-PLUGS':'plugs', 'H-VALVE-CLEARANCE':'valves', 'H-ENGINE-COOLANT':'coolant-drain-fill', 'H-DIFF-FLUID':'diff',
    'H-BRAKE-FLUID':'brake-fluid', 'H-IDLE':'idle-check', 'H-RESET':'reset',
    'H-COOL-HOSE':'cool-inspect', 'H-RADIATOR':'cool-inspect',
    'H-PRESSURE':'tires', 'H-TREAD':'tires', 'H-BATTERY':'battery', 'H-LAMPS':'lights',
  },
};
const ownerFunction = 'Toyota ongoing owner function check; no catalog task';
const notRepresented = {
  camry: {
    'T-TPMS':'Supporting step of the rotation workflow (TPMS initialization); not a separate requirement',
    'T-LIFT':'Support setup for wheel-off work; handled by the execution gate, not scheduled',
    'T-PARK-BRAKE':'Supporting functional check; no catalog task',
    'T-WHEEL-NUT':'Ongoing owner check covered inside the rotation workflow; no catalog task',
    'T-LEAK-GROUND':ownerFunction, 'T-ACCEL-PEDAL':ownerFunction, 'T-PARK-MECH':ownerFunction, 'T-BRAKE-PEDAL':ownerFunction,
    'T-BRAKE-FUNCTION':ownerFunction, 'T-HEADREST':ownerFunction, 'T-WARNINGS':ownerFunction, 'T-SEAT-BELT':ownerFunction,
    'T-SEAT':ownerFunction, 'T-STEERING-WHEEL':ownerFunction, 'T-DOORS':ownerFunction, 'T-HOOD':ownerFunction,
  },
  crv: {
    'H-CVT-LEVEL':'Minder B professional CVT level/condition check; no CR-V catalog task (performed with dealer B service)',
    'H-DIFF-LEVEL':'Minder B professional rear differential level/condition check; no CR-V catalog task (performed with dealer B service)',
    'H-VALVE-ADJUST':'Only when valves are noisy during A/B/1/2/3 service; no owner-confirmable condition flag',
    'H-TPMS':'Supporting step of the rotation workflow (TPMS calibration); not a separate requirement',
    'H-LIFT':'Support setup for wheel-off work; handled by the execution gate, not scheduled',
    'H-PARK-BRAKE':'Supporting check for Minder B (research: not a standalone required item); no catalog task',
  },
};

// Performer per catalog key (docs/PLANNING-CONTRACTS.md §2). Research execution_readiness may tighten only.
const professional = ['cvt','diff','brake-fluid','valves','idle-check','chassis'];
// Owner decision 2026-12-03: coolant is guided like the oil change; research readiness doesn't tighten these to shop-only.
// Owner decision 2026-12-07: the CR-V's Minder 5 coolant job is the DIY radiator drain-and-fill from the owner's videos.
const ownerGuided = ['engine-coolant','coolant-drain-fill','inverter','transaxle'];
const either = ['engine-coolant','coolant-drain-fill','inverter','transaxle','oil','oil-filter','rotate','engine-filter','cabin-filter','plugs','battery-replace','pads-replace','pads-front','pads-rear'];
const wholeOperationProfessional = /^(professional_only|professional_path_required|professional_recommended|professional_or_supervised|advanced_professional)/;
function performers(vehicle) {
  const keys = [...new Set(Object.values(crosswalk[vehicle]))].concat(['battery-replace','pads-replace','pads-front','pads-rear']).sort();
  const result = {}; const tightened = [];
  for (const key of [...new Set(keys)]) {
    let value = professional.includes(key) ? 'professional' : either.includes(key) ? 'either' : 'diy';
    const strict = Object.entries(crosswalk[vehicle]).filter(([id, task]) => task === key &&
      wholeOperationProfessional.test(inventoryById.get(id)?.execution_readiness ?? '')).map(([id]) => id);
    if (strict.length && value !== 'professional' && !ownerGuided.includes(key)) { value = 'professional'; tightened.push({task:key, operations:strict}); }
    result[key] = value;
  }
  return {performer:result, tightened, tighteningRule:String(wholeOperationProfessional)};
}

const map = (vehicle, ids) => {
  for (const id of ids) assert(crosswalk[vehicle][id] || notRepresented[vehicle][id], `Unmapped ${vehicle} research ID ${id}`);
  return [...new Set(ids.map(id => crosswalk[vehicle][id]).filter(Boolean))].sort();
};
const sorted = ids => [...ids].sort();

// Toyota
const longTerm = toyota.explicit_long_term.map(row => ({operation:row.operation_id, task:crosswalk.camry[row.operation_id],
  firstMiles:row.first_miles, firstMonths:row.first_months, subsequentMiles:row.subsequent_miles, subsequentMonths:row.subsequent_months,
  source:row.source_id, page:row.printed_page}));
const longTermTasks = longTerm.map(row => row.task);
for (const row of longTerm) assert(row.task, row.operation);
const milestones = toyota.milestones.map(row => {
  assert.equal(row.months, row.miles / 5000 * 6, `months at ${row.miles}`);
  const conditional = {};
  for (const [key, ids] of Object.entries(row.conditional_operations)) {
    assert(toyotaFlags[key], `Unmapped Toyota condition ${key}`);
    conditional[toyotaFlags[key]] = {operations:sorted(ids), tasks:map('camry', ids).filter(task => !longTermTasks.includes(task))};
  }
  return {miles:row.miles, months:row.months, page:row.printed_page, url:row.source_page_url, source:row.source_id,
    operations:sorted(row.normal_operation_ids),
    tasks:map('camry', row.normal_operation_ids).filter(task => !longTermTasks.includes(task)),
    conditional};
});
milestones.forEach((row, index) => assert.equal(row.miles, (index + 1) * 5000));
// Projection beyond the last printed milestone (research post_120k policy: continue ordinary recurring
// patterns as a planning projection). One-off printed operations are not projected.
const notProjected = ['T-PLUGS', 'T-TRANS-FLUID', ...toyota.explicit_long_term.map(row => row.operation_id)];
const cycleMiles = 60000;
const strip = ids => ids.filter(id => !notProjected.includes(id));
for (const row of milestones.filter(item => item.miles > cycleMiles)) {
  const earlier = milestones.find(item => item.miles === row.miles - cycleMiles);
  assert.deepEqual(strip(row.operations), strip(earlier.operations), `Projection cycle broken at ${row.miles}`);
  // otherOil: the 5,000-mi page omits the printed note; the p58 global override governs it at every milestone.
  for (const flag of Object.keys(row.conditional).filter(flag => flag !== 'otherOil'))
    assert.deepEqual(strip(row.conditional[flag].operations), strip(earlier.conditional[flag].operations), `Projection cycle broken at ${row.miles} ${flag}`);
}
const override = toyota.global_overrides.map(row => {
  assert.match(row.trigger, /0W-20/);
  return {flag:'otherOil', operations:sorted(row.operation_ids), tasks:map('camry', row.operation_ids), intervalMiles:row.interval_miles,
    intervalMonths:row.interval_months, source:row.source_id, page:row.printed_page, note:row.note};
});
const ongoing = toyota.ongoing_owner_maintenance;
assert.deepEqual(sorted(ongoing.operation_ids), sorted(checklist.toyota.ongoing_owner_care.operation_ids));
const ownerCare = vehicle => (groups, specific, sources) => Object.entries(groups).map(([task, ids]) => {
  const cadence = ids.map(id => specific[id]).filter(Boolean);
  return {task, operations:sorted(ids), cadence:cadence.length ? cadence.join(' ') : null, sources};
}).sort((a, b) => a.task.localeCompare(b.task));
const group = (vehicle, ids) => {
  const groups = {};
  for (const id of ids) { const task = map(vehicle, [id])[0]; if (task) (groups[task] ??= []).push(id); }
  return groups;
};
const toyotaCareSources = ongoing.source_ids.map(id => ({id, label:ongoing.source_pages}));
const camryOwnerCare = ownerCare('camry')(group('camry', ongoing.operation_ids), ongoing.operation_specific_cadence ?? {}, toyotaCareSources);
const coSatisfaction = [
  {task:'oil-filter', satisfies:'oil', basis:'docs/PLANNING-CONTRACTS.md §2 (oil and filter includes the oil change)'},
  {task:'brakes', satisfies:'brake-visual', basis:'docs/PLANNING-CONTRACTS.md §2 (measured inspection includes the visual inspection)'},
  ...toyota.co_satisfaction_rules.map(row => {
    const [task, satisfies] = ['T-HV-CLEAN', 'T-HV-INTAKE'].map(id => crosswalk.camry[id]);
    assert.deepEqual(sorted(row.operation_ids), ['T-HV-CLEAN', 'T-HV-INTAKE']);
    return {task, satisfies, basis:`${row.source_id} ${row.section}`, rule:row.rule};
  }),
];

// Honda
assert.deepEqual(honda.code_map, checklist.honda.code_map);
assert.deepEqual(honda.exceptions, checklist.honda.exceptions);
const codes = Object.fromEntries(Object.entries(honda.code_map).map(([code, ids]) => [code, {operations:ids.slice(),
  tasks:(tasks => tasks.includes('oil-filter') ? tasks.filter(task => task !== 'oil') : tasks)(map('crv', ids)), note:honda.code_notes[code]}]));
const exceptions = honda.exceptions.map(row => {
  const tasks = map('crv', row.operation_ids);
  const base = {operations:row.operation_ids, tasks, trigger:row.trigger, source:honda.source_id};
  if (row.months) return {...base, kind:'months-after-reset', months:row.months,
    resetCodes:Object.keys(honda.code_map).filter(code => row.operation_ids.some(id => honda.code_map[code].includes(id)))};
  const flag = hondaFlags[row.operation_ids[0]];
  if (flag) { assert.match(row.trigger, flag[1]); return {...base, kind:'condition-interval', flag:flag[0], miles:row.miles}; }
  if (row.miles) return {...base, kind:'fixed-miles', miles:row.miles};
  return {...base, kind:'unrepresented', reason:notRepresented.crv[row.operation_ids[0]]};
});
const hondaCare = {...honda.ongoing_tire_owner_checks, ...honda.ongoing_periodic_owner_checks,
  [honda.ongoing_oil_owner_check.operation_id]:honda.ongoing_oil_owner_check.cadence};
const crvOwnerCare = ownerCare('crv')(group('crv', Object.keys(hondaCare)), hondaCare, [{id:'H-OM'}]);

// Every research ID for each vehicle must be mapped or explicitly not represented.
const allIds = prefix => [...new Set([
  ...inventory.map(row => row.id), ...checklist.toyota.published_operation_ids, ...checklist.toyota.ongoing_owner_care.operation_ids,
  ...checklist.supporting_operations, ...checklist.honda.supporting_for_B, ...Object.keys(checklist.honda.ongoing_periodic_owner_checks),
  checklist.honda.ongoing_oil_owner_check.operation_id, ...Object.values(honda.code_map).flat(), ...honda.exceptions.flatMap(row => row.operation_ids),
  ...Object.keys(honda.ongoing_tire_owner_checks), ...toyota.milestones.flatMap(row => [...row.normal_operation_ids, ...Object.values(row.conditional_operations).flat()]),
  ...Object.keys(ongoing.operation_specific_cadence ?? {}),
])].filter(id => id.startsWith(prefix)).sort();
for (const [vehicle, prefix] of [['camry', 'T-'], ['crv', 'H-']]) {
  const ids = allIds(prefix);
  map(vehicle, ids);
  for (const id of [...Object.keys(crosswalk[vehicle]), ...Object.keys(notRepresented[vehicle])]) assert(ids.includes(id), `Stale mapping ${id}`);
  for (const id of Object.keys(crosswalk[vehicle])) assert(!notRepresented[vehicle][id], `Both mapped and not represented: ${id}`);
}
const listed = vehicle => Object.entries(notRepresented[vehicle]).map(([id, reason]) => ({id, title:inventoryById.get(id)?.title ?? null, reason}))
  .sort((a, b) => a.id.localeCompare(b.id));
const sortObject = object => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));

const output = {
  generator:'scripts/integrate-schedule.mjs',
  inputs:['maintenance/camry-hybrid-schedule.json', 'maintenance/crv-maintenance-minder.json', 'maintenance/definitive-checklist.json', 'maintenance/master-inventory.json'],
  coSatisfaction,
  camry:{
    researchVehicle:toyota.vehicle_id, basis:toyota.basis, conditionFlags:toyotaFlags,
    milestones, longTerm, longTermTasks,
    projection:{policy:toyota.post_120k.policy, lastPrinted:milestones.at(-1).miles, cycleMiles, notProjectedOperations:notProjected,
      notProjectedTasks:map('camry', notProjected)},
    globalOverrides:override,
    // Conditions shown as 'conditional' when unconfirmed. Hawaii/Puerto Rico is research-classified as not applicable to Indiana use.
    unconfirmedListed:['dust', 'heavy', 'cold', 'idle', 'otherOil'],
    unconfirmedHidden:{islands:inventoryById.get('T-ADDITIVE').scope_class},
    ownerCare:camryOwnerCare, ownerCareCadence:ongoing.cadence,
    crosswalk:sortObject(crosswalk.camry), notRepresented:listed('camry'), ...performers('camry'),
  },
  crv:{
    researchVehicle:honda.vehicle_id, source:honda.source_id, combinedCodeRule:honda.combined_code_rule,
    codes, exceptions, ownerCare:crvOwnerCare,
    crosswalk:sortObject(crosswalk.crv), notRepresented:listed('crv'), ...performers('crv'),
  },
};
const result = JSON.stringify(output, null, 2) + '\n';
const target = new URL('../src/content/schedule-rules.json', import.meta.url);
if (process.argv.includes('--check')) assert.equal(readFileSync(target, 'utf8'), result, 'Regenerate with node scripts/integrate-schedule.mjs');
else writeFileSync(target, result);
