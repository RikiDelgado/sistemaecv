"use client";

import { useEffect, useState, type ReactNode } from "react";
import { apiFetch, cerrarSesionLocal } from "@/lib/api";
import type { UsuarioSesion } from "@/lib/useAuth";
import AuditoriaNavegacion from "./components/AuditoriaNavegacion";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    let consultando = false;
    async function verificar() {
      if (consultando || !vigente) return;
      const token = localStorage.getItem("token");
      if (!token) { cerrarSesionLocal(); return; }
      consultando = true;
      try {
        const data = await apiFetch("/auth/session", { signal: AbortSignal.timeout(12000) });
        if (!vigente || localStorage.getItem("token") !== token) return;
        if (!data?.usuario || !["admin", "superadmin", "docente"].includes(data.usuario.rol)) {
          cerrarSesionLocal("Sesión inválida.");
          return;
        }
        localStorage.setItem("usuario", JSON.stringify(data.usuario));
        setUsuario(data.usuario);
        setError("");
      } catch {
        if (vigente) setError("No se pudo verificar la sesión. Reintentando...");
      } finally {
        consultando = false;
      }
    }
    void verificar();
    const intervalo = window.setInterval(verificar, 15000);
    const alVolver = () => { if (document.visibilityState === "visible") void verificar(); };
    window.addEventListener("focus", verificar);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      vigente = false;
      window.clearInterval(intervalo);
      window.removeEventListener("focus", verificar);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, []);

  if (!usuario) return (
    <main className="min-h-screen bg-slate-950 p-8 text-center text-slate-200">
      {error || "Verificando sesión..."}
    </main>
  );

  return (
    <div className={usuario.rol === "superadmin" ? "ecv-terminal min-h-screen" : "min-h-screen"}>
      <AuditoriaNavegacion />
      {error && <p role="status" className="bg-amber-100 p-2 text-center text-sm text-amber-800">{error}</p>}
      {children}
      <footer className="bg-slate-100 px-4 py-3 text-center text-xs text-slate-500">
        Por seguridad, los accesos y las operaciones del sistema quedan registrados.
      </footer>
    </div>
  );
}
