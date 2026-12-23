'use client';
import { createContext,useContext,useEffect,useLayoutEffect,useRef,useState,type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Box } from '@mui/material';

// One bottom slot (UI overhaul §4.1): a single fixed, safe-area-aware container holds whichever bar the route needs, so
// two bars can never stack. A page claims it with useBottomBar; otherwise the slot shows its default (the tabs).
// The slot's height is published as --garage-slot so the page can pad its end once.
const Slot=createContext<{claim:(owner:symbol,bar:ReactNode)=>void;release:(owner:symbol)=>void}|null>(null);
const useIsoLayoutEffect=typeof window==='undefined'?useEffect:useLayoutEffect;

export function BottomSlot({fallback,rail=false,children}:{fallback:ReactNode;/** The side menu shows on wide screens: the bar and messages center on the page beside it. */rail?:boolean;children:ReactNode}){
  const [bar,setBar]=useState<{owner:symbol;node:ReactNode}|null>(null);
  const ref=useRef<HTMLDivElement>(null);
  const [api]=useState(()=>({
    claim:(owner:symbol,node:ReactNode)=>setBar({owner,node}),
    release:(owner:symbol)=>setBar(current=>current?.owner===owner?null:current),
  }));
  const shown=bar?bar.node:fallback;
  useIsoLayoutEffect(()=>{
    const element=ref.current;
    const publish=()=>document.documentElement.style.setProperty('--garage-slot',`${element?.offsetHeight??0}px`);
    publish();
    if(!element||typeof ResizeObserver==='undefined')return;
    const observer=new ResizeObserver(publish);observer.observe(element);
    return ()=>observer.disconnect();
  },[shown]);
  useIsoLayoutEffect(()=>{document.documentElement.style.setProperty('--garage-rail',rail?'216px':'0px');},[rail]);
  return <Slot.Provider value={api}>
    {children}
    <Box ref={ref} sx={{position:'fixed',left:{xs:0,md:rail?216:0},right:0,bottom:0,zIndex:20,viewTransitionName:'garage-bottom',pb:shown?'env(safe-area-inset-bottom, 0px)':0,bgcolor:shown?'background.paper':undefined}}>{shown}</Box>
  </Slot.Provider>;
}
/** Put this page's action bar in the bottom slot while it is mounted. */
export function useBottomBar(bar:ReactNode|null){
  const slot=useContext(Slot);
  const [owner]=useState(()=>Symbol('bar'));
  useIsoLayoutEffect(()=>{if(slot&&bar)slot.claim(owner,bar);else slot?.release(owner);});
  useEffect(()=>()=>slot?.release(owner),[slot,owner]);
}

/** A page's action bar, rendered into the bottom slot. Usable below early returns because it is a component. */
export function SlotBar({children,joined=false}:{children:ReactNode;joined?:boolean}){
  useBottomBar(<Box sx={{borderTop:1,borderColor:'divider',px:2,pt:joined?1.25:1.5,pb:1.5}}>
    <Box sx={{maxWidth:760,mx:'auto'}}>{children}</Box></Box>);
  return null;
}

// Page chrome (UI overhaul §4.1). Primary pages show the tabs; task pages a back bar and no tabs; focus mode (an active
// session) no global chrome at all. The shell sets a default per route and a page may claim its own with useChrome.
export type Chrome={kind:'primary'|'task'|'focus';title?:string;subtitle?:string;back?:()=>void;
  /** Show the car switch chip in the task bar (History, Settings; UI council M7). Fallback chrome only. */
  carSwitch?:boolean;
  openSteps?:()=>void;stepsOpen?:boolean;carPhase?:'before'|'raised'|'after';
  /** The visit's car states in order and the current one (a visit can raise the car twice). */
  carPhases?:{runs:('before'|'raised'|'after')[];at:number};
  /** Focus mode leads with Close (saves and leaves) instead of Back. */lead?:'back'|'close';
  /** "6 of 16" beside the title, and the thin progress line under the bar (0–1). */counter?:string;progress?:number;stepCount?:number};
const ChromeContext=createContext<{claim:(owner:symbol,chrome:Chrome)=>void;release:(owner:symbol)=>void}|null>(null);

/** Holds the claimed chrome. `page` keeps its identity across chrome changes, so claiming never re-renders the page. */
export function ChromeHost({fallback,page,render}:{fallback:Chrome;page:ReactNode;render:(chrome:Chrome,page:ReactNode)=>ReactNode}){
  const [claimed,setClaimed]=useState<{owner:symbol;chrome:Chrome}|null>(null);
  const [api]=useState(()=>({
    claim:(owner:symbol,chrome:Chrome)=>setClaimed({owner,chrome}),
    release:(owner:symbol)=>setClaimed(current=>current?.owner===owner?null:current),
  }));
  const [target,setTarget]=useState<HTMLElement|null>(null);
  return <ChromeContext.Provider value={api}><ActionsTarget.Provider value={setTarget}><ActionsElement.Provider value={target}>
    {render(claimed?.chrome??fallback,page)}
  </ActionsElement.Provider></ActionsTarget.Provider></ChromeContext.Provider>;
}
// A page's top-bar actions (search, overflow) render into the bar through a portal, so they keep the page's state.
const ActionsTarget=createContext<((element:HTMLElement|null)=>void)|null>(null);
const ActionsElement=createContext<HTMLElement|null>(null);
/** Where the top bar shows page actions. */
export function ChromeActionsSlot(){
  const set=useContext(ActionsTarget);
  return <Box ref={set} sx={{display:'flex',alignItems:'center',gap:.25,flexShrink:0,'&:empty':{display:'none'}}}/>;
}
/** Icon buttons for the top bar's right side while this page is mounted. */
export function ChromeActions({children}:{children:ReactNode}){
  const element=useContext(ActionsElement);
  return element?createPortal(children,element):null;
}
/** Claim the page chrome while mounted. Pass null to leave the shell's default. */
export function useChrome(chrome:Chrome|null){
  const api=useContext(ChromeContext);
  const [owner]=useState(()=>Symbol('chrome'));
  const back=useRef(chrome?.back);
  const openSteps=useRef(chrome?.openSteps);
  useIsoLayoutEffect(()=>{back.current=chrome?.back;openSteps.current=chrome?.openSteps;});
  const kind=chrome?.kind, title=chrome?.title, subtitle=chrome?.subtitle, hasBack=!!chrome?.back, lead=chrome?.lead, counter=chrome?.counter, progress=chrome?.progress,stepCount=chrome?.stepCount;
  const hasSteps=!!chrome?.openSteps, stepsOpen=chrome?.stepsOpen, carPhase=chrome?.carPhase, carPhases=chrome?.carPhases;
  const phasesKey=carPhases&&`${carPhases.runs.join(',')}|${carPhases.at}`;
  useIsoLayoutEffect(()=>{
    if(!api)return;
    if(kind)api.claim(owner,{kind,title,subtitle,lead,counter,progress,stepCount,stepsOpen,carPhase,carPhases,
      back:hasBack?()=>back.current?.():undefined,openSteps:hasSteps?()=>openSteps.current?.():undefined});
    else api.release(owner);
  },[api,owner,kind,title,subtitle,hasBack,lead,counter,progress,stepCount,hasSteps,stepsOpen,carPhase,phasesKey]);
  useEffect(()=>()=>api?.release(owner),[api,owner]);
}
