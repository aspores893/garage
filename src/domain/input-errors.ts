import type {ZodError} from 'zod';

const fieldNames:Record<string,string>={
  odometer:'Odometer',asOf:'Reading date',date:'Service date',inService:'In-service date',
  title:'Name',frontSize:'Front tire size',rearSize:'Rear tire size',frontPsi:'Front cold pressure',
  rearPsi:'Rear cold pressure',installedMiles:'Installation odometer',installedDate:'Tire installation date',
  quantity:'Quantity',amount:'Quantity used',unit:'Units',notes:'Notes',oilLife:'Oil life',cents:'Cost',
  sku:'Part number',vendor:'Vendor',resolvedOn:'Date resolved',reason:'Reason',trim:'Trim',details:'Equipment details',
  tireModel:'Tire brand and model',preferences:'Other preferences',position:'Position',followUp:'Follow-up',
};

export function inputError(error:ZodError){
  const [issue]=error.issues;
  if(!issue)return 'Check your entries and try again.';
  const key=String(issue.path.at(-1)??'');
  if(key==='vin')return 'Enter a 17-character VIN without I, O or Q, or leave it blank.';
  if(key==='link')return 'Enter a link that starts with https:// or http://, or leave it blank.';
  if(key==='asOf'&&issue.code==='custom')return 'Enter the odometer and its reading date together.';
  const name=fieldNames[key];
  if(!name)return 'Check your entries and try again.';
  if(issue.code==='too_small'){
    if(issue.origin==='string')return `Enter ${name.toLowerCase()}.`;
    return `${name} must be ${issue.inclusive?'at least':'greater than'} ${issue.minimum}.`;
  }
  if(issue.code==='too_big'){
    if(issue.origin==='string')return `Keep ${name.toLowerCase()} to ${issue.maximum} characters or fewer.`;
    return `${name} must be ${issue.maximum} or less.`;
  }
  if(issue.code==='invalid_format'&&issue.format==='date')return `Enter a valid date for ${name.toLowerCase()}.`;
  return `Check ${name.toLowerCase()} and try again.`;
}
