// frontend/app/ministerio-infantil/ecv/dashboard/perfil/page.tsx

"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { apiFetch, cerrarSesionLocal } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";
import ControlInscripciones from "./components/ControlInscripciones";
import CalendarioInstitucional from "./components/CalendarioInstitucional";

import {
  ArrowLeft,
  UserCircle,
  CalendarDays,
  LockKeyhole,
  BookOpen,
  Save,
  CheckCircle,
  AlertCircle,
  MapPin,
  ShieldCheck,
} from "lucide-react";

const API = "/ministerio-infantil/ecv/perfil";
const DASHBOARD = "/ministerio-infantil/ecv/dashboard";

type Clase = {
  id: number;
  nombre: string;
};

type Perfil = {
  id: number;
  nombre: string;
  apellido: string | null;
  email: string;
  telefono: string | null;
  rol: string;
  cambiar_password: boolean;
  ultimo_acceso: string | null;
  clases: Clase[];
};

type Edicion = {
  id: number;
  anio: number;
  nombre: string;
  tematica: string | null;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  lugar: string | null;
  inscripciones_abiertas: boolean;
};

type Actividad = {
  id: number;
  titulo: string;
  fecha: string;
  clase_nombre: string;
};

type Calendario = {
  edicion: Edicion | null;
  actividades: Actividad[];
};

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function fechaTexto(fecha: string | null) {
  if (!fecha) return "Por confirmar";

  const partes = fecha.slice(0, 10).split("-");

  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function nombreRol(rol: string) {
  const roles: Record<string, string> = {
    admin: "Administrador",
    superadmin: "Superadministrador",
    docente: "Docente",
  };

  return roles[rol] || rol;
}

export default function PerfilPage() {
  const usuario = useAuth();

  const [perfil, setPerfil] = useState<Perfil | null>(null);

  const [calendario, setCalendario] =
    useState<Calendario | null>(null);

  const [vista, setVista] =
    useState<"perfil" | "seguridad" | "calendario">("perfil");

  const [datos, setDatos] = useState({
    nombre: "",
    apellido: "",
    telefono: "",
  });

  const [password, setPassword] = useState({
    actual: "",
    nueva: "",
    confirmar: "",
  });

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const usuarioId = usuario?.id;

  const esAdministrador =
    perfil?.rol === "admin" ||
    perfil?.rol === "superadmin";

  // CARGAR INFORMACIÓN DEL PERFIL Y CALENDARIO
  useEffect(() => {
    if (!usuarioId) return;

  const parametros = new URLSearchParams(
    window.location.search
  );

  if (parametros.get("tab") === "calendario") {
    setVista("calendario");
  }

    let vigente = true;

    async function cargar() {
      try {
        setCargando(true);
        setError("");

        const [p, c] = await Promise.all([
          apiFetch(API),
          apiFetch(`${API}/calendario`),
        ]);

        if (!vigente) return;

        setPerfil(p);
        setCalendario(c);

        setDatos({
          nombre: p.nombre || "",
          apellido: p.apellido || "",
          telefono: p.telefono || "",
        });
      } catch (err) {
        if (vigente) {
          setError(
            err instanceof Error
              ? err.message
              : "Error al cargar el perfil"
          );
        }
      } finally {
        if (vigente) setCargando(false);
      }
    }

    cargar();

    return () => {
      vigente = false;
    };
  }, [usuarioId]);

  // GUARDAR INFORMACIÓN PERSONAL
  async function guardarPerfil(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (guardando) return;

    setError("");
    setMensaje("");
    setGuardando(true);

    try {
      const actualizado = await apiFetch(API, {
        method: "PUT",
        body: JSON.stringify(datos),
      });

      setPerfil((anterior) =>
        anterior
          ? { ...anterior, ...actualizado }
          : anterior
      );

      setDatos({
        nombre: actualizado.nombre || "",
        apellido: actualizado.apellido || "",
        telefono: actualizado.telefono || "",
      });

      const almacenado = localStorage.getItem("usuario");

      if (almacenado) {
        try {
          const sesion = JSON.parse(almacenado);

          localStorage.setItem(
            "usuario",
            JSON.stringify({
              ...sesion,
              nombre: actualizado.nombre,
            })
          );
        } catch {
          // El perfil ya fue actualizado en el servidor.
        }
      }

      setMensaje("Datos actualizados correctamente.");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar el perfil"
      );
    } finally {
      setGuardando(false);
    }
  }

  // CAMBIAR CONTRASEÑA PERSONAL
  async function cambiarPassword(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (guardando) return;

    setError("");
    setMensaje("");

    if (password.nueva.length < 8) {
      setError(
        "La contraseña debe tener al menos 8 caracteres."
      );
      return;
    }

    if (password.nueva !== password.confirmar) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setGuardando(true);

    try {
      await apiFetch(`${API}/password`, {
        method: "PUT",
        body: JSON.stringify({
          actual: password.actual,
          nueva: password.nueva,
        }),
      });

      setPassword({
        actual: "",
        nueva: "",
        confirmar: "",
      });

      setPerfil((anterior) =>
        anterior
          ? {
              ...anterior,
              cambiar_password: false,
            }
          : anterior
      );

      cerrarSesionLocal("Contraseña actualizada. Ingresá nuevamente.");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cambiar la contraseña"
      );
    } finally {
      setGuardando(false);
    }
  }

  // ACTUALIZAR EL ESTADO DE INSCRIPCIONES EN PANTALLA
  function actualizarInscripciones(
    id: number,
    abiertas: boolean
  ) {
    setCalendario((anterior) => {
      if (
        !anterior?.edicion ||
        anterior.edicion.id !== id
      ) {
        return anterior;
      }

      return {
        ...anterior,
        edicion: {
          ...anterior.edicion,
          inscripciones_abiertas: abiertas,
        },
      };
    });
  }

  // CAMBIAR PESTAÑA
  function cambiarVista(
    nueva: "perfil" | "seguridad" | "calendario"
  ) {
    setVista(nueva);
    setError("");
    setMensaje("");

    setPassword({
      actual: "",
      nueva: "",
      confirmar: "",
    });
  }

  if (!usuario) return null;

  return (
    <main className="min-h-screen bg-slate-100 text-slate-800">

      {/* ENCABEZADO */}
      <header className="bg-[#142b48] text-white shadow-md">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">

          <div className="flex items-center gap-3">

            <img
              src="/logo-mm.jpg"
              alt="Ministerio Infantil"
              className="h-11 w-11 rounded-xl object-cover"
            />

            <div>
              <h1 className="font-bold">
                Mi perfil y calendario
              </h1>

              <p className="text-xs text-blue-200">
                Ministerio Infantil | ECV
              </p>
            </div>

          </div>

          <Link
            href={DASHBOARD}
            className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 hover:bg-white/20"
          >
            <ArrowLeft size={18} />

            <span className="hidden sm:inline">
              Volver
            </span>
          </Link>

        </div>

      </header>

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">

        {cargando ? (

          <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
            Cargando información...
          </div>

        ) : (

          <>

            {/* INFORMACIÓN DEL USUARIO */}
            {perfil && (

              <section className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-100 to-sky-50 p-6">

                <div className="flex items-center gap-4">

                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#142b48] text-white">
                    <UserCircle size={38} />
                  </div>

                  <div>

                    <h2 className="text-2xl font-bold">
                      {perfil.nombre} {perfil.apellido}
                    </h2>

                    <p className="break-all text-sm text-slate-600">
                      {perfil.email}
                    </p>

                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-blue-200 px-3 py-1 text-xs font-semibold text-blue-900">

                      <ShieldCheck size={14} />

                      {nombreRol(perfil.rol)}

                    </span>

                  </div>

                </div>

              </section>

            )}

            {/* AVISO DE CONTRASEÑA TEMPORAL */}
            {perfil?.cambiar_password && (

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">

                Se recomienda cambiar tu contraseña temporal.

              </div>

            )}

            {/* NAVEGACIÓN */}
            <nav className="flex flex-wrap gap-2 rounded-2xl bg-white p-3 shadow-sm">

              {[
                {
                  id: "perfil" as const,
                  titulo: "Mis datos",
                  Icono: UserCircle,
                },
                {
                  id: "seguridad" as const,
                  titulo: "Seguridad",
                  Icono: LockKeyhole,
                },
                {
                  id: "calendario" as const,
                  titulo: "Calendario",
                  Icono: CalendarDays,
                },
              ].map(({ id, titulo, Icono }) => (

                <button
                  key={id}
                  type="button"
                  disabled={guardando}
                  onClick={() => cambiarVista(id)}
                  className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    vista === id
                      ? "bg-[#142b48] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-blue-50"
                  }`}
                >

                  <Icono size={18} />

                  {titulo}

                </button>

              ))}

            </nav>

            {/* MENSAJES DE ERROR */}
            {error && (

              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >

                <AlertCircle size={20} />

                {error}

              </div>

            )}

            {/* MENSAJES DE CONFIRMACIÓN */}
            {mensaje && (

              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
              >

                <CheckCircle size={20} />

                {mensaje}

              </div>

            )}

            {/* PESTAÑA: MIS DATOS */}
            {vista === "perfil" && perfil && (

              <div className="grid gap-6 lg:grid-cols-3">

                <form
                  onSubmit={guardarPerfil}
                  className="space-y-5 rounded-2xl border bg-white p-6 shadow-sm lg:col-span-2"
                >

                  <h2 className="text-xl font-bold">
                    Información personal
                  </h2>

                  <div className="grid gap-4 sm:grid-cols-2">

                    <label className="space-y-2">

                      <span className="text-sm font-medium">
                        Nombre
                      </span>

                      <input
                        className={inputClass}
                        required
                        maxLength={100}
                        value={datos.nombre}
                        onChange={(e) =>
                          setDatos({
                            ...datos,
                            nombre: e.target.value,
                          })
                        }
                      />

                    </label>

                    <label className="space-y-2">

                      <span className="text-sm font-medium">
                        Apellido
                      </span>

                      <input
                        className={inputClass}
                        maxLength={100}
                        value={datos.apellido}
                        onChange={(e) =>
                          setDatos({
                            ...datos,
                            apellido: e.target.value,
                          })
                        }
                      />

                    </label>

                    <label className="space-y-2">

                      <span className="text-sm font-medium">
                        Correo electrónico
                      </span>

                      <input
                        className={`${inputClass} bg-slate-100`}
                        value={perfil.email}
                        readOnly
                      />

                    </label>

                    <label className="space-y-2">

                      <span className="text-sm font-medium">
                        Teléfono
                      </span>

                      <input
                        type="tel"
                        className={inputClass}
                        maxLength={30}
                        value={datos.telefono}
                        onChange={(e) =>
                          setDatos({
                            ...datos,
                            telefono: e.target.value,
                          })
                        }
                      />

                    </label>

                  </div>

                  <p className="text-xs text-slate-500">
                    El correo y el rol no pueden modificarse
                    desde el perfil personal.
                  </p>

                  <button
                    type="submit"
                    disabled={guardando}
                    className="flex items-center gap-2 rounded-xl bg-[#142b48] px-5 py-3 font-semibold text-white disabled:opacity-50"
                  >

                    <Save size={18} />

                    {guardando
                      ? "Guardando..."
                      : "Guardar cambios"}

                  </button>

                </form>

                {/* CLASES ASIGNADAS */}
                <section className="rounded-2xl border bg-white p-6 shadow-sm">

                  <div className="mb-4 flex items-center gap-2">

                    <BookOpen className="text-blue-700" />

                    <h2 className="font-bold">
                      Clases asignadas
                    </h2>

                  </div>

                  {perfil.clases.length === 0 ? (

                    <p className="text-sm text-slate-500">
                      No tenés clases asignadas.
                    </p>

                  ) : (

                    <div className="space-y-3">

                      {perfil.clases.map((clase) => (

                        <div
                          key={clase.id}
                          className="rounded-xl bg-blue-50 p-3 text-sm font-medium text-blue-800"
                        >

                          {clase.nombre}

                        </div>

                      ))}

                    </div>

                  )}

                </section>

              </div>

            )}

            {/* PESTAÑA: SEGURIDAD */}
            {vista === "seguridad" && perfil && (

              <form
                onSubmit={cambiarPassword}
                className="max-w-2xl space-y-5 rounded-2xl border bg-white p-6 shadow-sm"
              >

                <h2 className="text-xl font-bold">
                  Cambiar contraseña
                </h2>

                <p className="text-sm text-slate-500">
                  Protegé tu cuenta utilizando una contraseña
                  segura de al menos ocho caracteres.
                </p>

                <label className="block space-y-2">

                  <span className="text-sm font-medium">
                    Contraseña actual
                  </span>

                  <input
                    required
                    type="password"
                    autoComplete="current-password"
                    className={inputClass}
                    value={password.actual}
                    onChange={(e) =>
                      setPassword({
                        ...password,
                        actual: e.target.value,
                      })
                    }
                  />

                </label>

                <label className="block space-y-2">

                  <span className="text-sm font-medium">
                    Nueva contraseña
                  </span>

                  <input
                    required
                    type="password"
                    minLength={8}
                    autoComplete="new-password"
                    className={inputClass}
                    value={password.nueva}
                    onChange={(e) =>
                      setPassword({
                        ...password,
                        nueva: e.target.value,
                      })
                    }
                  />

                </label>

                <label className="block space-y-2">

                  <span className="text-sm font-medium">
                    Confirmar nueva contraseña
                  </span>

                  <input
                    required
                    type="password"
                    autoComplete="new-password"
                    className={inputClass}
                    value={password.confirmar}
                    onChange={(e) =>
                      setPassword({
                        ...password,
                        confirmar: e.target.value,
                      })
                    }
                  />

                </label>

                <button
                  type="submit"
                  disabled={guardando}
                  className="flex items-center gap-2 rounded-xl bg-[#142b48] px-5 py-3 font-semibold text-white disabled:opacity-50"
                >

                  <LockKeyhole size={18} />

                  {guardando
                    ? "Actualizando..."
                    : "Cambiar contraseña"}

                </button>

              </form>

            )}

            {/* PESTAÑA: CALENDARIO */}
            {vista === "calendario" && calendario && (

              <div className="space-y-6">

                {/* EDICIÓN ACTIVA */}
                <section className="rounded-2xl border bg-white p-6 shadow-sm">

                  <div className="mb-5 flex items-center gap-3">

                    <CalendarDays className="text-blue-700" />

                    <h2 className="text-xl font-bold">
                      Edición activa
                    </h2>

                  </div>

                  {calendario.edicion ? (

                    <>

                      <h3 className="text-2xl font-bold text-[#142b48]">
                        {calendario.edicion.nombre}
                      </h3>

                      <p className="mt-1 text-slate-500">
                        {calendario.edicion.tematica ||
                          "Temática por confirmar"}
                      </p>

                      <div className="mt-5 grid gap-4 sm:grid-cols-3">

                        {/* FECHA DE INICIO */}
                        <div className="rounded-xl bg-blue-50 p-4">

                          <p className="text-xs text-blue-700">
                            Fecha de inicio
                          </p>

                          <p className="mt-1 font-bold">
                            {fechaTexto(
                              calendario.edicion.fecha_inicio
                            )}
                          </p>

                        </div>

                        {/* FECHA DE FINALIZACIÓN */}
                        <div className="rounded-xl bg-blue-50 p-4">

                          <p className="text-xs text-blue-700">
                            Fecha de finalización
                          </p>

                          <p className="mt-1 font-bold">
                            {fechaTexto(
                              calendario.edicion.fecha_fin
                            )}
                          </p>

                        </div>

                        {/* UBICACIÓN */}
                        <div className="rounded-xl bg-blue-50 p-4">

                          <p className="flex items-center gap-1 text-xs text-blue-700">

                            <MapPin size={14} />

                            Lugar

                          </p>

                          <p className="mt-1 font-bold">
                            {calendario.edicion.lugar ||
                              "Por confirmar"}
                          </p>

                        </div>

                      </div>

                      {/* CONTROL DE INSCRIPCIONES */}
                      {esAdministrador ? (

                        <ControlInscripciones
                          edicion={calendario.edicion}
                          onCambio={actualizarInscripciones}
                        />

                      ) : (

                        <p className="mt-5 text-sm font-medium">

                          Inscripciones:{" "}

                          {calendario.edicion.inscripciones_abiertas
                            ? "Abiertas"
                            : "Cerradas"}

                        </p>

                      )}

                    </>

                  ) : (

                    <p className="text-sm text-slate-500">
                      No hay una edición activa.
                    </p>

                  )}

                </section>
            {calendario.edicion && (
        <CalendarioInstitucional
          key={calendario.edicion.id}
          esAdministrador={esAdministrador}
          actividades={calendario.actividades}
        />
      )}

                {/* JORNADAS DE ASISTENCIA */}
                <section className="rounded-2xl border bg-white p-6 shadow-sm">

                  <h2 className="mb-5 text-xl font-bold">
                    Jornadas de asistencia registradas
                  </h2>

                  {calendario.actividades.length === 0 ? (

                    <div className="py-8 text-center text-slate-500">

                      <CalendarDays
                        size={40}
                        className="mx-auto mb-3 text-slate-300"
                      />

                      No hay jornadas registradas.

                    </div>

                  ) : (

                    <div className="space-y-3">

                      {calendario.actividades.map((actividad) => (

                        <div
                          key={actividad.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                        >

                          <div>

                            <p className="font-semibold">
                              {actividad.titulo}
                            </p>

                            <p className="text-sm text-slate-500">
                              {actividad.clase_nombre}
                            </p>

                          </div>

                          <span className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-800">
                            {fechaTexto(actividad.fecha)}
                          </span>

                        </div>

                      ))}

                    </div>

                  )}

                </section>

              </div>

            )}

          </>

        )}

        <footer className="py-4 text-center text-xs text-slate-400">
          Ministerio Infantil | Sistema de gestión ECV
        </footer>

      </div>

    </main>
  );
}