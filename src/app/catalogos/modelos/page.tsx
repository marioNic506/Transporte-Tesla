"use client";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import SelectMarca from "@/components/selectores/SelectMarca";
import SelectVehiculo from "@/components/selectores/SelectVehiculo";

export default function ModelosPage() {
  const [marcaNombre, setMarcaNombre] = useState("");
  const [marcaId, setMarcaId] = useState<Id<"marcas"> | undefined>(undefined);

  const [vehiculoNombre, setVehiculoNombre] = useState("");
  const [vehiculoId, setVehiculoId] = useState<Id<"vehiculos"> | undefined>(undefined);

  const [q, setQ] = useState("");
  const [nuevoNombre, setNuevoNombre] = useState("");

  const user = useQuery(api.authz.currentUser, {});
  const res = useQuery(api.modelos.buscar, {
    q,
    limit: 100,
    cursor: undefined,
    marcaId,
    vehiculoId,
  });
  const items = res?.items ?? [];

  const crear = useMutation(api.modelos.crear);
  const eliminar = useMutation(api.modelos.eliminar);

  const handleCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoNombre.trim() || !marcaId || !vehiculoId) return;
    await crear({
      nombre: nuevoNombre.trim(),
      marcaId,
      vehiculoId,
    });
    setNuevoNombre("");
  };

  return (
    <main className="mx-auto max-w-4xl space-y-4 rounded-2xl border border-stone-200 bg-white p-6 text-stone-900 shadow-sm">
      <h1 className="text-2xl font-semibold">Modelos</h1>

      <div className="grid gap-3 md:grid-cols-3">
        {(user?.role === "admin" || user?.role === "vendedor") && (
          <>
            <SelectMarca
              valueName={marcaNombre}
              autoCreate={user?.role === "admin"}
              onPick={(nombre, id) => {
                setMarcaNombre(nombre);
                setMarcaId(id as Id<"marcas"> | undefined);
                setVehiculoNombre("");
                setVehiculoId(undefined);
              }}
            />
            <SelectVehiculo
              valueName={vehiculoNombre}
              marcaNombre={marcaNombre}
              onPick={(nombre, id) => {
                setVehiculoNombre(nombre);
                setVehiculoId(id as Id<"vehiculos"> | undefined);
              }}
            />
          </>
        )}
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label className="text-sm mb-1 block text-neutral-300">Buscar</label>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar modelo…"
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400"
            />
          </div>
          {q && (
            <button
              onClick={() => setQ("")}
              className="mt-6 h-9 rounded-lg border border-stone-300 bg-stone-50 px-3 text-sm text-stone-700 hover:bg-stone-100"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-stone-200">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-stone-600">
            <tr>
              <th className="p-3 text-left">Modelo</th>
              <th className="p-3 text-left">Vehículo</th>
              <th className="p-3 text-left">Marca</th>
              {user?.role === "admin" && (
                <th className="p-3 text-right">Acciones</th>
              )}
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={String(it._id)} className="border-t border-stone-100">
                <td className="p-3 text-stone-800">{it.nombre}</td>
                <td className="p-3 text-stone-700">{it.vehiculoNombre}</td>
                <td className="p-3 text-stone-700">{it.marcaNombre}</td>
                {user?.role === "admin" && (
                  <td className="p-3 text-right">
                    <button
                      onClick={() => eliminar({ id: it._id })}
                      className="rounded-lg bg-red-700 px-3 py-1 text-white hover:bg-red-800"
                    >
                      Eliminar
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td
                  className="p-4 text-stone-500"
                  colSpan={user?.role === "admin" ? 4 : 3}
                >
                  {user?.role === "admin" && (!marcaId || !vehiculoId)
                    ? "Elegí marca y vehículo para ver/crear modelos."
                    : q
                    ? "Sin coincidencias."
                    : "No hay modelos cargados para esa combinación."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {user?.role === "admin" ? (
        <form onSubmit={handleCrear}         className="grid gap-2 md:grid-cols-3">
          <input
            value={nuevoNombre}
            onChange={(e) => setNuevoNombre(e.target.value)}
            placeholder="Nuevo modelo"
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 md:col-span-2"
          />
          <button
            disabled={!marcaId || !vehiculoId}
            className="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800 disabled:opacity-50"
          >
            Crear
          </button>
        </form>
      ) : (
        <p className="text-sm text-stone-600">
          Catálogo de consulta. Solo administración puede modificar modelos.
        </p>
      )}
    </main>
  );
}
