"use client";

import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { useState, useEffect, type FormEvent } from "react";
import { ArrowLeft, Save, Loader2, UserPlus } from "lucide-react";
import Link from "next/link";
import type { Id } from "@convex/_generated/dataModel";

type ItemVenta = {
  viajeId: Id<"viajes">;
  asiento: number;
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  base: number;
  comisionChofer: number;
  tipoVehiculoNombre: string;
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
  const viajes = useQuery(api.viajes.listarConVehiculoYPrecio) ?? [];
  const ultimoNumero = useQuery(api.facturas_ventas.ultimoNumeroPorSucursal, {
    sucursal: "PT01",
  });
  const [viajeSeleccionadoId, setViajeSeleccionadoId] =
    useState<Id<"viajes"> | null>(null);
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

  const COMISION_CHOFER_PORC = 0.1;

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

  async function handleRegistrarPasajeroRapido(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!clientesQuery) {
      setError("Espera a que cargue la lista de pasajeros e inténtalo otra vez.");
      return;
    }

    const nombre = nombrePasajero.trim();
    const documento = ciPasajero.replace(/\D/g, "");
    const telefono = telefonoPasajero.trim();
    if (nombre.length < 2) {
      setError("Ingresa el nombre completo del pasajero.");
      return;
    }
    if (documento.length < 5 || documento.length > 15) {
      setError("La CI debe tener entre 5 y 15 dígitos.");
      return;
    }
    if (!telefono) {
      setError("Ingresa un número de teléfono de contacto.");
      return;
    }

    const existente = clientes.find(
      (cliente) => cliente.cuit.replace(/\D/g, "") === documento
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
        email: emailPasajero.trim(),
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
      const message =
        err instanceof Error ? err.message : "No se pudo registrar al pasajero.";
      if (message.includes("Ya existe un pasajero")) {
        const pasajeroRegistrado = clientes.find(
          (cliente) => cliente.cuit.replace(/\D/g, "") === documento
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
      }
    } finally {
      setSavingPassenger(false);
    }
  }

  const addSeat = (viaje: (typeof viajes)[number], asiento: number) => {
    const base = viaje.precioPasaje ?? 0;
    const baseValida = Number.isFinite(base) && base > 0 ? base : 0;
    const comisionChofer = baseValida * COMISION_CHOFER_PORC;
    const precioTotal = baseValida + comisionChofer;

    const desc = `${viaje.origen} → ${viaje.destino} · Asiento ${asiento}`;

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
        precioUnitario: precioTotal,
        subtotal: precioTotal,
        base: baseValida,
        comisionChofer,
        tipoVehiculoNombre: viaje.tipoVehiculoNombre,
      },
    ]);
  };

  // 🔹 Calcular totales
  const subtotal = items.reduce((acc, i) => acc + i.subtotal, 0);
  const iva = subtotal * 0.13;
  const total = subtotal + iva;

  // 🔹 Guardar factura
  async function handleGuardar() {
    if (!clienteId || numero.length !== 12 || items.length === 0) {
      setError("Completa pasajero, número y al menos un asiento.");
      return;
    }
    if (items.some((item) => item.base <= 0)) {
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
      setError(
        err instanceof Error ? err.message : "Error al crear la factura."
      );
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
                      onChange={(event) => setNombrePasajero(event.target.value)}
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-800"
                    />
                  </div>
                  <div>
                    <label htmlFor="pasajero-ci" className="mb-1 block text-sm text-stone-700">
                      CI *
                    </label>
                    <input
                      id="pasajero-ci"
                      inputMode="numeric"
                      autoComplete="off"
                      required
                      maxLength={18}
                      value={ciPasajero}
                      onChange={(event) => setCiPasajero(event.target.value)}
                      placeholder="Número de cédula"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-800"
                    />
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
                      onChange={(event) => setTelefonoPasajero(event.target.value)}
                      placeholder="Ej.: 7XXXXXXX"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-800"
                    />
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
                      onChange={(event) => setEmailPasajero(event.target.value)}
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-800"
                    />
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
              <select
                id="pasajero-existente"
                value={clienteId}
                onChange={(e) => {
                  setClienteId(e.target.value as Id<"clientes_ventas">);
                  setItems([]);
                  setError("");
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
              Elige una ruta y luego selecciona los asientos del bus.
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
                    <th className="p-3 text-right">Precio base / pasaje</th>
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
                          ? `${viaje.capacidad} asientos`
                          : "Sin capacidad"}
                      </td>
                      <td className="p-3 text-right">
                        {viaje.precioPasaje > 0
                          ? viaje.precioPasaje.toLocaleString("es-BO", {
                              style: "currency",
                              currency: "BOB",
                            })
                          : "Precio pendiente"}
                      </td>
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          disabled={
                            !viaje.capacidad ||
                            viaje.vehiculoEstado !== "OPERATIVO" ||
                            viaje.precioPasaje <= 0
                          }
                          onClick={() =>
                            setViajeSeleccionadoId(
                              viajeSeleccionadoId === viaje._id
                                ? null
                                : viaje._id
                            )
                          }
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
              <p className="font-medium text-stone-800">No hay salidas futuras</p>
              <p className="mt-1 text-sm text-stone-600">
                Registra una salida con bus, capacidad, fecha y hora para vender pasajes.
              </p>
            </div>
          )}

          {viajeSeleccionado && (
            <div className="grid gap-6 rounded-xl border border-stone-200 bg-stone-50 p-5 md:grid-cols-[minmax(0,1fr)_260px]">
              <div>
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="font-semibold text-stone-900">
                      Selecciona tu asiento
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
                    Precio base por pasaje:{" "}
                    <strong>
                      {viajeSeleccionado.precioPasaje.toLocaleString("es-BO", {
                        style: "currency",
                        currency: "BOB",
                      })}
                    </strong>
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
                  <div className="mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-4">
                    <div className="mb-4 rounded-lg bg-stone-100 px-3 py-2 text-center text-xs font-semibold uppercase tracking-wide text-stone-600">
                      Frente del bus
                    </div>
                    <div className="space-y-2">
                      {Array.from(
                        { length: Math.ceil(asientosViaje.capacidad / 4) },
                        (_, fila) => (
                          <div
                            key={fila}
                            className="grid grid-cols-[repeat(2,minmax(0,1fr))_1.25rem_repeat(2,minmax(0,1fr))] gap-2"
                          >
                            {[0, 1, "pasillo", 2, 3].map((posicion) => {
                              if (posicion === "pasillo") {
                                return (
                                  <div
                                    key="pasillo"
                                    aria-hidden="true"
                                    className="flex items-center justify-center text-[10px] text-stone-400"
                                  >
                                    ·
                                  </div>
                                );
                              }
                              const asiento = fila * 4 + Number(posicion) + 1;
                              if (asiento > asientosViaje.capacidad) {
                                return <div key={asiento} />;
                              }
                              const vendido = asientosViaje.asientosVendidos.includes(asiento);
                              const enVenta = items.some(
                                (item) =>
                                  item.viajeId === viajeSeleccionado._id &&
                                  item.asiento === asiento
                              );
                              return (
                                <button
                                  key={asiento}
                                  type="button"
                                  disabled={vendido || enVenta}
                                  onClick={() => addSeat(viajeSeleccionado, asiento)}
                                  className={`flex h-11 items-center justify-center rounded-lg border text-sm font-semibold transition ${
                                    vendido
                                      ? "cursor-not-allowed border-stone-300 bg-stone-200 text-stone-500"
                                      : enVenta
                                        ? "cursor-not-allowed border-amber-400 bg-amber-100 text-amber-900"
                                        : "border-stone-300 bg-white text-stone-800 hover:border-red-600 hover:bg-red-50"
                                  }`}
                                  aria-label={`Asiento ${asiento}${vendido ? " vendido" : enVenta ? " seleccionado" : " disponible"}`}
                                >
                                  {asiento}
                                </button>
                              );
                            })}
                          </div>
                        )
                      )}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-4 text-xs text-stone-600">
                      <span className="flex items-center gap-2">
                        <i className="h-3 w-3 rounded border border-stone-300 bg-white" />
                        Disponible
                      </span>
                      <span className="flex items-center gap-2">
                        <i className="h-3 w-3 rounded border border-amber-400 bg-amber-100" />
                        En esta venta
                      </span>
                      <span className="flex items-center gap-2">
                        <i className="h-3 w-3 rounded border border-stone-300 bg-stone-200" />
                        Vendido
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
                            Asiento {item.asiento}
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
                <th className="p-2 text-right">Base</th>
                <th className="p-2 text-right">Chofer</th>
                <th className="p-2 text-right">Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((i, idx) => (
                <tr key={idx} className="border-t border-[#e7e5e4]">
                  <td className="p-2">{i.descripcion}</td>
                  <td className="p-2 text-right">
                    {i.base.toLocaleString("es-BO", {
                      style: "currency",
                      currency: "BOB",
                    })}
                  </td>
                  <td className="p-2 text-right text-green-800">
                    {i.comisionChofer.toLocaleString("es-BO", {
                      style: "currency",
                      currency: "BOB",
                    })}
                  </td>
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
                    colSpan={5}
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
            <span>Subtotal:</span>
            <span>
              {subtotal.toLocaleString("es-BO", {
                style: "currency",
                currency: "BOB",
              })}
            </span>
          </div>
          <div className="flex justify-between text-stone-600">
            <span>IVA (13%):</span>
            <span>
              {iva.toLocaleString("es-BO", {
                style: "currency",
                currency: "BOB",
              })}
            </span>
          </div>
          <div className="flex justify-between text-lg font-semibold text-stone-800 pt-1">
            <span>Total:</span>
            <span>
              {total.toLocaleString("es-BO", {
                style: "currency",
                currency: "BOB",
              })}
            </span>
          </div>
        </div>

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
