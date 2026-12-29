import {scryptSync,randomBytes,timingSafeEqual,createHash} from "node:crypto";
export class AppError extends Error{
  constructor(message,status=400){super(message);this.status=status;}
}
export function fail(message,status){throw new AppError(message,status);}
export const roles=["superadmin","admin","docente"];
export const isAdmin=u=>u?.role==="admin"||u?.role==="superadmin";
export function requireAdmin(u){if(!isAdmin(u)) fail("Acceso reservado a administración.",403);}
export function requireSuper(u){if(u?.role!=="superadmin")fail("Acceso exclusivo de superadministración.",403);}
export function classAllowed(u,id){
  if(!u || (!isAdmin(u)&&!(u.role==="docente"&&Number(u.class_id)===Number(id)))) fail("No tenés acceso a esta clase.",403);
}
export function int(value,label="Identificador"){
  if(!/^\d+$/.test(String(value))||!Number.isSafeInteger(Number(value))||Number(value)<1||Number(value)>2147483647)fail(label+" inválido.");
  return Number(value);
}
export function classId(value){const i=int(value,"Clase");if(i>5)fail("Clase inválida.");return i;}
export function str(value,max,label,optional=false){
  if(typeof value!=="string")fail(label+" inválido.");
  const s=value.trim();if((!optional&&!s)||s.length>max)fail(label+": revisá la longitud (máx. "+max+").");return s;
}
export function alias(value){
  if(typeof value!=="string")fail("Usuario inválido.");
  const s=value.trim().toLowerCase();
  const a=s.includes("@")?s:s+"@es.com";
  if(!/^[a-z0-9][a-z0-9._-]{1,39}@es\.com$/.test(a))fail("Usá un alias de Escuela Sabática, del tipo docente@es.com.");
  return a;
}
export function password(value){
  if(typeof value!=="string"||value.length<8||value.length>128||!value.trim())fail("La contraseña debe tener de 8 a 128 caracteres y no estar vacía.");
  return value;
}
export function hashPassword(value){
  password(value);const salt=randomBytes(16).toString("hex");
  return salt+":"+scryptSync(value,salt,64).toString("hex");
}
export function checkPassword(value,hashed){
  if(typeof value!=="string"||value.length>128||typeof hashed!=="string")return false;
  const [s,h]=hashed.split(":");if(!/^[0-9a-f]{32}$/.test(s||"")||!/^[0-9a-f]{128}$/.test(h||""))return false;
  return timingSafeEqual(scryptSync(value,s,64),Buffer.from(h,"hex"));
}
export const hashToken=value=>createHash("sha256").update(value).digest("hex");
export const newToken=()=>randomBytes(32).toString("base64url");
export function isoDate(value,label="Fecha"){
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))fail(label+" inválida.");
  const d=new Date(value+"T00:00:00Z");
  if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value || value<"1900-01-01"||value>"2100-12-31")fail(label+" inválida.");
  return value;
}
export function localToday(now=new Date()){
  return new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Argentina/Buenos_Aires",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
}
export function ageAt(birth,when=localToday()){
  isoDate(birth,"Nacimiento");isoDate(when);
  if(birth>when)fail("La fecha de nacimiento no puede ser futura.");
  return Number(when.slice(0,4))-Number(birth.slice(0,4))-(when.slice(5)<birth.slice(5)?1:0);
}
export function defaultClass(birth,when=localToday()){
  const age=ageAt(birth,when);
  return age>=1&&age<=16 ? age<=3?1:age<=6?2:age<=9?3:age<=12?4:5 : null;
}
export const saturday=date=>new Date(isoDate(date)+"T00:00:00Z").getUTCDay()===6;
export function quarterDates(year,q){
  year=int(year,"Año");q=int(q,"Trimestre");
  if(year<2026||year>2100||q>4)fail("Trimestre inválido.");
  const a=new Date(Date.UTC(year,(q-1)*3,1)), b=new Date(Date.UTC(year,q*3,0));
  const dates=[];
  for(let t=new Date(a);t<=b;t.setUTCDate(t.getUTCDate()+1))if(t.getUTCDay()===6&&dates.length<13)dates.push(t.toISOString().slice(0,10));
  return {start:a.toISOString().slice(0,10),end:b.toISOString().slice(0,10),dates};
}
export function money(value,{allowZero=false}={}){
  const s=String(value).trim().replace(",",".");
  if(!/^\d{1,10}(\.\d{1,2})?$/.test(s))fail("Ingresá un importe válido en pesos, con hasta 2 decimales.");
  const [a,b=""]=s.split(".");const cents=Number(a)*100+Number(b.padEnd(2,"0"));
  if(!Number.isSafeInteger(cents)||cents>999999999999||(!allowZero&&cents===0))fail("Importe inválido.");
  return cents;
}
export const pesos=cents=>(cents/100).toFixed(2);
export function asCents(databaseValue){return money(databaseValue,{allowZero:true});}
export function remaining(price,total){return price===null?null:Math.max(0,asCents(price)-asCents(total));}
export function csvCell(value){
  let s=String(value??"");
  if(/^[\t\r\n ]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
}
export function csvRows(rows){return "\ufeff"+rows.map(r=>r.map(csvCell).join(";")).join("\r\n")+"\r\n";}
export function attendanceValue(row){
  if(!row||typeof row!=="object"||!["presente","tarde","ausente"].includes(row.status))fail("Seleccioná presente, tarde o ausente.");
  if(typeof row.studied!=="boolean"||typeof row.verse!=="boolean")fail("Indicadores inválidos.");
  return [row.status,row.status!=="ausente"&&row.studied,row.status!=="ausente"&&row.verse];
}
