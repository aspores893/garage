'use client';
// Records how the owner uses the app, to find where a job gives trouble (owner, 2026-12-24). Everything goes to this
// app's own server and nowhere else. Listeners on the page catch taps, videos, messages and leaving the app; screens and
// steps name themselves with usePlace. A failure here is always silent.
import {useEffect} from 'react';
import type {UsageEvent} from '../domain/usage';
import {readSetting,remember} from './storage';

/** Where the owner is. Steps give a session, their key, number and job; other screens only their name. */
export type Place={label:string;car:string;screen:string;session?:string;step?:string;job?:string;n?:number;of?:number};
declare global{interface Window{/** Set by the tests that check recording; other automated browsers aren't recorded. */__garageUsage?:boolean}}

const setting='garage.usage',store='garage.usage.';
export const usageOn=()=>readSetting(setting)!=='off';
const recording=()=>typeof window!=='undefined'&&(!navigator.webdriver||!!window.__garageUsage)&&usageOn();
export function setUsage(on:boolean){
  remember(setting,on?'on':'off');
  if(!on){queue=[];keep();}
  void replay(on);
}
/** The screen itself, for replays (replay.ts); loaded after the page so it never holds up opening the app. */
async function replay(on:boolean){
  try{const {startReplay,stopReplay}=await import('./replay');if(on&&recording())await startReplay(run||=crypto.randomUUID());else stopReplay();}catch{/* No replay this time. */}
}

let run='',seq=0,queue:UsageEvent[]=[],timer:ReturnType<typeof setTimeout>|undefined,sending=false;
const cut=(text:string)=>text.replace(/\s+/g,' ').trim().slice(0,100);

