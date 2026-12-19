// frontend/app/ministerio-infantil/ecv/page.tsx
import Image from "next/image";
import Link from "next/link";
import { costoECV } from "@/lib/costoECV";
import type { Metadata } from "next";

import {
  Droplets,
  CalendarDays,
  Wallet,
  MapPin,
  Users,
  BookOpen,
  Gamepad2,
  Palette,
  ArrowRight,
  Lock,
} from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Escuela Cristiana de Vacaciones | Villa Celina",
  description:
    "Conocé la Escuela Cristiana de Vacaciones del Ministerio Infantil de la Iglesia Adventista de Villa Celina.",
};

const BASE = "/ministerio-infantil/ecv";

interface Edicion {
  id: number;
  anio: number;
  nombre: string;
  tematica: string | null;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  lugar: string | null;
  portada_url: string | null;
  inscripciones_abiertas: boolean;
  costo_inscripcion?: string | null;
}

/* =========================================
   OBTENER EDICIÓN ACTIVA
========================================= */

async function obtenerEdicion(): Promise<Edicion | null> {
  try {
    const api = process.env.NEXT_PUBLIC_API_URL;

    if (!api) return null;

    const res = await fetch(
      `${api.replace(/\/+$/, "")}${BASE}/ediciones/activa`,
      {
        cache: "no-store",
      }
    );

    if (!res.ok) return null;

    return await res.json();

  } catch {
    return null;
  }
}

/* =========================================
   FORMATEAR FECHAS
========================================= */

