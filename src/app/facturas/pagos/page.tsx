"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Doc } from "../../../../convex/_generated/dataModel";
import { useState, useMemo } from "react";
import { Search } from "lucide-react";

export default function PagosPage() {
  const [q, setQ] = useState("");
  const pagos =
    (useQuery(api.pagos_comprobantes.listar, {}) ?? []) as (Doc<"pagos_comprobantes"> & {
      proveedorNombre?: string;
      facturaNumero?: string;
    })[];

  if (!pagos) return <div className="p-6 text-neutral-300">Cargando…</div>;

  return (
    <div className="min-h-screen bg-[#faf9f7] text-[#292524] p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Historial de Pagos</h1>
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-2.5 text-[#78716c]" size={18} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por proveedor…"
            className="pl-9 pr-3 py-2 rounded-lg border border-[#e7e5e4] bg-[#ffffff] text-stone-800 placeholder-stone-500 w-full focus:outline-none focus:ring-2 focus:ring-[#c62828]"
          />
        </div>
      </div>

      <div className="rounded-xl border border-[#e7e5e4] overflow-hidden bg-[#ffffff]">
        <table className="w-full text-sm">
          <thead className="bg-[#f5f5f4] text-[#78716c]">
            <tr>
              <th className="p-2 text-left">Proveedor</th>
              <th className="p-2 text-left">Facturas</th>
              <th className="p-2 text-left">Fecha</th>
              <th className="p-2 text-left">Medio</th>
              <th className="p-2 text-left">Referencia</th>
              <th className="p-2 text-right">Importe</th>
              <th className="p-2 text-left">Notas</th>
            </tr>
          </thead>
          <tbody>
            {pagos
              .filter((p) =>
                q.trim()
                  ? (p.proveedorNombre ?? "").toLowerCase().includes(q.toLowerCase())
                  : true
              )
              .map((p) => (
                <tr key={p._id} className="border-t border-[#e7e5e4] hover:bg-[#fef2f2] transition">
                  <td className="p-2 text-[#44403c]">{p.proveedorNombre}</td>
                  <td className="p-2 text-[#44403c]">{(p as any).facturasNumeros ?? p.facturaNumero ?? "—"}</td>
                  <td className="p-2 text-[#44403c]">{new Date(p.fechaPago).toLocaleString("es-BO")}</td>
                  <td className="p-2 text-[#44403c]">{p.medio}</td>
                  <td className="p-2 text-[#44403c]">{p.referencia || "—"}</td>
                  <td className="p-2 text-right text-[#44403c]">
                  {p.importe.toLocaleString("es-BO", {
                    style: "currency",
                    currency: "BOB",
                  })}
                  </td>
                  <td className="p-2 text-[#44403c]">{p.notas ?? "—"}</td>
                </tr>
              ))}
            {pagos.length === 0 && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-stone-600">
                  No hay pagos registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
