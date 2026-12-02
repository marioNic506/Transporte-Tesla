"use client";

import { useRouter } from "next/navigation";
import { usePaginatedQuery, useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { useState, useEffect, type FormEvent } from "react";
import { ArrowLeft, BusFront, Save, Loader2, UserPlus } from "lucide-react";
import Link from "next/link";
import type { Id } from "@convex/_generated/dataModel";
import { calcularTotalesPasajes } from "@convex/lib/ticketTotals";
import { tarifaParaAsiento } from "@convex/lib/serviceFares";
import {
  ciNitBoliviaSchema,
  correoSchema,
  fieldErrorFor,
  getConvexErrorMessage,
  getFieldErrors,
  montoBobSchema,
  telefonoBoliviaSchema,
  trimmedText,
  type FieldErrors,
} from "@/lib/validators";
import { z } from "zod";

const pasajeroRapidoSchema = z.object({
  nombre: trimmedText("El nombre completo", 2, 120),
  ci: ciNitBoliviaSchema,
  telefono: telefonoBoliviaSchema,
  email: correoSchema,
});

type ItemVenta = {
  viajeId: Id<"viajes">;
  asiento: number;
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  tipoVehiculoNombre: string;
  servicioNombre: string;
};

type ClienteSeleccionado = {
  _id: Id<"clientes_ventas">;
  razonSocial: string;
  alias: string;
  estado: "ACTIVO" | "INACTIVO";
};

export default function NuevaFacturaVentaPage() {
  const router = useRouter();

  // 🔹 Queries
  const clientesQuery = useQuery(api.clientes_ventas.listar, {});
  const clientes = clientesQuery ?? [];
  const {
    results: viajes,
    status: estadoViajes,
    loadMore: cargarMasViajes,
  } = usePaginatedQuery(
    api.viajes.listarConVehiculoYPrecioPaginado,
    {},
    { initialNumItems: 50 },
  );
  const ultimoNumero = useQuery(api.facturas_ventas.ultimoNumeroPorSucursal, {
    sucursal: "PT01",
  });
  const [viajeSeleccionadoId, setViajeSeleccionadoId] =
    useState<Id<"viajes"> | null>(null);
  const [selectedFloor, setSelectedFloor] = useState(1);
  const asientosViaje = useQuery(
    api.viajes.asientosDelViaje,
    viajeSeleccionadoId ? { viajeId: viajeSeleccionadoId } : "skip"
  );

  const crearFactura = useMutation(api.facturas_ventas.crear);
  const crearCliente = useMutation(api.clientes_ventas.crear);

  // 🔹 Estado general
  const [clienteId, setClienteId] = useState<Id<"clientes_ventas"> | "">("");
  const [pasajeroCreado, setPasajeroCreado] =
    useState<ClienteSeleccionado | null>(null);
  const [mostrarAltaRapida, setMostrarAltaRapida] = useState(false);
  const [nombrePasajero, setNombrePasajero] = useState("");
  const [ciPasajero, setCiPasajero] = useState("");
  const [telefonoPasajero, setTelefonoPasajero] = useState("");
  const [emailPasajero, setEmailPasajero] = useState("");
  const [savingPassenger, setSavingPassenger] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [success, setSuccess] = useState("");
  const [tipoComprobante, setTipoComprobante] = useState<
    "FACTURA_A" | "FACTURA_B" | "FACTURA_C"
  >("FACTURA_B");
  const [numero, setNumero] = useState("PT0100000001");
  const [items, setItems] = useState<ItemVenta[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Fechas y horas según la zona horaria de Bolivia.
  const ahora = new Date();
  const fecha = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/La_Paz",
  }).format(ahora);
  const hora = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/La_Paz",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(ahora);
  const fechaHoy = fecha;

  // 🔹 Generar número correlativo
  useEffect(() => {
    if (!ultimoNumero) return;
    const suc = "PT01";
    const siguiente = (Number(ultimoNumero.slice(4)) || 0) + 1;
    const numeroNuevo = suc + String(siguiente).padStart(8, "0");
    setNumero(numeroNuevo);
    setLoading(false);
  }, [ultimoNumero]);

  // Las salidas son compartidas por todos los pasajeros, no se asignan al crear el viaje.
  const viajesCliente = viajes.filter(
    (viaje) =>
      viaje.estado === "PENDIENTE" &&
      viaje.fecha &&
      viaje.horaSalida &&
      (viaje.fecha > fechaHoy ||
        (viaje.fecha === fechaHoy && viaje.horaSalida >= hora))
  );

  const viajeSeleccionado = viajesCliente.find(
    (viaje) => viaje._id === viajeSeleccionadoId
  );
  const lowerFloorSeats =
    asientosViaje?.asientosPiso1 ??
    Math.ceil((asientosViaje?.capacidad ?? 0) / 2);
  const floorMaps = asientosViaje
    ? asientosViaje.pisos === 2
      ? [
          {
            floor: 1,
            label: "Piso inferior",
            seats: Array.from({ length: lowerFloorSeats }, (_, index) => index + 1),
          },
          {
            floor: 2,
            label: "Piso superior",
            seats: Array.from(
              {
                length: asientosViaje.capacidad - lowerFloorSeats,
              },
              (_, index) => lowerFloorSeats + index + 1,
            ),
          },
        ]
      : [
          {
            floor: 1,
            label: "Piso único",
            seats: Array.from(
              { length: asientosViaje.capacidad },
              (_, index) => index + 1,
            ),
          },
        ]
    : [];
  const activeFloorMap =
    floorMaps.find((floorMap) => floorMap.floor === selectedFloor) ??
    floorMaps[0];

  async function handleRegistrarPasajeroRapido(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setFieldErrors({});

    if (!clientesQuery) {
      setError("Espera a que cargue la lista de pasajeros e inténtalo otra vez.");
      return;
    }

    const parsedPassenger = pasajeroRapidoSchema.safeParse({
      nombre: nombrePasajero,
      ci: ciPasajero,
      telefono: telefonoPasajero,
      email: emailPasajero,
    });
    if (!parsedPassenger.success) {
      setFieldErrors(getFieldErrors(parsedPassenger.error));
      setError("Revisa los campos indicados antes de registrar al pasajero.");
      return;
    }
    const { nombre, ci: documento, telefono, email } = parsedPassenger.data;
    const documentoNormalizado = documento.replace(/\D/g, "");

    const existente = clientes.find(
      (cliente) => cliente.cuit.replace(/\D/g, "") === documentoNormalizado
    );
    if (existente) {
      if (existente.estado !== "ACTIVO") {
        setError(
          "Esta CI ya pertenece a un pasajero inactivo. Actívalo antes de vender."
        );
        return;
      }
      setClienteId(existente._id);
      setItems([]);
      setMostrarAltaRapida(false);
      setSuccess("El pasajero ya estaba registrado y quedó seleccionado.");
      return;
    }

    try {
      setSavingPassenger(true);
      const nuevoClienteId = await crearCliente({
        razonSocial: nombre,
        alias: "",
        cuit: documento,
        direccion: "",
        telefono,
        email,
        estado: "ACTIVO",
      });
      setPasajeroCreado({
        _id: nuevoClienteId,
        razonSocial: nombre,
        alias: "",
        estado: "ACTIVO",
      });
      setClienteId(nuevoClienteId);
      setItems([]);
      setNombrePasajero("");
      setCiPasajero("");
      setTelefonoPasajero("");
      setEmailPasajero("");
      setMostrarAltaRapida(false);
      setSuccess("Pasajero registrado y seleccionado. Elige la salida y el asiento.");
    } catch (err) {
      const message = getConvexErrorMessage(err, "No se pudo registrar al pasajero.");
      if (message.includes("Ya existe un pasajero")) {
        const pasajeroRegistrado = clientes.find(
          (cliente) =>
            cliente.cuit.replace(/\D/g, "") === documentoNormalizado
        );
        if (pasajeroRegistrado?.estado === "ACTIVO") {
          setPasajeroCreado({
            _id: pasajeroRegistrado._id,
            razonSocial: pasajeroRegistrado.razonSocial,
            alias: pasajeroRegistrado.alias ?? "",
            estado: "ACTIVO",
          });
          setClienteId(pasajeroRegistrado._id);
          setItems([]);
          setMostrarAltaRapida(false);
          setSuccess("El pasajero ya estaba registrado y quedó seleccionado.");
        } else {
          setError(
            "La CI ya está registrada. Espera a que se actualice la lista y vuelve a intentarlo."
          );
        }
      } else {
        setError(message);
        setFieldErrors({});
      }
    } finally {
      setSavingPassenger(false);
    }
  }

  const addSeat = (viaje: (typeof viajes)[number], asiento: number) => {
    const tarifa = tarifaParaAsiento(
      asiento,
      viaje.tarifasServicio,
      viaje.precioPasaje,
    );
    if (!tarifa || !Number.isFinite(tarifa.precio) || tarifa.precio <= 0) {
      setError(`No hay precio configurado para el asiento ${asiento}.`);
      return;
    }

    const desc = `${viaje.origen} → ${viaje.destino} · Asiento ${asiento}`;

    if (items.some((item) => item.viajeId === viaje._id)) {
      setError(
        "El pasajero seleccionado ya tiene un asiento para esta salida. Registra otra venta con los datos del siguiente viajero."
      );
      return;
    }

    if (
      items.some(
        (item) => item.viajeId === viaje._id && item.asiento === asiento
      )
    ) {
      return;
    }

    setError("");
    setItems((prev) => [
      ...prev,
      {
        viajeId: viaje._id,
        asiento,
        descripcion: desc,
        cantidad: 1,
        precioUnitario: tarifa.precio,
        subtotal: tarifa.precio,
        tipoVehiculoNombre: viaje.tipoVehiculoNombre,
        servicioNombre: tarifa.nombre,
      },
    ]);
  };

  // 🔹 Calcular totales
  const { importePasajes: subtotal, iva, total } = calcularTotalesPasajes(
    items.reduce((acc, item) => acc + item.subtotal, 0)
  );

  // 🔹 Guardar factura
  async function handleGuardar() {
    if (!clienteId || numero.length !== 12 || items.length === 0) {
      setFieldErrors({
        ...fieldErrors,
        ...(!clienteId ? { clienteId: "Selecciona un pasajero." } : {}),
      });
      setError("Completa pasajero, número y al menos un asiento.");
      return;
    }
    setFieldErrors({});
    if (items.some((item) => !montoBobSchema.safeParse(item.precioUnitario).success)) {
      setError(
        "Cada salida debe tener un precio por pasaje configurado."
      );
      return;
    }

    try {
      setSaving(true);
      setError("");
      await crearFactura({
        clienteId: clienteId as Id<"clientes_ventas">,
        contratoId: undefined,
        numero,
        tipoComprobante,
        fecha,
        hora,
        items: items.map((i) => ({
          viajeId: i.viajeId,
          descripcion: i.descripcion,
          cantidad: i.cantidad,
          precioUnitario: i.precioUnitario,
          subtotal: i.subtotal,
          asiento: i.asiento,
        })),
        subtotal,
        iva,
        total,
        estado: "EMITIDA",
      });
      router.push("/facturas-ventas");
    } catch (err) {
      setError(getConvexErrorMessage(err, "Error al crear la factura."));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf9f7] text-[#292524]">
        <Loader2 className="animate-spin mr-2" /> Cargando numeración…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf9f7] text-stone-800 p-8 space-y-8">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900">Nueva venta de pasaje</h1>
        <Link
          href="/facturas-ventas"
          className="flex items-center gap-2 text-red-700 hover:text-red-900"
        >
          <ArrowLeft size={18} /> Volver
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          {success}
        </div>
      )}

      {/* CABECERA */}
