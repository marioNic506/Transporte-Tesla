"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import type { Id } from "../../../../convex/_generated/dataModel";
import { CIUDADES_POR_DEPARTAMENTO } from "@convex/bolivia_locations";
import {
  convertirTarifasServicio,
  crearTarifasSugeridas,
  type ServiceFareDraft,
} from "@/lib/service-fares";
import {
  fechaHoraFuturaSchema,
  fieldErrorFor,
  getConvexErrorMessage,
  getFieldErrors,
  montoBobSchema,
  trimmedText,
  type FieldErrors,
} from "@/lib/validators";
import { z } from "zod";

const viajeSchema = z.object({
  choferId: trimmedText("Conductor", 1, 128),
  vehiculoId: trimmedText("Bus", 1, 128),
  origen: trimmedText("Origen", 2, 100),
  destino: trimmedText("Destino", 2, 100),
  tarifasServicio: z.array(
    z.object({
      nombre: trimmedText("Servicio", 1, 40),
      asientoDesde: z.string().regex(/^[1-9]\d*$/, "Ingresa un asiento válido."),
      asientoHasta: z.string().regex(/^[1-9]\d*$/, "Ingresa un asiento válido."),
      precio: montoBobSchema,
    }),
  ).min(1, "Agrega al menos una clase de servicio."),
}).superRefine((value, context) => {
  if (value.origen === value.destino) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["destino"],
      message: "El origen y el destino deben ser diferentes.",
    });
  }
});

const FECHA_HOY_POTOSI = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/La_Paz",
}).format(new Date());

/* =========================================================
   🚌 REGISTRAR VIAJE PAGE
   ========================================================= */
