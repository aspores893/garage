// Maintenance needs evaluation: the single source of "what does this vehicle need".
// Pure and framework-free. Server, Garage, planner and review all consume this result.
// Contract owner: lead. Policy and semantics: docs/PLANNING-CONTRACTS.md.
import { flagNames, resultKey, type Deferral, type Entry, type Flag, type MinderObservation, type OdometerReading, type Session, type Vehicle, type VehicleId } from './model';
import { cornerNames } from './rotation';
import { tireStep, treadZones } from './tire-inspection';
import { catalog,offeredTask } from '../content/catalog';
import generated from '../content/schedule-rules.json';
import carePolicyFile from '../content/care-policy.json';

/** User-facing groups. Derived from basis + timing; see docs/PLANNING-CONTRACTS.md §2. */
export type NeedCategory =
  | 'due'          // manufacturer-required, due now
  | 'overdue'      // manufacturer-required, past due on documented evidence
  | 'upcoming'     // manufacturer-required, next within the planning horizon
  | 'conditional'  // manufacturer requirement that applies only under a condition the owner has not confirmed
  | 'condition'    // condition-based: open findings / concerns
  | 'optional'     // optional preventive / ongoing owner care from the manufacturer's owner guidance
  | 'unknown';     // status cannot be established (history, time basis or odometer unknown)

export type NeedBasis = 'toyota-schedule' | 'honda-minder' | 'honda-time' | 'condition-branch' | 'finding' | 'owner-care' | 'owner-routine';

export type Confidence =
  | 'established'          // computed from documented events and a known basis
  | 'estimated'            // anchored on a proxy (e.g. Honda 12-month oil anchored on a documented oil change rather than a reset)
  | 'history-unknown'      // no documented completion for this operation
  | 'time-basis-unknown'   // a month-based trigger cannot be computed (in-service date unknown)
  | 'odometer-unknown';    // no reading to evaluate mileage

export type SourceRef = { id: string; page?: number | string; label?: string };

export type LastPerformed = {
  sessionId: string; date: string; odometer: number | null;
  evidence: 'guided' | 'recorded' | 'shop-document' | 'import';
  provider: string;            // '' when DIY/unknown
  qualifier?: string;          // e.g. 'replaced-or-cleaned' preserved from the source record
};

export type NeedItem = {
  /** Stable key, e.g. 'camry:toyota:oil-filter', 'crv:minder:B:oil-filter', 'crv:time:brake-fluid', 'finding:<uuid>'. */
  requirementKey: string;
  taskId: string;               // catalog key (src/content/catalog.ts); '' for a finding with no catalog task
  operationIds: string[];       // research IDs (T-*/H-*) via the generated crosswalk
  title: string;
  category: NeedCategory;
  basis: NeedBasis;
  confidence: Confidence;
  /** Short natural-language reasons, most important first. No UI narration. */
  reasons: string[];
  due: { miles: number | null; date: string | null; milestone: number | null; minderCode: string | null };
  remaining: { miles: number | null; days: number | null } | null;
  lastPerformed: LastPerformed | null;
  /** Earlier required points with no record (e.g. 75,000-mi rotation). Informational only. */
  gaps: { milestone: number | null; date: string | null }[];
  condition: Flag | null;       // for 'conditional' and confirmed condition branches
  /** Every applicable condition for a conditional item, most likely first (condition is the first). */
  conditions?: Flag[];
  findingId: string | null;
  deferral: Pick<Deferral, 'id' | 'reason' | 'deferredOn' | 'untilDate' | 'untilMiles'> | null;
  performer: 'diy' | 'professional' | 'either';
  /** Pre-select in the planner. Due/overdue/condition items and recommended care, when not deferred. */
  defaultSelected: boolean;
  sources: SourceRef[];
  /** Owner-care cadence exactly as the research states it (optional items only). */
  cadence?: string | null;
  /** Toyota point beyond the last printed milestone (research post-120k projection). */
  projected?: boolean;
  /** Recommended care (src/content/care-policy.json, app policy, not a manufacturer interval) whose interval is reached or has no record. */
  recommended?: boolean;
};

export type NeedsBlocker =
  | { kind: 'enter-odometer' }
  | { kind: 'stale-odometer'; observedOn: string; days: number }
  | { kind: 'in-service-unknown'; hint: string | null }   // hint e.g. 'Pre-delivery inspection on record: 2021-05-25' (never auto-applied)
  | { kind: 'enter-minder-code' }
  | { kind: 'minder-stale'; observedOn: string };

export type NeedsInput = {
  vehicle: Vehicle;
  asOf: string;                                   // local ISO date
  odometer: OdometerReading | null;               // latest effective reading (may be newer than vehicle cache)
  minder: MinderObservation | null;               // latest Honda observation; always null for camry
  sessions: Session[];                            // all sessions for the vehicle (drafts ignored for completion)
  entries: Entry[];                               // issues etc. (open issues -> condition items)
  deferrals: Deferral[];                          // open deferrals
  /** Earliest documented event date, used only as a hint for the in-service blocker. */
  earliestRecordDate?: string | null;
};

export type NeedsResult = {
  vehicleId: VehicleId;
  asOf: string;
  odometer: { miles: number; observedOn: string; source: OdometerReading['source'] } | null;
  minder: { rawCode: string; oilLifePct: number | null; observedOn: string } | null;
  items: NeedItem[];
  /** Last documented performance per catalog task (for "miles and time since"). */
  lastDocumented: Record<string, LastPerformed>;
  blockers: NeedsBlocker[];
  /** App policy constants actually applied, labelled as app policy (not manufacturer rules). */
  policy: NeedsPolicy;
  counts: Record<NeedCategory, number>;
};

export type NeedsPolicy = {
  dueEarlyMiles: number;      // an item becomes 'due' this many miles before its point
  overdueGraceMiles: number;  // and 'overdue' this many miles after
  dueEarlyDays: number;
  overdueGraceDays: number;
  upcomingHorizonMiles: number;
  upcomingHorizonDays: number;
  staleOdometerDays: number;
  staleMinderDays: number;
};


// ---------------------------------------------------------------------------------------------
// Implementation. Manufacturer rules come only from the generated crosswalk (scripts/integrate-schedule.mjs).

type TaskList = { operations: string[]; tasks: string[] };
type Milestone = TaskList & { miles: number; months: number; page: number; url: string; source: string; conditional: Partial<Record<Flag, TaskList>> };
type Rules = {
  coSatisfaction: { task: string; satisfies: string }[];
  camry: {
    milestones: Milestone[];
    longTerm: { operation: string; task: string; firstMiles: number; firstMonths: number; subsequentMiles: number; subsequentMonths: number; source: string; page: number }[];
    longTermTasks: string[];
    projection: { lastPrinted: number; cycleMiles: number; notProjectedOperations: string[]; notProjectedTasks: string[] };
    globalOverrides: (TaskList & { flag: Flag; intervalMiles: number; intervalMonths: number; source: string; page: number })[];
    unconfirmedListed: Flag[];
    ownerCare: OwnerCare[];
    crosswalk: Record<string, string>;
    performer: Record<string, NeedItem['performer']>;
  };
  crv: {
    source: string;
    codes: Record<string, TaskList>;
    exceptions: (TaskList & { kind: 'months-after-reset' | 'condition-interval' | 'fixed-miles' | 'unrepresented'; trigger: string; source: string; months?: number; miles?: number; flag?: Flag; resetCodes?: string[] })[];
    ownerCare: OwnerCare[];
    crosswalk: Record<string, string>;
    performer: Record<string, NeedItem['performer']>;
  };
};
type OwnerCare = { task: string; operations: string[]; cadence: string | null; sources: SourceRef[] };
export const scheduleRules = generated as unknown as Rules;
type CarePolicy = { label: string; serviceRoutine: {oilMiles: number; intervals: {id: string; title: string; tasks: Record<VehicleId, string[]>; miles: number}[]};
  items: { task: string; title: string; everyMiles: number; everyMonths: number; why: string; research: string }[] };
