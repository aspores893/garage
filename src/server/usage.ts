import {gunzipSync,gzipSync} from 'node:zlib';
import {asc,eq,gte,sql} from 'drizzle-orm';
import {z} from 'zod';
import {usageBatch,usageEvent,type Replay,type UsageEvent} from '../domain/usage';
import {db} from './db';
import {readLimited} from './media';
import {usageEvents,usageReplays} from './schema';
import {RequestError} from './store';

const iso=(value:string)=>new Date(value).toISOString();
/** Saves a batch, without any event that can't be read. The browser sends one again when it can't tell whether it arrived, so a known event is left alone. */
export async function saveUsage(input:unknown){
  const {events:sent}=usageBatch.parse(input),events=sent.flatMap(row=>usageEvent.safeParse(row).data??[]);
  if(!events.length)throw new RequestError('These usage events could not be read.',422);
  await db().insert(usageEvents).values(events).onConflictDoNothing();
  return {saved:events.length};
}
/** Events since a day (the last 30 days by default), in order, and the replays there are. */
export async function listUsage(since:string|null):Promise<{events:UsageEvent[];replays:Replay[]}>{
  const from=since===null?new Date(Date.now()-30*86_400_000).toISOString():z.iso.date().parse(since)+'T00:00:00Z';
  const [events,replays]=await Promise.all([
    db().select().from(usageEvents).where(gte(usageEvents.at,from)).orderBy(asc(usageEvents.run),asc(usageEvents.seq)),
    db().select({run:usageReplays.run,from:sql<string>`min(${usageReplays.fromAt})`,to:sql<string>`max(${usageReplays.toAt})`,bytes:sql<number>`sum(length(${usageReplays.data}))::int`})
      .from(usageReplays).where(gte(usageReplays.toAt,from)).groupBy(usageReplays.run),
  ]);
  return {events:events.map(({run,seq,at,kind,label,data})=>({run,seq,at:iso(at),kind,label,data})),replays:replays.map(row=>({...row,from:iso(row.from),to:iso(row.to)}))};
}
const recorded=z.array(z.looseObject({type:z.number().int(),timestamp:z.number()})).min(1);
/** One part of a replay, gzipped unless it left with the app (a beacon). Sent again after a lost answer, it is left alone. */
export async function saveReplay(request:Request,run:string,part:unknown){
  const sent=await readLimited(request,8*1024*1024),zipped=sent[0]===0x1f&&sent[1]===0x8b;
  let events;
  try{events=recorded.parse(JSON.parse((zipped?gunzipSync(sent,{maxOutputLength:64*1024*1024}):sent).toString('utf8')));}
  catch{throw new RequestError('This part of the replay could not be read.');}
  await db().insert(usageReplays).values({run,part:z.coerce.number().int().min(0).max(100_000).parse(part),
    fromAt:new Date(events[0].timestamp).toISOString(),toAt:new Date(events.at(-1)!.timestamp).toISOString(),data:zipped?sent:gzipSync(sent)}).onConflictDoNothing();
  return {saved:events.length};
}
/** A whole replay: its parts' events as one list. */
export async function loadReplay(run:string){
  const parts=await db().select({data:usageReplays.data}).from(usageReplays).where(eq(usageReplays.run,run)).orderBy(asc(usageReplays.part));
  if(!parts.length)throw new RequestError('This replay was not found.',404);
  const body='['+parts.map(row=>gunzipSync(row.data).toString('utf8').slice(1,-1)).join(',')+']';
  return new Response(body,{headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
}