<div className="bg-white border border-stone-200 border-t-4 border-t-[#c62828] rounded-2xl p-8 space-y-8 shadow-sm w-[95%] max-w-[1500px] mx-auto">
        <div className="grid md:grid-cols-2 gap-4">
          {/* Cliente */}
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="pasajero-existente" className="text-sm text-stone-700">
                Pasajero *
              </label>
              <button
                type="button"
                onClick={() => {
                  setMostrarAltaRapida((mostrar) => !mostrar);
                  setError("");
                  setSuccess("");
                }}
                className="inline-flex items-center gap-1 text-sm font-semibold text-red-700 hover:text-red-900"
              >
                <UserPlus size={16} />
                {mostrarAltaRapida ? "Elegir registrado" : "Registrar rápido"}
              </button>
            </div>
            {mostrarAltaRapida ? (
              <form
                noValidate
                onSubmit={handleRegistrarPasajeroRapido}
                className="space-y-3 rounded-xl border border-red-100 bg-red-50/50 p-4"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pasajero-nombre" className="mb-1 block text-sm text-stone-700">
                      Nombre completo *
                    </label>
                    <input
                      id="pasajero-nombre"
                      autoComplete="name"
                      required
                      value={nombrePasajero}
                      {...fieldErrorFor(fieldErrors, "nombre")}
                      onChange={(event) => {
                        setNombrePasajero(event.target.value);
                        setFieldErrors((current) => ({ ...current, nombre: "" }));
                      }}
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-800"
                    />
                    {fieldErrors.nombre && <p id="nombre-error" className="mt-1 text-sm text-red-700">{fieldErrors.nombre}</p>}
                  </div>
                  <div>
                    <label htmlFor="pasajero-ci" className="mb-1 block text-sm text-stone-700">
                      CI / NIT *
                    </label>
                    <input
                      id="pasajero-ci"
                      inputMode="numeric"
                      autoComplete="off"
                      required
                      maxLength={18}
                      value={ciPasajero}
                      {...fieldErrorFor(fieldErrors, "ci")}
                      onChange={(event) => {
                        setCiPasajero(event.target.value);
                        setFieldErrors((current) => ({ ...current, ci: "" }));
                      }}
                      placeholder="Número de cédula"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-800"
                    />
                    {fieldErrors.ci && <p id="ci-error" className="mt-1 text-sm text-red-700">{fieldErrors.ci}</p>}
                  </div>
                  <div>
                    <label htmlFor="pasajero-telefono" className="mb-1 block text-sm text-stone-700">
                      Celular *
                    </label>
                    <input
                      id="pasajero-telefono"
                      type="tel"
                      autoComplete="tel"
                      required
                      value={telefonoPasajero}
                      {...fieldErrorFor(fieldErrors, "telefono")}
                      onChange={(event) => {
                        setTelefonoPasajero(event.target.value);
                        setFieldErrors((current) => ({ ...current, telefono: "" }));
                      }}
                      placeholder="Ej.: 7XXXXXXX"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-800"
                    />
                    {fieldErrors.telefono && <p id="telefono-error" className="mt-1 text-sm text-red-700">{fieldErrors.telefono}</p>}
                  </div>
                  <div>
                    <label htmlFor="pasajero-email" className="mb-1 block text-sm text-stone-700">
                      Correo (opcional)
                    </label>
                    <input
                      id="pasajero-email"
                      type="email"
                      autoComplete="email"
                      value={emailPasajero}
                      {...fieldErrorFor(fieldErrors, "email")}
                      onChange={(event) => {
                        setEmailPasajero(event.target.value);
                        setFieldErrors((current) => ({ ...current, email: "" }));
                      }}
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-800"
                    />
                    {fieldErrors.email && <p id="email-error" className="mt-1 text-sm text-red-700">{fieldErrors.email}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={savingPassenger || !clientesQuery}
                    className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <UserPlus size={16} />
                    {savingPassenger ? "Registrando..." : "Registrar y continuar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMostrarAltaRapida(false)}
                    className="rounded-lg border border-stone-300 bg-white px-4 py-2 font-medium text-stone-700 hover:bg-stone-100"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <>
                <select
                  id="pasajero-existente"
                  value={clienteId}
                  {...fieldErrorFor(fieldErrors, "clienteId")}
                  onChange={(e) => {
                    setClienteId(e.target.value as Id<"clientes_ventas">);
                    setItems([]);
                    setError("");
                    setFieldErrors((current) => ({ ...current, clienteId: "" }));
                    setSuccess("");
                  }}
                  className="w-full rounded-lg border border-[#d6d3d1] bg-white px-3 py-2 text-stone-800 focus:ring-2 focus:ring-[#c62828]"
                >
                  <option value="">Seleccionar pasajero</option>
                  {pasajeroCreado &&
                    !clientes.some((cliente) => cliente._id === pasajeroCreado._id) && (
                      <option value={pasajeroCreado._id}>
                        {pasajeroCreado.alias
                          ? `${pasajeroCreado.alias} (${pasajeroCreado.razonSocial})`
                          : pasajeroCreado.razonSocial}
                      </option>
                    )}
                  {clientes
                    .filter((cliente) => cliente.estado === "ACTIVO")
                    .map((cliente) => (
                      <option key={cliente._id} value={cliente._id}>
                        {cliente.alias
                          ? `${cliente.alias} (${cliente.razonSocial})`
                          : cliente.razonSocial}
                      </option>
                    ))}
                </select>
                {fieldErrors.clienteId && <p id="clienteId-error" className="mt-1 text-sm text-red-700">{fieldErrors.clienteId}</p>}
              </>
            )}
          </div>

          {/* Tipo, sucursal y número */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-sm mb-1 block">Tipo</label>
              <select
                value={tipoComprobante}
                onChange={(e) =>
                  setTipoComprobante(
                    e.target.value as "FACTURA_A" | "FACTURA_B" | "FACTURA_C"
                  )
                }
                className="w-full rounded-lg border border-[#d6d3d1] bg-[#f5f5f4] px-3 py-2 text-stone-800 focus:ring-2 focus:ring-[#c62828]"
              >
                <option value="FACTURA_B">Comprobante interno Tesla</option>
              </select>
            </div>
            <div>
              <label className="text-sm mb-1 block">Sucursal</label>
              <input
                type="text"
                value="PT01"
                readOnly
                className="w-full rounded-lg border border-[#d6d3d1] bg-[#f5f5f4] px-3 py-2 text-center font-mono tracking-widest text-stone-600 opacity-80"
              />
            </div>
            <div>
              <label className="text-sm mb-1 block">Número *</label>
              <input
                type="text"
                value={numero.slice(4)}
                readOnly
                className="w-full rounded-lg border border-[#d6d3d1] bg-[#f5f5f4] px-3 py-2 text-center font-mono tracking-widest text-[#292524]"
              />
            </div>
          </div>
        </div>

        {/* VIAJES */}
        <section className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-stone-900">
              Salidas disponibles
            </h3>
            <p className="text-sm text-stone-600">
              Elige una salida y asigna un asiento al pasajero seleccionado. Para otro viajero, registra una venta con sus datos.
            </p>
          </div>

          {viajesCliente.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-stone-200">
              <table className="w-full text-sm">
                <thead className="bg-stone-100 text-left text-stone-600">
                  <tr>
                    <th className="p-3">Ruta y salida</th>
                    <th className="p-3">Bus</th>
                    <th className="p-3 text-center">Capacidad</th>
                    <th className="p-3 text-right">Precio final / pasaje (IVA incluido)</th>
                    <th className="p-3 text-center">Asientos</th>
                  </tr>
                </thead>
                <tbody>
                  {viajesCliente.map((viaje) => (
                    <tr
                      key={viaje._id}
                      className={`border-t border-stone-200 transition ${
                        viajeSeleccionadoId === viaje._id
                          ? "bg-red-50"
                          : "hover:bg-stone-50"
                      }`}
                    >
                      <td className="p-3">
                        <p className="font-semibold text-stone-900">
                          {viaje.origen} → {viaje.destino}
                        </p>
                        <p className="text-xs text-stone-600">
                          {new Date(`${viaje.fecha}T00:00:00`).toLocaleDateString("es-BO")}
                          {" · "}{viaje.horaSalida}
                        </p>
                      </td>
                      <td className="p-3">
                        <p className="font-medium">{viaje.vehiculoNombre}</p>
                        <p className="text-xs text-stone-600">
                          {viaje.tipoVehiculoNombre}
                        </p>
                      </td>
                      <td className="p-3 text-center">
                        {viaje.capacidad > 0
                          ? `${viaje.capacidad} asientos · ${viaje.pisos === 2 ? "2 pisos" : "1 piso"}`
                          : "Sin capacidad"}
                      </td>
                      <td className="p-3 text-right">
                        <div className="space-y-1">
                          {(viaje.tarifasServicio ?? []).map((tarifa) => (
                            <p
                              key={`${tarifa.nombre}-${tarifa.asientoDesde}`}
                              className="text-xs"
                            >
                              <span className="font-semibold">
                                {tarifa.nombre} ({tarifa.asientoDesde}–{tarifa.asientoHasta}):
                              </span>{" "}
                              {tarifa.precio > 0
                                ? tarifa.precio.toLocaleString("es-BO", {
                                    style: "currency",
                                    currency: "BOB",
                                  })
                                : "Precio pendiente"}
                            </p>
                          ))}
                          {!viaje.tarifasServicio?.length && viaje.precioPasaje > 0 && (
                            <p>
                              {viaje.precioPasaje.toLocaleString("es-BO", {
                                style: "currency",
                                currency: "BOB",
                              })}
                            </p>
                          )}
                          {viaje.precioPasaje <= 0 && "Precio pendiente"}
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          disabled={
                            !viaje.capacidad ||
                            viaje.vehiculoEstado !== "OPERATIVO" ||
                            viaje.precioPasaje <= 0
                          }
                          onClick={() => {
                            setSelectedFloor(1);
                            setViajeSeleccionadoId(
                              viajeSeleccionadoId === viaje._id
                                ? null
                                : viaje._id,
                            );
                          }}
                          className="rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
                        >
                          {viajeSeleccionadoId === viaje._id
                            ? "Asientos abiertos"
                            : "Ver asientos"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-6 text-center">
              <p className="font-medium text-stone-800">
                {estadoViajes === "LoadingFirstPage"
                  ? "Cargando salidas..."
                  : "No hay salidas futuras"}
              </p>
              <p className="mt-1 text-sm text-stone-600">
                Registra una salida con bus, capacidad, fecha y hora para vender pasajes.
              </p>
            </div>
          )}
          {estadoViajes === "CanLoadMore" && (
            <button
              type="button"
              onClick={() => cargarMasViajes(50)}
              className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cargar más salidas
            </button>
          )}

          {viajeSeleccionado && (
            <div className="grid gap-6 rounded-xl border border-stone-200 bg-stone-50 p-5 md:grid-cols-[minmax(0,1fr)_260px]">
              <div>
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="font-semibold text-stone-900">
                        Selecciona piso y asiento
                    </h4>
                    <p className="text-sm text-stone-600">
                      {viajeSeleccionado.origen} → {viajeSeleccionado.destino}
                      {" · "}{viajeSeleccionado.vehiculoNombre}
                    </p>
                  </div>
                  {asientosViaje && !asientosViaje.ventaSinAsiento && (
                    <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800">
                      {Math.max(
                        0,
                        asientosViaje.capacidad -
                          asientosViaje.asientosVendidos.length -
                          items.filter(
                            (item) => item.viajeId === viajeSeleccionado._id
                          ).length
                      )} disponibles
                    </span>
                  )}
                </div>
                {viajeSeleccionado.precioPasaje <= 0 ? (
                  <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    Esta salida no tiene precio por pasaje. Pide al administrador
                    que lo configure en la ficha del viaje.
                  </p>
                ) : (
                  <p className="mb-4 rounded-lg border border-stone-200 bg-white p-3 text-sm text-stone-700">
                    Precio final por pasaje (IVA incluido):{" "}
                    <strong>
                      Desde{" "}
                      {viajeSeleccionado.precioPasaje.toLocaleString("es-BO", {
                        style: "currency",
                        currency: "BOB",
                      })}
                    </strong>
                    <span className="mt-1 block">
                      El importe exacto depende de la clase del asiento.
                    </span>
                  </p>
                )}

                {!asientosViaje ? (
                  <p className="text-sm text-stone-600">Cargando asientos...</p>
                ) : asientosViaje.ventaSinAsiento ? (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    Esta salida tiene una venta anterior sin asiento registrado. Revisa esa venta antes de ofrecer asientos.
                  </p>
                ) : asientosViaje.capacidad < 1 ? (
                  <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                    Este bus no tiene una capacidad válida. Actualiza el número de asientos en la ficha del bus.
                  </p>
                ) : (
                  <div className="pb-2">
                    <div
                      className="mb-4 flex flex-wrap gap-2"
                      role="tablist"
                      aria-label="Piso del bus"
                    >
                      {floorMaps.map((floorMap) => {
                        const active = selectedFloor === floorMap.floor;
                        const availableSeats = floorMap.seats.filter(
                          (seat) =>
                            !asientosViaje.asientosVendidos.includes(seat) &&
                            !items.some(
                              (item) => item.viajeId === viajeSeleccionado._id,
                            ),
                        ).length;
                        return (
                          <button
                            key={floorMap.floor}
                            id={`seller-seat-floor-tab-${floorMap.floor}`}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            aria-controls={`seller-seat-floor-panel-${floorMap.floor}`}
                            onClick={() => setSelectedFloor(floorMap.floor)}
                            className={`min-w-40 rounded-xl border px-4 py-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 ${
                              active
                                ? "border-red-700 bg-red-50 text-red-900 shadow-sm"
                                : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                            }`}
                          >
                            <span className="block font-semibold">{floorMap.label}</span>
                            <span className="mt-0.5 block text-xs">
                              {availableSeats} libres · {floorMap.seats.length} asientos
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {activeFloorMap && (
                      <section
                        id={`seller-seat-floor-panel-${activeFloorMap.floor}`}
                        role="tabpanel"
                        aria-labelledby={`seller-seat-floor-tab-${activeFloorMap.floor}`}
                        className="mx-auto max-w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 shadow-sm sm:p-5"
                      >
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <div>
                            <h5 className="font-bold text-slate-900">
                              {activeFloorMap.label}
                            </h5>
                            <p className="text-sm text-slate-600">
                              Asientos {activeFloorMap.seats[0]}–
                              {activeFloorMap.seats[activeFloorMap.seats.length - 1]}
                            </p>
                          </div>
                          <BusFront
                            size={25}
                            aria-hidden="true"
                            className="text-red-700"
                          />
                        </div>
                        <div className="overflow-x-auto rounded-2xl border-2 border-slate-300 bg-white p-3 sm:p-4">
                          <div className="min-w-max">
                            <div className="mb-3 flex items-center justify-between rounded-lg bg-red-50 px-3 py-2 text-xs font-bold uppercase tracking-wider text-red-800">
                              <span className="flex items-center gap-2">
                                <BusFront size={17} aria-hidden="true" />
                                Frente del bus
                              </span>
                              <span className="text-slate-600">Parte trasera</span>
                            </div>
                            <div
                              className="grid gap-x-2 gap-y-1"
                              style={{
                                gridTemplateColumns: `repeat(${Math.ceil(activeFloorMap.seats.length / 4)}, minmax(2.75rem, 2.75rem))`,
                                gridTemplateRows:
                                  "repeat(2, 2.75rem) 1rem repeat(2, 2.75rem)",
                              }}
                            >
                              {activeFloorMap.seats.map((asiento, index) => {
                                const vendido =
                                  asientosViaje.asientosVendidos.includes(asiento);
                                const tarifa = tarifaParaAsiento(
                                  asiento,
                                  viajeSeleccionado.tarifasServicio,
                                  viajeSeleccionado.precioPasaje,
                                );
                                const enVenta = items.some(
                                  (item) =>
                                    item.viajeId === viajeSeleccionado._id &&
                                    item.asiento === asiento,
                                );
                                const pasajeroEnViaje = items.some(
                                  (item) => item.viajeId === viajeSeleccionado._id,
                                );
                                return (
                                  <button
                                    key={asiento}
                                    type="button"
                                    disabled={vendido || enVenta || pasajeroEnViaje}
                                    onClick={() =>
                                      addSeat(viajeSeleccionado, asiento)
                                    }
                                    style={{
                                      gridColumn: Math.floor(index / 4) + 1,
                                      gridRow: [1, 2, 4, 5][index % 4],
                                    }}
                                    className={`flex h-11 w-11 items-center justify-center rounded-xl border text-sm font-bold shadow-sm transition ${
                                      vendido
                                        ? "cursor-not-allowed border-stone-300 bg-stone-200 text-stone-500"
                                        : enVenta || pasajeroEnViaje
                                          ? "cursor-not-allowed border-amber-400 bg-amber-100 text-amber-900"
                                          : "border-stone-300 bg-white text-stone-800 hover:border-red-600 hover:bg-red-50"
                                    }`}
                                    aria-label={`Piso ${activeFloorMap.floor}, asiento ${asiento}${tarifa ? `, servicio ${tarifa.nombre}, ${tarifa.precio.toLocaleString("es-BO", { style: "currency", currency: "BOB" })}` : ""}${vendido ? " vendido" : enVenta ? " seleccionado" : pasajeroEnViaje ? " no disponible, el pasajero ya tiene un asiento en esta salida" : " disponible"}`}
                                    title={
                                      tarifa
                                        ? `${tarifa.nombre} · ${tarifa.precio.toLocaleString("es-BO", { style: "currency", currency: "BOB" })}`
                                        : `Asiento ${asiento}`
                                    }
                                  >
                                    {asiento}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </section>
                    )}
                    <div className="mt-4 flex flex-wrap gap-4 text-xs text-stone-600">
                      <span className="flex items-center gap-2">
                        <i className="h-3 w-3 rounded border border-stone-300 bg-white" />
                        Disponible
                      </span>
                      <span className="flex items-center gap-2">
                        <i className="h-3 w-3 rounded border border-amber-400 bg-amber-100" />
                        En esta venta / pasajero ya asignado
                      </span>
                      <span className="flex items-center gap-2">
                        <i className="h-3 w-3 rounded border border-stone-300 bg-stone-200" />
                        Vendido
                      </span>
                      <span className="text-stone-500">
                        Distribución referencial 2 + 2; puede variar según la unidad.
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <aside className="rounded-xl border border-stone-200 bg-white p-4">
                <h4 className="font-semibold text-stone-900">Tu selección</h4>
                {items.filter((item) => item.viajeId === viajeSeleccionado._id).length ? (
                  <ul className="mt-3 space-y-2 text-sm">
                    {items
                      .filter((item) => item.viajeId === viajeSeleccionado._id)
                      .map((item) => (
                        <li
                          key={item.asiento}
                          className="flex items-center justify-between rounded-lg bg-red-50 px-3 py-2"
                        >
                          <span className="font-medium text-stone-800">
                            Asiento {item.asiento} · {item.servicioNombre}
                          </span>
                          <span className="text-stone-600">
                            {item.precioUnitario.toLocaleString("es-BO", {
                              style: "currency",
                              currency: "BOB",
                            })}
                          </span>
                        </li>
                      ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-stone-600">
                    Aún no seleccionaste asientos.
                  </p>
                )}
              </aside>
            </div>
          )}
        </section>

        {/* ÍTEMS FACTURADOS */}
        <div>
          <h3 className="text-lg font-semibold mb-2">Ítems facturados</h3>
          <table className="w-full text-sm bg-[#f5f5f4] border border-[#e7e5e4] rounded-xl overflow-hidden">
            <thead className="bg-[#faf9f7] text-[#78716c]">
              <tr>
                <th className="p-2 text-left">Ruta y asiento</th>
                <th className="p-2 text-right">Precio (IVA incluido)</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((i, idx) => (
                <tr key={idx} className="border-t border-[#e7e5e4]">
                  <td className="p-2">{i.descripcion}</td>
                  <td className="p-2 text-right text-stone-900 font-semibold">
                    {i.subtotal.toLocaleString("es-BO", {
                      style: "currency",
                      currency: "BOB",
                    })}
                  </td>
                  <td className="p-2 text-center">
                    <button
                      onClick={() =>
                        setItems(items.filter((_, ix) => ix !== idx))
                      }
                      className="text-red-700 hover:text-red-900 text-xs"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td
                    colSpan={3}
                    className="text-center py-4 text-stone-600 italic"
                  >
                    No hay ítems agregados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* TOTALES */}
        <div className="bg-[#f5f5f4] rounded-xl border border-[#e7e5e4] p-4 space-y-1 text-sm">
          <div className="flex justify-between">
            <span>Precio de pasajes (IVA incluido):</span>
            <span>
              {subtotal.toLocaleString("es-BO", {
                style: "currency",
                currency: "BOB",
              })}
            </span>
          </div>
          <div className="flex justify-between text-stone-600">
            <span>IVA incluido (13%):</span>
            <span>
              {iva.toLocaleString("es-BO", {
                style: "currency",
                currency: "BOB",
              })}
            </span>
          </div>
          <div className="flex justify-between text-lg font-semibold text-stone-800 pt-1">
            <span>Total a cobrar:</span>
            <span>
              {total.toLocaleString("es-BO", {
                style: "currency",
                currency: "BOB",
              })}
            </span>
          </div>
        </div>
        <p className="text-xs leading-5 text-stone-500">
          El precio configurado ya es final: no se suma la comisión del chofer ni el IVA por encima. Este sistema registra comprobantes internos; no emite facturas fiscales del SIAT.
        </p>

        {/* GUARDAR */}
        <div className="flex justify-end pt-4">
          <button
            onClick={handleGuardar}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white font-semibold disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save size={18} /> {saving ? "Registrando..." : "Registrar pasaje"}
          </button>
        </div>
      </div>
    </div>
  );
}
