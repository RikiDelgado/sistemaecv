// frontend/app/ministerio-infantil/ecv/dashboard/page.tsx

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import { logout } from "@/lib/logout";

import Notificaciones from "./components/Notificaciones";
import ConsolaAuditoria from "./administradores/components/ConsolaAuditoria";

import {
  Users,
  GraduationCap,
  ClipboardCheck,
  Wallet,
  BookOpen,
  UserCircle,
  LogOut,
  ArrowRight,
  ShieldCheck,
  Terminal,
  Activity,
  ExternalLink,
  Settings,
} from "lucide-react";

const base = "/ministerio-infantil/ecv/dashboard";

const modulos = [
  {
    titulo: "Configuración ECV",
    descripcion: "Definir las fechas, el lugar y el costo de inscripción.",
    icono: Settings,
    ruta: `${base}/configuracion`,
    color: "bg-blue-100 text-blue-700",
    activo: true,
  },
  {
    titulo: "Profesores",
    descripcion: "Administrar docentes y sus asignaciones.",
    icono: Users,
    ruta: `${base}/profesores`,
    color: "bg-blue-100 text-blue-600",
    activo: true,
  },
  {
    titulo: "Estudiantes",
    descripcion: "Gestionar inscripciones y datos de estudiantes.",
    icono: GraduationCap,
    ruta: `${base}/alumnos`,
    color: "bg-indigo-100 text-indigo-600",
    activo: true,
  },
  {
    titulo: "Asistencia",
    descripcion: "Registrar y consultar la asistencia diaria.",
    icono: ClipboardCheck,
    ruta: `${base}/asistencias`,
    color: "bg-emerald-100 text-emerald-600",
    activo: true,
  },
  {
    titulo: "Finanzas",
    descripcion: "Administrar pagos, donaciones e ingresos.",
    icono: Wallet,
    ruta: `${base}/finanzas`,
    color: "bg-teal-100 text-teal-600",
    activo: true,
  },
  {
    titulo: "Clases",
    descripcion: "Organizar clases, estudiantes y docentes.",
    icono: BookOpen,
    ruta: `${base}/clases`,
    color: "bg-sky-100 text-sky-600",
    activo: true,
  },
  {
    titulo: "Mi perfil y calendario",
    descripcion: "Gestionar datos personales, seguridad y actividades.",
    icono: UserCircle,
    ruta: `${base}/perfil`,
    color: "bg-purple-100 text-purple-600",
    activo: true,
  },
];

const modulosSuperadmin = [
  {
    titulo: "Administradores",
    descripcion:
      "Crear cuentas administrativas y controlar sus accesos.",
    icono: ShieldCheck,
    ruta: `${base}/administradores`,
    color: "bg-green-100 text-green-700",
    activo: true,
  },
  ...modulos,
];

/* =========================================
   PANEL EXCLUSIVO DEL SUPERADMIN
========================================= */

function PanelSuperadmin({
  nombre,
  cerrarSesion,
}: {
  nombre: string;
  cerrarSesion: () => void;
}) {
  return (
    <main className="min-h-screen bg-[#0b1120] text-slate-100">

      {/* ENCABEZADO */}

      <header className="border-b border-slate-800 bg-[#0f172a]">

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-4">

            <div className="w-12 h-12 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center">

              <Terminal
                size={27}
                className="text-emerald-400"
              />

            </div>

            <div>

              <h1 className="font-mono text-lg sm:text-xl font-bold">
                ECV / Superadmin
              </h1>

              <p className="text-xs text-slate-400 mt-1">
                Centro de control institucional
              </p>

            </div>

          </div>

          <div className="flex items-center gap-3">

            <Notificaciones />

            <button
              type="button"
              onClick={cerrarSesion}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 transition text-sm"
              aria-label="Cerrar sesión"
            >

              <LogOut size={18} />

              <span className="hidden sm:inline">
                Cerrar sesión
              </span>

            </button>

          </div>

        </div>

      </header>

      {/* CONTENIDO PRINCIPAL */}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">

        {/* IDENTIDAD DE LA SESIÓN */}

        <section className="rounded-2xl border border-slate-800 bg-[#111827] p-6">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>

              <p className="text-sm font-mono text-emerald-400">
                &gt; Sesión de superadministración
              </p>

              <h2 className="text-2xl sm:text-3xl font-bold mt-3">
                {nombre}
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Escuela Cristiana de Vacaciones 2027
              </p>

            </div>

            <span className="inline-flex items-center gap-2 border border-emerald-500/30 rounded-lg px-4 py-2 bg-emerald-500/10 text-emerald-400 font-mono text-xs">

              <ShieldCheck size={17} />

              SUPERADMIN

            </span>

          </div>

        </section>

        {/* MÓDULOS */}

        <section>

          <div className="flex items-center justify-between flex-wrap gap-3 mb-5">

            <h2 className="font-mono font-bold text-lg">
              Módulos del sistema
            </h2>

            <Link
              href="/ministerio-infantil/ecv"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-slate-400 hover:text-emerald-400"
            >

              Ver página pública

              <ExternalLink size={15} />

            </Link>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

            {modulosSuperadmin
              .filter((modulo) => modulo.activo)
              .map((modulo) => {

                const Icono = modulo.icono;

                return (

                  <Link
                    key={modulo.ruta}
                    href={modulo.ruta}
                    className="group rounded-xl border border-slate-800 bg-[#111827] p-5 hover:border-emerald-500/50 hover:bg-slate-800/70 transition flex flex-col"
                  >

                    <div className="flex items-center justify-between mb-4">

                      <div className="w-11 h-11 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">

                        <Icono size={23} />

                      </div>

                      <ArrowRight
                        size={18}
                        className="text-slate-500 group-hover:text-emerald-400 transition"
                      />

                    </div>

                    <h3 className="font-semibold font-mono">
                      {modulo.titulo}
                    </h3>

                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      {modulo.descripcion}
                    </p>

                  </Link>

                );
              })}

          </div>

        </section>

        {/* AUDITORÍA */}

        <section className="space-y-4">

          <div className="flex items-center gap-3">

            <Activity
              size={21}
              className="text-emerald-400"
            />

            <h2 className="text-lg font-bold font-mono">
              Actividad del sistema
            </h2>

          </div>

          <ConsolaAuditoria />

        </section>

        <footer className="border-t border-slate-800 pt-5 pb-2 text-center font-mono text-xs text-slate-500">
          ECV 2027 / Superadministración
        </footer>

      </div>

    </main>
  );
}

