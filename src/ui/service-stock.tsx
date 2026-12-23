'use client';
import {jobLabel} from '../domain/job-names';
import {TickIcon} from './tick';
import {Box,ButtonBase,MenuItem,Stack,TextField,Typography} from '@mui/material';
import type {Entry,Session,Work} from '../domain/model';
import {jobSupplies} from '../domain/preparation';
import {measure,stockKey,stockName,usedLine,type Usage} from '../domain/stock';
import {supplyNames,supplyType,type SupplyKey} from '../domain/supplies';
import {guidedStepExtras} from '../content/guided';
import {NumberField} from './common';
import {ProductPhoto} from './stock';
import type {Overview} from './api';


// Pick at installation or refill. The saved fitment can also appear earlier, during removal.
const installation:Partial<Record<SupplyKey,string[]>>={
  'spark-plugs':['install-plugs'],'battery-12v':['swap-battery'],'brake-fluid':['reservoir','brake-reservoir'],
  'transaxle-drain-gasket':['drain'],'transaxle-fill-gasket':['fill'],
  'cvt-check-seal':['fill-cvt'],'cvt-drain-washer':['drain-cvt'],'engine-coolant':['fill','fill-to-max'],
};
type Props={session:Session;data:Overview;edit:(update:(work:Work)=>Work)=>void;task?:string;step?:string};
function Product({item,label}:{item:Entry;/** Over the name: "Oil filter". */label?:string}){
  return <Stack direction="row" alignItems="center" gap={1.5} width="100%" minWidth={0}>
    <ProductPhoto row={item} size={44}/>
    <Box flex={1} minWidth={0}>
      {label&&<Typography sx={{fontSize:13,color:'text.secondary',lineHeight:1.35}}>{label}</Typography>}
      <Typography sx={{fontSize:15,fontWeight:600,lineHeight:1.35,overflowWrap:'anywhere',whiteSpace:'normal'}}>{stockName(item)}</Typography>
      {/* What's on the shelf, not what was used (cleanup plan chunk 5: "×10" read as ten washers used). */}
      <Typography sx={{fontSize:13,color:'text.secondary',lineHeight:1.35}}>{item.state==='Fluid'?measure(item.unit,item.quantity).quantity+' '+measure(item.unit,item.quantity).unit:item.quantity} in stock</Typography>
    </Box>
  </Stack>;
}
function Picker({rows,task,supply,selected,edit,name=supplyNames[supply]}:{rows:Entry[];task:string;supply:SupplyKey;selected?:Usage;edit:Props['edit'];
  /** What the item is in this job, when two jobs in the visit use the same supply (the Camry's engine and inverter coolant). */name?:string}){
  const part=supplyType(supply)==='Part';
  const label=name+' used';
  const change=(value?:Usage)=>edit(work=>{
    const rest=(work.stockUsed??[]).filter(item=>item.task!==task||item.key!==supply);
    return {...work,stockUsed:value?[...rest,value]:rest};
  });
  const pick=(row?:Entry)=>change(row&&{task,key:supply,inventoryId:row.id,name:stockName(row),unit:row.unit,quantity:part&&supply!=='spark-plugs'?1:null});
  const used=measure(selected?.unit??'',selected?.quantity??null);
  const missing=selected&&!rows.some(row=>row.id===selected.inventoryId);
  return <Stack gap={1.25}>
    {rows.length===1&&!missing?<ButtonBase aria-label={label} aria-pressed={!!selected} onClick={()=>pick(selected?undefined:rows[0])}
      sx={{textAlign:'left',gap:1.5,py:1.25,px:1.5,borderRadius:'14px',border:1,bgcolor:'background.paper',borderColor:selected?'primary.main':'divider'}}>
      <Product item={rows[0]} label={name}/>
      <Typography aria-hidden sx={{fontSize:14,fontWeight:600,color:selected?'primary.main':'text.secondary',mr:-.75}}>Used</Typography>
      <TickIcon state={selected?'on':'off'} color={selected?'primary':'action'} sx={{fontSize:28}}/>
    </ButtonBase>:<TextField select fullWidth label={label} value={selected?.inventoryId??''}
      onChange={e=>pick(rows.find(row=>row.id===e.target.value))} sx={{'& .MuiSelect-select':{py:1.25}}}>
      <MenuItem value="">No stock used</MenuItem>
      {missing&&<MenuItem value={selected.inventoryId} disabled>{selected.name}</MenuItem>}
      {rows.map(row=><MenuItem key={row.id} value={row.id}><Product item={row}/></MenuItem>)}
    </TextField>}
    {selected&&(!part||supply==='spark-plugs')&&<NumberField label="Quantity used" decimal={!part} unit={used.unit}
      value={used.quantity} set={quantity=>change({...selected,quantity:quantity===null?null:quantity/used.rate})}/>}
  </Stack>;
}
export function ServiceStock({session,data,edit,task,step}:Props){
  const car=session.vehicleId;
  const shared=new Set(session.tasks.flatMap(({procedure})=>jobSupplies(procedure.id)).filter((key,index,all)=>all.indexOf(key)!==index));
  const fields=session.tasks.flatMap(({procedure})=>{
    const id=procedure.id;
    if(task?task!==id:session.work.taskStates[id]!=='done')return [];
    return jobSupplies(id).flatMap(key=>{
      if(step){
        // Some reminders repeat the whole kit. Offer the choice only at its first use.
        const first=procedure.steps.find(s=>installation[key]?.includes(s.id))??
          procedure.steps.find(s=>guidedStepExtras(car,id,s.id)?.fitment.includes(key));
        if(first?.id!==step)return [];
      }
      const selected=session.work.stockUsed?.find(item=>item.task===id&&item.key===key);
      const rows=data.entries.filter(row=>stockKey(row,car)===key&&((row.quantity??0)>0||selected?.inventoryId===row.id));
      if(!rows.length&&!selected)return [];
      return [<Picker key={id+'/'+key} task={id} rows={rows} supply={key} selected={selected} edit={edit} name={shared.has(key)?jobLabel(procedure).replace(/ change$/,''):undefined}/>];
    });
  });
  return fields.length?<Stack gap={1.25}>{fields}</Stack>:null;
}
export function UsedStock({session}:{session:Session}){
  if(!session.work.stockUsed?.length)return null;
  return <Box><Typography component="h2" fontWeight={650}>Parts and fluids used</Typography>
    {session.work.stockUsed.map(item=><Typography key={item.task+'/'+item.key} sx={{overflowWrap:'anywhere'}}>{usedLine(item)}</Typography>)}
  </Box>;
}
