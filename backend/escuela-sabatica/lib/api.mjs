import {AppError,fail,requireAdmin,requireSuper,classAllowed,isAdmin,int,classId,str,alias,password,hashPassword,checkPassword,hashToken,newToken,isoDate,localToday,ageAt,defaultClass,saturday,quarterDates,money,pesos,asCents,remaining,csvRows,attendanceValue} from "./domain.mjs";
import {audit,yearSeed} from "./db.mjs";

const scope=u=>isAdmin(u)?null:Number(u.class_id);
const one=async(c,sql,params=[])=> (await c.query(sql,params)).rows[0];
const list=async(c,sql,params=[])=> (await c.query(sql,params)).rows;
const need=(o,msg="Registro no encontrado.")=>{if(!o)fail(msg,404);return o;};
const pub=u=>({id:u.id,alias:u.alias,name:u.name,role:u.role,class_id:u.class_id,must_change:u.must_change});
const userFields="id,alias,name,role,class_id,active,must_change";
const studentFields="id,name,birth_date::text AS birth_date,class_id,active";
const periodFields="id,year,quarter,starts_on::text AS starts_on,ends_on::text AS ends_on,lesson_price";
const DUMMY="00000000000000000000000000000000:"+"0".repeat(128);
export async function authenticate(c,token,write=false){
 if(!token||!/^[-_A-Za-z0-9]{43}$/.test(token))fail("Iniciá sesión nuevamente.",401);
 const u=await one(c,"SELECT "+userFields+",password_hash FROM es.users WHERE token_hash=$1 AND active AND expires_at>now()"+(write?" FOR UPDATE":""),[hashToken(token)]);
 if(!u)fail("Sesión finalizada. Iniciá sesión nuevamente.",401);
 return u;
}
export async function login(c,b){
 const a=alias(b.alias);
 if(typeof b.password!=="string"||b.password.length>128||!b.password)fail("Credenciales incorrectas.",401);
 const u=await one(c,"SELECT "+userFields+",password_hash FROM es.users WHERE alias=$1 FOR UPDATE",[a]);
 // Limit per alias, persisted even when credentials fail.
 await c.query("DELETE FROM es.login_attempts WHERE started_at<now()-interval '1 day'");
 const attempts=await one(c,`INSERT INTO es.login_attempts AS l(alias,count,started_at) VALUES($1,1,now())
 ON CONFLICT(alias) DO UPDATE SET
 count=CASE WHEN l.started_at<now()-interval '15 minutes' THEN 1 ELSE l.count+1 END,
 started_at=CASE WHEN l.started_at<now()-interval '15 minutes' THEN now() ELSE l.started_at END
 RETURNING count`,[a]);
 if(attempts.count>8)return {error:"Demasiados intentos. Intentá nuevamente en 15 minutos.",status:429};
 const valid=checkPassword(b.password,u?.password_hash||DUMMY);
 if(!u||!u.active||!valid)return {error:"Credenciales incorrectas.",status:401};
 const token=newToken();
 await c.query("UPDATE es.users SET token_hash=$1,expires_at=now()+interval '12 hours' WHERE id=$2",[hashToken(token),u.id]);
 await c.query("DELETE FROM es.login_attempts WHERE alias=$1",[a]);
 await audit(c,u,"inicio_sesion","sesion");
 return {user:pub(u),token};
}
export async function logout(c,u){await c.query("UPDATE es.users SET token_hash=NULL,expires_at=NULL WHERE id=$1",[u.id]);await audit(c,u,"cierre_sesion","sesion");return {ok:true,clear:true};}
async function student(c,u,id,{lock=false,active=false}={}){
 const s=need(await one(c,"SELECT "+studentFields+" FROM es.students WHERE id=$1"+(lock?" FOR UPDATE":""),[int(id)]),"Alumno no encontrado.");
 classAllowed(u,s.class_id);if(active&&!s.active)fail("El alumno está inactivo.",409);
 return s;
}
async function period(c,id,lock=false){return need(await one(c,"SELECT "+periodFields+" FROM es.periods WHERE id=$1"+(lock?" FOR UPDATE":""),[int(id)]),"Trimestre no encontrado.");}
async function meeting(c,u,id,lock=false){
 const m=need(await one(c,"SELECT id,class_id,period_id,date::text AS date,label,version FROM es.meetings WHERE id=$1"+(lock?" FOR UPDATE":""),[int(id)]),"Asistencia no encontrada.");
 classAllowed(u,m.class_id);return m;
}
async function addRoster(c,m){
 return (await c.query(`INSERT INTO es.attendance(meeting_id,student_id)
 SELECT $1,e.student_id FROM es.enrollments e
 WHERE e.class_id=$2 AND e.starts_on<=$3::date AND (e.ends_on IS NULL OR $3::date<e.ends_on)
 ON CONFLICT DO NOTHING`,[m.id,m.class_id,m.date])).rowCount;
}
async function eventsFor(c,u){
 return list(c,`SELECT e.id,e.class_id,e.title,e.body,e.date::text AS date,e.created_by,n.name AS author,
  r.read_at,(r.read_at IS NULL AND e.created_by<>$2) AS unread
  FROM es.events e JOIN es.users n ON n.id=e.created_by
  LEFT JOIN es.event_reads r ON r.event_id=e.id AND r.user_id=$2
  WHERE ($1::int IS NULL OR e.class_id IS NULL OR e.class_id=$1)
  ORDER BY e.date DESC,e.id DESC LIMIT 200`,[scope(u),u.id]);
}
async function listing(c,u){
 const f=scope(u);
 const classes=await list(c,"SELECT * FROM es.classes WHERE ($1::int IS NULL OR id=$1) ORDER BY id",[f]);
 const students=await list(c,"SELECT "+studentFields+" FROM es.students WHERE ($1::int IS NULL OR class_id=$1) ORDER BY active DESC,name,id",[f]);
 const periods=await list(c,"SELECT "+periodFields+" FROM es.periods ORDER BY year DESC,quarter");
 const dates=await list(c,"SELECT period_id,number,date::text AS date FROM es.lesson_days ORDER BY period_id,number");
 const teachers=isAdmin(u)?await list(c,"SELECT "+userFields+" FROM es.users ORDER BY role,name"):await list(c,"SELECT id,name,role,class_id,active FROM es.users WHERE role='docente' AND class_id=$1 ORDER BY name",[f]);
 const events=await eventsFor(c,u);
 return {user:pub(u),classes,students,periods,dates,teachers,events,today:localToday()};
}
async function report(c,u,pid,cid){
 const p=await period(c,pid);
 const f=cid?classId(cid):scope(u);if(f!==null)classAllowed(u,f);
 const rows=await list(c,`WITH weekly AS (
 SELECT a.student_id,m.date,
 bool_or(a.status IS NOT NULL) AS recorded,
 bool_or(a.status IN ('presente','tarde')) AS attended,
 bool_or(a.status='tarde') AS late,
 bool_or(a.studied) AS studied,
 bool_or(a.verse) AS verse
 FROM es.attendance a JOIN es.meetings m ON m.id=a.meeting_id
 WHERE m.period_id=$1 GROUP BY a.student_id,m.date
 ), atot AS (
 SELECT student_id,count(*) FILTER (WHERE recorded)::int AS recorded,
 count(*) FILTER (WHERE attended)::int AS attended,
 count(*) FILTER (WHERE recorded AND NOT attended)::int AS absent,
 count(*) FILTER (WHERE late)::int AS late,
 count(*) FILTER (WHERE studied)::int AS studied,
 count(*) FILTER (WHERE verse)::int AS verse
 FROM weekly GROUP BY student_id
 ), ftot AS (
 SELECT student_id,sum(amount) AS paid FROM es.contributions
 WHERE period_id=$1 AND voided_at IS NULL GROUP BY student_id
 )
 SELECT s.id,s.name,s.active,s.class_id,k.name AS class_name,
 COALESCE(a.recorded,0) AS recorded,COALESCE(a.attended,0) AS attended,
 COALESCE(a.absent,0) AS absent,COALESCE(a.late,0) AS late,
 COALESCE(a.studied,0) AS studied,COALESCE(a.verse,0) AS verse,
 COALESCE(f.paid,0)::numeric(12,2) AS paid
 FROM es.students s JOIN es.classes k ON k.id=s.class_id
 LEFT JOIN atot a ON a.student_id=s.id LEFT JOIN ftot f ON f.student_id=s.id
 WHERE ($2::int IS NULL OR s.class_id=$2)
 AND EXISTS (SELECT 1 FROM es.enrollments e WHERE e.student_id=s.id AND e.starts_on<=$4::date AND (e.ends_on IS NULL OR e.ends_on>$3::date))
 ORDER BY k.id,s.name,s.id`,[p.id,f,p.starts_on,p.ends_on]);
 return {period:p,rows};
}
export async function read(c,u,path,q){
 if(path==="me")return {user:pub(u)};
 if(u.must_change)fail("Cambiá tu contraseña temporal para continuar.",403);
 if(path==="overview")return listing(c,u);
 if(path==="events")return eventsFor(c,u);
 if(path==="meetings"){
   const cid=classId(q.get("class"));classAllowed(u,cid);const date=isoDate(q.get("date"));
   return list(c,`SELECT m.id,m.date::text AS date,m.label,m.version,n.name AS author,
     count(a.student_id)::int AS total,count(a.status)::int AS marked
     FROM es.meetings m JOIN es.users n ON n.id=m.created_by
     LEFT JOIN es.attendance a ON a.meeting_id=m.id
     WHERE m.class_id=$1 AND m.date=$2 GROUP BY m.id,n.name ORDER BY m.created_at,m.id`,[cid,date]);
 }
 if(path==="meeting"){
   const m=await meeting(c,u,q.get("id"));
   const rows=await list(c,`SELECT a.student_id,s.name,a.status,a.studied,a.verse,a.changed_at,n.name AS changed_by
     FROM es.attendance a JOIN es.students s ON s.id=a.student_id
     LEFT JOIN es.users n ON n.id=a.changed_by WHERE a.meeting_id=$1 ORDER BY s.name,s.id`,[m.id]);
   return {meeting:m,rows};
 }
 if(path==="history"){
   const s=await student(c,u,q.get("id"));
   const transfers=await list(c,`SELECT k.name AS class_name,e.starts_on::text AS starts_on,e.ends_on::text AS ends_on,e.reason,n.name AS actor
      FROM es.enrollments e JOIN es.classes k ON k.id=e.class_id LEFT JOIN es.users n ON n.id=e.actor_id
      WHERE e.student_id=$1 ORDER BY e.starts_on DESC,e.id DESC`,[s.id]);
   const attendance=await list(c,`SELECT m.date::text AS date,m.label,k.name AS class_name,a.status,a.studied,a.verse
      FROM es.attendance a JOIN es.meetings m ON m.id=a.meeting_id JOIN es.classes k ON k.id=m.class_id
      WHERE a.student_id=$1 AND a.status IS NOT NULL ORDER BY m.date DESC,m.id DESC LIMIT 500`,[s.id]);
   const contributions=await list(c,`SELECT f.id,f.date::text AS date,f.amount,f.voided_at,f.void_reason,p.year,p.quarter,k.name AS class_name,n.name AS receiver
      FROM es.contributions f JOIN es.periods p ON p.id=f.period_id JOIN es.classes k ON k.id=f.class_id JOIN es.users n ON n.id=f.received_by
      WHERE f.student_id=$1 ORDER BY f.date DESC,f.id DESC LIMIT 500`,[s.id]);
   await audit(c,u,"consultar_historial","alumno",s.id);
   return {student:s,transfers,attendance,contributions};
 }
 if(path==="finance"){
   const p=await period(c,q.get("period"));
   const cid=q.get("class")?classId(q.get("class")):scope(u);if(cid!==null)classAllowed(u,cid);
   const rows=await list(c,`SELECT s.id,s.name,s.class_id,s.active,COALESCE(SUM(f.amount) FILTER (WHERE f.voided_at IS NULL),0)::numeric(12,2) AS paid
      FROM es.students s LEFT JOIN es.contributions f ON f.student_id=s.id AND f.period_id=$1
      WHERE ($2::int IS NULL OR s.class_id=$2) AND (s.active OR f.id IS NOT NULL)
      GROUP BY s.id ORDER BY s.name,s.id`,[p.id,cid]);
   return {period:p,rows};
 }
 if(path==="report"||path==="report.csv"){
   const r=await report(c,u,q.get("period"),q.get("class"));
   if(path==="report")return r;
   await audit(c,u,"exportar_csv","trimestre",r.period.id);
   const rows=[["Trimestre","Año","Alumno","Clase actual","Activo","Sábados registrados","Asistencia","Ausencias","Tardanzas","Lección","Versículo","Aportes ARS","Costo ARS","Pendiente ARS"],
    ...r.rows.map(s=>[r.period.quarter,r.period.year,s.name,s.class_name,s.active?"Sí":"No",s.recorded,s.attended,s.absent,s.late,s.studied,s.verse,s.paid,r.period.lesson_price??"",r.period.lesson_price===null?"":pesos(remaining(r.period.lesson_price,s.paid))])];
   return {csv:csvRows(rows),filename:"escuela-sabatica-"+r.period.year+"-T"+r.period.quarter+".csv"};
 }
 if(path==="audit"){
   requireSuper(u);
   const before=q.get("before"), filter=before&&/^\d+$/.test(before)?before:null;
   const rows=await list(c,`SELECT a.id,a.action,a.entity,a.entity_id,a.created_at,COALESCE(n.name,'Sistema') AS actor,n.role
      FROM es.audit a LEFT JOIN es.users n ON n.id=a.actor_id WHERE ($1::bigint IS NULL OR a.id<$1) ORDER BY a.id DESC LIMIT 100`,[filter]);
   return rows;
 }
 if(path==="reads"){
   requireSuper(u);
   return list(c,`SELECT n.name,n.alias,r.read_at FROM es.event_reads r JOIN es.users n ON n.id=r.user_id WHERE r.event_id=$1 ORDER BY r.read_at`,[int(q.get("id"))]);
 }
 fail("Ruta no encontrada.",404);
}

