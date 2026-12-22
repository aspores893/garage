'use client';
import { SvgIcon,type SvgIconProps } from '@mui/material';

/**
 * The app's one tick circle. One element for every state, so a tap fills the ring and draws the check instead of swapping
 * two icons; a page that opens already ticked shows no motion. Colour comes from the text colour.
 */
export function TickIcon({state='off',sx,...props}:SvgIconProps&{state?:'off'|'on'|'some'}){
  const on=state!=='off';
  const ease='160ms cubic-bezier(.23,1,.32,1)';
  return <SvgIcon viewBox="0 0 24 24" {...props} sx={[{
    '& .fill':{transformOrigin:'12px 12px',transform:on?'scale(1)':'scale(.6)',opacity:on?1:0,transition:`transform ${ease}, opacity 110ms ease`},
    '& .mark':{fill:'none',stroke:'var(--mui-palette-background-default)',strokeWidth:2.1,strokeLinecap:'round',strokeLinejoin:'round',strokeDasharray:14,
      strokeDashoffset:on?0:14,transition:on?`stroke-dashoffset 180ms cubic-bezier(.23,1,.32,1) 50ms`:'none'}},...Array.isArray(sx)?sx:[sx]]}>
    <circle cx="12" cy="12" r="9.1" fill="none" stroke="currentColor" strokeWidth="1.7"/>
    <circle className="fill" cx="12" cy="12" r="10"/>
    <path className="mark" d={state==='some'?'M7.8 12h8.4':'M7.6 12.4l3 3 5.8-6.2'}/>
  </SvgIcon>;
}
