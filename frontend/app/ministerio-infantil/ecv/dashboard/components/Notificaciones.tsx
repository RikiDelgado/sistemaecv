// frontend/app/ministerio-infantil/ecv/dashboard/components/Notificaciones.tsx

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  X,
  Info,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

type Notificacion = {
  id: string;
  titulo: string;
  mensaje: string;
  tipo: "info" | "warning" | "success";
  ruta: string;
};

export default function Notificaciones() {
  const [abierto, setAbierto] = useState(false);
  const [avisos, setAvisos] = useState<Notificacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let activo = true;

    async function cargar() {
      try {
        const data = await apiFetch(
          "/ministerio-infantil/ecv/notificaciones"
        );

        if (activo) {
          setAvisos(Array.isArray(data) ? data : []);
          setError(false);
        }
      } catch {
        if (activo) setError(true);
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargar();

    const intervalo = setInterval(cargar, 60000);

    return () => {
      activo = false;
      clearInterval(intervalo);
    };
  }, []);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setAbierto(!abierto)}
        aria-label="Notificaciones"
        aria-expanded={abierto}
        className="relative rounded-lg bg-white/10 hover:bg-white/20 p-2.5 transition"
      >
        <Bell size={21} />

        {!error && avisos.length > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
            {avisos.length}
          </span>
        )}
      </button>

      {abierto && (
        <div className="fixed top-20 right-3 left-3 sm:absolute sm:top-12 sm:left-auto sm:right-0 sm:w-96 bg-white text-slate-800 rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">

          <div className="flex items-center justify-between px-5 py-4 border-b">
            <h2 className="font-semibold">
              Notificaciones
            </h2>

            <button
              type="button"
              onClick={() => setAbierto(false)}
              aria-label="Cerrar notificaciones"
              className="text-slate-500 hover:text-slate-800"
            >
              <X size={20} />
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {cargando ? (
              <p className="p-5 text-sm text-slate-500">
                Cargando notificaciones...
              </p>
            ) : error ? (
              <p className="p-5 text-sm text-slate-500">
                No se pudieron cargar los avisos.
              </p>
            ) : avisos.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">
                No tenés notificaciones.
              </p>
            ) : (
              avisos.map((aviso) => {
                const Icono =
                  aviso.tipo === "warning"
                    ? AlertCircle
                    : aviso.tipo === "success"
                      ? CheckCircle
                      : Info;

                const color =
                  aviso.tipo === "warning"
                    ? "bg-amber-100 text-amber-700"
                    : aviso.tipo === "success"
                      ? "bg-green-100 text-green-700"
                      : "bg-blue-100 text-blue-700";

                return (
                  <Link
                    key={aviso.id}
                    href={aviso.ruta}
                    onClick={() => setAbierto(false)}
                    className="flex items-start gap-3 p-4 border-b border-slate-100 hover:bg-slate-50 transition"
                  >
                    <div className={`p-2 rounded-xl ${color}`}>
                      <Icono size={19} />
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold">
                        {aviso.titulo}
                      </h3>

                      <p className="text-xs text-slate-500 mt-1">
                        {aviso.mensaje}
                      </p>
                    </div>
                  </Link>
                );
              })
            )}
          </div>

          <div className="p-3 text-center text-xs text-slate-400">
            Avisos actualizados automáticamente
          </div>

        </div>
      )}
    </div>
  );
}