//frontend/app/ministerio-infantil/ecv/dashboard/profesores/page.tsx

"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { normalizarCorreoECV } from "@/lib/credenciales";
import { useAuth } from "@/lib/useAuth";
import toast, { Toaster } from "react-hot-toast";

import {
  ArrowLeft,
  Users,
  UserPlus,
  UserCheck,
  UserX,
  Search,
  Pencil,
  Trash2,
  KeyRound,
  Power,
  X,
  Mail,
  Phone,
  BookOpen,
  LoaderCircle,
  Eye,
  EyeOff,
} from "lucide-react";

const BASE = "/ministerio-infantil/ecv";
const API = `${BASE}/usuarios`;
const DASHBOARD = `${BASE}/dashboard`;

interface Clase {
  id: number;
  nombre: string;
  activo?: boolean;
}

interface Profesor {
  id: number;
  nombre: string;
  apellido: string | null;
  email: string;
  telefono: string | null;
  activo: boolean;
  clases: Clase[];
  ultimo_acceso: string | null;
}

interface Formulario {
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  password: string;
  confirmarPassword: string;
  clase_ids: number[];
}

const formularioInicial: Formulario = {
  nombre: "",
  apellido: "",
  email: "",
  telefono: "",
  password: "",
  confirmarPassword: "",
  clase_ids: [],
};

const inputClass =
  "w-full border border-slate-300 rounded-xl px-3 py-3 outline-none focus:ring-2 focus:ring-blue-500";

