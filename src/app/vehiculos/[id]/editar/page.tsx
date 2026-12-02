"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import Image from "next/image";
import { api } from "@convex/_generated/api";
import { ArrowLeft, Save, Pencil, AlertCircle } from "lucide-react";
import Link from "next/link";
import type { Id } from "@convex/_generated/dataModel";
import { uploadImage } from "@/lib/upload-image";
import {
  anioVehiculoSchema,
  asientosPisoSchema,
  capacidadVehiculoSchema,
  caracteristicasVehiculoSchema,
  descripcionVehiculoSchema,
  fieldErrorFor,
  getConvexErrorMessage,
  getFieldErrors,
  nombreVehiculoSchema,
  patenteVehiculoSchema,
  type FieldErrors,
} from "@/lib/validators";
import { z } from "zod";

type EstadoVehiculo = "OPERATIVO" | "MANTENIMIENTO" | "FUERA_SERVICIO";

const vehiculoSchema = z.object({
  nombre: nombreVehiculoSchema,
  marcaVehiculoId: z.string().trim().max(128, "La marca no es válida."),
  patente: patenteVehiculoSchema,
  tipo: z.string().trim().max(128, "El tipo de vehículo no es válido."),
  capacidad: capacidadVehiculoSchema,
  asientosPiso1: asientosPisoSchema,
  anio: anioVehiculoSchema,
  descripcion: descripcionVehiculoSchema,
  caracteristicas: caracteristicasVehiculoSchema,
}).superRefine(({ capacidad, asientosPiso1 }, context) => {
  if (asientosPiso1 >= capacidad) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["asientosPiso1"],
      message: "Los asientos del piso inferior deben ser menos que la capacidad total.",
    });
  }
});

