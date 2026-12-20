// One set of tool groups for Prepare and Inventory > Tools (owner, 2026-12-20: "keep them in categories, like lifting"),
// in the order they're gathered. A tool the work uses up (rags, paper towels, brake cleaner) is a supply instead.
const groups:[string,RegExp][]=[
  ['Lifting',/jack|\bstands?\b|chock|creeper|ramp/i],
  ['Hand tools',/wrench|socket|ratchet|screwdriver|pliers|hex key|torx|\bbit\b|fastener tool|square-drive|clip/i],
  ['Draining and filling',/drain pan|funnel|drain hose|extractor|pump|measuring container|catch|collection bottle|bleed hose|splash pad|oil container|tubing/i],
  ['Gauges and testers',/gauge|tester|scan tool|techstream/i],
  ['Safety',/safety glasses|face shield|gloves/i],
];
export const toolGroupNames=[...groups.map(([label])=>label),'Other tools'];
const usedUp=/^(rags?|paper towels|brake cleaner)\b/i;
/** The tool's group, or null for a supply the work uses up. */
export function toolGroup(title:string){
  if(usedUp.test(title))return null;
  return groups.find(([,pattern])=>pattern.test(title))?.[0]??'Other tools';
}
