"use client";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useState, useEffect } from "react";
import { Archive, ArrowLeft, ClipboardList, Plus, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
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
import { confirmDialog } from "@/components/ui/confirm-dialog";

type ViajeFormData = {
  clienteId?: Id<"clientes_ventas">;
  choferId: string;
  vehiculoId: string;
  origen: string;
  destino: string;
  precioPasaje: number | string;
  tarifasServicio: ServiceFareDraft[];
  fecha: string;
  horaSalida: string;
  estado: Doc<"viajes">["estado"];
};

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

export default function EditViajePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  // 🔹 Queries y Mutations
  const viaje = useQuery(api.viajes.obtener, { id: id as Id<"viajes"> });
  const actualizar = useMutation(api.viajes.actualizar);
  const archivar = useMutation(api.viajes.archivar);
  const historial = useQuery(api.viajes.historialDeViaje, {
    viajeId: id as Id<"viajes">,
  });

  const choferes = useQuery(api.choferes.listar, {}) ?? [];
  const vehiculosQuery = useQuery(api.vehiculos.listar, {});
  const vehiculos = vehiculosQuery ?? [];

  // 🔹 Estado local
  const [data, setData] = useState<ViajeFormData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Cargar datos del viaje
  useEffect(() => {
    if (viaje) {
      const vehiculo = vehiculosQuery?.find(
        (item) => item._id === viaje.vehiculoId,
      );
      const tarifasServicio = viaje.tarifasServicio?.map((tarifa) => ({
        nombre: tarifa.nombre,
        asientoDesde: String(tarifa.asientoDesde),
        asientoHasta: String(tarifa.asientoHasta),
        precio: String(tarifa.precio),
      })) ?? crearTarifasSugeridas(
        vehiculo?.capacidad ?? 0,
        vehiculo?.tipoVehiculoNombre ?? "Bus",
        vehiculo?.asientosPiso1,
        viaje.precioPasaje,
      );
      setData({
        clienteId: viaje.clienteId,
        choferId: viaje.choferId,
        vehiculoId: viaje.vehiculoId ?? "",
        origen: viaje.origen,
        destino: viaje.destino,
        precioPasaje:
          viaje.tarifasServicio?.length
            ? Math.min(...viaje.tarifasServicio.map((tarifa) => tarifa.precio))
            : viaje.precioPasaje ?? "",
        tarifasServicio,
        fecha: viaje.fecha ?? "",
        horaSalida: viaje.horaSalida ?? "",
        estado: viaje.estado,
      });
    }
  }, [viaje, vehiculosQuery]);

  function handleChange<K extends keyof ViajeFormData>(
    key: K,
    value: ViajeFormData[K]
  ) {
    setData((previous) =>
      previous ? { ...previous, [key]: value } : previous
    );
    setFieldErrors((previous) => {
      const remaining = { ...previous };
      delete remaining[String(key)];
      if (key === "tarifasServicio") {
        Object.keys(remaining)
          .filter((field) => field.startsWith("tarifasServicio."))
          .forEach((field) => delete remaining[field]);
      }
      return remaining;
    });
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    if (viaje?.archivadoEn) {
      setError("Restaura el viaje archivado desde el listado antes de editarlo.");
      return;
    }
    setError("");

    if (data?.estado !== viaje?.estado && data?.estado === "FINALIZADO") {
      if (
        !await confirmDialog(
          "¿Finalizar el viaje y guardar una copia histórica con sus pasajeros y facturas?"
        )
      ) {
        return;
      }
    }
    if (data?.estado !== viaje?.estado && data?.estado === "CANCELADO") {
      if (
        !await confirmDialog(
          "¿Cancelar el viaje? Los pasajes y facturas se conservarán; el sistema no procesa reembolsos automáticamente."
        )
      ) {
        return;
      }
    }

    const parsed = viajeSchema.safeParse(data);
    const futureDate = fechaHoraFuturaSchema.safeParse({
      fecha: data.fecha,
      hora: data.horaSalida,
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
    const tarifasNormalizadas = convertirTarifasServicio(data.tarifasServicio);
    if (
      tarifasNormalizadas.some(
        (tarifa) =>
          !tarifa.nombre ||
          !Number.isFinite(tarifa.precio) ||
          tarifa.precio <= 0,
      )
    ) {
      setError("Completa el nombre y la tarifa de cada clase de servicio.");
      return;
    }
    const precioMinimo = Math.min(
      ...tarifasNormalizadas.map((tarifa) => tarifa.precio),
    );

    try {
      setLoading(true);
      await actualizar({
        id: id as Id<"viajes">,
        ...(data.clienteId
          ? { clienteId: data.clienteId as Id<"clientes_ventas"> }
          : {}),
        choferId: parsed.data.choferId as Id<"choferes">,
        vehiculoId: parsed.data.vehiculoId as Id<"vehiculos">,
        origen: parsed.data.origen,
        destino: parsed.data.destino,
        precioPasaje: precioMinimo,
        tarifasServicio: tarifasNormalizadas,
        fecha: data.fecha ?? "",
        horaSalida: data.horaSalida ?? "",
        estado: data.estado,
      });
      router.push("/viajes");
    } catch (cause) {
      setError(getConvexErrorMessage(cause, "No se pudo actualizar el viaje."));
    } finally {
      setLoading(false);
    }
  };

  const handleArchivar = async () => {
    if (
      !await confirmDialog(
        "¿Archivar este viaje? Se conservarán el historial, los pasajes y las facturas."
      )
    ) {
      return;
    }
    try {
      await archivar({ id: id as Id<"viajes"> });
      router.push("/viajes");
    } catch (cause) {
      setError(getConvexErrorMessage(cause, "No se pudo archivar el viaje."));
    }
  };

  if (!data)
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf9f7] text-[#292524]">
        Cargando viaje...
      </div>
    );

  return (
    <div className="min-h-screen bg-[#faf9f7] p-8 text-[#292524]">
      <div className="max-w-3xl mx-auto bg-[#ffffff] rounded-2xl border border-[#e7e5e4] p-8 space-y-6 shadow-lg">
        {/* 🔹 Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Detalle y edición del viaje</h1>
          <div className="flex flex-wrap items-center gap-3">
            {(data.estado === "FINALIZADO" || data.estado === "CANCELADO") &&
              !viaje?.archivadoEn && (
                <button
                  type="button"
                  onClick={handleArchivar}
                  className="inline-flex items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-100"
                >
                  <Archive size={18} /> Archivar historial
                </button>
              )}
            <Link
              href={`/viajes/${id}/manifiesto`}
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-100"
            >
              <ClipboardList size={18} /> Manifiesto
            </Link>
            <Link
              href="/viajes"
              className="flex items-center gap-2 text-[#c62828] hover:text-[#b91c1c]"
            >
              <ArrowLeft size={18} /> Volver
            </Link>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-2 rounded-lg">
            {error}
          </div>
        )}

        {viaje?.archivadoEn && (
          <p className="rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-700">
            Este viaje está archivado. Puedes restaurarlo desde el listado de viajes.
          </p>
        )}

        {historial && historial.length > 0 && (
          <section className="space-y-4 rounded-xl border border-stone-200 bg-stone-50 p-5">
            <h2 className="text-lg font-bold">Historial del viaje</h2>
            {historial.map((registro) => (
              <article
                key={registro._id}
                className="rounded-lg border border-stone-200 bg-white p-4"
              >
                <h3 className="font-semibold">
                  {registro.accion === "FINALIZADO" ? "Viaje finalizado" : "Viaje cancelado"}
                  {" · "}
                  {new Date(registro.registradoEn).toLocaleString("es-BO")}
                </h3>
                <p className="mt-1 text-sm text-stone-700">
                  {registro.viaje.origen} → {registro.viaje.destino}
                  {" · "}
                  {registro.viaje.fecha ?? "Sin fecha"}
                  {registro.viaje.horaSalida ? ` ${registro.viaje.horaSalida}` : ""}
                  {" · Pasaje: "}
                  {registro.viaje.precioPasaje?.toLocaleString("es-BO", {
                    style: "currency",
                    currency: "BOB",
                  }) ?? "Sin precio"}
                </p>
                <p className="mt-1 text-sm text-stone-600">
                  Conductor:{" "}
                  {registro.chofer
                    ? `${registro.chofer.nombre} ${registro.chofer.apellido}`
                    : "No disponible"}
                  {" · Bus: "}
                  {registro.vehiculo?.nombre ?? "No disponible"}
                </p>
                <p className="mt-3 text-sm font-semibold text-stone-800">
                  Pasajeros registrados: {registro.pasajeros.length}
                </p>
                {registro.pasajeros.length > 0 && (
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full min-w-[35rem] text-left text-sm">
                      <thead className="text-xs uppercase text-stone-500">
                        <tr>
                          <th className="py-2 pr-3">Pasajero</th>
                          <th className="py-2 pr-3">Documento</th>
                          <th className="py-2 pr-3">Asiento</th>
                          <th className="py-2 pr-3">Comprobante</th>
                          <th className="py-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {registro.pasajeros.map((pasajero, index) => (
                          <tr key={`${pasajero.facturaId}-${index}`}>
                            <td className="py-2 pr-3">{pasajero.nombre}</td>
                            <td className="py-2 pr-3">{pasajero.documento}</td>
                            <td className="py-2 pr-3">{pasajero.asiento ?? "—"}</td>
                            <td className="py-2 pr-3">{pasajero.facturaNumero}</td>
                            <td className="py-2 text-right">
                              {pasajero.facturaTotal.toLocaleString("es-BO", {
                                style: "currency",
                                currency: "BOB",
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            ))}
          </section>
        )}

        {/* 🔹 Formulario */}
        <form noValidate onSubmit={handleSave} className="grid gap-4">
          {/* Chofer */}
          <div>
            <label className="text-sm text-[#78716c] block mb-1">Conductor *</label>
            <select
              value={data.choferId}
              {...fieldErrorFor(fieldErrors, "choferId")}
              onChange={(e) => handleChange("choferId", e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:ring-2 focus:ring-[#c62828]"
            >
              <option value="">Seleccionar chofer</option>
              {choferes.map((ch) => (
                <option key={ch._id} value={ch._id}>
                  {ch.nombre} {ch.apellido}
                </option>
              ))}
            </select>
            {fieldErrors.choferId && <p id="choferId-error" className="mt-1 text-sm text-red-700">{fieldErrors.choferId}</p>}
          </div>

          {/* Vehículo */}
          <div>
            <label className="text-sm text-[#78716c] block mb-1">Bus *</label>
            <select
              value={data.vehiculoId || ""}
              {...fieldErrorFor(fieldErrors, "vehiculoId")}
              onChange={(event) => {
                const vehiculoId = event.target.value;
                const bus = vehiculos.find(
                  (item) => String(item._id) === vehiculoId,
                );
                setData((current) =>
                  current
                    ? {
                        ...current,
                        vehiculoId,
                        tarifasServicio: bus?.capacidad
                          ? crearTarifasSugeridas(
                              bus.capacidad,
                              bus.tipoVehiculoNombre,
                              bus.asientosPiso1,
                              Number(current.precioPasaje),
                            )
                          : [],
                      }
                    : current,
                );
              }}
              className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:ring-2 focus:ring-[#c62828]"
            >
              <option value="">Seleccionar vehículo</option>
              {vehiculos
                .filter((v) => v.estado === "OPERATIVO")
                .map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.nombre} · {v.tipoVehiculoNombre} · {v.patente ?? "sin patente"}
                  </option>
                ))}
            </select>
            {fieldErrors.vehiculoId && <p id="vehiculoId-error" className="mt-1 text-sm text-red-700">{fieldErrors.vehiculoId}</p>}
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-[#78716c] block mb-1">Fecha de salida</label>
              <input
                type="date"
                value={data.fecha ?? ""}
                {...fieldErrorFor(fieldErrors, "fecha")}
                onChange={(e) => handleChange("fecha", e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-white text-stone-800 focus:ring-2 focus:ring-[#c62828]"
              />
              {fieldErrors.fecha && <p id="fecha-error" className="mt-1 text-sm text-red-700">{fieldErrors.fecha}</p>}
            </div>
            <div>
              <label className="text-sm text-[#78716c] block mb-1">Hora de salida</label>
              <input
                type="time"
                value={data.horaSalida ?? ""}
                {...fieldErrorFor(fieldErrors, "horaSalida")}
                onChange={(e) => handleChange("horaSalida", e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-white text-stone-800 focus:ring-2 focus:ring-[#c62828]"
              />
              {fieldErrors.horaSalida && <p id="horaSalida-error" className="mt-1 text-sm text-red-700">{fieldErrors.horaSalida}</p>}
            </div>
          </div>

          {/* Origen y destino */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-[#78716c] block mb-1">Origen *</label>
              <input
                type="text"
                value={data.origen}
                {...fieldErrorFor(fieldErrors, "origen")}
                onChange={(e) => handleChange("origen", e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:ring-2 focus:ring-[#c62828]"
              />
              {fieldErrors.origen && <p id="origen-error" className="mt-1 text-sm text-red-700">{fieldErrors.origen}</p>}
            </div>
            <div>
              <label className="text-sm text-[#78716c] block mb-1">Destino *</label>
              <input
                type="text"
                value={data.destino}
                {...fieldErrorFor(fieldErrors, "destino")}
                onChange={(e) => handleChange("destino", e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:ring-2 focus:ring-[#c62828]"
              />
              {fieldErrors.destino && <p id="destino-error" className="mt-1 text-sm text-red-700">{fieldErrors.destino}</p>}
            </div>
          </div>

          {/* Tarifas por clase */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-stone-700">
                  Clases y precios por asiento *
                </h2>
                <p className="text-xs text-stone-500">
                  Las tarifas deben cubrir todos los asientos sin cruces ni espacios.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleChange("tarifasServicio", [
                    ...data.tarifasServicio,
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
              {data.tarifasServicio.map((tarifa, index) => (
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
                        handleChange(
                          "tarifasServicio",
                          data.tarifasServicio.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, nombre: event.target.value }
                              : item,
                          ),
                        )
                      }
                      maxLength={40}
                      placeholder="Cama"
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
                        handleChange(
                          "tarifasServicio",
                          data.tarifasServicio.map((item, itemIndex) =>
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
                        handleChange(
                          "tarifasServicio",
                          data.tarifasServicio.map((item, itemIndex) =>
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
                        handleChange(
                          "tarifasServicio",
                          data.tarifasServicio.map((item, itemIndex) =>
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
                      handleChange(
                        "tarifasServicio",
                        data.tarifasServicio.filter(
                          (_, itemIndex) => itemIndex !== index,
                        ),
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

          {/* Estado */}
          <div>
            <label className="text-sm text-[#78716c] block mb-1">Estado *</label>
            <select
              value={data.estado}
              onChange={(e) =>
                handleChange("estado", e.target.value as ViajeFormData["estado"])
              }
              className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:ring-2 focus:ring-[#c62828]"
            >
              <option value="PENDIENTE">PENDIENTE</option>
              <option value="EN_CURSO">EN CURSO</option>
              <option value="FINALIZADO">FINALIZADO</option>
              <option value="CANCELADO">CANCELADO</option>
            </select>
          </div>

          {/* Botones de acción */}
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="submit"
              disabled={loading || Boolean(viaje?.archivadoEn)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${
                loading || viaje?.archivadoEn
                  ? "bg-stone-300 cursor-not-allowed text-stone-600"
                  : "bg-[#c62828] hover:bg-[#b91c1c] text-white"
              }`}
            >
              <Save size={18} /> {loading ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
