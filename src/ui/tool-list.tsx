'use client';
import { ProductDocuments } from './documents';
import { brandOf,modelRest,ProductName,productRest } from './brand';
// Tools have one home (UI council M2, owner 2026-12-20): Inventory > Tools lists the garage equipment the guides name and
// any other tool in inventory, each with one state, have it or not. Prepare reads and writes the same list. Equipment is
// shared by both cars; an inventory tool keeps its own car.
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Box,Button,Checkbox,IconButton,Stack,TextField,Typography } from '@mui/material';
import { entry,localDate,type Entry,type VehicleId } from '../domain/model';
import { equipmentNames,type Equipment,type EquipmentName } from '../domain/rotation';
import { ownsTool,toolStatus } from '../domain/preparation';
import { isPrimary,productName,rankProducts,servesTool,stockPhotoUrl } from '../domain/stock';
import { Star,StarBorder } from '@mui/icons-material';
import { toolGroup,toolGroupNames } from './tool-groups';
import { toNm,wrenchLimit } from '../domain/units';
import { sharedStock } from '../domain/stock';
import { request,type Overview } from './api';
import { Message,NumberField } from './common';
import { ToolRow } from './tools';
import { carNames,ProductPhoto,ProductPhotoButton,stockCar } from './stock';

const isEquipment=(name:string):name is EquipmentName=>(equipmentNames as readonly string[]).includes(name);
/** A garage equipment row added by "Have it" with nothing else recorded on it, so un-tapping loses nothing. */
const bareRow=(row:Equipment[number])=>row.quantity===1&&!row.details&&!row.condition&&!row.torqueRange&&!row.checkedOn;

export type Ownership={owned:boolean;canUndo:boolean;toggle:()=>void;busy:boolean};
/** One-tap ownership: saved to garage equipment, or for a tool that list doesn't name, to inventory. */
export function useToolOwnership(vid:VehicleId,data:Overview,refresh:()=>Promise<unknown>){
  const save=useMutation({mutationFn:async({name,have}:{name:string;have:boolean})=>{
    if(isEquipment(name)){
      const rows=have?[...data.equipment.filter(row=>row.name!==name),{name,quantity:1,details:''}]:data.equipment.filter(row=>row.name!==name);
      return request(`vehicle/${vid}/equipment`,'PUT',{revision:data.equipmentRevision,data:rows});
    }
    return request(`vehicle/${vid}/entries`,'PUT',entry.parse({id:crypto.randomUUID(),vehicleId:vid,kind:'inventory',title:name,date:localDate(),odometer:null,notes:'',
      state:'Tool',component:'',position:'',quantity:1,unit:'',cents:null,sku:'',vendor:'',link:'',revision:0}));
  },onSuccess:refresh});
  const ownership=(name:string):Ownership=>{
    const saved=data.equipment.find(row=>row.name===name);
    const owned=ownsTool(name,data.equipment,data.entries,vid);
    const stocked=owned&&!saved;
    return {owned,canUndo:!!saved&&bareRow(saved)&&!stocked,busy:save.isPending,toggle:()=>save.mutate({name,have:!owned})};
  };
  return {ownership,error:save.error};
}

export function HaveIt({own,title}:{own:Ownership;title:string}){
  return <Checkbox checked={own.owned} disabled={own.busy||own.owned&&!own.canUndo} onChange={own.toggle}
    slotProps={{input:{'aria-label':'I have '+title.charAt(0).toLowerCase()+title.slice(1)}}}
    sx={{width:48,height:48,flex:'none','&.Mui-disabled.Mui-checked':{color:'primary.main'}}}/>;
}