export default function EditarVehiculoPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const vehiculos = useQuery(api.vehiculos.listar, {}) ?? [];
  const marcas = useQuery(api.marcas_vehiculos.listar, {}) ?? [];
  const tipos = useQuery(api.tipos_vehiculo.listar, {}) ?? [];
  const actualizar = useMutation(api.vehiculos.actualizar);
  const generarUrlImagen = useMutation(api.vehiculos.generarUrlImagen);
  const eliminarImagenTemporal = useMutation(api.vehiculos.eliminarImagenTemporal);

  const v = vehiculos.find((x) => String(x._id) === String(id));

  const [form, setForm] = useState<{
    nombre: string;
    marcaVehiculoId: string;
    patente: string;
    tipo: string;
    capacidad: string;
    asientosPiso1: string;
    anio: string;
    descripcion: string;
    caracteristicas: string;
    estado: EstadoVehiculo;
  }>({
    nombre: "",
    marcaVehiculoId: "",
    patente: "",
    tipo: "",
    capacidad: "",
    asientosPiso1: "",
    anio: "",
    descripcion: "",
    caracteristicas: "",
    estado: "OPERATIVO",
  });
  const [fotoExterior, setFotoExterior] = useState<File | null>(null);
  const [fotoInterior, setFotoInterior] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  const clearFieldError = (field: string) =>
    setFieldErrors((current) => ({ ...current, [field]: "" }));

  useEffect(() => {
    if (v) {
      setForm({
        nombre: v.nombre ?? "",
        marcaVehiculoId: v.marcaVehiculoId ? String(v.marcaVehiculoId) : "",
        patente: v.patente ?? "",
        tipo: v.tipoVehiculoId ? String(v.tipoVehiculoId) : "", // ✅ corregido
        capacidad: v.capacidad ? String(v.capacidad) : "",
        asientosPiso1: v.asientosPiso1
          ? String(v.asientosPiso1)
          : v.capacidad && v.capacidad > 1
            ? String(Math.ceil(v.capacidad / 2))
            : "",
        anio: v.anio ? String(v.anio) : "",
        descripcion: v.descripcion ?? "",
        caracteristicas: v.caracteristicas?.join("\n") ?? "",
        estado: v.estado ?? "OPERATIVO",
      });
    }
  }, [v]);

  if (!v)
    return (
      <div className="min-h-screen bg-[#faf9f7] text-[#292524] flex items-center justify-center">
        No se encontró el vehículo.
      </div>
    );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const parsed = vehiculoSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(getFieldErrors(parsed.error));
      setError("Revisa los campos indicados antes de guardar.");
      return;
    }
    setFieldErrors({});
    const imagenesSubidas: Id<"_storage">[] = [];
    try {
      setSaving(true);
      const fotoExteriorStorageId = fotoExterior
        ? await uploadImage(fotoExterior, () => generarUrlImagen({}))
        : undefined;
      if (fotoExteriorStorageId) imagenesSubidas.push(fotoExteriorStorageId);
      const fotoInteriorStorageId = fotoInterior
        ? await uploadImage(fotoInterior, () => generarUrlImagen({}))
        : undefined;
      if (fotoInteriorStorageId) imagenesSubidas.push(fotoInteriorStorageId);
      await actualizar({
        id: v!._id as Id<"vehiculos">,
        nombre: parsed.data.nombre,
        marcaVehiculoId: parsed.data.marcaVehiculoId
          ? (parsed.data.marcaVehiculoId as Id<"marcas_vehiculos">)
          : v!.marcaVehiculoId,
        patente: parsed.data.patente || undefined,
        tipoVehiculoId: parsed.data.tipo
          ? (parsed.data.tipo as Id<"tipos_vehiculo">)
          : v!.tipoVehiculoId,
        capacidad: parsed.data.capacidad,
        pisos: 2,
        asientosPiso1: parsed.data.asientosPiso1,
        anio: parsed.data.anio,
        descripcion: parsed.data.descripcion,
        caracteristicas: parsed.data.caracteristicas,
        fotoExteriorStorageId,
        fotoInteriorStorageId,
        estado: form.estado,
      });
      imagenesSubidas.length = 0;
      router.push(`/vehiculos/${String(v!._id)}`);
    } catch (cause) {
      let cleanupFailed = false;
      for (const storageId of imagenesSubidas) {
        try {
          await eliminarImagenTemporal({ storageId });
        } catch (cleanupError) {
          console.error(cleanupError);
          cleanupFailed = true;
        }
      }
      const message = getConvexErrorMessage(cause, "No se pudo actualizar el vehículo.");
      setError(
        cleanupFailed
          ? `${message} No se pudo limpiar una imagen temporal; contacta a administración.`
          : message,
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#faf9f7] text-[#292524] px-6 py-10 flex flex-col items-center">
      {/* HEADER */}
      <div className="max-w-2xl w-full mb-8 flex items-center gap-2 text-[#c62828]">
        <Link
          href={`/vehiculos/${String(v._id)}`}
          className="flex items-center gap-1 hover:text-[#b91c1c] transition"
        >
          <ArrowLeft size={20} />
          <span className="text-sm font-medium">Volver</span>
        </Link>
      </div>

      {/* TÍTULO */}
      <div className="flex flex-col gap-2 mb-6 max-w-2xl w-full">
        <div className="flex items-center gap-3">
          <Pencil size={28} className="text-[#c62828]" />
          <h1 className="text-3xl font-semibold tracking-wide text-[#292524]">
            Editar Vehículo
          </h1>
        </div>
        <p className="text-sm text-[#a8cfcf]/80">
          Actualizá los datos técnicos, tipo y estado de la unidad seleccionada.
        </p>
      </div>

      {/* CARD PRINCIPAL */}
      <article className="w-full max-w-2xl bg-[#faf9f7] border border-[#d6d3d1] rounded-xl shadow-lg p-8 space-y-5">
        <form noValidate onSubmit={onSubmit} className="space-y-5">
          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </p>
          )}
          <Field label="Nombre / Alias">
            <input
              value={form.nombre}
              {...fieldErrorFor(fieldErrors, "nombre")}
              onChange={(e) => {
                setForm({ ...form, nombre: e.target.value });
                clearFieldError("nombre");
              }}
              placeholder="Ej: Colectivo A-22"
              required
              className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-[#292524] focus:ring-2 focus:ring-[#c62828] placeholder-[#9abdbd]"
            />
            {fieldErrors.nombre && <span id="nombre-error" role="alert" className="text-sm text-red-700">{fieldErrors.nombre}</span>}
          </Field>

          <Field label="Marca">
            <select
              value={form.marcaVehiculoId}
              {...fieldErrorFor(fieldErrors, "marcaVehiculoId")}
              onChange={(e) =>
                {
                  setForm({ ...form, marcaVehiculoId: e.target.value });
                  clearFieldError("marcaVehiculoId");
                }
              }
              className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-[#292524] focus:ring-2 focus:ring-[#c62828]"
            >
              <option value="">Seleccionar marca...</option>
              {marcas.map((m) => (
                <option key={m._id} value={String(m._id)}>
                  {m.nombre}
                </option>
              ))}
            </select>
            {fieldErrors.marcaVehiculoId && <span id="marcaVehiculoId-error" role="alert" className="text-sm text-red-700">{fieldErrors.marcaVehiculoId}</span>}
          </Field>

          <Field label="Placa">
            <input
              value={form.patente}
              {...fieldErrorFor(fieldErrors, "patente")}
              onChange={(e) =>
                {
                  setForm({
                    ...form,
                    patente: e.target.value.trim().replace(/\s+/g, "").toUpperCase(),
                  });
                  clearFieldError("patente");
                }
              }
              placeholder="BO-001 o DEMO-BO-005"
              pattern="[A-Za-z0-9]+(-[A-Za-z0-9]+)*"
              title="Usa letras, números y guiones; por ejemplo BO-001 o DEMO-BO-005."
              className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-[#292524] focus:ring-2 focus:ring-[#c62828] placeholder-[#9abdbd]"
            />
            {fieldErrors.patente && <span id="patente-error" role="alert" className="text-sm text-red-700">{fieldErrors.patente}</span>}
            <span className="text-xs text-stone-500">
            Código de flota o placa, por ejemplo BO-001 o DEMO-BO-005.
            </span>
          </Field>

          {/* ✅ Tipos dinámicos desde Convex */}
          <Field label="Tipo de transporte">
            {tipos.length > 0 ? (
              <select
                value={form.tipo}
                onChange={(event) => {
                  const tipoId = event.target.value;
                  const tipo = tipos.find((item) => String(item._id) === tipoId);
                  const nombreTipoNormalizado = tipo?.nombre
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .toUpperCase() ?? "";
                  const asientosCama = Number(
                    nombreTipoNormalizado.match(/\b(\d+)\s*CAMA\b/)?.[1],
                  );
                  setForm((current) => ({
                    ...current,
                    tipo: tipoId,
                    asientosPiso1:
                      Number.isInteger(asientosCama) && asientosCama > 0
                        ? String(asientosCama)
                        : current.asientosPiso1 ||
                          (current.capacidad
                            ? String(Math.ceil(Number(current.capacidad) / 2))
                            : ""),
                  }));
                }}
                className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-[#292524] focus:ring-2 focus:ring-[#c62828]"
              >
                <option value="">Seleccionar tipo...</option>
                {tipos.map((t) => (
                  <option key={t._id} value={String(t._id)}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex items-center gap-2 bg-[#2b4a4d]/50 border border-[#345b5e] rounded-lg p-3 text-sm text-[#a8cfcf]">
                <AlertCircle className="text-yellow-400" size={18} />
                No hay tipos de vehículo registrados. Agregá algunos desde el panel de administración.
              </div>
            )}
          </Field>

          <Field label="Asientos del bus">
            <input
              type="number"
              min="2"
              step="1"
              value={form.capacidad}
              required
              {...fieldErrorFor(fieldErrors, "capacidad")}
              onChange={(event) => {
                const capacidad = event.target.value;
                setForm((current) => ({
                  ...current,
                  capacidad,
                  asientosPiso1:
                    !current.asientosPiso1 && Number(capacidad) > 1
                      ? String(Math.ceil(Number(capacidad) / 2))
                      : current.asientosPiso1,
                }));
                clearFieldError("capacidad");
              }}
              placeholder="Ej: 45"
              className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-[#292524] focus:ring-2 focus:ring-[#c62828] placeholder-stone-500"
            />
            {fieldErrors.capacidad && <span id="capacidad-error" role="alert" className="text-sm text-red-700">{fieldErrors.capacidad}</span>}
          </Field>

          <Field label="Pisos del bus">
            <div className="w-full rounded-lg border border-[#d6d3d1] bg-white px-4 py-2 font-semibold text-[#292524]">
              Dos pisos
            </div>
            <span className="text-xs text-stone-500">
              La flota se configura con dos pisos. La numeración comienza en el piso inferior y continúa en el superior.
            </span>
          </Field>

          <Field label="Asientos en el piso inferior">
            <input
              type="number"
              min="1"
              max={Number(form.capacidad) > 1 ? Number(form.capacidad) - 1 : undefined}
              step="1"
              value={form.asientosPiso1}
              {...fieldErrorFor(fieldErrors, "asientosPiso1")}
              onChange={(event) =>
                {
                  setForm({ ...form, asientosPiso1: event.target.value });
                  clearFieldError("asientosPiso1");
                }
              }
              placeholder="Ej: 12"
              required
              className="w-full rounded-lg border border-[#d6d3d1] bg-white px-4 py-2 text-[#292524]"
            />
            {fieldErrors.asientosPiso1 && <span id="asientosPiso1-error" role="alert" className="text-sm text-red-700">{fieldErrors.asientosPiso1}</span>}
            <span className="text-xs text-stone-500">
              Los demás asientos se mostrarán en el piso superior.
            </span>
          </Field>

          <Field label="Año de fabricación">
            <input
              type="number"
              min="1900"
              max={new Date().getFullYear() + 1}
              step="1"
              value={form.anio}
              {...fieldErrorFor(fieldErrors, "anio")}
              onChange={(e) => {
                setForm({ ...form, anio: e.target.value });
                clearFieldError("anio");
              }}
              className="w-full rounded-lg border border-[#d6d3d1] bg-white px-4 py-2 text-[#292524]"
            />
            {fieldErrors.anio && <span id="anio-error" role="alert" className="text-sm text-red-700">{fieldErrors.anio}</span>}
          </Field>

          <Field label="Descripción">
            <textarea
              value={form.descripcion}
              {...fieldErrorFor(fieldErrors, "descripcion")}
              onChange={(e) => {
                setForm({ ...form, descripcion: e.target.value });
                clearFieldError("descripcion");
              }}
              maxLength={2000}
              rows={3}
              className="w-full rounded-lg border border-[#d6d3d1] bg-white px-4 py-2 text-[#292524]"
            />
            {fieldErrors.descripcion && <span id="descripcion-error" role="alert" className="text-sm text-red-700">{fieldErrors.descripcion}</span>}
          </Field>

          <Field label="Características (una por línea)">
            <textarea
              value={form.caracteristicas}
              {...fieldErrorFor(fieldErrors, "caracteristicas")}
              onChange={(e) => {
                setForm({ ...form, caracteristicas: e.target.value });
                clearFieldError("caracteristicas");
              }}
              rows={4}
              className="w-full rounded-lg border border-[#d6d3d1] bg-white px-4 py-2 text-[#292524]"
            />
            {fieldErrors.caracteristicas && <span id="caracteristicas-error" role="alert" className="text-sm text-red-700">{fieldErrors.caracteristicas}</span>}
          </Field>

          <Field label="Reemplazar foto exterior">
            {v.fotoExteriorUrl && (
              <Image src={v.fotoExteriorUrl} alt={`Exterior de ${v.nombre}`} width={256} height={128} unoptimized className="mb-2 h-32 rounded-lg object-cover" />
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFotoExterior(e.target.files?.[0] ?? null)}
              className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2 text-stone-800"
            />
            <span className="text-xs text-stone-500">
              Se mostrará a los clientes al consultar esta salida.
            </span>
          </Field>

          <Field label="Reemplazar foto interior">
            {v.fotoInteriorUrl && (
              <Image src={v.fotoInteriorUrl} alt={`Interior de ${v.nombre}`} width={256} height={128} unoptimized className="mb-2 h-32 rounded-lg object-cover" />
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFotoInterior(e.target.files?.[0] ?? null)}
              className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2 text-stone-800"
            />
            <span className="text-xs text-stone-500">
              Se mostrará a los clientes al consultar esta salida.
            </span>
          </Field>

          <Field label="Estado">
            <select
              value={form.estado}
              onChange={(e) =>
                setForm({
                  ...form,
                  estado: e.target.value as
                    | "OPERATIVO"
                    | "MANTENIMIENTO"
                    | "FUERA_SERVICIO",
                })
              }
              className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-[#292524] focus:ring-2 focus:ring-[#c62828]"
            >
              <option value="OPERATIVO">Operativo</option>
              <option value="MANTENIMIENTO">Mantenimiento</option>
              <option value="FUERA_SERVICIO">Fuera de servicio</option>
            </select>
          </Field>

          {/* BOTONES */}
          <div className="flex justify-end pt-4 gap-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-5 py-2.5 rounded-lg bg-[#284b4f] hover:bg-[#d6d3d1] text-[#292524] font-medium transition shadow-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white font-semibold shadow-md transition disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={18} />
              {saving ? "Guardando..." : "Guardar Cambios"}
            </button>
          </div>
        </form>
      </article>
    </main>
  );
}

/* ---------- COMPONENTE FIELD ---------- */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium tracking-wide text-stone-700">
        {label}
      </label>
      {children}
    </div>
  );
}
