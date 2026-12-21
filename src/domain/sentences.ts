// A paragraph of instructions as numbered steps (owner, 2026-12-21: "that instructional should be broken into
// steps/numbered list"). Splits after a sentence's full stop when the next sentence starts with a capital or a digit;
// abbreviations and decimals ("approx.", "0.5 mm", "U.S.") stay inside their sentence.
const abbreviation=/(?:\b(?:approx|e\.g|i\.e|etc|vs|no|fig|p|pp|min|max|U\.S)|\b[A-Z])\.$/i;
export function sentences(text:string):string[]{
  const parts:string[]=[];
  let current='';
  for(const piece of text.trim().split(/(?<=[.!?])\s+/)){
    current=current?current+' '+piece:piece;
    if(abbreviation.test(current.split(' ').at(-1)??''))continue;
    parts.push(current);current='';
  }
  if(current)parts.push(current);
  if(!text.trim())return [];
  // A piece that starts lower-case continues the sentence before it.
  return parts.reduce<string[]>((all,part)=>/^[a-z]/.test(part)&&all.length?[...all.slice(0,-1),all.at(-1)+' '+part]:[...all,part],[]);
}
