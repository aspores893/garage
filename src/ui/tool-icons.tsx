// A tool without a photo gets a drawing in the job icons' style (owner, 2026-12-23), so a missing tool shows what to look
// for. The owner's own photo or the product's photo always comes first. tests/tool-names.test.ts fails for a tool without one.
import type { ReactNode } from 'react';
import { DrawnIcon } from './job-icons';

const soft='var(--icon-soft)',tile='var(--icon-tile)',paper='var(--icon-paper)';
const amber='#f2b233',pink='#ef5da8',blue='#3f8fe0',red='#e0524d',straw='#e9c46a';

const turned=(children:ReactNode,angle=45)=><g transform={`rotate(${angle} 24 24)`}>{children}</g>;
/** A tube: its outline, then its filling. */
const tube=(d:string,color:string,width=6.4)=><><path d={d} strokeWidth={width} strokeLinecap="butt"/><path d={d} stroke={color} strokeWidth={width-4.2} strokeLinecap="butt"/></>;
const drop=(x:number,y:number,color:string)=><path transform={`translate(${x} ${y})`} d="M0-5C2.400-1.800 3.800 0 3.800 2a3.800 3.800 0 0 1-7.600 0C-3.800 0-2.400-1.800 0-5Z" fill={color}/>;

/** A socket standing up, its hex opening on top. */
const socket=(color=soft)=><><path d="M9 14v20c0 4 6.700 7 15 7s15-3 15-7V14Z" fill={color}/><ellipse cx="24" cy="14" rx="15" ry="7.500" fill={tile}/>
  <path d="M15.500 14l4.200-3.800h8.600l4.200 3.800-4.200 3.800h-8.600ZM9 27c0 4 6.700 7 15 7s15-3 15-7"/></>;
/** A bit held in a socket, tip down; the tip tells them apart. */
const bitSocket=(tip:ReactNode)=><><path d="M13 3h22v18H13Z" fill={soft}/><path d="M13 9h22M20 9v12M28 9v12"/><path d="M17 21h14v5H17Z" fill={tile}/>{tip}</>;
const ratchet=<>{turned(<><path d="M20 17h8v26a4 4 0 0 1-8 0Z" fill={soft}/><path d="M20 30h8"/><circle cx="24" cy="10" r="9" fill={soft}/><path d="M20.500 6.500h7v7h-7Z" fill={tile}/></>)}</>;
const ratchetAndSocket=<><g transform="translate(-3 1)">{ratchet}</g><path d="M4 7h14v13H4Z" fill={amber}/><path d="M4 12h14M9 12v8M14 12v8"/></>;
const wrench=(ends:ReactNode)=>turned(<><path d="M10 20h28v8H10Z" fill={soft}/>{ends}</>,-45);
const ring=(x:number,r:number)=><><circle cx={x} cy="24" r={r} fill={soft}/><path transform={`translate(${x} 24) scale(${r/9.4})`} d="M0-4.600 4-2.300v4.600L0 4.600-4 2.300v-4.600Z" fill={tile}/></>;
const jaw=(flip:boolean)=><path transform={flip?'translate(48 0) scale(-1 1)':undefined} d="M-3.500 18.500 4 21v6l-7.500 2.500C-1 33 3 34 6.500 33S13 29 13 24s-3-8-6.500-9-7.500 0-10 3.500Z" fill={soft}/>;
const screwdriver=(tip:ReactNode)=>turned(<><path d="M18 6a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v13a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3Z" fill={amber}/><path d="M24 7v9"/>{tip}</>);
const phillips=screwdriver(<><path d="M22 22h4v16l-2 7-2-7Z" fill={soft}/><path d="M24 36v7"/></>);
const flatBlade=screwdriver(<path d="M22 22h4v13l2.500 4v6h-9v-6l2.500-4Z" fill={soft}/>);
const plierHandles=<><path d="M21 22C13 28 12 35 13 44M27 22c8 6 9 13 8 22" stroke="currentColor" strokeWidth={7}/><path d="M21 22C13 28 12 35 13 44M27 22c8 6 9 13 8 22" stroke={red} strokeWidth={2.8}/></>;
const pliers=(jaws:ReactNode)=><>{plierHandles}{jaws}<circle cx="24" cy="21" r="2.200" fill={tile}/></>;
const funnel=<><path d="M5 9h38L28 27v15l-8-3V27Z" fill={amber}/><path d="M5 9h38"/><ellipse cx="24" cy="9" rx="19" ry="4.500" fill={tile}/></>;
const bottleAndHose=(color:string)=><><path d="M6 20a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4Z" fill={tile}/><path d="M6 31h24v9a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4Z" fill={color}/>
  <path d="M12 10h12v6H12Z" fill={soft}/>{tube('M18 36V8a5 5 0 0 1 5-5h11a6 6 0 0 1 6 6v17',tile)}</>;
