'use client';
import { useCallback,useEffect,useRef,useState } from 'react';
import { toTop,withTransition } from './motion';
import { vehicleId,type VehicleId } from '../domain/model';
import type { Intent,Screen } from './dashboard';
import type { Seed } from './journey';

// URL state and Back (UI overhaul §4.1, §5). The URL carries ?car=&view=&session=&visit=&job=&sheet=, so a reload
// restores the place and the phone's Back gesture walks back through screens. A plan seed is too large for the URL and
// rides in history.state with the entry. Next.js keeps its own keys in history.state when these call pushState.
export type Nav={car:VehicleId;screen:Screen;session:string|null;visit:string|null;job:Intent;seed:{value:Seed;version:number}|null;
  /** Bumped when a tab is chosen again, so that screen returns to its start. */stamp:number};
type Entry={garageSeed?:Nav['seed'];garageStamp?:number;garageDepth?:number;garageSheet?:string};

const screens:readonly Screen[]=['Garage','Service','History','Library','Inventory','Usage','Settings'];
const fallback:Nav={car:'camry',screen:'Garage',session:null,visit:null,job:'schedule',seed:null,stamp:0};
const uuid=/^[0-9a-f-]{36}$/i;

export function parseNav(search:string,state:Entry|null,car:VehicleId=fallback.car):Nav{
  const query=new URLSearchParams(search);
  const view=query.get('view');
  const job=query.get('job');
  const id=(key:string)=>{const value=query.get(key);return value&&uuid.test(value)?value:null;};
  return {
    car:vehicleId.safeParse(query.get('car')).data??car,
    screen:screens.find(name=>name.toLowerCase()===view)??'Garage',
    session:id('session'),visit:id('visit'),
    job:job&&/^[a-z][a-z0-9:-]{0,80}$/.test(job)?job as Intent:'schedule',
    seed:state?.garageSeed??null,stamp:state?.garageStamp??0,
  };
}
export function navSearch(nav:Nav,sheet?:string|null){
  const query=new URLSearchParams({car:nav.car});
  if(nav.screen!=='Garage')query.set('view',nav.screen.toLowerCase());
  if(nav.session)query.set('session',nav.session);
  if(nav.visit)query.set('visit',nav.visit);
  if(nav.job!=='schedule')query.set('job',nav.job);
  if(sheet)query.set('sheet',sheet);
  return '?'+query.toString();
}
const current=()=>(typeof window==='undefined'?null:window.history.state) as Entry|null;
const depth=()=>current()?.garageDepth??0;

/** Push (or replace) one entry. An open sheet's entry is replaced, so Back never lands on a closed sheet. */
export function writeNav(nav:Nav,replace=false){
  const top=current();
  const swap=replace||!!top?.garageSheet;
  const entry:Entry={garageSeed:nav.seed,garageStamp:nav.stamp,garageDepth:swap?top?.garageDepth??0:depth()+1};
  window.history[swap?'replaceState':'pushState'](entry,'',navSearch(nav)+window.location.hash);
}
/** Whether Back stays inside the app (an entry this tab pushed lies behind the current one). */
export const canGoBack=()=>depth()>0;

export function useNav(remembered:()=>VehicleId|null){
  const [nav,setNav]=useState<Nav>(fallback);
  const [ready,setReady]=useState(false);
  const latest=useRef(nav);
  const apply=useCallback((next:Nav)=>{latest.current=next;setNav(next);},[]);
  useEffect(()=>{
    // The URL is read after the first render, which matches the server render.
    // Back between screens fades; a sheet closing does not animate the page.
    const read=()=>{const next=parseNav(window.location.search,current(),remembered()??fallback.car);
      const screenChange=next.screen!==latest.current.screen||next.session!==latest.current.session||next.visit!==latest.current.visit;
      if(screenChange)withTransition(()=>apply(next));else apply(next);};
    queueMicrotask(()=>{
      const initial=parseNav(window.location.search,current(),remembered()??fallback.car);
      // A sheet does not survive a reload; drop its marker and keep the place.
      window.history.replaceState({...current(),garageSheet:undefined},'',navSearch(initial)+window.location.hash);
      apply(initial);setReady(true);
    });
    window.addEventListener('popstate',read);
    return ()=>window.removeEventListener('popstate',read);
  },[remembered,apply]);
  const navigate=useCallback((patch:Partial<Nav>,options:{replace?:boolean;/** Start the next screen at its top. */top?:boolean}={})=>{
    const next={...latest.current,...patch};
    writeNav(next,options.replace);withTransition(()=>apply(next),'fade',options.top?toTop:undefined);
  },[apply]);
  /** Leave a task page: Back if this tab came from inside the app, otherwise replace the entry with the fallback. */
  const leave=useCallback((patch:Partial<Nav>)=>{
    if(canGoBack()&&!current()?.garageSheet)window.history.back();
    else navigate(patch,{replace:true});
  },[navigate]);
  return {nav,ready,navigate,leave};
}

/** Sheets push their own entry; Back pops it and closes the sheet. */
export function pushSheet(name:string,id:string){
  const top=current();
  window.history.pushState({...top,garageSheet:id,garageDepth:depth()+1},'',sheetSearch(name));
}
function sheetSearch(name:string){const query=new URLSearchParams(window.location.search);query.set('sheet',name);return '?'+query.toString()+window.location.hash;}
export const sheetOnTop=(id:string)=>current()?.garageSheet===id;
