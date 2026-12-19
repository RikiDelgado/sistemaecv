"use client";
import { useRouter } from "next/navigation";
import { apiFetch, cerrarSesionLocal } from "./api";

export async function logout(_router: ReturnType<typeof useRouter>) {
  const token = localStorage.getItem("token");
  const sigueVigente = () => localStorage.getItem("token") === token;
  try {
    await apiFetch("/auth/logout", { method: "POST", signal: AbortSignal.timeout(5000) });
    if (sigueVigente()) cerrarSesionLocal();
  } catch {
    // El dispositivo sale incluso sin red; un próximo login invalida el token restante.
    if (sigueVigente()) cerrarSesionLocal("Sesión local cerrada. Si no había conexión, iniciá sesión nuevamente para revocar el acceso anterior.");
  }
}
