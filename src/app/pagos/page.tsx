"use client";

import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Doc } from "@convex/_generated/dataModel";
import { useState } from "react";
import { Search } from "lucide-react";
import Link from "next/link";

export default function PagosPage() {
  const [q, setQ] = useState("");
  const pagos =
    (useQuery(api.pagos_comprobantes.listar, {}) ?? []) as (Doc<"pagos_comprobantes"> & {
      proveedorNombre?: string;
      facturaNumero?: string;
      facturasNumeros?: string;
    })[];

  if (!pagos) return <div className="p-6 text-neutral-300">Cargando…</div>;

  return (
    <div className="min-h-screen bg-[#faf9f7] text-[#292524] p-6 space-y-6">
      {/* 🔹 Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Historial de Pagos</h1>
        <div className="flex items-center gap-3">
          {/* 🔍 Buscador */}
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-2.5 text-[#78716c]" size={18} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por proveedor…"
              className="pl-9 pr-3 py-2 rounded-lg border border-[#e7e5e4] bg-[#ffffff] text-stone-800 placeholder-stone-500 w-full focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            />
          </div>

          {/* ➕ Nuevo pago */}
          <Link
            href="/facturas/pagos/nuevo"
            className="px-3 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 font-semibold shadow-sm"
          >
            + Nuevo Pago
          </Link>
        </div>
      </div>

      {/* 🔹 Tabla de pagos */}
      <div className="rounded-xl border border-[#e7e5e4] overflow-hidden bg-[#ffffff] shadow-xl">
        <table className="w-full text-sm">
          <thead className="bg-[#e7e5e4] text-[#78716c]">
            <tr>
              <th className="p-2 text-left">Proveedor</th>
              <th className="p-2 text-left">Facturas</th>
              <th className="p-2 text-left">Fecha</th>
              <th className="p-2 text-left">Medio</th>
              <th className="p-2 text-left">Referencia</th>
              <th className="p-2 text-right">Importe</th>
              <th className="p-2 text-left">Notas</th>
              <th className="p-2 text-left">Acciones</th>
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
                <tr
                  key={p._id}
                  className="border-t border-[#e7e5e4] hover:bg-[#fef2f2] transition"
                >
                  <td className="p-2 text-[#44403c]">{p.proveedorNombre}</td>
                  <td className="p-2 text-[#44403c]">
                    {p.facturasNumeros ?? p.facturaNumero ?? "—"}
                  </td>
                  <td className="p-2 text-[#44403c]">
                    {new Date(p.fechaPago).toLocaleString("es-BO")}
                  </td>
                  <td className="p-2 text-[#44403c]">{p.medio}</td>
                  <td className="p-2 text-[#44403c]">{p.referencia || "—"}</td>
                  <td className="p-2 text-right text-[#44403c]">
                    {p.importe.toLocaleString("es-BO", {
                      style: "currency",
                      currency: "BOB",
                    })}
                  </td>
                  <td className="p-2 text-[#44403c]">{p.notas ?? "—"}</td>
                  <td className="p-2">
                    <Link
                      href={`/pagos/${p._id}`}
                      className="px-3 py-1.5 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white text-xs font-medium transition"
                    >
                      Ver Detalles
                    </Link>
                  </td>
                </tr>
              ))}

            {pagos.length === 0 && (
              <tr>
                <td colSpan={8} className="p-4 text-center text-stone-600">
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
