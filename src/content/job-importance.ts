// Why a job matters, as a tag on its row in the plan (owner, 2026-12-12: "tags in chips … critical, important"). Hand-authored;
// it never changes what is due or when. Only safety jobs are tagged: a tag on almost every row (most jobs prevent wear or
// damage) would say nothing.
export type Importance='safety';
const safety=['brake-visual','brakes','hoses','steering','suspension','ball','tires','wipers','lights','floor','brake-fluid','pads-replace','pads-front','pads-rear',
  'chassis','fuel','fuel-toyota','exhaust'];
export function importance(taskId:string):Importance|undefined{
  return safety.includes(taskId)?'safety':undefined;
}
export const importanceLabels:Record<Importance,string>={safety:'Safety'};