/** One equipment row's details, in the tool's sheet: quantity, model and, for the torque wrench, its range. */
function EquipmentDetails({vid,data,name,refresh,close}:{vid:VehicleId;data:Overview;name:EquipmentName;refresh:()=>Promise<unknown>;close:()=>void}){
  const saved=data.equipment.find(row=>row.name===name);
  const [row,setRow]=useState<Equipment[number]>(saved??{name,quantity:1,details:''});
  const update=(patch:Partial<Equipment[number]>)=>setRow(current=>({...current,...patch}));
  const save=useMutation({mutationFn:(rows:Equipment)=>request(`vehicle/${vid}/equipment`,'PUT',{revision:data.equipmentRevision,data:rows}),
    onSuccess:async()=>{await refresh();close();}});
  const others=data.equipment.filter(item=>item.name!==name);
  return <Stack gap={1.5} sx={{mt:2}}>
    <Stack direction="row" gap={1.5}>
      <NumberField label="Quantity" value={row.quantity} set={value=>update({quantity:value??1})} max={99}/>
      <TextField label="Model, size or rating" value={row.details} onChange={event=>update({details:event.target.value})} sx={{flex:1}}/>
    </Stack>
    {name==='Torque wrench'&&<>
      <Stack direction="row" gap={1.5}>
        <NumberField label="Minimum torque" unit="ft-lbs" value={wrenchLimit(row.torqueRange?.min)} max={wrenchLimit(2000)!} decimal
          set={value=>update({torqueRange:value===null&&!row.torqueRange?.max?undefined:{min:toNm(value??0),max:row.torqueRange?.max??0}})}/>
        <NumberField label="Maximum torque" unit="ft-lbs" value={wrenchLimit(row.torqueRange?.max)} max={wrenchLimit(2000)!} decimal
          set={value=>update({torqueRange:value===null&&!row.torqueRange?.min?undefined:{min:row.torqueRange?.min??0,max:toNm(value??0)}})}/>
      </Stack>
    </>}
    <Message error={save.error}/>
    <Stack direction="row" gap={1}>
      <Button variant="contained" disabled={save.isPending} onClick={()=>save.mutate([...others,row])}>{saved?'Save':'Add to garage'}</Button>
      {saved&&<Button color="error" sx={{ml:'auto'}} disabled={save.isPending} onClick={()=>save.mutate(others)}>Not in garage</Button>}
    </Stack>
  </Stack>;
}

const head={fontSize:14,fontWeight:650,color:'text.secondary',pt:'14px',pb:'4px',px:{xs:2,sm:0}} as const;
const same=(a:string,b:string)=>a.toLowerCase()===b.toLowerCase();

/** The products under one tool: photo, maker and name, model and store, with Edit and Add photo. */
function Products({name,rows,edit,close,refresh}:{name:string;rows:Entry[];edit:(row:Entry)=>void;close:()=>void;refresh:()=>Promise<unknown>}){
  // One go-to product per tool (owner, 2026-12-20): starring one unstars the others for this tool only.
  const star=useMutation({mutationFn:async(chosen:Entry)=>{
    const on=!isPrimary(chosen,name);
    for(const row of rows){
      const was=isPrimary(row,name),now=on&&row.id===chosen.id;
      if(was===now)continue;
      const primary=[...(row.product?.primary??[]).filter(item=>item.toLowerCase()!==name.toLowerCase()),...now?[name]:[]];
      await request(`vehicle/${row.vehicleId}/entries`,'PUT',{...row,product:{...row.product,maker:row.product?.maker??'',primary}});
    }
  },onSuccess:refresh});
  return <Box sx={{mt:1.5}}>
    <Message error={star.error}/>
    {rows.map(row=><Stack key={row.id} direction="row" gap={1.5} sx={{py:1.25,borderTop:1,borderColor:'divider'}}>
      <ProductPhoto row={row} size={64}/>
      <Box flex={1} minWidth={0} sx={{overflowWrap:'anywhere'}}>
        <Typography sx={{fontWeight:650,lineHeight:1.3}}><ProductName row={row}/></Typography>
        <Typography variant="body2" color="text.secondary">{[row.product?.model,row.vendor&&row.vendor+(row.sku&&row.sku!==row.product?.model?' '+row.sku:''),
          (row.quantity??1)!==1&&'×'+row.quantity].filter(Boolean).join(', ')}</Typography>
        <Stack direction="row" gap={2} alignItems="center">
          <Button size="small" onClick={()=>{close();edit(row);}} sx={{px:0,minWidth:0}}>Edit</Button>
          <ProductPhotoButton row={row} refresh={refresh}/>
        </Stack>
        <ProductDocuments row={row}/>
      </Box>
      {rows.length>1&&<IconButton disabled={star.isPending} onClick={()=>star.mutate(row)} aria-pressed={isPrimary(row,name)}
        aria-label={`Use ${productName(row)} for ${name.charAt(0).toLowerCase()+name.slice(1)}`} sx={{alignSelf:'center',color:isPrimary(row,name)?'warning.main':'text.secondary'}}>
        {isPrimary(row,name)?<Star/>:<StarBorder/>}</IconButton>}
    </Stack>)}
  </Box>;
}

