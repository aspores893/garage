'use client';
// Every soft change in the app (UI overhaul Slice 10; owner, 2026-12-23: "good software has soft transitions where it
// isn't pertinent to have an instant one"). Screens fade, steps slide, and a change within a screen (a tab, a filter, a
// row that goes) crossfades in place, through the View Transitions API where the browser has it. Timing and reduced
// motion are in src/app/print.css. The top bar and the bottom slot carry their own transition names, so they stay put.
// Typing, ticks and readings answer at once.
import { createElement,useState,type ReactNode } from 'react';
import { flushSync } from 'react-dom';

type Direction='fade'|'forward'|'back'|'swap';
/** `then` runs right after the update (a scroll to the top), so the old screen never jumps before it fades. */
export function withTransition(update:()=>void,direction:Direction='fade',then?:()=>void){
  type Transition={ready:Promise<void>;finished:Promise<void>};
  const doc=typeof document==='undefined'?null:document as Document&{startViewTransition?:(callback:()=>void|Promise<void>)=>Transition};
  if(!doc?.startViewTransition){update();then?.();return;}
  doc.documentElement.dataset.motion=direction;
  // A transition interrupted by the next tap is skipped; the update still runs, so the rejection needs no handling.
  const transition=doc.startViewTransition(()=>{
    flushSync(update);then?.();
    // Changes to cached data reach the page a task later; the new picture waits for them.
    if(direction==='swap')return new Promise<void>(resolve=>setTimeout(resolve,0));
  });
  transition.ready.catch(()=>{});
  transition.finished.catch(()=>{});
}
export const toTop=()=>window.scrollTo({top:0});
export const smoothScroll=():ScrollBehavior=>window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';

/** For something that appears by itself: fades in once, when it mounts. */
export const appear={animation:'garage-fade-in 200ms cubic-bezier(.23,1,.32,1)'} as const;

/** For content that replaces its loading outline: `appear` when it had to load, nothing when it was already there. */
export const useArrival=(loading:boolean)=>{const [late]=useState(loading);return late?appear:undefined;};

/**
 * Keeps a sheet's or dialog's last content while it closes, so it never empties on its way out. Goes inside the dialog.
 * The content takes no taps once it is closing: a double tap must not press a second choice ("Skip job") on its way out.
 */
export function Held({open,children}:{open:boolean;children:ReactNode}){
  const [kept,setKept]=useState(children);
  if(open&&kept!==children)setKept(children);
  return createElement('div',{inert:!open,'data-closing':open?undefined:'',style:{display:'contents'}},open?children:kept);
}

/** A picture that had to load fades in; one already on the device shows at once. */
export function installImageFade(){
  performance.setResourceTimingBufferSize?.(2000);
  const loaded=(event:Event)=>{
    const image=event.target;
    if(!(image instanceof HTMLImageElement)||!image.animate)return;
    const entry=performance.getEntriesByName(image.currentSrc).at(-1) as PerformanceResourceTiming|undefined;
    if(!entry||entry.duration<80||performance.now()-entry.responseEnd>400)return;
    image.animate([{opacity:0,offset:0}],{duration:200,easing:'cubic-bezier(.23,1,.32,1)'});
  };
  document.addEventListener('load',loaded,true);
  return ()=>document.removeEventListener('load',loaded,true);
}
