'use client';
import {useState} from 'react';
import {useMutation,useQueryClient} from '@tanstack/react-query';
import {Box,Button,Checkbox,MenuItem,Stack,TextField,Typography} from '@mui/material';
import {request} from './api';
import {canShareStock,rockAutoNumber,type Assignment,type Preview} from '../domain/rockauto';
import {Message} from './common';
import {Sheet} from './sheet';
import {ChromeActions} from './task-page';

const labels={camry:'Camry',crv:'CR-V',shared:'Both cars',unassigned:'Unassigned'};
type Review=Preview['lines'][number]&{include:boolean};

export function ImportOrder({complete}:{complete:(message:string)=>void}){
  const cache=useQueryClient();
  const [open,setOpen]=useState(false);
  const [link,setLink]=useState('');
  const [contact,setContact]=useState('');
  const [rows,setRows]=useState<Review[]>([]);
  const [date,setDate]=useState('');
  const preview=useMutation({mutationFn:()=>request<Preview>('rockauto/preview','POST',{link,contact}),
    onSuccess:data=>{
      setContact('');setLink('');setDate(data.date);
      setRows(data.lines.filter(row=>!data.existing.includes(row.line)).map(row=>({...row,include:true}))
        .sort((a,b)=>Number(b.assignment==='unassigned')-Number(a.assignment==='unassigned')||a.line-b.line));
    }});
  const selected=rows.filter(row=>row.include);
  const save=useMutation({mutationFn:()=>request<{added:number;photos:number;skipped:number}>('rockauto/import','POST',
    {order:preview.data?.order,date,lines:selected}),onSuccess:async result=>{
      await cache.invalidateQueries({queryKey:['overview']});
      close();
      complete(result.added?`Added ${result.added} ${result.added===1?'item':'items'} and ${result.photos} photos.`:'This order is already in stock.');
    }});
  function close(){
    setOpen(false);setContact('');setRows([]);setLink('');preview.reset();save.reset();
  }
  function update(line:number,patch:Partial<Review>){
    setRows(previous=>previous.map(row=>row.line===line?{...row,...patch}:row));
  }
  const pending=preview.isPending||save.isPending;
  const order=preview.data;
  return <>
    <ChromeActions><Button onClick={()=>setOpen(true)}>Import order</Button></ChromeActions>
    <Sheet name="rockauto" title={order?'Review stock':'Import RockAuto order'} open={open} close={()=>{if(!pending)close();}} fit
      actions={order?rows.length>0&&<Button variant="contained" disabled={!selected.length||!date||pending} onClick={()=>save.mutate()}>
        {pending?'Adding stock…':`Add ${selected.length} ${selected.length===1?'item':'items'}`}
      </Button>:<Button variant="contained" disabled={pending||!rockAutoNumber(link)||!contact.trim()} onClick={()=>preview.mutate()}>
        {pending?'Checking order…':'Review order'}
      </Button>}>
      <Message error={preview.error??save.error}/>
      {!order?<Stack gap={2} pt={1}>
        <TextField label="RockAuto order link" type="url" value={link} onChange={event=>setLink(event.target.value)}
          error={!!link&&!rockAutoNumber(link)} helperText={link&&!rockAutoNumber(link)?'Use the order status URL with the order number.':undefined}/>
        <TextField label="Order email or phone" value={contact} autoComplete="off" onChange={event=>setContact(event.target.value)}
          helperText="Sent to RockAuto for this lookup only."/>
      </Stack>:!rows.length?<Typography>All items from this order have already been added.</Typography>:<Stack gap={1} pt={1}>
        <TextField label="Stock date" type="date" value={date} onChange={event=>setDate(event.target.value)}/>
        {!!order.existing.length&&<Typography variant="body2">{order.existing.length} already added</Typography>}
        {rows.map(row=><Stack key={row.line} direction="row" gap={1} alignItems="center" py={1} sx={{borderBottom:1,borderColor:'divider'}}>
          <Checkbox checked={row.include} sx={{ml:-1}} slotProps={{input:{'aria-label':row.brand+' '+row.sku}}} onChange={event=>update(row.line,{include:event.target.checked})}/>
          {row.image&&<Box component="img" loading="lazy" alt="" referrerPolicy="no-referrer" src={'https://www.rockauto.com'+row.image}
            sx={{width:54,height:54,bgcolor:'white',borderRadius:'5px',objectFit:'contain'}}/>}
          <Box minWidth={0} flex={1}>
            <Typography sx={{fontWeight:650,overflowWrap:'anywhere'}}>{row.title} × {row.quantity}</Typography>
            <Typography variant="body2" sx={{overflowWrap:'anywhere'}} color="text.secondary">{row.brand} {row.sku}</Typography>
            {row.assignment==='unassigned'&&row.vehicleLabel!=='No Vehicle Specified'&&<Typography variant="body2">{row.vehicleLabel}</Typography>}
            <TextField select variant="standard" disabled={!row.include||pending} value={row.assignment}
              slotProps={{select:{inputProps:{'aria-label':'Vehicle for '+row.sku}}}}
              onChange={event=>update(row.line,{assignment:event.target.value as Assignment})}>
              {Object.entries(labels).filter(([key])=>key!=='shared'||canShareStock(row.state)).map(([key,text])=><MenuItem key={key} value={key}>{text}</MenuItem>)}
            </TextField>
          </Box>
        </Stack>)}
      </Stack>}
    </Sheet>
  </>;
}
