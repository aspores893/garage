// Product documentation (owner, 2026-12-20): manuals, data sheets and specification pages for the products in
// inventory. A document belongs to the catalog product (maker and model or part number), never to one inventory row or a
// service requirement, so every row of the same product shares it.
import { z } from 'zod';
import type { Entry } from './model';

export const documentTypes=['manual','instructions','tds','sds','specifications','installation','parts-diagram'] as const;
export type DocumentType=typeof documentTypes[number];
export const documentTypeNames:Record<DocumentType,string>={
  manual:'Owner’s manual',instructions:'Operating instructions',tds:'Technical data sheet',sds:'Safety data sheet',
  specifications:'Specifications',installation:'Installation instructions','parts-diagram':'Parts diagram',
};

const httpsUrl=z.string().trim().max(2000).url().refine(value=>value.startsWith('https://'),'Use an https:// link.');
/** What the owner edits. The cached file (sha256, size, retrieval date) is set by the server only. */
export const documentInput=z.object({
  id:z.string().uuid(),
  productKey:z.string().trim().min(3).max(200),
  type:z.enum(documentTypes),
  title:z.string().trim().max(160).default(''),
  url:httpsUrl.optional(),
  /** As printed on the document ("Rev 22b"), when known. Harbor Freight keeps several revisions of one SKU's manual. */
  documentRevision:z.string().trim().max(40).optional(),
  upc:z.string().trim().regex(/^\d{8,14}$/,'A UPC is 8 to 14 digits.').optional(),
  revision:z.number().int().nonnegative(),
}).strict();
export type DocumentInput=z.infer<typeof documentInput>;
export type ProductDocument=DocumentInput&{file?:{sha256:string;size:number;retrievedOn:string}};

const normal=(text:string)=>text.toLowerCase().replace(/[^a-z0-9]+/g,'');
/** The catalog product an inventory row is: its maker and its model, part number or SKU ("daytona/70482"). Rows without
 * a maker or number use the title, so a document can still be attached. */
export function productKey(row:Pick<Entry,'title'|'sku'|'product'|'purchase'>){
  const maker=normal(row.product?.maker||row.purchase?.brand||'');
  const number=normal(row.product?.model||row.sku||'')||normal(row.title);
  return (maker||'unbranded')+'/'+number;
}

/** True when a part number names the same product as a row: equal once punctuation is dropped, or one extends the other
 * by a suffix ("ESI6" and "ESI6-32N", "30040096953" and "30040096-95300C020"). Short numbers must match exactly. */
export function samePart(a:string,b:string){
  const x=normal(a),y=normal(b);
  if(!x||!y)return false;
  if(x===y)return true;
  const [short,long]=x.length<y.length?[x,y]:[y,x];
  return short.length>=4&&long.startsWith(short);
}
/** The stored JSON: what the owner edits, plus when the PDF was cached. */
export type ProductDocumentData=Omit<DocumentInput,'id'|'productKey'|'revision'>&{retrievedOn?:string};