const drainHose=<>{tube('M10 3v22a7 7 0 0 0 14 0v-5a7 7 0 0 1 14 0v10',soft,11.5)}{drop(38,39,pink)}</>;
const pump=<>{tube('M30 14h6a6 6 0 0 1 6 6v18',tile)}<path d="M7 24a3 3 0 0 1 3-3h20a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3Z" fill={tile}/><path d="M7 32h26v9a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3Z" fill={red}/>
  <path d="M15 10h16v11H15Z" fill={soft}/><path d="M20 10V4M12 4h16M20 21v18"/></>;
const rag=<><path d="M6 12c6-4 11 2 18-1s12-3 18 0l-2 27c-6-3-10 3-17 1s-10 2-15-1Z" fill={soft}/><path d="M14 18c4 5 3 10 1 15M25 17c-2 6 2 10 0 16M34 18c-3 5 0 9-2 13"/></>;

const icons:Record<string,ReactNode>={
  'Flashlight':turned(<><path d="M18 19h12v23a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3Z" fill={soft}/><path d="M14 8h20v5l-4 6H18l-4-6Z" fill={soft}/><path d="M24 26v6"/><path d="M15 3l-2-4M24 2v-5M33 3l2-4" stroke={amber} strokeWidth={3.2}/></>),
  'Phillips screwdriver':phillips,'Flat-blade screwdriver':flatBlade,
  // The cap wrench, its drive hole on top, over the filter housing.
  'Filter wrench':<><path d="M13 24h22v17a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3Z" fill={amber}/><path d="M5 11v13c0 4 8.500 7.500 19 7.500S43 28 43 24V11Z" fill={soft}/><path d="M11 18v10M19 19.500v11.500M29 19.500v11.500M37 18v10"/><ellipse cx="24" cy="11" rx="19" ry="7.500" fill={tile}/><path d="m24 7.500 5.500 3.500-5.500 3.500-5.500-3.500Z" fill={soft}/></>,
  'Under-cover fastener tools':<>{turned(<><path d="M19 24h10v18a5 5 0 0 1-10 0Z" fill={amber}/><path d="M22 24V11l-4-9c3 1 4.500 2.500 6 6 1.500-3.500 3-5 6-6l-4 9v13Z" fill={soft}/></>,-45)}<path d="M29 32h14v4H29Z" fill={tile}/><path d="M33 36h6v7l-3 2-3-2Z" fill={tile}/></>,
  'Floor jack':<><path d="M4 32 30 27h13v8H4Z" fill={red}/><path d="M33 27 14 17"/><path d="M33 27 14 17" strokeWidth={7}/><path d="M33 27 14 17" stroke={soft} strokeWidth={2.800}/><path d="M7 12h14v5H7Z" fill={soft}/><path d="M38 27 45 3"/><circle cx="10" cy="37" r="4.500" fill={tile}/><circle cx="37" cy="37" r="4.500" fill={tile}/></>,
  'Jack stands':<><path d="M20 20h8l11 23h-7L24 26l-8 17H9Z" fill={red}/><path d="M13 36h22"/><path d="M21 9h6v15h-6Z" fill={soft}/><path d="M14 4c2 4 5 5 10 5s8-1 10-5v5c-2 3-5 4-10 4s-8-1-10-4Z" fill={soft}/></>,
  'Wheel chocks':<><path d="M4 40h22C24 32 20 24 14 16L4 33Z" fill={amber}/><path d="M10 34h7"/><path d="M45 8A20 20 0 0 0 26 38.500c1.500.900 3.500 1.500 6 1.500h13" fill={soft}/><path d="M45 19a10 10 0 0 0-8 11"/></>,
  'Torque wrench':<>{turned(<><path d="M20.500 16h7v28a3.500 3.500 0 0 1-7 0Z" fill={soft}/><path d="M19 33h10v10a5 5 0 0 1-10 0Z" fill={amber}/><circle cx="24" cy="8" r="8.500" fill={soft}/><path d="M21 5h6v6h-6Z" fill={tile}/></>)}<path d="M6 8a22 22 0 0 0-3 14M3 22l-3.500-4M3 22l4.500-3"/></>,
  'Wheel nut socket':<>{socket()}<path d="M9 21c0 4 6.700 7 15 7s15-3 15-7v6c0 4-6.700 7-15 7S9 31 9 27Z" fill={blue}/></>,
  'Tire pressure gauge':<><path d="M20 35h8v9h-8Z" fill={soft}/><circle cx="24" cy="20" r="16.500" fill={soft}/><circle cx="24" cy="20" r="11.500" fill={tile}/><path d="M24 21l5-6M15.500 23h1.500M24 11.500V13M32.500 23H31"/><path d="M24 21l5-6" stroke={red}/><circle cx="24" cy="21" r="1.300"/></>,
  'Diagnostic scan tool':<><path d="M8 8a4 4 0 0 1 4-4h18a4 4 0 0 1 4 4v27a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4Z" fill={soft}/><path d="M13 9h16v13H13Z" fill={tile}/><path d="M15.500 16h2.500l2-3.500 2.500 6L24 16h2.500"/><path d="M14.500 28h2M20 28h2M25.500 28h2M14.500 33h2M20 33h2M25.500 33h2"/><path d="M21 39v2a4 4 0 0 0 4 4h11a4 4 0 0 0 4-4v-8"/><path d="M35.500 25h9l-1.500 8h-6Z" fill={amber}/></>,
  'Tread-depth gauge':<><path d="M6 30h12v12H6ZM30 30h12v12H30Z" fill={soft}/><path d="M3 42h42"/><path d="M19 4h10v21H19Z" fill={tile}/><path d="M19 9h4M19 14h4M19 19h4"/><path d="M11 25h26v5H11Z" fill={paper}/><path d="M24 31v10" stroke={amber} strokeWidth={3.4}/></>,
  'Brake pad gauge':<><g transform="rotate(-38 24 38)"><path d="M20 3h8v37h-8Z" fill={red}/></g><path d="M20 3h8v37h-8Z" fill={straw}/><g transform="rotate(38 24 38)"><path d="M20 3h8v37h-8Z" fill={blue}/></g><circle cx="24" cy="38" r="5.500" fill={tile}/></>,
  'Drain pan':<>{drop(24,10,amber)}<path d="M4 23h40l-5 17a3 3 0 0 1-3 2H12a3 3 0 0 1-3-2Z" fill={soft}/><ellipse cx="24" cy="23" rx="20" ry="5.500" fill={amber}/></>,
  'Other tools and supplies':<><path d="M17 15v-5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v5"/><rect x="4" y="15" width="40" height="26" rx="3" fill={red}/><path d="M4 26h40"/><path d="M20 23h8v7h-8Z" fill={tile}/></>,
  '8 mm socket and ratchet':ratchetAndSocket,'10 mm socket and ratchet':ratchetAndSocket,
  'Socket set and ratchet':<><rect x="3" y="7" width="42" height="34" rx="4" fill={soft}/><path d="M9 14h22"/><path d="M9 14h22" strokeWidth={6.500}/><path d="M9 14h22" stroke={tile} strokeWidth={2.300}/><circle cx="35" cy="14" r="4.500" fill={tile}/>
    <circle cx="11.500" cy="29" r="4.500" fill={amber}/><circle cx="23.500" cy="29" r="5.500" fill={amber}/><circle cx="37" cy="29" r="5.500" fill={amber}/></>,
  '3/8 in square-drive ratchet':ratchet,
  'Vacuum with nozzle':<><path d="M27 24a9 9 0 0 1 18 0v14a3 3 0 0 1-3 3H25a3 3 0 0 1-3-3v-9a5 5 0 0 1 5-5Z" fill={red}/><circle cx="29" cy="41" r="3.500" fill={tile}/><circle cx="40" cy="41" r="3.500" fill={tile}/>{tube('M35 16c0-14-19-14-21 0l-2.500 17',soft,7.5)}<path d="M8 33h7l5 10H3Z" fill={soft}/></>,
  '12V battery tester':<><rect x="13" y="3" width="22" height="30" rx="4" fill={amber}/><path d="M17.500 8h13v9h-13Z" fill={tile}/><path d="M24 17l3.500-5.500"/><circle cx="24" cy="25" r="3"/><path d="M18 33v3c0 4-9 2-9 6M30 33v3c0 4 9 2 9 6"/><path d="M9 40v5" stroke="currentColor" strokeWidth={6}/><path d="M39 40v5" stroke={red} strokeWidth={6}/></>,
  'Safety glasses':<><path d="M3 20h42v6c0 7-4 10-9 10s-8-3-9.500-7c-.800-2-4.200-2-5 0C20 33 17 36 12 36S3 33 3 26Z" fill={soft}/><path d="M3 20c0-6 2-9 6-9M45 20c0-6-2-9-6-9M10 26l4-3M31 26l4-3"/></>,
  'Face shield':<><path d="M8 18h32v15c0 7-7 11-16 11S8 40 8 33Z" fill={tile}/><path d="M6 13C6 7 14 4 24 4s18 3 18 9v6H6Z" fill={amber}/><path d="M15 26v8M20 25v4"/></>,
  'Gloves':<path d="M15 44V31L7.500 22.500a3 3 0 0 1 4.500-4l4 4V9a2.900 2.900 0 0 1 5.800 0 2.900 2.900 0 0 1 5.800-2.500A2.900 2.900 0 0 1 33.400 9a2.900 2.900 0 0 1 5.600 1.500V30l-4 7v7ZM21.800 9v11M27.600 6.500V20M33.400 9v11M15 38h20" fill={blue}/>,
  'Funnel':funnel,
  'Spill-free funnel':<><path d="M9 6h30v14l-9 9H18l-9-9Z" fill={tile}/><path d="M9 14h30v6l-9 9H18l-9-9Z" fill={pink}/><path d="M9 6h30"/><path d="M18 29h12v5H18Z" fill={soft}/><path d="M12 34h24v9H12Z" fill={soft}/><path d="M18 34v9M24 34v9M30 34v9"/></>,
  'Six-point drain plug socket':socket(),
  '14 mm spark plug socket':<><path d="M14 1h20v23H14Z" fill={soft}/><path d="M14 7h20M20 7v17M28 7v17"/><path d="M17 24h14v6H17Z" fill={tile}/><path d="M19 30h10v9H19Z" fill={amber}/><path d="M19 34.500h10M23 39v3M29 39v7h-6"/></>,
  'Hold-down socket and extension':turned(<><path d="M21 3h6v26h-6Z" fill={soft}/><path d="M19-3h10v6H19Z" fill={soft}/><path d="M17 29h14v18H17Z" fill={amber}/><path d="M17 34h14M22 34v13M27 34v13"/></>),
  '10 mm hex socket':bitSocket(<><path d="M18.500 26h11v14l-2 3h-7l-2-3Z" fill={paper}/><path d="M24 26v17"/></>),
  'T45 Torx bit':bitSocket(<><path d="M18.500 26h11v14l-2 3h-7l-2-3Z" fill={red}/><path d="M22 26v17M26 26v17"/></>),
  'Square-drive tool for the CVT drain bolt':<><path d="M8 5h32v10H8Z" fill={soft}/><path d="M17 15h14v8H17Z" fill={soft}/><path d="M16 23h16v19H16Z" fill={amber}/><path d="M22 23v19"/></>,
  'Socket for the CVT check bolt':socket(amber),
  'Rag':rag,
  'Paper towels':<><path d="M13 8h19v32H13Z" fill={tile}/><ellipse cx="13" cy="24" rx="6" ry="16" fill={soft}/><ellipse cx="13" cy="24" rx="1.800" ry="4.500" fill={tile}/><path d="M32 8c4 0 6 7 6 16v18l-3-2-3 2-3-2-3 2V28" fill={tile}/></>,
  '5 mm hex key':<><path d="M12 8v24a6 6 0 0 0 6 6h24" strokeWidth={9.500} strokeLinecap="butt" strokeLinejoin="miter"/><path d="M12 10v22a6 6 0 0 0 6 6h22" stroke={soft} strokeWidth={4.800} strokeLinecap="butt"/><path d="m30 8 7 4v8l-7 4-7-4v-8Z" fill={amber}/></>,
  'Box wrench':wrench(<>{ring(5,9.4)}{ring(43,9.4)}</>),
  'Bleed screw wrench':<>{wrench(<>{ring(5,9.4)}{jaw(true)}</>)}{drop(38,37,straw)}</>,
  'Thin open-end wrench':wrench(<>{jaw(false)}{jaw(true)}</>),
  'Brake caliper piston tool':<><path d="M6 8h7v32H6ZM35 8h7v32h-7Z" fill={soft}/><path d="M13 21h22v6H13Z" fill={amber}/><path d="M18 21v6M23 21v6M28 21v6M24 27v14M18 41h12"/></>,
  'Brake cleaner':<><path d="M13 18c0-4 4-6 4-6h12s4 2 4 6v24a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2Z" fill={red}/><path d="M13 24h20v11H13Z" fill={tile}/><path d="M19 5h8v7h-8Z" fill={soft}/><path d="M32 7h1M37 4h1M37 10h1M42 7h1"/></>,
  'Clear bleed hose and catch bottle':bottleAndHose(straw),'Collection bottle and clear hoses':bottleAndHose(amber),
  'Dedicated fluid pump and hose':pump,'Fluid pump with hose':pump,
  'Drain hose, 8.3 mm inside diameter':drainHose,'Drain hose, 9 mm inside diameter':drainHose,
  'Fluid extractor':turned(<><path d="M17 11h14v24H17Z" fill={tile}/><path d="M17 23h14v12H17Z" fill={straw}/><path d="M13 11h22M24 11V1M18 1h12M17 17h4M17 23h5M17 29h4M20 35h8l-2 5h-4ZM24 40v8"/></>),
  'Hook or wire to hang the caliper':<><path d="M24 4c9 0 9 11 0 11v18c0 11-14 11-14 1" strokeWidth={6.800}/><path d="M24 4c9 0 9 11 0 11v18c0 11-14 11-14 1" stroke={amber} strokeWidth={2.600}/></>,
  'Impact screwdriver and hammer':<><path d="M9 14h14v24a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4Z" transform="translate(-4 -7)" fill={soft}/><path d="M5 14h14M5 20h14M10 35h4v7l-2 3-2-3Z"/><path d="M31 14h6v27a3 3 0 0 1-6 0Z" fill={amber}/><path d="M25 5h14l5 4v5H25Z" fill={soft}/></>,
  'Large channel-lock pliers':pliers(<><path d="M20 24 14 15c-1-5 2-10 8-12l2 4-4 4 4 9Z" fill={soft}/><path d="M28 24l5-7c1-4-1-7-5-9l-2 4 2 3-5 6Z" fill={soft}/><path d="M24 26l3 2"/></>),
  'Long-nose pliers':pliers(<><path d="M18 24c-2-8 1-14 4-22h2v22Z" fill={soft}/><path d="M30 24c2-8-1-14-4-22h-2v22Z" fill={soft}/></>),
  'Pliers':pliers(<><path d="M18 25c-6-6-4-15 1-20h5v20Z" fill={soft}/><path d="M30 25c6-6 4-15-1-20h-5v20Z" fill={soft}/><path d="M21 10h6M21 14h6"/></>),
  'Measuring container':<><path d="M8 7h25l-2.600 36H12Z" fill={tile}/><path d="M9.700 24h22L30.400 43H12Z" fill={amber}/><path d="M8 7h25l-2.600 36H12ZM32.600 13H38a4 4 0 0 1 4 4v9a6 6 0 0 1-6 6h-4.600M15 14h5M15 19h8M15 29h5M15 34h8"/></>,
};
/** The owner's own tools: the family their name says, else a wrench. */
const families:[RegExp,string][]=[[/flashlight|headlamp|work light/i,'Flashlight'],[/socket|ratchet/i,'Socket set and ratchet'],[/torque/i,'Torque wrench'],[/screwdriver/i,'Phillips screwdriver'],
  [/pliers/i,'Pliers'],[/hex key|allen/i,'5 mm hex key'],[/floor jack/i,'Floor jack'],[/jack stand/i,'Jack stands'],[/chock/i,'Wheel chocks'],[/funnel/i,'Funnel'],[/drain pan/i,'Drain pan'],[/glove/i,'Gloves']];
const byName=new Map(Object.entries(icons).map(([name,icon])=>[name.toLowerCase(),icon]));

export const hasToolIcon=(name:string)=>byName.has(name.toLowerCase());
export function ToolIcon({name,radius}:{name:string;radius?:number}){
  const family=families.find(([pattern])=>pattern.test(name))?.[1]??'Box wrench';
  return <DrawnIcon radius={radius}>{byName.get(name.toLowerCase())??icons[family]}</DrawnIcon>;
}
