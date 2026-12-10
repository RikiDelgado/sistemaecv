//frontend/app/ministerio-infantil/ecv/dashboard/alumnos/components/ConfirmDelete.tsx
"use client";

import { AlertTriangle, LoaderCircle } from "lucide-react";

type Props = {
  abierto: boolean;
  nombre: string;
  guardando: boolean;
  onCancelar: () => void;
  onConfirmar: () => void | Promise<void>;
};

export default function ConfirmDelete({
  abierto,
  nombre,
  guardando,
  onCancelar,
  onConfirmar,
}: Props) {
  if (!abierto) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-eliminar"
        className="bg-white rounded-2xl p-6 w-full max-w-md text-center shadow-xl"
      >

        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertTriangle size={30} />
        </div>

        <h2
          id="titulo-eliminar"
          className="text-xl font-bold mb-3"
        >
          ¿Eliminar estudiante?
        </h2>

        <p className="text-sm text-slate-600 mb-2">
          Estás por eliminar a <strong>{nombre}</strong>.
        </p>

        <p className="text-sm text-red-600 mb-6">
          Esta acción no se puede deshacer.
        </p>

        <div className="flex justify-center gap-3">

          <button
            type="button"
            disabled={guardando}
            onClick={onCancelar}
            className="px-5 py-3 rounded-xl bg-slate-100"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={guardando}
            onClick={onConfirmar}
            className="px-5 py-3 rounded-xl bg-red-600 text-white flex items-center gap-2 disabled:opacity-50"
          >
            {guardando && (
              <LoaderCircle
                size={17}
                className="animate-spin"
              />
            )}

            {guardando ? "Eliminando..." : "Sí, eliminar"}
          </button>

        </div>
      </div>
    </div>
  );
}