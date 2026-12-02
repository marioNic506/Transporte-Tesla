"use client";
import React from "react";
import { usePaginatedQuery, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import {
  Search,
  MoreVertical,
  DollarSign,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { ExportCsvButton } from "@/components/ExportCsvButton";

export default function VentasPage() {
  const {
    results: facturas,
    status: estadoFacturas,
    loadMore,
  } = usePaginatedQuery(
    api.facturas_ventas.listarConClientePaginado,
    {},
    { initialNumItems: 50 },
  );
  const stats = useQuery(api.facturas_ventas.estadisticasResumen);

  // Formato de moneda boliviana.
  const fmt = (n: number) =>
    new Intl.NumberFormat("es-BO", {
      style: "currency",
      currency: "BOB",
      minimumFractionDigits: 2,
    }).format(n);

  return (
    <div className="min-h-screen bg-[#f8fafa] dark:bg-[#faf9f7] p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-[#1a3b47] dark:text-[#292524]">
          Pasajes vendidos
        </h1>
        <div className="flex items-center gap-3">
          <ExportCsvButton
            filename={`ventas-${new Date().toISOString().slice(0, 10)}.csv`}
            headers={["Comprobante", "Pasajero", "Fecha", "Total", "Estado"]}
            rows={facturas.map((factura) => [
              factura.numero,
              factura.clienteRazonSocial || factura.clienteAlias,
              factura.fecha,
              factura.total,
              factura.estado,
            ])}
          />
          <div className="relative">
            <input
              type="text"
              placeholder="Buscar comprobantes..."
              className="pl-10 pr-4 py-2 border border-[#d2e6e9] dark:border-[#d6d3d1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c62828] bg-white dark:bg-[#ffffff] text-gray-700 dark:text-stone-800 w-64 shadow-sm"
            />
            <Search
              className="absolute left-3 top-2.5 text-[#78716c] dark:text-[#5ba7a1]"
              size={20}
            />
          </div>
        </div>
      </div>

      {/* KPIs */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
          <KpiCard
            icon={DollarSign}
            color="#b91c1c"
            label="Total Facturado"
            value={fmt(stats.totalFacturado)}
            subtitle="Último período"
            trend="up"
          />
          <KpiCard
            icon={FileText}
            color="#c62828"
            label="Ventas registradas"
            value={stats.emitidas}
            subtitle="Registradas en Convex"
            trend="up"
          />
          <KpiCard
            icon={FileText}
            color="#e6b800"
            label="Pendientes de Pago"
            value={stats.pendientes}
            subtitle="Facturas abiertas"
            trend="down"
          />
          <KpiCard
            icon={FileText}
            color="#c62828"
            label="Vencidas"
            value={stats.vencidas}
            subtitle="Requieren seguimiento"
            trend="down"
          />
        </div>
      )}
      {stats?.truncado && (
        <p className="-mt-6 mb-8 text-xs text-stone-500">
          Resumen de las 500 facturas más recientes.
        </p>
      )}

      {/* Tabla */}
      <div className="bg-white dark:bg-[#ffffff] rounded-xl shadow-md border border-[#e1efef] dark:border-[#e7e5e4] p-6">
        <h2 className="text-xl font-bold text-[#1a3b47] dark:text-[#292524] mb-4">
          Registro de ventas
        </h2>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#f2fafa] dark:bg-[#f5f5f4] text-[#4b6a6e] dark:text-[#78716c]">
              <th className="p-3">Comprobante Nº</th>
              <th className="p-3">Pasajero</th>
              <th className="p-3">Fecha</th>
              <th className="p-3">Total</th>
              <th className="p-3">Estado</th>
            </tr>
          </thead>
          <tbody>
            {facturas.map((f) => (
              <tr
                key={f._id}
                className="border-t border-[#d8ecec] dark:border-[#e7e5e4] hover:bg-[#eefafa] dark:hover:bg-[#fef2f2] transition"
              >
                <td className="p-3 text-[#1a3b47] dark:text-[#44403c] font-medium">
                  {f.numero}
                </td>
                <td className="p-3 text-[#1a3b47] dark:text-[#44403c]">
                  {f.clienteRazonSocial || f.clienteAlias}
                </td>
                <td className="p-3 text-[#1a3b47] dark:text-[#44403c]">
                  {f.fecha}
                </td>
                <td className="p-3 text-[#1a3b47] dark:text-[#44403c]">
                  {fmt(f.total)}
                </td>
                <td className="p-3">
                  <EstadoPill estado={f.estado} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {estadoFacturas === "CanLoadMore" && (
        <button
          type="button"
          onClick={() => loadMore(50)}
          className="mt-4 rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
        >
          Cargar más facturas
        </button>
      )}
    </div>
  );
}

/* ---------- COMPONENTES ---------- */

function KpiCard({
  icon: Icon,
  color,
  label,
  value,
  subtitle,
  trend,
}: {
  icon: import("lucide-react").LucideIcon;
  color: string;
  label: string;
  value: number | string;
  subtitle?: string;
  trend: string;
}) {
  const TrendIcon =
    trend === "up" ? (
      <ArrowUpRight className="text-green-500" size={18} />
    ) : (
      <ArrowDownRight className="text-red-500" size={18} />
    );

  return (
    <div className="bg-white dark:bg-[#ffffff] rounded-xl shadow-md p-6 relative border border-[#e1efef] dark:border-[#e7e5e4] transition hover:shadow-lg">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div
            className="p-4 rounded-xl"
            style={{ backgroundColor: `${color}22` }}
          >
            {Icon ? <Icon style={{ color }} size={28} /> : null}
          </div>
          <div>
            <p className="text-[#78716c] dark:text-[#78716c] text-sm mb-1">
              {label}
            </p>
            <p className="text-3xl font-bold text-[#1a3b47] dark:text-[#292524]">
              {value}
            </p>
          </div>
        </div>
        {TrendIcon}
      </div>
      {subtitle && (
        <p className="mt-2 text-sm text-[#78716c] dark:text-[#78716c]">
          {subtitle}
        </p>
      )}
      <MoreVertical
        className="absolute right-4 top-4 text-[#9dbcbc] dark:text-[#7bbdb7] cursor-pointer"
        size={18}
      />
    </div>
  );
}

function EstadoPill({ estado }: { estado: string }) {
  const map: Record<string, string> = {
    PAGADA:
      "bg-green-100 text-green-800 dark:bg-green-800/30 dark:text-green-300",
    PAGADA_SIMULADA:
      "bg-violet-100 text-violet-800 dark:bg-violet-800/30 dark:text-violet-300",
    VENCIDA:
      "bg-red-100 text-red-800 dark:bg-red-800/30 dark:text-red-300",
    PENDIENTE:
      "bg-yellow-100 text-yellow-800 dark:bg-yellow-800/30 dark:text-yellow-300",
    EMITIDA:
      "bg-blue-100 text-blue-800 dark:bg-blue-800/30 dark:text-blue-300",
  };
  return (
    <span
      className={`px-3 py-1 text-xs font-semibold rounded-full ${
        map[estado] ?? ""
      }`}
    >
      {estado === "PAGADA_SIMULADA" ? "PAGADA (SIMULADA)" : estado}
    </span>
  );
}
