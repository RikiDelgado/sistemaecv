"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Settings, CalendarDays, Save } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";
import { costoECV } from "@/lib/costoECV";

const BASE = "/ministerio-infantil/ecv";
type Edicion = {
  id: number; anio: number; nombre: string; tematica: string | null;
  fecha_inicio: string | null; fecha_fin: string | null; lugar: string | null;
  costo_inscripcion: string | null; inscripciones_abiertas: boolean;
};
const input = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60";

function Editor({ edicion, onGuardar }: { edicion: Edicion; onGuardar: (e: Edicion) => void }) {
  const [form, setForm] = useState({
    nombre: edicion.nombre, tematica: edicion.tematica ?? "",
    fecha_inicio: edicion.fecha_inicio?.split("T")[0] ?? "",
    fecha_fin: edicion.fecha_fin?.split("T")[0] ?? "",
    lugar: edicion.lugar ?? "", costo: edicion.costo_inscripcion ?? "",
  });
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const bloqueado = edicion.inscripciones_abiertas || guardando;
  const cambiar = (campo: keyof typeof form, valor: string) => setForm(f => ({...f, [campo]: valor}));

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (bloqueado) return;
    setError(""); setMensaje("");
    const costo = form.costo.trim().replace(",", ".");
    if (costo && !/^\d{1,10}(\.\d{1,2})?$/.test(costo)) {
      setError("Ingresá un monto válido, sin separadores de miles y con hasta dos decimales.");
      return;
    }
    if (form.fecha_inicio && form.fecha_fin && form.fecha_inicio > form.fecha_fin) {
      setError("La fecha de finalización no puede ser anterior al inicio.");
      return;
    }
    setGuardando(true);
    try {
      const resultado = await apiFetch(`${BASE}/ediciones/${edicion.id}/configuracion`, {
        method: "PATCH", body: JSON.stringify({
          nombre: form.nombre, tematica: form.tematica, lugar: form.lugar,
          fecha_inicio: form.fecha_inicio || null, fecha_fin: form.fecha_fin || null,
          costo_inscripcion: costo || null,
        }),
      });
      onGuardar(resultado);
      setMensaje("Configuración guardada. La página pública ya consulta los datos actualizados.");
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo guardar"); }
    finally { setGuardando(false); }
  }

  return (
    <form onSubmit={guardar} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold"><CalendarDays size={22} /> Edición {edicion.anio}</h2>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${edicion.inscripciones_abiertas ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
          {edicion.inscripciones_abiertas ? "Inscripciones abiertas" : "Inscripciones cerradas"}
        </span>
      </div>
      {edicion.inscripciones_abiertas && <p className="rounded-xl bg-amber-100 p-4 text-sm text-amber-800">
        Cerrá las inscripciones desde <Link href={`${BASE}/dashboard/perfil?tab=calendario`} className="underline font-semibold">Perfil y calendario</Link> antes de modificar los datos públicos.
      </p>}
      <fieldset disabled={bloqueado} className="space-y-5">
        <label className="block text-sm font-semibold">Nombre de la edición
          <input required maxLength={150} value={form.nombre} onChange={e => cambiar("nombre", e.target.value)} className={input}/>
        </label>
        <label className="block text-sm font-semibold">Temática
          <input maxLength={150} value={form.tematica} onChange={e => cambiar("tematica", e.target.value)} className={input}/>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Fecha de inicio
            <input type="date" value={form.fecha_inicio} onChange={e => cambiar("fecha_inicio", e.target.value)} className={input}/>
          </label>
          <label className="block text-sm font-semibold">Fecha de finalización
            <input type="date" min={form.fecha_inicio || undefined} value={form.fecha_fin} onChange={e => cambiar("fecha_fin", e.target.value)} className={input}/>
          </label>
        </div>
        <label className="block text-sm font-semibold">Lugar
          <input maxLength={200} value={form.lugar} onChange={e => cambiar("lugar", e.target.value)} className={input} placeholder="Lugar y dirección del evento"/>
        </label>
        <label className="block text-sm font-semibold">Costo de inscripción (ARS)
          <input inputMode="decimal" maxLength={13} value={form.costo} onChange={e => cambiar("costo", e.target.value)} className={input} placeholder="Ej.: 10000 o 0 si es gratuita"/>
          <span className="mt-2 block text-xs font-normal text-slate-500">Dejalo vacío si todavía no se confirmó. Cero significa gratuita.</span>
        </label>
      </fieldset>
      <div className="rounded-xl bg-slate-50 p-4 text-sm"><strong>Publicado actualmente:</strong> {costoECV(edicion.costo_inscripcion)}</div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {mensaje && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-700">{mensaje}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={bloqueado} type="submit" className="flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50">
          <Save size={18}/> {guardando ? "Guardando..." : "Guardar configuración"}
        </button>
        <Link href={BASE} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-blue-700 hover:underline">Ver página pública</Link>
      </div>
    </form>
  );
}

export default function ConfiguracionPage() {
  const usuario = useAuth();
  const autorizado = usuario?.rol === "admin" || usuario?.rol === "superadmin";
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  useEffect(() => {
    if (!autorizado) return;
    let activo = true;
    apiFetch(`${BASE}/ediciones/activa`).then(data => {
      if (activo) setEdicion(data);
    }).catch(e => { if (activo) setError(e.message || "No se pudo cargar la edición"); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [autorizado]);
  if (!usuario) return null;
  return (
    <main className="min-h-screen bg-slate-100 text-slate-800">
      <header className="bg-[#142b48] text-white">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-5 py-5">
          <Link href={`${BASE}/dashboard`} aria-label="Volver al panel" className="rounded-lg bg-white/10 p-2"><ArrowLeft /></Link>
          <Settings size={24}/>
          <h1 className="text-xl font-bold">Configuración ECV</h1>
        </div>
      </header>
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
        {!autorizado ? <p role="alert">No tenés permisos para modificar esta edición.</p> :
          cargando ? <p>Consultando edición activa...</p> :
          error ? <p role="alert" className="text-red-700">{error}</p> :
          edicion ? <Editor key={edicion.id} edicion={edicion} onGuardar={setEdicion}/> : <p>No hay una edición activa.</p>}
      </div>
    </main>
  );
}