export function track(kind:UsageEvent['kind'],label='',data:UsageEvent['data']={}){
  if(!recording())return;
  run||=crypto.randomUUID();
  queue.push({run,seq:seq++,at:new Date().toISOString(),kind,label:cut(label),data});
  if(queue.length>1000)queue=queue.slice(-1000);
  timer??=setTimeout(()=>void send(),queue.length>50?0:8000);
}
/** What hasn't reached the server yet survives a closed tab or a garage without signal. */
function keep(){try{if(queue.length)localStorage.setItem(store+run,JSON.stringify(queue));else localStorage.removeItem(store+run);}catch{/* Kept in memory only. */}}
async function post(events:UsageEvent[]){
  // Not request(): that one first commits a change still in its Undo window.
  const response=await fetch('/api/usage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({events}),signal:AbortSignal.timeout(20_000)});
  await response.text();
  // Refused events would be refused again.
  return response.ok||response.status>=400&&response.status<500;
}
async function send(){
  clearTimeout(timer);timer=undefined;
  if(sending||!queue.length)return;
  sending=true;
  const batch=queue.slice(0,400);
  let sent=false;
  try{sent=await post(batch);}catch{/* Offline: tried again below. */}
  sending=false;
  if(sent){const done=new Set(batch);queue=queue.filter(event=>!done.has(event));}
  keep();
  if(queue.length)timer??=setTimeout(()=>void send(),sent?0:30_000);
}
/** Events an earlier opening of the app couldn't send. */
async function sendKept(){
  try{
    for(const key of Object.keys(localStorage).filter(name=>name.startsWith(store)&&name!==store+run)){
      const events=JSON.parse(localStorage.getItem(key)??'[]') as UsageEvent[];
      if(!events.length||await post(events.slice(-500)))localStorage.removeItem(key);
    }
  }catch{/* Next time. */}
}

let page:Place|null=null,detail:Place|null=null,shown='',settling=false;
let scrolled={top:0,from:0,down:true,turns:0,at:-1000};
function settle(){
  if(settling)return;
  settling=true;
  // After every effect of the same change has run, so a screen and its step count as one move.
  queueMicrotask(()=>{
    settling=false;
    const place=detail??page,key=JSON.stringify(place);
    if(!place||key===shown)return;
    if(scrolled.turns)track('scroll','',{turns:scrolled.turns});
    scrolled={...scrolled,top:window.scrollY,from:window.scrollY,down:true,turns:0};
    shown=key;
    const {label,...data}=place;
    track('place',label,JSON.parse(JSON.stringify(data)) as UsageEvent['data']);
  });
}
/** Names the screen being shown. A visit's step ('step') takes the place of the page it is on. */
export function usePlace(slot:'page'|'step',place:Place|null){
  const key=JSON.stringify(place);
  useEffect(()=>{
    const next=JSON.parse(key) as Place|null;
    if(slot==='page')page=next;else detail=next;
    settle();
    if(slot==='step')return ()=>{detail=null;settle();};
  },[slot,key]);
}

const controls='button,a[href],summary,label,select,video,[role=button],[role=tab],[role=checkbox],[role=radio],[role=switch],[role=menuitem],[role=option],[role=link],[role=slider]';
const typed='input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]),textarea,[contenteditable=true]';
const nameOf=(element:Element)=>element.getAttribute('aria-label')||(element as HTMLElement).innerText||element.querySelector('[aria-label]')?.getAttribute('aria-label')
  ||element.querySelector('img')?.alt||element.getAttribute('title')||element.tagName.toLowerCase();
const fieldName=(input:HTMLInputElement)=>input.getAttribute('aria-label')||input.labels?.[0]?.innerText||input.placeholder||input.name||'field';
/** A miss this close to a control was meant for it: about the width of a fingertip's edge. */
const nearby=24;
type Press={label:string;/** The control pressed; null when nothing there answers. */control:Element|null;data:UsageEvent['data']};
/** Whether it stays put while the page scrolls (the bars, a sheet). */
const pinned=(element:Element|null):boolean=>!!element&&(['fixed','sticky'].includes(getComputedStyle(element).position)||pinned(element.parentElement));
/** What was under the finger, where on the screen, and the edges of the control it hit or most likely meant. */
function pressed(target:Element,x:number,y:number):Press{
  const sheet=new URLSearchParams(window.location.search).get('sheet');
  const place:UsageEvent['data']={x:Math.round(x),y:Math.round(y),sy:Math.round(window.scrollY),vw:window.innerWidth,vh:window.innerHeight,...sheet&&{sheet},...pinned(target)&&{pin:true}};
  const edges=(element:Element)=>{const box=element.getBoundingClientRect();return {bx:Math.round(box.left),by:Math.round(box.top),bw:Math.round(box.width),bh:Math.round(box.height)};};
  const field=target.closest<HTMLInputElement>(typed),control=field??target.closest(controls)??(getComputedStyle(target).cursor==='pointer'?target:null);
  if(control)return {label:field?fieldName(field):nameOf(control),control,data:{...place,...edges(control)}};
  if(target.closest('.MuiBackdrop-root,.MuiDialog-container'))return {label:'Outside the sheet',control:target,data:place};
  const gap=(element:Element)=>{const box=element.getBoundingClientRect();
    return box.width&&box.height?Math.hypot(Math.max(box.left-x,0,x-box.right),Math.max(box.top-y,0,y-box.bottom)):Infinity;};
  // An open sheet covers the page, so only its own controls count.
  const layer=target.closest('[role=dialog],[role=menu]')??document;
  // A disabled button lets the tap through to what is behind it.
  const off=[...layer.querySelectorAll('button:disabled,[aria-disabled=true]')].find(element=>gap(element)===0);
  if(off)return {label:nameOf(off),control:null,data:{...place,...edges(off),why:'off'}};
  const label=nameOf(target),miss=(why:string,more:UsageEvent['data']={},name=label)=>({label:name,control:null,data:{...place,...more,why}});
  // Not a try at anything: closing the keyboard, or stopping a scroll.
  if(document.activeElement?.matches(typed))return miss('keyboard');
  if(performance.now()-scrolled.at<200)return miss('scroll');
  const [closest]=[...layer.querySelectorAll(controls)].map(element=>({element,gap:gap(element)})).filter(row=>row.gap<=nearby).sort((a,b)=>a.gap-b.gap);
  if(closest)return miss('near',{...edges(closest.element),gap:Math.round(closest.gap)},nameOf(closest.element));
  return label.length>100?miss('space',{},'Empty space'):miss('text');
}
const messages='[role=alert]';
const rest=30*60_000;

export function installUsage(){
  if(typeof window==='undefined')return;
  if(recording())void sendKept();
  const begin=setTimeout(()=>{if(recording())void replay(true);},300);
  const stop=new AbortController(),on={capture:true,passive:true,signal:stop.signal} as const;
  // Every tap, by pointer: Safari sends no click for a tap where nothing answers. The name is read before the tap changes it.
  let down:Press&{x:number;y:number;at:number;id:number}|null=null,waiting:{press:Press;timer:ReturnType<typeof setTimeout>}|null=null;
  document.addEventListener('pointerdown',event=>{
    down=recording()&&event.isPrimary&&event.target instanceof Element?{...pressed(event.target,event.clientX,event.clientY),x:event.clientX,y:event.clientY,at:event.timeStamp,id:event.pointerId}:null;
    if(down&&event.pointerType==='mouse')down.data.mouse=true;
  },on);
  // The page took the finger over for a scroll.
  document.addEventListener('pointercancel',()=>{down=null;},on);
  document.addEventListener('pointerup',event=>{
    const press=down;down=null;
    if(!press||press.id!==event.pointerId)return;
    const dx=Math.round(event.clientX-press.x),dy=Math.round(event.clientY-press.y),held=Math.round(event.timeStamp-press.at);
    if(Math.hypot(dx,dy)>30){track('swipe',press.label,{...press.data,dx,dy});return;}
    // A press counts once the browser calls it a click; without one the control never heard it.
    if(waiting)clearTimeout(waiting.timer);
    waiting={press,timer:setTimeout(()=>{waiting=null;track('miss',press.label,press.control?{...press.data,why:held>500?'held':'slip',held}:press.data);},600)};
  },on);
  document.addEventListener('click',event=>{
    if(!waiting)return;
    clearTimeout(waiting.timer);
    const {press}=waiting;waiting=null;
    // Phones move a tap that lands just beside a control onto it: that one worked.
    const reached=!press.control&&event.target instanceof Element&&event.target.closest(controls);
    if(press.control||press.data.why==='near'&&reached)track('tap',press.label,press.data);
    else track('miss',press.label,press.data);
  },on);
  // Fields: what was typed, how long it took and how much was erased. A search is its own kind.
  let field:{input:HTMLInputElement;at:number;edits:number;erased:number}|null=null;
  document.addEventListener('focusin',event=>{
    field=event.target instanceof Element&&event.target.matches(typed)?{input:event.target as HTMLInputElement,at:Date.now(),edits:0,erased:0}:null;
  },on);
  document.addEventListener('input',event=>{
    if(!field||event.target!==field.input)return;
    field.edits++;
    if((event as InputEvent).inputType?.startsWith('delete'))field.erased++;
  },on);
  document.addEventListener('focusout',()=>{
    const left=field;field=null;
    if(!left?.edits)return;
    const name=cut(fieldName(left.input)),search=/^(search|find)\b/i.test(name);
    if(search&&left.input.value.trim())track('search',left.input.value,{field:name});
    else track('field',name,{s:Math.round((Date.now()-left.at)/1000),erased:left.erased,text:left.input.value?.slice(0,160)??''});
  },on);
  // Videos. Media events don't bubble, but they can be caught on the way down.
  const seconds=(video:HTMLVideoElement)=>Math.round(video.currentTime*10)/10;
  const played=new WeakMap<HTMLVideoElement,number>();
  let jump:{from:number;timer:ReturnType<typeof setTimeout>}|null=null;
  const media=(type:string,act:(video:HTMLVideoElement)=>void)=>document.addEventListener(type,event=>{if(event.target instanceof HTMLVideoElement)act(event.target);},on);
  const file=(video:HTMLVideoElement)=>({file:decodeURIComponent(video.currentSrc.split('/').at(-1)??'').slice(0,100)});
  media('play',video=>track('play','',{at:seconds(video),...file(video)}));
  media('pause',video=>track('pause','',{at:seconds(video)}));
  media('timeupdate',video=>{if(!video.seeking)played.set(video,seconds(video));});
  media('loadstart',video=>{played.delete(video);});
  media('seeked',video=>{
    // Dragging the bar seeks many times; one jump is kept, from where it started.
    const from=jump?.from??played.get(video);
    if(jump)clearTimeout(jump.timer);
    jump=from===undefined?null:{from,timer:setTimeout(()=>{jump=null;track('seek','',{from,to:seconds(video)});},700)};
  });
  // Leaving the app and coming back. The phone may close it while away, so everything goes out first.
  let left=0;
  const back=()=>{
    if(!left)return;
    const gone=Date.now()-left;left=0;
    track('return','',{s:Math.round(gone/1000)});
    // A phone can keep the app open for days: after a long break it counts as opened again.
    if(gone>rest&&recording()){run=crypto.randomUUID();seq=0;shown='';settle();void replay(true);}
    void send();
  };
  const away=()=>{
    if(left||!recording())return;
    left=Date.now();track('away');keep();
    try{navigator.sendBeacon('/api/usage',new Blob([JSON.stringify({events:queue.slice(-200)})],{type:'application/json'}));}catch{/* Kept for next time. */}
  };
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='hidden'){away();return;}
    back();
  },on);
  window.addEventListener('pagehide',away,on);
  window.addEventListener('pageshow',event=>{if(event.persisted)back();},on);
  window.addEventListener('online',()=>void send(),on);
  // Hunting: each change of direction after a good stretch the other way.
  window.addEventListener('scroll',()=>{
    const top=window.scrollY,down=top>scrolled.top;
    if(top===scrolled.top)return;
    scrolled.at=performance.now();
    if(down!==scrolled.down){if(Math.abs(scrolled.top-scrolled.from)>200)scrolled.turns++;scrolled.from=scrolled.top;scrolled.down=down;}
    scrolled.top=top;
  },{passive:true,signal:stop.signal});
  // Messages the app shows, and crashes.
  const watch=new MutationObserver(changes=>{
    for(const {addedNodes} of changes)for(const node of addedNodes){
      if(!(node instanceof HTMLElement))continue;
      for(const alert of node.matches(messages)?[node]:node.querySelectorAll<HTMLElement>(messages)){
        const text=alert.innerText||alert.textContent||'';
        if(text.trim())track('message',text,{tone:/color(Error|Warning|Success|Info)/.exec(alert.className)?.[1].toLowerCase()??'note'});
      }
    }
  });
  watch.observe(document.body,{childList:true,subtree:true});
  window.addEventListener('error',event=>{if(event.message)track('error',event.message);},{signal:stop.signal});
  window.addEventListener('unhandledrejection',event=>track('error',event.reason instanceof Error?event.reason.message:'Unhandled rejection'),{signal:stop.signal});
  return ()=>{clearTimeout(begin);stop.abort();watch.disconnect();};
}