/** Owner-requested routine care intervals. App policy, not manufacturer intervals. */
export const carePolicy = carePolicyFile as CarePolicy;

/** App policy (not manufacturer rules). docs/PLANNING-CONTRACTS.md §2. */
export const defaultNeedsPolicy: NeedsPolicy = {
  dueEarlyMiles: 1000, overdueGraceMiles: 1000, dueEarlyDays: 30, overdueGraceDays: 30,
  upcomingHorizonMiles: 5000, upcomingHorizonDays: 183, staleOdometerDays: 30, staleMinderDays: 30,
};

export function addMonths(date: string, months: number) {
  const [year, month, day] = date.split('-').map(Number);
  const last = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, last))).toISOString().slice(0, 10);
}
const dayNumber = (date: string) => Math.round(Date.parse(date + 'T00:00:00Z') / 864e5);
const addDays = (date: string, days: number) => new Date(Date.parse(date + 'T00:00:00Z') + days * 864e5).toISOString().slice(0, 10);
const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);
const mi = (miles: number) => miles.toLocaleString('en-US');
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
/** Whole calendar months elapsed, e.g. '4 months ago'. */
function monthsAgo(date: string, asOf: string) {
  let months = 0;
  while (addMonths(date, months + 1) <= asOf) months++;
  return months ? `${plural(months, 'month')} ago` : `on ${date}`;
}

/** Toyota milestone (printed, or projected beyond the last printed one) with tasks per condition. */
export function toyotaPoint(miles: number) {
  const {milestones, projection, globalOverrides} = scheduleRules.camry;
  if (miles <= 0 || miles % 5000) return null;
  const projected = miles > projection.lastPrinted;
  const base = milestones.find(row => row.miles === (projected ? ((miles - 5000) % projection.cycleMiles) + 5000 : miles))!;
  const keep = (list: TaskList): TaskList => projected
    ? {operations: list.operations.filter(id => !projection.notProjectedOperations.includes(id)), tasks: list.tasks.filter(task => !projection.notProjectedTasks.includes(task))}
    : {operations: [...list.operations], tasks: [...list.tasks]};
  const conditional: Partial<Record<Flag, TaskList>> = {};
  for (const [flag, list] of Object.entries(base.conditional) as [Flag, TaskList][]) conditional[flag] = keep(list);
  for (const rule of globalOverrides) if (miles % rule.intervalMiles === 0) {
    const list = conditional[rule.flag] ??= {operations: [], tasks: []};
    list.operations = [...new Set([...list.operations, ...rule.operations])];
    list.tasks = [...new Set([...list.tasks, ...rule.tasks])];
  }
  return {miles, months: miles / 5000 * 6, page: projected ? null : base.page, url: projected ? null : base.url, source: base.source, projected, ...keep(base), conditional};
}
type Point = NonNullable<ReturnType<typeof toyotaPoint>>;

// --- Crediting -------------------------------------------------------------------------------
const supersets = (task: string) => scheduleRules.coSatisfaction.filter(rule => rule.satisfies === task).map(rule => rule.task);
type Credit = { session: Session; key: string; date: string; odometer: number | null };
const done = (session: Session, key: string) => session.work.taskStates[key] === 'done';
/** Finished, not future-dated sessions in chronological order (input order is arbitrary). Drafts never satisfy anything. */
const credited = (sessions: Session[], vehicleId: VehicleId, asOf: string) =>
  sessions.filter(row => row.vehicleId === vehicleId && row.status === 'finished' && row.work.date <= asOf)
    .sort((a, b) => a.work.date.localeCompare(b.work.date) || (a.work.odometer ?? -1) - (b.work.odometer ?? -1));
function creditsFor(task: string, sessions: Session[]): Credit[] {
  const keys = [task, ...supersets(task)];
  return sessions.flatMap(session => {
    const key = keys.find(item => done(session, item));
    return key ? [{session, key, date: session.work.date, odometer: session.work.odometer}] : [];
  }).sort((a, b) => a.date.localeCompare(b.date) || (a.odometer ?? -1) - (b.odometer ?? -1));
}
function evidenceOf(session: Session, key: string): LastPerformed['evidence'] {
  const recorded = session.work.taskEvidence[key];
  if (recorded) return recorded;
  if (session.work.provenance?.source === 'import') return 'import';
  const mode = session.tasks.find(task => task.procedure.id === key)?.mode;
  if (mode === 'record') return 'recorded';
  if (mode === 'professional' || session.work.performedBy !== 'DIY') return 'shop-document';
  return 'guided';
}
function performed(credit: Credit): LastPerformed {
  const {session, key} = credit;
  const qualifier = session.work.provenance?.items.find(item => item.task === key && item.qualifier)?.qualifier;
  return {sessionId: session.id, date: credit.date, odometer: credit.odometer, evidence: evidenceOf(session, key),
    provider: session.work.provider || session.work.provenance?.provider || '', ...(qualifier ? {qualifier} : {})};
}
const named = /^(\d{1,3}(?:,\d{3})*) mile service performed$/i;
/** Milestones a session names for a task: the task snapshot's milestone, then visit-level provenance text. */
function namedMilestones(credit: Credit) {
  const fromTask = credit.session.tasks.find(task => task.procedure.id === credit.key)?.milestone;
  const fromProvenance = (credit.session.work.provenance?.items ?? []).flatMap(item => {
    const match = item.text.trim().match(named);
    return match ? [Number(match[1].replaceAll(',', ''))] : [];
  });
  return [...(fromTask ? [fromTask] : []), ...fromProvenance];
}
/** Visit-level inspection wording (contract §2 rule 5b): evidence that some inspection happened, not which checks. */
const visitInspection = /^(?:maintenance inspection completed|pre-delivery inspection completed|(?:\d{1,3}(?:,\d{3})+|\d+) mile service performed)$/i;
type Visit = { date: string; odometer: number | null; dealer: boolean };
/** Finished sessions whose provenance records a visit-level inspection, oldest first. */
function visitInspections(sessions: Session[]): Visit[] {
  return sessions.filter(row => (row.work.provenance?.items ?? []).some(item => visitInspection.test(item.text.trim().replace(/\s+/g, ' ').replace(/\.$/, ''))))
    .map(row => ({date: row.work.date, odometer: row.work.odometer, dealer: row.work.performedBy === 'Dealership'}));
}
const monthYear = (date: string) => new Date(date + 'T00:00:00Z').toLocaleString('en-US', {month: 'short', year: 'numeric', timeZone: 'UTC'});
const inspectedBy = (visits: Visit[]) => visits.every(visit => visit.dealer) ? 'Dealer' : 'Shop';
/** Rule 5b reason for visits after the last itemized completion (oldest first). Dealers reset the reminder without itemizing it. */
function unlistedReason(visits: Visit[], kind: 'inspection' | 'reset') {
  const since = monthYear(visits[0].date);
  if (kind === 'reset') {
    const who = inspectedBy(visits).toLowerCase();
    return visits.length === 1 ? `Not listed on the ${who} visit in ${since}` : `Not listed on ${who} visits since ${since}`;
  }
  return visits.length === 1 ? `${inspectedBy(visits)} inspection ${since} didn't list this` : `${inspectedBy(visits)} inspections since ${since} didn't list this`;
}
/**
 * Recommended care only: finished sessions whose tire inspection recorded tread depth and cold pressure at all four
 * corners count as a tire pressure and tread check, even if the visual condition step was not completed. This never
 * completes the 'tires' task, satisfies the manufacturer schedule or passes anything.
 */
