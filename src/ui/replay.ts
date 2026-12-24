'use client';
// Records the screen for replays (owner, 2026-12-24: "replays like mouseflow") with rrweb: the page and every change to it,
// not a video. Typing shows as it happens (owner: "show typing its me"). Parts go to this app's own server.
import type {Replayer} from 'rrweb';

/** One rrweb event: the whole page, or a change to it. */
export type ReplayEvent=Exclude<ConstructorParameters<typeof Replayer>[0][number],string>;
type Part={run:string;part:number;body:ArrayBuffer|null;events:ReplayEvent[]};
let stop:(()=>void)|undefined,run='',part=0,events:ReplayEvent[]=[],waiting:Part[]=[],sending=false,timer:ReturnType<typeof setInterval>|undefined;

const zip=(rows:ReplayEvent[])=>new Response(new Blob([JSON.stringify(rows)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
function cut(){
  if(events.length)waiting.push({run,part:part++,body:null,events});
  events=[];
  // Half an hour of changes without a connection; the next full picture (below) lets the replay pick up again.
  if(waiting.length>1800)waiting=waiting.slice(-1800);
  void send();
}
async function send(){
  if(sending)return;
  sending=true;
  try{
    while(waiting.length){
      const next=waiting[0];
      next.body??=await zip(next.events);
      // keepalive only while leaving: a browser refuses more than about 64 KB of it at once, and counts a request until its answer is read.
      const response=await fetch(`/api/usage/replay/${next.run}/${next.part}`,{method:'POST',headers:{'Content-Type':'application/gzip'},body:next.body,
        signal:AbortSignal.timeout(20_000),keepalive:document.visibilityState==='hidden'&&next.body.byteLength<50_000});
      await response.text();
      if(!response.ok&&response.status>=500)break;
      waiting=waiting.filter(row=>row!==next);
    }
  }catch{/* Offline: the next part tries again. */}
  sending=false;
}
/** Leaving: there may be no time to compress, so the last seconds go as they are. A beacon carries about 64 KB. */
const hidden=()=>{
  if(document.visibilityState!=='hidden'||!events.length)return;
  const body=new Blob([JSON.stringify(events)],{type:'application/json'});
  if(body.size<60_000&&navigator.sendBeacon(`/api/usage/replay/${run}/${part}`,body)){part++;events=[];}
  else cut();
};

export async function startReplay(id:string){
  if(typeof CompressionStream==='undefined')return;
  if(stop){if(run===id)return;cut();end();}
  const {record}=await import('rrweb');
  if(stop)return;
  if(run!==id){run=id;part=0;}
  stop=record<ReplayEvent>({
    emit:event=>{events.push(event);},
    maskAllInputs:false,slimDOMOptions:'all',
    // Taps and scrolls are what matters; a finger's path and a video's every tick are not.
    sampling:{mousemove:100,scroll:200,media:1000,input:'all'},
    checkoutEveryNms:600_000,
  });
  // Every second, because only a little can still be sent once the app is left: three seconds of busy screens were too much
  // for a beacon and were lost. Nothing is sent while nothing changes.
  timer=setInterval(cut,1000);
  document.addEventListener('visibilitychange',hidden);
}
function end(){
  stop?.();stop=undefined;events=[];
  clearInterval(timer);
  document.removeEventListener('visibilitychange',hidden);
}
export function stopReplay(){end();waiting=[];}
