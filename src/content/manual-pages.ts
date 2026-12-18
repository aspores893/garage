// Manufacturer manual pages (UI overhaul §4.11). The PDFs and their rendered pages are cached locally for private use in
// gitignored public/guide/local-manuals/ and never committed. Citations use printed page numbers; pdf = printed + offset,
// each offset checked against the page text (tests/manual-pages.test.ts once the pages are rendered).
import type { VehicleId } from '../domain/model';

export type ManualDoc='camry-om'|'camry-guide'|'crv-om'|'crv-minder';
export const manualDocs:Record<ManualDoc,{vehicle:VehicleId;file:string;name:string;offset:number;
  /** Printed page ranges that are rendered. */ranges:[number,number][]}>={
  'camry-om':{vehicle:'camry',file:'OM06188U.pdf',name:'Owner’s Manual',offset:0,ranges:[[431,481],[555,565]]},
  'camry-guide':{vehicle:'camry',file:'T-MMS-21CamryHV.pdf',name:'Maintenance Guide',offset:2,ranges:[[1,65]]},
  'crv-om':{vehicle:'crv',file:'ATLA2121OM.pdf',name:'Owner’s Manual',offset:2,ranges:[[567,656]]},
  'crv-minder':{vehicle:'crv',file:'2021_CR-V_Maintenance_Minder_System.pdf',name:'Maintenance Minder',offset:0,ranges:[[1,5]]},
};
export type ManualCitation={doc:ManualDoc;page:number};
export const manualBase='/guide/local-manuals';
export const manualPageImage=({doc,page}:ManualCitation)=>`${manualBase}/pages/${doc}/${page}.webp`;
export const manualPdf=({doc,page}:ManualCitation)=>`${manualBase}/${manualDocs[doc].file}#page=${page+manualDocs[doc].offset}`;
export const rendered=({doc,page}:ManualCitation)=>manualDocs[doc].ranges.some(([from,to])=>page>=from&&page<=to);
export const owner=(vehicle:VehicleId):ManualDoc=>vehicle==='camry'?'camry-om':'crv-om';

/**
 * The first manual page a research section cites, e.g. "T-OM: pp438,447–448" → Camry owner's manual p. 438 and
 * "H-SPEC: printed pp584,655" → CR-V owner's manual p. 584. Service-information and offline registers have no page.
 */
export function sectionCitation(section:string):ManualCitation|null{
  const match=/^(T-OM|H-OM|H-SPEC|T-MG|H-MINDER):\s*(?:printed\s+)?pp?\s*(\d+)/.exec(section.trim());
  if(!match)return null;
  const doc:ManualDoc=match[1]==='T-OM'?'camry-om':match[1]==='T-MG'?'camry-guide':match[1]==='H-MINDER'?'crv-minder':'crv-om';
  const citation={doc,page:Number(match[2])};
  return rendered(citation)?citation:null;
}

/** A schedule or rule source (needs.ts SourceRef) as a manual page: T-GUIDE p. 49 → the Camry Maintenance Guide p. 49. */
export function sourceCitation(id:string,page:number|string|undefined):ManualCitation|null{
  const doc=({'T-GUIDE':'camry-guide','T-OM':'camry-om','H-OM':'crv-om','H-MM':'crv-minder'} as Record<string,ManualDoc>)[id];
  // The Minder booklet is cited as a whole; it opens at its first page.
  const number=typeof page==='number'?page:page===undefined&&doc==='crv-minder'?1:Number(/\d+/.exec(page??'')?.[0]);
  if(!doc||!Number.isFinite(number))return null;
  const citation={doc,page:number};
  return rendered(citation)?citation:null;
}
