// frontend/lib/useAuth.ts
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export type UsuarioSesion = {
  id: number;
  nombre: string;
  apellido?: string | null;
  rol: "admin" | "superadmin" | "docente";
  cambiar_password?: boolean;
  clase_id?: number | null;
};

export function useAuth() {
  const router = useRouter();

  const [usuario, setUsuario] =
    useState<UsuarioSesion | null>(null);

  useEffect(() => {

    function cerrarSesionInvalida() {
      localStorage.removeItem("token");
      localStorage.removeItem("usuario");

      router.replace("/login");
    }

    try {
      const token = localStorage.getItem("token");
      const user = localStorage.getItem("usuario");

      if (!token || !user) {
        cerrarSesionInvalida();
        return;
      }

      const datos = JSON.parse(user);

      if (
        !datos ||
        !Number.isSafeInteger(datos.id) ||
        datos.id <= 0 ||
        typeof datos.nombre !== "string" ||
        !["admin", "superadmin", "docente"].includes(
          datos.rol
        )
      ) {
        cerrarSesionInvalida();
        return;
      }

      setUsuario(datos);

    } catch {
      cerrarSesionInvalida();
    }

  }, [router]);

  return usuario;
}