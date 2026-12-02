"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { usePaginatedQuery, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { LucideIcon } from "lucide-react";
import {
  FileText,
  Plus,
  Search,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import toast from "react-hot-toast";

export default function FacturasVentasPage() {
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
  const user = useQuery(api.authz.currentUser);
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");

  // 🔹 Filtrar por búsqueda y estado
  const filtradas = useMemo(() => {
    return facturas.filter((f) => {
      const texto = `${f.numero} ${f.clienteRazonSocial} ${f.clienteAlias}`.toLowerCase();
      const matchBusqueda = texto.includes(busqueda.toLowerCase());
      const matchEstado = estado ? f.estado === estado : true;
      return matchBusqueda && matchEstado;
    });
  }, [facturas, busqueda, estado]);

  return (
    <div className="min-h-screen bg-[#faf9f7] p-8 text-[#292524] space-y-8">
      {/* ---------- HEADER ---------- */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Ventas de pasajes</h1>
          <p className="text-stone-500 text-sm">
            Comprobantes de ventas registradas para pasajeros.
          </p>
        </div>

        {/* ---------- ACCIONES ---------- */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* 🔍 Búsqueda */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-[#78716c]" size={18} />
            <input
              type="text"
              placeholder="Buscar pasajero o comprobante..."
              className="pl-9 pr-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 placeholder-stone-500 w-64 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          {/* ➕ Nueva factura */}
          <Link
            href="/facturas-ventas/nueva"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] text-white font-semibold shadow-sm"
          >
            <Plus size={18} /> Nueva venta
          </Link>

          {/* 🧾 Exportar PDF */}
          <button
            onClick={() => toast("Funcionalidad de exportación PDF próximamente 🧾")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#ffffff] hover:bg-[#d6d3d1] text-[#292524] font-semibold border border-[#d6d3d1]"
          >
            <FileText size={18} /> Exportar PDF
          </button>

          {/* 📊 Reportes */}
          {user?.role === "admin" && (
            <Link
              href="/reportes/facturacion"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#faf9f7] hover:bg-[#d6d3d1] text-[#78716c] font-semibold border border-[#d6d3d1]"
            >
              <ArrowUpRight size={18} /> Reportes
            </Link>
          )}
          
        </div>
        
      </div>

      {/* ---------- KPIs ---------- */}
      {stats && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            <KpiCard
              icon={FileText}
              color="#c62828"
              label="Total Facturado"
              value={stats.totalFormateado}
              trend="up"
            />
            <KpiCard
              color="#b91c1c"
              label="Emitidas"
              value={stats.emitidas}
              trend="up"
            />
            <KpiCard
              color="#e6b800"
              label="Pendientes"
              value={stats.pendientes}
              trend="neutral"
            />
            <KpiCard
              color="#c62828"
              label="Vencidas"
              value={stats.vencidas}
              trend="down"
            />
            <KpiCard
              color="#7c3aed"
              label="Pagos simulados"
              value={stats.pagosSimulados}
              trend="neutral"
            />
          </div>
          {stats.truncado && (
            <p className="text-xs text-stone-500">
              Resumen de las 500 facturas más recientes.
            </p>
          )}
        </>
      )}

      {/* ---------- FILTROS ---------- */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
          className="bg-[#ffffff] border border-[#e7e5e4] text-stone-800 text-sm rounded-lg px-3 py-2 focus:ring-2 focus:ring-[#c62828]"
        >
          <option value="">Todos los estados</option>
          <option value="EMITIDA">Emitida</option>
          <option value="PAGADA">Pagada</option>
          <option value="PAGADA_SIMULADA">Pagada (simulada)</option>
          <option value="PENDIENTE">Pendiente</option>
          <option value="VENCIDA">Vencida</option>
        </select>
      </div>

      {/* ---------- TABLA ---------- */}
      <div className="bg-[#ffffff] rounded-2xl shadow-md border border-[#e7e5e4] overflow-hidden">
        <table className="w-full text-left border-collapse text-sm">
          <thead className="bg-[#f5f5f4] text-[#78716c]">
            <tr>
              <th className="p-3 font-medium">Pasajero</th>
              <th className="p-3 font-medium">CI / NIT</th>
              <th className="p-3 font-medium">Comprobante</th>
              <th className="p-3 font-medium">Fecha</th>
              <th className="p-3 font-medium">Hora</th>
              <th className="p-3 font-medium text-right">Total</th>
              <th className="p-3 font-medium text-center">Estado</th>
              <th className="p-3 font-medium text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtradas.length > 0 ? (
              filtradas.map((f) => (
                <tr
                  key={f._id}
                  className="border-t border-[#e7e5e4] hover:bg-[#fef2f2] transition"
                >
                  <td className="p-3">{f.clienteRazonSocial}</td>
                  <td className="p-3">{f.clienteCuit}</td>
                  <td className="p-3">{f.numero}</td>
                  <td className="p-3">
                    {new Date(f.fecha).toLocaleDateString("es-BO")}
                  </td>
                  <td className="p-3">{f.hora}</td>
                  <td className="p-3 text-right">{f.totalFormateado}</td>
                  <td className="p-3 text-center">
                    <EstadoPill estado={f.estado} />
                  </td>
                  <td className="p-3 text-center">
                    <Link
                      href={`/facturas-ventas/${f._id}`}
                      className="px-3 py-1 rounded bg-[#c62828] hover:bg-[#b91c1c] text-white text-xs font-semibold"
                    >
                      Ver detalle
                    </Link>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={8}
                  className="text-center py-6 text-stone-600 italic"
                >
                  No hay facturas registradas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {estadoFacturas === "CanLoadMore" && (
        <button
          type="button"
          onClick={() => loadMore(50)}
          className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
        >
          Cargar más facturas
        </button>
      )}
    </div>
  );
}

/* ---------- COMPONENTES AUXILIARES ---------- */

function KpiCard({
  icon: Icon,
  color,
  label,
  value,
  trend,
}: {
  icon?: LucideIcon;
  color: string;
  label: string;
  value: number | string;
  trend: "up" | "down" | "neutral";
}) {
  const TrendIcon =
    trend === "up" ? (
      <ArrowUpRight className="text-emerald-400 animate-pulse" size={20} />
    ) : trend === "down" ? (
      <ArrowDownRight className="text-red-400 animate-pulse" size={20} />
    ) : (
      <span className="text-stone-600 text-xs">—</span>
    );

  return (
    <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-5 flex flex-col justify-between hover:border-[#b91c1c]/60 hover:shadow-[#b91c1c]/10 transition-all">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="p-3 rounded-2xl shadow-inner"
            style={{
              backgroundColor: `${color}22`,
              boxShadow: `0 0 10px ${color}33 inset`,
            }}
          >
            {Icon && <Icon style={{ color }} size={28} />}
          </div>
          <div>
            <p className="text-sm text-stone-600 tracking-wide">{label}</p>
            <p className="text-2xl md:text-3xl font-bold text-stone-900 mt-1">
              {value ?? "—"}
            </p>
          </div>
        </div>
        <div>{TrendIcon}</div>
      </div>
    </div>
  );
}


function EstadoPill({ estado }: { estado: string }) {
  const map: Record<string, string> = {
    EMITIDA: "bg-blue-50 text-blue-800",
    PAGADA: "bg-green-50 text-green-800",
    PAGADA_SIMULADA: "bg-violet-50 text-violet-800",
    VENCIDA: "bg-red-50 border border-red-200 text-red-800",
    PENDIENTE: "bg-amber-50 text-amber-900",
  };

  return (
    <span
      className={`px-3 py-1 text-xs font-semibold rounded-full ${
        map[estado] ?? "bg-stone-100 text-stone-700"
      }`}
    >
      {estado === "PAGADA_SIMULADA" ? "PAGADA (SIMULADA)" : estado}
    </span>
  );
}