function tireReadingChecks(sessions: Session[]): Credit[] {
  return sessions.filter(session => Object.values(cornerNames).every(position => {
    const readings = session.work.results[resultKey('tires', tireStep, position)]?.readings;
    return !!readings && readings.psi !== undefined && treadZones.some(zone => readings[zone] !== undefined);
  })).map(session => ({session, key: 'tires', date: session.work.date, odometer: session.work.odometer}));
}

// --- Grid evaluation (Toyota milestones, Honda fixed mileage) ---------------------------------
/** Largest point reached by x (points ascending), or null before the first point. */
function reachedPoint(points: number[], coords: number[], x: number) {
  let found: number | null = null;
  for (let i = 0; i < points.length && coords[i] <= x; i++) found = points[i];
  return found;
}
/** Latest point a named milestone may claim: the point after the current one (one spacing), or the first point. */
function namedCeiling(points: number[], current: number | null) {
  if (current === null) return points[0];
  const i = points.indexOf(current);
  return i + 1 < points.length ? points[i + 1] : current + (current - (i > 0 ? points[i - 1] : 0));
}
type Ctx = { input: NeedsInput; policy: NeedsPolicy; odometer: number; asOf: string };
type GridSpec = {
  task: string; points: number[]; dateOf: (miles: number) => string | null; origin: string | null;
  credits: Credit[]; requirementKey: string; label: (miles: number) => string;
  /** Inspect-action tasks and the Camry reminder reset only: visit-level inspections (rule 5b). */
  visits?: Visit[];
  visitReason?: 'inspection' | 'reset';
  /** Camry only: the vehicle's current 5,000-mile service point V (rule 5c). */
  servicePoint?: number;
  describe: (miles: number) => Pick<NeedItem, 'operationIds' | 'sources' | 'condition' | 'basis'> & { conditions?: Flag[]; projected?: boolean; reason?: string };
};
/**
 * The point an event satisfies (contract §2 rule 1): the point current when the work was done, i.e. the largest
 * point reached by the event's mileage plus dueEarlyMiles (and, with an in-service date, by its date plus
 * dueEarlyDays; the later of the two). Never credited forward beyond the due window. A milestone the session names
 * is used instead when it is on the grid and not later than that point plus one spacing.
 */
export function creditedPoint(points: number[], dateOf: (miles: number) => string | null, origin: string | null,
  event: { odometer: number | null; date: string; named: number[] }, policy: Pick<NeedsPolicy, 'dueEarlyMiles' | 'dueEarlyDays'>) {
  const byMiles = event.odometer !== null ? reachedPoint(points, points, event.odometer + policy.dueEarlyMiles) : null;
  const byDate = origin ? reachedPoint(points, points.map(point => dayNumber(dateOf(point)!)), dayNumber(addDays(event.date, policy.dueEarlyDays))) : null;
  if (event.odometer === null && !origin) return null;
  const current = byMiles !== null && byDate !== null ? Math.max(byMiles, byDate) : byMiles ?? byDate;
  const ceiling = namedCeiling(points, current);
  return event.named.find(point => points.includes(point) && point <= ceiling) ?? current;
}
function evaluateGrid(spec: GridSpec, ctx: Ctx, base: (task: string, requirementKey: string) => NeedItem): NeedItem | null {
  const {policy, odometer, asOf} = ctx;
  const {points, dateOf} = spec;
  if (!points.length) return null;
  const satisfied = new Set<number>();
  for (const credit of spec.credits) {
    const chosen = creditedPoint(points, dateOf, spec.origin, {odometer: credit.odometer, date: credit.date, named: namedMilestones(credit)}, policy);
    if (chosen !== null) satisfied.add(chosen);
  }
  const reachedBy = (point: number) => point <= odometer + policy.dueEarlyMiles || (dateOf(point) ?? '9999') <= addDays(asOf, policy.dueEarlyDays);
  const current = [...points].reverse().find(reachedBy) ?? null;
  const lastSatisfied = satisfied.size ? Math.max(...satisfied) : null;
  const latest = spec.credits.at(-1) ?? null;
  const item = base(spec.task, spec.requirementKey);
  item.lastPerformed = latest ? performed(latest) : null;
  const lastText = latest ? `Last done ${latest.date}${latest.odometer !== null ? ` at ${mi(latest.odometer)} mi` : ''}` : null;
  const fill = (point: number) => {
    const detail = spec.describe(point);
    const date = dateOf(point);
    item.operationIds = detail.operationIds; item.sources = detail.sources; item.condition = detail.condition; item.basis = detail.basis;
    if (detail.conditions?.length) item.conditions = detail.conditions;
    if (detail.projected) item.projected = true;
    item.due = {miles: point, date, milestone: point, minderCode: null};
    item.remaining = {miles: point - odometer, days: date ? daysBetween(asOf, date) : null};
    item.reasons = [spec.label(point), ...(detail.reason ? [detail.reason] : [])];
  };
  if (current === null || (lastSatisfied !== null && lastSatisfied >= current)) {
    const next = points.find(point => point > Math.max(current ?? 0, lastSatisfied ?? 0));
    if (next === undefined) return null;
    const date = dateOf(next);
    if (next - odometer > policy.upcomingHorizonMiles && !(date && date <= addDays(asOf, policy.upcomingHorizonDays))) return null;
    fill(next);
    item.category = 'upcoming';
    item.confidence = latest ? 'established' : 'history-unknown';
    if (lastText) item.reasons.push(lastText);
    return item;
  }
  fill(current);
  item.gaps = lastSatisfied === null ? [] : points.filter(point => point > lastSatisfied && point < current && !satisfied.has(point))
    .map(point => ({milestone: point, date: dateOf(point)}));
  const currentDate = dateOf(current);
  const late = odometer > current + policy.overdueGraceMiles || (!!currentDate && asOf > addDays(currentDate, policy.overdueGraceDays));
  // Rule 5b: visit-level inspections after the last itemized completion may have covered this check without listing
  // it, so a documented gap no longer proves the item overdue.
  const unlisted = latest ? (spec.visits ?? []).filter(visit => visit.date > latest.date) : [];
  const unlistedText = unlisted.length ? unlistedReason(unlisted, spec.visitReason ?? 'inspection') : null;
  // Rule 5c: while the item's point is the vehicle's current service point, what would be unknown is due instead.
  const currentService = spec.servicePoint !== undefined && current === spec.servicePoint;
  if (!late && (!item.gaps.length || unlistedText)) {
    item.category = 'due';
    item.confidence = latest ? 'established' : 'history-unknown';
    item.reasons.push(lastText ?? 'No record of earlier service');
    if (item.gaps.length && unlistedText) item.reasons.push(unlistedText);
  } else if (unlistedText) {
    item.category = currentService ? 'due' : 'unknown';
    item.confidence = 'history-unknown';
    item.reasons.push(unlistedText, lastText!);
  } else if (lastSatisfied !== null) {
    item.category = 'overdue';
    item.confidence = 'established';
    item.reasons.push(lastText!);
    if (item.gaps.length) item.reasons.push(item.gaps.length > 3
      ? `No record at ${mi(item.gaps[0].milestone!)} mi or the ${item.gaps.length - 1} milestones after it`
      : `No record at ${item.gaps.map(gap => mi(gap.milestone!)).join(', ')} mi`);
  } else {
    item.category = currentService ? 'due' : 'unknown';
    item.confidence = 'history-unknown';
    item.reasons.push(latest ? `${lastText}; that record can't be placed on the schedule` : 'No record of this service');
  }
  return item;
}

