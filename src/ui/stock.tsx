'use client';
import { ProductDocuments } from './documents';
import { BrandTitle,brandOf,modelRest,ProductLine } from './brand';
import {useRef,useState,type ReactNode} from 'react';
import {useMutation} from '@tanstack/react-query';
import {Box,Button,ButtonBase,LinearProgress,ListSubheader,MenuItem,Stack,Typography} from '@mui/material';
import {Inventory2Outlined,PhotoCameraOutlined,WaterDropOutlined} from '@mui/icons-material';
import type {Entry,VehicleId} from '../domain/model';
import {canShareStock} from '../domain/rockauto';
import {measure,productLine,remaining,sharedStock,stockPhotoUrl,stockType} from '../domain/stock';
import {applicableSupply,fluidNames,partNames,supplyNames,type SupplyKey} from '../domain/supplies';
import {request,type Overview} from './api';
import {Confirm,Empty,Message} from './common';
import {Sheet,SheetActions} from './sheet';
import {Group,rowLine,thumbInset} from './group';
import {ToolIcon} from './tool-icons';

/** An inventory item's car: one car, both cars (fluids, supplies, tools) or not set yet (an imported order line). */
export type StockCar=VehicleId|'shared'|'unassigned';
export const stockCar=(row:Entry):StockCar=>sharedStock(row)?'shared':row.purchase?.scope==='unassigned'?'unassigned':row.vehicleId;
export const carNames:Record<StockCar,string>={crv:'CR-V',camry:'Camry Hybrid',shared:'Both cars',unassigned:'Not set'};
export function carOptions(state:string,current:StockCar){
  return (['crv','camry','shared','unassigned'] as const).filter(car=>car==='shared'?canShareStock(state):car!=='unassigned'||current==='unassigned')
    .map(car=><MenuItem key={car} value={car} disabled={car==='unassigned'}>{carNames[car]}</MenuItem>);
}
/** Generic types for an item without a service type. */
export const genericTypes={Fluid:'Other fluid',Part:'Other part',Consumable:'Supplies',Tool:'Tool'} as const;
export type StockTypeValue=SupplyKey|keyof typeof genericTypes;
/** The Type menu: fluids, parts, then supplies and tools. Service types follow the car (both cars: either). */
export function typeOptions(car:StockCar,current:Entry){
  const cars:VehicleId[]=car==='shared'||car==='unassigned'?['camry','crv']:[car];
  const keys=(names:object)=>(Object.keys(names) as SupplyKey[]).filter(key=>cars.some(vid=>applicableSupply(vid,key))||current.stockFitment?.key===key);
  const item=(value:StockTypeValue,label:string)=><MenuItem key={value} value={value}>{label}</MenuItem>;
  return [<ListSubheader key="fluids">Fluids</ListSubheader>,...keys(fluidNames).map(key=>item(key,supplyNames[key])),item('Fluid',genericTypes.Fluid),
    <ListSubheader key="parts">Parts</ListSubheader>,...keys(partNames).map(key=>item(key,supplyNames[key])),item('Part',genericTypes.Part),
    <ListSubheader key="other">Other</ListSubheader>,item('Consumable',genericTypes.Consumable),item('Tool',genericTypes.Tool)];
}
export const typeValue=(row:Entry):StockTypeValue=>row.stockFitment?.key??(row.state in genericTypes?row.state as keyof typeof genericTypes:'Part');

