//frontend/app/ministerio-infantil/ecv/dashboard/administradores/page.tsx

"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/useAuth";
import { normalizarCorreoECV } from "@/lib/credenciales";
import ConsolaAuditoria from "./components/ConsolaAuditoria";

import {
  ArrowLeft,
  ShieldCheck,
  UserPlus,
  UserCircle,
  Lock,
  Power,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";

const BASE = "/ministerio-infantil/ecv";
const API = `${BASE}/administradores`;

type Administrador = {
  id: number;
  nombre: string;
  apellido: string | null;
  email: string;
  rol: "admin" | "superadmin";
  activo: boolean;
  cambiar_password: boolean;
  ultimo_acceso: string | null;
};

const formularioInicial = {
  nombre: "",
  apellido: "",
  email: "",
  password: "",
  confirmar: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-200";

export default function AdministradoresPage() {
  const usuario = useAuth();

  const autorizado = usuario?.rol === "superadmin";

  const [administradores, setAdministradores] =
    useState<Administrador[]>([]);

  const [formulario, setFormulario] =
    useState(formularioInicial);

  const [modal, setModal] = useState(false);
  const [mostrarPassword, setMostrarPassword] =
    useState(false);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      const data = await apiFetch(API);

      if (!Array.isArray(data)) {
        throw new Error("Respuesta inválida del servidor");
      }

      setAdministradores(data);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los administradores"
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (autorizado) {
      cargar();
    }
  }, [autorizado, cargar]);

  function abrirModal() {
    setFormulario(formularioInicial);
    setMostrarPassword(false);
    setError("");
    setMensaje("");
    setModal(true);
  }

  function cerrarModal() {
    if (guardando) return;

    setModal(false);
    setFormulario(formularioInicial);
    setMostrarPassword(false);
  }

  async function crearAdministrador(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (guardando || !autorizado) return;

    setError("");
    setMensaje("");

    const email = normalizarCorreoECV(
      formulario.email
    );

    if (!email) {
      setError("Ingresá un correo o usuario válido.");
      return;
    }

    if (
      formulario.password.length < 8 ||
      new TextEncoder()
        .encode(formulario.password).length > 72
    ) {
      setError(
        "La contraseña debe tener al menos 8 caracteres y hasta 72 bytes."
      );
      return;
    }

    if (
      formulario.password !== formulario.confirmar
    ) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setGuardando(true);

    try {
      await apiFetch(API, {
        method: "POST",
        body: JSON.stringify({
          nombre: formulario.nombre.trim(),
          apellido: formulario.apellido.trim(),
          email,
          password: formulario.password,
        }),
      });

      setFormulario(formularioInicial);
      setMostrarPassword(false);
      setModal(false);

      setMensaje(
        "Administrador creado correctamente."
      );

      await cargar();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo registrar el administrador"
      );
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(
    administrador: Administrador
  ) {
    if (
      guardando ||
      !autorizado ||
      administrador.rol !== "admin"
    ) {
      return;
    }

    const activo = !administrador.activo;

    if (
      !window.confirm(
        `¿Querés ${
          activo ? "activar" : "desactivar"
        } esta cuenta administrativa?`
      )
    ) {
      return;
    }

    setGuardando(true);
    setError("");
    setMensaje("");

    try {
      await apiFetch(
        `${API}/${administrador.id}/estado`,
        {
          method: "PATCH",
          body: JSON.stringify({ activo }),
        }
      );

      setMensaje(
        "Estado actualizado correctamente."
      );

      await cargar();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar la cuenta"
      );
    } finally {
      setGuardando(false);
    }
  }

  if (!usuario) return null;

  if (!autorizado) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">

        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">

          <Lock
            size={42}
            className="mx-auto mb-4 text-slate-400"
          />

          <h1 className="text-xl font-bold">
            Acceso restringido
          </h1>

          <p className="mt-3 text-sm text-slate-500">
            Este módulo es exclusivo del superadministrador.
          </p>

          <Link
            href={`${BASE}/dashboard`}
            className="mt-5 inline-block font-semibold text-blue-700"
          >
            Volver al panel
          </Link>

        </div>

      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-800">

      <header className="bg-[#142b48] text-white shadow-md">

        <div className="mx-auto max-w-7xl flex items-center justify-between gap-3 px-5 py-4">

          <div className="flex items-center gap-3">

            <ShieldCheck size={30} />

            <div>
              <h1 className="font-bold">
                Superadministración
              </h1>

              <p className="text-xs text-blue-200">
                Ministerio Infantil | ECV
              </p>
            </div>

          </div>

          <Link
            href={`${BASE}/dashboard`}
            className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 hover:bg-white/20"
          >
            <ArrowLeft size={18} />
            Volver
          </Link>

        </div>

      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">

        <ConsolaAuditoria />

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>

            <h2 className="text-2xl font-bold">
              Gestión de administradores
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Administrá las cuentas responsables del sistema.
            </p>

          </div>

          <button
            type="button"
            disabled={guardando}
            onClick={abrirModal}
            className="flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            <UserPlus size={19} />
            Nuevo administrador
          </button>

        </div>

        {error && !modal && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {mensaje && (
          <p
            role="status"
            className="rounded-xl bg-green-50 p-4 text-sm text-green-700"
          >
            {mensaje}
          </p>
        )}

        <section className="grid gap-4 sm:grid-cols-3">

          <div className="rounded-2xl bg-white border p-5">

            <p className="text-sm text-slate-500">
              Total de cuentas
            </p>

            <p className="mt-2 text-3xl font-bold">
              {administradores.length}
            </p>

          </div>

          <div className="rounded-2xl bg-white border p-5">

            <p className="text-sm text-slate-500">
              Administradores activos
            </p>

            <p className="mt-2 text-3xl font-bold text-green-700">
              {administradores.filter(
                (a) => a.rol === "admin" && a.activo
              ).length}
            </p>

          </div>

          <div className="rounded-2xl bg-white border p-5">

            <p className="text-sm text-slate-500">
              Superadministradores
            </p>

            <p className="mt-2 text-3xl font-bold text-purple-700">
              {administradores.filter(
                (a) => a.rol === "superadmin"
              ).length}
            </p>

          </div>

        </section>

        {cargando ? (

          <div className="flex items-center justify-center gap-2 p-10 text-slate-500">

            <LoaderCircle className="animate-spin" />

            Cargando cuentas...

          </div>

        ) : (

          <section className="grid gap-5 md:grid-cols-2">

            {administradores.map((administrador) => (

              <article
                key={administrador.id}
                className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm"
              >

                <div className="flex items-center gap-3">

                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                    administrador.rol === "superadmin"
                      ? "bg-purple-100 text-purple-700"
                      : "bg-blue-100 text-blue-700"
                  }`}>

                    {administrador.rol === "superadmin"
                      ? <ShieldCheck size={26} />
                      : <UserCircle size={26} />}

                  </div>

                  <div className="min-w-0 flex-1">

                    <h3 className="font-bold break-words">
                      {administrador.nombre}{" "}
                      {administrador.apellido}
                    </h3>

                    <p className="break-all text-sm text-slate-500">
                      {administrador.email}
                    </p>

                  </div>

                </div>

                <div className="flex flex-wrap gap-2">

                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">

                    {administrador.rol === "superadmin"
                      ? "Superadministrador"
                      : "Administrador"}

                  </span>

                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    administrador.activo
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}>

                    {administrador.activo
                      ? "Activo"
                      : "Inactivo"}

                  </span>

                </div>

                <p className="text-xs text-slate-500">

                  Último acceso:{" "}

                  {administrador.ultimo_acceso
                    ? new Date(
                        administrador.ultimo_acceso
                      ).toLocaleString("es-AR")
                    : "Nunca"}

                </p>

                {administrador.cambiar_password && (
                  <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
                    Cambio de contraseña pendiente.
                  </p>
                )}

                {administrador.rol === "admin" ? (

                  <button
                    type="button"
                    disabled={guardando}
                    onClick={() =>
                      cambiarEstado(administrador)
                    }
                    className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold disabled:opacity-50 ${
                      administrador.activo
                        ? "bg-amber-50 text-amber-700"
                        : "bg-green-50 text-green-700"
                    }`}
                  >

                    <Power size={17} />

                    {administrador.activo
                      ? "Desactivar cuenta"
                      : "Activar cuenta"}

                  </button>

                ) : (

                  <div className="flex items-center gap-2 rounded-xl bg-purple-50 p-3 text-sm text-purple-700">

                    <Lock size={17} />

                    Cuenta protegida

                  </div>

                )}

              </article>

            ))}

          </section>

        )}

      </div>

      {modal && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">

          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-administrador"
            onSubmit={crearAdministrador}
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >

            <h2
              id="titulo-administrador"
              className="text-xl font-bold"
            >
              Nuevo administrador
            </h2>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <label className="block space-y-2">

              <span className="text-sm font-medium">
                Nombre
              </span>

              <input
                required
                maxLength={100}
                className={inputClass}
                value={formulario.nombre}
                onChange={(e) => setFormulario({
                  ...formulario,
                  nombre: e.target.value,
                })}
              />

            </label>

            <label className="block space-y-2">

              <span className="text-sm font-medium">
                Apellido
              </span>

              <input
                maxLength={100}
                className={inputClass}
                value={formulario.apellido}
                onChange={(e) => setFormulario({
                  ...formulario,
                  apellido: e.target.value,
                })}
              />

            </label>

            <label className="block space-y-2">

              <span className="text-sm font-medium">
                Usuario o correo
              </span>

              <div className="relative">

                <input
                  type="text"
                  inputMode="email"
                  required
                  maxLength={254}
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="usuario"
                  className={`${inputClass} ${
                    formulario.email.includes("@")
                      ? ""
                      : "pr-24"
                  }`}
                  value={formulario.email}
                  onChange={(e) => setFormulario({
                    ...formulario,
                    email: e.target.value,
                  })}
                />

                {!formulario.email.includes("@") && (
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                    @ecv.com
                  </span>
                )}

              </div>

            </label>

            <label className="block space-y-2">

              <span className="text-sm font-medium">
                Contraseña temporal
              </span>

              <div className="relative">

                <input
                  type={
                    mostrarPassword
                      ? "text"
                      : "password"
                  }
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className={`${inputClass} pr-12`}
                  value={formulario.password}
                  onChange={(e) => setFormulario({
                    ...formulario,
                    password: e.target.value,
                  })}
                />

                <button
                  type="button"
                  aria-label={
                    mostrarPassword
                      ? "Ocultar contraseñas"
                      : "Mostrar contraseñas"
                  }
                  aria-pressed={mostrarPassword}
                  onClick={() =>
                    setMostrarPassword(!mostrarPassword)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                >

                  {mostrarPassword
                    ? <EyeOff size={20} />
                    : <Eye size={20} />}

                </button>

              </div>

            </label>

            <label className="block space-y-2">

              <span className="text-sm font-medium">
                Confirmar contraseña
              </span>

              <input
                type={
                  mostrarPassword
                    ? "text"
                    : "password"
                }
                required
                minLength={8}
                autoComplete="new-password"
                className={inputClass}
                value={formulario.confirmar}
                onChange={(e) => setFormulario({
                  ...formulario,
                  confirmar: e.target.value,
                })}
              />

            </label>

            {formulario.confirmar && (

              <p className={`text-xs font-medium ${
                formulario.password === formulario.confirmar
                  ? "text-green-700"
                  : "text-red-600"
              }`}>

                {formulario.password === formulario.confirmar
                  ? "Las contraseñas coinciden"
                  : "Las contraseñas no coinciden"}

              </p>

            )}

            <div className="flex justify-end flex-wrap gap-3 border-t pt-4">

              <button
                type="button"
                disabled={guardando}
                onClick={cerrarModal}
                className="rounded-xl bg-slate-100 px-5 py-3 text-sm font-medium disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={guardando}
                className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >

                {guardando
                  ? "Creando..."
                  : "Crear administrador"}

              </button>

            </div>

          </form>

        </div>

      )}

    </main>
  );
}