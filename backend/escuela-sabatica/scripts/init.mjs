import fs from "node:fs/promises";
import {createHash} from "node:crypto";
import {getPool,withDb,yearSeed} from "../lib/db.mjs";
import {alias,hashPassword,password,str,quarterDates,localToday} from "../lib/domain.mjs";
const migrations=["001_escuela_sabatica.sql","002_registros_cualquier_dia.sql"];
try{
 await withDb(async c=>{
  await c.query("SELECT pg_advisory_xact_lock(29122027)");
  await c.query("CREATE SCHEMA IF NOT EXISTS es");
  await c.query("CREATE TABLE IF NOT EXISTS es.migrations (name text PRIMARY KEY,checksum text NOT NULL,applied_at timestamptz NOT NULL DEFAULT now())");
  for(const name of migrations){
    const sql=(await fs.readFile(new URL("../db/"+name,import.meta.url),"utf8")).replace(/^\uFEFF/,"").replace(/\r\n/g,"\n");
    const sha=createHash("sha256").update(sql).digest("hex");
    const prev=(await c.query("SELECT checksum FROM es.migrations WHERE name=$1",[name])).rows[0];
    if(prev&&prev.checksum!==sha)throw new Error("Huella de migración distinta: "+name+". No editar una migración aplicada.");
    if(!prev){
      await c.query(sql);
      await c.query("INSERT INTO es.migrations(name,checksum) VALUES($1,$2)",[name,sha]);
      console.log("Migración preparada:",name);
    }
  }
  await yearSeed(c,2027,quarterDates);
  const currentYear=Number(localToday().slice(0,4));
  if(currentYear!==2027&&currentYear>=2026&&currentYear<=2100)await yearSeed(c,currentYear,quarterDates);
  const existing=(await c.query("SELECT id FROM es.users WHERE role='superadmin'")).rows[0];
  if(!existing){
    const a=alias(process.env.ES_ADMIN_ALIAS||"superadmin@es.com");
    const n=str(process.env.ES_ADMIN_NAME||"Superadministración",100,"Nombre");
    const p=password(process.env.ES_ADMIN_PASSWORD);
    await c.query("INSERT INTO es.users(alias,name,role,password_hash,must_change) VALUES($1,$2,'superadmin',$3,false)",[a,n,hashPassword(p)]);
    console.log("Superadministrador creado:",a);
  }else console.log("Superadministrador existente conservado.");
  console.log("Cinco clases permanentes y trimestres del año actual y 2027 preparados.");
 },{transaction:true});
 console.log("Migraciones confirmadas; no se eliminaron datos.");
}catch(e){console.error("No se confirmó la inicialización:",e.code||e.message);process.exitCode=1;}
finally{try{await getPool().end();}catch{}}
