import { writeFile } from 'node:fs/promises';
import { sample } from '../tests/sample';
import { renderReport } from '../src/server/report';

async function main(){
  const fixture=sample();
  const bytes=await renderReport({...fixture,id:'HG-SAMPLE',revision:1,photos:[],costs:true,detailed:false,sample:true});
  await writeFile('evidence/sample-multipoint-inspection.pdf',bytes);
}
void main();
