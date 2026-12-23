// The picture of a job in lists (owner, 2026-12-22: "maybe we could make SVGs for them instead?"): one drawn set, so rows
// tell apart at a glance in light and dark. Real photos stay where they teach: guide steps, wheel parts, tools and products.
// 48-unit grid, one line weight, one accent. A fluid keeps its own color.
import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import type { VehicleId } from '../domain/model';

const soft='var(--icon-soft)',tile='var(--icon-tile)',paper='var(--icon-paper)';
const amber='#f2b233',pink='#ef5da8',blue='#3f8fe0',red='#e0524d',gold='#d9a441',straw='#e9c46a';

const gearPath=(cx:number,cy:number,r:number,teeth:number,tall=3)=>'M'+Array.from({length:teeth},(_,at)=>{
  const angle=at/teeth*Math.PI*2,half=Math.PI/teeth;
  return ([[r,-half*.95],[r+tall,-half*.5],[r+tall,half*.5],[r,half*.95]] as const)
    .map(([radius,turn])=>`${(cx+radius*Math.cos(angle+turn)).toFixed(2)} ${(cy+radius*Math.sin(angle+turn)).toFixed(2)}`).join('L');
}).join('L')+'Z';
const spokes=(r1:number,r2:number)=>Array.from({length:5},(_,at)=>{
  const angle=at/5*Math.PI*2-Math.PI/2;
  return `M${(24+r1*Math.cos(angle)).toFixed(1)} ${(24+r1*Math.sin(angle)).toFixed(1)}L${(24+r2*Math.cos(angle)).toFixed(1)} ${(24+r2*Math.sin(angle)).toFixed(1)}`;
}).join('');

/** A drop of the job's fluid over the part's lower right, with a gap around it. */
const dropPath='M36 22c3.5 5 6.500 8.500 6.500 12.500a6.500 6.500 0 0 1-13 0C29.500 30.500 32.500 27 36 22Z';
const drop=(color:string)=><><path d={dropPath} fill={tile} stroke={tile} strokeWidth={7}/><path d={dropPath} fill={color}/></>;
const wheel=(r:number)=><><circle cx="24" cy="24" r={r} fill={soft}/><circle cx="24" cy="24" r="2.6"/><path d={spokes(3.2,r-.5)}/></>;
const rotor=<><circle cx="22" cy="25" r="16" fill={soft}/><circle cx="22" cy="25" r="6" fill={tile}/><circle cx="22" cy="25" r="1.2"/>
  <path d="M29.500 8.500c6 1.500 11.500 7 12.500 14.500l-1 7.500h-7c.5-7-2.500-12-8-14.500Z" fill={tile}/></>;
const tank=(color:string,extra?:ReactNode)=><><path d="M9 26h30v10a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4Z" fill={color} stroke="none"/>
  <path d="M18 10h12v6H18ZM20 16v2h-7a4 4 0 0 0-4 4v14a4 4 0 0 0 4 4h22a4 4 0 0 0 4-4V22a4 4 0 0 0-4-4h-7v-2"/>{extra??<path d="M33 24h6M33 32h6"/>}</>;
const gear=<><path d={gearPath(20,20,10.5,9)}/><circle cx="20" cy="20" r="4"/></>;
const battery=<><rect x="6" y="15" width="36" height="24" rx="3" fill={soft}/><path d="M11 15v-5h7v5M30 15v-5h7v5M12 26h7M29.500 26h7M33 22.500v7"/></>;
const airFilter=<><rect x="6" y="11" width="36" height="26" rx="3.500" fill={paper}/><path d="M13.500 17v14M20.500 17v14M27.500 17v14M34.500 17v14"/></>;
const cabinFilter=<><rect x="6" y="7" width="36" height="19" rx="3.500" fill={paper}/><path d="M13.500 12v9M20.500 12v9M27.500 12v9M34.500 12v9M13 32v9m-3.500-3.500L13 41l3.500-3.500M24 32v9m-3.500-3.500L24 41l3.500-3.500M35 32v9m-3.500-3.500L35 41l3.500-3.500"/></>;
const pads=<><path d="M5 20c11-10 27-10 38 0l-4 15c-9-6-21-6-30 0Z" fill={soft}/><path d="M9 26c9-6.500 21-6.500 30 0M24 21.500V31"/></>;
const hybridIntake=<><rect x="6" y="8" width="36" height="32" rx="5"/><path d="M12.500 16h10M12.500 24h7M12.500 32h10"/><path d="m33 13-7.500 12H31l-2 10 8-13h-5.500Z" fill={amber}/></>;

