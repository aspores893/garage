'use client';
// Screen and step transitions (UI overhaul Slice 10) as progressive enhancement: the View Transitions API where the
// browser has it, nothing otherwise. Steps slide (150 ms out, 210 ms in); screens fade; reduced motion crossfades
// (src/app/print.css). The top bar and the bottom slot carry their own transition names so they stay put.
import { flushSync } from 'react-dom';

type Direction='fade'|'forward'|'back';
export function withTransition(update:()=>void,direction:Direction='fade'){
  type Transition={ready:Promise<void>;finished:Promise<void>};
  const doc=typeof document==='undefined'?null:document as Document&{startViewTransition?:(callback:()=>void)=>Transition};
  if(!doc?.startViewTransition){update();return;}
  doc.documentElement.dataset.motion=direction;
  // A transition interrupted by the next tap is skipped; the update still runs, so the rejection needs no handling.
  const transition=doc.startViewTransition(()=>flushSync(update));
  transition.ready.catch(()=>{});
  transition.finished.catch(()=>{});
}