/** Inventory > Tools: every tool, each with one state (UI council M2), in the Prepare groups. A tool the owner bought
 * shows under the tool it serves (several can: a flashlight and a headlamp); a bought tool that serves nothing the guides
 * name gets its own row. `stock` is the inventory tools for the chosen car. */
export function ToolInventory({data,stock,both,refresh,edit}:{data:Overview;stock:Entry[];both:boolean;refresh:()=>Promise<unknown>;edit:(row:Entry)=>void}){
  const vid=data.vehicle.id;
  const tool=useToolOwnership(vid,data,refresh);
  const stockFor=(name:string)=>stock.filter(row=>servesTool(row,name));
  const served=[...new Set(stock.flatMap(row=>row.product?.serves??[]))].filter(name=>!equipmentNames.some(item=>same(item,name)));
  const extras=stock.filter(row=>!equipmentNames.some(name=>servesTool(row,name))&&!served.some(name=>servesTool(row,name)));
  // Tools are shared by both cars: name the car only for one car's tool, or one not set yet.
  const carLine=(row:Entry)=>(both&&!sharedStock(row)||row.purchase?.scope==='unassigned')&&
    <Typography component="span" sx={{display:'block',fontSize:14,color:'primary.main'}}>{stockCar(row)==='unassigned'?'Car: Not set':carNames[stockCar(row)]}</Typography>;
  const quantity=(n:number|null|undefined)=>n!=null&&n!==1&&<Typography sx={{fontWeight:700,fontVariantNumeric:'tabular-nums'}}>×{n}</Typography>;
  const toolRow=(name:string)=>{
    const products=rankProducts(stockFor(name),name);
    const shelf=products[0];
    const equipment=equipmentNames.find(item=>same(item,name));
    const saved=equipment&&data.equipment.find(row=>row.name===equipment);
    const own=tool.ownership(name);
    const status=own.owned?toolStatus(name,data.equipment,data.entries):'Missing';
    const flag=status==='Check torque range'?status:null;
    // The go-to product shows on the row; the others are one tap away.
    const detail=products.length?<>{productRest(shelf)}{products.length>1&&<Box component="span" sx={{display:'block'}}>{products.length-1} more</Box>}{carLine(shelf)}</>:saved?.details||undefined;
    return <ToolRow key={name} name={name} brand={shelf?brandOf(shelf)||undefined:undefined} detail={detail} stockPhoto={shelf&&stockPhotoUrl(shelf)} products={products.length>0}
      extra={close=><>
        {products.length>0&&<Products name={name} rows={products} edit={edit} close={close} refresh={refresh}/>}
        {equipment&&<EquipmentDetails vid={vid} data={data} name={equipment} refresh={refresh} close={close}/>}
      </>}
      trailing={<Stack direction="row" alignItems="center" gap={1}>
        {quantity(products.length===1?products[0].quantity:products.length?undefined:saved?.quantity)}
        {flag?<Typography sx={{fontSize:14,fontWeight:650,color:'warning.main',textAlign:'right',pr:{xs:1,sm:0}}}>{flag}</Typography>:
          equipment?<HaveIt own={own} title={name}/>:<Box sx={{width:8}}/>}
      </Stack>}/>;
  };
  const extraRow=(row:Entry)=><ToolRow key={row.id} name={row.title} brand={brandOf(row)||undefined} open={()=>edit(row)} stockPhoto={stockPhotoUrl(row)}
    detail={modelRest(row)||carLine(row)?<>{modelRest(row)}{carLine(row)}</>:undefined}
    trailing={<Box sx={{pr:{xs:2,sm:0}}}>{quantity(row.quantity)}</Box>}/>;
  const all=[...equipmentNames.filter(name=>name!=='Other tools and supplies'),...served];
  return <Box sx={{mx:{xs:-2,sm:0}}}>
    {[...toolGroupNames,'Supplies'].map(label=>{
      const group=(title:string)=>toolGroup(title)??'Supplies';
      const rows=all.filter(name=>group(name)===label),more=extras.filter(row=>group(row.title)===label);
      if(!rows.length&&!more.length)return null;
      return <Box key={label} component="section" aria-label={label}>
        <Typography component="h2" sx={head}>{label}</Typography>
        {rows.map(toolRow)}{more.map(extraRow)}
      </Box>;
    })}
    <Message error={tool.error}/>
  </Box>;
}
