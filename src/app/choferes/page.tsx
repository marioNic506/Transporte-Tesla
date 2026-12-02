"use client";

import { useState } from "react";
import type { Id } from "../../../convex/_generated/dataModel";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import Link from "next/link";
import {
  Search,
  User,
  Pencil,
  Trash2,
  PlusCircle,
  FileText,
} from "lucide-react";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ExportCsvButton } from "@/components/ExportCsvButton";

export default function ChoferesPage() {
  const dataQuery = useQuery(api.choferes.listar);
  const data = dataQuery ?? [];
  const stats = useQuery(api.choferes.estadisticas) ?? {
    total: 0,
    activos: 0,
    inactivos: 0,
  };

  const eliminar = useMutation(api.choferes.eliminar);
  const [busqueda, setBusqueda] = useState("");

  const handleEliminar = async (id: Id<"choferes">, nombre: string) => {
    if (!await confirmDialog(`¿Eliminar al chofer ${nombre}?`)) return;
    await eliminar({ id: id });
  };

  const filtrados = data.filter((c) => {
    const texto = `${c.nombre} ${c.apellido} ${c.dni}`.toLowerCase();
    return texto.includes(busqueda.toLowerCase());
  });

  if (dataQuery === undefined) {
    return <main className="space-y-4 p-3 sm:p-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-72 rounded-2xl" /></main>;
  }

  return (
    <div className="min-h-screen bg-[#f8fafa] dark:bg-[#faf9f7] p-6 transition-colors">
      {/* Encabezado */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-[#1a3b47] dark:text-[#292524]">
          Choferes
        </h1>

        <div className="flex flex-wrap items-center gap-4">
          <ExportCsvButton
            filename={`choferes-${new Date().toISOString().slice(0, 10)}.csv`}
            headers={["Nombre", "Apellido", "CI", "Licencia", "Teléfono", "Estado"]}
            rows={filtrados.map((chofer) => [
              chofer.nombre,
              chofer.apellido,
              chofer.dni,
              chofer.licencia,
              chofer.telefono,
              chofer.estado,
            ])}
          />
          <Link
            href="/contratos-choferes"
            className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 font-medium text-stone-800 hover:bg-stone-50"
          >
            <FileText size={18} /> Contratos
          </Link>
          <div className="relative">
            <input
              type="text"
              placeholder="Buscar chofer..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="pl-10 pr-4 py-2 border border-[#d2e6e9] dark:border-[#d6d3d1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c62828] bg-white dark:bg-[#ffffff] text-gray-700 dark:text-stone-800 w-64 shadow-sm"
            />
            <Search
              className="absolute left-3 top-2.5 text-[#78716c]"
              size={20}
            />
          </div>

          <Link
            href="/choferes/nuevo"
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white font-medium transition"
          >
            <PlusCircle size={18} /> Nuevo
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <KpiCard label="Total Choferes" value={stats.total} color="#c62828" />
        <KpiCard label="Activos" value={stats.activos} color="#b91c1c" />
        <KpiCard label="Inactivos" value={stats.inactivos} color="#c62828" />
      </div>

      {/* Tabla */}
      <div className="bg-white dark:bg-[#ffffff] rounded-2xl shadow-md border border-[#e1efef] dark:border-[#e7e5e4] p-6 transition-all">
        <h2 className="text-xl font-bold text-[#1a3b47] dark:text-[#292524] mb-4">
          Listado de Choferes
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f2fafa] dark:bg-[#f5f5f4] text-[#4b6a6e] dark:text-[#78716c] text-sm">
                <th className="p-3">Nombre y Apellido</th>
                <th className="p-3">CI</th>
                <th className="p-3">Licencia</th>
                <th className="p-3">Teléfono</th>
                <th className="p-3">Estado</th>
                <th className="p-3 text-center">Acciones</th>
              </tr>
            </thead>

            <tbody>
              {filtrados.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="text-center py-6 text-gray-500 dark:text-stone-600"
                  >
                    No se encontraron choferes.
                  </td>
                </tr>
              )}

              {filtrados.map((c) => (
                <tr
                  key={c._id}
                  className="border-t border-[#d8ecec] dark:border-[#e7e5e4] hover:bg-[#eefafa] dark:hover:bg-[#fef2f2] transition"
                >
                  <td className="p-3 text-[#1a3b47] dark:text-[#44403c] font-medium">
                    {c.nombre} {c.apellido}
                  </td>
                  <td className="p-3 text-[#1a3b47]  dark:text-[#44403c] font-medium">{c.dni}</td>
                  <td className="p-3 text-[#1a3b47]  dark:text-[#44403c] font-medium">{c.licencia}</td>
                  <td className="p-3 text-[#1a3b47]  dark:text-[#44403c] font-medium">{c.telefono || "—"}</td>
                  <td className="p-3">
                    <Estado estado={c.estado} />
                  </td>
                  <td className="p-3 text-center">
                    <div className="flex justify-center gap-3">
                      <Link
                        href={`/choferes/${c._id}`}
                        className="text-[#c62828] hover:text-[#b91c1c] transition"
                        title="Editar"
                      >
                        <Pencil size={18} />
                      </Link>
                      <button
                        onClick={() =>
                          handleEliminar(c._id, `${c.nombre} ${c.apellido}`)
                        }
                        className="text-red-500 hover:text-red-600 transition"
                        title="Eliminar"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* === COMPONENTES AUXILIARES === */

function KpiCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="bg-white dark:bg-[#ffffff] rounded-xl shadow-md p-6 border border-[#e1efef] dark:border-[#e7e5e4] transition">
      <div className="flex items-center gap-4">
        <div
          className="p-4 rounded-xl"
          style={{ backgroundColor: `${color}22` }}
        >
          <User style={{ color }} size={28} />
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
    </div>
  );
}

function Estado({ estado }: { estado: string }) {
  const map: Record<string, string> = {
    ACTIVO:
      "bg-green-100 text-green-800 dark:bg-green-800/30 dark:text-green-300",
    INACTIVO:
      "bg-red-100 text-red-800 dark:bg-red-800/30 dark:text-red-300",
  };

  return (
    <span
      className={`px-3 py-1 text-xs font-semibold rounded-full ${
        map[estado] ?? ""
      }`}
    >
      {estado}
    </span>
  );
}
