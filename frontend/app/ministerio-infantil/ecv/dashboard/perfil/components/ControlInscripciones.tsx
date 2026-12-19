//frontend/app/ministerio-infantil/ecv/dashboard/perfil/components/ControlInscripciones.tsx

"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

import {
  ClipboardList,
  Lock,
  LockOpen,
  ExternalLink,
  LoaderCircle,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

const BASE = "/ministerio-infantil/ecv";

type Props = {
  edicion: {
    id: number;
    nombre: string;
    inscripciones_abiertas: boolean;
  };
  onCambio: (id: number, abiertas: boolean) => void;
};

export default function ControlInscripciones({
  edicion,
  onCambio,
}: Props) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const abiertas = edicion.inscripciones_abiertas;

  async function cambiarEstado() {
    if (guardando) return;

    const nuevoEstado = !abiertas;

    const confirmado = window.confirm(
      nuevoEstado
        ? "¿Querés habilitar las inscripciones públicas?"
        : "¿Querés cerrar las inscripciones públicas?"
    );

    if (!confirmado) return;

    setGuardando(true);
    setError("");
    setMensaje("");

    try {
      const resultado = await apiFetch(
        `${BASE}/ediciones/${edicion.id}/inscripciones`,
        {
          method: "PATCH",
          body: JSON.stringify({
            abiertas: nuevoEstado,
          }),
        }
      );

      if (
        typeof resultado?.inscripciones_abiertas !== "boolean"
      ) {
        throw new Error("Respuesta inválida del servidor");
      }

      onCambio(
        edicion.id,
        resultado.inscripciones_abiertas
      );

      setMensaje(
        resultado.inscripciones_abiertas
          ? "Inscripciones abiertas correctamente."
          : "Inscripciones cerradas correctamente."
      );

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar el estado."
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-5">

      <div className="flex flex-wrap items-center gap-3">

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
          <ClipboardList size={25} />
        </div>

        <div className="flex-1">
          <h3 className="font-bold text-slate-900">
            Inscripciones públicas
          </h3>

          <p className="text-sm text-slate-500">
            {edicion.nombre}
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            abiertas
              ? "bg-green-100 text-green-700"
              : "bg-amber-100 text-amber-700"
          }`}
        >
          {abiertas ? "Abiertas" : "Cerradas"}
        </span>

      </div>

      <Link href={`${BASE}/dashboard/configuracion`} className="block text-sm font-semibold text-blue-700 hover:underline">
        Configurar fechas, lugar y costo de inscripción
      </Link>
      <p className="text-sm text-slate-600">
        {abiertas
          ? "Las familias pueden completar el formulario público de inscripción."
          : "Las familias pueden consultar la información de la ECV, pero no pueden inscribirse."}
      </p>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {mensaje && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-700"
        >
          <CheckCircle size={18} />
          {mensaje}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">

        <button
          type="button"
          disabled={guardando}
          onClick={cambiarEstado}
          className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold text-white transition disabled:opacity-50 ${
            abiertas
              ? "bg-red-600 hover:bg-red-700"
              : "bg-green-600 hover:bg-green-700"
          }`}
        >

          {guardando ? (
            <LoaderCircle
              size={18}
              className="animate-spin"
            />
          ) : abiertas ? (
            <Lock size={18} />
          ) : (
            <LockOpen size={18} />
          )}

          {guardando
            ? "Actualizando..."
            : abiertas
              ? "Cerrar inscripciones"
              : "Abrir inscripciones"}

        </button>

        <Link
          href={BASE}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          <ExternalLink size={17} />
          Ver página pública
        </Link>

      </div>

    </section>
  );
}