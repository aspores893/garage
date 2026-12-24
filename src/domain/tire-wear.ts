// How many miles the tires have left, from the tread readings (owner, 2026-12-24: one number, labeled predicted). Straight-line
// wear with a starting assumption: typical wear first, and each reading of the same tire pulls the estimate toward this
// car's own. An estimate only: it never makes a job due and never sets a tire's condition.
import type {Entry,Session,VehicleId} from './model';
import {resultKey} from './model';
import {cornerNames,corners,makePlan,type Corner,type InstalledSetup} from './rotation';
import {tireStep,treadZones} from './tire-inspection';

/** Typical wear until the car has its own history: 1/32 in per 6,500 mi, seldom faster than 3,000 or slower than 14,000
 * (published all-season figures run from about 5,000 to 9,300). `car` is how far a car can sit from typical, `tire` how far
 * its four tires can sit from each other (log scale): the four share what they learn, and each keeps its own number. */
const typicalRate = 1 / 6.5, spread = {car: 0.31, tire: 0.25};
/** A gauge reading is good to about half of 1/32 in; a new tire starts between 9 and 11. */
const gaugeError = 0.5;
export const newTire = {depth: 10, error: 1};

export type WearReading = {miles: number; depth: number};
/** One tire's tread readings, and the mileage it went on the car when known. */
export type TireRecord = {readings: WearReading[]; installedMiles?: number | null};
export type WearEstimate = {
  /** Tread now, 1/32 in. */ depth: number;
  /** Miles for each 1/32 in. */ milesPer32nd: number;
  /** Miles until the limit: the one shown, and the range it falls in 8 times out of 10. */
  left: number; low: number; high: number;
  /** Readings used, after any earlier tire's were dropped. */ readings: WearReading[];
  /** The installation mileage, when it was used. */ installedMiles: number | null;
};

function quantile(rows: {value: number; weight: number}[], at: number) {
  const sorted = [...rows].sort((a, b) => a.value - b.value), total = sorted.reduce((sum, row) => sum + row.weight, 0);
  let seen = 0;
  for (const row of sorted) { seen += row.weight; if (seen >= at * total) return row.value; }
  return sorted.at(-1)!.value;
}
// Evenly likely slices of a normal curve, so the reading error carries into the range.
const slices = [-1.69, -1.1, -0.75, -0.47, -0.23, 0, 0.23, 0.47, 0.75, 1.1, 1.69];
// Wear rates tried, as distances from typical on a log scale: a quarter to four times.
const steps = Array.from({length: 71}, (_, i) => (i - 35) * 0.04);
const rates = steps.map(step => typicalRate * Math.exp(step));
const bell = (distance: number, width: number) => Math.exp(-((distance / width) ** 2) / 2);
/** How likely a tire's rate is when its car's rate is known: kinship[car][tire], each row adding up to 1. */
const kinship = steps.map(car => {
  const row = steps.map(tire => bell(tire - car, spread.tire)), total = row.reduce((sum, value) => sum + value, 0);
  return row.map(value => value / total);
});

/** This tire's own evidence: the readings that belong to it, and how well each wear rate explains them. */
function evidence({readings: all, installedMiles = null}: TireRecord, odometer: number) {
  const sorted = all.filter(row => Number.isFinite(row.miles) && Number.isFinite(row.depth) && (installedMiles === null || row.miles >= installedMiles)).sort((a, b) => a.miles - b.miles);
  // Tread can't grow. A jump means a new tire nobody logged, so the readings before it belong to the old one.
  const start = sorted.reduce((from, row, i) => i > from && row.depth - Math.min(...sorted.slice(from, i).map(r => r.depth)) >= 2 ? i : from, 0);
  const readings = sorted.slice(start), installed = start === 0 ? installedMiles : null;
  if (!readings.length && installed === null) return null;
  const zero = readings.at(-1)?.miles ?? installed!, now = (Math.max(odometer, zero) - zero) / 1000;
  const points = readings.map(row => ({x: (row.miles - zero) / 1000, y: row.depth, w: 1 / gaugeError ** 2}));
  if (installed !== null) points.push({x: (installed - zero) / 1000, y: newTire.depth, w: 1 / newTire.error ** 2});
  const weight = points.reduce((sum, p) => sum + p.w, 0);
  const fits = rates.map(rate => {
    const at = points.reduce((sum, p) => sum + p.w * (p.y + rate * p.x), 0) / weight;
    return {depth: at - rate * now, misfit: points.reduce((sum, p) => sum + p.w * (p.y + rate * p.x - at) ** 2, 0)};
  });
  const best = Math.min(...fits.map(fit => fit.misfit));
  return {readings, installed, sd: Math.sqrt(1 / weight), depths: fits.map(fit => fit.depth), likelihood: fits.map(fit => Math.exp((best - fit.misfit) / 2))};
}

/** The tires of one car, estimated together: a tire with nothing recorded stays null. */
export function estimateWear(tires: TireRecord[], odometer: number, limit: number): (WearEstimate | null)[] {
  const known = tires.map(tire => evidence(tire, odometer));
  // What each tire says about the car's own rate.
  const says = known.map(tire => tire && kinship.map(row => row.reduce((sum, value, i) => sum + value * tire.likelihood[i], 0)));
  return known.map((tire, index) => {
    if (!tire) return null;
    const car = steps.map((step, c) => says.reduce((value, other, i) => other && i !== index ? value * other[c] : value, bell(step, spread.car)));
    const rows = rates.map((rate, i) => ({rate, depth: tire.depths[i], weight: tire.likelihood[i] * car.reduce((sum, value, c) => sum + value * kinship[c][i], 0)}));
    const left = rows.flatMap(row => slices.map(z => ({value: Math.max(0, (row.depth + z * tire.sd - limit) / row.rate) * 1000, weight: row.weight})));
    return {depth: quantile(rows.map(row => ({value: row.depth, weight: row.weight})), .5),
      milesPer32nd: 1000 / quantile(rows.map(row => ({value: row.rate, weight: row.weight})), .5),
      left: quantile(left, .5), low: quantile(left, .1), high: quantile(left, .9), readings: tire.readings, installedMiles: tire.installed};
  });
}