/* =========================================
   DASHBOARD PRINCIPAL SEGÚN EL ROL
========================================= */

export default function DashboardPage() {

  const usuario = useAuth();
  const router = useRouter();

  if (!usuario) return null;

  // SUPERADMIN: PANEL EXCLUSIVO

  if (usuario.rol === "superadmin") {

    return (
      <PanelSuperadmin
        nombre={usuario.nombre}
        cerrarSesion={() => logout(router)}
      />
    );

  }

  // ADMIN Y DOCENTE: PANEL HABITUAL

  const modulosVisibles =
    usuario.rol === "admin"
      ? modulos
      : usuario.rol === "docente"
        ? modulos.filter((modulo) =>
            [
              "Estudiantes",
              "Asistencia",
              "Mi perfil y calendario",
            ].includes(modulo.titulo)
          )
        : [];

  return (

    <main className="min-h-screen bg-slate-100 text-slate-800">

      <header className="bg-[#142b48] text-white shadow-md">

        <div className="max-w-7xl mx-auto px-5 py-4 flex items-center justify-between gap-3">

          <div className="flex items-center gap-3">

            <img
              src="/logo-mm.jpg"
              alt="Ministerio Infantil"
              className="w-11 h-11 rounded-xl object-cover"
            />

            <div>

              <h1 className="font-bold text-sm sm:text-lg">
                Ministerio Infantil
              </h1>

              <p className="text-xs text-blue-200">
                ECV 2027
              </p>

            </div>

          </div>

          <div className="flex items-center gap-3">

            <Notificaciones />

            <button
              type="button"
              onClick={() => logout(router)}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg transition"
              aria-label="Cerrar sesión"
            >

              <LogOut size={18} />

              <span className="hidden sm:inline text-sm">
                Cerrar sesión
              </span>

            </button>

          </div>

        </div>

      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">

        {/* BIENVENIDA */}

        <section className="bg-gradient-to-r from-blue-100 to-sky-50 border border-blue-200 rounded-2xl p-5 sm:p-7">

          <div className="flex items-center gap-4">

            <div className="w-14 h-14 shrink-0 rounded-full bg-blue-700 text-white flex items-center justify-center text-xl font-bold">

              {usuario.nombre.charAt(0).toUpperCase()}

            </div>

            <div>

              <p className="text-sm text-slate-600">
                Bienvenido de nuevo
              </p>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                {usuario.nombre}
              </h2>

              <p className="text-xs sm:text-sm text-blue-700 mt-1">
                {usuario.rol === "admin"
                  ? "Administrador"
                  : "Docente"}
                {" · "}
                Escuela Cristiana de Vacaciones 2027
              </p>

            </div>

          </div>

        </section>

        {/* MÓDULOS DEL USUARIO */}

        <section>

          <div className="mb-5">

            <h2 className="text-xl font-bold">
              Gestión del sistema
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Seleccioná un módulo para continuar.
            </p>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

            {modulosVisibles
              .filter((modulo) => modulo.activo)
              .map((modulo) => {

                const Icono = modulo.icono;

                return (

                  <Link
                    key={modulo.ruta}
                    href={modulo.ruta}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg hover:border-blue-300 transition flex flex-col"
                  >

                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${modulo.color}`}
                    >

                      <Icono
                        size={25}
                        strokeWidth={1.8}
                      />

                    </div>

                    <h3 className="text-lg font-semibold">
                      {modulo.titulo}
                    </h3>

                    <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                      {modulo.descripcion}
                    </p>

                    <div className="mt-auto pt-6 flex items-center justify-between">

                      <span className="text-sm font-semibold text-blue-700">
                        Abrir módulo
                      </span>

                      <ArrowRight
                        size={18}
                        className="text-blue-700"
                      />

                    </div>

                  </Link>

                );
              })}

          </div>

        </section>

        <footer className="text-center text-xs text-slate-400 py-4">
          Ministerio Infantil | ECV 2027
        </footer>

      </div>

    </main>

  );
}
