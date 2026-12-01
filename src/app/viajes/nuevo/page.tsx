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

  /* =========================================================
     🧾 Enviar formulario
     ========================================================= */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !choferId ||
      !vehiculoId ||
      !origen ||
      !destino ||
      !fecha ||
      !horaSalida
    ) {
      setError("Completa todos los campos obligatorios.");
      return;
    }
    if (origen === destino) {
      setError("El origen y el destino deben ser diferentes.");
      return;
    }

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

    if (Date.parse(`${fecha}T${horaSalida}:00-04:00`) <= Date.now()) {
      setError("La fecha y hora de salida deben ser futuras.");
      return;
    }

    try {
      await crear({
        choferId: choferId as Id<"choferes">,
        vehiculoId: vehiculoId as Id<"vehiculos">,
        origen,
        destino,
        precioPasaje: precioMinimo,
        tarifasServicio: tarifasNormalizadas,
        fecha,
        horaSalida,
      });
      router.push("/viajes");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al guardar el viaje.",
      );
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
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* CHOFER */}
            <div>
              <label className="text-sm mb-1 block text-stone-700">Conductor *</label>
              <select
                value={choferId}
                onChange={(e) => setChoferId(e.target.value as Id<"choferes">)}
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
            </div>

            {/* VEHÍCULO */}
            <div>
              <label className="text-sm mb-1 block text-stone-700">Bus *</label>
              <select
                value={vehiculoId}
                onChange={(event) => {
                  const nextVehiculoId = event.target.value as Id<"vehiculos">;
                  const bus = vehiculos.find(
                    (item) => item._id === nextVehiculoId,
                  );
                  setVehiculoId(nextVehiculoId);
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
            </div>
          </div>

          {/* ORIGEN / DESTINO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm mb-1 block text-stone-700">Ciudad de origen *</label>
              <select
                value={origen}
                onChange={(e) => setOrigen(e.target.value)}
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
            </div>
            <div>
              <label className="text-sm mb-1 block text-stone-700">Ciudad de destino *</label>
              <select
                value={destino}
                onChange={(e) => setDestino(e.target.value)}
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
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm mb-1 block text-stone-700">Fecha de salida *</label>
              <input
                type="date"
                min={FECHA_HOY_POTOSI}
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-600"
                required
              />
            </div>
            <div>
              <label className="text-sm mb-1 block text-stone-700">Hora de salida *</label>
              <input
                type="time"
                value={horaSalida}
                onChange={(e) => setHoraSalida(e.target.value)}
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-600"
                required
              />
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
                  </label>
                  <label className="text-xs font-medium text-stone-600">
                    Desde asiento
                    <input
                      type="number"
                      value={tarifa.asientoDesde}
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
                  </label>
                  <label className="text-xs font-medium text-stone-600">
                    Hasta asiento
                    <input
                      type="number"
                      value={tarifa.asientoHasta}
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
                  </label>
                  <label className="text-xs font-medium text-stone-600">
                    Precio final (Bs, IVA incluido)
                    <input
                      type="number"
                      value={tarifa.precio}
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
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#c62828] hover:bg-[#a61f1f] text-white font-semibold transition"
          >
            <Save size={18} /> Guardar viaje
          </button>
        </form>
      </div>
    </div>
  );
}
