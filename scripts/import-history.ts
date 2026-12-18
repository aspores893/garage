// Import external service history (docs/PLANNING-CONTRACTS.md §5). Explicit command only:
//   node --import tsx scripts/import-history.ts <file> --database-url <url> [--dry-run]
// --database-url is required (no environment fallback), so nothing is imported implicitly.
import {readFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {buildImportPlan} from '../src/domain/history-import';
import {localDate} from '../src/domain/model';
import type {ImportLine,ImportReport} from '../src/server/history-import';

const usage='Usage: node --import tsx scripts/import-history.ts <file> --database-url <url> [--dry-run]';
const {values,positionals}=parseArgs({allowPositionals:true,options:{'database-url':{type:'string'},'dry-run':{type:'boolean',default:false}}});
const file=positionals[0];
const url=values['database-url'];
if(positionals.length!==1||!url){
  console.error(usage);
  process.exit(2);
}
process.env.DATABASE_URL=url;
// A closed pipe (for example `| head`) only truncates the printed report; the import has already been committed.
process.stdout.on('error',cause=>{
  if((cause as NodeJS.ErrnoException).code!=='EPIPE')throw cause;
});

async function main(){
  const plan=buildImportPlan(JSON.parse(await readFile(file,'utf8')),{today:localDate()});
  if(plan.errors.length){
    console.error('Not imported. The history file has errors:');
    for(const error of plan.errors)console.error('  '+error);
    process.exitCode=1;
    return;
  }
  const {db}=await import('../src/server/db');
  const {runImport}=await import('../src/server/history-import');
  try{
    print(await runImport(plan,{dryRun:values['dry-run']}));
  }finally{
    await db().$client.end();
  }
}
main().catch(cause=>{
  console.error(cause instanceof Error?cause.message:cause);
  process.exitCode=1;
});

function print(report:ImportReport){
  const row=(item:ImportLine)=>`  ${item.date}  ${item.vehicle.padEnd(5)}  ${item.provider}${item.miles===null?'':`  ${item.miles.toLocaleString('en-US')} mi`}${item.detail?`\n      ${item.detail}`:''}`;
  const section=(title:string,items:ImportLine[])=>{
    console.log(`${title}: ${items.length}`);
    for(const item of items)console.log(row(item));
  };
  console.log(report.dryRun?`Dry run of ${report.sourceId}; nothing was saved.`:`Imported ${report.sourceId}.`);
  section('Service records created',report.created);
  section('Service records unchanged',report.unchanged);
  section('Changed in source, not applied',report.changedInSource);
  section('Possible duplicates, skipped',report.duplicates);
  section('Odometer readings skipped',report.readingsSkipped);
  section('Administrative records created',report.administrative.created);
  section('Administrative records unchanged',report.administrative.unchanged);
}
