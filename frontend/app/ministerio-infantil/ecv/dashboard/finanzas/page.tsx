
// frontend/app/ministerio-infantil/ecv/dashboard/finanzas/page.tsx

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";

const base = "/ministerio-infantil/ecv";

type Movimiento = {
  id: number;
  tipo: string;
  concepto: string;
  monto: string;
  fecha: string;
  nombre?: string;
  apellido?: string;
};

type Alumno = {
  id: number;
  nombre: string;
  apellido: string;
};

const moneda = (centavos: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
  }).format(centavos / 100);

const tipos: Record<string, string> = {
  inscripcion: "Inscripción",
  donacion: "Donación",
  egreso: "Egreso",
};

export default function FinanzasPage() {
  const usuario = useAuth();

  const autorizado =
    usuario?.rol === "admin" ||
    usuario?.rol === "superadmin";

  const [movimientos, setMovimientos] =
    useState<Movimiento[]>([]);

  const [alumnos, setAlumnos] =
    useState<Alumno[]>([]);

  const [tipo, setTipo] = useState("inscripcion");
  const [concepto, setConcepto] = useState("");
  const [monto, setMonto] = useState("");
  const [alumno, setAlumno] = useState("");

  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [datosListos, setDatosListos] = useState(false);

  async function cargar() {
    const [m, a] = await Promise.all([
      apiFetch(`${base}/finanzas`),
      apiFetch(`${base}/alumnos`),
    ]);

    setMovimientos(m);
    setAlumnos(a);
    setDatosListos(true);
  }

  useEffect(() => {
    if (autorizado) {
      cargar()
        .catch((e) => setError(e.message))
        .finally(() => setCargando(false));
    }
  }, [autorizado]);

  if (!usuario) return null;

  if (!autorizado) {
    return (
      <main className="min-h-screen bg-slate-100 p-6">
        <p className="font-semibold text-red-700">
          No tenés permisos para acceder a Finanzas.
        </p>

        <Link
          href={`${base}/dashboard`}
          className="text-blue-700 underline"
        >
          Volver al panel
        </Link>
      </main>
    );
  }

  const ingresos = movimientos
    .filter((m) => m.tipo !== "egreso")
    .reduce(
      (s, m) => s + Math.round(Number(m.monto) * 100),
      0
    );

  const egresos = movimientos
    .filter((m) => m.tipo === "egreso")
    .reduce(
      (s, m) => s + Math.round(Number(m.monto) * 100),
      0
    );

  const campo =
    "w-full rounded-lg border border-slate-300 p-3 mt-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <main className="min-h-screen bg-slate-100 text-slate-800">

      <header className="bg-[#142b48] text-white shadow-md">
        <div className="max-w-6xl mx-auto px-5 py-5">

          <Link
            href={`${base}/dashboard`}
            className="text-sm text-blue-200 hover:text-white"
          >
            ← Volver al panel principal
          </Link>

          <h1 className="text-2xl font-bold mt-3">
            Gestión financiera
          </h1>

          <p className="text-sm text-blue-200 mt-1">
            Ministerio Infantil | ECV
          </p>

        </div>
      </header>

      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">

        {error && (
          <p
            role="alert"
            className="text-red-700 bg-red-50 border border-red-200 p-3 rounded-lg"
          >
            {error}
          </p>
        )}

        {mensaje && (
          <p
            role="status"
            className="text-green-700 bg-green-50 border border-green-200 p-3 rounded-lg"
          >
            {mensaje}
          </p>
        )}

        {/* RESUMEN FINANCIERO */}

        {cargando ? (
          <p>Cargando movimientos...</p>
        ) : datosListos ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
              <p className="text-sm text-slate-500">
                Total de ingresos
              </p>

              <p className="text-2xl font-bold text-green-700 mt-2">
                {moneda(ingresos)}
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
              <p className="text-sm text-slate-500">
                Total de egresos
              </p>

              <p className="text-2xl font-bold text-red-700 mt-2">
                {moneda(egresos)}
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
              <p className="text-sm text-slate-500">
                Balance disponible
              </p>

              <p className="text-2xl font-bold text-[#142b48] mt-2">
                {moneda(ingresos - egresos)}
              </p>
            </div>

          </div>
        ) : null}

        {/* REGISTRO DE MOVIMIENTOS */}

        <form
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();

            if (ocupado || !datosListos) return;

            setOcupado(true);
            setError("");
            setMensaje("");

            try {
              await apiFetch(`${base}/finanzas`, {
                method: "POST",
                body: JSON.stringify({
                  tipo,
                  concepto,
                  monto,
                  alumno_id: alumno,
                }),
              });

              setConcepto("");
              setMonto("");
              setAlumno("");

              setMensaje(
                "Movimiento registrado correctamente."
              );

              try {
                await cargar();
              } catch {
                setDatosListos(false);
                setError(
                  "Movimiento registrado. Recargá la página para actualizar los datos."
                );
              }

            } catch (e) {
              setError(
                e instanceof Error
                  ? e.message
                  : "Error al registrar el movimiento"
              );
            } finally {
              setOcupado(false);
            }
          }}
        >

          <h2 className="font-bold text-xl">
            Registrar movimiento
          </h2>

          <p className="text-sm text-slate-500">
            Registrá pagos de inscripción, donaciones y gastos.
          </p>

          <fieldset
            disabled={ocupado || cargando || !datosListos}
            className="space-y-4 disabled:opacity-60"
          >

            <label className="block text-sm font-medium">
              Tipo de movimiento

              <select
                className={campo}
                value={tipo}
                onChange={(e) => {
                  setTipo(e.target.value);
                  setAlumno("");
                }}
              >
                <option value="inscripcion">
                  Pago de inscripción
                </option>

                <option value="donacion">
                  Donación
                </option>

                <option value="egreso">
                  Egreso
                </option>
              </select>
            </label>

            {tipo === "inscripcion" && (
              <label className="block text-sm font-medium">
                Estudiante

                <select
                  required
                  className={campo}
                  value={alumno}
                  onChange={(e) => setAlumno(e.target.value)}
                >
                  <option value="">
                    Seleccionar estudiante
                  </option>

                  {alumnos.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.apellido}, {a.nombre}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block text-sm font-medium">
              Concepto

              <input
                required
                maxLength={200}
                className={campo}
                placeholder="Descripción del movimiento"
                value={concepto}
                onChange={(e) => setConcepto(e.target.value)}
              />
            </label>

            <label className="block text-sm font-medium">
              Monto en pesos argentinos

              <input
                required
                type="number"
                min="0.01"
                max="9999999999.99"
                step="0.01"
                className={campo}
                placeholder="0.00"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
              />
            </label>

            <button
              type="submit"
              disabled={ocupado || cargando || !datosListos}
              className="bg-[#142b48] hover:bg-blue-900 text-white rounded-xl px-5 py-3 font-semibold disabled:opacity-50 w-full sm:w-auto"
            >
              {ocupado
                ? "Guardando..."
                : "Registrar movimiento"}
            </button>

          </fieldset>
        </form>

        {/* HISTORIAL */}

        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">

          <h2 className="font-bold text-xl mb-4">
            Historial de movimientos
          </h2>

          <div className="overflow-x-auto">

            <table className="w-full text-sm text-left">

              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  {[
                    "Fecha",
                    "Tipo",
                    "Concepto",
                    "Estudiante",
                    "Monto",
                  ].map((t) => (
                    <th key={t} className="p-3">
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>

                {movimientos.map((m) => (
                  <tr
                    key={m.id}
                    className="border-b border-slate-100 hover:bg-slate-50"
                  >

                    <td className="p-3 whitespace-nowrap">
                      {m.fecha.slice(0, 10)}
                    </td>

                    <td className="p-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          m.tipo === "egreso"
                            ? "bg-red-100 text-red-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {tipos[m.tipo] ?? m.tipo}
                      </span>
                    </td>

                    <td className="p-3">
                      {m.concepto}
                    </td>

                    <td className="p-3">
                      {m.nombre
                        ? `${m.apellido}, ${m.nombre}`
                        : "—"}
                    </td>

                    <td
                      className={`p-3 font-semibold whitespace-nowrap ${
                        m.tipo === "egreso"
                          ? "text-red-700"
                          : "text-green-700"
                      }`}
                    >
                      {m.tipo === "egreso" ? "- " : "+ "}

                      {moneda(
                        Math.round(Number(m.monto) * 100)
                      )}
                    </td>

                  </tr>
                ))}

              </tbody>
            </table>
          </div>

          {!cargando && datosListos && !movimientos.length && (
            <p className="text-center text-slate-500 py-8">
              No hay movimientos financieros registrados.
            </p>
          )}

        </section>

        <footer className="text-center text-xs text-slate-400 py-4">
          Ministerio Infantil | Gestión financiera ECV
        </footer>

      </div>
    </main>
  );
}
