'use client';
import { Box,Skeleton,Stack } from '@mui/material';

const bar=(width:number|string,height=16)=><Skeleton variant="rounded" width={width} height={height} sx={{borderRadius:'6px'}}/>;
const row=(key:number,thumb:boolean)=><Stack key={key} direction="row" alignItems="center" gap={1.5} sx={{minHeight:56}}>
  {thumb&&<Skeleton variant="rounded" width={44} height={44} sx={{borderRadius:'10px',flex:'none'}}/>}
  <Box flex={1}>{bar(['62%','48%','70%','54%','66%'][key%5])}</Box>
</Stack>;
/**
 * The page's own outline while it loads: a card and rows (home), rows (list) or a picture, a title and lines (step). It
 * fades in after 200 ms, so a fast load never flashes it.
 */
export function Loading({label,shape='list'}:{label:string;shape?:'home'|'list'|'step'}){
  return <Box role="status" aria-label={label} aria-busy sx={{maxWidth:shape==='step'?760:640,width:'100%',mx:shape==='step'?'auto':0,animation:'garage-fade-in 200ms ease-out 200ms both'}}>
    {shape==='home'&&<Stack gap={1.75} sx={{p:2,borderRadius:'20px',bgcolor:'background.paper',mb:3}}>
      {bar('45%')}{bar('72%',26)}{bar('88%')}<Skeleton variant="rounded" height={56} sx={{borderRadius:'14px',mt:.5}}/>
    </Stack>}
    {shape==='step'&&<Stack gap={2} sx={{mb:2}}><Skeleton variant="rectangular" sx={{mx:{xs:-2,sm:0},height:'auto',aspectRatio:'16/9'}}/>{bar('38%')}{bar('78%',26)}</Stack>}
    {Array.from({length:shape==='home'?3:shape==='step'?4:6},(_,key)=>row(key,shape==='list'))}
  </Box>;
}
