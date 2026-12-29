"use client";
import {useCallback,useEffect,useMemo,useState} from "react";
const ROOT="/escuela-sabatica/api/";
const ROLE={superadmin:"Superadministración",admin:"Administración",docente:"Docente"};
const MENU=[
 ["home","Inicio","▦"],["students","Estudiantes","♙"],["attendance","Asistencia","✓"],["finance","Finanzas","$"],
 ["classes","Mi clase","◈"],["teachers","Docentes y usuarios","◎"],["calendar","Mi calendario","▣"],
 ["reports","Reportes","▤"],["profile","Mi perfil","●"],["audit","Auditoría","≡"]
];
function admin(u){return u?.role==="admin"||u?.role==="superadmin";}
function fmt(n){return new Intl.NumberFormat("es-AR",{style:"currency",currency:"ARS",maximumFractionDigits:2}).format(Number(n)||0)}
function showDate(d){if(!d)return "—";const s=String(d).slice(0,10);return s.split("-").reverse().join("/");}
function ts(d){return d?new Intl.DateTimeFormat("es-AR",{dateStyle:"short",timeStyle:"short",timeZone:"America/Argentina/Buenos_Aires"}).format(new Date(d)):"—";}
function ageAt(b,t){if(!b||!t)return "—";return Number(t.slice(0,4))-Number(b.slice(0,4))-(t.slice(5)<b.slice(5)?1:0);}
function recommended(b,t){const a=ageAt(b,t);if(a<1||a>16||a==="—")return null;return a<=3?1:a<=6?2:a<=9?3:a<=12?4:5;}
function periodDate(p,today){return !p?today:today<p.starts_on?"":today>p.ends_on?p.ends_on:today;}
function periodDateMax(p,today){return p&&p.ends_on<today?p.ends_on:today;}
function csvUrl(pid,cid){return ROOT+"report.csv?period="+pid+(cid?"&class="+cid:"");}
async function api(path,body,silent=false){
 const r=await fetch(ROOT+path,body===undefined?{cache:"no-store"}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});
 const data=await r.json().catch(()=>({error:"Respuesta inválida del servidor"}));
 if(!r.ok){if(r.status===401&&path!=="login"&&!silent)window.dispatchEvent(new Event("sesion-es-finalizada"));throw new Error(data.error||"No se pudo completar la operación.");}
 return data;
}
function useAction(){
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[ok,setOk]=useState("");
 async function act(fn,message="Cambios guardados."){
  setBusy(true);setError("");setOk("");
  try{const r=await fn();setOk(message);return r;}catch(e){setError(e.message||"Error");return null;}finally{setBusy(false);}
 }
 return {busy,error,ok,act,clear:()=>{setError("");setOk("");}};
}
function Feedback({a}){return <>{a.error&&<div role="alert" className="feedback error">{a.error}</div>}{a.ok&&<div role="status" className="feedback success">{a.ok}</div>}</>}
function Empty({text="Todavía no hay registros."}){return <div className="empty">{text}</div>}
function Card({children,title,action,sub,className=""}){return <section className={"card "+className}>{title&&<div className="card-head"><div><h2>{title}</h2>{sub&&<p>{sub}</p>}</div>{action}</div>}{children}</section>}
function Field({label,children,wide=false}){return <label className={"field "+(wide?"wide":"")}><span>{label}</span>{children}</label>}
function SelectClass({classes,value,onChange,all=false,required=true}){return <select required={required} value={value??""} onChange={e=>onChange(e.target.value?Number(e.target.value):null)}>{all?<option value="">Todas las clases</option>:<option value="">Seleccioná una clase</option>}{classes.map(c=><option key={c.id} value={c.id}>{c.name} · {c.min_age}–{c.max_age}</option>)}</select>}
function SelectPeriod({periods,value,onChange}){return <select value={value??""} onChange={e=>onChange(Number(e.target.value))}>{!periods.length&&<option value="">Sin trimestres</option>}{periods.map(p=><option key={p.id} value={p.id}>{p.year} · T{p.quarter}</option>)}</select>}
function Badge({children,type=""}){return <span className={"badge "+type}>{children}</span>}
function Table({headers,children}){return <div className="table-wrap"><table><thead><tr>{headers.map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>}
function ClassDot({c}){return <span className="class-dot" style={{background:c?.color||"#64748b"}}/>}
function Submit({a,children="Guardar",type="primary"}){return <button className={"btn "+type} disabled={a.busy} type="submit">{a.busy?"Guardando…":children}</button>}
function Login({onLogin,notice}){
 const [user,setUser]=useState(""),[pass,setPass]=useState(""),[visible,setVisible]=useState(false);
 const a=useAction();
 return <div className="login-layout"><div className="login-brand">
  <div className="brandmark large">ES</div><div className="brand-caption">MINISTERIO INFANTIL Y DEL ADOLESCENTE</div>
  <h1>Escuela<br/>Sabática</h1><p>Un espacio para acompañar a cada generación, sábado a sábado.</p>
  <div className="login-classes">{["Principiantes","Infantes","Primarios","Intermediarios","Juveniles"].map((x,i)=><div key={x}><span style={{background:["#d97706","#db2777","#16a34a","#2563eb","#7c3aed"][i]}}/>{x}</div>)}</div>
  <footer>IASD Villa Celina · Sistema institucional</footer>
 </div><div className="login-content"><form onSubmit={async e=>{e.preventDefault();const r=await a.act(()=>api("login",{alias:user,password:pass}),"");if(r){setPass("");onLogin(r.user);}}} className="login-form">
  <div className="mobile-brand"><div className="brandmark">ES</div> Escuela Sabática</div><h2>Iniciar sesión</h2><p>Ingresá con tu cuenta institucional.</p>
  {notice&&<div className="feedback info">{notice}</div>}<Feedback a={a}/>
  <Field label="Usuario"><div className="alias-input"><input autoComplete="username" placeholder="tu.usuario" value={user} onChange={e=>setUser(e.target.value)} required/><span>@es.com</span></div></Field>
  <Field label="Contraseña"><div className="password-input"><input autoComplete="current-password" type={visible?"text":"password"} value={pass} onChange={e=>setPass(e.target.value)} required/><button type="button" className="text-btn" onClick={()=>setVisible(x=>!x)}>{visible?"Ocultar":"Ver"}</button></div></Field>
  <Submit a={a}>Ingresar al sistema</Submit><small>Este acceso es independiente de la Escuela Cristiana de Vacaciones.</small>
 </form></div></div>
}
function Dashboard({data,onNav,onClass,pid}){
 const {user,students,classes,teachers,periods,events,today}=data,p=periods.find(x=>x.id===pid),active=students.filter(s=>s.active);
 const todayClass=classes.map(c=>({...c,count:active.filter(s=>s.class_id===c.id).length}));
 const schoolModules=[["students","Estudiantes","Gestionar alumnos y matrículas"],["attendance","Asistencia","Tomar lista y registrar la lección"],["finance","Finanzas","Aportes individuales y saldos"],["classes","Clases","Identidad, lema y versículo"],["calendar","Calendario","Avisos y actividades del trimestre"],["reports","Reportes","Descargar seguimiento trimestral"]];
 return <>
  <div className="hero"><div><div className="eyebrow">{p? p.year+" · Trimestre "+p.quarter:"Escuela Sabática"}</div><h1>Hola, {user.name.split(" ")[0]}</h1><p>Gestioná las actividades semanales y acompañá el progreso de cada clase.</p></div><div className="today"><span>HOY</span><strong>{showDate(today)}</strong><span>Villa Celina, Buenos Aires</span></div></div>
  <div className="stats-grid"><div className="stat"><span>Estudiantes activos</span><strong>{active.length}</strong><small>En las clases con acceso</small></div><div className="stat"><span>Clases</span><strong>{classes.length}</strong><small>Permanentes</small></div><div className="stat"><span>Docentes activos</span><strong>{teachers.filter(x=>x.role==="docente"&&x.active).length}</strong><small>Asignados a clases</small></div><div className="stat"><span>Avisos pendientes</span><strong>{events.filter(e=>e.unread).length}</strong><small>Calendario institucional</small></div></div>
  <Card title="Clases" sub="Ministerio Infantil y del Adolescente"><div className="classes-grid">{todayClass.map(c=><button key={c.id} className="group-card" onClick={()=>{onClass(c.id);onNav("classes");}} style={{"--accent":c.color}}><span className="group-top"><ClassDot c={c}/><span>{c.ministry==="infantil"?"Infantil":"Adolescente"}</span></span><strong>{c.name}</strong><small>{c.min_age} a {c.max_age} años</small><span className="group-bottom">{c.count} estudiantes <b>›</b></span></button>)}</div></Card>
  <div className="module-grid">{schoolModules.map(([id,name,desc])=><button className="module-card" key={id} onClick={()=>onNav(id)}><div className="module-icon">{MENU.find(x=>x[0]===id)?.[2]}</div><div><h3>{name}</h3><p>{desc}</p></div><span className="chev">›</span></button>)}</div>
 </>
}
function Students({data,cid,refresh}){
 const {user,classes,students,today}=data,can=admin(user),[term,setTerm]=useState(""),[status,setStatus]=useState("active");
 const [mode,setMode]=useState(null),[selected,setSelected]=useState(null),[name,setName]=useState(""),[birth,setBirth]=useState(""),[target,setTarget]=useState(cid),[start,setStart]=useState(today),[reason,setReason]=useState(""),[history,setHistory]=useState(null);
 const a=useAction(),suggest=recommended(birth,today);
 const rows=students.filter(s=>(cid==null||s.class_id===cid)&&(status==="all"||s.active===(status==="active"))&&s.name.toLowerCase().includes(term.toLowerCase()));
 function open(m,s=null){a.clear();setMode(m);setSelected(s);setName(s?.name||"");setBirth(s?.birth_date||"");setTarget(s?.class_id||cid||classes[0]?.id);setStart(today);setReason("");setHistory(null);}
 async function detail(s){open("history",s);const r=await a.act(()=>api("history?id="+s.id),"");if(r)setHistory(r);}
 async function submit(e){
  e.preventDefault();const endpoint=mode==="create"?"student/create":mode==="edit"?"student/edit":"student/transfer";
  const payload=mode==="create"?{name,birth_date:birth,class_id:target,starts_on:start}:mode==="edit"?{id:selected.id,name,birth_date:birth}:{id:selected.id,class_id:target,reason};
  const r=await a.act(async()=>{await api(endpoint,payload);await refresh();return true});
  if(r)setMode(null);
 }
 return <>
 <Card title="Estudiantes" sub="Altas, edición y traslados. El historial se conserva." action={<button className="btn primary" onClick={()=>open("create")}>+ Agregar alumno</button>}>
  <Feedback a={a}/><div className="toolbar"><input placeholder="Buscar por nombre…" value={term} onChange={e=>setTerm(e.target.value)}/><select value={status} onChange={e=>setStatus(e.target.value)}><option value="active">Activos</option><option value="inactive">Inactivos</option><option value="all">Todos</option></select><Badge>{rows.length} alumnos</Badge></div>
  {!rows.length?<Empty text="Todavía no hay alumnos en esta selección."/>:<Table headers={["Alumno","Edad","Clase","Estado","Acciones"]}>{rows.map(s=><tr key={s.id}><td><strong>{s.name}</strong><small className="block">{showDate(s.birth_date)}</small></td><td>{ageAt(s.birth_date,today)}</td><td><ClassDot c={classes.find(c=>c.id===s.class_id)}/>{classes.find(c=>c.id===s.class_id)?.name||"—"}</td><td><Badge type={s.active?"good":"muted"}>{s.active?"Activo":"Inactivo"}</Badge></td><td><div className="actions"><button className="btn tiny" onClick={()=>detail(s)}>Historial</button>{s.active&&<button className="btn tiny" onClick={()=>open("edit",s)}>Editar</button>}{can&&s.active&&<button className="btn tiny" onClick={()=>open("transfer",s)}>Trasladar</button>}{can&&s.active&&<button className="btn tiny danger" onClick={()=>{if(confirm("¿Dar de baja sin borrar el historial?"))a.act(async()=>{await api("student/deactivate",{id:s.id});await refresh();});}}>Baja</button>}</div></td></tr>)}</Table>}
 </Card>
 {mode&&<div className="overlay"><div className={"dialog "+(mode==="history"?"wide-dialog":"")} role="dialog" aria-modal="true" aria-label="Estudiantes"><div className="dialog-head"><h2>{({create:"Nuevo estudiante",edit:"Editar estudiante",transfer:"Trasladar estudiante",history:"Historial del estudiante"})[mode]}</h2><button className="btn icon" onClick={()=>setMode(null)} aria-label="Cerrar">×</button></div>
 <Feedback a={a}/>
 {mode==="history"?history?<><h3>{history.student.name}</h3><h4>Clases cursadas</h4><Table headers={["Clase","Desde","Hasta","Motivo"]}>{history.transfers.map((x,i)=><tr key={i}><td>{x.class_name}</td><td>{showDate(x.starts_on)}</td><td>{showDate(x.ends_on)}</td><td>{x.reason}</td></tr>)}</Table><h4>Asistencias registradas</h4><Table headers={["Fecha","Clase","Toma","Estado","Lección","Versículo"]}>{history.attendance.map((x,i)=><tr key={i}><td>{showDate(x.date)}</td><td>{x.class_name}</td><td>{x.label}</td><td>{x.status}</td><td>{x.studied?"Sí":"No"}</td><td>{x.verse?"Sí":"No"}</td></tr>)}</Table><h4>Aportes históricos</h4><Table headers={["Fecha","Trimestre","Clase","Importe","Recibió","Estado"]}>{history.contributions.map(x=><tr key={x.id}><td>{showDate(x.date)}</td><td>{x.year} T{x.quarter}</td><td>{x.class_name}</td><td>{fmt(x.amount)}</td><td>{x.receiver}</td><td>{x.voided_at?"Anulado":"Válido"}</td></tr>)}</Table></>:<Empty text={a.busy?"Cargando…":"No se pudo consultar el historial."}/>:<form onSubmit={submit} className="form-grid">
  {mode!=="transfer"&&<><Field label="Nombre y apellido" wide><input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></Field><Field label="Fecha de nacimiento" wide><input type="date" required max={today} value={birth} onChange={e=>{setBirth(e.target.value);const s=recommended(e.target.value,today);if(can&&mode==="create"&&s)setTarget(s);}}/></Field></>}
  {mode!=="edit"&&<Field label={mode==="transfer"?"Nueva clase":"Clase asignada"} wide><SelectClass classes={classes} value={target} onChange={setTarget}/></Field>}
  {mode==="create"&&birth&&<p className="wide hint">Edad: {ageAt(birth,today)} años. Clase habitual: {classes.find(c=>c.id===suggest)?.name||["","Principiantes","Infantes","Primarios","Intermediarios","Juveniles"][suggest]||"A revisar"}.{can?" Podés autorizar una excepción.":" Si corresponde una excepción, consultá a administración."}</p>}
  {mode==="create"&&can&&<Field label="Fecha de alta" wide><input type="date" value={start} max={today} required onChange={e=>setStart(e.target.value)}/></Field>}
  {mode==="transfer"&&<><p className="wide hint">Traslado inmediato de {selected?.name}. Se mantienen sus asistencias y aportes de todos los trimestres, y la clase original de cada registro.</p><Field label="Motivo" wide><input value={reason} onChange={e=>setReason(e.target.value)} maxLength={200} placeholder="Cambio por edad, segundo trimestre…"/></Field></>}
  <div className="wide"><Submit a={a}>{mode==="transfer"?"Confirmar traslado":"Guardar estudiante"}</Submit></div>
 </form>}
 </div></div>}
 </>
}
function Attendance({data,cid,pid}){
 const {classes,periods,dates,today}=data,c=classes.find(x=>x.id===cid)||classes[0],p=periods.find(x=>x.id===pid);
 const scheduled=dates.filter(x=>x.period_id===pid);
 const initial=periodDate(p,today);
 const [date,setDate]=useState(initial),[label,setLabel]=useState("Inicio"),[list,setList]=useState([]),[selected,setSelected]=useState(null),[sheet,setSheet]=useState(null);
 const a=useAction();
 const loadList=useCallback(async()=>{if(!c?.id||!date)return;const r=await api("meetings?class="+c.id+"&date="+date);setList(r);},[c?.id,date]);
 useEffect(()=>{let live=true;setSheet(null);setSelected(null);setList([]);a.clear();if(c?.id&&date)api("meetings?class="+c.id+"&date="+date).then(r=>{if(live)setList(r)}).catch(e=>{if(live)a.act(()=>Promise.reject(e),"")});return()=>{live=false};},[c?.id,date]);
 async function open(id){const r=await a.act(()=>api("meeting?id="+id),"");if(r){setSelected(id);setSheet(r);}}
 function change(i,field,value){setSheet(s=>({...s,rows:s.rows.map((r,j)=>j===i?{...r,[field]:value,...(field==="status"&&value!=="presente"&&value!=="tarde"?{studied:false,verse:false}:{})}:r)}));}
 async function save(){const r=await a.act(()=>api("meeting/save",{id:selected,version:sheet.meeting.version,rows:sheet.rows.filter(x=>x.status).map(({student_id,status,studied,verse})=>({student_id,status,studied,verse}))}));if(r){await open(selected);await loadList().catch(()=>{});}}
 const marked=sheet?.rows.filter(x=>x.status).length||0;
 return <>
 <Card title="Asistencia" sub="Cada toma es independiente. Podés registrar cualquier día; el informe cuenta fechas únicas.">
  <Feedback a={a}/><div className="form-grid"><Field label="Clase"><input readOnly value={c?.name||"Sin clase"}/></Field><Field label="Fecha de asistencia"><input type="date" value={date} min={p?.starts_on} max={periodDateMax(p,today)} onChange={e=>setDate(e.target.value)}/></Field><Field label="Lecciones del trimestre" wide><select value={scheduled.some(x=>x.date===date)?date:""} onChange={e=>e.target.value&&setDate(e.target.value)}><option value="">Elegir sábado programado</option>{scheduled.map(x=><option key={x.number} value={x.date} disabled={x.date>today}>{x.number}. {showDate(x.date)}{x.date>today?" · pendiente":""}</option>)}</select></Field></div>
  <form className="inline-form" onSubmit={async e=>{e.preventDefault();const r=await a.act(()=>{if(!p||!date||date<p.starts_on||date>p.ends_on||date>today)throw new Error("Elegí una fecha no futura del trimestre seleccionado.");return api("meeting/create",{class_id:c.id,date,label});});if(r){await loadList().catch(()=>{});await open(r.id)}}}><Field label="Nueva toma (Inicio, final u otra)"><input value={label} maxLength={60} required onChange={e=>setLabel(e.target.value)} list="round-labels"/><datalist id="round-labels"><option value="Inicio"/><option value="Final"/><option value="Segunda toma"/></datalist></Field><Submit a={a}>+ Crear toma</Submit></form>
  <div className="round-list">{list.length?list.map(m=><button className={"round "+(selected===m.id?"selected":"")} key={m.id} onClick={()=>open(m.id)}><strong>{m.label}</strong><small>{m.marked}/{m.total} registrados</small><small>{m.author}</small></button>):<Empty text="Sin tomas para esta fecha."/>}</div>
 </Card>
 {sheet&&<Card title={"Planilla · "+sheet.meeting.label} sub={showDate(sheet.meeting.date)+" · "+marked+"/"+sheet.rows.length+" registrados"} action={<button className="btn" onClick={async()=>{const r=await a.act(()=>api("meeting/sync",{id:selected}));if(r)await open(selected)}}>Actualizar lista</button>}>
  <Feedback a={a}/>{!sheet.rows.length?<Empty text="No había alumnos matriculados para esta fecha. Agregá los alumnos y actualizá la lista."/>:<><div className="toolbar"><button className="btn tiny" onClick={()=>setSheet(s=>({...s,rows:s.rows.map(x=>({...x,status:"presente"}))}))}>Marcar todos presentes</button><Badge type="good">{sheet.rows.filter(x=>x.status==="presente").length} presentes</Badge><Badge type="warn">{sheet.rows.filter(x=>x.status==="tarde").length} tarde</Badge><Badge>{sheet.rows.filter(x=>x.status==="ausente").length} ausentes</Badge></div><Table headers={["Alumno","Estado","Estudió lección","Versículo","Último cambio"]}>{sheet.rows.map((r,i)=><tr key={r.student_id}><td><strong>{r.name}</strong></td><td><select className={"status-select "+(r.status||"")} value={r.status||""} onChange={e=>change(i,"status",e.target.value)}><option value="" disabled={!!r.changed_at}>Sin registrar</option><option value="presente">Presente</option><option value="tarde">Tarde</option><option value="ausente">Ausente</option></select></td>{["studied","verse"].map(f=><td key={f}><label className="tick"><input type="checkbox" checked={r[f]} disabled={!["presente","tarde"].includes(r.status)} onChange={e=>change(i,f,e.target.checked)}/> Sí</label></td>)}<td><small>{r.changed_by||"—"}</small><small className="block">{ts(r.changed_at)}</small></td></tr>)}</Table><div className="bottom-actions"><button className="btn primary" disabled={a.busy||!marked} onClick={save}>Guardar planilla</button><button className="btn" disabled={a.busy} onClick={()=>open(selected)}>Recargar</button></div></>}
 </Card>}
 </>
}
function Finance({data,cid,pid,refresh}){
 const {user,today,periods}=data,can=admin(user),p=periods.find(x=>x.id===pid),[result,setResult]=useState(null),[sid,setSid]=useState(""),[amount,setAmount]=useState(""),[date,setDate]=useState(periodDate(p,today)),[price,setPrice]=useState(p?.lesson_price??""),[hist,setHist]=useState(null);
 const a=useAction();
 const load=useCallback(async()=>{if(!pid)return;setResult(await api("finance?period="+pid+(cid?"&class="+cid:"")));},[pid,cid]);
 useEffect(()=>{setDate(periodDate(p,today));},[pid,today,p?.starts_on,p?.ends_on]);
 useEffect(()=>{let live=true;setSid("");setHist(null);setResult(null);setPrice(p?.lesson_price??"");if(pid)api("finance?period="+pid+(cid?"&class="+cid:"")).then(r=>{if(live)setResult(r)}).catch(e=>{if(live)a.act(()=>Promise.reject(e),"")});return()=>{live=false};},[pid,cid,p?.lesson_price]);
 async function history(id){const r=await a.act(()=>api("history?id="+id),"");if(r)setHist(r)}
 const total=result?.rows.reduce((s,r)=>s+Number(r.paid),0)||0;
 const priceActual=result?.period.lesson_price,known=priceActual!==null&&priceActual!==undefined;
 const row=result?.rows.find(r=>r.id===Number(sid));
 return <>
 <div className="stats-grid finance-stats"><div className="stat"><span>Total recibido</span><strong>{fmt(total)}</strong><small>Aportes válidos del trimestre</small></div><div className="stat"><span>Costo individual</span><strong>{known?fmt(priceActual):"A confirmar"}</strong><small>Igual para las clases en esta versión</small></div><div className="stat"><span>Objetivo alcanzado</span><strong>{known?result.rows.filter(r=>Number(r.paid)>=Number(priceActual)).length:"—"}</strong><small>Estudiantes de la selección</small></div></div>
 <Card title="Finanzas" sub={p?p.year+" · Trimestre "+p.quarter:"Elegí un trimestre"}>
 <Feedback a={a}/>
 {can&&p&&<form className="inline-form cost-form" onSubmit={async e=>{e.preventDefault();await a.act(async()=>{await api("period/price",{id:pid,amount:price});await refresh();await load()})}}><Field label="Costo por alumno (ARS)"><input inputMode="decimal" placeholder="Sin objetivo confirmado" value={price??""} onChange={e=>setPrice(e.target.value)}/></Field><Submit a={a}>Guardar costo</Submit><small className="hint">Vacío = a confirmar. Se admite aporte antes de confirmarlo.</small></form>}
 {result?.rows.some(r=>r.active)&&<form className="form-grid payment-form" onSubmit={async e=>{e.preventDefault();const r=await a.act(()=>api("finance/add",{student_id:Number(sid),period_id:pid,amount,date}),"Aporte registrado.");if(r){setAmount("");await load().catch(()=>{});if(hist?.student.id===Number(sid))await history(Number(sid));}}}><Field label="Alumno" wide><select required value={sid} onChange={e=>setSid(e.target.value)}><option value="">Seleccionar alumno</option>{result.rows.filter(r=>r.active).map(r=><option key={r.id} value={r.id}>{r.name} · aportado {fmt(r.paid)}</option>)}</select></Field><Field label="Monto en ARS"><input required inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0,00"/></Field><Field label="Fecha"><input required type="date" value={date} max={periodDateMax(p,today)} min={p?.starts_on} onChange={e=>setDate(e.target.value)}/></Field>{row&&known&&<p className="wide hint">Saldo pendiente: {fmt(Math.max(0,Number(priceActual)-Number(row.paid)))}.</p>}<div className="wide"><Submit a={a}>Registrar aporte</Submit></div></form>}
 {!result?.rows.length?<Empty text="No hay estudiantes en esta selección."/>:<Table headers={["Alumno","Aportado","Pendiente","Progreso","Detalle"]}>{result.rows.map(r=>{const saldo=known?Math.max(0,Number(priceActual)-Number(r.paid)):null,pct=known&&Number(priceActual)>0?Math.min(100,100*Number(r.paid)/Number(priceActual)):known?100:0;return <tr key={r.id}><td><strong>{r.name}</strong>{!r.active&&<Badge> Inactivo</Badge>}</td><td>{fmt(r.paid)}</td><td>{known?fmt(saldo):"A confirmar"}</td><td><div className="progress"><span style={{width:pct+"%"}}/></div><small>{known&&saldo===0?"Cubierto":known?Math.round(pct)+"%":"Sin objetivo"}{known&&Number(r.paid)>Number(priceActual)?" · excedente":""}</small></td><td><button className="btn tiny" onClick={()=>history(r.id)}>Movimientos</button></td></tr>})}</Table>}
 </Card>
 {hist&&<div className="overlay"><div className="dialog wide-dialog" role="dialog" aria-modal="true" aria-label="Movimientos"><div className="dialog-head"><h2>Aportes · {hist.student.name}</h2><button className="btn icon" onClick={()=>setHist(null)}>×</button></div><Feedback a={a}/><Table headers={["Fecha","Trimestre","Clase","Monto","Recibió","Estado","Acción"]}>{hist.contributions.map(x=><tr key={x.id}><td>{showDate(x.date)}</td><td>{x.year} T{x.quarter}</td><td>{x.class_name}</td><td>{fmt(x.amount)}</td><td>{x.receiver}</td><td>{x.voided_at?"Anulado":"Válido"}</td><td>{can&&!x.voided_at&&<button className="btn tiny danger" onClick={async()=>{const reason=prompt("Motivo de anulación (no se borra el movimiento):");if(!reason?.trim())return;const r=await a.act(()=>api("finance/void",{id:x.id,reason}));if(r){await load();await history(hist.student.id)}}}>Anular</button>}</td></tr>)}</Table>{!hist.contributions.length&&<Empty/>}</div></div>}
 </>
}
function ClassInfo({data,cid,refresh}){
 const c=data.classes.find(x=>x.id===cid)||data.classes[0];const [form,setForm]=useState(c||{});const a=useAction();
 useEffect(()=>setForm(c||{}),[c]);
 if(!c)return <Empty/>;
 const edit=(k,v)=>setForm(f=>({...f,[k]:v}));
 return <><div className="class-hero" style={{"--accent":c.color}}><div className="class-symbol"><ClassDot c={c}/></div><div><span>{c.ministry==="infantil"?"Ministerio Infantil":"Ministerio del Adolescente"}</span><h1>{c.name}</h1><p>{c.min_age} a {c.max_age} años · Clase permanente</p></div></div>
 <Card title="Identidad de la clase" sub="Los docentes asignados y administración pueden actualizar estos datos. Las edades y el código permanente se conservan."><Feedback a={a}/><form className="form-grid" onSubmit={e=>{e.preventDefault();a.act(async()=>{await api("class/edit",form);await refresh()})}}>
 <Field label="Nombre"><input required maxLength={60} value={form.name||""} onChange={e=>edit("name",e.target.value)}/></Field><Field label="Color"><div className="color-input"><input type="color" value={form.color||"#64748b"} onChange={e=>edit("color",e.target.value)}/><span>{form.color}</span></div></Field>
 <Field label="Animal o mascota" wide><input maxLength={100} value={form.animal||""} onChange={e=>edit("animal",e.target.value)} placeholder="A definir por los docentes"/></Field>
 <Field label="Lema" wide><textarea maxLength={200} value={form.motto||""} onChange={e=>edit("motto",e.target.value)}/></Field>
 <Field label="Versículo (referencia)" wide><input maxLength={250} value={form.verse||""} onChange={e=>edit("verse",e.target.value)} placeholder="Libro, capítulo y versículo"/></Field>
 <Field label="Título del canto" wide><input maxLength={200} value={form.song||""} onChange={e=>edit("song",e.target.value)}/></Field><div className="wide"><Submit a={a}>Guardar identidad</Submit></div></form></Card>
 <Card title="Equipo docente">{data.teachers.filter(x=>x.role==="docente"&&x.active&&x.class_id===c.id).map(x=><div className="person-line" key={x.id}><strong>{x.name}</strong><Badge>Docente</Badge></div>)}{!data.teachers.some(x=>x.role==="docente"&&x.active&&x.class_id===c.id)&&<Empty text="Aún no se asignaron docentes."/>}</Card>
 </>
}
function Teachers({data,refresh}){
 const {user,classes,teachers}=data,[selected,setSelected]=useState(null),[open,setOpen]=useState(false),[form,setForm]=useState({});const a=useAction();
 function edit(t){setSelected(t);setForm(t?{...t,password:""}:{name:"",alias:"",role:"docente",class_id:classes[0]?.id,password:"",active:true});a.clear();setOpen(true);}
 const change=(k,v)=>setForm(f=>({...f,[k]:v}));
 return <Card title="Docentes y administradores" sub="Hasta 3 docentes activos por cada clase. Todos los docentes de una clase tienen los mismos permisos." action={<button className="btn primary" onClick={()=>edit(null)}>+ Agregar usuario</button>}>
 <Feedback a={a}/><div className="teacher-counts">{classes.map(c=><div key={c.id}><ClassDot c={c}/>{c.name} <strong>{teachers.filter(t=>t.role==="docente"&&t.active&&t.class_id===c.id).length}/3</strong></div>)}</div>
 <Table headers={["Nombre","Usuario","Rol","Clase","Estado","Acción"]}>{teachers.map(t=><tr key={t.id}><td><strong>{t.name}</strong></td><td>{t.alias}</td><td>{ROLE[t.role]}</td><td>{classes.find(c=>c.id===t.class_id)?.name||"—"}</td><td><Badge type={t.active?"good":"muted"}>{t.active?"Activo":"Inactivo"}</Badge></td><td>{t.id!==user.id&&t.role!=="superadmin"&&(t.role!=="admin"||user.role==="superadmin")?<button className="btn tiny" onClick={()=>edit(t)}>Editar / contraseña</button>:"—"}</td></tr>)}</Table>
 {open&&<div className="overlay"><div className="dialog" role="dialog" aria-modal="true" aria-label="Usuario"><div className="dialog-head"><h2>{selected?"Editar usuario":"Nuevo usuario"}</h2><button className="btn icon" onClick={()=>setOpen(false)}>×</button></div><Feedback a={a}/><form className="form-grid" onSubmit={async e=>{e.preventDefault();const r=await a.act(async()=>{await api(selected?"user/edit":"user/create",form);await refresh();return true;});if(r){setOpen(false);change("password","");}}}>
 <Field label="Nombre y apellido" wide><input required value={form.name||""} onChange={e=>change("name",e.target.value)} maxLength={100}/></Field>
 {!selected&&<><Field label="Usuario institucional" wide><div className="alias-input"><input required value={form.alias||""} onChange={e=>change("alias",e.target.value)} placeholder="nombre.apellido"/><span>@es.com</span></div></Field><Field label="Rol" wide><select value={form.role} onChange={e=>change("role",e.target.value)}><option value="docente">Docente</option>{user.role==="superadmin"&&<option value="admin">Administrador</option>}</select></Field></>}
 {form.role==="docente"&&<Field label="Clase asignada" wide><SelectClass classes={classes} value={form.class_id} onChange={v=>change("class_id",v)}/></Field>}
 <Field label={selected?"Nueva contraseña temporal (opcional)":"Contraseña temporal"} wide><input type="password" required={!selected} minLength={8} maxLength={128} autoComplete="new-password" value={form.password||""} onChange={e=>change("password",e.target.value)}/><small>Mínimo 8 caracteres (se recomiendan 12 o más). Se solicita cambiarla al iniciar sesión.</small></Field>
 {selected&&<label className="tick wide"><input type="checkbox" checked={!!form.active} onChange={e=>change("active",e.target.checked)}/> Cuenta activa</label>}
 <div className="wide"><Submit a={a}>Guardar usuario</Submit></div></form></div></div>}
 </Card>
}
function Calendar({data,cid,pid,refresh}){
 const {user,classes,events,today,periods,dates}=data,can=admin(user),p=periods.find(x=>x.id===pid),[title,setTitle]=useState(""),[body,setBody]=useState(""),[date,setDate]=useState(today),[target,setTarget]=useState(can?null:cid),[readers,setReaders]=useState(null),[unreadOnly,setUnreadOnly]=useState(false);
 const a=useAction(),lessons=dates.filter(x=>x.period_id===pid);
 return <>
 <Card title="Calendario y notificaciones" sub="Avisos exclusivos de Escuela Sabática."><Feedback a={a}/><form className="form-grid" onSubmit={async e=>{e.preventDefault();const r=await a.act(async()=>{await api("event/create",{title,body,date,class_id:target});await refresh();return true});if(r){setTitle("");setBody("")}}}>
 <Field label="Título" wide><input value={title} maxLength={100} onChange={e=>setTitle(e.target.value)} required/></Field><Field label="Fecha"><input value={date} type="date" required onChange={e=>setDate(e.target.value)}/></Field><Field label="Destinatarios"><SelectClass classes={classes} value={target} onChange={setTarget} all={can} required={!can}/></Field><Field label="Mensaje" wide><textarea value={body} maxLength={1000} onChange={e=>setBody(e.target.value)}/></Field><div className="wide"><Submit a={a}>Publicar aviso</Submit></div></form>
 <div className="toolbar"><label className="tick"><input type="checkbox" checked={unreadOnly} onChange={e=>setUnreadOnly(e.target.checked)}/> Solo pendientes</label><Badge>{events.filter(x=>x.unread).length} sin leer</Badge></div>
 <div className="event-list">{events.filter(x=>!unreadOnly||x.unread).map(x=><article className={"event "+(x.unread?"unread":"")} key={x.id}><div className="event-date">{showDate(x.date)}</div><div className="event-body"><strong>{x.title}</strong><p>{x.body}</p><small>{x.author} · {x.class_id?classes.find(c=>c.id===x.class_id)?.name||"Clase":"General"}</small></div><div className="actions">{x.created_by!==user.id&&<button className="btn tiny" disabled={!x.unread||a.busy} onClick={()=>a.act(async()=>{await api("event/read",{id:x.id});await refresh()},"Lectura confirmada.")}>{x.unread?"Confirmar lectura":"Leído"}</button>}{user.role==="superadmin"&&<button className="btn tiny" onClick={async()=>{const r=await a.act(()=>api("reads?id="+x.id),"");if(r)setReaders({title:x.title,rows:r})}}>Lecturas</button>}</div></article>)}</div>
 {!events.filter(x=>!unreadOnly||x.unread).length&&<Empty text="Sin avisos para mostrar."/>}
 </Card>
 <Card title={"Lecciones · "+(p?p.year+" T"+p.quarter:"Trimestre")} sub="Calendario semanal del trimestre"><div className="lesson-grid">{lessons.map(x=><div key={x.number} className={x.date===today?"current":""}><span>Lección {x.number}</span><strong>{showDate(x.date)}</strong><small>{x.date<today?"Pasada":"Programada"}</small></div>)}</div></Card>
 {readers&&<div className="overlay"><div className="dialog" role="dialog" aria-modal="true" aria-label="Lecturas"><div className="dialog-head"><h2>Lecturas · {readers.title}</h2><button className="btn icon" onClick={()=>setReaders(null)}>×</button></div><Table headers={["Usuario","Fecha"]}>{readers.rows.map((r,i)=><tr key={i}><td>{r.name}<small className="block">{r.alias}</small></td><td>{ts(r.read_at)}</td></tr>)}</Table>{!readers.rows.length&&<Empty/>}</div></div>}
 </>
}
function Reports({data,cid,pid,refresh}){
 const p=data.periods.find(x=>x.id===pid),can=admin(data.user),[all,setAll]=useState(cid===null),[year,setYear]=useState("2028"),[days,setDays]=useState(data.dates.filter(d=>d.period_id===pid).map(d=>d.date).join("\n")),[r,setR]=useState(null);const a=useAction(),selectedClass=(all&&can)||cid===null?null:cid;
 useEffect(()=>{setDays(data.dates.filter(d=>d.period_id===pid).map(d=>d.date).join("\n"))},[pid,data.dates]);
 useEffect(()=>{let live=true;setR(null);if(pid)api("report?period="+pid+(selectedClass?"&class="+selectedClass:"")).then(x=>{if(live)setR(x)}).catch(e=>{if(live)a.act(()=>Promise.reject(e),"")});return()=>{live=false};},[pid,selectedClass]);
 return <>
 {can&&<Card title="Configuración trimestral"><Feedback a={a}/><form className="inline-form" onSubmit={e=>{e.preventDefault();a.act(async()=>{await api("period/year",{year});await refresh()},"Trimestres generados.")}}><Field label="Nuevo año"><input type="number" min="2026" max="2100" value={year} onChange={e=>setYear(e.target.value)}/></Field><Submit a={a}>Crear 4 trimestres</Submit></form>{p&&<form onSubmit={e=>{e.preventDefault();a.act(async()=>{await api("period/days",{id:pid,dates:days.split(/\n/).map(d=>d.trim()).filter(Boolean)});await refresh()},"Fechas actualizadas.")}}><Field label="Fechas de las lecciones (AAAA-MM-DD, una por línea)"><textarea rows={5} value={days} onChange={e=>setDays(e.target.value)}/></Field><div className="bottom-actions"><Submit a={a}>Guardar fechas</Submit></div></form>}</Card>}
 <Card title="Reporte trimestral" sub="Una asistencia por fecha a efectos de estadísticas, aunque existan varias tomas." action={<div className="actions">{pid&&<a className="btn primary" href={csvUrl(pid,selectedClass)}>Descargar CSV</a>}<button className="btn" onClick={()=>window.print()}>Imprimir / PDF</button></div>}>
 <Feedback a={a}/>{can&&<div className="toolbar"><label className="tick"><input type="checkbox" checked={all||cid===null} disabled={cid===null} onChange={e=>setAll(e.target.checked)}/> Incluir todas las clases</label></div>}
 <p className="report-context">{p?.year} · Trimestre {p?.quarter} · {selectedClass===null&&can?"Todas las clases":data.classes.find(c=>c.id===cid)?.name||"Clase asignada"}</p>
 <div className="report-stats">{[["Alumnos",r?.rows.length],["Asistencias",r?.rows.reduce((s,x)=>s+x.attended,0)],["Versículos",r?.rows.reduce((s,x)=>s+x.verse,0)],["Aportes",fmt(r?.rows.reduce((s,x)=>s+Number(x.paid),0))]].map(([k,v])=><div key={k}><small>{k}</small><strong>{v??"—"}</strong></div>)}</div>
 {!r?.rows.length?<Empty text="No hay datos para este trimestre."/>:<Table headers={["Alumno / clase actual","Fechas registradas","Pres./tarde","Ausente","Tarde","Asistencia %","Lecciones","Versículos","Aportes"]}>{r.rows.map(x=><tr key={x.id}><td><strong>{x.name}</strong><small className="block">{x.class_name}</small></td><td>{x.recorded}</td><td>{x.attended}</td><td>{x.absent}</td><td>{x.late}</td><td>{x.recorded?Math.round(x.attended*100/x.recorded)+"%":"—"}</td><td>{x.studied}</td><td>{x.verse}</td><td>{fmt(x.paid)}</td></tr>)}</Table>}
 <p className="hint">La clase mostrada es la actual. Cada alumno conserva el detalle histórico de las clases anteriores. La ausencia se cuenta si esa fecha fue registrada y no consta presencia ni tardanza.</p>
 </Card>
 </>
}
function Profile({user,onLogout,forced=false}){
 const [current,setCurrent]=useState(""),[next,setNext]=useState(""),[repeat,setRepeat]=useState("");const a=useAction();
 return <Card title={forced?"Cambiar contraseña temporal":"Mi perfil"} sub={forced?"Antes de continuar, elegí una contraseña personal.":"Información de acceso y seguridad. Se admite una sesión activa por cuenta."}>
 <Feedback a={a}/><div className="profile-line"><div className="avatar">{user.name.slice(0,1).toUpperCase()}</div><div><h3>{user.name}</h3><p>{user.alias} · {ROLE[user.role]}</p></div></div>
 <form className="form-grid" onSubmit={async e=>{e.preventDefault();const r=await a.act(async()=>{if(next!==repeat)throw new Error("Las contraseñas nuevas no coinciden.");return api("password",{current,next})},"");if(r)onLogout("Contraseña actualizada. Iniciá sesión nuevamente.");}}><Field label="Contraseña actual" wide><input required autoComplete="current-password" type="password" value={current} onChange={e=>setCurrent(e.target.value)}/></Field><Field label="Nueva contraseña" wide><input required type="password" minLength={8} maxLength={128} autoComplete="new-password" value={next} onChange={e=>setNext(e.target.value)}/></Field><Field label="Repetir nueva contraseña" wide><input required type="password" minLength={8} maxLength={128} autoComplete="new-password" value={repeat} onChange={e=>setRepeat(e.target.value)}/></Field><div className="wide"><Submit a={a}>Cambiar contraseña</Submit></div></form>
 </Card>
}
function Audit(){
 const [rows,setRows]=useState([]),[q,setQ]=useState(""),[cleared,setCleared]=useState(false);const a=useAction();
 async function load(more=false){const r=await a.act(()=>api("audit"+(more&&rows.length?"?before="+rows.at(-1).id:"")),"");if(r){setRows(s=>more?[...s,...r]:r);setCleared(false)}}
 useEffect(()=>{load()},[]);
 const filtered=rows.filter(x=>[x.actor,x.action,x.entity,x.entity_id,x.role].join(" ").toLowerCase().includes(q.toLowerCase()));
 return <Card title="Consola de auditoría" sub="Ingresos y operaciones por usuario. Limpiar la pantalla no elimina el historial." action={<div className="actions"><button className="btn" onClick={()=>{setRows([]);setCleared(true)}}>clear</button><button className="btn primary" onClick={()=>load()}>Actualizar</button></div>}><Feedback a={a}/><div className="toolbar"><input placeholder="Filtrar por usuario, acción o módulo…" value={q} onChange={e=>setQ(e.target.value)}/></div><div className="terminal"><div className="terminal-title">ES / auditoría <span>●</span></div>{cleared?<p>Consola limpia.</p>:filtered.map(x=><div className="terminal-row" key={x.id}><span>{ts(x.created_at)}</span><b>{x.actor}</b><span>{x.role||"sistema"}</span><span>{x.action} · {x.entity}{x.entity_id?" #"+x.entity_id:""}</span></div>)}{!cleared&&!filtered.length&&<p>Sin registros en esta selección.</p>}</div>{rows.length>=100&&<button className="btn" onClick={()=>load(true)}>Cargar anteriores</button>}</Card>
}
export default function Panel(){
 const [user,setUser]=useState(null),[ready,setReady]=useState(false),[data,setData]=useState(null),[nav,setNav]=useState("home"),[cid,setCid]=useState(null),[pid,setPid]=useState(null),[notice,setNotice]=useState(""),[loadError,setLoadError]=useState(""),[navOpen,setNavOpen]=useState(false);
 const close=useCallback(msg=>{setUser(null);setData(null);setCid(null);setPid(null);setNav("home");setNotice(msg||"");setLoadError("");setReady(true);},[]);
 const refresh=useCallback(async()=>{const d=await api("overview");setData(d);setCid(old=>(old===null&&admin(d.user))||d.classes.some(c=>c.id===old)?old:d.classes[0]?.id??null);setPid(old=>d.periods.some(p=>p.id===old)?old:(d.periods.find(p=>d.today>=p.starts_on&&d.today<=p.ends_on)||d.periods.filter(p=>p.starts_on>d.today).sort((a,b)=>a.starts_on.localeCompare(b.starts_on))[0]||d.periods[0])?.id??null);setLoadError("");return d;},[]);
 useEffect(()=>{const end=()=>close("Tu sesión finalizó. Volvé a iniciar sesión.");window.addEventListener("sesion-es-finalizada",end);let alive=true;api("me",undefined,true).then(d=>{if(alive)setUser(d.user)}).catch(e=>{if(alive&&!e.message.includes("sesión")&&!e.message.includes("Sesión"))setLoadError(e.message)}).finally(()=>{if(alive)setReady(true)});return()=>{alive=false;window.removeEventListener("sesion-es-finalizada",end)}},[close]);
 useEffect(()=>{if(user&&!user.must_change)refresh().catch(e=>setLoadError(e.message));},[user?.id,user?.must_change,refresh]);
 useEffect(()=>{if(!user)return;const tick=()=>{if(user.must_change)api("me").catch(()=>{});else api("events").then(events=>setData(d=>d?({...d,events}):d)).catch(()=>{});};const interval=setInterval(tick,30000);const focus=tick;window.addEventListener("focus",focus);return()=>{clearInterval(interval);window.removeEventListener("focus",focus)}},[user?.id,user?.must_change]);
 const cn=data?.classes.find(c=>c.id===cid),p=data?.periods.find(x=>x.id===pid);
 const canAll=admin(user)&&["home","students","finance","reports"].includes(nav);
 const navigate=x=>{if(!["home","students","finance","reports"].includes(x)&&cid===null)setCid(data?.classes[0]?.id??null);setNav(x);setNavOpen(false);api("visit",{module:x}).catch(()=>{})};
 async function logout(){try{await api("logout",{});close("Sesión cerrada.");}catch(e){setLoadError(e.message)}}
 if(!ready)return <div className="loading"><div className="brandmark large">ES</div><p>Cargando Escuela Sabática…</p></div>;
 if(!user)return <Login onLogin={u=>{setNotice("");setUser(u);setNav("home")}} notice={notice||loadError}/>;
 if(user.must_change)return <div className="forced"><Profile user={user} forced onLogout={close}/><button className="btn" onClick={logout}>Cerrar sesión</button></div>;
 if(!data)return <div className="loading"><div className="brandmark large">ES</div><p>{loadError||"Cargando tus clases…"}</p>{loadError&&<button className="btn" onClick={()=>refresh().catch(e=>setLoadError(e.message))}>Reintentar</button>}<button className="btn" onClick={logout}>Cerrar sesión</button></div>;
 const unread=data.events.filter(e=>e.unread).length;
 return <div className={"shell "+(user.role==="superadmin"?"dark":"")}><aside className={"sidebar "+(navOpen?"open":"")}>
 <div className="side-brand"><div className="brandmark">ES</div><div><strong>Escuela Sabática</strong><small>IASD Villa Celina</small></div></div>
 <div className="side-label">{ROLE[user.role]}</div>
 <nav>{MENU.filter(([id])=>id!=="audit"||user.role==="superadmin").filter(([id])=>id!=="teachers"||admin(user)).map(([id,name,icon])=><button className={nav===id?"active":""} key={id} onClick={()=>navigate(id)}><span className="nav-icon">{icon}</span>{name}{id==="calendar"&&unread>0&&<b className="nav-count">{unread}</b>}</button>)}</nav>
 <div className="side-user"><div className="avatar">{user.name.slice(0,1).toUpperCase()}</div><div><strong>{user.name}</strong><small>{user.alias}</small></div></div><button className="signout" onClick={logout}>Cerrar sesión ↗</button>
 </aside>{navOpen&&<button className="mobile-shade" onClick={()=>setNavOpen(false)} aria-label="Cerrar menú"/>}
 <main className="main"><header className="topbar"><div className="breadcrumb"><button className="mobile-menu btn icon" onClick={()=>setNavOpen(x=>!x)} aria-label="Abrir menú">☰</button><div><span>Escuela Sabática</span><b> / {MENU.find(x=>x[0]===nav)?.[1]}</b></div></div><div className="top-actions"><button className="notification" onClick={()=>navigate("calendar")} aria-label={"Notificaciones pendientes: "+unread}>Avisos {unread>0&&<b>{unread}</b>}</button><Badge type="good">Sesión activa</Badge></div></header>
 <div className="workspace"><div className="contextbar"><div><h1>{nav==="home"?"Panel general":MENU.find(x=>x[0]===nav)?.[1]}</h1><p>{cn?cn.name+" · "+cn.min_age+" a "+cn.max_age+" años":"Escuela Sabática"}{p?" · "+p.year+" / T"+p.quarter:""}</p></div><div className="context-controls"><label>Clase<SelectClass classes={data.classes} value={cid} onChange={setCid} all={canAll} required={!canAll}/></label><label>Trimestre<SelectPeriod periods={data.periods} value={pid} onChange={setPid}/></label></div></div>
 {loadError&&<div className="feedback error">{loadError}</div>}
 <div className="content" key={nav}>
 {nav==="home"&&<Dashboard data={data} pid={pid} onNav={navigate} onClass={setCid}/>}
 {nav==="students"&&<Students data={data} cid={cid} refresh={refresh}/>}
 {nav==="attendance"&&<Attendance key={cid+":"+pid} data={data} cid={cid} pid={pid}/>}
 {nav==="finance"&&<Finance data={data} cid={cid} pid={pid} refresh={refresh}/>}
 {nav==="classes"&&<ClassInfo data={data} cid={cid} refresh={refresh}/>}
 {nav==="teachers"&&admin(user)&&<Teachers data={data} refresh={refresh}/>}
 {nav==="calendar"&&<Calendar key={cid+":"+pid} data={data} cid={cid} pid={pid} refresh={refresh}/>}
 {nav==="reports"&&<Reports data={data} cid={cid} pid={pid} refresh={refresh}/>}
 {nav==="profile"&&<Profile user={user} onLogout={close}/>}
 {nav==="audit"&&user.role==="superadmin"&&<Audit/>}
 </div><footer className="app-footer">Escuela Sabática · Ministerio Infantil y del Adolescente · IASD Villa Celina</footer></div></main>
 </div>
}
