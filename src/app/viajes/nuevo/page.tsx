"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import type { Id } from "../../../../convex/_generated/dataModel";

/* =========================================================
   Ciudades disponibles para origen y destino.
   ========================================================= */
const CIUDADES_POR_DEPARTAMENTO = [
  { departamento: "Chuquisaca", ciudades: ["Sucre", "Monteagudo"] },
  { departamento: "La Paz", ciudades: ["La Paz", "El Alto", "Copacabana"] },
  { departamento: "Cochabamba", ciudades: ["Cochabamba", "Quillacollo"] },
  { departamento: "Oruro", ciudades: ["Oruro"] },
  { departamento: "Potosí", ciudades: ["Potosí", "Uyuni", "Tupiza", "Villazón"] },
  { departamento: "Tarija", ciudades: ["Tarija", "Yacuiba", "Bermejo"] },
  {
    departamento: "Santa Cruz",
    ciudades: ["Santa Cruz de la Sierra", "Montero"],
  },
  { departamento: "Beni", ciudades: ["Trinidad", "Riberalta"] },
  { departamento: "Pando", ciudades: ["Cobija"] },
];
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
  const [precioPasaje, setPrecioPasaje] = useState("");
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
      !precioPasaje ||
      !fecha ||
      !horaSalida
    ) {
      setError("Completa todos los campos obligatorios.");
      return;
    }
    if (!Number.isFinite(Number(precioPasaje)) || Number(precioPasaje) <= 0) {
      setError("El precio por pasaje debe ser mayor que cero.");
      return;
    }

    if (origen === destino) {
      setError("El origen y el destino deben ser diferentes.");
      return;
    }

    const busSeleccionado = vehiculos.find((bus: any) => bus._id === vehiculoId);
    const capacidadBus = busSeleccionado?.capacidad;
    if (
      !busSeleccionado ||
      typeof capacidadBus !== "number" ||
      !Number.isInteger(capacidadBus) ||
      capacidadBus < 1
    ) {
      setError("Registra la capacidad de asientos del bus antes de programar la salida.");
      return;
    }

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
        precioPasaje: Number(precioPasaje),
        fecha,
        horaSalida,
      });
      router.push("/viajes");
    } catch (err: any) {
      setError(err.message || "Error al guardar el viaje.");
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
                  .filter((chofer: any) => chofer.estado === "ACTIVO")
                  .map((chofer: any) => (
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
                onChange={(e) => setVehiculoId(e.target.value as Id<"vehiculos">)}
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-600"
              >
                <option value="">Seleccionar bus operativo</option>
                {vehiculos
                  .filter(
                    (bus: any) =>
                      bus.estado === "OPERATIVO" &&
                      Number.isInteger(bus.capacidad) &&
                      bus.capacidad > 0
                  )
                  .map((v: any) => (
                    <option key={v._id} value={v._id}>
                      {v.nombre} · {v.capacidad} asientos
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

          {/* PRECIO FIJO */}
          <div>
            <label className="text-sm mb-1 block text-stone-700">Precio base por pasaje (Bs) *</label>
            <input
              type="number"
              value={precioPasaje}
              onChange={(e) => setPrecioPasaje(e.target.value)}
              min="0.01"
              step="0.01"
              inputMode="decimal"
              placeholder="Ej.: 50.00"
              className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-red-600"
              required
            />
            <p className="mt-1 text-xs text-stone-500">
              Se cobra el mismo precio por cada asiento de esta salida, sin cálculo por kilómetro.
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
