'use client';
import {CheckBox,CheckBoxOutlineBlank} from '@mui/icons-material';
import {Box,ButtonBase,MenuItem,Stack,TextField,Typography} from '@mui/material';
import type {Entry,Session,Work} from '../domain/model';
import {jobSupplies} from '../domain/preparation';
import {measure,stockKey,stockName,usedLine,type Usage} from '../domain/stock';
import {supplyNames,supplyType,type SupplyKey} from '../domain/supplies';
import {guidedStepExtras} from '../content/guided';
import {NumberField} from './common';
import {ProductPhoto} from './stock';
import type {Overview} from './api';
import {jobLabel,lowerFirst} from './journey-steps';

// Pick at installation or refill. The saved fitment can also appear earlier, during removal.
const installation:Partial<Record<SupplyKey,string[]>>={
  'spark-plugs':['install-plugs'],'battery-12v':['swap-battery'],'brake-fluid':['reservoir','brake-reservoir'],
  'transaxle-drain-gasket':['drain'],'transaxle-fill-gasket':['fill'],
  'cvt-check-seal':['fill-cvt'],'cvt-drain-washer':['drain-cvt'],'engine-coolant':['fill','fill-to-max'],
};
type Props={session:Session;data:Overview;edit:(update:(work:Work)=>Work)=>void;task?:string;step?:string};
function Product({item}:{item:Entry}){
  return <Stack direction="row" alignItems="center" gap={1} width="100%">
    <ProductPhoto row={item} size={38}/>
    <Typography flex={1} variant="body2" fontWeight={600} sx={{overflowWrap:'anywhere',whiteSpace:'normal'}}>{stockName(item)}</Typography>
    {/* What's on the shelf, not what was used (cleanup plan chunk 5: "×10" read as ten washers used). */}
    <Typography variant="body2" color="text.secondary" sx={{whiteSpace:'nowrap'}}>{item.state==='Fluid'?measure(item.unit,item.quantity).quantity+' '+measure(item.unit,item.quantity).unit:item.quantity} in stock</Typography>
  </Stack>;
}
function Picker({rows,task,supply,selected,edit,job}:{rows:Entry[];task:string;supply:SupplyKey;selected?:Usage;edit:Props['edit'];
  /** The job's name, when two jobs in the visit use the same supply (the Camry's engine and inverter coolant). */job?:string}){
  const part=supplyType(supply)==='Part';
  const label=supplyNames[supply]+' used'+(job?' for the '+lowerFirst(job):'');
  const change=(value?:Usage)=>edit(work=>{
    const rest=(work.stockUsed??[]).filter(item=>item.task!==task||item.key!==supply);
    return {...work,stockUsed:value?[...rest,value]:rest};
  });
  const pick=(row?:Entry)=>change(row&&{task,key:supply,inventoryId:row.id,name:stockName(row),unit:row.unit,quantity:part&&supply!=='spark-plugs'?1:null});
  const used=measure(selected?.unit??'',selected?.quantity??null);
  const missing=selected&&!rows.some(row=>row.id===selected.inventoryId);
  return <Stack gap={1} my={1.25}>
    {rows.length===1&&!missing?<ButtonBase aria-label={label} aria-pressed={!!selected} onClick={()=>pick(selected?undefined:rows[0])}
      sx={{textAlign:'left',gap:.75,py:.75,px:1,borderRadius:'10px',border:1,borderColor:selected?'primary.main':'divider'}}>
      <Box flex={1}><Typography variant="caption" color="text.secondary">{label}</Typography><Product item={rows[0]}/></Box>
      {selected?<CheckBox color="primary"/>:<CheckBoxOutlineBlank color="action"/>}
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
      return [<Picker key={id+'/'+key} task={id} rows={rows} supply={key} selected={selected} edit={edit} job={shared.has(key)?jobLabel(procedure):undefined}/>];
    });
  });
  return fields.length?<Box>{fields}</Box>:null;
}
export function UsedStock({session}:{session:Session}){
  if(!session.work.stockUsed?.length)return null;
  return <Box><Typography component="h2" fontWeight={650}>Parts and fluids used</Typography>
    {session.work.stockUsed.map(item=><Typography key={item.task+'/'+item.key} sx={{overflowWrap:'anywhere'}}>{usedLine(item)}</Typography>)}
  </Box>;
}
