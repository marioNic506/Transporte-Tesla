"use client";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useDebounce } from "@/lib/useDebounce";
import type { Id } from "../../../convex/_generated/dataModel";

type Props = {
  label?: string;
  valueName: string;
  onPick: (nombre: string, id?: Id<"marcas">) => void;
  placeholder?: string;
  autoCreate?: boolean;
};

export default function SelectMarca({
  label = "Marca",
  valueName,
  onPick,
  placeholder = "Buscar/crear marca...",
  autoCreate = true,
}: Props) {
  const [q, setQ] = useState(valueName ?? "");
  const debounced = useDebounce(q, 250);

  const data = useQuery(api.marcas.buscar, { q: debounced, limit: 20, cursor: undefined });
  const resultados = data?.items ?? [];

  const crear = useMutation(api.marcas.crear);

  const canCreate =
    autoCreate &&
    q.trim().length > 1 &&
    !resultados.some((result) => result.nombre.toLowerCase() === q.trim().toLowerCase());

  return (
    <div className="flex flex-col flex-1 min-w-[220px]">
      <label className="mb-1 text-sm text-stone-600">{label}</label>
      <div className="relative">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400"
        />

        {(q && (resultados.length > 0 || canCreate)) && (
          <div className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-stone-200 bg-white shadow-lg">
            {resultados.map((it) => (
              <button
                key={it._id}
                type="button"
                onClick={() => {
                  onPick(it.nombre, it._id);
                  setQ(it.nombre);
                }}
                className="w-full px-3 py-2 text-left text-stone-800 hover:bg-stone-100"
              >
                {it.nombre}
              </button>
            ))}

            {canCreate && (
              <button
                type="button"
                onClick={async () => {
                  const id = await crear({ nombre: q.trim() });
                  onPick(q.trim(), id);
                }}
                className="w-full px-3 py-2 text-left text-red-700 hover:bg-red-50"
              >
                + Crear “{q.trim()}”
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
