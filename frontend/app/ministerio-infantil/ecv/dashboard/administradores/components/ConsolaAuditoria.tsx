//frontend/app/ministerio-infantil/ecv/dashboard/administradores/components/ConsolaAuditoria.tsx

"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";

import {
  Terminal,
  ShieldCheck,
  RefreshCw,
  Search,
  LoaderCircle,
  ChevronDown,
} from "lucide-react";

import { apiFetch } from "@/lib/api";

const API = "/ministerio-infantil/ecv/auditoria";

type Evento = {
  id: string;
  usuario_id: number | null;
  nombre: string | null;
  apellido: string | null;
  rol: string;
  modulo: string;
  accion: string;
  metodo: string | null;
  estado_http: number | null;
  fecha: string;
  aviso_id?: number | null;
  cantidad?: number | null;
};

const acciones: Record<string, string> = {
  inicio_sesion: "Inicio de sesión",
  cierre_sesion: "Cierre de sesión",
  lectura_aviso: "Lectura confirmada de aviso",
  archivo: "Archivo de auditoría",
  navegacion: "Ingreso a módulo",
  consulta: "Consulta",
  creacion: "Solicitud de creación",
  modificacion: "Solicitud de modificación",
  eliminacion: "Solicitud de eliminación",
};

function fechaTexto(fecha: string) {
  return new Date(fecha).toLocaleString("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    dateStyle: "short",
    timeStyle: "medium",
  });
}

