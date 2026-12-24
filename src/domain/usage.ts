// How the owner uses the app (owner, 2026-12-24: "a way to track me while i use the app doing jobs, so we can analyze where
// i might be having trouble"). The events the browser sends, and the summary that points at the steps to look into.
import {z} from 'zod';

export const usageKinds = [
  /** The screen or step now shown; every event after it happened there. */ 'place',
  /** A sheet opened over it. */ 'sheet',
  /** Every tap says where it landed (x, y on a vw by vh screen, scrolled to sy unless it is a
   * pinned bar) and the edges of the control (bx, by, bw, bh), with the sheet that was open. */ 'tap',
  /** A tap that did nothing, and why (missReasons); 'near' names the control it most likely meant, gap px away. */ 'miss', 'swipe',
  /** A field was edited: its text, how long it took and how much was erased. */ 'field',
  /** What was searched for. */ 'search',
  'play', 'pause', /** Jumped within the video, from and to in seconds. */ 'seek',
  /** Another app, or the phone locked. */ 'away', 'return',
  /** A message the app showed. */ 'message', /** A failed request or a crash. */ 'error',
  /** Up and down the page, sent when the place changes. */ 'scroll',
] as const;
export const usageEvent = z.object({
  run: z.uuid(), seq: z.number().int().min(0).max(1_000_000), at: z.iso.datetime(), kind: z.enum(usageKinds), label: z.string().max(160),
  data: z.record(z.string().max(20), z.union([z.string().max(160), z.number(), z.boolean()])).default({}),
}).strict();
export type UsageEvent = z.infer<typeof usageEvent>;
/** Why a tap did nothing. The last three are ordinary: closing the keyboard, stopping a scroll, the space around things. */
export const missReasons = ['off', 'near', 'slip', 'held', 'text', 'keyboard', 'scroll', 'space'] as const;
/** The miss in words, or null for an ordinary one. */
export function missText({label, data}: Pick<UsageEvent, 'label' | 'data'>): string | null {
  switch (data.why) {
    case 'off': return `"${label}" while it was off`;
    case 'near': return `${data.gap} px beside "${label}"`;
    case 'slip': return `"${label}", pressed but not registered`;
    case 'held': return `"${label}", held too long`;
    case 'text': return `"${label}", not a button`;
    default: return null;
  }
}
export const usageBatch = z.object({events: z.array(z.unknown()).min(1).max(500)}).strict();

/** A recorded opening of the app. */
export type Replay = {run: string; from: string; to: string; bytes: number};

type Count = {label: string; count: number};
/** One step (or screen) of one visit, all its openings together. */
export type UsageSpot = {
  key: string; car: string; session: string; screen: string; label: string; job: string; step: number; of: number;
  first: string; /** Each opening of the app it was seen in, and when. */ runs: {run: string; at: number}[]; opened: number; seconds: number; away: number; awaySeconds: number;
  taps: number; plays: number; rewinds: number; hunting: number; erased: number;
  /** Every tap here that says where it landed. */ points: UsageEvent[];
  misses: Count[]; /** Opened something and left it straight away, the mark of a wrong tap. */ mistaken: Count[]; repeats: Count[]; messages: Count[]; errors: Count[]; searches: Count[];
  /** Orders the list only: more signs of trouble first. Time isn't one of them, since most of it is work on the car. */ signs: number;
};
const add = (list: Count[], label: string) => { const row = list.find(item => item.label === label); if (row) row.count++; else list.push({label, count: 1}); };
const total = (list: Count[]) => list.reduce((sum, row) => sum + row.count, 0);
const at = (event: UsageEvent) => Date.parse(event.at);
/** A look at another app shorter than this is a notification, not a search for help. */
const awayFrom = 10;
/** Opened and left within this many ms. */
const quick = 2000;
/** The same thing tapped this many times, each within 2 seconds of the last. */
const repeated = 3;

