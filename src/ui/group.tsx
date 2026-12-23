'use client';
import { useState,type ReactNode } from 'react';
import { Box,Stack,Typography } from '@mui/material';
import { Check,ConstructionOutlined,PriorityHigh } from '@mui/icons-material';
import parts from '../content/part-thumbs.json';
import type { VehicleId } from '../domain/model';
import { JobIcon } from './job-icons';

// Grouped lists (design study, 2026-12-22): rows of one kind share a white card on the grey page. Each row leads with a
// picture in a fixed slot and its line starts at the text, so names line up down the page.

/** The card a group of rows sits in. In a sheet (already white) it has no fill of its own. */
export const cardSx={bgcolor:'var(--group-bg, var(--mui-palette-background-paper))',borderRadius:'20px',overflow:'hidden'} as const;
/** A row's line, from the text's edge to the card's; the last row has none. */
export const rowLine=(inset:number|string=16)=>({position:'relative','&:not(:last-child)::after':{content:'""',position:'absolute',
  left:typeof inset==='number'?`${inset}px`:inset,right:0,bottom:0,height:'1px',bgcolor:'divider',pointerEvents:'none'}} as const);
/** Text edge of a row led by a 48 px picture: 16 + 48 + 12. */
export const thumbInset=76;

/** The one heading for a part of a page, with at most one action at its right. */
export function SectionHead({children,action,first}:{children:ReactNode;action?:ReactNode;/** Leads the page. */first?:boolean}){
  return <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} sx={{mt:first?.5:3,mb:1,px:.5}}>
    <Typography component="h2" sx={{fontSize:20,fontWeight:700,letterSpacing:'-.015em',lineHeight:1.25}}>{children}</Typography>
    {/* The button is taller than the heading but takes no extra height, so every heading sits at the same distance. */}
    {action&&<Box sx={{flex:'none',height:25,display:'flex',alignItems:'center',mr:-1}}>{action}</Box>}
  </Stack>;
}
export function Group({title,action,first,label,list,children}:{title?:ReactNode;action?:ReactNode;first?:boolean;label?:string;/** Rows are list items. */list?:boolean;children:ReactNode}){
  return <Box component="section" aria-label={label??(typeof title==='string'?title:undefined)}>
    {title&&<SectionHead action={action} first={first}>{title}</SectionHead>}
    <Box component={list?'ul':'div'} sx={{...cardSx,m:0,p:0,listStyle:'none'}}>{children}</Box>
  </Box>;
}

/** A wheel-area part's square photo (scripts/build-part-thumbs.mjs), so a row shows what to look for. */
const partThumb=(part:string)=>part in parts?`/guide/local-guided/jobs/parts-${part}.webp`:undefined;
/** What leads a row: a job's drawn icon, or a wheel part's photo. */
export function JobThumb({vehicle,task,part,size=48,badge}:{vehicle:VehicleId;part?:string;task?:string|null;size?:number;/** How the job ended, on the picture's corner. */badge?:'done'|'due'}){
  const [failed,setFailed]=useState(false);
  const photo=part&&!failed?partThumb(part):undefined;
  const Mark=badge==='due'?PriorityHigh:Check;
  return <Box aria-hidden sx={{position:'relative',flex:'none',width:size,height:size}}>
    {photo?<Box component="img" src={photo} alt="" loading="lazy" onError={()=>setFailed(true)}
      sx={{display:'block',width:'100%',height:'100%',objectFit:'cover',borderRadius:'11px',bgcolor:'action.hover'}}/>
      :part?<Box sx={{width:'100%',height:'100%',borderRadius:'11px',display:'grid',placeItems:'center',bgcolor:'action.hover',color:'text.secondary'}}><ConstructionOutlined sx={{fontSize:22}}/></Box>
      :<JobIcon vehicle={vehicle} task={task} radius={Math.round(size*.23)}/>}
    {badge&&<Box sx={{position:'absolute',right:-5,bottom:-5,width:21,height:21,borderRadius:'50%',display:'grid',placeItems:'center',border:2,borderColor:'background.paper',
      bgcolor:badge==='due'?'warning.main':'primary.main',color:'background.paper'}}><Mark sx={{fontSize:13,stroke:'currentColor',strokeWidth:1.5}}/></Box>}
  </Box>;
}