/** How far the car goes: miles a day, and the mileage and date the count starts from. */
export type Driving = {perDay: number; miles: number; date: string};
const day = (date: string) => Date.parse(date + 'T00:00:00Z') / 86_400_000;
const dayAfter = (date: string, days: number) => new Date((day(date) + days) * 86_400_000).toISOString().slice(0, 10);
/**
 * Miles a day from the odometer history: the last year or so when the readings reach back at least six months (closer ones
 * swing too much), else the car's whole life from the day it went into service.
 */
export function drivingRate(points: {date: string; miles: number}[], inService: string): Driving | null {
  const last = [...points].sort((a, b) => a.miles - b.miles || a.date.localeCompare(b.date)).at(-1);
  if (!last) return null;
  const back = (date: string) => day(last.date) - day(date);
  const from = points.filter(row => back(row.date) >= 180 && row.miles < last.miles).sort((a, b) => Math.abs(back(a.date) - 365) - Math.abs(back(b.date) - 365))[0]
    ?? {date: inService, miles: 0};
  const days = back(from.date);
  return days > 0 && last.miles > from.miles ? {perDay: (last.miles - from.miles) / days, miles: last.miles, date: last.date} : null;
}
/** The day the car reaches a mileage at that rate. */
export const dateAt = (driving: Driving, miles: number) => dayAfter(driving.date, Math.round((miles - driving.miles) / driving.perDay));

/** The shallowest groove of a tire, the one that decides when it is replaced. */
function shallowest(session: Session, corner: Corner) {
  const readings = session.work.results[resultKey('tires', tireStep, cornerNames[corner])]?.readings ?? {};
  const depths = treadZones.flatMap(zone => readings[zone] === undefined ? [] : [readings[zone]]);
  return depths.length ? Math.min(...depths) : null;
}

export type TireWear = {
  /** Each tire where it sits now; a tire without a reading is left out. */ tires: Partial<Record<Corner, WearEstimate>>;
  /** The tire that wears out first. No corner when the readings only fit the set (a rotation logged without its pattern). */
  first: WearEstimate & {corner: Corner | null}; odometer: number;
  /** The mileage this set went on, from the owner or worked out from its date. */ installed: {miles: number; estimated: boolean} | null;
};

/** The current set's wear, each tire followed through rotations. Null until a tread depth or an installation mileage is saved. */
export function tireWear(vehicle: VehicleId, sessions: Session[], setup: InstalledSetup | null, entries: Entry[], odometer: number | null, limit: number, driving: Driving | null = null): TireWear | null {
  if (!setup) return null;
  const visits = sessions.filter(row => row.status === 'finished' && row.work.odometer !== null && row.work.inspectionSet?.setId === setup.setId && row.work.date >= setup.installedDate);
  const byTire = new Map<string, WearReading[]>(), set: WearReading[] = [];
  for (const visit of visits) {
    const miles = visit.work.odometer!, depths: number[] = [];
    for (const corner of corners) {
      const depth = shallowest(visit, corner), tire = visit.work.inspectionSet!.tires[corner];
      if (depth === null) continue;
      depths.push(depth);
      byTire.set(tire, [...byTire.get(tire) ?? [], {miles, depth}]);
    }
    if (depths.length) set.push({miles, depth: Math.min(...depths)});
  }
  const replaced = entries.filter(row => row.kind === 'replacement'), current = makePlan(vehicle, setup, sessions, replaced).tires;
  // Only the date is known: the mileage then, at the usual rate, but no later than the set's first reading.
  const installed = setup.installedMiles !== null ? {miles: setup.installedMiles, estimated: false} : setup.installedDate && driving
    ? {miles: Math.round(Math.max(0, Math.min(driving.miles - driving.perDay * (day(driving.date) - day(setup.installedDate)), ...set.map(row => row.miles)))), estimated: true} : null;
  // A tire replaced on its own went on at its record's mileage, the others with the set.
  const records = corners.map(corner => ({readings: byTire.get(current[corner]) ?? [],
    installedMiles: current[corner].startsWith(setup.setId) ? installed?.miles ?? null : replaced.find(row => row.id === current[corner])?.odometer ?? null}));
  const now = Math.max(odometer ?? 0, installed?.miles ?? 0, ...set.map(row => row.miles), ...records.map(row => row.installedMiles ?? 0));
  // After a rotation logged without its pattern nobody knows which tire is where: one estimate for the set.
  const lost = set.length > 0 && !records.some(row => row.readings.length);
  const estimates = lost ? [] : estimateWear(records, now, limit);
  const tires = Object.fromEntries(corners.flatMap((corner, i) => estimates[i] ? [[corner, estimates[i]]] : [])) as TireWear['tires'];
  const ranked = corners.flatMap(corner => tires[corner] ? [{...tires[corner], corner}] : []).sort((a, b) => a.left - b.left);
  const whole = lost ? estimateWear([{readings: set, installedMiles: installed?.miles}], now, limit)[0] : null;
  const first = ranked[0] ?? (whole && {...whole, corner: null});
  return first ? {tires, first, odometer: now, installed} : null;
}

/** Rounded to what the estimate can support. */
export const wearMiles = (value: number) => value >= 10_000 ? Math.round(value / 1000) * 1000 : Math.round(value / 500) * 500;
