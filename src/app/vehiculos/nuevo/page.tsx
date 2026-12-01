"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { ArrowLeft, Save, CheckCircle, Plus } from "lucide-react";
import Link from "next/link";
import type { Id } from "../../../../convex/_generated/dataModel";
import { uploadImage } from "@/lib/upload-image";

type EstadoVehiculo = "OPERATIVO" | "MANTENIMIENTO" | "FUERA_SERVICIO";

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
    const imagenesSubidas: Id<"_storage">[] = [];
    const capacidadBus = Number(capacidad);
    const asientosInferiores = Number(asientosPiso1);

    if (!nombre.trim() || !marcaVehiculoId || !tipoVehiculoId) {
      setError("El nombre, la marca y el tipo de vehículo son obligatorios.");
      return;
    }
    if (
      !Number.isInteger(capacidadBus) ||
      capacidadBus < 2 ||
      !Number.isInteger(asientosInferiores) ||
      asientosInferiores < 1 ||
      asientosInferiores >= capacidadBus
    ) {
      setError(
        "Registra una capacidad de al menos dos asientos y una cantidad válida para el piso inferior."
      );
      return;
    }

    try {
      const fotoExteriorStorageId = fotoExterior
        ? await uploadImage(fotoExterior, () => generarUrlImagen({}))
        : undefined;
      if (fotoExteriorStorageId) imagenesSubidas.push(fotoExteriorStorageId);
      const fotoInteriorStorageId = fotoInterior
        ? await uploadImage(fotoInterior, () => generarUrlImagen({}))
        : undefined;
      if (fotoInteriorStorageId) imagenesSubidas.push(fotoInteriorStorageId);
      await crearVehiculo({
        nombre,
        marcaVehiculoId: marcaVehiculoId as Id<"marcas_vehiculos">,
        tipoVehiculoId: tipoVehiculoId as Id<"tipos_vehiculo">,
        patente: patente || undefined,
        capacidad: capacidadBus,
        pisos,
        asientosPiso1: asientosInferiores,
        anio: anio ? Number(anio) : undefined,
        descripcion: descripcion.trim() || undefined,
        caracteristicas: caracteristicas
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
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
      const mensaje =
        err instanceof Error ? err.message : "Error al crear el vehículo.";
      setError(
        falloLimpieza
          ? `${mensaje} No se pudo limpiar una imagen temporal; contacta a administración.`
          : mensaje,
      );
    }
  };

  /* ============================================================
     🚗 NUEVA MARCA
  ============================================================ */
  const handleCrearMarca = async () => {
    if (!nuevaMarca.trim()) return;
    setLoadingMarca(true);
    try {
      const id = await crearMarca({ nombre: nuevaMarca });
      setMarcaVehiculoId(String(id));
      setNuevaMarca("");
      setShowMarcaModal(false);
    } catch {
      alert("Error al crear la marca.");
    } finally {
      setLoadingMarca(false);
    }
  };

  /* ============================================================
     🚚 NUEVO TIPO
  ============================================================ */
  const handleCrearTipo = async () => {
    if (!nuevoTipo.trim()) return;
    setLoadingTipo(true);
    try {
      const id = await crearTipo({ nombre: nuevoTipo });
      setTipoVehiculoId(String(id));
      setNuevoTipo("");
      setShowTipoModal(false);
    } catch {
      alert("Error al crear el tipo de vehículo.");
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
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej: Colectivo ALE"
            className="input-dark"
            required
          />
        </Field>

        <Field label="Marca *">
          <div className="flex gap-2">
            <select
              value={marcaVehiculoId}
              onChange={(e) => setMarcaVehiculoId(e.target.value)}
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
              onChange={(event) => {
                const tipoId = event.target.value;
                const tipo = tipos.find((item) => String(item._id) === tipoId);
                const nombreTipoNormalizado = tipo?.nombre
                  .normalize("NFD")
                  .replace(/[\u0300-\u036f]/g, "")
                  .toUpperCase() ?? "";
                setTipoVehiculoId(tipoId);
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
            onChange={(e) =>
              setPatente(e.target.value.trim().replace(/\s+/g, "").toUpperCase())
            }
            placeholder="BO-001 o DEMO-BO-005"
            pattern="[A-Za-z0-9]+(-[A-Za-z0-9]+)*"
            title="Usa letras, números y guiones; por ejemplo BO-001 o DEMO-BO-005."
            className="input-dark"
          />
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
            onChange={(event) => {
              const nextCapacity = event.target.value ? Number(event.target.value) : "";
              setCapacidad(nextCapacity);
              if (!asientosPiso1 && typeof nextCapacity === "number" && nextCapacity > 1) {
                setAsientosPiso1(Math.ceil(nextCapacity / 2));
              }
            }}
            placeholder="Ej: 45"
            className="input-dark"
          />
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
            onChange={(event) =>
              setAsientosPiso1(
                event.target.value ? Number(event.target.value) : ""
              )
            }
            placeholder="Ej: 12"
            className="input-dark"
            required
          />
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
            onChange={(e) => setAnio(e.target.value ? Number(e.target.value) : "")}
            placeholder="Ej: 2022"
            className="input-dark"
          />
        </Field>

        <Field label="Descripción">
          <textarea
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            maxLength={2000}
            rows={3}
            placeholder="Detalles generales del bus"
            className="input-dark"
          />
        </Field>

        <Field label="Características (una por línea)">
          <textarea
            value={caracteristicas}
            onChange={(e) => setCaracteristicas(e.target.value)}
            rows={4}
            placeholder={"Aire acondicionado\nAsientos reclinables\nBaño"}
            className="input-dark"
          />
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
            className="btn-teal px-5 py-2.5 flex items-center gap-2 font-semibold"
          >
            <Save size={18} />
            Guardar Vehículo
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
