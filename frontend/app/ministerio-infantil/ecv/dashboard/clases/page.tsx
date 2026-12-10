// frontend/app/ministerio-infantil/ecv/dashboard/clases/page.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";
import toast, { Toaster } from "react-hot-toast";

import {
  ArrowLeft,
  BookOpen,
  Users,
  UserMinus,
  ClipboardList,
  Plus,
  Pencil,
  Trash2,
  Search,
  Power,
  X,
  LoaderCircle,
} from "lucide-react";

const BASE = "/ministerio-infantil/ecv";
const API = `${BASE}/clases`;

interface Profesor {
  id: number;
  nombre: string;
  apellido?: string | null;
  activo: boolean;
}

interface Clase {
  id: number;
  nombre: string;
  capacidad_maxima: number;
  activo: boolean;
  profesores: Profesor[];
}

interface Alumno {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  clase_id: number | null;
}

const formularioInicial = {
  nombre: "",
  capacidad_maxima: 30,
  profesor_ids: [] as number[],
};

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-3 outline-none focus:ring-2 focus:ring-blue-500";

export default function ClasesPage() {
  const usuario = useAuth();

  const [clases, setClases] = useState<Clase[]>([]);
  const [alumnos, setAlumnos] = useState<Alumno[]>([]);
  const [profesores, setProfesores] = useState<Profesor[]>([]);

  const [vista, setVista] = useState<"clases" | "estudiantes">("clases");
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [claseSeleccionada, setClaseSeleccionada] = useState("todas");

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState<Clase | null>(null);
  const [formulario, setFormulario] = useState(formularioInicial);

  const autorizado =
    usuario?.rol === "admin" ||
    usuario?.rol === "superadmin";

  const cargarTodo = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      const [c, a, p] = await Promise.all([
        apiFetch(API),
        apiFetch(`${BASE}/alumnos`),
        apiFetch(`${BASE}/usuarios`),
      ]);

      if (
        !Array.isArray(c) ||
        !Array.isArray(a) ||
        !Array.isArray(p)
      ) {
        throw new Error("Respuesta inesperada del servidor");
      }

      setClases(c);
      setAlumnos(a);
      setProfesores(p);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al cargar los datos"
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (autorizado) cargarTodo();
  }, [autorizado, cargarTodo]);

  function abrirCrear() {
    setEditando(null);
    setFormulario({
      ...formularioInicial,
      profesor_ids: [],
    });
    setModal(true);
  }

  function abrirEditar(clase: Clase) {
    setEditando(clase);

    setFormulario({
      nombre: clase.nombre,
      capacidad_maxima: clase.capacidad_maxima,
      profesor_ids: (clase.profesores || []).map((p) => p.id),
    });

    setModal(true);
  }

  function seleccionarProfesor(id: number) {
    setFormulario((prev) => ({
      ...prev,
      profesor_ids: prev.profesor_ids.includes(id)
        ? prev.profesor_ids.filter((p) => p !== id)
        : [...prev.profesor_ids, id],
    }));
  }

  function cerrarModal() {
    if (guardando) return;
    setModal(false);
    setEditando(null);
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();

    if (guardando) return;

    if (!formulario.nombre.trim()) {
      toast.error("Ingresá el nombre de la clase");
      return;
    }

    if (
      !Number.isSafeInteger(formulario.capacidad_maxima) ||
      formulario.capacidad_maxima < 1
    ) {
      toast.error("Ingresá una capacidad válida");
      return;
    }

    setGuardando(true);

    try {
      await apiFetch(
        editando ? `${API}/${editando.id}` : API,
        {
          method: editando ? "PUT" : "POST",
          body: JSON.stringify({
            ...formulario,
            nombre: formulario.nombre.trim(),
          }),
        }
      );

      toast.success(
        editando ? "Clase actualizada" : "Clase creada"
      );

      setModal(false);
      setEditando(null);

      await cargarTodo();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Error al guardar"
      );
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(clase: Clase) {
    if (guardando) return;

    if (!confirm(
      `¿Querés eliminar la clase "${clase.nombre}"? ` +
      "Los estudiantes no serán eliminados, pero quedarán sin clase."
    )) return;

    setGuardando(true);

    try {
      await apiFetch(`${API}/${clase.id}`, {
        method: "DELETE",
      });

      toast.success("Clase eliminada");

      setClaseSeleccionada("todas");
      await cargarTodo();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al eliminar"
      );
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(clase: Clase) {
    if (guardando) return;

    const accion = clase.activo ? "desactivar" : "activar";

    if (!confirm(`¿Querés ${accion} la clase ${clase.nombre}?`)) {
      return;
    }

    setGuardando(true);

    try {
      await apiFetch(`${API}/${clase.id}/toggle`, {
        method: "PUT",
      });

      toast.success("Estado actualizado");
      await cargarTodo();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al cambiar estado"
      );
    } finally {
      setGuardando(false);
    }
  }

  async function moverAlumno(
    alumno: Alumno,
    nuevaClase: string
  ) {
    if (guardando) return;

    const destino = clases.find(
      (c) => c.id === Number(nuevaClase)
    );

    if (destino && destino.id !== alumno.clase_id) {
      const cantidad = alumnos.filter(
        (a) => a.clase_id === destino.id
      ).length;

      if (cantidad >= destino.capacidad_maxima) {
        toast.error("La clase alcanzó su capacidad máxima");
        return;
      }
    }

    setGuardando(true);

    try {
      await apiFetch(`${BASE}/alumnos/${alumno.id}/clase`, {
        method: "PUT",
        body: JSON.stringify({
          clase_id: nuevaClase ? Number(nuevaClase) : null,
        }),
      });

      toast.success("Asignación actualizada");
      await cargarTodo();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error al mover estudiante"
      );
    } finally {
      setGuardando(false);
    }
  }

  if (!usuario) return null;

  if (!autorizado) {
    return (
      <main className="p-8 text-center">
        <h1 className="text-xl font-bold">Acceso restringido</h1>
        <Link href={`${BASE}/dashboard`} className="text-blue-700">
          Volver al panel
        </Link>
      </main>
    );
  }

  const sinClase = alumnos.filter((a) => !a.clase_id).length;

  const clasesLlenas = clases.filter((c) =>
    alumnos.filter((a) => a.clase_id === c.id).length >=
    c.capacidad_maxima
  ).length;

  const metricas = [
    {
      titulo: "Total clases",
      valor: clases.length,
      icono: BookOpen,
      color: "bg-blue-100 text-blue-700",
    },
    {
      titulo: "Estudiantes",
      valor: alumnos.length,
      icono: Users,
      color: "bg-emerald-100 text-emerald-700",
    },
    {
      titulo: "Sin clase",
      valor: sinClase,
      icono: UserMinus,
      color: "bg-amber-100 text-amber-700",
    },
    {
      titulo: "Clases llenas",
      valor: clasesLlenas,
      icono: ClipboardList,
      color: "bg-violet-100 text-violet-700",
    },
  ];

  const clasesFiltradas = clases.filter((c) => {
    const coincide = c.nombre.toLowerCase().includes(
      busqueda.trim().toLowerCase()
    );

    const estado =
      filtro === "todos" ||
      (filtro === "activas" && c.activo) ||
      (filtro === "inactivas" && !c.activo);

    return coincide && estado;
  });

  const alumnosFiltrados = alumnos.filter((a) => {
    const coincideClase =
      claseSeleccionada === "todas" ||
      (claseSeleccionada === "sin" && !a.clase_id) ||
      a.clase_id === Number(claseSeleccionada);

    const texto = `${a.nombre} ${a.apellido} ${a.dni || ""}`;

    return coincideClase &&
      texto.toLowerCase().includes(busqueda.trim().toLowerCase());
  });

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
          href={`${BASE}/dashboard`}
          className="inline-flex items-center gap-2 text-blue-700 text-sm font-medium"
        >
          <ArrowLeft size={18} />
          Volver al panel principal
        </Link>

        <section className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <h2 className="text-3xl font-bold">Clases</h2>
            <p className="text-sm text-slate-500 mt-1">
              Organización de clases y estudiantes
            </p>
          </div>

          <button
            onClick={abrirCrear}
            disabled={guardando || cargando || !!error}
            className="bg-blue-700 text-white rounded-xl px-5 py-3 flex justify-center items-center gap-2 disabled:opacity-50"
          >
            <Plus size={20} />
            Nueva clase
          </button>
        </section>

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {metricas.map((m) => {
            const Icono = m.icono;

            return (
              <article
                key={m.titulo}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center gap-3"
              >
                <div className={`w-fit p-3 rounded-xl ${m.color}`}>
                  <Icono size={23} />
                </div>
                <div>
                  <p className="text-xs text-slate-500">{m.titulo}</p>
                  <p className="text-2xl font-bold">
                    {cargando || error ? "-" : m.valor}
                  </p>
                </div>
              </article>
            );
          })}
        </section>

        <div className="bg-white rounded-xl border border-slate-200 p-2 grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              setVista("clases");
              setBusqueda("");
            }}
            className={`p-3 rounded-lg text-sm font-medium ${
              vista === "clases"
                ? "bg-blue-700 text-white"
                : "text-slate-600"
            }`}
          >
            Clases
          </button>

          <button
            onClick={() => {
              setVista("estudiantes");
              setBusqueda("");
            }}
            className={`p-3 rounded-lg text-sm font-medium ${
              vista === "estudiantes"
                ? "bg-blue-700 text-white"
                : "text-slate-600"
            }`}
          >
            Estudiantes por clase
          </button>
        </div>

        <section className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={19}
              className="absolute left-3 top-3.5 text-slate-400"
            />

            <input
              aria-label="Buscar"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={
                vista === "clases"
                  ? "Buscar clase..."
                  : "Buscar estudiante..."
              }
              className={`${inputClass} pl-10`}
            />
          </div>

          {vista === "clases" ? (
            <select
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              className="rounded-xl border border-slate-300 p-3 bg-white"
            >
              <option value="todos">Todas las clases</option>
              <option value="activas">Activas</option>
              <option value="inactivas">Inactivas</option>
            </select>
          ) : (
            <select
              value={claseSeleccionada}
              onChange={(e) => setClaseSeleccionada(e.target.value)}
              className="rounded-xl border border-slate-300 p-3 bg-white"
            >
              <option value="todas">Todos los estudiantes</option>
              <option value="sin">Sin clase asignada</option>

              {clases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          )}
        </section>

        {cargando ? (
          <div className="flex items-center justify-center gap-2 py-12">
            <LoaderCircle className="animate-spin" />
            Cargando datos...
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-red-700">
            <p>{error}</p>
            <button onClick={cargarTodo} className="underline mt-2">
              Reintentar
            </button>
          </div>
        ) : vista === "clases" ? (
          <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

            {!clasesFiltradas.length && (
              <p className="text-slate-500 p-6">
                No hay clases para mostrar.
              </p>
            )}

            {clasesFiltradas.map((clase) => {
              const cantidad = alumnos.filter(
                (a) => a.clase_id === clase.id
              ).length;

              const porcentaje = clase.capacidad_maxima > 0
                ? Math.round(
                    cantidad / clase.capacidad_maxima * 100
                  )
                : 0;

              return (
                <article
                  key={clase.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-100 text-blue-700 rounded-xl p-3">
                      <BookOpen size={24} />
                    </div>

                    <div className="flex-1">
                      <h3 className="font-bold text-lg">
                        {clase.nombre}
                      </h3>

                      <span className={`text-xs px-2 py-1 rounded-full ${
                        clase.activo
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-200 text-slate-600"
                      }`}>
                        {clase.activo ? "Activa" : "Inactiva"}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-medium mb-2">
                      Equipo docente
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {clase.profesores?.length ? (
                        clase.profesores.map((p) => (
                          <span
                            key={p.id}
                            className="bg-blue-50 text-blue-700 text-xs rounded-lg px-3 py-2"
                          >
                            {p.nombre} {p.apellido || ""}
                            {!p.activo ? " (Inactivo)" : ""}
                          </span>
                        ))
                      ) : (
                        <p className="text-sm text-slate-400">
                          Sin profesores asignados
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Estudiantes</span>
                      <strong>
                        {cantidad} / {clase.capacidad_maxima}
                      </strong>
                    </div>

                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          porcentaje >= 100
                            ? "bg-red-500"
                            : "bg-blue-600"
                        }`}
                        style={{
                          width: `${Math.min(porcentaje, 100)}%`,
                        }}
                      />
                    </div>

                    <p className="text-xs text-slate-500">
                      {porcentaje}% de ocupación
                    </p>
                  </div>

                  <div className="border-t pt-4 grid grid-cols-2 gap-2">
                    <button
                      disabled={guardando}
                      onClick={() => abrirEditar(clase)}
                      className="bg-blue-50 text-blue-700 p-2 rounded-lg flex justify-center items-center gap-2 text-sm"
                    >
                      <Pencil size={15} />
                      Editar
                    </button>

                    <button
                      disabled={guardando}
                      onClick={() => {
                        setVista("estudiantes");
                        setBusqueda("");
                        setClaseSeleccionada(String(clase.id));
                      }}
                      className="bg-slate-100 text-slate-700 p-2 rounded-lg flex justify-center items-center gap-2 text-sm"
                    >
                      <Users size={15} />
                      Estudiantes
                    </button>

                    <button
                      disabled={guardando}
                      onClick={() => cambiarEstado(clase)}
                      className="bg-amber-50 text-amber-700 p-2 rounded-lg flex justify-center items-center gap-2 text-sm"
                    >
                      <Power size={15} />
                      {clase.activo ? "Desactivar" : "Activar"}
                    </button>

                    <button
                      disabled={guardando}
                      onClick={() => eliminar(clase)}
                      className="bg-red-50 text-red-700 p-2 rounded-lg flex justify-center items-center gap-2 text-sm"
                    >
                      <Trash2 size={15} />
                      Eliminar
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h3 className="font-bold">
              {alumnosFiltrados.length} estudiantes
            </h3>

            {!alumnosFiltrados.length && (
              <p className="text-sm text-slate-500 py-6">
                No hay estudiantes para mostrar.
              </p>
            )}

            {alumnosFiltrados.map((alumno) => (
              <article
                key={alumno.id}
                className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold">
                    {alumno.nombre} {alumno.apellido}
                  </p>

                  <p className="text-sm text-slate-500">
                    DNI: {alumno.dni || "Sin registrar"}
                  </p>
                </div>

                <select
                  aria-label={`Clase de ${alumno.nombre}`}
                  value={alumno.clase_id ?? ""}
                  disabled={guardando}
                  onChange={(e) =>
                    moverAlumno(alumno, e.target.value)
                  }
                  className="rounded-xl border border-slate-300 p-3 bg-white"
                >
                  <option value="">Sin clase asignada</option>

                  {clases
                    .filter((c) =>
                      c.activo || c.id === alumno.clase_id
                    )
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                        {!c.activo ? " (Inactiva)" : ""}
                      </option>
                    ))}
                </select>
              </article>
            ))}
          </section>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex justify-center items-center p-4">
          <form
            onSubmit={guardar}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-clase"
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-5"
          >
            <div className="flex justify-between items-center">
              <h2 id="titulo-clase" className="text-xl font-bold">
                {editando ? "Editar clase" : "Nueva clase"}
              </h2>

              <button
                type="button"
                aria-label="Cerrar"
                onClick={cerrarModal}
                disabled={guardando}
              >
                <X size={24} />
              </button>
            </div>

            <label className="block text-sm font-medium">
              Nombre de la clase *
              <input
                required
                value={formulario.nombre}
                placeholder="Ejemplo: Exploradores"
                onChange={(e) => setFormulario({
                  ...formulario,
                  nombre: e.target.value,
                })}
                className={`${inputClass} mt-1`}
              />
            </label>

            <label className="block text-sm font-medium">
              Capacidad máxima *
              <input
                type="number"
                min={1}
                required
                value={formulario.capacidad_maxima}
                onChange={(e) => setFormulario({
                  ...formulario,
                  capacidad_maxima: Number(e.target.value),
                })}
                className={`${inputClass} mt-1`}
              />
            </label>

            <fieldset className="space-y-3">
              <legend className="font-semibold text-sm">
                Profesores asignados
              </legend>

              <p className="text-xs text-slate-500">
                Podés seleccionar uno o varios profesores.
              </p>

              <div className="border border-slate-200 rounded-xl p-3 max-h-56 overflow-y-auto space-y-2">

                {!profesores.length && (
                  <p className="text-sm text-slate-500">
                    No hay profesores registrados.
                  </p>
                )}

                {profesores.map((p) => (
                  <label
                    key={p.id}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={formulario.profesor_ids.includes(p.id)}
                      disabled={
                        guardando ||
                        (!p.activo &&
                          !formulario.profesor_ids.includes(p.id))
                      }
                      onChange={() => seleccionarProfesor(p.id)}
                      className="w-4 h-4 accent-blue-700"
                    />

                    <span className="text-sm">
                      {p.nombre} {p.apellido || ""}
                      {!p.activo ? " (Inactivo)" : ""}
                    </span>
                  </label>
                ))}
              </div>

              <p className="text-xs text-blue-700 font-medium">
                {formulario.profesor_ids.length} profesores seleccionados
              </p>
            </fieldset>

            <div className="border-t pt-4 flex flex-col-reverse sm:flex-row justify-end gap-3">
              <button
                type="button"
                onClick={cerrarModal}
                disabled={guardando}
                className="bg-slate-100 rounded-xl px-5 py-3"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={guardando}
                className="bg-blue-700 text-white rounded-xl px-5 py-3 disabled:opacity-50"
              >
                {guardando ? "Guardando..." : "Guardar clase"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

