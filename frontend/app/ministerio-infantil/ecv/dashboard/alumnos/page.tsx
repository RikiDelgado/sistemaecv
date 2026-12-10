// frontend/app/dashboard/alumnos/page.tsx
"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";
import toast, { Toaster } from "react-hot-toast";

import {
  ArrowLeft,
  Users,
  UserPlus,
  UserMinus,
  BookOpen,
  Search,
  Pencil,
  Trash2,
  LoaderCircle,
  Phone,
  Shirt,
} from "lucide-react";

import AlumnoModal from "./components/AlumnoModal";
import ConfirmDelete from "./components/ConfirmDelete";

const BASE = "/ministerio-infantil/ecv";
const API = `${BASE}/alumnos`;

interface Clase {
  id: number;
  nombre: string;
  activo: boolean;
  capacidad_maxima: number;
  cantidad_alumnos?: number;
}

interface Alumno {
  id: number;
  nombre: string;
  apellido: string;
  dni?: string;
  fecha_nacimiento?: string;
  genero?: string;
  direccion?: string;
  tutor_nombre?: string;
  tutor_apellido?: string;
  tutor_telefono?: string;
  talle_remera?: string;
  clase_id: number | null;
  clase_nombre?: string | null;
  alergia_medicamento?: boolean;
  alergia_medicamento_detalle?: string;
  alergia_alimento?: boolean;
  alergia_alimento_detalle?: string;
}

function calcularEdad(fecha?: string) {
  if (!fecha) return null;

  const nacimiento = new Date(
    `${fecha.split("T")[0]}T00:00:00`
  );

  if (Number.isNaN(nacimiento.getTime())) return null;

  const hoy = new Date();

  let edad = hoy.getFullYear() - nacimiento.getFullYear();

  const mes = hoy.getMonth() - nacimiento.getMonth();

  if (
    mes < 0 ||
    (mes === 0 && hoy.getDate() < nacimiento.getDate())
  ) {
    edad--;
  }

  return edad;
}

