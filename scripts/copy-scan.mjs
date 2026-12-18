// Owner-facing copy scan (garage-copy skill, docs/EDITORIAL_STYLE_GUIDE.md): finds narration of the screen, AI writing
// tics, banned tone, internal terms and common-sense reminders in the generated guide text and in the UI strings.
// It lists candidates; a person (or agent) judges each one in its rendered screen. Usage:
//   node scripts/copy-scan.mjs [--strict] [file...]      (default: guided-research.json, src/ui, src/content/*.ts)
// --strict exits 1 when a strong rule matches (weak rules are listed with "weak").
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join,relative} from 'node:path';

const root=new URL('../',import.meta.url).pathname;
const args=process.argv.slice(2),strict=args.includes('--strict');
const files=args.filter(a=>!a.startsWith('--'));

/** [rule, pattern, weak?] — weak rules are often fine; check them in context. */
const RULES=[
  ['narrates the screen',/\b((see|shown|listed|as) (below|above)|(button|list|photo|card|section|link)s? (below|above)|this (screen|page|section|list) (shows|lets|has)|here you can|you can (find|tap|use) the|use the (button|toggle|menu)|tap (here|on|the (button|card|photo|mark|link|row))|click (the|on|here))\b/i],
  ['announces or wraps up',/\b(let's|let us|get started|you're all set|all set!|here's (what|how)|that's it|in summary|overall,|ultimately,|in short)\b/i],
  ['sales or filler tone',/\b(seamless(ly)?|effortless(ly)?|simply|quickly and easily|stay on top|at a glance|your journey|peace of mind|hassle|powerful|amazing|great job|awesome)\b/i],
  ['stock AI words',/\b(delve|crucial|robust|leverage|utili[sz]e|pivotal|comprehensive|additionally|furthermore|moreover|in order to|ensure that|showcase|testament|landscape)\b/i],
  ['reminder or nudge',/\b(don't forget|remember to|make sure to|be sure to|note that|please note|keep in mind|it's important to)\b/i],
  ['common-sense reminder',/\b(level (ground|surface|floor)|driveway|wear (gloves|safety glasses)|put the car in park|safety first)\b/i],
  ['internal term',/\b(session|draft|entity|provenance|schema|snapshot|fixture|revision|asset id|crosswalk|requirement key|sub-?step)\b/i],
  ['not X but Y',/\b(not just|not only|rather than simply|less \w+, more)\b/i,true],
  ['copula avoidance',/\b(serves as|serve as|boasts|stands as|acts as a)\b/i],
  ['-ing tail',/, (ensuring|making|allowing|helping|highlighting|keeping|giving|letting|providing|preventing|reducing)\b/i,true],
  ['nominalization',/\b(the (removal|installation|confirmation|verification|inspection|identification|replacement|application) of)\b/i,true],
  ['maker attribution',/\b(Toyota|Honda) (specifies|recommends|says|states)\b/,true],
  ['decorative middle dot',/ · /],
  ['em dash',/—/,true],
  ['label: consequence',/^[A-Z][a-z][^:.]{1,38}: [a-z]/,true],
  ['pronoun-led fragment',/^(Its|It's|They're|Theirs) /,true],
];

const owner=new Set(['label','title','instruction','detail','stop','normal','trouble','text','note','caption','reason','modeReason','fallback']);
const hits=[];
function check(text,where){
  if(!/[a-z]{2,} [a-z]{2,}/i.test(text))return;
  for(const [rule,pattern,weak] of RULES){
    const m=text.match(pattern);
    if(m)hits.push({where,rule,weak:!!weak,match:m[0],text:text.length>110?text.slice(0,107)+'…':text});
  }
}
function walkJson(value,path,file){
  if(typeof value==='string'){if(owner.has(path.at(-1))||path.includes('checklist')||path.includes('specs'))check(value,`${file} ${path.join('.')}`);return;}
  if(Array.isArray(value))value.forEach((v,i)=>walkJson(v,[...path,String(i)],file));
  else if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))walkJson(v,[...path,k],file);
}
function scanSource(file){
  const lines=readFileSync(file,'utf8').split('\n');
  lines.forEach((line,i)=>{
    if(/^\s*(\/\/|\*|\/\*|import )/.test(line))return;
    const where=`${relative(root,file)}:${i+1}`;
    // JSX text and string literals with at least two words.
    for(const m of line.matchAll(/>([^<>{}]*[A-Za-z][^<>{}]*)</g))check(m[1].trim(),where);
    for(const m of line.matchAll(/(['"`])((?:(?!\1)[^\\]|\\.)*?)\1/g))if(/\s/.test(m[2])&&!/^[\w-]+:/.test(m[2])&&!/[{}();=]/.test(m[2]))check(m[2],where);
  });
}
const list=files.length?files.map(f=>join(root,f)):[
  join(root,'src/content/guided-research.json'),
  ...readdirSync(join(root,'src/ui')).filter(f=>f.endsWith('.tsx')).map(f=>join(root,'src/ui',f)),
  ...readdirSync(join(root,'src/content')).filter(f=>f.endsWith('.ts')).map(f=>join(root,'src/content',f)),
];
for(const file of list){
  if(!statSync(file).isFile())continue;
  if(file.endsWith('.json'))walkJson(JSON.parse(readFileSync(file,'utf8')),[],relative(root,file));
  else scanSource(file);
}
const strong=hits.filter(h=>!h.weak);
for(const h of [...strong,...hits.filter(h=>h.weak)])console.log(`${h.where}  [${h.rule}${h.weak?', weak':''}] "${h.match}"  ${h.text}`);
console.log(`\n${strong.length} to check, ${hits.length-strong.length} weak`);
if(strict&&strong.length)process.exit(1);
