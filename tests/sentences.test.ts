// Paragraph instructions show as numbered steps (owner, 2026-12-21); the split must never break inside a sentence.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog } from '../src/content/catalog';
import { sentences } from '../src/domain/sentences';

test('a paragraph splits at full stops, never inside numbers or abbreviations',()=>{
  assert.deepEqual(sentences('Tighten to 30 ft-lbs (40 N·m). Check the 0.5 mm gap, approx. even. Done.'),
    ['Tighten to 30 ft-lbs (40 N·m).','Check the 0.5 mm gap, approx. even.','Done.']);
  assert.deepEqual(sentences('One sentence only.'),['One sentence only.']);
});

test('every guide paragraph splits into whole sentences',()=>{
  for(const vid of ['camry','crv'] as const)for(const procedure of Object.values(catalog[vid]))for(const step of procedure.steps)
    for(const paragraph of step.instruction.split('\n\n')){
      const parts=sentences(paragraph);
      assert.equal(parts.join(' ').replace(/\s+/g,' '),paragraph.trim().replace(/\s+/g,' '),`${vid} ${procedure.id}/${step.id} keeps every word`);
      for(const part of parts)assert.match(part,/^[A-Z0-9“"(]/,`${vid} ${procedure.id}/${step.id}: «${part}» starts a sentence`);
    }
});
