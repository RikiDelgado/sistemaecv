// frontend/app/ministerio-infantil/ecv/dashboard/asistencias/components/ClaseCard.tsx
"use client";

import { BookOpen, ChevronRight } from "lucide-react";

type Clase = {
  id: number;
  nombre: string;
  capacidad_maxima?: number;
  cantidad_alumnos?: number;
};

type Props = {
  clase: Clase;
  onClick: (clase: Clase) => void;
};

export default function ClaseCard({ clase, onClick }: Props) {
  return (
    <button
      onClick={() => onClick(clase)}
      className="w-full text-left bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-blue-300 hover:shadow-md transition"
    >
      <div className="flex items-center gap-4">
        <div className="bg-blue-100 text-blue-700 rounded-xl p-3">
          <BookOpen size={25} />
        </div>

        <div className="flex-1">
          <h3 className="font-bold text-slate-800">
            {clase.nombre}
          </h3>

          <p className="text-sm text-slate-500 mt-1">
            {clase.cantidad_alumnos !== undefined
              ? `${clase.cantidad_alumnos} estudiantes`
              : "Consultar asistencias"}
          </p>
        </div>

        <ChevronRight size={20} className="text-blue-700" />
      </div>
    </button>
  );
}