/** Every place the owner was, in the order first opened. */
export function usageSpots(events: UsageEvent[]): UsageSpot[] {
  const spots = new Map<string, UsageSpot>();
  const runs = [...Map.groupBy(events, event => event.run).values()].map(run => run.sort((a, b) => a.seq - b.seq)).sort((a, b) => at(a[0]) - at(b[0]));
  for (const run of runs) {
    let spot: UsageSpot | null = null, from = null as UsageSpot | null, came = 0, sheet = {label: '', at: 0}, last = 0, hidden = false, streak = {label: '', count: 0, at: 0};
    for (const event of run) {
      const now = at(event), text = (name: string) => String(event.data[name] ?? ''), number = (name: string) => Number(event.data[name] ?? 0);
      if (spot && !hidden) spot.seconds += Math.max(0, now - last) / 1000;
      last = now;
      if (event.kind === 'place') {
        const here: UsageSpot | null = spot, key: string = [text('session'), text('car'), text('screen'), text('step')].join('|');
        spot = spots.get(key) ?? {key, car: text('car'), session: text('session'), screen: text('screen'), label: event.label, job: text('job'), step: number('n'), of: number('of'),
          first: event.at, runs: [], points: [], opened: 0, seconds: 0, away: 0, awaySeconds: 0, taps: 0, plays: 0, rewinds: 0, hunting: 0, erased: 0,
          misses: [], mistaken: [], repeats: [], messages: [], errors: [], searches: [], signs: 0};
        spots.set(key, spot);
        spot.opened++;
        if (spot.runs.at(-1)?.run !== event.run) spot.runs.push({run: event.run, at: now});
        // Back where the owner just was, within a moment.
        const visited: UsageSpot | null = here;
        if (visited && from === spot && visited !== spot && now - came < quick) add(spot.mistaken, visited.label);
        from = visited;
        came = now;
        streak = {label: '', count: 0, at: 0};
      }
      if (event.kind === 'away') hidden = true;
      if (event.kind === 'return') hidden = false;
      if (!spot) continue;
      if (event.kind === 'return' && number('s') >= awayFrom) { spot.away++; spot.awaySeconds += number('s'); }
      if (event.kind === 'play') spot.plays++;
      if (event.kind === 'seek' && number('to') < number('from') - 2) spot.rewinds++;
      if (event.kind === 'scroll') spot.hunting += number('turns');
      if (event.kind === 'field') spot.erased += number('erased');
      if (event.kind === 'tap') spot.taps++;
      if ((event.kind === 'tap' || event.kind === 'miss') && event.data.vw) spot.points.push(event);
      const missed = event.kind === 'miss' && missText(event);
      if (missed) add(spot.misses, missed);
      if (event.kind === 'sheet') {
        if (event.data.open) sheet = {label: event.label, at: now};
        else if (sheet.label === event.label && now - sheet.at < quick) add(spot.mistaken, event.label);
      }
      if (event.kind === 'message' && ['error', 'warning'].includes(text('tone'))) add(spot.messages, event.label);
      if (event.kind === 'error') add(spot.errors, event.label);
      if (event.kind === 'search') add(spot.searches, event.label);
      if (event.kind === 'tap' || missed) {
        streak = streak.label === event.label && now - streak.at < 2000 ? {label: event.label, count: streak.count + 1, at: now} : {label: event.label, count: 1, at: now};
        if (streak.count === repeated) add(spot.repeats, event.label);
      }
    }
  }
  for (const spot of spots.values()) spot.signs = 3 * total(spot.errors) + 2 * (total(spot.messages) + total(spot.repeats) + total(spot.mistaken) + spot.away) + total(spot.misses)
    + spot.rewinds + total(spot.searches) + (spot.session ? 2 * (spot.opened - 1) : 0) + Math.floor(spot.hunting / 4) + Math.floor(spot.erased / 5);
  return [...spots.values()].sort((a, b) => a.first.localeCompare(b.first));
}

