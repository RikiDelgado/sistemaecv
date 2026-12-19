//frontend/app/ministerio-infantil/ecv/dashboard/components/AuditoriaNavegacion.tsx

"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { apiFetch } from "@/lib/api";

const BASE = "/ministerio-infantil/ecv/dashboard";

const modulos: Record<string, string> = {
  dashboard: "dashboard",
  profesores: "profesores",
  alumnos: "alumnos",
  clases: "clases",
  asistencias: "asistencias",
  finanzas: "finanzas",
  perfil: "perfil",
  configuracion: "inscripciones",
  administradores: "administradores",
};

export default function AuditoriaNavegacion() {
  const pathname = usePathname();

  const ultimaRuta = useRef("");

  useEffect(() => {
    if (!pathname?.startsWith(BASE)) return;

    if (!localStorage.getItem("token")) return;

    if (ultimaRuta.current === pathname) return;

    const segmento =
      pathname
        .slice(BASE.length)
        .split("/")
        .filter(Boolean)[0] || "dashboard";

    const modulo = modulos[segmento];

    if (!modulo) return;

    ultimaRuta.current = pathname;

    apiFetch(
      "/ministerio-infantil/ecv/auditoria/navegacion",
      {
        method: "POST",
        body: JSON.stringify({ modulo }),
      }
    ).catch(() => {
      // Una falla de registro no bloquea la navegación.
    });

  }, [pathname]);

  return null;
}