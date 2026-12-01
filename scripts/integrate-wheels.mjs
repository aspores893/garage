import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = path => JSON.parse(readFileSync(new URL('../research/' + path + '.json', import.meta.url)));
const mechanics = path => read('automotive/' + path);
const photography = path => read('photography/' + path);
const inventory = mechanics('maintenance/master-inventory');
const checklist = mechanics('maintenance/definitive-checklist');
const specs = mechanics('specifications/specifications');
const criteria = mechanics('inspections/criteria');
const ledger = mechanics('coverage/verification-ledger').operations;
const sources = mechanics('sources/sources');
const sequence = photography('practical/recommended-primary-photographs');
const readiness = photography('practical/visual-readiness');
const references = photography('photo-references');
const ownerPhotos = photography('practical/prioritized-owner-photo-requests');
const workflow = mechanics('workflows/dependencies').find(row => row.workflow_id === 'WF-WHEEL');
const comparison = photography('comparison-groups').find(row => row.id === 'CG0001');

const requireRow = (rows, key, value) => {
  const matches = rows.filter(row => row[key] === value);
  assert.equal(matches.length, 1, `Expected one ${key} ${value}`);
  return matches[0];
};
const mappings = {rotate:'ROTATE', tires:'TREAD', pressure:'PRESSURE', tpms:'TPMS', support:'LIFT'};
const vehicles = {};
for (const [vehicle, folder, prefix] of [['camry','camry-hybrid','T'], ['crv','crv-awd','H']]) {
  const operations = {};
  for (const [catalogRole, suffix] of Object.entries(mappings)) {
    const operation = `${prefix}-${suffix}`;
    const row = requireRow(inventory, 'id', operation);
    assert(JSON.stringify(checklist).includes(JSON.stringify(operation)), operation);
    const procedure = mechanics(`procedures/${folder}/${operation}`);
    assert.equal(procedure.vehicle_id, folder);
    assert(row.procedure_ids.includes(procedure.id));
    assert.equal(ledger[operation].vehicle_id, folder);
    assert.equal(requireRow(criteria, 'id', procedure.inspection_criteria_id).operation_id, operation);
    const primary = requireRow(sequence, 'operation_id', operation);
    const visual = requireRow(readiness, 'operation_id', operation);
    assert.equal(primary.visual_readiness, visual.visual_readiness);
    for (const stage of primary.primary_stages) for (const id of stage.reference_ids) requireRow(references, 'id', id);
    const specification = procedure.specification_ids.map(id => {
      const {operation_id, name, value, unit, source_id, context} = requireRow(specs, 'id', id);
      assert.equal(operation_id, operation);
      requireRow(sources, 'id', source_id);
      return {id, name, value, unit, sourceId:source_id, context};
    });
    operations[catalogRole] = {operation, procedure:procedure.id, criteria:procedure.inspection_criteria_id,
      readiness:procedure.execution_readiness, limitation:procedure.unresolved, specification,
      sources:procedure.source_ids, preparation:procedure.preparation, stop:procedure.stop,
      manualSteps:procedure.prior_source_reviewed_steps, final:procedure.final_checks,
      visual:{readiness:primary.visual_readiness, gate:primary.execution_gate, stages:primary.primary_stages}};
  }
  assert.equal(operations.rotate.specification[0].unit, 'N·m');
  assert.equal(typeof operations.rotate.specification[0].value, 'number');
  const ownerManual = requireRow(sources, 'id', prefix + '-OM');
  const ownerConfirmation = ownerPhotos.filter(row => row.vehicle_id === folder &&
    [operations.support, operations.pressure].some(item=>row.photographic_requirement_id.startsWith(item.operation + '-')))
    .map(row=>row.photographic_requirement_id);
  vehicles[vehicle] = {operations, ownerManual:{id:ownerManual.id, url:ownerManual.url}, ownerConfirmation};
}
assert(workflow.vehicle_ids.length === 2 && comparison.applicable_vehicle_ids.length === 2);
const output = JSON.stringify({vehicles, workflow, comparison}, null, 2) + '\n';
const target = new URL('../src/content/wheel-research.json', import.meta.url);
if (process.argv.includes('--check')) assert.equal(readFileSync(target, 'utf8'), output, 'Regenerate wheel research with node scripts/integrate-wheels.mjs');
else writeFileSync(target, output);