export default function NuevoViajePage() {
  const router = useRouter();
  const crear = useMutation(api.viajes.crear);

  // Datos
  const choferes = useQuery(api.choferes.listar, {}) ?? [];
  const vehiculos = useQuery(api.vehiculos.listar, {}) ?? [];

  // Estado local
  const [choferId, setChoferId] = useState<Id<"choferes"> | "">("");
  const [vehiculoId, setVehiculoId] = useState<Id<"vehiculos"> | "">("");
  const [origen, setOrigen] = useState("Potosí · Potosí");
  const [destino, setDestino] = useState("");
  const [tarifasServicio, setTarifasServicio] = useState<ServiceFareDraft[]>([]);
  const [fecha, setFecha] = useState("");
  const [horaSalida, setHoraSalida] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  /* =========================================================
     🧾 Enviar formulario
     ========================================================= */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = viajeSchema.safeParse({
      choferId,
      vehiculoId,
      origen,
      destino,
      tarifasServicio,
    });
    const futureDate = fechaHoraFuturaSchema.safeParse({
      fecha,
      hora: horaSalida,
    });
    const errors: FieldErrors = {
      ...(parsed.success ? {} : getFieldErrors(parsed.error)),
      ...(futureDate.success ? {} : getFieldErrors(futureDate.error)),
    };
    if (!futureDate.success) {
      Object.assign(errors, {
        horaSalida:
          futureDate.error.issues.find((issue) => issue.path.includes("hora"))
            ?.message ?? "Selecciona una hora válida.",
      });
    }
    if (!parsed.success || !futureDate.success || Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError("Revisa los campos indicados antes de guardar.");
      return;
    }
    setFieldErrors({});

    const busSeleccionado = vehiculos.find((bus) => bus._id === vehiculoId);
    const capacidadBus = busSeleccionado?.capacidad;
    if (
      !busSeleccionado ||
      typeof capacidadBus !== "number" ||
      !Number.isInteger(capacidadBus) ||
      capacidadBus < 2
    ) {
      setError("Registra la capacidad de asientos del bus antes de programar la salida.");
      return;
    }
    const tarifasNormalizadas = convertirTarifasServicio(tarifasServicio);
    if (
      tarifasNormalizadas.length === 0 ||
      tarifasNormalizadas.some(
        (tarifa) => !tarifa.nombre || !Number.isFinite(tarifa.precio) || tarifa.precio <= 0,
      )
    ) {
      setError("Completa el nombre y la tarifa de cada clase de servicio.");
      return;
    }
    const precioMinimo = Math.min(
      ...tarifasNormalizadas.map((tarifa) => tarifa.precio),
    );

    try {
      setSaving(true);
      await crear({
        choferId: parsed.data.choferId as Id<"choferes">,
        vehiculoId: parsed.data.vehiculoId as Id<"vehiculos">,
        origen: parsed.data.origen,
        destino: parsed.data.destino,
        precioPasaje: precioMinimo,
        tarifasServicio: tarifasNormalizadas,
        fecha,
        horaSalida,
      });
      router.push("/viajes");
    } catch (err) {
      setError(getConvexErrorMessage(err, "Error al guardar el viaje."));
    } finally {
      setSaving(false);
    }
  };

  /* =========================================================
     💄 Render
     ========================================================= */
  return (
    <div className="min-h-screen bg-[#faf9f7] p-8 text-[#292524]">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-stone-200 border-t-4 border-t-[#c62828] shadow-sm p-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-stone-900">Registrar viaje</h1>
          <Link
            href="/viajes"
            className="flex items-center gap-2 text-[#b91c1c] hover:text-[#991b1b]"
          >
            <ArrowLeft size={18} /> Volver
          </Link>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-2 rounded-lg">
            {error}
          </div>
        )}

        {/* Formulario */}
        <form noValidate onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* CHOFER */}
            <div>
              <label className="text-sm mb-1 block text-stone-700">Conductor *</label>
              <select
                value={choferId}
                {...fieldErrorFor(fieldErrors, "choferId")}
                onChange={(e) => {
                  setChoferId(e.target.value as Id<"choferes">);
                  setFieldErrors((current) => ({ ...current, choferId: "" }));
                }}
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-600"
              >
                <option value="">Seleccionar conductor</option>
                {choferes
                  .filter((chofer) => chofer.estado === "ACTIVO")
                  .map((chofer) => (
                    <option key={chofer._id} value={chofer._id}>
                      {chofer.nombre} {chofer.apellido}
                    </option>
                  ))}
              </select>
              {fieldErrors.choferId && <p id="choferId-error" className="mt-1 text-sm text-red-700">{fieldErrors.choferId}</p>}
            </div>

            {/* VEHÍCULO */}
            <div>
              <label className="text-sm mb-1 block text-stone-700">Bus *</label>
              <select
                value={vehiculoId}
                {...fieldErrorFor(fieldErrors, "vehiculoId")}
                onChange={(event) => {
                  const nextVehiculoId = event.target.value as Id<"vehiculos">;
                  const bus = vehiculos.find(
                    (item) => item._id === nextVehiculoId,
                  );
                  setVehiculoId(nextVehiculoId);
                  setFieldErrors((current) => ({ ...current, vehiculoId: "" }));
                  setTarifasServicio(
                    bus?.capacidad
                      ? crearTarifasSugeridas(
                          bus.capacidad,
                          bus.tipoVehiculoNombre,
                          bus.asientosPiso1,
                        )
                      : [],
                  );
                }}
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-600"
              >
                <option value="">Seleccionar bus operativo</option>
                {vehiculos
                  .filter(
                    (bus) =>
                      bus.estado === "OPERATIVO" &&
                      typeof bus.capacidad === "number" &&
                      Number.isInteger(bus.capacidad) &&
                      bus.capacidad > 1
                  )
                  .map((v) => (
                    <option key={v._id} value={v._id}>
                      {v.nombre} · {v.tipoVehiculoNombre} · {v.capacidad} asientos
                      {v.patente ? ` · ${v.patente}` : ""}
                    </option>
                  ))}
              </select>
              {fieldErrors.vehiculoId && <p id="vehiculoId-error" className="mt-1 text-sm text-red-700">{fieldErrors.vehiculoId}</p>}
            </div>
          </div>

          {/* ORIGEN / DESTINO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm mb-1 block text-stone-700">Ciudad de origen *</label>
              <select
                value={origen}
                {...fieldErrorFor(fieldErrors, "origen")}
                onChange={(e) => {
                  setOrigen(e.target.value);
                  setFieldErrors((current) => ({ ...current, origen: "" }));
                }}
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-600"
              >
                <option value="">Seleccionar origen</option>
                {CIUDADES_POR_DEPARTAMENTO.map(({ departamento, ciudades }) => (
                  <optgroup key={departamento} label={departamento}>
                    {ciudades.map((ciudad) => (
                      <option key={ciudad} value={`${ciudad} · ${departamento}`}>
                        {ciudad}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {fieldErrors.origen && <p id="origen-error" className="mt-1 text-sm text-red-700">{fieldErrors.origen}</p>}
            </div>
            <div>
              <label className="text-sm mb-1 block text-stone-700">Ciudad de destino *</label>
              <select
                value={destino}
                {...fieldErrorFor(fieldErrors, "destino")}
                onChange={(e) => {
                  setDestino(e.target.value);
                  setFieldErrors((current) => ({ ...current, destino: "" }));
                }}
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-600"
              >
                <option value="">Seleccionar destino</option>
                {CIUDADES_POR_DEPARTAMENTO.map(({ departamento, ciudades }) => (
                  <optgroup key={departamento} label={departamento}>
                    {ciudades.map((ciudad) => (
                      <option key={ciudad} value={`${ciudad} · ${departamento}`}>
                        {ciudad}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {fieldErrors.destino && <p id="destino-error" className="mt-1 text-sm text-red-700">{fieldErrors.destino}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm mb-1 block text-stone-700">Fecha de salida *</label>
              <input
                type="date"
                min={FECHA_HOY_POTOSI}
                value={fecha}
                {...fieldErrorFor(fieldErrors, "fecha")}
                onChange={(e) => {
                  setFecha(e.target.value);
                  setFieldErrors((current) => ({ ...current, fecha: "" }));
                }}
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-600"
                required
              />
              {fieldErrors.fecha && <p id="fecha-error" className="mt-1 text-sm text-red-700">{fieldErrors.fecha}</p>}
            </div>
            <div>
              <label className="text-sm mb-1 block text-stone-700">Hora de salida *</label>
              <input
                type="time"
                value={horaSalida}
                {...fieldErrorFor(fieldErrors, "horaSalida")}
                onChange={(e) => {
                  setHoraSalida(e.target.value);
                  setFieldErrors((current) => ({ ...current, horaSalida: "" }));
                }}
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-600"
                required
              />
              {fieldErrors.horaSalida && <p id="horaSalida-error" className="mt-1 text-sm text-red-700">{fieldErrors.horaSalida}</p>}
            </div>
          </div>

          {/* TARIFAS POR CLASE */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-stone-800">
                  Clases y precios por asiento *
                </h2>
                <p className="text-xs text-stone-500">
                  Cada rango debe cubrir los asientos del bus sin cruzarse ni dejar espacios.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setTarifasServicio((current) => [
                    ...current,
                    {
                      nombre: "",
                      asientoDesde: "",
                      asientoHasta: "",
                      precio: "",
                    },
                  ])
                }
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                <Plus size={15} /> Añadir clase
              </button>
            </div>
            <div className="space-y-3">
              {tarifasServicio.map((tarifa, index) => (
                <div
                  key={`${index}-${tarifa.nombre}`}
                  className="grid gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3 sm:grid-cols-[1.2fr_0.8fr_0.8fr_1fr_auto]"
                >
                  <label className="text-xs font-medium text-stone-600">
                    Servicio
                    <input
                      value={tarifa.nombre}
                      {...fieldErrorFor(fieldErrors, `tarifasServicio.${index}.nombre`)}
                      onChange={(event) =>
                        setTarifasServicio((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, nombre: event.target.value }
                              : item,
                          ),
                        )
                      }
                      placeholder="Cama"
                      maxLength={40}
                      className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                      required
                    />
                    {fieldErrors[`tarifasServicio.${index}.nombre`] && <p id={`tarifasServicio.${index}.nombre-error`} className="mt-1 text-sm text-red-700">{fieldErrors[`tarifasServicio.${index}.nombre`]}</p>}
                  </label>
                  <label className="text-xs font-medium text-stone-600">
                    Desde asiento
                    <input
                      type="number"
                      value={tarifa.asientoDesde}
                      {...fieldErrorFor(fieldErrors, `tarifasServicio.${index}.asientoDesde`)}
                      onChange={(event) =>
                        setTarifasServicio((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, asientoDesde: event.target.value }
                              : item,
                          ),
                        )
                      }
                      min="1"
                      step="1"
                      className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                      required
                    />
                    {fieldErrors[`tarifasServicio.${index}.asientoDesde`] && <p id={`tarifasServicio.${index}.asientoDesde-error`} className="mt-1 text-sm text-red-700">{fieldErrors[`tarifasServicio.${index}.asientoDesde`]}</p>}
                  </label>
                  <label className="text-xs font-medium text-stone-600">
                    Hasta asiento
                    <input
                      type="number"
                      value={tarifa.asientoHasta}
                      {...fieldErrorFor(fieldErrors, `tarifasServicio.${index}.asientoHasta`)}
                      onChange={(event) =>
                        setTarifasServicio((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, asientoHasta: event.target.value }
                              : item,
                          ),
                        )
                      }
                      min="1"
                      step="1"
                      className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                      required
                    />
                    {fieldErrors[`tarifasServicio.${index}.asientoHasta`] && <p id={`tarifasServicio.${index}.asientoHasta-error`} className="mt-1 text-sm text-red-700">{fieldErrors[`tarifasServicio.${index}.asientoHasta`]}</p>}
                  </label>
                  <label className="text-xs font-medium text-stone-600">
                    Precio final (Bs, IVA incluido)
                    <input
                      type="number"
                      value={tarifa.precio}
                      {...fieldErrorFor(fieldErrors, `tarifasServicio.${index}.precio`)}
                      onChange={(event) =>
                        setTarifasServicio((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, precio: event.target.value }
                              : item,
                          ),
                        )
                      }
                      min="0.01"
                      step="0.01"
                      inputMode="decimal"
                      placeholder="Ej.: 250"
                      className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
                      required
                    />
                    {fieldErrors[`tarifasServicio.${index}.precio`] && <p id={`tarifasServicio.${index}.precio-error`} className="mt-1 text-sm text-red-700">{fieldErrors[`tarifasServicio.${index}.precio`]}</p>}
                  </label>
                  <button
                    type="button"
                    aria-label={`Eliminar clase ${tarifa.nombre || index + 1}`}
                    onClick={() =>
                      setTarifasServicio((current) =>
                        current.filter((_, itemIndex) => itemIndex !== index),
                      )
                    }
                    className="self-end rounded-lg border border-stone-300 p-2 text-stone-600 hover:bg-white"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-stone-500">
              El precio más bajo se muestra como “Desde”. El precio por asiento ya incluye IVA; no se suma otro IVA ni comisión.
            </p>
          </div>

          {/* BOTÓN GUARDAR */}
          <button
            type="submit"
            disabled={saving}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#c62828] hover:bg-[#a61f1f] text-white font-semibold transition"
          >
            <Save size={18} /> {saving ? "Guardando..." : "Guardar viaje"}
          </button>
        </form>
      </div>
    </div>
  );
}
