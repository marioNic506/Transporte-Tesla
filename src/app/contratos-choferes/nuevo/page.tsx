"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { ArrowLeft, Save } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

export default function NuevoContratoChoferPage() {
  const router = useRouter();
  const choferesRegistrados = useQuery(api.choferes.listar, {}) ?? [];
  const choferes = choferesRegistrados.filter(
    (chofer) =>
      /^\d{7,8}$/.test(chofer.dni.trim()) &&
      /\b[ABCP]\b/i.test(chofer.licencia)
  );
  const crearBorrador = useMutation(api.contratos_choferes.crearBorrador);

  const [choferId, setChoferId] = useState<Id<"choferes"> | "">("");
  const [cargo, setCargo] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [remuneracionBs, setRemuneracionBs] = useState("");
  const [jornada, setJornada] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!choferId) {
      setError("Selecciona un conductor.");
      return;
    }

    setLoading(true);
    try {
      const id = await crearBorrador({
        choferId,
        cargo,
        fechaInicio,
        fechaFin,
        jornada,
        ...(remuneracionBs.trim()
          ? { remuneracionBs: Number(remuneracionBs) }
          : {}),
      });
      router.push(`/contratos-choferes/${id}`);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo guardar el borrador."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#faf9f7] p-6 text-stone-800 md:p-8">
      <div className="mx-auto max-w-2xl rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:p-8">
        <header className="mb-6 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-stone-900">Nuevo borrador laboral</h1>
          <Link
            href="/contratos-choferes"
            className="inline-flex items-center gap-2 text-red-700 hover:text-red-900"
          >
            <ArrowLeft size={18} />
            Volver
          </Link>
        </header>

        <div className="mb-5 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          Verifica los datos del conductor y las condiciones laborales conforme
          a la normativa boliviana antes de firmar.
        </div>

        {error && (
          <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-medium">
            Conductor *
            <select
              value={choferId}
              onChange={(event) => setChoferId(event.target.value as Id<"choferes">)}
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
              required
            >
              <option value="">Seleccionar conductor</option>
              {choferes.map((chofer) => (
                <option key={chofer._id} value={chofer._id}>
                  {chofer.nombre} {chofer.apellido} · {chofer.dni} · {chofer.licencia}
                </option>
              ))}
            </select>
          </label>
          {choferes.length === 0 && (
            <p className="text-sm text-stone-600">
              Registra un conductor con CI de 7 u 8 dígitos y una categoría de licencia.
            </p>
          )}

          <label className="block text-sm font-medium">
            Cargo *
            <input
              value={cargo}
              onChange={(event) => setCargo(event.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
              required
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium">
              Inicio *
              <input
                type="date"
                value={fechaInicio}
                onChange={(event) => setFechaInicio(event.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                required
              />
            </label>
            <label className="block text-sm font-medium">
              Fin *
              <input
                type="date"
                value={fechaFin}
                onChange={(event) => setFechaFin(event.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
                required
              />
            </label>
          </div>

          <label className="block text-sm font-medium">
            Remuneración mensual (Bs)
            <input
              type="number"
              min="0"
              step="0.01"
              value={remuneracionBs}
              onChange={(event) => setRemuneracionBs(event.target.value)}
              placeholder="Déjala vacía si aún no está definida"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>

          <label className="block text-sm font-medium">
            Jornada *
            <input
              value={jornada}
              onChange={(event) => setJornada(event.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
              required
            />
          </label>

          <button
            type="submit"
            disabled={loading || choferes.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800 disabled:opacity-60"
          >
            <Save size={18} />
            {loading ? "Guardando..." : "Guardar borrador"}
          </button>
        </form>
      </div>
    </main>
  );
}