export default function ConsolaAuditoria() {
  const [eventos, setEventos] = useState<Evento[]>([]);

  const [siguiente, setSiguiente] =
    useState<string | null>(null);

  const [cargando, setCargando] = useState(false);
  const [enArchivo, setEnArchivo] = useState(false);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [comando, setComando] = useState("");

  const [salida, setSalida] = useState(
    "Escribí ayuda para consultar los comandos disponibles."
  );

  const cargar = useCallback(
    async (antes?: string, archivo = false) => {
      setCargando(true);
      setError("");

      try {
        const parametros = new URLSearchParams();
        if (antes) parametros.set("antes", antes);
        if (archivo) parametros.set("archivo", "1");
        const ruta = `${API}?${parametros.toString()}`;

        const data = await apiFetch(ruta);

        if (!Array.isArray(data?.eventos)) {
          throw new Error(
            "Respuesta inválida del servidor"
          );
        }

        setEventos((anteriores) => {
          if (!antes) return data.eventos;

          const ids = new Set(
            anteriores.map((evento) => evento.id)
          );

          const nuevos = data.eventos.filter(
            (evento: Evento) => !ids.has(evento.id)
          );

          return [...anteriores, ...nuevos];
        });

        setSiguiente(data.siguiente ?? null);
        setEnArchivo(archivo);

      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo consultar la auditoría"
        );
      } finally {
        setCargando(false);
      }
    },
    []
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function ejecutarComando(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (cargando) return;

    const entrada = comando.trim().toLowerCase();

    if (!entrada) return;

    setComando("");

    switch (entrada) {
      case "help":
      case "ayuda":
        setSalida(
          "Comandos: ayuda | historial | actualizar | admin | docente | superadmin | todos | clear / cls / limpiar | archivo | archivar"
        );
        break;

      case "actividad":
      case "historial":
      case "actualizar":
        setBusqueda("");
        setSalida("Consultando actividad reciente...");
        void cargar();
        break;

      case "admin":
      case "docente":
      case "superadmin":
        setBusqueda(entrada);
        setSalida(
          `Mostrando registros cargados del rol ${entrada}.`
        );
        break;

      case "todos":
        setBusqueda("");
        setSalida("Consultando registros activos...");
        void cargar();
        break;

      case "clear":
      case "cls":
      case "limpiar":
        limpiarVista();
        break;

      case "archivo":
        setBusqueda("");
        setSalida("Consultando registros archivados...");
        void cargar(undefined, true);
        break;

      case "archivar":
        if (!window.confirm("¿Archivar todos los registros activos? Seguirán disponibles con el comando archivo. No se borrarán datos.")) break;
        setCargando(true);
        try {
          const r = await apiFetch(`${API}/archivar`, {
            method: "POST",
            body: JSON.stringify({ confirmacion: "ARCHIVAR" }),
          });
          setBusqueda("");
          await cargar();
          setSalida(`${r.cantidad} registros archivados. Usá archivo para consultarlos.`);
        } catch (err) {
          setError(err instanceof Error ? err.message : "No se pudo archivar");
        } finally { setCargando(false); }
        break;

      default:
        setSalida(
          "Comando desconocido. Escribí ayuda."
        );
    }
  }

  function limpiarVista() {
    setEventos([]);
    setSiguiente(null);
    setBusqueda("");
    setError("");
    setComando("");
    setSalida("Pantalla limpia. Escribí historial para recuperar registros.");
  }

  const termino = busqueda.trim().toLowerCase();

  const filtrados = eventos.filter((evento) => {
    if (!termino) return true;

    if (
      ["admin", "docente", "superadmin"]
        .includes(termino)
    ) {
      return evento.rol === termino;
    }

    return [
      evento.nombre,
      evento.apellido,
      evento.rol,
      evento.modulo,
      evento.accion,
      evento.metodo,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(termino);
  });

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-700 bg-[#0d1117] font-mono text-slate-200 shadow-lg">

      {/* ENCABEZADO */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 bg-[#161b22] px-5 py-4">

        <div className="flex items-center gap-3">

          <Terminal
            size={25}
            className="text-sky-400"
          />

          <div>

            <h2 className="font-bold">
              ECV // Auditoría del sistema
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              {enArchivo ? "Historial archivado" : "Actividad reciente"}
            </p>

          </div>

        </div>

        <div className="flex items-center gap-2 text-xs text-emerald-400">

          <ShieldCheck size={16} />

          SUPERADMIN

        </div>

      </header>

      <div className="space-y-4 p-4 sm:p-5">

        {/* INDICADORES */}
        <div className="grid grid-cols-2 gap-3">

          <div className="rounded-lg border border-slate-700 bg-[#161b22] p-4">

            <p className="text-xs text-slate-400">
              Registros cargados
            </p>

            <p className="mt-2 text-2xl font-bold text-sky-300">
              {eventos.length}
            </p>

          </div>

          <div className="rounded-lg border border-slate-700 bg-[#161b22] p-4">

            <p className="text-xs text-slate-400">
              Resultados visibles
            </p>

            <p className="mt-2 text-2xl font-bold text-emerald-400">
              {filtrados.length}
            </p>

          </div>

        </div>

        {/* BÚSQUEDA */}
        <div className="flex flex-wrap gap-3">

          <div className="relative min-w-[180px] flex-1">

            <Search
              size={17}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              type="text"
              aria-label="Filtrar registros cargados"
              placeholder="Filtrar usuario, rol o módulo..."
              className="w-full rounded-lg border border-slate-700 bg-[#010409] py-3 pl-10 pr-3 text-sm text-white outline-none focus:border-sky-500"
              value={busqueda}
              onChange={(e) =>
                setBusqueda(e.target.value)
              }
            />

          </div>

          <button
            type="button"
            disabled={cargando}
            onClick={() => cargar(undefined, enArchivo)}
            className="flex items-center gap-2 rounded-lg border border-slate-700 bg-[#161b22] px-4 text-sm hover:bg-slate-800 disabled:opacity-50"
          >

            <RefreshCw
              size={17}
              className={
                cargando ? "animate-spin" : ""
              }
            />

            Actualizar

          </button>
          <button type="button" disabled={cargando} onClick={limpiarVista}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800 disabled:opacity-50">
            Limpiar pantalla
          </button>

        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-800 bg-red-950 p-3 text-sm text-red-300"
          >
            {error}
          </p>
        )}

        {/* REGISTRO DE ACTIVIDAD */}
        <div className="max-h-[500px] min-h-[160px] space-y-1 overflow-auto rounded-lg border border-slate-700 bg-[#010409] p-3">

          {cargando && eventos.length === 0 ? (

            <div className="flex items-center justify-center gap-2 py-10 text-slate-400">

              <LoaderCircle
                size={20}
                className="animate-spin"
              />

              Consultando registros...

            </div>

          ) : filtrados.length === 0 ? (

            <p className="py-8 text-center text-sm text-slate-500">
              No hay registros para mostrar.
            </p>

          ) : (

            filtrados.map((evento) => (

              <div
                key={evento.id}
                className="border-b border-slate-800 py-3 text-xs leading-relaxed last:border-0"
              >

                <div className="flex flex-wrap items-center gap-2">

                  <span className="text-slate-500">
                    [{fechaTexto(evento.fecha)}]
                  </span>

                  <span className="text-sky-400">

                    [{evento.rol.toUpperCase()}]

                  </span>

                  <span className="text-slate-200">

                    {[
                      evento.nombre,
                      evento.apellido,
                    ].filter(Boolean).join(" ") ||
                      "Usuario sin identificar"}

                  </span>

                </div>

                <div className="mt-1 flex flex-wrap gap-2">

                  <span className="text-emerald-400">
                    {acciones[evento.accion] ||
                      evento.accion}
                  </span>

                  <span className="text-amber-300">
                    {evento.modulo}
                  </span>

                  {evento.aviso_id != null && <span>Aviso #{evento.aviso_id}</span>}
                  {evento.cantidad != null && <span>{evento.cantidad} registros</span>}
                  {evento.metodo && (
                    <span className="text-slate-400">
                      {evento.metodo}
                    </span>
                  )}

                  {evento.estado_http !== null && (

                    <span
                      className={
                        evento.estado_http >= 400
                          ? "text-red-400"
                          : "text-emerald-400"
                      }
                    >

                      HTTP {evento.estado_http}

                    </span>

                  )}

                </div>

              </div>

            ))

          )}

        </div>

        {siguiente && (

          <button
            type="button"
            disabled={cargando}
            onClick={() => cargar(siguiente, enArchivo)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 p-3 text-xs hover:bg-slate-800 disabled:opacity-50"
          >

            <ChevronDown size={17} />

            Cargar registros anteriores

          </button>

        )}

        {/* CONSOLA DE COMANDOS LIMITADOS */}
        <form
          onSubmit={ejecutarComando}
          className="ecv-consola-comando space-y-3 rounded-lg border border-slate-700 bg-[#010409] p-4"
        >

          <div className="flex flex-wrap items-center gap-2">

            <span className="text-sm font-bold text-emerald-400">
              {"ECV:\\superadmin>"}
            </span>

            <input
              aria-label="Comando de consola"
              type="text"
              autoComplete="off"
              spellCheck={false}
              className="min-w-[100px] flex-1 bg-transparent text-sm text-white outline-none"
              placeholder="ayuda"
              value={comando}
              onChange={(e) =>
                setComando(e.target.value)
              }
            />

            <button
              type="submit"
              disabled={cargando}
              className="rounded border border-slate-700 px-3 py-1 text-xs text-sky-300 hover:bg-slate-800 disabled:opacity-50"
            >
              Ejecutar
            </button>

          </div>

          {salida && (
            <p
              role="status"
              className="text-xs leading-relaxed text-slate-400"
            >
              {salida}
            </p>
          )}

        </form>

        <p className="text-xs text-slate-500">
          Las operaciones se registran por módulo.
          La consola no ejecuta comandos del servidor.
        </p>

      </div>

    </section>
  );
}