// --- Toyota -----------------------------------------------------------------------------------
function toyotaItems(ctx: Ctx, sessions: Session[], base: (task: string, key: string) => NeedItem): NeedItem[] {
  const {input, policy, odometer, asOf} = ctx;
  const {vehicle} = input;
  const rules = scheduleRules.camry;
  const confirmed = vehicle.flags;
  const furthest = Math.max(odometer, ...sessions.map(row => row.work.odometer ?? 0)) + policy.upcomingHorizonMiles + rules.projection.cycleMiles;
  const points: Point[] = [];
  for (let miles = 5000; miles <= Math.max(rules.projection.lastPrinted, furthest); miles += 5000) points.push(toyotaPoint(miles)!);
  const dateOf = (miles: number) => vehicle.inService ? addMonths(vehicle.inService, miles / 5000 * 6) : null;
  const pointAt = (miles: number) => points.find(point => point.miles === miles)!;
  const source = (point: Point): SourceRef => ({id: point.source, ...(point.page ? {page: point.page} : {label: 'Repeats the printed schedule'})});
  const opsFor = (point: Point, task: string, flags: Flag[]) => {
    const ids = [...point.operations, ...flags.flatMap(flag => point.conditional[flag]?.operations ?? [])];
    return [...new Set(ids.filter(id => rules.crosswalk[id] === task))].sort();
  };
  const tasks = new Set(points.flatMap(point => [...point.tasks, ...confirmed.flatMap(flag => point.conditional[flag]?.tasks ?? [])]));
  const items: NeedItem[] = [];
  const visits = visitInspections(sessions);
  // Rule 5c: the vehicle's current service point V on the 5,000-mile grid (mileage only).
  const servicePoint = Math.floor((odometer + policy.dueEarlyMiles) / 5000) * 5000;
  for (const task of [...tasks].sort()) {
    const grid = points.filter(point => point.tasks.includes(task) || confirmed.some(flag => point.conditional[flag]?.tasks.includes(task))).map(point => point.miles);
    const item = evaluateGrid({
      task, points: grid, dateOf, origin: vehicle.inService, credits: creditsFor(task, sessions), requirementKey: `camry:toyota:${task}`,
      // A missed reminder reset is not a mechanical risk; treat it like a visit-level check (rule 5b).
      visits: ['inspect', 'reset'].includes(catalog.camry[task]?.action ?? '') ? visits : undefined,
      visitReason: catalog.camry[task]?.action === 'reset' ? 'reset' : 'inspection',
      servicePoint,
      label: miles => {
        const point = pointAt(miles);
        const time = vehicle.inService ? ` or ${point.months} months (${dateOf(miles)}), whichever comes first` : '';
        return `Toyota schedule at ${mi(miles)} mi${time}`;
      },
      describe: miles => {
        const point = pointAt(miles);
        const normal = point.tasks.includes(task);
        const flags = normal ? [] : confirmed.filter(item => point.conditional[item]?.tasks.includes(task));
        return {operationIds: opsFor(point, task, confirmed), sources: [source(point)], condition: flags[0] ?? null, basis: flags.length ? 'condition-branch' : 'toyota-schedule',
          ...(flags.length ? {conditions: flags} : {}), projected: point.projected,
          reason: flags.length ? `Required for: ${flags.map(flag => flagNames[flag]).join('; ')}` : undefined};
      },
    }, ctx, base);
    if (item) items.push(item);
  }
  // Explicit long-term rules (engine and inverter coolant): first interval, then from the documented replacement.
  for (const rule of rules.longTerm) {
    const credits = creditsFor(rule.task, sessions);
    const last = credits.at(-1) ?? null;
    const miles = last ? (last.odometer !== null ? last.odometer + rule.subsequentMiles : null) : rule.firstMiles;
    const date = last ? addMonths(last.date, rule.subsequentMonths) : vehicle.inService ? addMonths(vehicle.inService, rule.firstMonths) : null;
    const reached = (miles !== null && odometer + policy.dueEarlyMiles >= miles) || (!!date && date <= addDays(asOf, policy.dueEarlyDays));
    const late = (miles !== null && odometer > miles + policy.overdueGraceMiles) || (!!date && asOf > addDays(date, policy.overdueGraceDays));
    const soon = (miles !== null && miles - odometer <= policy.upcomingHorizonMiles) || (!!date && date <= addDays(asOf, policy.upcomingHorizonDays));
    if (!reached && !soon) continue;
    const item = base(rule.task, `camry:toyota:${rule.task}`);
    item.operationIds = [rule.operation];
    item.sources = [{id: rule.source, page: rule.page}];
    item.lastPerformed = last ? performed(last) : null;
    item.due = {miles, date, milestone: last ? null : rule.firstMiles, minderCode: null};
    item.remaining = {miles: miles === null ? null : miles - odometer, days: date ? daysBetween(asOf, date) : null};
    item.reasons = [last
      ? `After replacement, every ${mi(rule.subsequentMiles)} mi or ${rule.subsequentMonths} months, whichever comes first`
      : `First at ${mi(rule.firstMiles)} mi or ${rule.firstMonths} months, whichever comes first`];
    if (last) item.reasons.push(`Last done ${last.date}${last.odometer !== null ? ` at ${mi(last.odometer)} mi` : ''}`);
    item.category = !reached ? 'upcoming' : !late ? 'due' : last ? 'overdue' : 'unknown';
    item.confidence = last ? 'established' : 'history-unknown';
    if (reached && !last) item.reasons.push(late ? 'No record of this service' : 'No record of earlier service');
    items.push(item);
  }
  // A superset task at the same point covers its subset (oil+filter, measured brakes, intake cleaning).
  for (const rule of scheduleRules.coSatisfaction) {
    const sup = items.find(item => item.taskId === rule.task);
    const sub = items.findIndex(item => item.taskId === rule.satisfies);
    if (sup && sub >= 0 && items[sub].category === sup.category && items[sub].due.milestone === sup.due.milestone) {
      sup.operationIds = [...new Set([...sup.operationIds, ...items[sub].operationIds])].sort();
      items.splice(sub, 1);
    }
  }
  // Unconfirmed special operating conditions: the next point where the condition adds work.
  const scheduled = new Set(items.filter(item => item.category !== 'upcoming').map(item => item.taskId));
  const conditional = new Map<string, NeedItem>();
  for (const flag of rules.unconfirmedListed.filter(flag => !confirmed.includes(flag))) {
    for (const point of points.filter(point => point.miles + policy.overdueGraceMiles >= odometer && point.miles <= odometer + policy.upcomingHorizonMiles)) {
      for (const task of point.conditional[flag]?.tasks ?? []) {
        if (point.tasks.includes(task) || scheduled.has(task)) continue;
        const existing = conditional.get(task);
        if (existing && existing.reasons.some(reason => reason.includes(flagNames[flag]))) continue;
        if (existing) { existing.reasons.push(`Applies with: ${flagNames[flag]} (${mi(point.miles)} mi)`); existing.conditions = [...(existing.conditions ?? []), flag]; existing.operationIds = [...new Set([...existing.operationIds, ...opsFor(point, task, [flag])])].sort(); continue; }
        const item = base(task, `camry:conditional:${task}`);
        item.category = 'conditional'; item.basis = 'condition-branch'; item.condition = flag; item.conditions = [flag];
        item.operationIds = opsFor(point, task, [flag]); item.sources = [source(point)];
        item.due = {miles: point.miles, date: dateOf(point.miles), milestone: point.miles, minderCode: null};
        item.remaining = {miles: point.miles - odometer, days: item.due.date ? daysBetween(asOf, item.due.date) : null};
        item.reasons = [`Applies with: ${flagNames[flag]} (${mi(point.miles)} mi)`];
        if (point.projected) item.projected = true;
        conditional.set(task, item);
      }
    }
  }
  return [...items, ...conditional.values()];
}