function fechaLocal(fecha: string | null) {
  if (!fecha) return null;

  const valor = new Date(
    `${fecha.split("T")[0]}T00:00:00Z`
  );

  if (Number.isNaN(valor.getTime())) {
    return null;
  }

  return valor.toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function obtenerPortada(ruta: string | null | undefined) {
  if (!ruta) return null;

  // Por ahora solo permitimos imágenes locales del proyecto.
  if (
    !/^\/[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp)$/i.test(ruta)
  ) {
    return null;
  }

  return ruta;
}

/* =========================================
   BOTÓN DE INSCRIPCIÓN
========================================= */

function BotonInscripcion({
  abiertas,
}: {
  abiertas: boolean;
}) {

  if (!abiertas) {

    return (
      <button
        type="button"
        disabled
        className="inline-flex items-center justify-center gap-3 rounded-full bg-white/15 border border-white/30 px-8 py-4 text-white font-semibold cursor-not-allowed"
      >
        <Lock size={19} />

        Inscripciones no disponibles
      </button>
    );

  }

  return (

    <Link
      href={`${BASE}/inscripcion`}
      className="inline-flex items-center justify-center gap-3 rounded-full bg-white px-8 py-4 text-blue-900 font-bold shadow-lg hover:bg-cyan-50 transition"
    >

      Inscribirme

      <ArrowRight size={21} />

    </Link>

  );
}

/* =========================================
   PÁGINA PÚBLICA
========================================= */

export default async function Home() {

  const edicion = await obtenerEdicion();

  const abiertas =
    edicion?.inscripciones_abiertas === true;

  const tematica =
    edicion?.tematica || "Escuela Cristiana de Vacaciones";

  const anio = edicion?.anio;

  const inicio = fechaLocal(
    edicion?.fecha_inicio ?? null
  );

  const fin = fechaLocal(
    edicion?.fecha_fin ?? null
  );

  const portada = obtenerPortada(edicion?.portada_url);

  const fechaEvento =
    inicio && fin
      ? `${inicio} al ${fin}`
      : inicio || fin || "Próximamente";

  const actividades = [
    {
      titulo: "Historias bíblicas",
      descripcion:
        "Descubrir el amor de Dios a través de la Biblia.",
      icono: BookOpen,
      color: "bg-blue-100 text-blue-700",
    },
    {
      titulo: "Juegos y dinámicas",
      descripcion:
        "Compartir momentos de alegría y aprendizaje.",
      icono: Gamepad2,
      color: "bg-emerald-100 text-emerald-700",
    },
    {
      titulo: "Actividades creativas",
      descripcion:
        "Aprender y expresar enseñanzas de la fe con creatividad.",
      icono: Palette,
      color: "bg-cyan-100 text-cyan-700",
    },
  ];

  return (

    <main className="min-h-screen bg-sky-50 text-slate-800">

      {/* ENCABEZADO */}

      <header className="bg-[#103b59] text-white">

        <div className="max-w-6xl mx-auto px-5 py-4 flex items-center justify-between gap-4">

          <div className="flex items-center gap-3">

            <Image
              src="/logo-mm.jpg"
              alt="Ministerio Infantil"
              width={52}
              height={52}
              className="rounded-xl object-cover"
            />

            <div>

              <p className="font-bold">
                Ministerio Infantil
              </p>

              <p className="text-xs sm:text-sm text-cyan-100">
                IASD Villa Celina
              </p>

            </div>

          </div>

          <a
            href="#informacion"
            className="text-sm text-white hover:text-cyan-200 transition"
          >
            Información
          </a>

        </div>

      </header>

      {/* PRESENTACIÓN PRINCIPAL */}

      <section className="relative overflow-hidden bg-gradient-to-br from-[#0c3558] via-[#087ba5] to-teal-500 text-white">

        <div className="relative max-w-6xl mx-auto px-6 py-20 sm:py-28">

          <div
            className={
              portada
                ? "grid md:grid-cols-2 gap-10 items-center"
                : "max-w-3xl mx-auto text-center"
            }
          >

            <div>

              <Droplets
                size={68}
                strokeWidth={1.5}
                className={`mb-6 text-cyan-200 ${
                  portada ? "" : "mx-auto"
                }`}
              />

              <p className="text-sm sm:text-lg text-cyan-100 font-medium">
                Escuela Cristiana de Vacaciones
              </p>

              <h1 className="text-5xl sm:text-7xl font-extrabold leading-tight mt-4">
                {tematica}
              </h1>

              {anio && (

                <p className="text-3xl sm:text-4xl font-bold text-cyan-100 mt-3">
                  {anio}
                </p>

              )}

              <p className="max-w-xl mx-auto mt-6 text-lg leading-relaxed text-white/90">

                Un espacio para descubrir el amor de Jesús,
                compartir y crecer en la fe.

              </p>

              <div className="mt-9">

                <BotonInscripcion abiertas={abiertas} />

                {!abiertas && (

                  <p className="text-sm mt-4 text-cyan-100">

                    {edicion
                      ? "Las inscripciones todavía no están habilitadas."
                      : "No pudimos consultar la disponibilidad. Volvé a intentarlo más tarde."}

                  </p>

                )}

              </div>

            </div>

            {/* PORTADA OFICIAL CUANDO ESTÉ DISPONIBLE */}

            {portada && (

              <Image
                src={portada}
                alt={`Portada de ${tematica}`}
                width={800}
                height={600}
                className="w-full h-auto rounded-3xl shadow-2xl"
                priority
              />

            )}

          </div>

        </div>

      </section>

      {/* INFORMACIÓN GENERAL */}

      <section
        id="informacion"
        className="max-w-6xl mx-auto px-5 py-14 sm:py-20"
      >

        <h2 className="text-3xl font-bold text-center text-[#103b59] mb-9">
          Información del evento
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">

          <article className="bg-white border border-sky-100 rounded-2xl p-7 text-center shadow-sm">

            <CalendarDays
              size={35}
              className="mx-auto text-blue-600 mb-4"
            />

            <h3 className="font-bold text-lg">
              Fecha del evento
            </h3>

            <p className="text-slate-600 mt-3">
              {fechaEvento}
            </p>

          </article>

          <article className="bg-white border border-sky-100 rounded-2xl p-7 text-center shadow-sm">

            <MapPin
              size={35}
              className="mx-auto text-blue-600 mb-4"
            />

            <h3 className="font-bold text-lg">
              Lugar
            </h3>

            <p className="text-slate-600 mt-3">
              {edicion?.lugar || "Lugar a confirmar"}
            </p>

          </article>

          <article className="bg-white border border-sky-100 rounded-2xl p-7 text-center shadow-sm">

            <Users
              size={35}
              className="mx-auto text-blue-600 mb-4"
            />

            <h3 className="font-bold text-lg">
              Participantes
            </h3>

            <p className="text-slate-600 mt-3">
              Edades y horarios a confirmar.
            </p>

          </article>

          <article className="bg-white border border-sky-100 rounded-2xl p-7 text-center shadow-sm">
            <Wallet size={35} className="mx-auto text-blue-600 mb-4" />
            <h3 className="font-bold text-lg">Costo de inscripción</h3>
            <p className="mt-3 text-slate-600">{costoECV(edicion?.costo_inscripcion)}</p>
          </article>
        </div>

      </section>

      {/* PROPUESTA DE ACTIVIDADES */}

      <section className="bg-white border-y border-sky-100 py-16">

        <div className="max-w-6xl mx-auto px-5">

          <h2 className="text-3xl sm:text-4xl font-bold text-center text-[#103b59]">
            Aprender, compartir y crecer
          </h2>

          <p className="text-center text-slate-600 mt-4 max-w-2xl mx-auto">
            La Escuela Cristiana de Vacaciones busca acercar
            a los niños a Jesús mediante experiencias de
            aprendizaje y compañerismo.
          </p>

          <div className="grid md:grid-cols-3 gap-6 mt-10">

            {actividades.map((actividad) => {

              const Icono = actividad.icono;

              return (

                <article
                  key={actividad.titulo}
                  className="rounded-2xl bg-sky-50 border border-sky-100 p-7"
                >

                  <div
                    className={`w-14 h-14 rounded-xl flex items-center justify-center ${actividad.color}`}
                  >

                    <Icono size={28} />

                  </div>

                  <h3 className="font-bold text-xl mt-5">
                    {actividad.titulo}
                  </h3>

                  <p className="text-slate-600 leading-relaxed mt-3">
                    {actividad.descripcion}
                  </p>

                </article>

              );
            })}

          </div>

        </div>

      </section>

      {/* INSCRIPCIONES */}

      <section className="bg-gradient-to-r from-[#0c3558] to-[#087ba5] px-6 py-20 text-center text-white">

        <Droplets
          size={45}
          className="mx-auto text-cyan-200 mb-4"
        />

        <h2 className="text-3xl sm:text-4xl font-extrabold">

          {abiertas
            ? "Inscripciones abiertas"
            : "Próximamente, inscripciones"}

        </h2>

        <p className="max-w-xl mx-auto mt-5 text-blue-100">

          {abiertas
            ? "El formulario debe ser completado por el padre, madre o tutor responsable del participante."
            : "La información y disponibilidad de las inscripciones se publicarán en esta página."}

        </p>

        <div className="mt-8">

          <BotonInscripcion abiertas={abiertas} />

        </div>

      </section>

      {/* PIE DE PÁGINA */}

      <footer className="bg-[#0c2941] py-10 px-5 text-center text-cyan-100">

        <Image
          src="/logo-mm.jpg"
          alt="Ministerio Infantil"
          width={60}
          height={60}
          className="mx-auto rounded-xl mb-4"
        />

        <p className="font-bold text-white">
          Ministerio Infantil
        </p>

        <p className="text-sm mt-2">
          Iglesia Adventista del Séptimo Día
        </p>

        <p className="text-sm mt-1">
          Villa Celina
        </p>

      </footer>

    </main>

  );
}