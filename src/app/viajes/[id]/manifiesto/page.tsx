"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { usePaginatedQuery, useQuery } from "convex/react";
import { ArrowLeft, Printer } from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";

export default function ManifiestoViajePage() {
  const { id } = useParams<{ id: string }>();
  const info = useQuery(api.viajes.manifiestoInfo, {
    id: id as Id<"viajes">,
  });
  const {
    results: pasajeros,
    status: estadoPasajeros,
    loadMore,
  } = usePaginatedQuery(
    api.viajes.manifiestoPasajerosPaginado,
    { id: id as Id<"viajes"> },
    { initialNumItems: 50 },
  );
  const config = useQuery(api.configuracion.obtener, {});

  if (!info) {
    return (
      <div className="flex min-h-64 items-center justify-center text-stone-600">
        Cargando manifiesto...
      </div>
    );
  }

  const { viaje, chofer, vehiculo } = info;
  const fechaFormateada = viaje.fecha
    ? new Date(`${viaje.fecha}T00:00:00-04:00`).toLocaleDateString("es-BO", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "America/La_Paz",
      })
    : "Sin fecha";

  return (
    <div className="bg-[#faf9f7] p-4 text-stone-800 md:p-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-5xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            href={`/viajes/${id}`}
            className="inline-flex items-center gap-2 text-red-700 hover:text-red-900"
          >
            <ArrowLeft size={18} />
            Volver al viaje
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800"
          >
            <Printer size={18} />
            Imprimir manifiesto
          </button>
        </div>

        <article className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm md:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
          <header className="border-b-2 border-stone-900 pb-5">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-red-700">
              {config?.nombreComercial ?? "Transporte Tesla"} ·{" "}
              {config?.ciudadBase ?? "Potosí"} · Bolivia
            </p>
            <h1 className="mt-2 text-2xl font-bold text-stone-950 md:text-3xl">
              Manifiesto de pasajeros
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              Hoja de ruta interna para control de salida.
            </p>
          </header>

          <section className="grid gap-x-8 gap-y-4 border-b border-stone-300 py-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs font-semibold uppercase text-stone-500">Ruta</p>
              <p className="font-semibold">{viaje.origen} → {viaje.destino}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-stone-500">Salida</p>
              <p className="font-semibold">{fechaFormateada} · {viaje.horaSalida || "Sin hora"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-stone-500">Estado</p>
              <p className="font-semibold">{viaje.estado.replace(/_/g, " ")}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-stone-500">Bus</p>
              <p className="font-semibold">{vehiculo?.nombre ?? "Sin bus asignado"}</p>
              <p className="text-sm text-stone-600">Placa: {vehiculo?.patente ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-stone-500">Conductor</p>
              <p className="font-semibold">{chofer?.nombre ?? "Sin conductor asignado"}</p>
              <p className="text-sm text-stone-600">Licencia: {chofer?.licencia ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-stone-500">Ocupación</p>
              <p className="font-semibold">
                {pasajeros.length} pasajeros cargados · {vehiculo?.capacidad ?? 0} asientos
              </p>
            </div>
          </section>

          <section className="py-5">
            <h2 className="mb-3 text-lg font-bold text-stone-900">
              Lista de pasajeros
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-stone-100 text-left">
                    <th className="border border-stone-400 px-3 py-2 text-center">N°</th>
                    <th className="border border-stone-400 px-3 py-2 text-center">Asiento</th>
                    <th className="border border-stone-400 px-3 py-2">Nombre completo</th>
                    <th className="border border-stone-400 px-3 py-2">CI</th>
                    <th className="border border-stone-400 px-3 py-2">Vendedor</th>
                    <th className="border border-stone-400 px-3 py-2">Firma</th>
                  </tr>
                </thead>
                <tbody>
                  {pasajeros.map((pasajero, index) => (
                    <tr key={pasajero.clave}>
                      <td className="border border-stone-400 px-3 py-3 text-center">{index + 1}</td>
                      <td className="border border-stone-400 px-3 py-3 text-center">
                        {pasajero.asiento ?? "—"}
                      </td>
                      <td className="border border-stone-400 px-3 py-3">{pasajero.nombre}</td>
                      <td className="border border-stone-400 px-3 py-3">{pasajero.ci}</td>
                      <td className="border border-stone-400 px-3 py-3">{pasajero.vendedor}</td>
                      <td className="border border-stone-400 px-3 py-3" />
                    </tr>
                  ))}
                  {pasajeros.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="border border-stone-400 px-3 py-8 text-center text-stone-600"
                      >
                        Todavía no hay pasajeros registrados para esta salida.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {estadoPasajeros === "CanLoadMore" && (
              <button
                type="button"
                onClick={() => loadMore(50)}
                className="mt-4 rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50 print:hidden"
              >
                Cargar más pasajeros
              </button>
            )}
          </section>

          <footer className="mt-12 grid gap-12 text-center sm:grid-cols-2 print:mt-16">
            <div className="border-t border-stone-700 pt-2">
              Firma del conductor
            </div>
            <div className="border-t border-stone-700 pt-2">
              {config?.textoPie || `Control de salida · ${config?.nombreComercial ?? "Transporte Tesla"}`}
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
