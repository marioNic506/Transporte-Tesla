"use client";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";

export default function MarcasPage() {
  const [q, setQ] = useState("");
  const [nuevoNombre, setNuevoNombre] = useState("");

  const user = useQuery(api.authz.currentUser, {});
  const res = useQuery(api.marcas.buscar, { q, limit: 100, cursor: undefined });
  const items = res?.items ?? [];

  const crear = useMutation(api.marcas.crear);
  const eliminar = useMutation(api.marcas.eliminar);

  const handleCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoNombre.trim()) return;
    await crear({ nombre: nuevoNombre.trim() });
    setNuevoNombre("");
  };

  return (
    <main className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-stone-200 bg-white p-6 text-stone-900 shadow-sm">
      <h1 className="text-2xl font-semibold">Marcas</h1>

      <div className="flex items-center gap-2 mb-4">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar marca…"
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400"
        />
        {q && (
          <button
            onClick={() => setQ("")}
            className="rounded-lg border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-700 hover:bg-stone-100"
          >
            Limpiar
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-stone-200">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-stone-600">
            <tr>
              <th className="p-3 text-left">Nombre</th>
              {user?.role === "admin" && (
                <th className="p-3 text-right">Acciones</th>
              )}
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={String(it._id)} className="border-t border-stone-100">
                <td className="p-3 text-stone-800">{it.nombre}</td>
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
                  colSpan={user?.role === "admin" ? 2 : 1}
                >
                  {q ? "Sin coincidencias." : "Aún no hay marcas."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {user?.role === "admin" ? (
        <form onSubmit={handleCrear} className="flex gap-2">
          <input
            value={nuevoNombre}
            onChange={(e) => setNuevoNombre(e.target.value)}
            placeholder="Nueva marca"
            className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
          />
          <button className="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800">
            Crear
          </button>
        </form>
      ) : (
        <p className="text-sm text-stone-600">
          Catálogo de consulta. Solo administración puede modificar marcas.
        </p>
      )}
    </main>
  );
}