export default function AlumnosPage() {
  const usuario = useAuth();

  const [alumnos, setAlumnos] = useState<Alumno[]>([]);
  const [clases, setClases] = useState<Clase[]>([]);

  const [busqueda, setBusqueda] = useState("");
  const [filtroClase, setFiltroClase] = useState("todas");

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const [modalAbierto, setModalAbierto] = useState(false);
  const [editarAlumno, setEditarAlumno] =
    useState<Alumno | null>(null);

  const [eliminarAlumno, setEliminarAlumno] =
    useState<Alumno | null>(null);

  const administrador =
    usuario?.rol === "admin" ||
    usuario?.rol === "superadmin";

  const docente = usuario?.rol === "docente";

  const autorizado = administrador || docente;

  const cargarAlumnos = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      const data = await apiFetch(API);

      if (!Array.isArray(data)) {
        throw new Error("Respuesta inesperada del servidor");
      }

      setAlumnos(data);

      if (administrador) {
        const clasesData = await apiFetch(`${BASE}/clases`);

        if (!Array.isArray(clasesData)) {
          throw new Error("No se pudieron cargar las clases");
        }

        setClases(clasesData);
      } else {
        setClases([]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al cargar estudiantes"
      );
    } finally {
      setCargando(false);
    }
  }, [administrador]);

  useEffect(() => {
    if (autorizado) cargarAlumnos();
  }, [autorizado, cargarAlumnos]);

  const opcionesClases = useMemo(() => {
    if (administrador) return clases;

    const mapa = new Map<number, Clase>();

    alumnos.forEach((a) => {
      if (a.clase_id !== null) {
        mapa.set(a.clase_id, {
          id: a.clase_id,
          nombre: a.clase_nombre || "Clase",
          activo: true,
          capacidad_maxima: 0,
        });
      }
    });

    return Array.from(mapa.values());
  }, [administrador, clases, alumnos]);

  const alumnosFiltrados = useMemo(() => {
    return alumnos.filter((a) => {
      const texto = `${a.nombre} ${a.apellido} ${a.dni || ""}`;

      const coincideBusqueda = texto
        .toLowerCase()
        .includes(busqueda.trim().toLowerCase());

      const coincideClase =
        filtroClase === "todas" ||
        (filtroClase === "sin" && a.clase_id === null) ||
        a.clase_id === Number(filtroClase);

      return coincideBusqueda && coincideClase;
    });
  }, [alumnos, busqueda, filtroClase]);

  async function confirmarEliminar() {
    if (!administrador || !eliminarAlumno || guardando) return;

    setGuardando(true);

    try {
      await apiFetch(`${API}/${eliminarAlumno.id}`, {
        method: "DELETE",
      });

      toast.success("Estudiante eliminado");

      setEliminarAlumno(null);

      await cargarAlumnos();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Error al eliminar"
      );
    } finally {
      setGuardando(false);
    }
  }

  if (!usuario) return null;

  if (!autorizado) {
    return (
      <main className="p-8 text-center">
        <h1 className="text-xl font-bold">
          Acceso restringido
        </h1>

        <Link
          href={`${BASE}/dashboard`}
          className="text-blue-700"
        >
          Volver al panel
        </Link>
      </main>
    );
  }

  const asignados = alumnos.filter(
    (a) => a.clase_id !== null
  ).length;

  const metricas = [
    {
      titulo: "Total estudiantes",
      valor: alumnos.length,
      icono: Users,
      color: "bg-blue-100 text-blue-700",
    },
    {
      titulo: "Con clase asignada",
      valor: asignados,
      icono: BookOpen,
      color: "bg-emerald-100 text-emerald-700",
    },
    {
      titulo: "Sin clase asignada",
      valor: alumnos.length - asignados,
      icono: UserMinus,
      color: "bg-amber-100 text-amber-700",
    },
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
          href={`${BASE}/dashboard`}
          className="inline-flex items-center gap-2 text-blue-700 text-sm font-medium"
        >
          <ArrowLeft size={18} />
          Volver al panel principal
        </Link>

        <section className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">

          <div>
            <h2 className="text-3xl font-bold">
              {docente ? "Mis estudiantes" : "Estudiantes"}
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              {docente
                ? "Estudiantes de tus clases asignadas"
                : "Gestión de inscripciones y estudiantes"}
            </p>
          </div>

          {administrador && (
            <button
              disabled={cargando || !!error}
              onClick={() => {
                setEditarAlumno(null);
                setModalAbierto(true);
              }}
              className="bg-blue-700 text-white rounded-xl px-5 py-3 flex justify-center items-center gap-2 disabled:opacity-50"
            >
              <UserPlus size={20} />
              Nuevo estudiante
            </button>
          )}
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">

          {metricas.map((m) => {
            const Icono = m.icono;

            return (
              <article
                key={m.titulo}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3"
              >
                <div className={`p-3 rounded-xl ${m.color}`}>
                  <Icono size={24} />
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    {m.titulo}
                  </p>

                  <p className="text-2xl font-bold">
                    {cargando || error ? "-" : m.valor}
                  </p>
                </div>
              </article>
            );
          })}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3">

          <div className="relative flex-1">
            <Search
              size={19}
              className="absolute left-3 top-3.5 text-slate-400"
            />

            <input
              aria-label="Buscar estudiante"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={
                administrador
                  ? "Buscar por nombre, apellido o DNI..."
                  : "Buscar estudiante..."
              }
              className="w-full rounded-xl border border-slate-300 p-3 pl-10 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            aria-label="Filtrar por clase"
            value={filtroClase}
            onChange={(e) => setFiltroClase(e.target.value)}
            className="rounded-xl border border-slate-300 p-3 bg-white"
          >
            <option value="todas">Todas las clases</option>

            {administrador && (
              <option value="sin">Sin clase asignada</option>
            )}

            {opcionesClases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </section>

        {cargando ? (
          <div className="flex items-center justify-center gap-2 py-12">
            <LoaderCircle className="animate-spin" />
            Cargando estudiantes...
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-red-700">
            <p>{error}</p>

            <button
              onClick={cargarAlumnos}
              className="underline mt-2"
            >
              Reintentar
            </button>
          </div>
        ) : (
          <section className="space-y-3">

            <p className="text-sm text-slate-500">
              {alumnosFiltrados.length} estudiantes encontrados
            </p>

            {!alumnosFiltrados.length && (
              <div className="bg-white rounded-2xl p-10 text-center text-slate-500">
                No hay estudiantes para mostrar.
              </div>
            )}

            {alumnosFiltrados.map((alumno) => {
              const edad = calcularEdad(alumno.fecha_nacimiento);

              return (
                <article
                  key={alumno.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >

                  <div className="flex items-center gap-4">

                    <div className="w-14 h-14 shrink-0 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
                      {alumno.nombre[0]}
                      {alumno.apellido[0]}
                    </div>

                    <div>
                      <h3 className="font-bold text-lg">
                        {alumno.nombre} {alumno.apellido}
                      </h3>

                      {administrador && (
                        <p className="text-sm text-slate-500">
                          DNI: {alumno.dni || "Sin registrar"}
                          {edad !== null && ` · ${edad} años`}
                        </p>
                      )}

                      <span className={`inline-block mt-1 text-xs rounded-lg px-2 py-1 ${
                        alumno.clase_id
                          ? "bg-blue-100 text-blue-700"
                          : "bg-amber-100 text-amber-700"
                      }`}>
                        {alumno.clase_nombre || "Sin clase asignada"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm">

                    {administrador && (
                      <>
                        <p className="text-slate-600">
                          Tutor: {alumno.tutor_nombre || ""}{" "}
                          {alumno.tutor_apellido || ""}
                        </p>

                        {alumno.tutor_telefono && (
                          <p className="flex items-center gap-2 text-slate-500">
                            <Phone size={15} />
                            {alumno.tutor_telefono}
                          </p>
                        )}
                      </>
                    )}

                    {alumno.talle_remera && (
                      <p className="flex items-center gap-2 text-slate-500">
                        <Shirt size={15} />
                        Talle: {alumno.talle_remera}
                      </p>
                    )}
                  </div>

                  {administrador && (
                    <div className="flex gap-2">

                      <button
                        disabled={guardando}
                        onClick={() => {
                          setEditarAlumno(alumno);
                          setModalAbierto(true);
                        }}
                        className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg flex items-center gap-2 text-sm"
                      >
                        <Pencil size={16} />
                        Editar
                      </button>

                      <button
                        disabled={guardando}
                        onClick={() => setEliminarAlumno(alumno)}
                        className="bg-red-50 text-red-700 px-4 py-2 rounded-lg flex items-center gap-2 text-sm"
                      >
                        <Trash2 size={16} />
                        Eliminar
                      </button>

                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </div>

      {administrador && (
        <>
          <AlumnoModal
            abierto={modalAbierto}
            alumno={editarAlumno}
            clases={clases}
            onCerrar={() => setModalAbierto(false)}
            onGuardado={cargarAlumnos}
          />

          <ConfirmDelete
            abierto={!!eliminarAlumno}
            nombre={
              eliminarAlumno
                ? `${eliminarAlumno.nombre} ${eliminarAlumno.apellido}`
                : ""
            }
            guardando={guardando}
            onCancelar={() => setEliminarAlumno(null)}
            onConfirmar={confirmarEliminar}
          />
        </>
      )}
    </main>
  );
}