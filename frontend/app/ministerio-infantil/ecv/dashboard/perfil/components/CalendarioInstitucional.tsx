//frontend/app/ministerio-infantil/ecv/dashboard/perfil/components/CalendarioInstitucional.tsx

"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  Trash2,
  LoaderCircle,
  Megaphone,
  Users,
} from "lucide-react";

import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";

const API = "/ministerio-infantil/ecv/perfil/avisos";

type Audiencia =
  | "todos"
  | "administradores"
  | "docentes";

type Aviso = {
  id: number;
  titulo: string;
  descripcion: string;
  fecha: string;
  hora: string | null;
  audiencia: Audiencia;
  es_autor: boolean;
  es_destinatario: boolean;
  leida_en: string | null;
};

type Actividad = {
  id: number;
  titulo: string;
  fecha: string;
  clase_nombre: string;
};

type Props = {
  esAdministrador: boolean;
  actividades: Actividad[];
};

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-200";

const diasSemana = [
  "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom",
];

const audiencias: Record<Audiencia, string> = {
  todos: "Todos los usuarios",
  administradores: "Administradores",
  docentes: "Profesores",
};

function fechaISO(fecha: Date) {
  return [
    fecha.getFullYear(),
    String(fecha.getMonth() + 1).padStart(2, "0"),
    String(fecha.getDate()).padStart(2, "0"),
  ].join("-");
}