const times = (count: number) => count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`;
const minutes = (seconds: number) => seconds < 90 ? `${Math.round(seconds)} s` : `${Math.round(seconds / 60)} min`;
const listed = (list: Count[]) => list.map(row => `"${row.label}"${row.count > 1 ? ` x${row.count}` : ''}`).join(', ');
/** What happened at a spot, in plain words, the strongest signs first. */
export function spotFacts(spot: UsageSpot): string[] {
  return [
    spot.errors.length && `Errors: ${listed(spot.errors)}`,
    spot.messages.length && `Messages: ${listed(spot.messages)}`,
    spot.away && `Left the app ${times(spot.away)} (${minutes(spot.awaySeconds)})`,
    spot.opened > 1 && `Opened ${times(spot.opened)}`,
    spot.repeats.length && `Tapped over and over: ${listed(spot.repeats)}`,
    spot.misses.length && `Taps that did nothing: ${spot.misses.map(row => row.label + (row.count > 1 ? ` x${row.count}` : '')).join('; ')}`,
    spot.mistaken.length && `Opened and left straight away: ${listed(spot.mistaken)}`,
    spot.rewinds && `Rewound the video ${times(spot.rewinds)}`,
    spot.searches.length && `Searched: ${listed(spot.searches)}`,
    spot.hunting > 3 && `Scrolled back and forth ${times(spot.hunting)}`,
    spot.erased > 4 && `Erased ${spot.erased} characters`,
  ].filter(fact => typeof fact === 'string');
}
/** One opening of the app, for its replay: what it was about, and the moments to jump to. */
export type Opening = {run: string; car: string; title: string; detail: string; moments: {at: number; label: string; trouble: boolean}[]};
export function opening(events: UsageEvent[]): Opening | null {
  const run = [...events].sort((a, b) => a.seq - b.seq), places = run.filter(event => event.kind === 'place');
  if (!places.length) return null;
  const steps = places.filter(event => event.data.of), numbers = steps.map(event => Number(event.data.n)), low = Math.min(...numbers), high = Math.max(...numbers);
  const names = [...new Set(places.map(event => event.label))];
  const moments = run.flatMap(event => {
    const text = event.kind === 'place' ? event.label : event.kind === 'miss' ? missText(event) : event.kind === 'error' || event.kind === 'message' && ['error', 'warning'].includes(String(event.data.tone)) ? event.label
      : event.kind === 'return' && Number(event.data.s) >= awayFrom ? `Back after ${minutes(Number(event.data.s))}` : null;
    return text ? [{at: at(event), label: event.kind === 'miss' ? `Tap ${text}` : text, trouble: event.kind !== 'place'}] : [];
  });
  return {run: run[0].run, car: String((steps[0] ?? places[0]).data.car), moments,
    title: steps.length ? 'Visit' : names.slice(0, 3).join(', '),
    detail: steps.length ? low === high ? `Step ${low} of ${steps[0].data.of}` : `Steps ${low} to ${high} of ${steps[0].data.of}` : ''};
}
/** The report as text: each visit's steps with their time, then the spots with the most signs of trouble. */
export function usageReport(events: UsageEvent[], count = 15): string {
  const spots = usageSpots(events), place = (spot: UsageSpot) => [spot.car, spot.of ? `step ${spot.step} of ${spot.of}` : spot.screen, spot.label].filter(Boolean).join(', ');
  const lines = [`${events.length} events, ${new Set(events.map(event => event.run)).size} openings of the app`];
  for (const [session, rows] of Map.groupBy(spots.filter(spot => spot.session), spot => spot.session)) {
    lines.push('', `Visit ${session} (${rows[0].car}, ${rows[0].first.slice(0, 10)}), ${minutes(rows.reduce((sum, row) => sum + row.seconds, 0))} on screen`);
    for (const row of rows) lines.push(`  ${row.of ? `${row.step}/${row.of}` : row.screen}  ${row.label}  ${minutes(row.seconds)}${row.job ? `  [${row.job}]` : ''}`);
  }
  const trouble = spots.filter(spot => spot.signs).sort((a, b) => b.signs - a.signs).slice(0, count);
  const taps = events.filter(event => event.kind === 'tap').length, missed = events.filter(event => event.kind === 'miss' && missText(event));
  if (taps + missed.length) lines.push('', `${taps + missed.length} taps, ${missed.length} did nothing (${missReasons.map(why => [missed.filter(event => event.data.why === why).length, why] as const).filter(([n]) => n).map(row => row.join(' ')).join(', ') || 'none'})`);
  lines.push('', trouble.length ? 'Most signs of trouble' : 'No signs of trouble');
  for (const spot of trouble) lines.push(`  ${place(spot)} (${minutes(spot.seconds)})`, ...spotFacts(spot).map(fact => `    ${fact}`));
  return lines.join('\n');
}
