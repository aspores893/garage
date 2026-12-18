// Torque in ft-lbs (owner, 2026-12-08: "can you use ft-lbs as the unit"). The manufacturer's N·m value stays the
// source; ft-lbs is its conversion, whole numbers from 10 up and one decimal below.
const ftLbPerNm=0.737562;
export function wrenchLimit(nm:number|undefined){
  return nm===undefined?null:Number((nm*ftLbPerNm).toFixed(6));
}
export function toNm(lbFt:number){
  return lbFt/ftLbPerNm;
}
export function ftlb(nm:number){
  const value=nm*ftLbPerNm;
  return value<10?String(Math.round(value*10)/10):String(Math.round(value));
}
/** The unit with a non-breaking space before it and a non-breaking hyphen, so "8.9 ft-lbs" never wraps. */
export const unit='\u00a0ft\u2011lbs';
/** "40 N·m" or "40 N·m (30 lbf·ft)" anywhere in a text becomes "30 ft-lbs". */
export function torqueText(text:string){
  // Older snapshots already include the converted value.
  return text.replace(/(ft[-\u2011]lbs)\s*\(\d+(?:\.\d+)?\s+N·m\)/g,'$1')
    .replace(/(\d+(?:\.\d+)?)\s+N·m(?: \((?:\d+(?:\.\d+)?) lbf·ft\))?/g,(_,nm:string)=>`${ftlb(Number(nm))}${unit}`);
}
/** Every string in generated content, with torque in ft-lbs. Ids and numbers are untouched. */
export function withTorque<T>(value:T):T{
  if(typeof value==='string')return (value.includes('N·m')?torqueText(value):value) as T;
  if(Array.isArray(value))return value.map(withTorque) as T;
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,withTorque(item)])) as T;
  return value;
}
