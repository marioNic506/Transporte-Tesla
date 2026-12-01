"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { ArrowLeft, Save, CheckCircle, Plus } from "lucide-react";
import Link from "next/link";
import type { Id } from "../../../../convex/_generated/dataModel";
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
  trimmedText,
  type FieldErrors,
} from "@/lib/validators";
import { z } from "zod";

type EstadoVehiculo = "OPERATIVO" | "MANTENIMIENTO" | "FUERA_SERVICIO";

const vehiculoSchema = z.object({
  nombre: nombreVehiculoSchema,
  marcaVehiculoId: z.string().trim().min(1, "Selecciona una marca."),
  tipoVehiculoId: z.string().trim().min(1, "Selecciona un tipo de vehículo."),
  patente: patenteVehiculoSchema,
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

export default function NuevoVehiculoPage() {
  const router = useRouter();

  // Mutations
  const crearVehiculo = useMutation(api.vehiculos.crear);
  const generarUrlImagen = useMutation(api.vehiculos.generarUrlImagen);
  const eliminarImagenTemporal = useMutation(api.vehiculos.eliminarImagenTemporal);
  const crearMarca = useMutation(api.marcas_vehiculos.crear);
  const crearTipo = useMutation(api.tipos_vehiculo.crear);

  // Queries
  const marcas = useQuery(api.marcas_vehiculos.listar, {}) ?? [];
  const tipos = useQuery(api.tipos_vehiculo.listar, {}) ?? [];

  // Estados del formulario
  const [nombre, setNombre] = useState("");
  const [marcaVehiculoId, setMarcaVehiculoId] = useState("");
  const [tipoVehiculoId, setTipoVehiculoId] = useState("");
  const [patente, setPatente] = useState("");
  const [capacidad, setCapacidad] = useState<number | "">("");
  const [asientosPiso1, setAsientosPiso1] = useState<number | "">("");
  const [anio, setAnio] = useState<number | "">("");
  const [descripcion, setDescripcion] = useState("");
  const [caracteristicas, setCaracteristicas] = useState("");
  const [fotoExterior, setFotoExterior] = useState<File | null>(null);
  const [fotoInterior, setFotoInterior] = useState<File | null>(null);
  const [estado, setEstado] = useState<EstadoVehiculo>("OPERATIVO");
  const pisos = 2 as const;

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  const clearFieldError = (field: string) =>
    setFieldErrors((current) => ({ ...current, [field]: "" }));

  // Modales
  const [showMarcaModal, setShowMarcaModal] = useState(false);
  const [showTipoModal, setShowTipoModal] = useState(false);
  const [nuevaMarca, setNuevaMarca] = useState("");
  const [nuevoTipo, setNuevoTipo] = useState("");
  const [loadingMarca, setLoadingMarca] = useState(false);
  const [loadingTipo, setLoadingTipo] = useState(false);

  /* ============================================================
     ✅ CREAR VEHÍCULO
  ============================================================ */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = vehiculoSchema.safeParse({
      nombre,
      marcaVehiculoId,
      tipoVehiculoId,
      patente,
      capacidad,
      asientosPiso1,
      anio,
      descripcion,
      caracteristicas,
    });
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
      await crearVehiculo({
        nombre: parsed.data.nombre,
        marcaVehiculoId: parsed.data.marcaVehiculoId as Id<"marcas_vehiculos">,
        tipoVehiculoId: parsed.data.tipoVehiculoId as Id<"tipos_vehiculo">,
        patente: parsed.data.patente || undefined,
        capacidad: parsed.data.capacidad,
        pisos,
        asientosPiso1: parsed.data.asientosPiso1,
        anio: parsed.data.anio,
        descripcion: parsed.data.descripcion || undefined,
        caracteristicas: parsed.data.caracteristicas,
        fotoExteriorStorageId,
        fotoInteriorStorageId,
        estado,
      });
      imagenesSubidas.length = 0;

      setSuccess(true);
      setTimeout(() => router.push("/vehiculos"), 1500);
    } catch (err) {
      console.error(err);
      let falloLimpieza = false;
      for (const storageId of imagenesSubidas) {
        try {
          await eliminarImagenTemporal({ storageId });
        } catch (cleanupError) {
          console.error(cleanupError);
          falloLimpieza = true;
        }
      }
      const mensaje = getConvexErrorMessage(err, "Error al crear el vehículo.");
      setError(
        falloLimpieza
          ? `${mensaje} No se pudo limpiar una imagen temporal; contacta a administración.`
          : mensaje,
      );
    } finally {
      setSaving(false);
    }
  };

  /* ============================================================
     🚗 NUEVA MARCA
  ============================================================ */
  const handleCrearMarca = async () => {
    const parsed = trimmedText("La marca", 1, 60).safeParse(nuevaMarca);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Ingresa una marca válida.");
      return;
    }
    setLoadingMarca(true);
    try {
      const id = await crearMarca({ nombre: parsed.data });
      setMarcaVehiculoId(String(id));
      setNuevaMarca("");
      setShowMarcaModal(false);
    } catch (cause) {
      setError(getConvexErrorMessage(cause, "Error al crear la marca."));
    } finally {
      setLoadingMarca(false);
    }
  };

  /* ============================================================
     🚚 NUEVO TIPO
  ============================================================ */
  const handleCrearTipo = async () => {
    const parsed = trimmedText("El tipo de vehículo", 1, 60).safeParse(nuevoTipo);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Ingresa un tipo válido.");
      return;
    }
    setLoadingTipo(true);
    try {
      const id = await crearTipo({ nombre: parsed.data });
      setTipoVehiculoId(String(id));
      setNuevoTipo("");
      setShowTipoModal(false);
    } catch (cause) {
      setError(getConvexErrorMessage(cause, "Error al crear el tipo de vehículo."));
    } finally {
      setLoadingTipo(false);
    }
  };

  /* ============================================================
     🎨 UI PRINCIPAL
  ============================================================ */
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#faf9f7] text-[#292524] p-6">
      {/* HEADER */}
      <div className="w-full max-w-2xl mb-8 flex items-center justify-between">
        <Link
          href="/vehiculos"
          className="flex items-center gap-2 text-[#c62828] hover:text-[#b91c1c] transition"
        >
          <ArrowLeft size={20} />
          Volver
        </Link>
        <h1 className="text-3xl font-bold text-center flex-1 text-[#292524] drop-shadow-md">
          Nuevo Vehículo
        </h1>
      </div>

      {/* FORMULARIO */}
      <form
        noValidate
        onSubmit={handleSubmit}
        className="w-full max-w-2xl bg-gradient-to-br from-[#102528] to-[#123136] border border-[#e7e5e4]/70 rounded-2xl shadow-2xl p-8 space-y-6 transition-all duration-300 hover:border-[#b91c1c]/50"
      >
        {error && (
          <div className="p-3 rounded-lg bg-red-900/30 text-red-400 border border-red-800">
            {error}
          </div>
        )}

        <Field label="Nombre / Alias del vehículo *">
          <input
            type="text"
            value={nombre}
            {...fieldErrorFor(fieldErrors, "nombre")}
            onChange={(e) => {
              setNombre(e.target.value);
              clearFieldError("nombre");
            }}
            placeholder="Ej: Colectivo ALE"
            className="input-dark"
            required
          />
          {fieldErrors.nombre && <span id="nombre-error" role="alert" className="text-sm text-red-300">{fieldErrors.nombre}</span>}
        </Field>

        <Field label="Marca *">
          <div className="flex gap-2">
            <select
              value={marcaVehiculoId}
              {...fieldErrorFor(fieldErrors, "marcaVehiculoId")}
              onChange={(e) => {
                setMarcaVehiculoId(e.target.value);
                clearFieldError("marcaVehiculoId");
              }}
              className="input-dark flex-1"
              required
            >
              <option value="">Seleccionar marca...</option>
              {marcas.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.nombre}
                </option>
              ))}
            </select>
            {fieldErrors.marcaVehiculoId && <span id="marcaVehiculoId-error" role="alert" className="text-sm text-red-300">{fieldErrors.marcaVehiculoId}</span>}
            <button
              type="button"
              onClick={() => setShowMarcaModal(true)}
              className="btn-teal"
            >
              <Plus size={16} /> Nueva
            </button>
          </div>
        </Field>

        <Field label="Tipo de vehículo *">
          <div className="flex gap-2">
            <select
              value={tipoVehiculoId}
              {...fieldErrorFor(fieldErrors, "tipoVehiculoId")}
              onChange={(event) => {
                const tipoId = event.target.value;
                const tipo = tipos.find((item) => String(item._id) === tipoId);
                const nombreTipoNormalizado = tipo?.nombre
                  .normalize("NFD")
                  .replace(/[\u0300-\u036f]/g, "")
                  .toUpperCase() ?? "";
                setTipoVehiculoId(tipoId);
                clearFieldError("tipoVehiculoId");
                const asientosCama = Number(
                  nombreTipoNormalizado.match(/\b(\d+)\s*CAMA\b/)?.[1],
                );
                if (Number.isInteger(asientosCama) && asientosCama > 0) {
                  setAsientosPiso1(asientosCama);
                } else if (capacidad) {
                  setAsientosPiso1(Math.ceil(Number(capacidad) / 2));
                }
              }}
              className="input-dark flex-1"
              required
            >
              <option value="">Seleccionar tipo...</option>
              {tipos.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.nombre}
                </option>
              ))}
            </select>
            {fieldErrors.tipoVehiculoId && <span id="tipoVehiculoId-error" role="alert" className="text-sm text-red-300">{fieldErrors.tipoVehiculoId}</span>}
            <button
              type="button"
              onClick={() => setShowTipoModal(true)}
              className="btn-teal"
            >
              <Plus size={16} /> Nuevo
            </button>
          </div>
        </Field>

        <Field label="Placa">
          <input
            type="text"
            value={patente}
            {...fieldErrorFor(fieldErrors, "patente")}
            onChange={(e) =>
              {
                setPatente(e.target.value.trim().replace(/\s+/g, "").toUpperCase());
                clearFieldError("patente");
              }
            }
            placeholder="BO-001 o DEMO-BO-005"
            pattern="[A-Za-z0-9]+(-[A-Za-z0-9]+)*"
            title="Usa letras, números y guiones; por ejemplo BO-001 o DEMO-BO-005."
            className="input-dark"
          />
          {fieldErrors.patente && <span id="patente-error" role="alert" className="text-sm text-red-300">{fieldErrors.patente}</span>}
          <span className="text-xs text-stone-400">
            Código de flota o placa, por ejemplo BO-001 o DEMO-BO-005.
          </span>
        </Field>

        <Field label="Asientos del bus">
          <input
            type="number"
            min="2"
            step="1"
            value={capacidad}
            required
            {...fieldErrorFor(fieldErrors, "capacidad")}
            onChange={(event) => {
              const nextCapacity = event.target.value ? Number(event.target.value) : "";
              setCapacidad(nextCapacity);
              clearFieldError("capacidad");
              if (!asientosPiso1 && typeof nextCapacity === "number" && nextCapacity > 1) {
                setAsientosPiso1(Math.ceil(nextCapacity / 2));
              }
            }}
            placeholder="Ej: 45"
            className="input-dark"
          />
          {fieldErrors.capacidad && <span id="capacidad-error" role="alert" className="text-sm text-red-300">{fieldErrors.capacidad}</span>}
        </Field>

        <Field label="Pisos del bus">
          <div className="input-dark flex items-center font-semibold">Dos pisos</div>
          <span className="text-xs text-stone-400">
            La flota se configura con dos pisos. La numeración comienza en el piso inferior y continúa en el superior.
          </span>
        </Field>

        <Field label="Asientos en el piso inferior">
          <input
            type="number"
            min="1"
            max={Number(capacidad) > 1 ? Number(capacidad) - 1 : undefined}
            step="1"
            value={asientosPiso1}
            {...fieldErrorFor(fieldErrors, "asientosPiso1")}
            onChange={(event) =>
              {
                setAsientosPiso1(event.target.value ? Number(event.target.value) : "");
                clearFieldError("asientosPiso1");
              }
            }
            placeholder="Ej: 12"
            className="input-dark"
            required
          />
          {fieldErrors.asientosPiso1 && <span id="asientosPiso1-error" role="alert" className="text-sm text-red-300">{fieldErrors.asientosPiso1}</span>}
          <span className="text-xs text-stone-400">
            Los demás asientos se mostrarán en el piso superior.
          </span>
        </Field>

        <Field label="Año de fabricación">
          <input
            type="number"
            min="1900"
            max={new Date().getFullYear() + 1}
            step="1"
            value={anio}
            {...fieldErrorFor(fieldErrors, "anio")}
            onChange={(e) => {
              setAnio(e.target.value ? Number(e.target.value) : "");
              clearFieldError("anio");
            }}
            placeholder="Ej: 2022"
            className="input-dark"
          />
          {fieldErrors.anio && <span id="anio-error" role="alert" className="text-sm text-red-300">{fieldErrors.anio}</span>}
        </Field>

        <Field label="Descripción">
          <textarea
            value={descripcion}
            {...fieldErrorFor(fieldErrors, "descripcion")}
            onChange={(e) => {
              setDescripcion(e.target.value);
              clearFieldError("descripcion");
            }}
            maxLength={2000}
            rows={3}
            placeholder="Detalles generales del bus"
            className="input-dark"
          />
          {fieldErrors.descripcion && <span id="descripcion-error" role="alert" className="text-sm text-red-300">{fieldErrors.descripcion}</span>}
        </Field>

        <Field label="Características (una por línea)">
          <textarea
            value={caracteristicas}
            {...fieldErrorFor(fieldErrors, "caracteristicas")}
            onChange={(e) => {
              setCaracteristicas(e.target.value);
              clearFieldError("caracteristicas");
            }}
            rows={4}
            placeholder={"Aire acondicionado\nAsientos reclinables\nBaño"}
            className="input-dark"
          />
          {fieldErrors.caracteristicas && <span id="caracteristicas-error" role="alert" className="text-sm text-red-300">{fieldErrors.caracteristicas}</span>}
          <span className="text-xs text-stone-400">Hasta 20 características.</span>
        </Field>

        <Field label="Foto exterior">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFotoExterior(e.target.files?.[0] ?? null)}
            className="input-dark"
          />
          <span className="text-xs text-stone-400">
            Se mostrará a los clientes al consultar esta salida.
          </span>
        </Field>

        <Field label="Foto interior">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFotoInterior(e.target.files?.[0] ?? null)}
            className="input-dark"
          />
          <span className="text-xs text-stone-400">
            Se mostrará a los clientes al consultar esta salida.
          </span>
        </Field>

        <Field label="Estado">
          <select
            value={estado}
            onChange={(e) => setEstado(e.target.value as EstadoVehiculo)}
            className="input-dark"
          >
            <option value="OPERATIVO">Operativo</option>
            <option value="MANTENIMIENTO">Mantenimiento</option>
            <option value="FUERA_SERVICIO">Fuera de servicio</option>
          </select>
        </Field>

        <div className="flex justify-end mt-10 gap-4">
          <Link
            href="/vehiculos"
            className="btn-outline"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="btn-teal px-5 py-2.5 flex items-center gap-2 font-semibold"
          >
            <Save size={18} />
            {saving ? "Guardando..." : "Guardar Vehículo"}
          </button>
        </div>
      </form>

      {showMarcaModal && (
        <Modal
          title="Nueva Marca de Vehículo"
          value={nuevaMarca}
          onChange={setNuevaMarca}
          onSave={handleCrearMarca}
          onCancel={() => setShowMarcaModal(false)}
          loading={loadingMarca}
        />
      )}

      {showTipoModal && (
        <Modal
          title="Nuevo Tipo de Vehículo"
          value={nuevoTipo}
          onChange={setNuevoTipo}
          onSave={handleCrearTipo}
          onCancel={() => setShowTipoModal(false)}
          loading={loadingTipo}
        />
      )}

      {success && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fadeIn z-50">
          <div className="bg-[#faf9f7] border border-[#d6d3d1] rounded-2xl p-8 flex flex-col items-center shadow-2xl animate-scaleIn">
            <CheckCircle className="text-[#c62828] mb-3" size={60} />
            <h3 className="text-2xl font-bold mb-1">Vehículo creado con éxito</h3>
            <p className="text-[#78716c]">Redirigiendo al listado...</p>
          </div>
        </div>
      )}

      <style jsx>{`
        .input-dark {
          width: 100%;
          border-radius: 0.6rem;
          background-color: #faf9f7;
          border: 1px solid #d6d3d1;
          padding: 0.55rem 0.75rem;
          color: #292524;
          outline: none;
          transition: all 0.2s ease-in-out;
        }
        .input-dark:focus {
          border-color: #c62828;
          box-shadow: 0 0 6px #c6282855;
        }
        .btn-teal {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          background-color: #b91c1c;
          color: white;
          padding: 0.55rem 0.9rem;
          border-radius: 0.6rem;
          transition: all 0.2s ease-in-out;
        }
        .btn-teal:hover {
          background-color: #991b1b;
        }
        .btn-outline {
          background-color: #d6d3d1;
          color: #292524;
          padding: 0.55rem 0.9rem;
          border-radius: 0.6rem;
          font-weight: 600;
          transition: all 0.2s ease-in-out;
        }
        .btn-outline:hover {
          background-color: #3b7b80;
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fadeIn { animation: fadeIn 0.25s ease-out; }
        .animate-scaleIn { animation: scaleIn 0.25s ease-out; }
      `}</style>
    </div>
  );
}

/* ---------- COMPONENTE FIELD ---------- */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium tracking-wide text-stone-100">
        {label}
      </label>
      {children}
    </div>
  );
}

/* ---------- COMPONENTE MODAL ---------- */
function Modal({
  title,
  value,
  onChange,
  onSave,
  onCancel,
  loading,
}: {
  title: string;
  value: string;
  onChange: (v: string) => void;
  onSave: () => void;
  onCancel: () => void;
  loading: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-gradient-to-br from-[#0f2225] to-[#ffffff] border border-[#e7e5e4]/70 rounded-2xl p-6 w-[400px] shadow-2xl space-y-4">
        <h2 className="text-xl font-semibold text-[#292524]">{title}</h2>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ingrese el nombre..."
          className="input-dark w-full"
        />
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={onCancel} className="btn-outline">Cancelar</button>
          <button
            onClick={onSave}
            disabled={loading}
            className="btn-teal"
          >
            {loading ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}