export function ProductPhoto({row,size=48}:{row:Entry;size?:number}){
  const Icon=row.state==='Fluid'?WaterDropOutlined:Inventory2Outlined;
  const sx={width:size,height:size,flexShrink:0,borderRadius:'11px'};
  const photo=stockPhotoUrl(row);
  return photo?<Box component="img" src={photo} loading="lazy" alt=""
    sx={{...sx,objectFit:'contain',bgcolor:'white',p:.4}}/>:row.state==='Tool'?<Box aria-hidden sx={sx}><ToolIcon name={row.product?.serves?.[0]??row.title} radius={11}/></Box>:<Box sx={{...sx,display:'grid',placeItems:'center',bgcolor:'action.hover',color:'text.secondary'}}><Icon/></Box>;
}
function Quantity({row}:{row:Entry}){
  const percent=remaining(row);
  return <Box textAlign="right" sx={{minWidth:percent===undefined?0:68,fontVariantNumeric:'tabular-nums'}}>
    <Typography fontWeight={700} color={row.quantity===0?'text.secondary':'text.primary'}>
      {percent!==undefined?percent+'%':row.quantity===null?'—':row.unit==='each'?'×'+row.quantity:row.quantity+' '+row.unit}
    </Typography>
    {percent!==undefined&&<LinearProgress variant="determinate" value={percent} sx={{height:5,mt:.5,borderRadius:1}}/>}
  </Box>;
}
type Props={data:Overview;other?:Overview;rows:Entry[];both:boolean;refresh:()=>Promise<unknown>;edit?:(row:Entry)=>void;empty?:string;/** On the first heading's line. */action?:ReactNode};
export function StockList(props:Props){
  const {rows,both}=props;
  const toolsOnly=!props.edit;
  const [selected,select]=useState<Entry|null>(null);
  if(!rows.length)return <Empty icon={<Inventory2Outlined/>} title={props.empty??'No items'} action={props.action}/>;
  const groupOf=(row:Entry)=>['Fluid','Part','Consumable','Tool'].includes(row.state)?row.state:'Other';
  const groups=(['Fluid','Part','Consumable','Tool','Other'] as const).filter(group=>rows.some(row=>groupOf(row)===group));
  const first=groups[0];
  return <Box>
    {groups.map(group=>{
      const items=rows.filter(row=>groupOf(row)===group)
        .sort((a,b)=>a.title.localeCompare(b.title)||a.vehicleId.localeCompare(b.vehicleId));
      return <Group key={group} title={groupNames[group]} first={group===first} action={group===first?props.action:undefined}>
        {items.map(row=><ButtonBase key={row.id} component={toolsOnly?'div':'button'} disabled={toolsOnly} onClick={()=>select(row)} sx={{display:'flex',width:'100%',gap:1.5,py:1.25,px:2,minHeight:68,alignItems:'center',textAlign:'left',...rowLine(thumbInset)}}>
          <ProductPhoto row={row}/>
          <Box sx={{flex:1,minWidth:0,overflowWrap:'anywhere'}}>
            <Typography fontWeight={650} lineHeight={1.25}><BrandTitle brand={brandOf(row)||undefined}>{row.title}</BrandTitle></Typography>
            {modelRest(row)&&<Typography variant="body2" color="text.secondary">{modelRest(row)}</Typography>}
            {(both||toolsOnly||sharedStock(row)||row.purchase?.scope==='unassigned')&&<Typography variant="body2" color="text.secondary">{stockCar(row)==='unassigned'?'Car: Not set':carNames[stockCar(row)]}</Typography>}
          </Box>
          <Quantity row={row}/>
        </ButtonBase>)}
      </Group>;
    })}
    <Sheet fit name="stock" open={!!selected} title={selected?.title} close={()=>select(null)}>
      {selected&&<StockDetail {...props} row={selected} close={()=>select(null)}/>}
    </Sheet>
  </Box>;
}
/** "Phillips screwdriver, flat-blade screwdriver": the requirements the product serves, in the owner's words. */
function usedFor(row:Entry){
  const names=(row.product?.serves??[]).map(item=>item in supplyNames?supplyNames[item as SupplyKey]:item);
  return names.map((name,index)=>index?name.replace(/^[A-Z](?![A-Z0-9])/,letter=>letter.toLowerCase()):name).join(', ');
}
/** Add or replace the product photo the item shows everywhere (Inventory, Prepare). */
export function ProductPhotoButton({row,refresh}:{row:Entry;refresh:()=>Promise<unknown>}){
  const input=useRef<HTMLInputElement>(null);
  const upload=useMutation({mutationFn:(file:File)=>{
    const form=new FormData();form.set('file',file);
    return request<Entry>(`vehicle/${row.vehicleId}/entries/${row.id}/photo`,'POST',form);
  },onSuccess:refresh});
  return <Box>
    <input ref={input} type="file" accept="image/*" hidden onChange={event=>{const file=event.target.files?.[0];event.target.value='';if(file)upload.mutate(file);}}/>
    <Button startIcon={<PhotoCameraOutlined/>} disabled={upload.isPending} onClick={()=>input.current?.click()} sx={{px:0,'& .MuiButton-startIcon':{ml:0}}}>
      {upload.isPending?'Saving photo…':stockPhotoUrl(row)?'Replace photo':'Add photo'}
    </Button>
    <Message error={upload.error}/>
  </Box>;
}
const groupNames={Fluid:'Fluids',Part:'Parts',Consumable:'Supplies',Tool:'Tools',Other:'Other'};
const detailLine=(label:string,value:string)=><Typography><Box component="span" color="text.secondary">{label}</Box> {value}</Typography>;
/**
 * One product as every sheet shows it (cleanup plan chunk 5, owner 2026-12-21: one item sheet): photo, maker and model,
 * type, car, on hand, what it's used for and its documents. Inventory adds Edit and Remove; Prepare adds what the visit
 * needs. `photo={false}` where the sheet already shows the product photo large (a tool's sheet).
 */