// --- Honda --------------------------------------------------------------------------------------
/**
 * The Minder reading as it stands after the work finished since it was read (owner, 2026-12-18): an item drops off once
 * every job it calls for is done, as the dash shows after the reset. Oil life is left out once A or B is done (the dash
 * resets it; the app doesn't guess the new value). The observation itself is never changed.
 */
function remainingMinder(minder: MinderObservation, sessions: Session[]) {
  const after = sessions.filter(row => row.work.date >= minder.observedOn);
  const cleared = (code: string) => {
    const tasks = scheduleRules.crv.codes[code]?.tasks ?? [];
    return tasks.length > 0 && tasks.every(task => creditsFor(task, after).length > 0);
  };
  const main = minder.mainCode && !cleared(minder.mainCode) ? minder.mainCode : '';
  const subs = minder.subCodes.filter(code => !cleared(code));
  const changed = main !== (minder.mainCode ?? '') || subs.length !== minder.subCodes.length;
  return {rawCode: changed ? main + subs.join('') : minder.rawCode, oilLifePct: minder.mainCode && !main ? null : minder.oilLifePct, observedOn: minder.observedOn};
}
function hondaItems(ctx: Ctx | null, input: NeedsInput, policy: NeedsPolicy, sessions: Session[], base: (task: string, key: string) => NeedItem, blockers: NeedsBlocker[]): NeedItem[] {
  const rules = scheduleRules.crv;
  const {asOf, vehicle, minder} = input;
  const items: NeedItem[] = [];
  const minderSource: SourceRef = {id: rules.source};
  const lastText = (credit: Credit) => `${credit.date}${credit.odometer !== null ? ` at ${mi(credit.odometer)} mi` : ''}`;
  const minderTasks = new Set<string>();
  if (!minder) blockers.push({kind: 'enter-minder-code'});
  else {
    if (daysBetween(minder.observedOn, asOf) > policy.staleMinderDays) blockers.push({kind: 'minder-stale', observedOn: minder.observedOn});
    const after = sessions.filter(row => row.work.date >= minder.observedOn);
    const doneAfter = (task: string) => creditsFor(task, after).length > 0;
    const codes = [...(minder.mainCode ? [minder.mainCode] : []), ...minder.subCodes];
    // Work done before the reading that the owner's schedule says isn't due again yet (the CR-V's air filters at 51,000,
    // still showing item 2 at 52,026): the item wasn't reset on the car, so ask for the reset, not the work (owner,
    // 2026-12-21). Without the owner's interval for a task (the belt check), the Minder decides.
    const intervals = serviceIntervals(vehicle);
    const recent = (task: string, code: string) => {
      const miles = intervals.find(row => row.tasks.includes(offeredTask(task)))?.miles;
      const last = creditsFor(task, sessions.filter(row => row.work.date < minder.observedOn)).at(-1);
      if (!miles || !last || last.odometer === null) return null;
      const reset = sessions.some(row => row.work.date >= last.date && row.work.resets.includes(code));
      const at = minder.miles ?? ctx?.odometer ?? null;
      return !reset && at !== null && at - last.odometer < miles ? last : null;
    };
    for (const code of codes) {
      const map = rules.codes[code];
      if (!map) continue;
      const done = map.tasks.flatMap(task => { const last = recent(task, code); return last ? [{task, last}] : []; });
      const open = map.tasks.filter(task => !doneAfter(task) && !done.some(row => row.task === task));
      const part = (task: string) => (catalog.crv[offeredTask(task)]?.title ?? task).replace(/^Replace (\w)/, (_, letter: string) => letter.toUpperCase());
      const doneText = done.map(({task, last}) => `${part(task)} last done ${lastText(last)}`);
      if (done.length && !open.length && !doneAfter('reset')) {
        const item = base('reset', `crv:minder:${code}:reset`);
        item.category = 'due'; item.basis = 'honda-minder'; item.confidence = 'established';
        item.title = `Reset Minder item ${code}`;
        item.due = {miles: null, date: null, milestone: null, minderCode: code};
        item.reasons = [`Maintenance Minder showed ${minder.rawCode.trim().toUpperCase() || code} on ${minder.observedOn}`, ...doneText];
        item.sources = [minderSource];
        items.push(item);
        continue;
      }
      // Owner (2026-12-12): every oil change includes the filter, so Minder A offers the oil and filter change.
      for (const task of open.filter(task => !minderTasks.has(offeredTask(task)))) {
        minderTasks.add(offeredTask(task));
        const item = base(offeredTask(task), `crv:minder:${code}:${task}`);
        item.category = 'due'; item.basis = 'honda-minder'; item.confidence = 'established';
        item.operationIds = map.operations.filter(id => rules.crosswalk[id] === task || (task === 'oil-filter' && rules.crosswalk[id] === 'oil'));
        item.due = {miles: null, date: null, milestone: null, minderCode: code};
        item.reasons = [`Maintenance Minder showed ${minder.rawCode.trim().toUpperCase() || code} on ${minder.observedOn}`,
          ...(done.length ? [...doneText, `Reset item ${code} after this`] : [])];
        item.sources = [minderSource];
        items.push(item);
      }
    }
    if (!codes.length && minder.oilLifePct !== null && minder.oilLifePct <= 15 && !doneAfter('oil')) {
      const item = base('oil-filter', 'crv:minder:oil-life');
      item.category = 'upcoming'; item.basis = 'honda-minder'; item.confidence = 'estimated';
      item.operationIds = rules.codes.A.operations;
      item.reasons = [`Oil life ${minder.oilLifePct}% on ${minder.observedOn}`];
      item.sources = [minderSource];
      items.push(item);
      minderTasks.add('oil-filter');
    }
  }
  const covered = (task: string) => minderTasks.has(task) || supersets(task).some(sup => minderTasks.has(sup));
  for (const rule of rules.exceptions) {
    const task = rule.tasks[0];
    if (!task || covered(task)) continue;
    const credits = creditsFor(task, sessions);
    const last = credits.at(-1) ?? null;
    if (rule.kind === 'months-after-reset') {
      const reset = sessions.filter(row => row.work.resets.some(code => rule.resetCodes!.includes(code))).at(-1) ?? null;
      const estimated = !!last && (!reset || last.date > reset.work.date);
      const anchor = estimated ? last!.date : reset?.work.date ?? null;
      const item = base(offeredTask(task), `crv:time:${task}`);
      item.basis = 'honda-time'; item.operationIds = rule.operations; item.sources = [minderSource];
      item.lastPerformed = last ? performed(last) : null;
      const codesText = rule.resetCodes!.join('/');
      if (!anchor) {
        item.category = 'unknown'; item.confidence = 'history-unknown';
        item.reasons = [`${rule.months} months after the last ${codesText} reset`, 'No reset or earlier service on record'];
        items.push(item);
        continue;
      }
      const date = addMonths(anchor, rule.months!);
      item.due = {miles: null, date, milestone: null, minderCode: null};
      item.remaining = {miles: null, days: daysBetween(asOf, date)};
      item.confidence = estimated ? 'estimated' : 'established';
      item.reasons = [`${rule.months} months after the last ${codesText} reset`, estimated ? `No ${codesText} reset recorded since the service on ${lastText(last!)}` : `Reset recorded ${anchor}`];
      if (asOf > addDays(date, policy.overdueGraceDays)) item.category = 'overdue';
      else if (asOf >= addDays(date, -policy.dueEarlyDays)) item.category = 'due';
      else if (date <= addDays(asOf, policy.upcomingHorizonDays)) item.category = 'upcoming';
      else continue;
      items.push(item);
    } else if (rule.kind === 'condition-interval') {
      const flag = rule.flag!;
      const item = base(offeredTask(task), `crv:branch:${flag}:${task}`);
      item.basis = 'condition-branch'; item.condition = flag; item.conditions = [flag]; item.operationIds = rule.operations; item.sources = [minderSource];
      item.lastPerformed = last ? performed(last) : null;
      const interval = `Every ${mi(rule.miles!)} mi: ${rule.trigger}`;
      if (!vehicle.flags.includes(flag)) {
        item.category = 'conditional'; item.reasons = [interval];
        items.push(item);
        continue;
      }
      if (!ctx) continue;
      const placed = [...credits].reverse().find(credit => credit.odometer !== null);
      if (!placed) {
        item.category = 'unknown'; item.confidence = 'history-unknown';
        item.reasons = [interval, last ? `Last done ${last.date}, mileage not recorded` : 'No record of this service'];
        items.push(item);
        continue;
      }
      const miles = placed.odometer! + rule.miles!;
      item.due = {miles, date: null, milestone: null, minderCode: null};
      item.remaining = {miles: miles - ctx.odometer, days: null};
      item.confidence = 'established';
      item.reasons = [interval, `Last done ${lastText(placed)}`];
      if (ctx.odometer > miles + policy.overdueGraceMiles) item.category = 'overdue';
      else if (ctx.odometer + policy.dueEarlyMiles >= miles) item.category = 'due';
      else if (miles - ctx.odometer <= policy.upcomingHorizonMiles) item.category = 'upcoming';
      else continue;
      items.push(item);
    } else if (rule.kind === 'fixed-miles' && ctx) {
      const points: number[] = [];
      for (let miles = rule.miles!; miles <= ctx.odometer + policy.upcomingHorizonMiles + rule.miles!; miles += rule.miles!) points.push(miles);
      const item = evaluateGrid({
        task, points, dateOf: () => null, origin: null, credits, requirementKey: `crv:fixed:${task}`,
        visits: catalog.crv[task]?.action === 'inspect' ? visitInspections(sessions) : undefined,
        label: miles => `Every ${mi(rule.miles!)} mi (${mi(miles)} mi)`,
        describe: () => ({operationIds: rule.operations, sources: [minderSource], condition: null, basis: 'honda-time'}),
      }, ctx, base);
      if (item) items.push(item);
    }
  }
  return items;
}

