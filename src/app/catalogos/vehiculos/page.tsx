"use client";

import { FormEvent, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";

export default function TiposVehiculoPage() {
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const user = useQuery(api.authz.currentUser, {});
  const tipos = useQuery(api.tipos_vehiculo.listar, {});
  const crear = useMutation(api.tipos_vehiculo.crear);

  const handleCrear = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nombreLimpio = nombre.trim();
    if (!nombreLimpio) return;

    setError("");
    setGuardando(true);
    try {
      await crear({ nombre: nombreLimpio });
      setNombre("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message.replace(/^Uncaught Error:\s*/, "")
          : "No se pudo crear el tipo de vehículo.",
      );
    } finally {
      setGuardando(false);
    }
  };

  const items = [...(tipos ?? [])].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, "es"),
  );

  return (
    <main className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-stone-200 bg-white p-6 text-stone-900 shadow-sm">
      <header>
        <h1 className="text-2xl font-semibold">Tipos de vehículo</h1>
        <p className="mt-1 text-sm text-stone-600">
          Tipos disponibles para organizar la flota.
        </p>
      </header>

      {user?.role === "admin" && (
        <form onSubmit={handleCrear} className="flex flex-col gap-2 sm:flex-row">
          <input
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            placeholder="Ej.: Bus, minibús"
            maxLength={80}
            required
            className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
          />
          <button
            type="submit"
            disabled={guardando}
            className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
          >
            {guardando ? "Guardando…" : "Agregar tipo"}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-950 px-3 py-2 text-sm text-red-200">
          {error}
        </p>
      )}

      <div className="overflow-hidden rounded-lg border border-stone-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-stone-50 text-stone-600">
            <tr>
              <th className="px-4 py-3 font-semibold">Tipo</th>
              <th className="px-4 py-3 text-right font-semibold">Registrado</th>
            </tr>
          </thead>
          <tbody>
            {items.map((tipo) => (
              <tr key={tipo._id} className="border-t border-stone-100">
                <td className="px-4 py-3 text-stone-800">{tipo.nombre}</td>
                <td className="px-4 py-3 text-right text-stone-500">
                  {new Date(tipo.creadoEn).toLocaleDateString("es-BO")}
                </td>
              </tr>
            ))}
            {tipos === undefined && (
              <tr>
                <td colSpan={2} className="px-4 py-8 text-center text-stone-500">
                  Cargando tipos…
                </td>
              </tr>
            )}
            {tipos !== undefined && items.length === 0 && (
              <tr>
                <td colSpan={2} className="px-4 py-8 text-center text-stone-500">
                  Todavía no hay tipos de vehículo registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {(user?.role === "vendedor" || user?.role === "cliente") && (
        <p className="text-sm text-stone-600">
          Catálogo de consulta. Solo administración puede agregar tipos.
        </p>
      )}
    </main>
  );
}
