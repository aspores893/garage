import postgres from 'postgres';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

if(!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const sql=postgres(process.env.DATABASE_URL,{max:1});
try {
  const files=(await readdir('migrations')).filter(name=>/^\d+_.*\.sql$/.test(name)).sort();
  await sql.begin(async tx=>{
    await tx`SELECT pg_advisory_xact_lock(1850770)`;
    await tx`CREATE TABLE IF NOT EXISTS garage_migrations(name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz DEFAULT now())`;
    for(const name of files){
      const body=await readFile(`migrations/${name}`,'utf8');
      const sum=createHash('sha256').update(body).digest('hex');
      const [row]=await tx`SELECT checksum FROM garage_migrations WHERE name=${name}`;
      if(row){
        if(row.checksum!==sum)throw new Error(`Applied migration changed: ${name}`);
        continue;
      }
      await tx.unsafe(body);
      await tx`INSERT INTO garage_migrations(name,checksum) VALUES(${name},${sum})`;
      console.log(`Applied ${name}`);
    }
  });
} finally {
  await sql.end();
}
