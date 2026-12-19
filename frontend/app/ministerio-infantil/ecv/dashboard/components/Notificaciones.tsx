// frontend/app/ministerio-infantil/ecv/dashboard/components/Notificaciones.tsx

"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  } from "react";
import { useRouter } from "next/navigation";

import {
  Bell,
  X,
  Info,
  AlertCircle,
  CheckCircle,
  CheckCheck,
  BellOff,
  LoaderCircle,
} from "lucide-react";

import { apiFetch } from "@/lib/api";

const API = "/ministerio-infantil/ecv/notificaciones";

type Notificacion = {
  id: string;
  titulo: string;
  mensaje: string;
  tipo: "info" | "warning" | "success";
  ruta: string;
};

export default function Notificaciones() {
  const router = useRouter();

  const [abierto, setAbierto] = useState(false);
  const [avisos, setAvisos] = useState<Notificacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [errorAccion, setErrorAccion] = useState("");

  const solicitud = useRef(0);

  const cargar = useCallback(async () => {
    const actual = ++solicitud.current;

    try {
      const data = await apiFetch(API);

      if (actual !== solicitud.current) return;

      if (!Array.isArray(data)) {
        throw new Error("Respuesta inválida del servidor");
      }

      setAvisos(data);
      setError("");

    } catch {
      if (actual === solicitud.current) {
        setError("No se pudieron cargar las notificaciones.");
      }
    } finally {
      if (actual === solicitud.current) {
        setCargando(false);
      }
    }
  }, []);

  useEffect(() => {
    cargar();
    const intervalo = setInterval(cargar, 60000);
    window.addEventListener("ecv-notificaciones-cambio", cargar);
    return () => {
      solicitud.current++;
      clearInterval(intervalo);
      window.removeEventListener("ecv-notificaciones-cambio", cargar);
    };
  }, [cargar]);

  async function marcarLeidas(
    ids: string[],
    ruta?: string
  ) {
    if (guardando || ids.length === 0) return;

    setGuardando(true);
    setErrorAccion("");

    try {
      for (let i = 0; i < ids.length; i += 100) {
        await apiFetch(`${API}/leer`, {
          method: "PATCH",
          body: JSON.stringify({
            ids: ids.slice(i, i + 100),
            origen: ruta ? "apertura" : "masiva",
          }),
        });
      }

      solicitud.current++;

      const leidas = new Set(ids);

      setAvisos((anteriores) =>
        anteriores.filter(
          (aviso) => !leidas.has(aviso.id)
        )
      );

      if (ruta) {
        setAbierto(false);
        if (ruta.startsWith("/ministerio-infantil/ecv/dashboard/perfil?tab=calendario&")) {
          window.location.assign(ruta);
        } else {
          router.push(ruta);
        }
      } else {
        await cargar();
      }

    } catch {
      setErrorAccion(
        "No se pudieron marcar los avisos como leídos."
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="relative">

      <button
        type="button"
        onClick={() => {
          setAbierto((anterior) => !anterior);

          if (!abierto) cargar();
        }}
        aria-label="Notificaciones"
        aria-expanded={abierto}
        className="relative rounded-lg bg-white/10 hover:bg-white/20 p-2.5 transition"
      >
        <Bell size={21} />

        {avisos.length > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
            {avisos.length > 99 ? "99+" : avisos.length}
          </span>
        )}
      </button>

      {abierto && (
        <div className="fixed top-20 right-3 left-3 sm:absolute sm:top-12 sm:left-auto sm:right-0 sm:w-96 bg-white text-slate-800 rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">

          <div className="flex items-center justify-between px-5 py-4 border-b">
            <div>
              <h2 className="font-bold">
                Notificaciones
              </h2>

              <p className="text-xs text-slate-500 mt-1">
                {avisos.length} sin leer
              </p>
            </div>

            <button
              type="button"
              onClick={() => setAbierto(false)}
              aria-label="Cerrar notificaciones"
              className="text-slate-500 hover:text-slate-800"
            >
              <X size={20} />
            </button>
          </div>

          {avisos.length > 0 && (
            <div className="px-4 py-3 border-b bg-slate-50">
              <button
                type="button"
                disabled={guardando}
                onClick={() =>
                  marcarLeidas(
                    avisos.map((aviso) => aviso.id)
                  )
                }
                className="flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-900 disabled:opacity-50"
              >
                {guardando ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <CheckCheck size={17} />
                )}

                Marcar todas como leídas
              </button>
            </div>
          )}

          {errorAccion && (
            <p
              role="alert"
              className="p-4 bg-red-50 text-sm text-red-700"
            >
              {errorAccion}
            </p>
          )}

          <div className="max-h-96 overflow-y-auto">

            {cargando ? (
              <div className="flex justify-center p-8">
                <LoaderCircle
                  className="animate-spin text-blue-700"
                  size={25}
                />
              </div>

            ) : error ? (
              <div className="p-5 text-center">
                <p className="text-sm text-red-600">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={cargar}
                  className="text-blue-700 text-sm mt-3"
                >
                  Reintentar
                </button>
              </div>

            ) : avisos.length === 0 ? (
              <div className="p-8 text-center">

                <BellOff
                  size={38}
                  className="mx-auto text-slate-300 mb-3"
                />

                <p className="text-sm font-semibold">
                  Estás al día
                </p>

                <p className="text-xs text-slate-400 mt-2">
                  No tenés notificaciones pendientes.
                </p>

              </div>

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
                  <button
                    type="button"
                    key={aviso.id}
                    disabled={guardando}
                    onClick={() =>
                      marcarLeidas([aviso.id], aviso.ruta)
                    }
                    className="w-full text-left flex items-start gap-3 p-4 border-b border-slate-100 hover:bg-slate-50 transition disabled:opacity-60"
                  >

                    <div className={`p-2 rounded-xl ${color}`}>
                      <Icono size={19} />
                    </div>

                    <div className="flex-1">
                      <h3 className="text-sm font-semibold">
                        {aviso.titulo}
                      </h3>

                      <p className="text-xs text-slate-500 mt-1">
                        {aviso.mensaje}
                      </p>
                    </div>

                    <span className="mt-2 w-2 h-2 rounded-full bg-blue-500 shrink-0" />

                  </button>
                );
              })
            )}

          </div>

          <div className="p-3 text-center text-xs text-slate-400">
            Actualización automática cada minuto
          </div>

        </div>
      )}

    </div>
  );
}