export async function write(c,u,path,b){
 if(path==="logout")return logout(c,u);
 if(path==="password"){
   if(!checkPassword(b.current,u.password_hash))fail("La contraseña actual no coincide.",400);
   const h=hashPassword(b.next);
   await c.query("UPDATE es.users SET password_hash=$1,must_change=false,token_hash=NULL,expires_at=NULL WHERE id=$2",[h,u.id]);
   await audit(c,u,"cambio_password","usuario",u.id);return {ok:true,clear:true};
 }
 if(u.must_change)fail("Cambiá tu contraseña temporal para continuar.",403);
 if(path==="visit"){
   const module=str(b.module,30,"Módulo");
   if(!["home","students","attendance","finance","classes","teachers","calendar","reports","profile","audit"].includes(module))fail("Módulo inválido.");
   if(module==="audit")requireSuper(u);if(module==="teachers")requireAdmin(u);
   await audit(c,u,"abrir_modulo",module);return {ok:true};
 }
 if(path==="student/create"){
   const name=str(b.name,100,"Nombre"), birth=isoDate(b.birth_date,"Nacimiento"),today=localToday(),suggested=defaultClass(birth,today);
   const cid=classId(b.class_id??suggested);classAllowed(u,cid);
   const starts=b.starts_on?isoDate(b.starts_on,"Fecha de alta"):today;
   if(starts!==today&&!isAdmin(u))fail("Solo administración puede registrar una fecha de alta distinta.",403);
   if(starts>today||starts<birth)fail("Fecha de alta inválida.");
   if(!isAdmin(u)&&suggested!==cid)fail("Por edad corresponde otra clase. Pedile una excepción a administración.",403);
   const duplicate=await one(c,"SELECT id FROM es.students WHERE lower(name)=lower($1) AND birth_date=$2 AND active",[name,birth]);
   if(duplicate)fail("Ya existe un alumno activo con ese nombre y fecha de nacimiento. Consultá con administración.",409);
   const s=await one(c,"INSERT INTO es.students(name,birth_date,class_id,created_by) VALUES($1,$2,$3,$4) RETURNING id",[name,birth,cid,u.id]);
   await c.query("INSERT INTO es.enrollments(student_id,class_id,starts_on,actor_id,reason) VALUES($1,$2,$3,$4,$5)",[s.id,cid,starts,u.id,suggested===cid?"Alta":"Excepción autorizada"]);
   await audit(c,u,"alta","alumno",s.id);return s;
 }
 if(path==="student/edit"){
   const s=await student(c,u,b.id,{lock:true,active:true}),name=str(b.name,100,"Nombre"),birth=isoDate(b.birth_date,"Nacimiento");
   const suggested=defaultClass(birth);if(!isAdmin(u)&&birth!==s.birth_date&&suggested!==s.class_id)fail("El cambio de edad requiere autorización.",403);
   await c.query("UPDATE es.students SET name=$1,birth_date=$2 WHERE id=$3",[name,birth,s.id]);
   await audit(c,u,"edicion","alumno",s.id);return {ok:true};
 }
 if(path==="student/transfer"){
   requireAdmin(u);
   const s=await student(c,u,b.id,{lock:true,active:true}),cid=classId(b.class_id);
   if(cid===s.class_id)fail("El alumno ya pertenece a esa clase.");
   const date=localToday(),reason=str(b.reason??"",200,"Motivo",true)||"Traslado autorizado";
   await c.query("UPDATE es.enrollments SET ends_on=$1 WHERE student_id=$2 AND ends_on IS NULL",[date,s.id]);
   await c.query("INSERT INTO es.enrollments(student_id,class_id,starts_on,actor_id,reason) VALUES($1,$2,$3,$4,$5)",[s.id,cid,date,u.id,reason]);
   await c.query("UPDATE es.students SET class_id=$1 WHERE id=$2",[cid,s.id]);
   await audit(c,u,"traslado","alumno",s.id);return {ok:true};
 }
 if(path==="student/deactivate"){
   requireAdmin(u);const s=await student(c,u,b.id,{lock:true,active:true});
   await c.query("UPDATE es.enrollments SET ends_on=$1 WHERE student_id=$2 AND ends_on IS NULL",[localToday(),s.id]);
   await c.query("UPDATE es.students SET active=false WHERE id=$1",[s.id]);
   await audit(c,u,"baja_logica","alumno",s.id);return {ok:true};
 }
 if(path==="class/edit"){
   const cid=classId(b.id);classAllowed(u,cid);
   const name=str(b.name,60,"Nombre"),animal=str(b.animal??"",100,"Animal",true),motto=str(b.motto??"",200,"Lema",true),
   verse=str(b.verse??"",250,"Referencia del versículo",true),song=str(b.song??"",200,"Título del canto",true);
   if(typeof b.color!=="string"||!/^#[0-9a-f]{6}$/i.test(b.color))fail("Color inválido.");
   await c.query("UPDATE es.classes SET name=$1,color=$2,animal=$3,motto=$4,verse=$5,song=$6 WHERE id=$7",[name,b.color,animal,motto,verse,song,cid]);
   await audit(c,u,"edicion","clase",cid);return {ok:true};
 }
 if(path==="user/create"){
   requireAdmin(u);const role=b.role||"docente";
   if(role!=="docente"&&!(role==="admin"&&u.role==="superadmin"))fail("Rol no permitido.",403);
   const a=alias(b.alias),name=str(b.name,100,"Nombre"),hash=hashPassword(b.password);
   let cid=null;
   if(role==="docente"){
     cid=classId(b.class_id);
     await c.query("SELECT id FROM es.classes WHERE id=$1 FOR UPDATE",[cid]);
     const {n}=await one(c,"SELECT count(*)::int AS n FROM es.users WHERE class_id=$1 AND role='docente' AND active",[cid]);
     if(n>=3)fail("La clase ya tiene 3 docentes activos.",409);
   }
   const row=await one(c,"INSERT INTO es.users(alias,name,role,class_id,password_hash) VALUES($1,$2,$3,$4,$5) RETURNING id",[a,name,role,cid,hash]);
   await audit(c,u,"alta","usuario",row.id);return row;
 }
 if(path==="user/edit"){
   requireAdmin(u);const id=int(b.id);
   if(id===u.id)fail("No modifiques tu propia cuenta desde este módulo.");
   const t=need(await one(c,"SELECT "+userFields+" FROM es.users WHERE id=$1 FOR UPDATE",[id]));
   if(t.role==="superadmin"||(!isAdmin(u))||(t.role==="admin"&&u.role!=="superadmin"))fail("No tenés permiso para modificar esta cuenta.",403);
   const name=str(b.name,100,"Nombre");
   if(typeof b.active!=="boolean")fail("Estado inválido.");
   const cid=t.role==="docente"?classId(b.class_id):null;
   if(cid&&b.active){
     await c.query("SELECT id FROM es.classes WHERE id=$1 FOR UPDATE",[cid]);
     const {n}=await one(c,"SELECT count(*)::int AS n FROM es.users WHERE class_id=$1 AND role='docente' AND active AND id<>$2",[cid,id]);
     if(n>=3)fail("La clase ya tiene 3 docentes activos.",409);
   }
   if(b.password){await c.query("UPDATE es.users SET name=$1,class_id=$2,active=$3,password_hash=$4,must_change=true,token_hash=NULL,expires_at=NULL WHERE id=$5",[name,cid,b.active,hashPassword(b.password),id]);}
   else await c.query("UPDATE es.users SET name=$1,class_id=$2,active=$3,token_hash=NULL,expires_at=NULL WHERE id=$4",[name,cid,b.active,id]);
   await audit(c,u,"edicion","usuario",id);return {ok:true};
 }
 if(path==="meeting/create"){
   const cid=classId(b.class_id);classAllowed(u,cid);
   const date=isoDate(b.date),label=str(b.label,60,"Nombre de la toma");
   if(!saturday(date))fail("La toma debe corresponder a un sábado.");
   if(date>localToday())fail("No se puede registrar asistencia futura.");
   const p=need(await one(c,"SELECT id FROM es.periods WHERE $1::date BETWEEN starts_on AND ends_on",[date]),"No existe un trimestre para esa fecha.");
   const m=await one(c,"INSERT INTO es.meetings(class_id,period_id,date,label,created_by) VALUES($1,$2,$3,$4,$5) RETURNING id,class_id,date::text AS date",[cid,p.id,date,label,u.id]);
   await addRoster(c,m);await audit(c,u,"crear_toma","asistencia",m.id);return {id:m.id};
 }
 if(path==="meeting/sync"){
   const m=await meeting(c,u,b.id,true);const count=await addRoster(c,m);
   if(count){await c.query("UPDATE es.meetings SET version=version+1 WHERE id=$1",[m.id]);await audit(c,u,"actualizar_lista","asistencia",m.id);}
   return {ok:true,count};
 }
 if(path==="meeting/save"){
   const m=await meeting(c,u,b.id,true);
   if(!Number.isSafeInteger(b.version)||b.version!==m.version)fail("Otro docente modificó la planilla. Volvé a abrirla y revisá los datos.",409);
   if(!Array.isArray(b.rows)||!b.rows.length||b.rows.length>500)fail("Seleccioná al menos un estado de asistencia.");
   const seen=new Set();let changed=0;
   for(const row of b.rows){
     const id=int(row.student_id);if(seen.has(id))fail("Alumno repetido.");seen.add(id);
     const v=attendanceValue(row);
     if(!await one(c,"SELECT student_id FROM es.attendance WHERE meeting_id=$1 AND student_id=$2",[m.id,id]))fail("El alumno no pertenece a esta toma.",403);
     changed+=(await c.query(`UPDATE es.attendance SET status=$1,studied=$2,verse=$3,changed_by=$4,changed_at=now()
       WHERE meeting_id=$5 AND student_id=$6 AND (status,studied,verse) IS DISTINCT FROM ($1::text,$2::boolean,$3::boolean)`,[...v,u.id,m.id,id])).rowCount;
   }
   if(changed){await c.query("UPDATE es.meetings SET version=version+1 WHERE id=$1",[m.id]);await audit(c,u,"guardar_planilla","asistencia",m.id);}
   return {ok:true,changed};
 }
 if(path==="period/year"){
   requireAdmin(u);const year=int(b.year,"Año");quarterDates(year,1);
   await yearSeed(c,year,quarterDates);await audit(c,u,"crear_periodos","trimestre",year);return {ok:true};
 }
 if(path==="period/price"){
   requireAdmin(u);const p=await period(c,b.id,true);
   const value=b.amount===null||b.amount===""?null:pesos(money(b.amount,{allowZero:true}));
   await c.query("UPDATE es.periods SET lesson_price=$1 WHERE id=$2",[value,p.id]);await audit(c,u,"configurar_costo","trimestre",p.id);return {ok:true};
 }
 if(path==="period/days"){
   requireAdmin(u);const p=await period(c,b.id,true);
   if(!Array.isArray(b.dates)||!b.dates.length||b.dates.length>13)fail("Ingresá hasta 13 sábados.");
   const dates=b.dates.map(d=>isoDate(d));
   if(new Set(dates).size!==dates.length||dates.some((d,i)=>!saturday(d)||d<p.starts_on||d>p.ends_on||(i>0&&d<=dates[i-1])))fail("Fechas únicas y ordenadas, dentro del trimestre y en sábado.");
   await c.query("DELETE FROM es.lesson_days WHERE period_id=$1",[p.id]);
   for(let i=0;i<dates.length;i++)await c.query("INSERT INTO es.lesson_days(period_id,number,date) VALUES($1,$2,$3)",[p.id,i+1,dates[i]]);
   await audit(c,u,"configurar_lecciones","trimestre",p.id);return {ok:true};
 }
 if(path==="finance/add"){
   const p=await period(c,b.period_id,true),s=await student(c,u,b.student_id,{lock:true,active:true}),amount=money(b.amount),date=isoDate(b.date);
   if(date>localToday()||date<p.starts_on||date>p.ends_on)fail("La fecha debe estar dentro del trimestre y no ser futura.");
   const membership=await one(c,"SELECT class_id FROM es.enrollments WHERE student_id=$1 AND starts_on<=$2 AND (ends_on IS NULL OR ends_on>$2) ORDER BY id DESC LIMIT 1",[s.id,date]);
   if(!membership)fail("El alumno no estaba matriculado para esa fecha.",409);
   classAllowed(u,membership.class_id);
   const {paid}=await one(c,"SELECT COALESCE(sum(amount),0)::numeric(12,2) AS paid FROM es.contributions WHERE student_id=$1 AND period_id=$2 AND voided_at IS NULL",[s.id,p.id]);
   const saldo=remaining(p.lesson_price,paid);
   if(saldo!==null&&amount>saldo)fail(saldo===0?"La lección ya está cubierta.":"El aporte supera el saldo pendiente: $"+pesos(saldo)+".",409);
   const row=await one(c,"INSERT INTO es.contributions(student_id,period_id,class_id,amount,date,received_by) VALUES($1,$2,$3,$4,$5,$6) RETURNING id",[s.id,p.id,membership.class_id,pesos(amount),date,u.id]);
   await audit(c,u,"registrar_aporte","finanzas",row.id);return row;
 }
 if(path==="finance/void"){
   requireAdmin(u);const id=int(b.id),reason=str(b.reason,200,"Motivo");
   const r=await c.query("UPDATE es.contributions SET voided_at=now(),voided_by=$1,void_reason=$2 WHERE id=$3 AND voided_at IS NULL",[u.id,reason,id]);
   if(!r.rowCount)fail("Aporte inexistente o ya anulado.",409);
   await audit(c,u,"anular_aporte","finanzas",id);return {ok:true};
 }
 if(path==="event/create"){
   const cid=b.class_id===null||b.class_id===""?null:classId(b.class_id);
   if(cid===null)requireAdmin(u);else classAllowed(u,cid);
   const title=str(b.title,100,"Título"),body=str(b.body??"",1000,"Mensaje",true),date=isoDate(b.date);
   const r=await one(c,"INSERT INTO es.events(class_id,title,body,date,created_by) VALUES($1,$2,$3,$4,$5) RETURNING id",[cid,title,body,date,u.id]);
   await audit(c,u,"crear_aviso","calendario",r.id);return r;
 }
 if(path==="event/read"){
   const id=int(b.id),e=need(await one(c,"SELECT class_id,created_by FROM es.events WHERE id=$1",[id]));
   if(e.class_id!==null)classAllowed(u,e.class_id);
   if(e.created_by===u.id)return {ok:true};
   const r=await c.query("INSERT INTO es.event_reads(event_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING",[id,u.id]);
   if(r.rowCount)await audit(c,u,"lectura","calendario",id);return {ok:true};
 }
 fail("Ruta no encontrada.",404);
}
