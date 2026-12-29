import pg from "pg";
let pool;
export function getPool(){
  if(!process.env.ES_DATABASE_URL||!process.env.ES_DATABASE_NAME)throw new Error("Configurar ES_DATABASE_URL y ES_DATABASE_NAME.");
  if(!/^escuela_sabatica(?:_[a-z0-9]+)*$/.test(process.env.ES_DATABASE_NAME))throw new Error("La base debe ser dedicada: escuela_sabatica o escuela_sabatica_...");
  if(!pool)pool=new pg.Pool({connectionString:process.env.ES_DATABASE_URL,max:5,connectionTimeoutMillis:8000,idleTimeoutMillis:15000});
  return pool;
}
export async function withDb(fn,{transaction=false}={}){
 const c=await getPool().connect();
 try{
  const {rows:[r]}=await c.query("SELECT current_database() AS db");
  if(r.db!==process.env.ES_DATABASE_NAME)throw new Error("La conexión no corresponde a la base configurada de Escuela Sabática.");
  if(transaction)await c.query("BEGIN");
  const x=await fn(c);
  if(transaction)await c.query("COMMIT");
  return x;
 }catch(e){if(transaction)await c.query("ROLLBACK").catch(()=>{});throw e;}
 finally{c.release();}
}
export async function audit(c,user,action,entity,id=null){
 await c.query("INSERT INTO es.audit(actor_id,action,entity,entity_id) VALUES($1,$2,$3,$4)",[user?.id??null,action,entity,id===null?null:String(id)]);
}
export async function yearSeed(c,year,quarterDates){
 for(let q=1;q<=4;q++){
  const d=quarterDates(year,q);
  const {rows:[p]}=await c.query("INSERT INTO es.periods(year,quarter,starts_on,ends_on) VALUES($1,$2,$3,$4) ON CONFLICT(year,quarter) DO NOTHING RETURNING id",[year,q,d.start,d.end]);
  if(p)for(let i=0;i<d.dates.length;i++)await c.query("INSERT INTO es.lesson_days(period_id,number,date) VALUES($1,$2,$3)",[p.id,i+1,d.dates[i]]);
 }
}
