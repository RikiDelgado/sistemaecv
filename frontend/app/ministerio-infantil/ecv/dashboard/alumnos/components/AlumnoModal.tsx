//frontend/app/ministerio-infantil/ecv/dashboard/alumnos/components/AlumnoModal.tsx

"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import toast from "react-hot-toast";

import {
  X,
  User,
  Users,
  HeartPulse,
  BookOpen,
  LoaderCircle,
} from "lucide-react";

const API = "/ministerio-infantil/ecv/alumnos";

interface Clase {
  id: number;
  nombre: string;
  activo: boolean;
  capacidad_maxima: number;
  cantidad_alumnos?: number;
}

const formularioInicial = {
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
  clase_id: "",
};

type Formulario = typeof formularioInicial;

type AlumnoEditable = Partial<
  Omit<Formulario, "clase_id">
> & {
  id: number;
  clase_id: number | null;
};

type Props = {
  abierto: boolean;
  onCerrar: () => void;
  onGuardado: () => void | Promise<void>;
  alumno?: AlumnoEditable | null;
  clases: Clase[];
};

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-3 outline-none focus:ring-2 focus:ring-blue-500";

export default function AlumnoModal({
  abierto,
  onCerrar,
  onGuardado,
  alumno,
  clases,
}: Props) {
  const [form, setForm] =
    useState<Formulario>(formularioInicial);

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!abierto) return;

    setError("");

    if (alumno) {
      setForm({
        nombre: alumno.nombre ?? "",
        apellido: alumno.apellido ?? "",
        dni: alumno.dni ?? "",
        fecha_nacimiento:
          alumno.fecha_nacimiento?.split("T")[0] ?? "",
        genero: alumno.genero ?? "",
        direccion: alumno.direccion ?? "",
        talle_remera: alumno.talle_remera ?? "",
        tutor_nombre: alumno.tutor_nombre ?? "",
        tutor_apellido: alumno.tutor_apellido ?? "",
        tutor_telefono: alumno.tutor_telefono ?? "",
        alergia_medicamento:
          alumno.alergia_medicamento ?? false,
        alergia_medicamento_detalle:
          alumno.alergia_medicamento_detalle ?? "",
        alergia_alimento:
          alumno.alergia_alimento ?? false,
        alergia_alimento_detalle:
          alumno.alergia_alimento_detalle ?? "",
        clase_id: String(alumno.clase_id ?? ""),
      });
    } else {
      setForm({ ...formularioInicial });
    }
  }, [abierto, alumno]);

  function cambiar(
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target;

    const nuevoValor =
      e.target instanceof HTMLInputElement &&
      e.target.type === "checkbox"
        ? e.target.checked
        : value;

    setForm((prev) => ({
      ...prev,
      [name]: nuevoValor,
    }));
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (guardando) return;

    setError("");

    if (!form.nombre.trim() || !form.apellido.trim()) {
      setError("Ingresá el nombre y apellido");
      return;
    }

    if (!/^\d{5,15}$/.test(form.dni.trim())) {
      setError("Ingresá un DNI válido");
      return;
    }

    setGuardando(true);

    try {
      const {
        clase_id: claseSeleccionada,
        ...datos
      } = form;

      const claseId = claseSeleccionada
        ? Number(claseSeleccionada)
        : null;

      const payload = {
        ...datos,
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

        ...(
          !alumno || claseId !== alumno.clase_id
            ? { clase_id: claseId }
            : {}
        ),
      };

      await apiFetch(
        alumno ? `${API}/${alumno.id}` : `${API}/manual`,
        {
          method: alumno ? "PUT" : "POST",
          body: JSON.stringify(payload),
        }
      );

      toast.success(
        alumno
          ? "Estudiante actualizado"
          : "Estudiante inscripto correctamente"
      );

      onCerrar();

      await onGuardado();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al guardar estudiante"
      );
    } finally {
      setGuardando(false);
    }
  }

  if (!abierto) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-alumno"
        className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl"
      >

        <div className="bg-[#142b48] text-white p-5 flex items-center justify-between rounded-t-2xl">

          <div>
            <h2 id="titulo-alumno" className="text-xl font-bold">
              {alumno ? "Editar estudiante" : "Nuevo estudiante"}
            </h2>

            <p className="text-sm text-blue-200">
              Escuela Cristiana de Vacaciones 2027
            </p>
          </div>

          <button
            type="button"
            aria-label="Cerrar"
            disabled={guardando}
            onClick={onCerrar}
          >
            <X size={24} />
          </button>

        </div>

        <form onSubmit={guardar} className="p-6 space-y-6">

          <section className="space-y-3">

            <h3 className="font-bold flex items-center gap-2">
              <User size={19} className="text-blue-700" />
              Información personal
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              <label className="text-sm">
                Nombre *
                <input
                  name="nombre"
                  value={form.nombre}
                  onChange={cambiar}
                  required
                  className={inputClass}
                />
              </label>

              <label className="text-sm">
                Apellido *
                <input
                  name="apellido"
                  value={form.apellido}
                  onChange={cambiar}
                  required
                  className={inputClass}
                />
              </label>

              <label className="text-sm">
                DNI *
                <input
                  name="dni"
                  value={form.dni}
                  onChange={cambiar}
                  inputMode="numeric"
                  pattern="[0-9]{5,15}"
                  required
                  className={inputClass}
                />
              </label>

              <label className="text-sm">
                Fecha de nacimiento *
                <input
                  type="date"
                  name="fecha_nacimiento"
                  value={form.fecha_nacimiento}
                  onChange={cambiar}
                  required
                  className={inputClass}
                />
              </label>

              <label className="text-sm">
                Sexo *
                <select
                  name="genero"
                  value={form.genero}
                  onChange={cambiar}
                  required
                  className={inputClass}
                >
                  <option value="">Seleccionar</option>
                  <option value="M">Masculino</option>
                  <option value="F">Femenino</option>
                </select>
              </label>

              <label className="text-sm">
                Talle de remera
                <input
                  name="talle_remera"
                  value={form.talle_remera}
                  onChange={cambiar}
                  className={inputClass}
                />
              </label>

              <label className="text-sm md:col-span-2">
                Dirección
                <input
                  name="direccion"
                  value={form.direccion}
                  onChange={cambiar}
                  className={inputClass}
                />
              </label>

            </div>
          </section>

          <section className="border-t pt-5 space-y-3">

            <h3 className="font-bold flex items-center gap-2">
              <Users size={19} className="text-blue-700" />
              Información del tutor
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              <label className="text-sm">
                Nombre del tutor *
                <input
                  name="tutor_nombre"
                  value={form.tutor_nombre}
                  onChange={cambiar}
                  required
                  className={inputClass}
                />
              </label>

              <label className="text-sm">
                Apellido del tutor *
                <input
                  name="tutor_apellido"
                  value={form.tutor_apellido}
                  onChange={cambiar}
                  required
                  className={inputClass}
                />
              </label>

              <label className="text-sm md:col-span-2">
                Teléfono
                <input
                  type="tel"
                  name="tutor_telefono"
                  value={form.tutor_telefono}
                  onChange={cambiar}
                  className={inputClass}
                />
              </label>

            </div>
          </section>

          <section className="border-t pt-5 space-y-4">

            <h3 className="font-bold flex items-center gap-2">
              <HeartPulse size={19} className="text-blue-700" />
              Información de salud
            </h3>

            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                name="alergia_medicamento"
                checked={form.alergia_medicamento}
                onChange={cambiar}
                className="w-4 h-4 accent-blue-700"
              />
              ¿Tiene alergia a medicamentos?
            </label>

            {form.alergia_medicamento && (
              <input
                name="alergia_medicamento_detalle"
                value={form.alergia_medicamento_detalle}
                onChange={cambiar}
                placeholder="Indicar medicamento"
                required
                className={inputClass}
              />
            )}

            <label className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                name="alergia_alimento"
                checked={form.alergia_alimento}
                onChange={cambiar}
                className="w-4 h-4 accent-blue-700"
              />
              ¿Tiene alergia a alimentos?
            </label>

            {form.alergia_alimento && (
              <input
                name="alergia_alimento_detalle"
                value={form.alergia_alimento_detalle}
                onChange={cambiar}
                placeholder="Indicar alimento"
                required
                className={inputClass}
              />
            )}

          </section>

          <section className="border-t pt-5 space-y-3">

            <h3 className="font-bold flex items-center gap-2">
              <BookOpen size={19} className="text-blue-700" />
              Asignación de clase
            </h3>

            <select
              aria-label="Clase asignada"
              name="clase_id"
              value={form.clase_id}
              onChange={cambiar}
              className={inputClass}
            >
              <option value="">Sin clase asignada</option>

              {clases
                .filter(
                  (c) => c.activo || c.id === alumno?.clase_id
                )
                .map((c) => {
                  const llena =
                    c.cantidad_alumnos !== undefined &&
                    c.cantidad_alumnos >= c.capacidad_maxima;

                  return (
                    <option
                      key={c.id}
                      value={c.id}
                      disabled={
                        llena && c.id !== alumno?.clase_id
                      }
                    >
                      {c.nombre}

                      {c.cantidad_alumnos !== undefined
                        ? ` (${c.cantidad_alumnos}/${c.capacidad_maxima})`
                        : ""}

                      {!c.activo ? " - Inactiva" : ""}
                      {llena ? " - Completa" : ""}
                    </option>
                  );
                })}
            </select>

            <p className="text-xs text-slate-500">
              También podés asignar una clase posteriormente.
            </p>

          </section>

          {error && (
            <div
              role="alert"
              className="bg-red-50 text-red-700 border border-red-200 p-3 rounded-xl text-sm"
            >
              {error}
            </div>
          )}

          <div className="border-t pt-5 flex flex-col-reverse sm:flex-row justify-end gap-3">

            <button
              type="button"
              disabled={guardando}
              onClick={onCerrar}
              className="bg-slate-100 rounded-xl px-5 py-3"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={guardando}
              className="bg-blue-700 text-white rounded-xl px-5 py-3 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {guardando && (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              )}

              {guardando
                ? "Guardando..."
                : "Guardar estudiante"}
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}