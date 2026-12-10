// frontend/app/ministerio-infantil/ecv/dashboard/asistencias/components/BuscarAlumno.tsx
"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { Search, UserRound } from "lucide-react";

const API = "/ministerio-infantil/ecv/admin/asistencias";

type Alumno = {
  id: number;
  nombre: string;
  apellido: string;
  presentes: number;
  tardes: number;
  ausentes: number;
};

type Historial = {
  fecha: string;
  clase: string;
  estado: string;
};

export default function BuscarAlumno() {
  const [busqueda, setBusqueda] = useState("");
  const [alumnos, setAlumnos] = useState<Alumno[]>([]);
  const [seleccionado, setSeleccionado] =
    useState<Alumno | null>(null);
  const [historial, setHistorial] = useState<Historial[]>([]);
  const [cargando, setCargando] = useState(false);
  const [buscado, setBuscado] = useState(false);
  const [error, setError] = useState("");

  async function buscar() {
    if (busqueda.trim().length < 2 || cargando) return;

    setCargando(true);
    setError("");
    setSeleccionado(null);
    setHistorial([]);
    setAlumnos([]);

    try {
      const data = await apiFetch(
        `${API}/buscar-alumno?q=${encodeURIComponent(busqueda.trim())}`
      );

      setAlumnos(data);
      setBuscado(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al buscar"
      );
    } finally {
      setCargando(false);
    }
  }

  async function verHistorial(alumno: Alumno) {
    setSeleccionado(alumno);
    setHistorial([]);
    setCargando(true);
    setError("");

    try {
      const data = await apiFetch(
        `${API}/alumno/${alumno.id}`
      );

      setHistorial(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al obtener historial"
      );
    } finally {
      setCargando(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
      <h2 className="text-lg font-bold text-slate-800">
        Historial de estudiantes
      </h2>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          buscar();
        }}
        className="flex flex-col sm:flex-row gap-3"
      >
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Nombre o apellido..."
          className="flex-1 min-w-0 border border-slate-300 rounded-xl p-3"
        />

        <button
          disabled={cargando || busqueda.trim().length < 2}
          className="flex justify-center items-center gap-2 bg-[#142b48] text-white px-5 py-3 rounded-xl disabled:opacity-50"
        >
          <Search size={18} />
          Buscar
        </button>
      </form>

      {error && (
        <p className="bg-red-50 text-red-700 p-3 rounded-xl">
          {error}
        </p>
      )}

      {cargando && <p>Cargando...</p>}

      {buscado && !cargando && alumnos.length === 0 && (
        <p className="text-slate-500">
          No se encontraron estudiantes.
        </p>
      )}

      <div className="space-y-3">
        {alumnos.map((alumno) => (
          <button
            key={alumno.id}
            disabled={cargando}
            onClick={() => verHistorial(alumno)}
            className="w-full text-left border border-slate-200 rounded-xl p-4 hover:bg-blue-50"
          >
            <div className="flex items-center gap-3">
              <UserRound size={20} />
              <span className="font-semibold">
                {alumno.apellido}, {alumno.nombre}
              </span>
            </div>

            <div className="flex flex-wrap gap-4 text-sm mt-3">
              <span className="text-emerald-700">
                Presentes: {alumno.presentes}
              </span>
              <span className="text-amber-700">
                Tardes: {alumno.tardes}
              </span>
              <span className="text-red-700">
                Ausentes: {alumno.ausentes}
              </span>
            </div>
          </button>
        ))}
      </div>

      {seleccionado && !cargando && !error && (
        <div className="border-t pt-5">
          <h3 className="font-bold mb-4">
            Historial de {seleccionado.nombre} {seleccionado.apellido}
          </h3>

          {historial.length === 0 && (
            <p className="text-slate-500">
              No hay asistencias registradas.
            </p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-3">Fecha</th>
                  <th className="p-3">Clase</th>
                  <th className="p-3">Estado</th>
                </tr>
              </thead>
              <tbody>
                {historial.map((item, index) => (
                  <tr key={index} className="border-b">
                    <td className="p-3">
                      {item.fecha.split("T")[0]}
                    </td>
                    <td className="p-3">{item.clase}</td>
                    <td className="p-3 capitalize">
                      {item.estado}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}