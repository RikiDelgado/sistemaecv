import test from "node:test";
import assert from "node:assert/strict";
import {read,write,authenticate} from "../lib/api.mjs";
import {hashToken,newToken,localToday,saturday} from "../lib/domain.mjs";

const teacher={id:1,role:"docente",class_id:2,must_change:false};
const admin={id:2,role:"admin",class_id:null,must_change:false};
function mock(fn){const calls=[];return {calls,async query(sql,params=[]){calls.push({sql,params});const r=fn(sql,params);return r??{rows:[],rowCount:0};}};}
const never={query(){throw new Error("No debería consultar la base en esta operación");}};
test("rechaza operaciones de otra clase antes de consultar datos",async()=>{
 await assert.rejects(write(never,teacher,"student/transfer",{id:1,class_id:3}),{status:403});
 await assert.rejects(write(never,teacher,"class/edit",{id:3}),{status:403});
 await assert.rejects(write(never,teacher,"meeting/create",{class_id:1,date:"2026-12-26"}),{status:403});
 await assert.rejects(write(never,teacher,"event/create",{class_id:null}),{status:403});
 await assert.rejects(read(never,teacher,"audit",new URLSearchParams()),{status:403});
});
test("sesión reemplazada se rechaza; solo se busca el hash del token",async()=>{
 const token=newToken(),c=mock((q,p)=>{assert.equal(p[0],hashToken(token));return {rows:[]};});
 await assert.rejects(authenticate(c,token),{status:401});
});
test("docente no agrega una excepción de edad",async()=>{
 await assert.rejects(write(never,teacher,"student/create",{name:"Ejemplo ficticio",birth_date:"2010-01-01",class_id:2}),{status:403});
});
test("traslado conserva el identificador y no borra asistencias ni aportes",async()=>{
 const c=mock((q)=>q.startsWith("SELECT id,name")?{rows:[{id:45,name:"Ejemplo",birth_date:"2020-01-01",class_id:2,active:true}]}:undefined);
 await write(c,admin,"student/transfer",{id:45,class_id:3,reason:"Excepción"});
 assert.ok(c.calls.some(x=>x.sql.startsWith("UPDATE es.enrollments")&&x.params[1]===45));
 assert.ok(c.calls.some(x=>x.sql.startsWith("INSERT INTO es.enrollments")&&x.params[0]===45&&x.params[1]===3));
 assert.ok(c.calls.some(x=>x.sql.startsWith("UPDATE es.students")&&x.params[1]===45));
 assert.equal(c.calls.some(x=>/DELETE|UPDATE es\.contributions|UPDATE es\.attendance/.test(x.sql)),false);
});
test("planilla concurrente rechaza actualización obsoleta",async()=>{
 const c=mock(()=>({rows:[{id:4,class_id:2,version:3}]}));
 await assert.rejects(write(c,teacher,"meeting/save",{id:4,version:2,rows:[]}),{status:409});
 assert.equal(c.calls.length,1);
});
test("no acepta aportes que excedan la meta individual",async()=>{
 const c=mock(q=>{
  if(q.includes("FROM es.periods"))return {rows:[{id:1,starts_on:"2026-01-01",ends_on:"2026-12-31",lesson_price:"3000.00"}]};
  if(q.includes("FROM es.students"))return {rows:[{id:5,class_id:2,active:true}]};
  if(q.includes("FROM es.enrollments"))return {rows:[{class_id:2}]};
  if(q.includes("sum(amount)"))return {rows:[{paid:"2000.00"}]};
 });
 await assert.rejects(write(c,teacher,"finance/add",{period_id:1,student_id:5,amount:"1500",date:"2026-12-26"}),{status:409});
 assert.equal(c.calls.some(x=>x.sql.includes("INSERT INTO es.contributions")),false);
});

test("permite tomas extraordinarias no sabatinas sin alterar las lecciones",async()=>{
 const date=new Date(localToday()+"T00:00:00Z");
 if(date.getUTCDay()===6)date.setUTCDate(date.getUTCDate()-1);
 const day=date.toISOString().slice(0,10);
 assert.equal(saturday(day),false);
 const c=mock((q,p)=>{
  if(q.includes("FROM es.periods"))return {rows:[{id:1}]};
  if(q.includes("INSERT INTO es.meetings")){assert.equal(p[2],day);return {rows:[{id:8,class_id:2,date:day}]};}
 });
 assert.deepEqual(await write(c,teacher,"meeting/create",{class_id:2,date:day,label:"Extraordinaria"}),{id:8});
 assert.equal(c.calls.some(x=>x.sql.includes("es.lesson_days")),false);
});
test("continúa rechazando asistencias futuras",async()=>{
 const date=new Date(localToday()+"T00:00:00Z");date.setUTCDate(date.getUTCDate()+1);
 await assert.rejects(write(never,teacher,"meeting/create",{class_id:2,date:date.toISOString().slice(0,10),label:"Inicio"}),{status:400});
});
test("permite aportes fuera del sábado dentro del trimestre",async()=>{
 const date=new Date(localToday()+"T00:00:00Z");
 if(date.getUTCDay()===6)date.setUTCDate(date.getUTCDate()-1);
 const day=date.toISOString().slice(0,10);
 const c=mock((q,p)=>{
  if(q.includes("FROM es.periods"))return {rows:[{id:1,starts_on:day,ends_on:day,lesson_price:"3000.00"}]};
  if(q.includes("FROM es.students"))return {rows:[{id:5,class_id:2,active:true}]};
  if(q.includes("FROM es.enrollments"))return {rows:[{class_id:2}]};
  if(q.includes("sum(amount)"))return {rows:[{paid:"0.00"}]};
  if(q.includes("INSERT INTO es.contributions")){assert.equal(p[4],day);return {rows:[{id:9}]};}
 });
 assert.deepEqual(await write(c,teacher,"finance/add",{period_id:1,student_id:5,amount:"1000",date:day}),{id:9});
});
