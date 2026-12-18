// Development-only tap-to-paint probe (UI overhaul Slice 0). Open the app with ?probe=1: each tap logs the time from
// pointerdown to the first frame painted after its click handlers ran, and window.__garageProbe keeps the samples.
export type ProbeSample={target:string;ms:number};
declare global{interface Window{__garageProbe?:ProbeSample[]}}

export function installProbe(){
  if(process.env.NODE_ENV==='production'||typeof window==='undefined')return;
  if(new URLSearchParams(window.location.search).get('probe')!=='1'||window.__garageProbe)return;
  const samples:ProbeSample[]=window.__garageProbe=[];
  let start=0;
  window.addEventListener('pointerdown',()=>{start=performance.now();},{capture:true});
  window.addEventListener('click',event=>{
    const began=start||performance.now();start=0;
    const element=(event.target as Element|null)?.closest('button,a,[role="button"],[role="tab"],label,input');
    const target=(element?.getAttribute('aria-label')||element?.textContent||element?.tagName||'?').trim().slice(0,40);
    // The second frame after the click is the first one painted with the handler's state changes.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const ms=Math.round(performance.now()-began);samples.push({target,ms});console.info(`[probe] ${ms} ms  ${target}`);
    }));
  },{capture:false});
}
