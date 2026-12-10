// frontend/app/ministerio-infantil/ecv/page.tsx
import Link from "next/link";
import { Droplets, CalendarDays, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

const BASE = "/ministerio-infantil/ecv";

async function obtenerEdicion() {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}${BASE}/ediciones/activa`,
      { cache: "no-store" }
    );

    if (!res.ok) return null;

    return await res.json();
  } catch {
    return null;
  }
}

function fechaLocal(fecha: string) {
  return new Date(
    `${fecha.split("T")[0]}T00:00:00`
  ).toLocaleDateString("es-AR");
}

export default async function Home() {
  const edicion = await obtenerEdicion();

  return (
    <main className="min-h-screen bg-slate-100 text-slate-800">

      <header className="bg-[#142b48] text-white p-5">
        <div className="max-w-6xl mx-auto flex items-center gap-3">

          <img
            src="/logo-mm.jpg"
            alt="Ministerio Infantil"
            className="w-12 h-12 rounded-xl object-cover"
          />

          <div>
            <h1 className="font-bold">Ministerio Infantil</h1>
            <p className="text-sm text-blue-200">
              Iglesia Adventista - Villa Celina
            </p>
          </div>

        </div>
      </header>

      <section className="bg-gradient-to-br from-[#142b48] to-cyan-700 text-white text-center px-6 py-20">

        <Droplets
          size={70}
          className="mx-auto mb-6 text-cyan-200"
        />

        <p className="text-lg text-cyan-100">
          Escuela Cristiana de Vacaciones
        </p>

        <h2 className="text-5xl sm:text-7xl font-extrabold my-5">
          {edicion?.tematica || "ECV"}
        </h2>

        <p className="text-3xl font-bold">
          {edicion?.anio || ""}
        </p>

        <p className="max-w-xl mx-auto mt-6 text-blue-100">
          Un espacio para aprender de Jesús,
          compartir y crecer en la fe.
        </p>

        <div className="mt-8">

          {edicion?.inscripciones_abiertas ? (
            <Link
              href={`${BASE}/inscripcion`}
              className="inline-block bg-white text-blue-800 font-bold px-8 py-4 rounded-xl"
            >
              Inscribite acá
            </Link>
          ) : (
            <p className="text-cyan-100 font-medium">
              Inscripciones no disponibles
            </p>
          )}

        </div>

      </section>

      <section className="max-w-4xl mx-auto p-6 grid sm:grid-cols-2 gap-5">

        <article className="bg-white rounded-2xl p-6 text-center">
          <CalendarDays
            className="mx-auto text-blue-700 mb-3"
            size={32}
          />

          <h3 className="font-bold">Fecha del evento</h3>

          <p className="text-slate-600 mt-2">
            {edicion?.fecha_inicio && edicion?.fecha_fin
              ? `${fechaLocal(edicion.fecha_inicio)} al ${fechaLocal(edicion.fecha_fin)}`
              : "Próximamente"}
          </p>
        </article>

        <article className="bg-white rounded-2xl p-6 text-center">
          <MapPin
            className="mx-auto text-blue-700 mb-3"
            size={32}
          />

          <h3 className="font-bold">Lugar</h3>

          <p className="text-slate-600 mt-2">
            {edicion?.lugar || "Iglesia Adventista de Villa Celina"}
          </p>
        </article>

      </section>

      <footer className="bg-[#142b48] text-blue-100 text-center p-8">
        Ministerio Infantil · IASD Villa Celina
      </footer>

    </main>
  );
}