/** The owner's service intervals for a car: the default schedule with the car's own mileage where the owner set one. */
export function serviceIntervals(car: Pick<Vehicle, 'id' | 'intervals'>) {
  const {oilMiles, intervals} = carePolicy.serviceRoutine;
  const own = car.intervals ?? {};
  return [{id: 'oil', title: 'Oil and filter', tasks: ['oil-filter'], standard: oilMiles},
    ...intervals.map(row => ({id: row.id, title: row.title, tasks: row.tasks[car.id], standard: row.miles}))]
    .map(row => ({...row, miles: own[row.id] ?? row.standard}));
}

/** Owner's replacement routine. A general inspection does not establish an oil, filter or coolant baseline. */
function ownerRoutine(car: Vehicle, ctx: Ctx, sessions: Session[], items: NeedItem[], base: (task: string, key: string) => NeedItem) {
  const vehicle = car.id;
  const [{miles: oilMiles}, ...intervals] = serviceIntervals(car);
  const source = {id: 'owner-routine', label: 'Your schedule'};
  const needsWork = (item: NeedItem) => item.category === 'due' || item.category === 'overdue' || item.category === 'condition';
  const routine = (task: string, last: Credit | undefined, cadence: string): NeedItem => ({
    ...base(task, `${vehicle}:owner-routine:${task}`), basis: 'owner-routine', performer: 'diy', sources: [source],
    lastPerformed: last ? performed(last) : null, confidence: last ? 'established' : 'history-unknown', reasons: [cadence],
  });
  // Filters and fluids come due early by the same margin the Toyota schedule uses, so both cars fold them into the oil
  // change before their mileage, never the one after it (cleanup plan chunk 3). Oil itself stays exact.
  const mileItem = (task: string, last: Credit | undefined, interval: number, early = 0) => {
    const item = routine(task, last, `Every ${mi(interval)} mi on your schedule`);
    if (last?.odometer == null) {
      if (last) item.reasons.push('The last service has no mileage recorded.');
      return item;
    }
    const target = last.odometer + interval;
    item.due.miles = target;
    const remaining = target - ctx.odometer;
    item.remaining = {miles: remaining, days: null};
    item.category = remaining > early ? 'upcoming' : -remaining > ctx.policy.overdueGraceMiles ? 'overdue' : 'due';
    return item;
  };
  const oilHistory = creditsFor('oil', sessions);
  const oil = mileItem('oil-filter', oilHistory.at(-1), oilMiles);
  const oilRows = items.filter(item => ['oil', 'oil-filter'].includes(item.taskId));
  const scheduledOil = oilRows.find(needsWork);
  // Keep factory conditions and dates. Share the row when it already describes the same upcoming work.
  const oilForecast = oilRows.find(item => item.category === 'upcoming');
  const oilWithoutAnchor = oilForecast ?? oilRows.find(item => item.category === 'unknown');
  let nextOil = scheduledOil ?? oilForecast;
  if (!scheduledOil) {
    if (oil.category === 'unknown' && oilWithoutAnchor) {
      nextOil = oilWithoutAnchor;
      nextOil.reasons.push(...oil.reasons);
      nextOil.sources.push(source);
    } else if (oilForecast && oil.category === 'upcoming') {
      oilForecast.reasons.push(...oil.reasons);
      oilForecast.sources.push(source);
      if (oil.due.miles !== null && (oilForecast.due.miles === null || oil.due.miles < oilForecast.due.miles)) {
        oilForecast.due.miles = oil.due.miles;
        oilForecast.remaining = {miles: oil.remaining?.miles ?? null, days: oilForecast.remaining?.days ?? null};
      }
    } else {
      items.push(oil);
      nextOil = oil;
    }
  }
  if (scheduledOil && oil.category !== 'unknown' && needsWork(oil)) {
    scheduledOil.reasons.push(...oil.reasons);
    scheduledOil.sources.push(source);
    if (oil.category === 'overdue') scheduledOil.category = 'overdue';
  }

  // The rest of the owner's schedule (filters and fluids), from the last documented replacement. One row per task:
  // the owner's interval joins a row that already needs the work, or the one forecasting it (Honda time rules and
  // driving conditions still apply, whichever comes first). Once a documented replacement anchors it, it replaces the
  // Toyota schedule for the task, due or not: a cabin filter changed at 78,000 is not asked for again at Toyota's 80,000.
  for (const rule of intervals) {
    const [task, ...also] = rule.tasks ?? [];
    if (!task || !catalog[vehicle][task]) continue;
    const family = [task, ...also];
    const last = family.flatMap(key => creditsFor(key, sessions)).sort((a, b) => a.date.localeCompare(b.date) || (a.odometer ?? -1) - (b.odometer ?? -1)).at(-1);
    const item = mileItem(task, last, rule.miles, ctx.policy.dueEarlyMiles);
    const ours = (row: NeedItem) => family.includes(row.taskId) && row.basis !== 'finding' && row.category !== 'conditional';
    const join = (row: NeedItem) => {
      row.reasons.push(...item.reasons); row.sources.push(source);
      if (item.category === 'overdue' && needsWork(row)) row.category = 'overdue';
      if (item.due.miles !== null && (row.due.miles === null || item.due.miles < row.due.miles)) {
        row.due.miles = item.due.miles;
        row.remaining = {miles: item.remaining?.miles ?? null, days: row.remaining?.days ?? null};
      }
    };
    if (item.category !== 'unknown')
      for (let index = items.length - 1; index >= 0; index--)
        if (ours(items[index]) && items[index].basis === 'toyota-schedule') items.splice(index, 1);
    const scheduled = items.find(row => ours(row) && needsWork(row));
    if (scheduled) {
      if (needsWork(item) || item.category === 'unknown') join(scheduled);
      continue;
    }
    const forecast = items.find(row => ours(row) && ['upcoming', 'unknown'].includes(row.category));
    if (forecast && (item.category === 'unknown' || item.category === 'upcoming')) { join(forecast); continue; }
    if (forecast) items.splice(items.indexOf(forecast), 1);
    if (item.category !== 'upcoming' || (item.remaining?.miles ?? 0) <= ctx.policy.upcomingHorizonMiles) items.push(item);
  }
}

