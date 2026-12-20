import {createHash} from 'node:crypto';
import {and,eq,inArray} from 'drizzle-orm';
import {z} from 'zod';
import {entry,localDate} from '../domain/model';
import {imagePath,orderImport,rockAutoNumber,type Assignment,type OrderImport,type OrderLine} from '../domain/rockauto';
import {db} from './db';
import {entries,stockMovements} from './schema';
import {RequestError} from './store';
import {loadFile,normalizeImage,put,readLimited,sha256} from './media';

const host='https://www.rockauto.com';
const lookup=host+'/orderstatus/';
const decode=(text:string)=>text.replace(/&(?:quot|amp|nbsp|lt|gt|#39|#x27);/gi,key=>({
  '&quot;':'"','&amp;':'&','&nbsp;':' ','&lt;':'<','&gt;':'>','&#39;':"'",'&#x27;':"'",
}[key.toLowerCase()]??key));
const plain=(html:string)=>decode(html.replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
const ids=(order:string,line:number,kind='stock')=>{
  const hex=createHash('sha256').update(`rockauto/${order}/${line}/${kind}`).digest('hex');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-5${hex.slice(13,16)}-8${hex.slice(17,20)}-${hex.slice(20,32)}`;
};

function vehicle(label:string):Assignment{
  if(/^2021 HONDA CR-?V 1\.5L\b/i.test(label))return 'crv';
  if(/^2021 TOYOTA CAMRY 2\.5L\b.*(?:ELECTRIC\/GAS|HYBRID)/i.test(label))return 'camry';
  return 'unassigned';
}

// These are product descriptions and package sizes, never evidence of factory fitment.
function classify(brand:string,sku:string,category:string,assignment:Assignment){
  const name=category.split(' : ').at(-1)!.trim();
  const product=(brand+' '+sku).toUpperCase();
  const info:Pick<OrderLine,'assignment'|'title'|'unit'|'state'|'category'>={assignment,title:name,unit:'each',state:'Part'};
  if(category.startsWith('Garage Equipment : ')){
    info.state='Tool';info.assignment='shared';
    if(name==='Funnel / Dispenser')info.title='Funnel';
    if(name==='Drain Pan')info.title='Drain pan';
  }else if(/\b(?:Fluid|Coolant|Antifreeze|Motor Oil)\b/i.test(name)){
    info.state='Fluid';info.unit='container';
  }
  if(name==='Motor Oil'||name==='Engine Oil')info.category='engine-oil';
  if(name==='Coolant / Antifreeze'||name==='Antifreeze / Coolant')info.category='engine-coolant';
  if(name==='Oil Filter')info.category='oil-filter';
  if(name==='Cabin Air Filter')info.category='cabin-filter';
  if(name==='Air Filter')info.category='engine-filter';
  if(name==='Spark Plug')info.category='spark-plugs';
  if(name==='Brake Fluid')info.category='brake-fluid';
  if(product==='BECK/ARNLEY 2521001'||product==='BECK/ARNLEY 2521002'){
    info.title=(sku==='2521001'?'Green':'Red')+' coolant concentrate';info.unit='gal';info.category='engine-coolant';
  }
  if(product==='IDEMITSU 30041114953'){info.title='CVTF Type H2';info.unit='5 qt jug';info.category='cvt-fluid';}
  if(product==='IDEMITSU 30040096953'){info.title='ATF Type TLS-LV';info.unit='5 qt jug';info.category='transaxle-fluid';}
  if(product==='BOSCH ESI6'){info.title='ESI6 brake fluid';info.unit='1 qt can';}
  return info;
}
const unreadable='RockAuto did not return a complete shipped parts list. Check the order and try again.';
export function parseRockAuto(html:string,order:string):OrderImport{
  const lines:OrderLine[]=[];
  let label='',category='';
  // RockAuto repeats the car and category headers for each separate shipment.
  // Its shipped line ID stays with the order. Listing numbers change with display order.
  for(const block of html.split(/(?=<tr\s+(?:class="(?:car|pt)"|id="shipped_line\d+"))/i)){
    if(/^<tr\s+class="car"/i.test(block)){label=plain(block.split('</tr>',1)[0]);category='';continue;}
    if(/^<tr\s+class="pt"/i.test(block)){category=plain(block.split('</tr>',1)[0]);continue;}
    const line=block.match(/^<tr\s+id="shipped_line(\d+)"/i);
    if(!line)continue;
    const raw=block.match(/id="listing_data_supplemental\[\d+\]"\s+value="([^"]+)"/i)?.[1];
    const qty=block.match(/<td class="tight part\d+"[^>]*>\s*(\d+)\s*<\/td>/i)?.[1];
    if(!raw||!qty||!category||!label)throw new RequestError(unreadable);
    let listing;
    try{listing=JSON.parse(decode(raw));}catch{throw new RequestError(unreadable);}
    const brand=listing?.catalogname,sku=listing?.partnumber;
    if(typeof brand!=='string'||typeof sku!=='string')throw new RequestError(unreadable);
    const image=imagePath.safeParse(decode(block.match(/<img id="inlineimg\[\d+\]"[^>]*?src="([^"]+)"/i)?.[1]??''));
    const product=block.match(/\/en\/moreinfo\.php\?pk=(\d+)/i)?.[1];
    lines.push({line:Number(line[1]),brand,sku,quantity:Number(qty),vehicleLabel:label,product,
      image:image.success?image.data:undefined,...classify(brand,sku,category,vehicle(label))});
  }
  const parsed=orderImport.safeParse({order,date:localDate(),lines});
  if(!parsed.success||lines.length!==(html.match(/id="listing_data_supplemental\[\d+\]"/gi)??[]).length)
    throw new RequestError(unreadable);
  return parsed.data;
}

export async function lookupOrder(input:unknown){
  const {link,contact}=z.object({link:z.string().max(2048),contact:z.string().trim().min(1).max(80)}).parse(input);
  const order=rockAutoNumber(link);
  if(!order)throw new RequestError('Paste the RockAuto order status link with its order number.');
  // Never request a user-supplied URL. Contact details and session cookies live for this lookup only.
  const cookies=new Map<string,string>();
  const url=lookup+'?ordernum='+order;
  const signal=AbortSignal.timeout(20000);
  const fetchPage=async(post=false)=>{
    const response=await fetch(post?lookup+'orderstatus.php':url,{method:post?'POST':'GET',
      body:post?new URLSearchParams({action:'lookup',ordernum:order,emailorphone:contact,lookup:'Find Order'}):undefined,
      headers:{Cookie:[...cookies].map(([key,value])=>key+'='+value).join('; '),Referer:url},
      cache:'no-store',redirect:'manual',signal});
    for(const raw of response.headers.getSetCookie()){
      const pair=raw.split(';',1)[0],at=pair.indexOf('=');
      if(at>0)cookies.set(pair.slice(0,at),pair.slice(at+1));
    }
    return response;
  };
  let html;
  try{
    const start=await fetchPage();await start.body?.cancel();
    let response=await fetchPage(true);
    if([302,303].includes(response.status)){await response.body?.cancel();response=await fetchPage();}
    if(!response.ok)throw new Error();
    html=(await readLimited(response,6*1024*1024)).toString('utf8');
  }catch{throw new RequestError('Could not reach RockAuto. Try again later.',502);}
  if(!html.includes('id="shipped_line'))throw new RequestError('No shipped items found. Check the email or phone number and order status on RockAuto.');
  const result=parseRockAuto(html,order);
  const existing=await db().select({id:entries.id}).from(entries).where(inArray(entries.id,result.lines.map(line=>ids(order,line.line))));
  return {...result,existing:result.lines.filter(line=>existing.some(row=>row.id===ids(order,line.line))).map(row=>row.line)};
}

async function thumbnail(path:string){
  try{
    const response=await fetch(host+imagePath.parse(path),{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(9000)});
    if(!response.ok)return;
    return (await normalizeImage(await readLimited(response,3*1024*1024))).thumb;
  }catch{return;}
}

export async function importOrder(input:unknown,fetchPhoto=thumbnail){
  const {order,date,lines}=orderImport.parse(input);
  const existing=await db().select({id:entries.id}).from(entries).where(inArray(entries.id,lines.map(row=>ids(order,row.line))));
  const pending=lines.filter(row=>!existing.some(saved=>saved.id===ids(order,row.line)));
  // Fetch only vendor product images, outside the transaction. Never store the order page or login details.
  const images=new Map<number,Buffer>();
  for(let i=0;i<pending.length;i+=2)await Promise.all(pending.slice(i,i+2).map(async row=>{
    const image=row.image&&await fetchPhoto(row.image);
    if(image)images.set(row.line,image);
  }));
  return db().transaction(async tx=>{
    let added=0,photos=0;
    for(const row of pending.sort((a,b)=>a.line-b.line)){
      const id=ids(order,row.line);
      // Entries require a vehicle FK. Shared and unassigned rows have one physical record
      // and are selected by scope in both views, independent of the anchor vehicle.
      const vehicleId=row.assignment==='camry'?'camry':'crv';
      const scope=row.assignment==='shared'||row.assignment==='unassigned'?row.assignment:'vehicle';
      const image=images.get(row.line);
      const data=entry.parse({id,vehicleId,kind:'inventory',date,title:row.title,sku:row.sku,
        state:row.state,quantity:row.quantity-(row.used??0),unit:row.unit,cents:row.cents??null,vendor:'RockAuto',
        odometer:null,notes:'',component:'',position:'',revision:0,
        link:row.product?host+'/en/moreinfo.php?pk='+row.product:'',
        purchase:{order,line:row.line,brand:row.brand,ordered:row.quantity,scope,category:row.category,
          image:row.image,hash:image?sha256(image):undefined}});
      const [inserted]=await tx.insert(entries).values({id,vehicleId,kind:'inventory',data}).onConflictDoNothing().returning({id:entries.id});
      if(!inserted)continue;
      if(image){await put(id,'thumb',image);photos++;}
      if(row.used)await tx.insert(stockMovements).values({id:ids(order,row.line,'used'),vehicleId,inventoryId:id,amount:String(row.used)}).onConflictDoNothing();
      added++;
    }
    return {added,photos,skipped:lines.length-added};
  });
}
export async function stockPhoto(id:string){
  const [row]=await db().select().from(entries).where(and(eq(entries.id,id),eq(entries.kind,'inventory')));
  const hash=row?.data.product?.photo??row?.data.purchase?.hash;
  if(!hash)throw new RequestError('Product photo not found.',404);
  const bytes=await loadFile(id,'thumb');
  if(sha256(bytes)!==hash)throw new RequestError('Product photo not found.',404);
  return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'image/webp','Cache-Control':'private, max-age=86400'}});
}
