import assert from 'node:assert/strict';
import { existsSync,readFileSync } from 'node:fs';
import test from 'node:test';
import { manualDocs,owner,rendered,sectionCitation,type ManualDoc } from '../src/content/manual-pages';
import { catalog } from '../src/content/catalog';
import { fieldGuide } from '../src/content/field-guide';
import guided from '../src/content/guided-research.json';

test('research sections resolve to the cited printed page',()=>{
  assert.deepEqual(sectionCitation('T-OM: pp438,447–448'),{doc:'camry-om',page:438});
  assert.deepEqual(sectionCitation('H-SPEC: printed pp584,655'),{doc:'crv-om',page:584});
  assert.deepEqual(sectionCitation('H-OM: printed p651'),{doc:'crv-om',page:651});
  assert.equal(sectionCitation('T-OM'),null);
  assert.equal(sectionCitation('T-COOL: Engine coolant replacement, GTY773739'),null);
});

test('every owner manual citation lands on a rendered page',()=>{
  const sections=[...JSON.stringify(guided).matchAll(/"section":"([^"]*)"/g)].map(match=>match[1]);
  for(const vehicle of ['camry','crv'] as const)for(const procedure of Object.values(catalog[vehicle])){
    for(const spec of procedure.specs)sections.push(spec.section);
    const page=fieldGuide(vehicle,procedure).page;
    if(page)assert(rendered({doc:owner(vehicle),page}),`${vehicle} ${procedure.id} p${page} is not rendered`);
  }
  for(const section of sections)if(/^(T-OM|H-OM|H-SPEC):\s*(printed\s+)?pp?\d/.test(section))
    assert(sectionCitation(section),`${section} has no rendered page`);
});

// Runs once the pages are rendered (node scripts/render-manual-pages.mjs). Each printed page shows its own number, so a
// wrong offset fails here.
test('rendered page text carries its printed page number',{skip:!existsSync('public/guide/local-manuals/pages/camry-om/text.json')},()=>{
  for(const doc of ['camry-om','crv-om','camry-guide'] as ManualDoc[]){
    const text:Record<string,string>=JSON.parse(readFileSync(`public/guide/local-manuals/pages/${doc}/text.json`,'utf8'));
    const pages=Object.keys(text);
    const numbered=pages.filter(page=>new RegExp(`(^|\\D)${page}(\\D|$)`).test(text[page]));
    assert(numbered.length>=pages.length*.9,`${doc}: only ${numbered.length} of ${pages.length} pages show their number`);
    assert.equal(pages.length,manualDocs[doc].ranges.reduce((sum,[from,to])=>sum+to-from+1,0));
  }
  const camry=JSON.parse(readFileSync('public/guide/local-manuals/pages/camry-om/text.json','utf8'));
  assert.match(camry['444'],/engine oil/i);
  const crv=JSON.parse(readFileSync('public/guide/local-manuals/pages/crv-om/text.json','utf8'));
  assert.match(crv['580'],/Changing the Engine Oil/);
});