export function ProductSummary({row,photo=true}:{row:Entry;photo?:boolean}){
  const balance=measure(row.unit,row.quantity);
  return <Stack gap={1.25}>
    <Stack direction="row" alignItems="center" gap={2}>
      {photo&&<ProductPhoto row={row} size={88}/>}
      <Box flex={1} sx={{overflowWrap:'anywhere'}}>
        {productLine(row)&&<Typography fontWeight={650}><ProductLine row={row}/></Typography>}
        {row.product&&row.vendor&&detailLine(row.vendor,row.sku||'')}
        {detailLine('Type',stockType(row))}
        {detailLine('Car',carNames[stockCar(row)])}
        {detailLine('On hand',balance.quantity===null?'Not set':balance.unit==='each'?String(balance.quantity):balance.quantity+' '+balance.unit)}
      </Box>
      {remaining(row)!==undefined&&<Quantity row={row}/>}
    </Stack>
    {!!row.product?.serves?.length&&detailLine('Used for',usedFor(row))}
    <ProductDocuments row={row}/>
  </Stack>;
}
function StockDetail({row,refresh,edit,close}:Props&{row:Entry;close:()=>void}){
  const [removing,setRemoving]=useState(false);
  const remove=useMutation({mutationFn:()=>request('vehicle/'+row.vehicleId+'/entries/'+row.id,'DELETE'),onSuccess:async()=>{await refresh();close();}});
  return <Stack gap={1.75} py={1}>
    <ProductSummary row={row}/>
    {row.product?.bought&&detailLine('Bought',String(row.product.bought))}
    <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" columnGap={2}>
      <ProductPhotoButton row={row} refresh={refresh}/>
      {row.link&&<Button href={row.link} target="_blank" rel="noreferrer" sx={{px:0}}>Product page</Button>}
    </Stack>
    {row.notes&&<Typography variant="body2" sx={{whiteSpace:'pre-wrap'}}>{row.notes}</Typography>}
    <SheetActions>
      <Button color="error" onClick={()=>setRemoving(true)}>Remove</Button>
      <Button onClick={()=>{close();edit?.(row);window.scrollTo(0,0);}}>Edit</Button>
    </SheetActions>
    <Confirm open={removing} close={()=>setRemoving(false)} title={'Remove '+row.title+'?'} text="This item will be removed from inventory. This cannot be undone."
      action="Remove" dismiss="Keep" busy={remove.isPending} error={remove.error} confirm={()=>remove.mutate()}/>
  </Stack>;
}
