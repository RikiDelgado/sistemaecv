// frontend/app/ministerio-infantil/ecv/dashboard/asistencias/components/AsistenciaModal.tsx
"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { X, Save, ClipboardCheck } from "lucide-react";

const API = "/ministerio-infantil/ecv/admin/asistencias";

type Estado = "presente" | "tarde" | "ausente";

type Registro = {
  id: number;
  alumno_id: number;
  nombre: string;
  apellido: string;
  estado: Estado;
};

type Props = {
  abierto: boolean;
  clase: { id: number; nombre: string } | null;
  dia?: { id: number; fecha: string } | null;
  onCerrar: () => void;
  onGuardado: () => void | Promise<void>;
};

function fechaLocal() {
  const hoy = new Date();

  return [
    hoy.getFullYear(),
    String(hoy.getMonth() + 1).padStart(2, "0"),
    String(hoy.getDate()).padStart(2, "0"),
  ].join("-");
}

export default function AsistenciaModal({
  abierto,
  clase,
  dia,
  onCerrar,
  onGuardado,
}: Props) {
  const [alumnos, setAlumnos] = useState<Registro[]>([]);
  const [diaId, setDiaId] = useState<number | null>(null);
  const [fecha, setFecha] = useState(fechaLocal);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!abierto) return;

    let vigente = true;

    setAlumnos([]);
    setDiaId(dia?.id ?? null);
    setFecha(dia?.fecha?.split("T")[0] ?? fechaLocal());
    setError("");
    setCargando(Boolean(dia));

    if (dia) {
      apiFetch(`${API}/dias/${dia.id}`)
        .then((data) => {
          if (vigente) setAlumnos(data);
        })
        .catch((err) => {
          if (vigente) setError(err.message);
        })
        .finally(() => {
          if (vigente) setCargando(false);
        });
    }

    return () => {
      vigente = false;
    };
  }, [abierto, dia]);

  async function crearDia() {
    if (!clase || cargando) return;

    setCargando(true);
    setError("");

    try {
      const nuevo = await apiFetch(`${API}/dias`, {
        method: "POST",
        body: JSON.stringify({
          fecha,
          clase_id: clase.id,
          titulo: "Día de asistencia",
        }),
      });

      const detalle = await apiFetch(
        `${API}/dias/${nuevo.id}`
      );

      setDiaId(nuevo.id);
      setAlumnos(detalle);

      await onGuardado();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo crear la asistencia"
      );
    } finally {
      setCargando(false);
    }
  }

  function cambiarEstado(id: number, estado: Estado) {
    setAlumnos((anteriores) =>
      anteriores.map((alumno) =>
        alumno.id === id
          ? { ...alumno, estado }
          : alumno
      )
    );
  }

  function marcarTodos(estado: Estado) {
    setAlumnos((anteriores) =>
      anteriores.map((alumno) => ({
        ...alumno,
        estado,
      }))
    );
  }

  async function guardar() {
    if (!diaId || guardando || cargando) return;

    setGuardando(true);
    setError("");

    try {
      await apiFetch(`${API}/tomar`, {
        method: "POST",
        body: JSON.stringify({
          dia_id: diaId,
          asistencias: alumnos.map((alumno) => ({
            id: alumno.id,
            estado: alumno.estado,
          })),
        }),
      });

      await onGuardado();
      onCerrar();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar la asistencia"
      );
    } finally {
      setGuardando(false);
    }
  }

  if (!abierto || !clase) return null;

  const ocupado = cargando || guardando;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <section
        role="dialog"
        aria-modal="true"
        className="bg-white w-full max-w-2xl rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto"
      >
        <header className="bg-[#142b48] text-white p-5 flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center gap-3">
            <ClipboardCheck size={25} />
            <div>
              <h2 className="font-bold text-lg">
                {dia ? "Editar asistencia" : "Tomar asistencia"}
              </h2>
              <p className="text-sm text-blue-200">
                {clase.nombre}
              </p>
            </div>
          </div>

          <button
            onClick={onCerrar}
            disabled={ocupado}
            aria-label="Cerrar"
          >
            <X size={22} />
          </button>
        </header>

        <div className="p-5 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold mb-2">
              Fecha de asistencia
            </label>

            <input
              type="date"
              value={fecha}
              disabled={Boolean(diaId) || ocupado}
              onChange={(e) => setFecha(e.target.value)}
              className="w-full border border-slate-300 rounded-xl p-3"
            />
          </div>

          {!diaId && !cargando && (
            <button
              onClick={crearDia}
              disabled={!fecha}
              className="w-full bg-blue-700 text-white rounded-xl py-3 font-semibold disabled:opacity-50"
            >
              Abrir registro de asistencia
            </button>
          )}

          {cargando && (
            <p className="text-center text-slate-500 py-8">
              Cargando asistencia...
            </p>
          )}

          {diaId && !cargando && (
            <>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  {
                    estado: "presente",
                    label: "Presentes",
                    color: "bg-emerald-50 text-emerald-700",
                  },
                  {
                    estado: "tarde",
                    label: "Tardes",
                    color: "bg-amber-50 text-amber-700",
                  },
                  {
                    estado: "ausente",
                    label: "Ausentes",
                    color: "bg-red-50 text-red-700",
                  },
                ].map((item) => (
                  <div
                    key={item.estado}
                    className={`rounded-xl p-3 ${item.color}`}
                  >
                    <p className="text-xs">{item.label}</p>
                    <p className="text-2xl font-bold">
                      {alumnos.filter(
                        (a) => a.estado === item.estado
                      ).length}
                    </p>
                  </div>
                ))}
              </div>

              <button
                onClick={() => marcarTodos("presente")}
                disabled={guardando}
                className="text-sm text-emerald-700 font-semibold"
              >
                Marcar todos como presentes
              </button>

              {alumnos.length === 0 && (
                <p className="text-slate-500 text-center py-5">
                  No hay estudiantes registrados en esta asistencia.
                </p>
              )}

              <div className="divide-y divide-slate-100">
                {alumnos.map((alumno) => (
                  <div
                    key={alumno.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3"
                  >
                    <span className="font-medium text-slate-700">
                      {alumno.apellido}, {alumno.nombre}
                    </span>

                    <select
                      value={alumno.estado}
                      disabled={guardando}
                      onChange={(e) =>
                        cambiarEstado(
                          alumno.id,
                          e.target.value as Estado
                        )
                      }
                      className="border border-slate-300 rounded-lg p-2"
                    >
                      <option value="presente">Presente</option>
                      <option value="tarde">Tarde</option>
                      <option value="ausente">Ausente</option>
                    </select>
                  </div>
                ))}
              </div>
            </>
          )}

          <footer className="flex justify-end gap-3 pt-4 border-t">
            <button
              onClick={onCerrar}
              disabled={ocupado}
              className="bg-slate-100 px-4 py-2 rounded-xl"
            >
              Cerrar
            </button>

            {diaId && (
              <button
                onClick={guardar}
                disabled={ocupado || Boolean(error)}
                className="flex items-center gap-2 bg-[#142b48] text-white px-4 py-2 rounded-xl disabled:opacity-50"
              >
                <Save size={17} />
                {guardando ? "Guardando..." : "Guardar"}
              </button>
            )}
          </footer>
        </div>
      </section>
    </div>
  );
}