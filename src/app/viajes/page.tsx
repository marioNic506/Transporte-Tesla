"use client";
import React, { useState } from "react";
import Link from "next/link";
import { usePaginatedQuery, useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import {
  Search,
  MoreVertical,
  Truck,
  Plus,
  Pencil,
  Eye,
  Check,
  X,
  Archive,
  RotateCcw,
  ClipboardList,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Id } from "@convex/_generated/dataModel";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ExportCsvButton } from "@/components/ExportCsvButton";

type ViajeLista = {
  _id: Id<"viajes">;
  archivadoEn?: number;
  clienteNombre?: string;
  choferNombre?: string;
  vehiculoNombre?: string;
  origen: string;
  destino: string;
  fecha?: string;
  horaSalida?: string;
  precioPasaje?: number;
  tarifasServicio?: {
    nombre: string;
    asientoDesde: number;
    asientoHasta: number;
    precio: number;
  }[];
  estado: string;
};

export default function ViajesPage() {
  const {
    results: data,
    status: estadoDatos,
    loadMore,
  } = usePaginatedQuery(
    api.viajes.listarConNombresPaginado,
    {},
    { initialNumItems: 50 },
  );
  const stats = useQuery(api.viajes.estadisticasResumen);
  const user = useQuery(api.authz.currentUser);
  const actualizar = useMutation(api.viajes.actualizar);
  const archivar = useMutation(api.viajes.archivar);
  const restaurar = useMutation(api.viajes.restaurar);

  const [busqueda, setBusqueda] = useState("");
  const [menuActivo, setMenuActivo] = useState<string | null>(null);
  const [mostrarArchivados, setMostrarArchivados] = useState(false);
  const [error, setError] = useState("");

  const filtrar = (v: ViajeLista) => {
    const q = busqueda.toLowerCase();
    return (
      v.clienteNombre?.toLowerCase().includes(q) ||
      v.choferNombre?.toLowerCase().includes(q) ||
      v.vehiculoNombre?.toLowerCase().includes(q) ||
      v.origen?.toLowerCase().includes(q) ||
      v.destino?.toLowerCase().includes(q)
    );
  };

  const cambiarEstado = async (
    id: Id<"viajes">,
    estado: "FINALIZADO" | "CANCELADO"
  ) => {
    const mensaje =
      estado === "FINALIZADO"
        ? "¿Finalizar este viaje? Se guardará una copia histórica del viaje, los pasajeros y las facturas."
        : "¿Cancelar este viaje? Los pasajes y facturas vendidos se conservarán; el sistema no procesa reembolsos automáticamente.";
    if (!await confirmDialog(mensaje)) return;

    setError("");
    try {
      await actualizar({ id, estado });
      setMenuActivo(null);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message.replace(/^Uncaught Error:\s*/, "")
          : "No se pudo actualizar el estado del viaje."
      );
    }
  };

  const archivarViaje = async (id: Id<"viajes">) => {
    if (
      !await confirmDialog(
        "¿Archivar este viaje? Se ocultará del listado principal, pero el historial, los pasajes y las facturas se conservarán."
      )
    ) {
      return;
    }
    setError("");
    try {
      await archivar({ id });
      setMenuActivo(null);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message.replace(/^Uncaught Error:\s*/, "")
          : "No se pudo archivar el viaje."
      );
    }
  };

  const restaurarViaje = async (id: Id<"viajes">) => {
    setError("");
    try {
      await restaurar({ id });
      setMenuActivo(null);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message.replace(/^Uncaught Error:\s*/, "")
          : "No se pudo restaurar el viaje."
      );
    }
  };

  const viajesVisibles = data.filter(
    (viaje) =>
      Boolean(viaje.archivadoEn) ===
        (user?.role === "admin" && mostrarArchivados) &&
      filtrar(viaje)
  );

  if (estadoDatos === "LoadingFirstPage") {
    return <main className="space-y-4 p-3 sm:p-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-72 rounded-2xl" /></main>;
  }

  return (
    <div className="min-h-screen bg-[#faf9f7] p-8 text-stone-800">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Salidas y viajes</h1>
          <p className="text-stone-500 text-sm">
            Control de recorridos de Transporte Tesla en Bolivia.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ExportCsvButton
            filename={`viajes-${new Date().toISOString().slice(0, 10)}.csv`}
            headers={["Pasajero / asignación", "Chofer", "Vehículo", "Origen", "Destino", "Fecha", "Hora de salida", "Estado"]}
            rows={viajesVisibles.map((viaje) => [
              viaje.clienteNombre,
              viaje.choferNombre,
              viaje.vehiculoNombre,
              viaje.origen,
              viaje.destino,
              viaje.fecha,
              viaje.horaSalida,
              viaje.estado,
            ])}
          />
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-stone-400" size={20} />
            <input
              type="text"
              placeholder="Buscar ruta, conductor o bus..."
              className="pl-10 pr-4 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600 bg-white text-stone-800 w-64 shadow-sm placeholder:text-stone-500"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          {user?.role === "admin" && (
            <Link
              href="/viajes/nuevo"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#c62828] hover:bg-[#a61f1f] text-white font-semibold shadow-sm"
            >
              <Plus size={18} /> Registrar viaje
            </Link>
          )}
        </div>
      </div>

      {/* KPIs */}
      {stats && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-3">
            <KpiCard icon={Truck} color="#c62828" label="Total de viajes" value={stats.total} />
            <KpiCard color="#78716c" label="Finalizados" value={stats.finalizados} />
            <KpiCard color="#b45309" label="En curso" value={stats.enCurso} />
            <KpiCard color="#c62828" label="Pendientes" value={stats.pendientes} />
          </div>
          {stats.truncado && (
            <p className="mb-8 text-xs text-stone-500">
              Resumen de los 500 viajes más recientes.
            </p>
          )}
        </>
      )}

      {/* Tabla */}
      <div className="bg-white rounded-2xl shadow-sm border border-stone-200 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-stone-900">Listado de salidas</h2>
          {user?.role === "admin" && (
            <label className="inline-flex items-center gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={mostrarArchivados}
                onChange={(event) => setMostrarArchivados(event.target.checked)}
                className="accent-[#c62828]"
              />
              Mostrar viajes archivados
            </label>
          )}
        </div>
        {error && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-100 text-stone-600 text-sm">
                <th className="p-3 font-medium">Asignación</th>
                <th className="p-3 font-medium">Conductor</th>
                <th className="p-3 font-medium">Bus</th>
                <th className="p-3 font-medium">Origen</th>
                <th className="p-3 font-medium">Destino</th>
                <th className="p-3 font-medium">Fecha y hora</th>
                <th className="p-3 font-medium">Tarifas por servicio (IVA incluido)</th>
                <th className="p-3 font-medium">Estado</th>
                <th className="p-3 font-medium text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {viajesVisibles.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-6 text-center text-sm text-stone-500">
                    No hay viajes en esta vista.
                  </td>
                </tr>
              )}
              {viajesVisibles.map((v) => (
                <tr
                  key={v._id}
                  className="border-t border-stone-200 hover:bg-red-50 transition relative"
                >
                  <td className="p-3 text-stone-800">
                    {v.clienteNombre === "Salida abierta" ? (
                      <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800">
                        Disponible para venta
                      </span>
                    ) : (
                      v.clienteNombre
                    )}
                  </td>
                  <td className="p-3 text-stone-700">{v.choferNombre}</td>
                  <td className="p-3 text-stone-700">{v.vehiculoNombre}</td>
                  <td className="p-3 text-stone-700">{v.origen}</td>
                  <td className="p-3 text-stone-700">{v.destino}</td>
                  <td className="p-3 text-stone-700">
                    {v.fecha ? new Date(`${v.fecha}T00:00:00`).toLocaleDateString("es-BO") : "—"}
                    {v.horaSalida ? ` · ${v.horaSalida}` : ""}
                  </td>
                  <td className="p-3 text-stone-700">
                    {v.tarifasServicio?.length ? (
                      <div className="space-y-1">
                        {v.tarifasServicio.map((tarifa) => (
                          <p key={`${tarifa.nombre}-${tarifa.asientoDesde}`} className="text-xs">
                            {tarifa.nombre} ({tarifa.asientoDesde}–{tarifa.asientoHasta}):{" "}
                            {tarifa.precio > 0
                              ? tarifa.precio.toLocaleString("es-BO", {
                                  style: "currency",
                                  currency: "BOB",
                                })
                              : "Pendiente"}
                          </p>
                        ))}
                      </div>
                    ) : typeof v.precioPasaje === "number" ? (
                      `Desde ${v.precioPasaje.toLocaleString("es-BO", {
                        style: "currency",
                        currency: "BOB",
                      })}`
                    ) : (
                      "Pendiente de configurar"
                    )}
                  </td>
                  <td className="p-3">
                    <EstadoPill estado={v.estado} />
                  </td>

                  {/* Acciones */}
                  <td className="p-3 text-center relative">
                    {(user?.role === "admin" || user?.role === "vendedor") && (
                      <>
                        <button
                          onClick={() =>
                            setMenuActivo(menuActivo === v._id ? null : v._id)
                          }
                          aria-label={`Acciones para ${v.origen} a ${v.destino}`}
                          className="text-red-700 hover:text-red-900 transition"
                        >
                          <MoreVertical size={18} />
                        </button>

                        {menuActivo === v._id && (
                          <div className="absolute right-6 top-8 z-20 bg-white border border-stone-200 rounded-lg shadow-lg w-56 text-sm text-stone-700">
                            {user.role === "vendedor" && (
                              <Link
                                href={`/viajes/${v._id}/manifiesto`}
                                className="flex items-center gap-2 px-3 py-2 hover:bg-red-50 transition"
                              >
                                <ClipboardList size={14} /> Ver manifiesto
                              </Link>
                            )}
                            {user.role === "admin" && (
                              <>
                            {!v.archivadoEn && (
                              <Link
                                href={`/viajes/${v._id}`}
                                className="flex items-center gap-2 px-3 py-2 hover:bg-red-50 transition"
                              >
                                <Pencil size={14} /> Editar
                              </Link>
                            )}
                            <Link
                              href={`/viajes/${v._id}`}
                              className="flex items-center gap-2 px-3 py-2 hover:bg-red-50 transition"
                            >
                              <Eye size={14} /> Ver detalle
                            </Link>
                            {!v.archivadoEn &&
                              (v.estado === "PENDIENTE" || v.estado === "EN_CURSO") && (
                                <>
                                  <button
                                    onClick={() =>
                                      void cambiarEstado(v._id, "FINALIZADO")
                                    }
                                    className="w-full flex items-center gap-2 px-3 py-2 text-green-700 hover:bg-green-50 transition"
                                  >
                                    <Check size={14} /> Finalizar
                                  </button>
                                  <button
                                    onClick={() =>
                                      void cambiarEstado(v._id, "CANCELADO")
                                    }
                                    className="w-full flex items-center gap-2 px-3 py-2 text-red-700 hover:bg-red-50 transition"
                                  >
                                    <X size={14} /> Cancelar
                                  </button>
                                </>
                              )}
                            {!v.archivadoEn &&
                              (v.estado === "FINALIZADO" || v.estado === "CANCELADO") && (
                                <button
                                  onClick={() => void archivarViaje(v._id)}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-stone-700 hover:bg-stone-100 transition"
                                >
                                  <Archive size={14} /> Archivar historial
                                </button>
                              )}
                            {v.archivadoEn && (
                              <button
                                onClick={() => void restaurarViaje(v._id)}
                                className="w-full flex items-center gap-2 px-3 py-2 text-blue-700 hover:bg-blue-50 transition"
                              >
                                <RotateCcw size={14} /> Restaurar
                              </button>
                            )}
                              </>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {estadoDatos === "CanLoadMore" && (
          <button
            type="button"
            onClick={() => loadMore(50)}
            className="mt-4 rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            Cargar más viajes
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- COMPONENTES AUXILIARES ---------- */
function KpiCard({
  icon: Icon,
  color,
  label,
  value,
}: {
  icon?: LucideIcon;
  color: string;
  label: string;
  value: number;
}) {
  return (
    <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-6 relative">
      <div className="flex items-center gap-4">
        <div className="p-4 rounded-xl" style={{ backgroundColor: `${color}22` }}>
          {Icon ? <Icon style={{ color }} size={28} /> : <Truck style={{ color }} size={28} />}
        </div>
        <div>
          <p className="text-stone-500 text-sm mb-1">{label}</p>
          <p className="text-3xl font-bold text-stone-900">{value}</p>
        </div>
      </div>
    </div>
  );
}

function EstadoPill({ estado }: { estado: string }) {
  const map: Record<string, string> = {
    PENDIENTE: "bg-amber-50 text-amber-900",
    EN_CURSO: "bg-blue-50 text-blue-800",
    FINALIZADO: "bg-green-50 text-green-800",
    CANCELADO: "bg-red-50 border border-red-200 text-red-800",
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