export default function ProfesoresPage() {
  const usuario = useAuth();
  const [mostrarPassword, setMostrarPassword] = useState(false);

  const [profesores, setProfesores] = useState<Profesor[]>([]);
  const [clases, setClases] = useState<Clase[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [filtroClase, setFiltroClase] = useState("todas");
  const [cargando, setCargando] = useState(true);
  const [cargandoClases, setCargandoClases] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [errorClases, setErrorClases] = useState("");

  const [modal, setModal] = useState<
    "crear" | "editar" | "password" | null
  >(null);

  const [seleccionado, setSeleccionado] =
    useState<Profesor | null>(null);

  const [formulario, setFormulario] =
    useState<Formulario>(formularioInicial);

  const autorizado =
    usuario?.rol === "admin" ||
    usuario?.rol === "superadmin";

  const cargarProfesores = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      const data = await apiFetch(API);

      if (!Array.isArray(data)) {
        throw new Error("Respuesta inesperada del servidor");
      }

      setProfesores(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al cargar profesores"
      );
    } finally {
      setCargando(false);
    }
  }, []);

  const cargarClases = useCallback(async () => {
    setCargandoClases(true);
    setErrorClases("");

    try {
      const data = await apiFetch(`${BASE}/clases`);

      if (!Array.isArray(data)) {
        throw new Error("Respuesta inesperada del servidor");
      }

      setClases(data);
    } catch {
      setErrorClases("No se pudieron cargar las clases");
    } finally {
      setCargandoClases(false);
    }
  }, []);

  useEffect(() => {
    if (autorizado) {
      cargarProfesores();
      cargarClases();
    }
  }, [autorizado, cargarProfesores, cargarClases]);

  function abrirCrear() {
    setMostrarPassword(false);
    setSeleccionado(null);
    setFormulario({ ...formularioInicial, clase_ids: [] });
    setModal("crear");
    cargarClases();
  }

  function abrirEditar(profesor: Profesor) {
    setSeleccionado(profesor);

    setFormulario({
      nombre: profesor.nombre,
      apellido: profesor.apellido || "",
      email: profesor.email,
      telefono: profesor.telefono || "",
      password: "",
      confirmarPassword: "",
      clase_ids: (profesor.clases || []).map((c) => c.id),
    });

    setModal("editar");
    cargarClases();
  }

  function abrirPassword(profesor: Profesor) {
    setMostrarPassword(false);
    setSeleccionado(profesor);
    setFormulario({ ...formularioInicial });
    setModal("password");
  }

  function cerrarModal() {
    if (guardando) return;

    setModal(null);
    setSeleccionado(null);
    setFormulario({ ...formularioInicial });
  }

  function seleccionarClase(id: number) {
    setFormulario((prev) => ({
      ...prev,
      clase_ids: prev.clase_ids.includes(id)
        ? prev.clase_ids.filter((claseId) => claseId !== id)
        : [...prev.clase_ids, id],
    }));
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();

    if (guardando) return;

    if (
      modal !== "editar" &&
      (
        formulario.password.length < 8 ||
        new TextEncoder().encode(formulario.password).length > 72
      )
    ) {
      toast.error("Usá una contraseña válida de al menos 8 caracteres");
      return;
    }

    if (
      modal !== "editar" &&
      formulario.password !== formulario.confirmarPassword
    ) {
      toast.error("Las contraseñas no coinciden");
      return;
    }

    const correo = normalizarCorreoECV(formulario.email);

    if (modal !== "password" && !correo) {
      toast.error("Ingresá un usuario o correo válido");
      return;
    }

    if (
      modal !== "password" &&
      (cargandoClases || errorClases)
    ) {
      toast.error("Primero debemos cargar las clases");
      return;
    }

    setGuardando(true);

    try {
      if (modal === "password" && seleccionado) {
        await apiFetch(`${API}/${seleccionado.id}/password`, {
          method: "PUT",
          body: JSON.stringify({
            password: formulario.password,
          }),
        });

        toast.success("Contraseña restablecida");
      } else {
        const datos = {
          nombre: formulario.nombre.trim(),
          apellido: formulario.apellido.trim(),
          email: correo,
          telefono: formulario.telefono.trim(),
          clase_ids: formulario.clase_ids,
        };

        if (modal === "editar" && seleccionado) {
          await apiFetch(`${API}/${seleccionado.id}`, {
            method: "PUT",
            body: JSON.stringify(datos),
          });

          toast.success("Profesor actualizado");
        } else if (modal === "crear") {
          await apiFetch(API, {
            method: "POST",
            body: JSON.stringify({
              ...datos,
              password: formulario.password,
            }),
          });

          toast.success("Profesor registrado");
        }
      }

      setModal(null);
      setSeleccionado(null);
      setFormulario({ ...formularioInicial });

      await cargarProfesores();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "No se pudieron guardar los cambios"
      );
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(profesor: Profesor) {
    if (guardando) return;

    const accion = profesor.activo ? "desactivar" : "activar";

    if (!confirm(`¿Querés ${accion} a ${profesor.nombre}?`)) {
      return;
    }

    setGuardando(true);

    try {
      await apiFetch(`${API}/${profesor.id}/toggle`, {
        method: "PUT",
      });

      toast.success("Estado actualizado");
      await cargarProfesores();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al cambiar estado"
      );
    } finally {
      setGuardando(false);
    }
  }

  async function eliminarProfesor(profesor: Profesor) {
    if (guardando) return;

    if (!confirm(
      `¿Seguro que querés eliminar a ${profesor.nombre}? ` +
      "También se quitarán sus asignaciones de clases."
    )) {
      return;
    }

    setGuardando(true);

    try {
      await apiFetch(`${API}/${profesor.id}`, {
        method: "DELETE",
      });

      toast.success("Profesor eliminado");
      await cargarProfesores();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al eliminar profesor"
      );
    } finally {
      setGuardando(false);
    }
  }

  if (!usuario) return null;

  if (!autorizado) {
    return (
      <main className="min-h-screen p-8 text-center">
        <h1 className="text-xl font-bold">Acceso restringido</h1>
        <Link href={DASHBOARD} className="text-blue-700">
          Volver al panel
        </Link>
      </main>
    );
  }

  const activos = profesores.filter((p) => p.activo).length;
  const inactivos = profesores.length - activos;

  const profesoresFiltrados = profesores.filter((p) => {
    const texto =
      `${p.nombre} ${p.apellido || ""} ${p.email}`.toLowerCase();

    const coincide = texto.includes(
      busqueda.trim().toLowerCase()
    );

    const estado =
      filtro === "todos" ||
      (filtro === "activos" && p.activo) ||
      (filtro === "inactivos" && !p.activo);

    const coincideClase =
      filtroClase === "todas" ||
      (filtroClase === "sin-clase" && !p.clases?.length) ||
      p.clases?.some((c) => String(c.id) === filtroClase);

    return coincide && estado && coincideClase;
  });

  const estadisticas = [
    {
      titulo: "Total profesores",
      valor: profesores.length,
      icono: Users,
      color: "bg-blue-100 text-blue-700",
    },
    {
      titulo: "Activos",
      valor: activos,
      icono: UserCheck,
      color: "bg-emerald-100 text-emerald-700",
    },
    {
      titulo: "Inactivos",
      valor: inactivos,
      icono: UserX,
      color: "bg-slate-200 text-slate-600",
    },
  ];

  const clasesFormulario = [
    ...clases,
    ...(seleccionado?.clases || []).filter(
      (c) => !clases.some((actual) => actual.id === c.id)
    ),
  ];

  return (
    <main className="min-h-screen bg-slate-100 text-slate-800">
      <Toaster position="top-center" />

      <header className="bg-[#142b48] text-white">
        <div className="max-w-7xl mx-auto px-5 py-4 flex items-center gap-3">
          <img
            src="/logo-mm.jpg"
            alt="Ministerio Infantil"
            className="w-11 h-11 rounded-xl object-cover"
          />

          <div>
            <h1 className="font-bold">Ministerio Infantil</h1>
            <p className="text-xs text-blue-200">ECV 2027</p>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        <Link
          href={DASHBOARD}
          className="inline-flex items-center gap-2 text-blue-700 text-sm font-medium"
        >
          <ArrowLeft size={18} />
          Volver al panel principal
        </Link>

        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Profesores
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Administración del equipo docente
            </p>
          </div>

          <button
            onClick={abrirCrear}
            disabled={guardando}
            className="bg-blue-700 hover:bg-blue-800 text-white rounded-xl px-5 py-3 flex items-center justify-center gap-2 font-medium"
          >
            <UserPlus size={20} />
            Nuevo profesor
          </button>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {estadisticas.map((item) => {
            const Icono = item.icono;

            return (
              <div
                key={item.titulo}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4"
              >
                <div className={`p-3 rounded-xl ${item.color}`}>
                  <Icono size={25} />
                </div>

                <div>
                  <p className="text-sm text-slate-500">
                    {item.titulo}
                  </p>
                  <p className="text-2xl font-bold">
                    {cargando || error ? "-" : item.valor}
                  </p>
                </div>
              </div>
            );
          })}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={19}
              className="absolute left-3 top-3.5 text-slate-400"
            />

            <input
              aria-label="Buscar profesores"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre o correo..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            aria-label="Filtrar por estado"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            className="border border-slate-300 rounded-xl px-4 py-3 bg-white"
          >
            <option value="todos">Todos los estados</option>
            <option value="activos">Activos</option>
            <option value="inactivos">Inactivos</option>
          </select>

          <select
            aria-label="Filtrar por clase"
            value={filtroClase}
            onChange={(e) => setFiltroClase(e.target.value)}
            className="border border-slate-300 rounded-xl px-4 py-3 bg-white"
          >
            <option value="todas">Todas las clases</option>
            <option value="sin-clase">Sin clase asignada</option>

            {clases.map((clase) => (
              <option key={clase.id} value={clase.id}>
                {clase.nombre}
              </option>
            ))}
          </select>
        </section>

        {errorClases && (
          <div className="bg-amber-50 rounded-xl p-4 text-sm text-amber-800">
            {errorClases}
            <button
              onClick={cargarClases}
              className="ml-3 underline"
            >
              Reintentar
            </button>
          </div>
        )}

        {cargando ? (
          <div className="flex justify-center items-center gap-2 py-12 text-slate-500">
            <LoaderCircle className="animate-spin" />
            Cargando profesores...
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-red-700 text-center">
            <p>{error}</p>
            <button
              onClick={cargarProfesores}
              className="mt-3 underline"
            >
              Volver a intentar
            </button>
          </div>
        ) : profesoresFiltrados.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <Users size={42} className="mx-auto text-slate-300 mb-4" />

            <h3 className="font-semibold text-lg">
              No hay profesores para mostrar
            </h3>

            <p className="text-sm text-slate-500 mt-2">
              Registrá un profesor o modificá los filtros.
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {profesoresFiltrados.map((profesor) => (
              <article
                key={profesor.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 shrink-0 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
                    {profesor.nombre.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold break-words">
                      {profesor.nombre} {profesor.apellido}
                    </h3>

                    <span className={`inline-block text-xs rounded-full px-2 py-1 mt-1 ${
                      profesor.activo
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-200 text-slate-600"
                    }`}>
                      {profesor.activo ? "Activo" : "Inactivo"}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 text-sm text-slate-600">
                  <div className="flex items-center gap-2">
                    <Mail size={16} className="shrink-0" />
                    <span className="break-all">{profesor.email}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Phone size={16} className="shrink-0" />
                    {profesor.telefono || "Sin teléfono"}
                  </div>

                  <div className="flex items-start gap-2">
                    <BookOpen size={16} className="shrink-0 mt-1" />

                    <div className="flex flex-wrap gap-2">
                      {profesor.clases?.length ? (
                        profesor.clases.map((clase) => (
                          <span
                            key={clase.id}
                            className="bg-blue-50 text-blue-700 rounded-lg px-2 py-1 text-xs"
                          >
                            {clase.nombre}
                          </span>
                        ))
                      ) : (
                        <span>Sin clase asignada</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4 grid grid-cols-2 gap-2">
                  <button
                    disabled={guardando}
                    onClick={() => abrirEditar(profesor)}
                    className="bg-blue-50 text-blue-700 rounded-lg p-2 text-sm flex items-center justify-center gap-2"
                  >
                    <Pencil size={15} />
                    Editar
                  </button>

                  <button
                    disabled={guardando}
                    onClick={() => abrirPassword(profesor)}
                    className="bg-slate-100 text-slate-700 rounded-lg p-2 text-sm flex items-center justify-center gap-2"
                  >
                    <KeyRound size={15} />
                    Contraseña
                  </button>

                  <button
                    disabled={guardando}
                    onClick={() => cambiarEstado(profesor)}
                    className="bg-amber-50 text-amber-700 rounded-lg p-2 text-sm flex items-center justify-center gap-2"
                  >
                    <Power size={15} />
                    {profesor.activo ? "Desactivar" : "Activar"}
                  </button>

                  <button
                    disabled={guardando}
                    onClick={() => eliminarProfesor(profesor)}
                    className="bg-red-50 text-red-700 rounded-lg p-2 text-sm flex items-center justify-center gap-2"
                  >
                    <Trash2 size={15} />
                    Eliminar
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={guardar}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal"
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-5"
          >
            <div className="flex justify-between items-center gap-3">
              <h2 id="titulo-modal" className="text-xl font-bold">
                {modal === "crear"
                  ? "Nuevo profesor"
                  : modal === "editar"
                  ? "Editar profesor"
                  : "Restablecer contraseña"}
              </h2>

              <button
                type="button"
                aria-label="Cerrar"
                disabled={guardando}
                onClick={cerrarModal}
                className="text-slate-500"
              >
                <X size={24} />
              </button>
            </div>

            {modal !== "password" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="text-sm font-medium">
                    Nombre *
                    <input
                      required
                      className={`${inputClass} mt-1`}
                      value={formulario.nombre}
                      onChange={(e) => setFormulario({
                        ...formulario,
                        nombre: e.target.value,
                      })}
                    />
                  </label>

                  <label className="text-sm font-medium">
                    Apellido
                    <input
                      className={`${inputClass} mt-1`}
                      value={formulario.apellido}
                      onChange={(e) => setFormulario({
                        ...formulario,
                        apellido: e.target.value,
                      })}
                    />
                  </label>
                </div>

                <label className="block text-sm font-medium">
                  Usuario o correo electrónico *

                  <div className="relative mt-1">

                    <input
                      type="text"
                      inputMode="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      required
                      maxLength={254}
                      placeholder="usuario"
                      className={`${inputClass} ${
                        formulario.email.includes("@") ? "" : "pr-24"
                      }`}
                      value={formulario.email}
                      onChange={(e) => setFormulario({
                        ...formulario,
                        email: e.target.value,
                      })}
                    />

                    {!formulario.email.includes("@") && (
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                        @ecv.com
                      </span>
                    )}

                  </div>

                  <span className="mt-1 block text-xs font-normal text-slate-500">
                    Podés ingresar un usuario o un correo completo.
                  </span>

                </label>

                <label className="block text-sm font-medium">
                  Teléfono
                  <input
                    type="tel"
                    className={`${inputClass} mt-1`}
                    value={formulario.telefono}
                    onChange={(e) => setFormulario({
                      ...formulario,
                      telefono: e.target.value,
                    })}
                  />
                </label>

                <fieldset className="space-y-3">
                  <legend className="text-sm font-semibold">
                    Clases asignadas
                  </legend>

                  <p className="text-xs text-slate-500">
                    Podés seleccionar una o varias clases.
                  </p>

                  <div className="border border-slate-200 rounded-xl p-3 max-h-48 overflow-y-auto space-y-2">
                    {cargandoClases ? (
                      <p className="text-sm text-slate-500">
                        Cargando clases...
                      </p>
                    ) : errorClases ? (
                      <button
                        type="button"
                        onClick={cargarClases}
                        className="text-red-600 text-sm underline"
                      >
                        Error al cargar. Reintentar
                      </button>
                    ) : clasesFormulario.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        Todavía no hay clases disponibles.
                      </p>
                    ) : (
                      clasesFormulario.map((clase) => (
                        <label
                          key={clase.id}
                          className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={formulario.clase_ids.includes(clase.id)}
                            disabled={
                              guardando ||
                              (
                                clase.activo === false &&
                                !formulario.clase_ids.includes(clase.id)
                              )
                            }
                            onChange={() => seleccionarClase(clase.id)}
                            className="w-4 h-4 accent-blue-700"
                          />

                          <span className="text-sm">
                            {clase.nombre}
                            {clase.activo === false ? " (Inactiva)" : ""}
                          </span>
                        </label>
                      ))
                    )}
                  </div>

                  <p className="text-xs text-blue-700 font-medium">
                    {formulario.clase_ids.length} clases seleccionadas
                  </p>
                </fieldset>
              </>
            )}

            {modal === "password" && (
              <p className="text-sm text-slate-600">
                Nueva contraseña para {seleccionado?.nombre}.
              </p>
            )}

            {modal !== "editar" && (
              <div className="space-y-4">

                <label className="block text-sm font-medium">
                  Contraseña *

                  <div className="relative mt-1">

                    <input
                      type={mostrarPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="Mínimo 8 caracteres"
                      className={`${inputClass} pr-12`}
                      value={formulario.password}
                      onChange={(e) => setFormulario({
                        ...formulario,
                        password: e.target.value,
                      })}
                    />

                    <button
                      type="button"
                      aria-label={
                        mostrarPassword
                          ? "Ocultar contraseñas"
                          : "Mostrar contraseñas"
                      }
                      aria-pressed={mostrarPassword}
                      onClick={() => setMostrarPassword(!mostrarPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                    >
                      {mostrarPassword
                        ? <EyeOff size={20} />
                        : <Eye size={20} />}
                    </button>

                  </div>

                </label>

                <label className="block text-sm font-medium">
                  Confirmar contraseña *

                  <input
                    type={mostrarPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="Volvé a ingresar la contraseña"
                    className={`${inputClass} mt-1`}
                    value={formulario.confirmarPassword}
                    onChange={(e) => setFormulario({
                      ...formulario,
                      confirmarPassword: e.target.value,
                    })}
                  />

                </label>

                {formulario.confirmarPassword && (
                  <p className={`text-xs font-medium ${
                    formulario.password === formulario.confirmarPassword
                      ? "text-green-700"
                      : "text-red-600"
                  }`}>
                    {formulario.password === formulario.confirmarPassword
                      ? "Las contraseñas coinciden"
                      : "Las contraseñas no coinciden"}
                  </p>
                )}

              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                disabled={guardando}
                onClick={cerrarModal}
                className="px-5 py-3 bg-slate-100 rounded-xl text-slate-700"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={
                  guardando ||
                  (
                    modal !== "password" &&
                    (cargandoClases || !!errorClases)
                  )
                }
                className="px-5 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-xl disabled:opacity-50"
              >
                {guardando ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
