import pg from 'pg';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const raw=process.env.NEXOR_DATABASE_URL;
if(!raw)throw Error('Falta NEXOR_DATABASE_URL.');
const url=new URL(raw);
if(!['postgresql:','postgres:'].includes(url.protocol)||url.pathname!=='/nexor'||decodeURIComponent(url.username)!=='nexor_app'||url.searchParams.get('sslmode')!=='verify-full')throw Error('Usá la URL dedicada de nexor_app en la base nexor, con TLS verify-full.');
const pool=new pg.Pool({connectionString:raw,max:1,connectionTimeoutMillis:10000});
try{
 const c=await pool.connect();
 try{
  const {rows:[r]}=await c.query('SELECT current_database() AS db, current_user AS usr');
  if(r.db!=='nexor'||r.usr!=='nexor_app')throw Error('Base o usuario inesperado.');
  await c.query('BEGIN');
  await c.query('SELECT pg_advisory_xact_lock(20261230)');
  await c.query('CREATE TABLE IF NOT EXISTS nexor_migrations(name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())');
  const name='002-commerce.sql',sql=(await readFile(new URL(name,import.meta.url),'utf8')).replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
  const sha=createHash('sha256').update(sql).digest('hex');
  const {rows:[old]}=await c.query('SELECT checksum FROM nexor_migrations WHERE name=$1',[name]);
  if(old&&old.checksum!==sha)throw Error('La huella de la migración cambió.');
  if(!old){await c.query(sql);await c.query('INSERT INTO nexor_migrations(name,checksum) VALUES($1,$2)',[name,sha]);}
  await c.query('COMMIT');
  console.log('Migración NEXOR 002 confirmada. Stock, fotos y precios anteriores conservados.');
 }catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}
}catch(e){console.error('Migración no confirmada:',e.code||e.message);process.exitCode=1}finally{await pool.end()}
