// Car wash suggestion (owner, 2026-12-12: "add wash car as a suggestion after 2 weeks have passed"). Not maintenance:
// it never enters the plan or the history, it only shows on the Garage home.
export const washDays=14;

const day=(date:string)=>Date.parse(date+'T00:00:00Z')/864e5;

/** Whether to suggest a wash on `asOf`, and how many days since the last one (null when none is recorded). */
export function washSuggestion(washedOn:string|null|undefined,asOf:string){
  const days=washedOn?Math.round(day(asOf)-day(washedOn)):null;
  return {due:days===null||days>=washDays,days};
}
