'use client';
import { createContext,useCallback,useContext,useEffect,useRef,useState,type CSSProperties,type PointerEvent,type ReactNode,type Ref } from 'react';
import { Box,Button,IconButton,Snackbar,SnackbarContent } from '@mui/material';
import { Close } from '@mui/icons-material';
import { setBeforeWrite } from './api';
import { withTransition } from './motion';

// One snackbar host above the bottom slot (UI overhaul §5). useUndo().run applies a change locally at once, offers
// Undo for 8 s, then commits. A failed commit reverts and shows the server's message. Closing the tab before the
// commit leaves the stored data as it was, which is the safe failure. Like other phone apps, a swipe down or sideways
// (or ×) dismisses it at once; dismissing an Undo commits the change now.
// A closed note keeps its text while it fades.
type Note={key:number;text:string;open:boolean;undo?:()=>void};
const closed=(note:Note|null)=>note&&{...note,open:false};
const undoClosed=(note:Note|null)=>note?.undo?closed(note):note;
type Undoable={label:string;apply:()=>void;commit:()=>Promise<unknown>;revert:()=>void};
// flush() commits a change still waiting out its Undo window and resolves once it is saved, so a write that depends on
// it (a new job right after "Job canceled") never races the server.
const Context=createContext<{show:(text:string)=>void;run:(change:Undoable)=>void;flush:()=>Promise<void>}|null>(null);
export const undoWindow=8000;

export function SnackbarHost({children,offset='calc(72px + env(safe-area-inset-bottom, 0px))'}:{children:ReactNode;offset?:string}){
  const [note,setNote]=useState<Note|null>(null);
  const pending=useRef<{timer:ReturnType<typeof setTimeout>;commit:()=>void}|null>(null);
  const saving=useRef<Promise<void>>(Promise.resolve());
  const settle=useCallback(()=>{const open=pending.current;pending.current=null;if(open){clearTimeout(open.timer);open.commit();}},[]);
  useEffect(()=>settle,[settle]);
  const show=useCallback((text:string)=>setNote({key:Date.now(),text,open:true}),[]);
  const run=useCallback(({label,apply,commit,revert}:Undoable)=>{
    settle();
    withTransition(apply,'swap');
    const finish=()=>{saving.current=commit().then(()=>{},(error:unknown)=>{revert();show(error instanceof Error?error.message:'Could not save');});};
    const timer=setTimeout(()=>{pending.current=null;finish();setNote(undoClosed);},undoWindow);
    pending.current={timer,commit:finish};
    setNote({key:Date.now(),text:label,open:true,undo:()=>{clearTimeout(timer);pending.current=null;withTransition(revert,'swap');setNote(closed);}});
  },[settle,show]);
  const dismiss=useCallback(()=>{settle();setNote(closed);},[settle]);
  const flush=useCallback(()=>{if(pending.current)setNote(undoClosed);settle();return saving.current;},[settle]);
  useEffect(()=>{setBeforeWrite(flush);return ()=>setBeforeWrite(null);},[flush]);
  return <Context.Provider value={{show,run,flush}}>
    {children}
    <Snackbar key={note?.key} open={!!note?.open} autoHideDuration={note?.undo?undoWindow:5000}
      onClose={(_event,reason)=>{if(reason!=='clickaway')setNote(closed);}}
      anchorOrigin={{vertical:'bottom',horizontal:'center'}} sx={{bottom:{xs:offset,md:24},left:{md:'calc(50% + var(--garage-rail, 0px) / 2)'},...!note?.open&&{pointerEvents:'none'}}}>
      <Swipe onDismiss={dismiss}>
        <SnackbarContent message={note?.text} sx={{flexWrap:'nowrap'}} action={<>
          {note?.undo&&<Button color="inherit" onClick={note.open?note.undo:undefined}>Undo</Button>}
          <IconButton color="inherit" aria-label="Dismiss" onClick={dismiss} sx={{ml:.5}}><Close fontSize="small"/></IconButton>
        </>}/>
      </Swipe>
    </Snackbar>
  </Context.Provider>;
}
/** Follows the finger; past a short distance down or sideways it dismisses, otherwise it springs back. */
// The Snackbar's transition passes a ref and its own style (its grow animation) to this outer box; the drag moves the
// inner one, so the two transforms never fight.
function Swipe({onDismiss,children,ref,...transition}:{onDismiss:()=>void;children:ReactNode;ref?:Ref<HTMLDivElement>;style?:CSSProperties}){
  const start=useRef<{x:number;y:number;id:number}|null>(null);
  const [offset,setOffset]=useState({x:0,y:0});
  const [dragging,setDragging]=useState(false);
  const end=(event:PointerEvent)=>{
    if(!start.current||start.current.id!==event.pointerId)return;
    start.current=null;setDragging(false);
    if(offset.y>40||Math.abs(offset.x)>90){onDismiss();return;}
    setOffset({x:0,y:0});
  };
  return <Box ref={ref} {...transition}><Box sx={{touchAction:'none',transform:`translate(${offset.x}px,${offset.y}px)`,opacity:1-Math.min(.6,Math.max(offset.y/120,Math.abs(offset.x)/240)),
    transition:dragging?'none':'transform .2s, opacity .2s'}}
    onPointerDown={event=>{start.current={x:event.clientX,y:event.clientY,id:event.pointerId};}}
    onPointerMove={event=>{const from=start.current;if(!from||from.id!==event.pointerId)return;
      const x=event.clientX-from.x,y=Math.max(0,event.clientY-from.y);
      if(Math.abs(x)>6||y>6){if(!(event.target as Element).hasPointerCapture?.(event.pointerId))(event.currentTarget as Element).setPointerCapture(event.pointerId);setDragging(true);setOffset({x,y});}}}
    onPointerUp={end} onPointerCancel={end}>{children}</Box></Box>;
}
export function useUndo(){
  const context=useContext(Context);
  if(!context)throw new Error('useUndo needs SnackbarHost');
  return context;
}