export default function CalendarioInstitucional({
  esAdministrador,
  actividades,
}: Props) {
  const usuario = useAuth();
  const [seguimiento, setSeguimiento] = useState<{
    id: number; titulo: string; personas: {
      id: number; nombre: string; apellido: string | null; rol: string;
      destinatario_actual: boolean; leida_en: string | null; origen_lectura: string | null;
    }[];
  } | null>(null);
  const [consultando, setConsultando] = useState(false);

  async function verLecturas(id: number) {
    setConsultando(true);
    setError("");
    setSeguimiento(null);
    try {
      const data = await apiFetch(`${API}/${id}/lecturas`);
      if (!Array.isArray(data?.personas)) throw new Error("Respuesta inválida");
      setSeguimiento({ id, ...data });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron consultar las lecturas");
    } finally { setConsultando(false); }
  }

  async function confirmarLectura(id: number) {
    setConsultando(true);
    setError("");
    try {
      const data = await apiFetch("/ministerio-infantil/ecv/notificaciones/leer", {
        method: "PATCH", body: JSON.stringify({ ids: [`calendario:${id}`], origen: "confirmacion" }),
      });
      if (!data?.cantidad) throw new Error("El aviso ya no está disponible");
      await cargarAvisos();
      window.dispatchEvent(new Event("ecv-notificaciones-cambio"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo confirmar la lectura");
    } finally { setConsultando(false); }
  }

  const [mes, setMes] = useState(() => {
    const hoy = new Date();

    return new Date(
      hoy.getFullYear(),
      hoy.getMonth(),
      1
    );
  });

  const [seleccionada, setSeleccionada] =
    useState(() => fechaISO(new Date()));

  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [formularioAbierto, setFormularioAbierto] =
    useState(false);

  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [formulario, setFormulario] = useState({
    titulo: "",
    descripcion: "",
    hora: "",
    audiencia: "todos" as Audiencia,
  });

  const cargarAvisos = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      const data = await apiFetch(API);

      if (!Array.isArray(data)) {
        throw new Error("Respuesta inválida del servidor");
      }

      setAvisos(data);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cargar el calendario"
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    const fecha = new URLSearchParams(window.location.search).get("fecha");
    if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return;
    const dia = new Date(fecha + "T00:00:00");
    if (Number.isNaN(dia.getTime()) || fechaISO(dia) !== fecha) return;
    setMes(new Date(dia.getFullYear(), dia.getMonth(), 1));
    setSeleccionada(fecha);
  }, []);

  useEffect(() => {
    cargarAvisos();
  }, [cargarAvisos]);

  function cambiarMes(cantidad: number) {
    const nuevo = new Date(
      mes.getFullYear(),
      mes.getMonth() + cantidad,
      1
    );

    setMes(nuevo);
    setSeleccionada(fechaISO(nuevo));
    setFormularioAbierto(false);
    setError("");
    setMensaje("");
  }

  function irAHoy() {
    const hoy = new Date();

    setMes(
      new Date(
        hoy.getFullYear(),
        hoy.getMonth(),
        1
      )
    );

    setSeleccionada(fechaISO(hoy));
    setFormularioAbierto(false);
  }

  function abrirFormulario() {
    setFormulario({
      titulo: "",
      descripcion: "",
      hora: "",
      audiencia: "todos",
    });

    setError("");
    setMensaje("");
    setFormularioAbierto(true);
  }

  async function guardarAviso(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (guardando || !esAdministrador) return;

    setGuardando(true);
    setError("");
    setMensaje("");

    try {
      await apiFetch(API, {
        method: "POST",
        body: JSON.stringify({
          titulo: formulario.titulo,
          descripcion: formulario.descripcion,
          fecha: seleccionada,
          hora: formulario.hora || null,
          audiencia: formulario.audiencia,
        }),
      });

      setFormularioAbierto(false);

      setMensaje("Aviso publicado correctamente.");

      await cargarAvisos();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo publicar el aviso"
      );
    } finally {
      setGuardando(false);
    }
  }

  async function eliminarAviso(id: number) {
    if (!esAdministrador || guardando) return;

    if (
      !window.confirm(
        "¿Querés eliminar este aviso del calendario?"
      )
    ) {
      return;
    }

    setGuardando(true);
    setError("");
    setMensaje("");

    try {
      await apiFetch(`${API}/${id}`, {
        method: "DELETE",
      });

      setMensaje("Aviso eliminado correctamente.");

      await cargarAvisos();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo eliminar el aviso"
      );
    } finally {
      setGuardando(false);
    }
  }

  const inicio =
    (new Date(
      mes.getFullYear(),
      mes.getMonth(),
      1
    ).getDay() + 6) % 7;

  const cantidadDias = new Date(
    mes.getFullYear(),
    mes.getMonth() + 1,
    0
  ).getDate();

  const totalCeldas =
    Math.ceil((inicio + cantidadDias) / 7) * 7;

  const avisosDelDia = avisos.filter(
    (aviso) => aviso.fecha === seleccionada
  );

  const jornadasDelDia = actividades.filter(
    (actividad) =>
      actividad.fecha.slice(0, 10) === seleccionada
  );

  const fechaSeleccionada = new Date(
    `${seleccionada}T00:00:00`
  ).toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <section className="rounded-2xl border bg-white p-4 sm:p-6 shadow-sm space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-3">

          <CalendarDays className="text-blue-700" size={27} />

          <h2 className="text-xl font-bold">
            Calendario institucional
          </h2>

        </div>

        <button
          type="button"
          disabled={guardando}
          onClick={irAHoy}
          className="rounded-xl border px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
        >
          Hoy
        </button>

      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {mensaje && (
        <p
          role="status"
          className="rounded-xl bg-green-50 p-3 text-sm text-green-700"
        >
          {mensaje}
        </p>
      )}

      {cargando && (
        <div className="flex items-center gap-2 text-sm text-slate-500">

          <LoaderCircle
            size={17}
            className="animate-spin"
          />

          Actualizando calendario...

        </div>
      )}

      {/* NAVEGACIÓN MENSUAL */}
      <div className="flex items-center justify-between gap-2">

        <button
          type="button"
          disabled={guardando}
          onClick={() => cambiarMes(-1)}
          aria-label="Mes anterior"
          className="rounded-xl border p-2 hover:bg-blue-50 disabled:opacity-50"
        >
          <ChevronLeft size={22} />
        </button>

        <h3 className="font-bold text-lg capitalize text-[#142b48]">
          {mes.toLocaleDateString("es-AR", {
            month: "long",
            year: "numeric",
          })}
        </h3>

        <button
          type="button"
          disabled={guardando}
          onClick={() => cambiarMes(1)}
          aria-label="Mes siguiente"
          className="rounded-xl border p-2 hover:bg-blue-50 disabled:opacity-50"
        >
          <ChevronRight size={22} />
        </button>

      </div>

      {/* CUADRÍCULA DEL CALENDARIO */}
      <div className="overflow-x-auto">

        <div className="min-w-[580px]">

          <div className="grid grid-cols-7 gap-1 mb-2">

            {diasSemana.map((dia) => (
              <div
                key={dia}
                className="p-2 text-center text-xs font-semibold text-slate-500"
              >
                {dia}
              </div>
            ))}

          </div>

          <div className="grid grid-cols-7 gap-1">

            {Array.from(
              { length: totalCeldas },
              (_, indice) => {

                const dia = indice - inicio + 1;

                if (dia < 1 || dia > cantidadDias) {
                  return (
                    <div
                      key={`vacio-${indice}`}
                      className="min-h-[90px] rounded-lg bg-slate-50"
                    />
                  );
                }

                const fecha = fechaISO(
                  new Date(
                    mes.getFullYear(),
                    mes.getMonth(),
                    dia
                  )
                );

                const eventos = avisos.filter(
                  (aviso) => aviso.fecha === fecha
                );

                const jornadas = actividades.filter(
                  (actividad) =>
                    actividad.fecha.slice(0, 10) === fecha
                );

                return (
                  <button
                    key={fecha}
                    type="button"
                    disabled={guardando}
                    aria-pressed={seleccionada === fecha}
                    onClick={() => {
                      setSeleccionada(fecha);
                      setFormularioAbierto(false);
                      setError("");
                      setMensaje("");
                    }}
                    className={`min-h-[90px] min-w-0 rounded-lg border p-2 text-left flex flex-col gap-1 hover:border-blue-400 transition ${
                      seleccionada === fecha
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 bg-white"
                    }`}
                  >

                    <span
                      className={`text-sm font-semibold ${
                        fecha === fechaISO(new Date())
                          ? "text-blue-700"
                          : "text-slate-700"
                      }`}
                    >
                      {dia}
                    </span>

                    {eventos.slice(0, 2).map((evento) => (

                      <span
                        key={evento.id}
                        className="block max-w-full truncate rounded bg-blue-100 px-1 py-1 text-[10px] text-blue-800"
                        title={evento.titulo}
                      >
                        {evento.titulo}
                      </span>

                    ))}

                    {eventos.length > 2 && (
                      <span className="text-[10px] text-blue-700">
                        +{eventos.length - 2} avisos
                      </span>
                    )}

                    {jornadas.length > 0 && (
                      <span className="rounded bg-emerald-100 px-1 py-1 text-[10px] text-emerald-800">
                        {jornadas.length} asistencia(s)
                      </span>
                    )}

                  </button>
                );
              }
            )}

          </div>

        </div>

      </div>

      {/* ACTIVIDADES DEL DÍA */}
      <div className="space-y-4 border-t pt-5">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <h3 className="font-bold capitalize">
            {fechaSeleccionada}
          </h3>

          {esAdministrador && (
            <button
              type="button"
              disabled={guardando}
              onClick={abrirFormulario}
              className="flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <Plus size={17} />
              Nuevo aviso
            </button>
          )}

        </div>

        {!cargando &&
          avisosDelDia.length === 0 &&
          jornadasDelDia.length === 0 && (
            <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
              No hay actividades programadas para este día.
            </p>
          )}

        {avisosDelDia.map((aviso) => (

          <article
            key={aviso.id}
            className="flex gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4"
          >

            <Megaphone
              size={21}
              className="shrink-0 text-blue-700"
            />

            <div className="min-w-0 flex-1">

              <h4 className="font-bold break-words">
                {aviso.titulo}
              </h4>

              {aviso.descripcion && (
                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-600">
                  {aviso.descripcion}
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">

                {aviso.hora && (
                  <span className="flex items-center gap-1">
                    <Clock size={14} />
                    {aviso.hora} hs
                  </span>
                )}

                <span className="flex items-center gap-1">
                  <Users size={14} />
                  {audiencias[aviso.audiencia]}
                </span>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                {aviso.es_autor && <span className="text-slate-500">Publicado por vos</span>}
                {aviso.es_destinatario && (
                  aviso.leida_en
                    ? <span className="text-green-700">Lectura confirmada</span>
                    : <button type="button" disabled={consultando} onClick={() => confirmarLectura(aviso.id)}
                        className="rounded-lg border border-blue-200 px-3 py-2 text-blue-700">
                        Confirmar lectura
                      </button>
                )}
                {usuario?.rol === "superadmin" && (
                  <button type="button" disabled={consultando} onClick={() => verLecturas(aviso.id)}
                    className="rounded-lg border border-blue-200 px-3 py-2 text-blue-700">
                    Ver lecturas
                  </button>
                )}
              </div>
              {seguimiento?.id === aviso.id && (
                <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3 text-sm">
                  <div className="flex flex-wrap justify-between gap-2">
                    <strong>Seguimiento de lecturas</strong>
                    <button type="button" onClick={() => setSeguimiento(null)} className="text-blue-700">Cerrar</button>
                  </div>
                  <p className="my-2 text-xs text-slate-500">
                    {seguimiento.personas.filter(p => p.destinatario_actual && p.leida_en).length} /
                    {seguimiento.personas.filter(p => p.destinatario_actual).length} destinatarios actuales confirmaron lectura.
                    También se muestran lectores históricos. La confirmación no demuestra que hayan comprendido el aviso.
                  </p>
                  <ul className="max-h-64 space-y-2 overflow-auto">
                    {seguimiento.personas.map(p => (
                      <li key={p.id} className="border-b border-slate-200 pb-2">
                        <strong>{p.nombre} {p.apellido}</strong> · {p.rol}{!p.destinatario_actual && " (histórico)"}
                        <p className="text-xs text-slate-500">
                          {p.leida_en ? new Date(p.leida_en).toLocaleString("es-AR", {timeZone: "America/Argentina/Buenos_Aires"}) + " · " +
                            ({apertura: "Abrió desde notificaciones", masiva: "Marcó todos como leídos", confirmacion: "Confirmó lectura"}[p.origen_lectura as "apertura"|"masiva"|"confirmacion"] || "Lectura registrada anteriormente") : "Pendiente"}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

            </div>

            </div>

            {esAdministrador && (
              <button
                type="button"
                disabled={guardando}
                aria-label={`Eliminar aviso ${aviso.titulo}`}
                onClick={() => eliminarAviso(aviso.id)}
                className="self-start rounded-lg p-2 text-red-600 hover:bg-red-100 disabled:opacity-50"
              >
                <Trash2 size={18} />
              </button>
            )}

          </article>

        ))}

        {jornadasDelDia.map((actividad) => (

          <article
            key={actividad.id}
            className="rounded-xl border border-green-200 bg-green-50 p-4"
          >

            <p className="font-semibold text-green-800">
              {actividad.titulo}
            </p>

            <p className="mt-1 text-sm text-slate-600">
              Clase: {actividad.clase_nombre}
            </p>

          </article>

        ))}

      </div>

      {/* FORMULARIO ADMINISTRATIVO */}
      {esAdministrador && formularioAbierto && (

        <form
          onSubmit={guardarAviso}
          className="space-y-4 rounded-2xl border bg-slate-50 p-5"
        >

          <h3 className="text-lg font-bold">
            Publicar aviso
          </h3>

          <p className="text-sm capitalize text-slate-500">
            {fechaSeleccionada}
          </p>

          <label className="block space-y-2">

            <span className="text-sm font-medium">
              Título
            </span>

            <input
              required
              maxLength={150}
              className={inputClass}
              placeholder="Título de la actividad"
              value={formulario.titulo}
              onChange={(e) => setFormulario({
                ...formulario,
                titulo: e.target.value,
              })}
            />

          </label>

          <label className="block space-y-2">

            <span className="text-sm font-medium">
              Descripción
            </span>

            <textarea
              rows={4}
              maxLength={1000}
              className={inputClass}
              placeholder="Información de la actividad"
              value={formulario.descripcion}
              onChange={(e) => setFormulario({
                ...formulario,
                descripcion: e.target.value,
              })}
            />

          </label>

          <label className="block space-y-2">

            <span className="text-sm font-medium">
              Horario (opcional)
            </span>

            <input
              type="time"
              className={inputClass}
              value={formulario.hora}
              onChange={(e) => setFormulario({
                ...formulario,
                hora: e.target.value,
              })}
            />

          </label>

          <label className="block space-y-2">

            <span className="text-sm font-medium">
              Destinatarios
            </span>

            <select
              className={inputClass}
              value={formulario.audiencia}
              onChange={(e) => setFormulario({
                ...formulario,
                audiencia: e.target.value as Audiencia,
              })}
            >
              <option value="todos">
                Todos los usuarios
              </option>

              <option value="administradores">
                Solo administradores
              </option>

              <option value="docentes">
                Solo profesores
              </option>
            </select>

          </label>

          <div className="flex flex-wrap justify-end gap-3">

            <button
              type="button"
              disabled={guardando}
              onClick={() => setFormularioAbierto(false)}
              className="rounded-xl bg-slate-200 px-4 py-3 text-sm text-slate-700 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={guardando}
              className="flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >

              {guardando ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <Megaphone size={17} />
              )}

              {guardando
                ? "Publicando..."
                : "Publicar aviso"}

            </button>

          </div>

        </form>

      )}

    </section>
  );
}