// --- Entry point ----------------------------------------------------------------------------------
const order: NeedCategory[] = ['overdue', 'due', 'condition', 'upcoming', 'conditional', 'unknown', 'optional'];

const filterTasks = new Set(['air-check', 'cabin-check', 'engine-filter', 'cabin-filter']);
export function evaluateNeeds(input: NeedsInput, policyOverride: Partial<NeedsPolicy> = {}): NeedsResult {
  const policy = {...defaultNeedsPolicy, ...policyOverride};
  const {vehicle, asOf} = input;
  const rules = vehicle.id === 'camry' ? scheduleRules.camry : scheduleRules.crv;
  const sessions = credited(input.sessions, vehicle.id, asOf);
  const reading = input.odometer
    ? {miles: input.odometer.miles, observedOn: input.odometer.observedOn, source: input.odometer.source}
    : vehicle.odometer !== null && vehicle.asOf ? {miles: vehicle.odometer, observedOn: vehicle.asOf, source: 'backfill' as const} : null;
  const blockers: NeedsBlocker[] = [];
  if (!reading) blockers.push({kind: 'enter-odometer'});
  else if (daysBetween(reading.observedOn, asOf) > policy.staleOdometerDays) blockers.push({kind: 'stale-odometer', observedOn: reading.observedOn, days: daysBetween(reading.observedOn, asOf)});
  const base = (task: string, requirementKey: string): NeedItem => ({
    requirementKey, taskId: task, operationIds: [], title: catalog[vehicle.id][task]?.title ?? task,
    category: 'unknown', basis: 'toyota-schedule', confidence: 'established', reasons: [],
    due: {miles: null, date: null, milestone: null, minderCode: null}, remaining: null, lastPerformed: null, gaps: [],
    condition: null, findingId: null, deferral: null, performer: rules.performer[task] ?? 'either', defaultSelected: false, sources: [],
  });
  const ctx: Ctx | null = reading ? {input, policy, odometer: reading.miles, asOf} : null;
  const items: NeedItem[] = [];
  if (vehicle.id === 'camry') {
    if (!vehicle.inService) blockers.push({kind: 'in-service-unknown', hint: input.earliestRecordDate ? `Earliest record on file: ${input.earliestRecordDate}` : null});
    if (ctx) items.push(...toyotaItems(ctx, sessions, base));
  } else items.push(...hondaItems(ctx, input, policy, sessions, base, blockers));

  for (const entry of input.entries.filter(row => row.vehicleId === vehicle.id && row.kind === 'issue' && row.state !== 'Resolved')) {
    const task = catalog[vehicle.id][entry.component] ? entry.component : '';
    const item = base(task, `finding:${entry.id}`);
    Object.assign(item, {taskId: task, title: entry.title, category: 'condition', basis: 'finding', findingId: entry.id,
      performer: task ? rules.performer[task] ?? 'either' : 'either',
      due: {miles: null, date: null, milestone: null, minderCode: null},
      reasons: [`Found ${entry.date}${entry.odometer !== null ? ` at ${mi(entry.odometer)} mi` : ''}`, ...(entry.notes.trim() ? [entry.notes.trim().split('\n')[0].slice(0, 200)] : [])]});
    items.push(item);
  }
  if (ctx) ownerRoutine(vehicle, ctx, sessions, items, base);
  // The owner's schedule covers both air filters whatever the roads (owner, 2026-12-20: "you dont need to specify if
  // dusty roads"): no driving-condition entries for the filters or their checks.
  for (let i = items.length - 1; i >= 0; i--)
    if ((items[i].category === 'conditional' || items[i].condition) && filterTasks.has(items[i].taskId)) items.splice(i, 1);
  // The filter checks come with every oil change (owner, 2026-12-20: "every 3000 with oil").
  const oil = items.find(item => item.taskId === 'oil-filter' && (['due', 'overdue'].includes(item.category) ||
    item.basis === 'owner-routine' && item.category === 'unknown'));
  // Recommended care (care-policy.json): pre-selected once its interval is reached or with no record; omitted before
  // that. A due, overdue or open-finding item for the same task already covers it. The interval runs from the later of
  // the last itemized check and the last visit-level inspection (rule 5b).
  const covering = new Set(items.filter(item => ['due', 'overdue', 'condition'].includes(item.category)).map(item => item.taskId));
  const lastVisit = visitInspections(sessions).at(-1) ?? null;
  const replacements:Record<string,string>={'air-check':'engine-filter','cabin-check':'cabin-filter'};
  for (const row of carePolicy.items.filter(row => catalog[vehicle.id][row.task] && !covering.has(row.task))) {
    const replacement = replacements[row.task];
    if (replacement && covering.has(replacement)) continue;
    const last = [...creditsFor(row.task, sessions), ...(replacement ? creditsFor(replacement, sessions) : [])]
      .sort((a,b)=>a.date.localeCompare(b.date)||(a.odometer??-1)-(b.odometer??-1)).at(-1) ?? null;
    // Tire readings at all four corners count as a pressure and tread check (care only; see tireReadingChecks).
    const checked = [...(last ? [last] : []), ...(row.task === 'tires' ? tireReadingChecks(sessions) : [])]
      .sort((a, b) => a.date.localeCompare(b.date) || (a.odometer ?? -1) - (b.odometer ?? -1)).at(-1) ?? null;
    const visit = !replacement && lastVisit && (!checked || lastVisit.date > checked.date) ? lastVisit : null;
    const anchor = visit ?? checked;
    const milesAgo = anchor?.odometer != null && reading ? reading.miles - anchor.odometer : null;
    const nextMiles = anchor?.odometer != null ? anchor.odometer + row.everyMiles : null;
    const nextDate = anchor && row.everyMonths ? addMonths(anchor.date, row.everyMonths) : null;
    const byMiles = milesAgo !== null && milesAgo >= row.everyMiles;
    const byTime = !!nextDate && nextDate <= asOf;
    // Unless they were already done since the oil came due.
    const withOil = !!oil && !!replacement && !(anchor?.odometer != null && oil.due.miles != null && anchor.odometer >= oil.due.miles);
    if (anchor && !byMiles && !byTime && !withOil) continue;
    const research = rules.ownerCare.find(care => care.task === row.task);
    const item = base(row.task, `${vehicle.id}:owner-care:${row.task}`);
    Object.assign(item, {title: row.title, category: 'optional', basis: 'owner-care', recommended: true,
      confidence: visit ? 'estimated' : checked ? 'established' : 'history-unknown', operationIds: research?.operations ?? [], cadence: research?.cadence ?? null,
      sources: [...(research?.sources ?? []), {id: 'care-policy', label: carePolicy.label}],
      lastPerformed: last ? performed(last) : null,
      due: {miles: nextMiles, date: nextDate, milestone: null, minderCode: null},
      remaining: anchor ? {miles: nextMiles !== null && reading ? nextMiles - reading.miles : null, days: nextDate ? daysBetween(asOf, nextDate) : null} : null,
      reasons: [visit ? `Last ${inspectedBy([visit]).toLowerCase()} inspection ${monthYear(visit.date)}`
        : checked ? byMiles ? `Last checked ${mi(milesAgo!)} mi ago` : `Last checked ${monthsAgo(checked.date, asOf)}` : 'No record',
        replacement ? 'With every oil change' : row.everyMonths===0 ? `Check every ${mi(row.everyMiles)} mi` : `Recommended every ${mi(row.everyMiles)} mi or ${plural(row.everyMonths, 'month')}`]});
    items.push(item);
  }
  // Other research owner care: never pre-selected, cadence only as the research states it. Toyota tasks already on
  // the printed grid are left to the schedule.
  const gridTasks = vehicle.id === 'camry' ? new Set(scheduleRules.camry.milestones.flatMap(row => row.tasks)) : new Set<string>();
  const present = new Set(items.map(item => item.taskId));
  const policyTasks = new Set(carePolicy.items.map(row => row.task));
  for (const care of rules.ownerCare.filter(care => catalog[vehicle.id][care.task] && !policyTasks.has(care.task) && !present.has(care.task) && !gridTasks.has(care.task))) {
    const item = base(care.task, `${vehicle.id}:owner-care:${care.task}`);
    const last = creditsFor(care.task, sessions).at(-1);
    Object.assign(item, {category: 'optional', basis: 'owner-care', operationIds: care.operations, sources: care.sources,
      cadence: care.cadence, reasons: [care.cadence ?? 'Check it from time to time'], lastPerformed: last ? performed(last) : null});
    items.push(item);
  }
  const open = input.deferrals.filter(row => row.vehicleId === vehicle.id && row.status === 'open');
  for (const deferral of open) {
    const target = items.find(item => deferral.requirementKey && item.requirementKey === deferral.requirementKey)
      ?? items.find(item => item.taskId === deferral.taskId && (item.category !== 'optional' || item.recommended));
    if (target && !target.deferral) target.deferral = {id: deferral.id, reason: deferral.reason, deferredOn: deferral.deferredOn, untilDate: deferral.untilDate, untilMiles: deferral.untilMiles};
  }
  for (const item of items) item.defaultSelected = (['due', 'overdue', 'condition'].includes(item.category) ||
    item.basis === 'owner-routine' && item.category === 'unknown' || !!item.recommended) && !item.deferral;
  items.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category)
    || (a.remaining?.miles ?? Infinity) - (b.remaining?.miles ?? Infinity) || a.title.localeCompare(b.title));

  const lastDocumented: Record<string, LastPerformed> = {};
  for (const task of Object.keys(catalog[vehicle.id])) {
    const last = creditsFor(task, sessions).at(-1);
    if (last) lastDocumented[task] = performed(last);
  }
  const counts = Object.fromEntries(order.map(category => [category, items.filter(item => item.category === category).length])) as Record<NeedCategory, number>;
  return {
    vehicleId: vehicle.id, asOf, odometer: reading,
    minder: vehicle.id === 'crv' && input.minder ? remainingMinder(input.minder, sessions) : null,
    items, lastDocumented, blockers, policy, counts,
  };
}
