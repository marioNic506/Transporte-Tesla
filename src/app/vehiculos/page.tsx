"use client";

import {
  Search,
  Car,
  Wrench,
  AlertTriangle,
  Settings,
  PlusCircle,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import Link from "next/link";
import Image from "next/image";
import type { Id } from "../../../convex/_generated/dataModel";
import type { LucideIcon } from "lucide-react";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ExportCsvButton } from "@/components/ExportCsvButton";

export default function VehiculosPage() {
  const [busqueda, setBusqueda] = useState("");
  const [mostrarArchivados, setMostrarArchivados] = useState(false);
  const dataQuery = useQuery(api.vehiculos.buscar, {
    q: busqueda,
    incluirArchivados: mostrarArchivados,
  });
  const data = dataQuery?.items ?? [];
  const eliminar = useMutation(api.vehiculos.eliminar);
  const restaurar = useMutation(api.vehiculos.restaurar);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [eliminandoId, setEliminandoId] = useState<Id<"vehiculos"> | null>(null);

  const stats = useQuery(api.vehiculos.estadisticas, {}) ?? {
    total: 0,
    operativos: 0,
    mantenimiento: 0,
    fuera: 0,
  };

  if (dataQuery === undefined) {
    return <main className="space-y-4 p-3 sm:p-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-72 rounded-2xl" /></main>;
  }

  async function handleEliminar(id: Id<"vehiculos">, nombre: string) {
    if (
      !await confirmDialog(
        `¿Retirar ${nombre}? Si tiene registros asociados, se archivará y marcará FUERA_SERVICIO para conservar el historial.`
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");
    setEliminandoId(id);
    try {
      const resultado = await eliminar({ id });
      setSuccess(
        resultado.archivado
          ? `El bus fue archivado y marcado FUERA_SERVICIO. Se conservaron ${resultado.referencias} registros asociados.`
          : "El bus se eliminó porque no tenía registros asociados."
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message.replace(/^Uncaught Error:\s*/, "")
          : "No se pudo eliminar el vehículo."
      );
    } finally {
      setEliminandoId(null);
    }
  }

  async function handleRestaurar(id: Id<"vehiculos">, nombre: string) {
    setError("");
    setSuccess("");
    setEliminandoId(id);
    try {
      await restaurar({ id });
      setSuccess(`${nombre} fue restaurado; permanece FUERA_SERVICIO hasta que cambies su estado.`);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message.replace(/^Uncaught Error:\s*/, "")
          : "No se pudo restaurar el vehículo."
      );
    } finally {
      setEliminandoId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#faf9f7] text-[#292524] p-8 space-y-8 transition-colors duration-300">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Gestión de Vehículos</h1>
          <p className="text-[#78716c] text-sm">
            Administración de flota y estado operativo de los vehículos.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-[#5ba7a1]" size={18} />
            <input
              type="text"
              placeholder="Buscar vehículo..."
              className="pl-9 pr-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-[#292524] placeholder-stone-500 w-64 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          <Link
            href="/vehiculos/nuevo"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] text-white font-semibold shadow-sm"
          >
            <PlusCircle size={18} />
            Nuevo vehículo
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <KpiCard icon={Car} color="#c62828" label="Total" value={stats.total} />
        <KpiCard icon={Wrench} color="#b91c1c" label="Operativos" value={stats.operativos} />
        <KpiCard icon={Settings} color="#e6b800" label="Mantenimiento" value={stats.mantenimiento} />
        <KpiCard icon={AlertTriangle} color="#c62828" label="Fuera de servicio" value={stats.fuera} />
      </div>

      {/* TABLA */}
      <div className="bg-[#ffffff] rounded-2xl shadow-md border border-[#e7e5e4] p-6 transition-all">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-[#292524]">Listado de Vehículos</h2>
          <div className="flex flex-wrap items-center gap-4">
            <ExportCsvButton
              filename={`vehiculos-${new Date().toISOString().slice(0, 10)}.csv`}
              headers={["Unidad", "Marca", "Placa", "Tipo", "Asientos", "Estado", "Archivado"]}
              rows={data.map((vehiculo) => [
                vehiculo.nombre,
                vehiculo.marcaNombre,
                vehiculo.patente,
                vehiculo.tipoVehiculoNombre,
                vehiculo.capacidad,
                vehiculo.estado,
                vehiculo.archivadoEn ? "Sí" : "No",
              ])}
            />
            <label className="inline-flex items-center gap-2 text-sm text-stone-600">
              <input
                type="checkbox"
                checked={mostrarArchivados}
                onChange={(event) => setMostrarArchivados(event.target.checked)}
                className="accent-[#c62828]"
              />
              Incluir archivados
            </label>
            <p className="text-sm text-stone-500">{data.length} buses</p>
          </div>
        </div>
        {success && (
          <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {success}
          </p>
        )}
        {error && (
          <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f5f5f4] text-[#78716c] text-sm">
                <th className="p-3 font-medium">Unidad / modelo</th>
                <th className="p-3 font-medium">Marca</th>
                <th className="p-3 font-medium">Placa / código</th>
                <th className="p-3 font-medium">Tipo / configuración</th>
                <th className="p-3 font-medium">Asientos</th>
                <th className="p-3 font-medium">Estado</th>
                <th className="p-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>

            <tbody>
              {data.length > 0 ? (
                data.map((v) => (
                    <tr key={v._id} className="border-t border-[#e7e5e4] hover:bg-[#fef2f2] transition">
                      <td className="min-w-52 p-3 text-[#292524] font-semibold">
                        <div className="flex items-center gap-3">
                          {v.fotoExteriorUrl ? (
                            <Image
                              src={v.fotoExteriorUrl}
                              alt={`Exterior de ${v.nombre}`}
                              width={64}
                              height={48}
                              unoptimized
                              className="h-12 w-16 rounded-md object-cover"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="flex h-12 w-16 items-center justify-center rounded-md bg-stone-100 text-stone-400"
                            >
                              <Car size={20} />
                            </div>
                          )}
                          <span>{v.nombre}{v.anio ? ` · ${v.anio}` : ""}</span>
                        </div>
                      </td>
                      <td className="p-3 text-[#44403c]">{v.marcaNombre || "—"}</td>
                      <td className="whitespace-nowrap p-3 font-mono text-[#44403c]">{v.patente || "—"}</td>
                      <td className="min-w-64 p-3 text-[#44403c]">{v.tipoVehiculoNombre || "—"}</td>

                      <td className="p-3 text-stone-700">{v.capacidad ? `${v.capacidad} asientos` : "Sin registrar"}</td>
                      <td className="p-3">
                        <div className="flex flex-col items-start gap-1">
                          <Estado estado={v.estado} />
                          {v.archivadoEn && (
                            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-600">
                              Archivado
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-2 justify-end">
                          <Link
                            href={`/vehiculos/${String(v._id)}/`}
                            className="px-3 py-1.5 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] text-white text-xs font-medium transition"
                          >
                            Ver
                          </Link>
                          {!v.archivadoEn ? (
                            <>
                              <Link
                                href={`/vehiculos/${String(v._id)}/editar/`}
                                className="px-3 py-1.5 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] text-white text-xs font-medium transition"
                              >
                                Editar
                              </Link>
                              <button
                                type="button"
                                onClick={() => void handleEliminar(v._id, v.nombre)}
                                disabled={eliminandoId === v._id}
                                aria-label={`Retirar ${v.nombre}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                              >
                                <Trash2 size={14} />
                                {eliminandoId === v._id ? "Procesando…" : "Eliminar"}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleRestaurar(v._id, v.nombre)}
                              disabled={eliminandoId === v._id}
                              className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
                            >
                              {eliminandoId === v._id ? "Restaurando…" : "Restaurar"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-6 text-stone-600 text-sm">
                    No hay vehículos registrados aún.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ---------- COMPONENTES ---------- */
function KpiCard({
  icon: Icon,
  color,
  label,
  value,
}: {
  icon: LucideIcon;
  color: string;
  label: string;
  value: number;
}) {
  return (
    <div className="bg-[#ffffff] rounded-xl border border-[#e7e5e4] shadow-md p-6 relative hover:shadow-lg transition">
      <div className="flex items-center gap-4">
        <div className="p-4 rounded-xl" style={{ backgroundColor: `${color}22` }}>
          <Icon style={{ color }} size={28} />
        </div>
        <div>
          <p className="text-sm text-[#78716c] mb-1">{label}</p>
          <p className="text-3xl font-bold text-[#292524]">{value}</p>
        </div>
      </div>
    </div>
  );
}

function Estado({ estado }: { estado: string }) {
  const map: Record<string, string> = {
    OPERATIVO: "bg-green-50 text-green-800",
    MANTENIMIENTO: "bg-amber-50 text-amber-900",
    FUERA_SERVICIO: "bg-red-50 border border-red-200 text-red-800",
  };

  return (
    <span
      className={`px-3 py-1 text-xs font-semibold rounded-full ${
        map[estado] ?? "bg-stone-100 text-stone-700"
      }`}
    >
      {estado}
    </span>
  );
}
