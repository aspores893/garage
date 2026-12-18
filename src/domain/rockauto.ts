import {z} from 'zod';
import {supplyKey} from './supplies';

export const canShareStock=(state:string)=>state!=='Part';
export const assignment=z.enum(['camry','crv','shared','unassigned']);
export type Assignment=z.infer<typeof assignment>;
export const imagePath=z.string().max(250).regex(/^\/info\/\d+\/[\w .,+()%-]+\.(?:jpg|jpeg|png|webp)$/i).refine(path=>!/%(?:2f|5c|2e|25)/i.test(path));
export const orderNumber=z.string().regex(/^\d{5,12}$/);
export const purchase=z.object({
  order:orderNumber,line:z.number().int().positive(),brand:z.string().trim().min(1).max(80),
  ordered:z.number().positive().max(1e7),scope:z.enum(['vehicle','shared','unassigned']),
  category:supplyKey.optional(),image:imagePath.optional(),hash:z.string().regex(/^[a-f0-9]{64}$/).optional(),
});
export const orderLine=z.object({
  line:purchase.shape.line,brand:purchase.shape.brand,sku:z.string().trim().min(1).max(80),
  title:z.string().trim().min(1).max(160),quantity:purchase.shape.ordered,unit:z.string().min(1).max(35),
  state:z.enum(['Part','Tool','Fluid','Consumable']),assignment,category:supplyKey.optional(),
  image:imagePath.optional(),product:z.string().regex(/^\d{1,12}$/).optional(),
  cents:z.number().int().nonnegative().max(1e8).optional(),used:z.number().min(0).optional(),
  vehicleLabel:z.string().max(160).optional(),
}).refine(row=>!row.used||row.used<=row.quantity).refine(row=>row.assignment!=='shared'||canShareStock(row.state));
export const orderImport=z.object({order:orderNumber,date:z.iso.date(),lines:z.array(orderLine).min(1).max(150)})
  .refine(input=>new Set(input.lines.map(row=>row.line)).size===input.lines.length);
export type OrderLine=z.infer<typeof orderLine>;
export type OrderImport=z.infer<typeof orderImport>;
export type Preview=OrderImport&{existing:number[]};

export function rockAutoNumber(link:string){
  try{
    const url=new URL(link.trim());
    if(url.protocol!=='https:'||!['www.rockauto.com','rockauto.com'].includes(url.host)||url.username||url.password||
      !/^\/orderstatus(?:\/orderstatus\.php|\/)?$/.test(url.pathname))return;
    const number=orderNumber.safeParse(url.searchParams.get('ordernum'));
    return number.success?number.data:undefined;
  }catch{return;}
}
