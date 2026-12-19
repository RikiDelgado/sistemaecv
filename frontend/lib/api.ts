// Cliente común de la API. Nunca se registra ni se muestra el token.
const API_URL = process.env.NEXT_PUBLIC_API_URL;

export function cerrarSesionLocal(mensaje?: string) {
  if (typeof window === "undefined") return;
  localStorage.removeItem("token");
  localStorage.removeItem("usuario");
  if (mensaje) sessionStorage.setItem("avisoSesion", mensaje);
  window.location.replace("/login");
}

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token && endpoint !== "/auth/login") headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_URL}${endpoint}`, { ...options, headers, cache: "no-store" });
  const text = await response.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch {
    if (response.ok) throw new Error("Respuesta inválida del servidor");
  }
  if (response.status === 401 && endpoint !== "/auth/login") {
    // Una respuesta demorada de un token anterior no cierra una sesión nueva.
    if (typeof window !== "undefined" && localStorage.getItem("token") === token) {
      cerrarSesionLocal(data?.error || "Tu sesión terminó. Volvé a ingresar.");
    }
    throw new Error(data?.error || "No autorizado");
  }
  if (!response.ok) throw new Error(data?.error || (typeof data === "string" ? data : "Error en la petición"));
  return data;
}
