// frontend/app/ministerio-infantil/ecv/inscripcion/page.tsx
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { costoECV } from "@/lib/costoECV";

import {
  Droplets,
  User,
  Users,
  HeartPulse,
  CheckCircle,
  LoaderCircle,
  ArrowLeft,
  Lock,
} from "lucide-react";

const BASE = "/ministerio-infantil/ecv";

const API = `${process.env.NEXT_PUBLIC_API_URL}${BASE}`;

interface Edicion {
  id: number;
  anio: number;
  nombre: string;
  tematica: string | null;
  lugar: string | null;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  portada_url: string | null;
  inscripciones_abiertas: boolean;
  costo_inscripcion?: string | null;
}

const inicial = {
  nombre: "",
  apellido: "",
  dni: "",
  fecha_nacimiento: "",
  genero: "",
  direccion: "",
  talle_remera: "",
  tutor_nombre: "",
  tutor_apellido: "",
  tutor_telefono: "",
  alergia_medicamento: false,
  alergia_medicamento_detalle: "",
  alergia_alimento: false,
  alergia_alimento_detalle: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-300 p-3 mt-1 bg-white outline-none focus:ring-2 focus:ring-blue-500";

export default function InscripcionECV() {
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [form, setForm] = useState(inicial);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [exito, setExito] = useState(false);
  const [autorizacion, setAutorizacion] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargarEdicion() {
      try {
        const res = await fetch(`${API}/ediciones/activa`, {
          cache: "no-store",
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(
            data.error || "No hay una edición disponible"
          );
        }

        setEdicion(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo cargar la inscripción"
        );
      } finally {
        setCargando(false);
      }
    }

    cargarEdicion();
  }, []);

  function cambiar(
    campo: keyof typeof inicial,
    valor: string | boolean
  ) {
    setForm((prev) => ({
      ...prev,
      [campo]: valor,
    }));
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (
      guardando ||
      !edicion?.inscripciones_abiertas ||
      !autorizacion
    ) return;

    setError("");
    setGuardando(true);

    try {
      const res = await fetch(`${API}/alumnos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          autorizacion,
          autorizacion_version: "ecv-inscripcion-v1",
          edicion_id: edicion.id,
          nombre: form.nombre.trim(),
          apellido: form.apellido.trim(),
          dni: form.dni.trim(),
          alergia_medicamento_detalle:
            form.alergia_medicamento
              ? form.alergia_medicamento_detalle
              : "",
          alergia_alimento_detalle:
            form.alergia_alimento
              ? form.alergia_alimento_detalle
              : "",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error || "No se pudo realizar la inscripción"
        );
      }

      setExito(true);
      setForm({ ...inicial });
      setAutorizacion(false);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al enviar la inscripción"
      );
    } finally {
      setGuardando(false);
    }
  }

  const camposPersonales = [
    { campo: "nombre", titulo: "Nombre", requerido: true },
    { campo: "apellido", titulo: "Apellido", requerido: true },
    { campo: "dni", titulo: "DNI", requerido: true },
    {
      campo: "fecha_nacimiento",
      titulo: "Fecha de nacimiento",
      requerido: true,
      tipo: "date",
    },
    {
      campo: "direccion",
      titulo: "Dirección",
      requerido: false,
    },
    {
      campo: "talle_remera",
      titulo: "Talle de remera",
      requerido: false,
    },
  ] as const;

  const camposTutor = [
    { campo: "tutor_nombre", titulo: "Nombre del tutor" },
    { campo: "tutor_apellido", titulo: "Apellido del tutor" },
    { campo: "tutor_telefono", titulo: "Teléfono / WhatsApp" },
  ] as const;

  return (
    <main className="min-h-screen bg-slate-100 text-slate-800">

      <header className="bg-[#142b48] text-white px-5 py-5">
        <div className="max-w-3xl mx-auto flex items-center gap-3">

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

      <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-5">

        <Link
          href={BASE}
          className="inline-flex items-center gap-2 text-blue-700 text-sm"
        >
          <ArrowLeft size={17} />
          Volver al inicio
        </Link>

        <section className="bg-gradient-to-br from-[#142b48] to-cyan-700 text-white rounded-3xl p-8 text-center">

          <Droplets size={48} className="mx-auto mb-4 text-cyan-200" />

          <p className="text-sm text-cyan-100">
            Escuela Cristiana de Vacaciones
          </p>

          <h2 className="text-4xl font-extrabold mt-2">
            {edicion?.tematica || "ECV"}
          </h2>

          <p className="text-xl mt-2">
            {edicion?.anio || ""}
          </p>

          {edicion && <p className="mt-3 text-sm font-semibold">{costoECV(edicion.costo_inscripcion)}</p>}
          {edicion?.fecha_inicio && edicion?.fecha_fin && (
            <p className="mt-2 text-sm text-cyan-100">
              {edicion.fecha_inicio.split("T")[0].split("-").reverse().join("/")} al {edicion.fecha_fin.split("T")[0].split("-").reverse().join("/")}
            </p>
          )}
          {edicion?.lugar && (
            <p className="text-sm mt-3 text-cyan-100">
              {edicion.lugar}
            </p>
          )}

        </section>

        {cargando ? (
          <div className="bg-white rounded-2xl p-10 flex justify-center gap-3">
            <LoaderCircle className="animate-spin" />
            Cargando inscripción...
          </div>
        ) : exito ? (
          <section className="bg-white rounded-2xl p-8 text-center space-y-4">

            <CheckCircle
              size={64}
              className="mx-auto text-emerald-600"
            />

            <h2 className="text-2xl font-bold">
              ¡Inscripción realizada con éxito!
            </h2>

            <p className="text-slate-600">
              Gracias por inscribir a tu hijo/a.
              Nos pondremos en contacto por WhatsApp
              para brindarte más información.
            </p>

            <p className="font-semibold text-blue-700">
              ¡Que Dios los bendiga!
            </p>

            <button
              onClick={() => setExito(false)}
              className="bg-blue-700 text-white rounded-xl px-5 py-3"
            >
              Realizar otra inscripción
            </button>

          </section>
        ) : !edicion?.inscripciones_abiertas ? (
          <section className="bg-white rounded-2xl p-8 text-center space-y-4">

            <Lock size={40} className="mx-auto text-slate-500" />

            <h2 className="text-xl font-bold">
              Inscripciones no disponibles
            </h2>

            <p className="text-slate-600">
              {error || "Las inscripciones se encuentran cerradas."}
            </p>

          </section>
        ) : (
          <form
            onSubmit={guardar}
            className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 space-y-7"
          >

            <div>
              <h2 className="text-2xl font-bold">
                Formulario de inscripción
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Debe ser completado por el padre, madre o tutor.
              </p>
            </div>

            <section className="space-y-4">

              <h3 className="font-bold flex items-center gap-2">
                <User size={20} className="text-blue-700" />
                Información personal
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {camposPersonales.map((c) => (
                  <label key={c.campo} className="text-sm">
                    {c.titulo} {c.requerido ? "*" : ""}

                    <input
                      type={
                        "tipo" in c ? c.tipo : "text"
                      }
                      value={form[c.campo]}
                      onChange={(e) =>
                        cambiar(c.campo, e.target.value)
                      }
                      required={c.requerido}
                      inputMode={
                        c.campo === "dni" ? "numeric" : undefined
                      }
                      pattern={
                        c.campo === "dni"
                          ? "[0-9]{5,15}"
                          : undefined
                      }
                      className={inputClass}
                    />
                  </label>
                ))}

                <label className="text-sm">
                  Sexo *

                  <select
                    value={form.genero}
                    onChange={(e) =>
                      cambiar("genero", e.target.value)
                    }
                    required
                    className={inputClass}
                  >
                    <option value="">Seleccionar</option>
                    <option value="M">Masculino</option>
                    <option value="F">Femenino</option>
                  </select>
                </label>

              </div>
            </section>

            <section className="border-t pt-5 space-y-4">

              <h3 className="font-bold flex items-center gap-2">
                <Users size={20} className="text-blue-700" />
                Información del tutor
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {camposTutor.map((c) => (
                  <label key={c.campo} className="text-sm">
                    {c.titulo} *

                    <input
                      type={
                        c.campo === "tutor_telefono"
                          ? "tel"
                          : "text"
                      }
                      value={form[c.campo]}
                      onChange={(e) =>
                        cambiar(c.campo, e.target.value)
                      }
                      required
                      className={inputClass}
                    />
                  </label>
                ))}

              </div>
            </section>

            <section className="border-t pt-5 space-y-4">

              <h3 className="font-bold flex items-center gap-2">
                <HeartPulse size={20} className="text-blue-700" />
                Información de salud
              </h3>

              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.alergia_medicamento}
                  onChange={(e) =>
                    cambiar(
                      "alergia_medicamento",
                      e.target.checked
                    )
                  }
                />
                ¿Tiene alergia a medicamentos?
              </label>

              {form.alergia_medicamento && (
                <input
                  value={form.alergia_medicamento_detalle}
                  onChange={(e) =>
                    cambiar(
                      "alergia_medicamento_detalle",
                      e.target.value
                    )
                  }
                  placeholder="Indicar medicamento"
                  required
                  className={inputClass}
                />
              )}

              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.alergia_alimento}
                  onChange={(e) =>
                    cambiar(
                      "alergia_alimento",
                      e.target.checked
                    )
                  }
                />
                ¿Tiene alergia a alimentos?
              </label>

              {form.alergia_alimento && (
                <input
                  value={form.alergia_alimento_detalle}
                  onChange={(e) =>
                    cambiar(
                      "alergia_alimento_detalle",
                      e.target.value
                    )
                  }
                  placeholder="Indicar alimento"
                  required
                  className={inputClass}
                />
              )}

            </section>

            <section className="bg-slate-50 rounded-xl p-4">

              <label className="flex items-start gap-3 text-sm">

                <input
                  type="checkbox"
                  checked={autorizacion}
                  onChange={(e) =>
                    setAutorizacion(e.target.checked)
                  }
                  required
                  className="mt-1"
                />

                <span>
                  Declaro ser el padre, madre o tutor autorizado
                  y autorizo el uso de los datos proporcionados
                  para gestionar la inscripción, el contacto y
                  los cuidados necesarios durante la ECV.
                </span>

              </label>
            </section>

            {error && (
              <p
                role="alert"
                className="bg-red-50 text-red-700 rounded-xl p-4 text-sm"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={guardando || !autorizacion}
              className="w-full bg-blue-700 text-white rounded-xl py-4 font-semibold disabled:opacity-50 flex justify-center items-center gap-2"
            >
              {guardando && (
                <LoaderCircle className="animate-spin" size={20} />
              )}

              {guardando
                ? "Enviando inscripción..."
                : "Confirmar inscripción"}
            </button>

          </form>
        )}

        <footer className="text-center text-xs text-slate-500 py-5">
          Ministerio Infantil · Iglesia Adventista de Villa Celina
        </footer>

      </div>
    </main>
  );
}