const icons:Record<string,ReactNode>={
  oil:<><path d="M12 28h24v11a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3Z" fill={amber} stroke="none"/>
    <path d="M17 12h8V7h-8ZM17 12c0 4-5 5-5 10v17a3 3 0 0 0 3 3h18a3 3 0 0 0 3-3V19c0-4-2-7-6-7H17ZM29 18c2 0 2.500 1.500 2.500 3v5"/></>,
  rotate:<>{wheel(10.5)}<path d="M7 18.500A18 18 0 0 1 38 12.500M39 5v8h-8M41 29.500A18 18 0 0 1 10 35.500M9 43v-8h8"/></>,
  tires:<><circle cx="24" cy="24" r="18"/>{wheel(11)}</>,
  'brake-visual':rotor,brakes:rotor,'pads-front':pads,'pads-rear':pads,'pads-replace':pads,
  'brake-fluid':<><g transform="translate(-1.500 -3.500) scale(.88)" strokeWidth={2.75}>{rotor}</g>{drop(straw)}</>,
  hoses:<><path d="M14 13c0 15 20 7 20 22" strokeWidth={9}/><path d="M14 13c0 15 20 7 20 22" stroke={soft} strokeWidth={4.4} strokeLinecap="butt"/>
    <path d="M9 5h10v8H9ZM29 35h10v8H29Z" fill={tile}/></>,
  transaxle:<>{gear}{drop(red)}</>,cvt:<>{gear}{drop(red)}</>,
  'trans-leak':<><path d={gearPath(24,17.5,9.5,9)}/><circle cx="24" cy="17.500" r="3.500"/>
    {[13,24,35].map((x,at)=><path key={x} transform={`translate(${x} ${at===1?39:35.5})`} d="M0-4.500C2-1.700 3.300 0 3.300 1.800a3.300 3.300 0 0 1-6.600 0C-3.300 0-2-1.700 0-4.500Z" fill={red}/>)}</>,
  // The housing between its two axle tubes, the drive shaft in from the front.
  diff:<><path d="M12 13H4v8h8M30 13h14v8H30M17.500 8V2h7v6"/><circle cx="21" cy="17" r="10" fill={soft}/><circle cx="21" cy="17" r="3.800" fill={tile}/>{drop(gold)}</>,
  'awd-check':<><path d="M11 35h7M30 35h7M24 28.500V8M18.500 8h11M20.500 15h7"/><circle cx="24" cy="35" r="6.500" fill={soft}/>
    <rect x="4" y="26" width="7" height="18" rx="2.500"/><rect x="37" y="26" width="7" height="18" rx="2.500"/></>,
  'engine-coolant':tank(pink),'coolant-drain-fill':tank(blue),inverter:tank(pink,<path d="m26 21-6.500 9.500H24l-2 7 7-9.500h-4.500Z" fill={tile}/>),
  'cool-inspect':<><path d="M20 12V6h8v6"/><rect x="6" y="12" width="36" height="28" rx="3.500" fill={soft}/><path d="M6 19h36M6 33h36M13.500 19v14M20.500 19v14M27.500 19v14M34.500 19v14"/></>,
  'engine-filter':airFilter,'air-check':airFilter,'cabin-filter':cabinFilter,'cabin-check':cabinFilter,
  battery,'battery-replace':battery,'hv-inspect':hybridIntake,'hv-clean':hybridIntake,
  fluids:<><circle cx="14" cy="11" r="5" fill={amber}/><path d="M17.500 14.500 38 35l3 6-6-3-20.500-20.500M29 31l4-4M33 35l4-4"/></>,
  plugs:<><path d="M20 5h8v9h-8Z"/><path d="M18 14h12v6H18Z" fill={soft}/><path d="M15 20h18v6H15ZM19 26v10h10V26M19 31h10M24 36v3M29 36v6h-5"/></>,
  belt:<><path d="M10.1 20.7L29.7 8.2A8 8 0 0 1 39.9 20.4L24.1 37.5A11 11 0 1 1 10.1 20.7Z" fill={soft}/><circle cx="16" cy="30" r="6" fill={tile}/><circle cx="16" cy="30" r="1.200"/><circle cx="34" cy="15" r="3.500" fill={tile}/></>,
  wipers:<><path d="M10 10h28a2 2 0 0 1 2 1.500L45 33H3L8 11.500A2 2 0 0 1 10 10Z" fill={soft}/><path d="M12 29 31 16M32 41 21.500 22.500"/><circle cx="32" cy="41" r="2.200" fill={tile}/></>,
  lights:<><path d="M24 10c10 0 18 6 18 14s-8 14-18 14c-3-4-4-9-4-14s1-10 4-14Z" fill={amber}/><path d="m5 12 9 2.500M4 20.500h9.500M4 28h9.500M5 36l9-2.500"/></>,
  steering:<><circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="5.500" fill={soft}/><path d="M6.500 20.500 19 22M41.500 20.500 29 22M24 29.500V42"/></>,
  suspension:<><path d="M24 4.500V10M14 10h20L14 16.500 34 23 14 29.500h20M20 29.500v7M28 29.500v7"/><circle cx="24" cy="39.500" r="4.500" fill={soft}/></>,
  ball:<><path d="M24 5v13M20 8.500h8M20 13h8M16.500 27l4-9h7l4 9"/><path d="M12 27h24v4a12 11 0 0 1-24 0Z" fill={soft}/></>,
  cv:<><path d="M3 24h9M41 24h4"/><path d="m12 20 4-5 3 3 3-6 3 3 3-6v30l-3-6-3 3-3-6-3 3-4-5Z" fill={soft}/><path d="M28 9h10a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H28"/></>,
  exhaust:<><path d="M3 24h7M35 24h3c3.500 0 3 5 7 5M16 16v-6M29 16v-6M13 10h6M26 10h6"/><rect x="10" y="16" width="25" height="16" rx="6" fill={soft}/></>,
  fuel:<><path d="M9 42V10a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v32M5.500 42h27M29 24h2.500a3 3 0 0 1 3 3v7a3.500 3.500 0 0 0 7 0V18L35 11.500"/><rect x="14" y="12" width="10" height="9" rx="1.500" fill={soft}/></>,
  'fuel-toyota':<><path d="M20 17v-6h8v6M17 8h14"/><rect x="4" y="17" width="40" height="22" rx="6" fill={soft}/><path d="M14.500 17v22M33.500 17v22"/></>,
  underbody:<><path d="M4 27v-6l7-2 6-9h14l8 9 5 2v6Z" fill={soft}/><circle cx="13.500" cy="27" r="4.500" fill={tile}/><circle cx="34.500" cy="27" r="4.500" fill={tile}/><path d="M24 44v-9m-4.500 4.500L24 35l4.500 4.500"/></>,
  floor:<><path d="M13 6h22a3 3 0 0 1 3 2.500L41 37a4 4 0 0 1-4 5H11a4 4 0 0 1-4-5l3-28.500A3 3 0 0 1 13 6Z" fill={soft}/><path d="M17 15h14M16 23h16M15 31h18"/></>,
  valves:<><path d="M24 4.500V32M17 9h14L17 15h14L17 21h14"/><path d="M11 42c8-1 11-5 13-12 2 7 5 11 13 12Z" fill={soft}/></>,
  'idle-check':<><path d="M9.500 38a19 19 0 1 1 29 0Z" fill={soft}/><path d="M24 29.500 32 19M11 27h3M34 27h3M24 12.500v3"/><circle cx="24" cy="29.500" r="2.500" fill={tile}/></>,
  reset:<><path d="M39.500 15.500A18 18 0 1 0 42 24M40.500 7v8.500H32"/><path d="M31 18.500a6.500 6.500 0 0 0-8.500 8l-6 6 3 3 6-6a6.500 6.500 0 0 0 8-8.500l-3.700 3.700-2.500-2.500Z" fill={amber}/></>,
};
icons['oil-filter']=icons.oil;
/** Several checks together, the owner's own work, and anything without a drawing. */
const clipboard=<><path d="M12 9h24a3 3 0 0 1 3 3v27a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3Z"/><path d="M18 5h12v8H18Z" fill={soft}/><path d="m15 22 2.500 2.500L22 20M26 22.500h7M15 32l2.500 2.500L22 30M26 32.500h7"/></>;

export const hasJobIcon=(task:string)=>task in icons;
export function JobIcon({task,vehicle,radius=11}:{task?:string|null;vehicle:VehicleId;radius?:number}){
  // Honda's coolant is blue, Toyota's pink; both cars' records can carry this task.
  const icon=vehicle==='crv'&&task==='engine-coolant'?icons['coolant-drain-fill']:task?icons[task]:undefined;
  return <DrawnIcon radius={radius}>{icon??clipboard}</DrawnIcon>;
}
/** The tile every drawn icon sits on, jobs and tools alike. */
export function DrawnIcon({radius=11,children}:{radius?:number;children:ReactNode}){
  return <Box component="svg" viewBox="-7 -7 62 62" aria-hidden focusable="false" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"
    sx={theme=>({display:'block',width:'100%',aspectRatio:'1',borderRadius:`${radius}px`,bgcolor:tile,
      color:'#1f4f86','--icon-tile':'#e3eefb','--icon-soft':'#b9d4f1','--icon-paper':'#f3dd8c',
      ...theme.applyStyles('dark',{color:'#cfe3fb','--icon-tile':'#243d59','--icon-soft':'#3f6892','--icon-paper':'#8a7430'})})}>{children}</Box>;
}
