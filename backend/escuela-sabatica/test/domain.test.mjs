import test from "node:test";
import assert from "node:assert/strict";
import {defaultClass,ageAt,isoDate,quarterDates,saturday,money,pesos,remaining,alias,hashPassword,checkPassword,hashToken,newToken,csvRows,attendanceValue,classAllowed,requireAdmin,requireSuper,localToday} from "../lib/domain.mjs";
test("límites de las cinco clases y cumpleaños exacto",()=>{
 const d="2027-03-10";
 for(const [birthday,expected] of [["2026-03-10",1],["2023-03-11",1],["2023-03-10",2],["2020-03-10",3],["2017-03-10",4],["2014-03-10",5],["2010-03-10",null]])assert.equal(defaultClass(birthday,d),expected);
 assert.equal(ageAt("2020-03-11",d),6);
 assert.throws(()=>ageAt("2028-01-01",d));
 assert.throws(()=>isoDate("2027-02-29"));
});
test("los trimestres generan hasta 13 sábados distintos dentro de sus límites",()=>{
 for(const y of [2027,2028,2029])for(const q of [1,2,3,4]){
  const p=quarterDates(y,q);
  assert.equal(p.dates.length,13);
  assert.equal(new Set(p.dates).size,13);
  assert.ok(p.dates.every(d=>saturday(d)&&d>=p.start&&d<=p.end));
 }
 assert.equal(quarterDates(2027,1).dates[0],"2027-01-02");
 assert.equal(localToday(new Date("2027-01-02T01:00:00Z")),"2027-01-01");
});
test("importes exactos y saldo no negativo",()=>{
 assert.equal(money("1000,25"),100025);
 assert.equal(pesos(100025),"1000.25");
 assert.equal(remaining("13000.00","3000.01"),999999);
 assert.equal(remaining("1000","2000"),0);
 assert.equal(remaining(null,"2000"),null);
 for(const x of ["0","-5","1.001","abc","1e3"])assert.throws(()=>money(x));
});
test("alias separados y contraseñas hash",()=>{
 assert.equal(alias(" Maestra.01 "),"maestra.01@es.com");
 assert.throws(()=>alias("maestra@ecv.com"));
 assert.throws(()=>hashPassword("corta"));
 const h=hashPassword("clave-ficticia-de-pruebas");
 assert.ok(checkPassword("clave-ficticia-de-pruebas",h));
 assert.equal(checkPassword("otra-clave",h),false);
 assert.notEqual(hashPassword("clave-ficticia-de-pruebas"),h);
 const t=newToken();assert.equal(t.length,43);assert.notEqual(t,hashToken(t));
});
test("docente solo su clase; administración global; auditoría solo super",()=>{
 const doc={role:"docente",class_id:2};
 classAllowed(doc,2);assert.throws(()=>classAllowed(doc,1),{status:403});
 assert.throws(()=>requireAdmin(doc),{status:403});
 classAllowed({role:"admin"},5);
 assert.throws(()=>requireSuper({role:"admin"}),{status:403});
 requireSuper({role:"superadmin"});
});
test("CSV no ejecuta fórmulas, escapa separadores y comillas",()=>{
 assert.equal(csvRows([['=SUM(1;2)','A"B','texto']]), '\ufeff"\'=SUM(1;2)";"A""B";"texto"\r\n');
});
test("ausente no puede llevar lección o versículo marcado",()=>{
 assert.deepEqual(attendanceValue({status:"ausente",studied:true,verse:true}),["ausente",false,false]);
 assert.deepEqual(attendanceValue({status:"tarde",studied:true,verse:false}),["tarde",true,false]);
 assert.throws(()=>attendanceValue({status:"sin registrar",studied:false,verse:false}));
});

test("contraseñas de ocho o más caracteres, sin afectar hashes anteriores",()=>{
 assert.throws(()=>hashPassword("1234567"));
 assert.throws(()=>hashPassword("        "));
 for(const value of ["Abcd1234","12345678","Letrasabc","ClaveLarga2027"]){
  assert.ok(checkPassword(value,hashPassword(value)));
 }
});
