import fs from "node:fs/promises";
import {createHash} from "node:crypto";
import {getPool,withDb,yearSeed} from "../lib/db.mjs";
import {alias,hashPassword,password,str,quarterDates} from "../lib/domain.mjs";
const sql=(await fs.readFile(new URL("../db/001_escuela_sabatica.sql",import.meta.url),"utf8")).replace(/^\uFEFF/,"").replace(/\r\n/g,"\n");
const sha=createHash("sha256").update(sql).digest("hex");
try{
 await withDb(async c=>{
  await c.query("SELECT pg_advisory_xact_lock(29122027)");
  await c.query("CREATE SCHEMA IF NOT EXISTS es");
  await c.query("CREATE TABLE IF NOT EXISTS es.migrations (name text PRIMARY KEY,checksum text NOT NULL,applied_at timestamptz NOT NULL DEFAULT now())");
  const prev=(await c.query("SELECT checksum FROM es.migrations WHERE name='001_escuela_sabatica.sql'")).rows[0];
  if(prev&&prev.checksum!==sha)throw new Error("Huella de migración distinta. No editar una migración aplicada.");
  if(!prev){await c.query(sql);await c.query("INSERT INTO es.migrations(name,checksum) VALUES('001_escuela_sabatica.sql',$1)",[sha]);}
  await yearSeed(c,2027,quarterDates);
  const existing=(await c.query("SELECT id FROM es.users WHERE role='superadmin'")).rows[0];
  if(!existing){
    const a=alias(process.env.ES_ADMIN_ALIAS||"superadmin@es.com");
    const n=str(process.env.ES_ADMIN_NAME||"Superadministración",100,"Nombre");
    const p=password(process.env.ES_ADMIN_PASSWORD);
    await c.query("INSERT INTO es.users(alias,name,role,password_hash,must_change) VALUES($1,$2,'superadmin',$3,false)",[a,n,hashPassword(p)]);
    console.log("Superadministrador creado:",a);
  }else console.log("Superadministrador existente conservado.");
  console.log("Cinco clases permanentes y trimestres 2027 preparados.");
 },{transaction:true});
}catch(e){console.error("No se confirmó la inicialización:",e.code||e.message);process.exitCode=1;}
finally{try{await getPool().end();}catch{}}
