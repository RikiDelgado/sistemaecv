// frontend/app/ministerio-infantil/ecv/dashboard/asistencias/page.tsx
"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";

import {
  ArrowLeft,
  ClipboardCheck,
  CalendarDays,
  Search,
  Plus,
  Pencil,
  Trash2,
  BookOpen,
} from "lucide-react";

import AsistenciaModal from "./components/AsistenciaModal";
import BuscarAlumno from "./components/BuscarAlumno";
import ClaseCard from "./components/ClaseCard";

const BASE = "/ministerio-infantil/ecv";
const API = `${BASE}/admin/asistencias`;

type Clase = {
  id: number;
  nombre: string;
  activo?: boolean;
  capacidad_maxima?: number;
  cantidad_alumnos?: number;
};

type Dia = {
  id: number;
  titulo: string;
  fecha: string;
  clase_id: number;
  clase_nombre: string;
  presentes: number;
  tardes: number;
  ausentes: number;
};

function fechaLocal() {
  const hoy = new Date();

  return [
    hoy.getFullYear(),
    String(hoy.getMonth() + 1).padStart(2, "0"),
    String(hoy.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatFecha(fecha: string) {
  return fecha.split("T")[0].split("-").reverse().join("/");
}

export default function AsistenciasPage() {
  const usuario = useAuth();
  const rol = usuario?.rol;

  const administrador =
    rol === "admin" || rol === "superadmin";

  const [clases, setClases] = useState<Clase[]>([]);
  const [dias, setDias] = useState<Dia[]>([]);
  const [claseSeleccionada, setClaseSeleccionada] =
    useState<Clase | null>(null);

  const [diaSeleccionado, setDiaSeleccionado] =
    useState<Dia | null>(null);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const [eliminando, setEliminando] = useState<number | null>(null);
  const [vista, setVista] = useState<"lista" | "buscar">("lista");

  const cargarDias = useCallback(async () => {
    try {
      const data = await apiFetch(`${API}/dias`);
      setDias(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al cargar asistencias"
      );
    }
  }, []);

  const cargarDatos = useCallback(async () => {
    if (!rol) return;

    setCargando(true);
    setError("");

    try {
      const rutaClases =
        rol === "docente"
          ? `${BASE}/clases/docente/mis-clases`
          : `${BASE}/clases`;

      const [datosClases, datosDias] = await Promise.all([
        apiFetch(rutaClases),
        apiFetch(`${API}/dias`),
      ]);

      setClases(datosClases);
      setDias(datosDias);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al cargar datos"
      );
    } finally {
      setCargando(false);
    }
  }, [rol]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const metricas = useMemo(() => {
    const hoy = fechaLocal();

    return {
      total: dias.length,
      clases: clases.length,
      esteMes: dias.filter(
        (d) => d.fecha.startsWith(hoy.slice(0, 7))
      ).length,
      hoy: dias.filter(
        (d) => d.fecha.split("T")[0] === hoy
      ).length,
    };
  }, [dias, clases]);

  function abrirModal(dia: Dia | null = null) {
    setDiaSeleccionado(dia);
    setModalAbierto(true);
  }

  async function eliminarDia(dia: Dia) {
    if (!administrador || eliminando !== null) return;

    if (!window.confirm(
      "¿Eliminar esta asistencia y todos sus registros? Esta acción no se puede deshacer."
    )) return;

    setEliminando(dia.id);
    setError("");

    try {
      await apiFetch(`${API}/dias/${dia.id}`, {
        method: "DELETE",
      });

      await cargarDias();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al eliminar"
      );
    } finally {
      setEliminando(null);
    }
  }

  if (!usuario) return null;

  if (!administrador && rol !== "docente") {
    return (
      <main className="p-6">
        <p>No tenés permisos para acceder a este módulo.</p>
        <Link href={`${BASE}/dashboard`}>Volver al panel</Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-800">
      <header className="bg-[#142b48] text-white">
        <div className="max-w-7xl mx-auto px-5 py-5 flex items-center gap-4">
          <Link
            href={`${BASE}/dashboard`}
            aria-label="Volver al panel"
            className="bg-white/10 p-3 rounded-xl"
          >
            <ArrowLeft size={21} />
          </Link>

          <div>
            <h1 className="text-xl font-bold">
              Gestión de asistencias
            </h1>
            <p className="text-sm text-blue-200">
              Ministerio Infantil | ECV
            </p>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: "Registros", value: metricas.total },
            { label: "Este mes", value: metricas.esteMes },
            { label: "Clases", value: metricas.clases },
            { label: "Hoy", value: metricas.hoy },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"
            >
              <p className="text-sm text-slate-500">{item.label}</p>
              <p className="text-3xl font-bold text-[#142b48] mt-2">
                {item.value}
              </p>
            </div>
          ))}
        </section>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => {
              setVista("lista");
              setClaseSeleccionada(null);
            }}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl font-medium ${
              vista === "lista"
                ? "bg-[#142b48] text-white"
                : "bg-white text-slate-700"
            }`}
          >
            <ClipboardCheck size={18} />
            Asistencias
          </button>

          <button
            onClick={() => setVista("buscar")}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl font-medium ${
              vista === "buscar"
                ? "bg-[#142b48] text-white"
                : "bg-white text-slate-700"
            }`}
          >
            <Search size={18} />
            Buscar estudiante
          </button>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 border border-red-200 p-4 rounded-xl">
            {error}
            <button
              onClick={cargarDatos}
              className="block underline mt-2"
            >
              Reintentar
            </button>
          </div>
        )}

        {cargando && (
          <p className="text-center text-slate-500 py-10">
            Cargando información...
          </p>
        )}

        {!cargando && vista === "buscar" && (
          <BuscarAlumno />
        )}

        {!cargando && vista === "lista" && !claseSeleccionada && (
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <BookOpen size={20} />
              {administrador ? "Clases disponibles" : "Mis clases"}
            </h2>

            {clases.length === 0 && (
              <p className="bg-white rounded-xl p-6 text-slate-500">
                No hay clases disponibles.
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {clases.map((clase) => (
                <ClaseCard
                  key={clase.id}
                  clase={clase}
                  onClick={setClaseSeleccionada}
                />
              ))}
            </div>
          </section>
        )}

        {!cargando && vista === "lista" && claseSeleccionada && (
          <section className="space-y-4">
            <button
              onClick={() => setClaseSeleccionada(null)}
              className="flex items-center gap-2 text-blue-700 font-medium"
            >
              <ArrowLeft size={17} />
              Volver a clases
            </button>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold">
                {claseSeleccionada.nombre}
              </h2>

              {claseSeleccionada.activo !== false && (
                <button
                  onClick={() => abrirModal()}
                  className="flex items-center gap-2 bg-blue-700 text-white px-4 py-3 rounded-xl"
                >
                  <Plus size={18} />
                  Nueva asistencia
                </button>
              )}
            </div>

            {dias.filter(
              (d) => d.clase_id === claseSeleccionada.id
            ).length === 0 && (
              <p className="bg-white p-6 rounded-xl text-slate-500">
                Todavía no hay asistencias registradas.
              </p>
            )}

            {dias
              .filter((d) => d.clase_id === claseSeleccionada.id)
              .map((dia) => (
                <article
                  key={dia.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="flex items-center gap-2 font-bold">
                      <CalendarDays size={19} />
                      {formatFecha(dia.fecha)}
                    </h3>

                    <p className="text-sm text-slate-500 mt-1">
                      {dia.titulo}
                    </p>

                    <div className="flex flex-wrap gap-3 mt-3 text-xs font-semibold">
                      <span className="bg-emerald-50 text-emerald-700 p-2 rounded-lg">
                        Presentes: {dia.presentes}
                      </span>
                      <span className="bg-amber-50 text-amber-700 p-2 rounded-lg">
                        Tardes: {dia.tardes}
                      </span>
                      <span className="bg-red-50 text-red-700 p-2 rounded-lg">
                        Ausentes: {dia.ausentes}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => abrirModal(dia)}
                      className="flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2 rounded-xl"
                    >
                      <Pencil size={16} />
                      Editar
                    </button>

                    {administrador && (
                      <button
                        disabled={eliminando !== null}
                        onClick={() => eliminarDia(dia)}
                        className="flex items-center gap-2 bg-red-50 text-red-700 px-4 py-2 rounded-xl disabled:opacity-50"
                      >
                        <Trash2 size={16} />
                        {eliminando === dia.id
                          ? "Eliminando..."
                          : "Eliminar"}
                      </button>
                    )}
                  </div>
                </article>
              ))}
          </section>
        )}
      </div>

      <AsistenciaModal
        abierto={modalAbierto}
        clase={claseSeleccionada}
        dia={diaSeleccionado}
        onCerrar={() => {
          setModalAbierto(false);
          setDiaSeleccionado(null);
        }}
        onGuardado={cargarDias}
      />
    </main>
  );
}