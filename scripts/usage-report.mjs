// How the owner used the app, and where the signs of trouble are (src/domain/usage.ts). Only reads, from the running app.
//   source ~/.local/share/homebase-garage-tools/env.sh
//   node --import tsx scripts/usage-report.ts [--since 2026-12-24] [--visit <id>] [--url http://127.0.0.1:8030] [--events]
import {parseArgs} from 'node:util';
import usage from '../src/domain/usage.ts';

const {values}=parseArgs({options:{since:{type:'string'},visit:{type:'string'},url:{type:'string',default:'http://127.0.0.1:8030'},events:{type:'boolean',default:false}}});
const response=await fetch(`${values.url}/api/usage${values.since?`?since=${values.since}`:''}`);
if(!response.ok)throw new Error(`The app answered ${response.status}.`);
const {events}=await response.json();
// A visit's openings of the app, whole: what happened just before and after it belongs to the story.
const runs=new Set(events.filter(event=>event.data.session===values.visit).map(event=>event.run));
const shown=values.visit?events.filter(event=>runs.has(event.run)):events;
if(values.events)for(const {run,at,kind,label,data} of shown)console.log(run.slice(0,4),at.slice(5,19),kind,label,Object.keys(data).length?JSON.stringify(data):'');
else console.log(usage.usageReport(shown));
