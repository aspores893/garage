import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

function connect() {
  if(!process.env.DATABASE_URL)throw new Error('DATABASE_URL is required');
  return drizzle(postgres(process.env.DATABASE_URL,{max:8,connect_timeout:5,idle_timeout:20}),{schema});
}
let connection:ReturnType<typeof connect>|undefined;
export function db(){return connection ??= connect();}
