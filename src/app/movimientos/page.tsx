// src/app/movimientos/page.tsx
"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";

export default function MovimientosPage() {
  const router = useRouter();

  const depositos = useQuery(api.depositos.listar) || [];
  const tiposMovimiento = useQuery(api.tipos_movimiento.listar) || [];
  const movimientosQuery = useQuery(api.movimientos.listarTodos);
  const todosMovimientos = useMemo(
    () => movimientosQuery || [],
    [movimientosQuery]
  );

  const [filtros, setFiltros] = useState({
    depositoId: "",
    tipoMovimientoId: "",
    estado: "",
  });

  // Barra de búsqueda
  const [q, setQ] = useState("");

  // Normalizador para búsqueda (casefold + sin tildes)
  const normalize = (v: string | undefined) =>
    (v ?? "")
      .toString()
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "");

  const movimientosFiltrados = useMemo(() => {
    const porSelects = todosMovimientos.filter((m) => {
      return (
        (filtros.depositoId ? m.depositoId === filtros.depositoId : true) &&
        (filtros.tipoMovimientoId
          ? m.tipoMovimientoId === filtros.tipoMovimientoId
          : true) &&
        (filtros.estado
          ? filtros.estado === "confirmado"
            ? m.confirmado
            : !m.confirmado
          : true)
      );
    });

    if (!q) return porSelects;

    const nq = normalize(q);
    return porSelects.filter((m) => {
      const comprobante = normalize(m.tipoComprobante?.nombre);
      const movimiento = normalize(m.tipoMovimiento?.nombre);
      const depositoNom = normalize(m.deposito?.nombre);
      const fecha = normalize(m.fecha_registro);
      const hora = normalize(m.hora_registro);
      return (
        comprobante.includes(nq) ||
        movimiento.includes(nq) ||
        depositoNom.includes(nq) ||
        `${fecha} ${hora}`.includes(nq)
      );
    });
  }, [todosMovimientos, filtros, q]);

  const clearSearch = () => setQ("");

  return (
    // Fondo principal: Usamos el color oscuro `#faf9f7`
    <div className="min-h-screen bg-[#faf9f7] text-stone-800 p-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h1 className="text-2xl font-bold text-white">📦 Movimientos</h1>
        {/* Botón Nuevo Movimiento (teal/acento) */}
        <button
          className="inline-flex items-center justify-center rounded-lg bg-[#c62828] px-4 py-2 text-white hover:bg-[#b91c1c] transition font-semibold shadow-md"
          onClick={() => router.push("/movimientos/nuevo")}
        >
          ➕ Nuevo Movimiento
        </button>
      </div>

      {/* Filtros */}
      {/* Contenedor de filtros - Usamos el color de caja/fondo secundario: `#ffffff` */}
      <div className="bg-[#ffffff] border border-[#e7e5e4] rounded-xl p-4 space-y-3 shadow-lg">
        {/* Selectores */}
        <div className="grid md:grid-cols-3 gap-3">
          <select
            // Select ajustado para la estética oscura
            className="border border-[#e7e5e4] bg-[#fef2f2] p-2 rounded-lg text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            value={filtros.depositoId}
            onChange={(e) =>
              setFiltros({ ...filtros, depositoId: e.target.value })
            }
          >
            <option value="">Todos los depósitos</option>
            {depositos.map((d) => (
              <option key={d._id} value={d._id}>
                {d.nombre}
              </option>
            ))}
          </select>

          <select
            // Select ajustado para la estética oscura
            className="border border-[#e7e5e4] bg-[#fef2f2] p-2 rounded-lg text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            value={filtros.tipoMovimientoId}
            onChange={(e) =>
              setFiltros({ ...filtros, tipoMovimientoId: e.target.value })
            }
          >
            <option value="">Todos los movimientos</option>
            {tiposMovimiento.map((tm) => (
              <option key={tm._id} value={tm._id}>
                {tm.nombre} ({tm.ingreso_egreso})
              </option>
            ))}
          </select>

          <select
            // Select ajustado para la estética oscura
            className="border border-[#e7e5e4] bg-[#fef2f2] p-2 rounded-lg text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            value={filtros.estado}
            onChange={(e) => setFiltros({ ...filtros, estado: e.target.value })}
          >
            <option value="">Todos los estados</option>
            <option value="confirmado">Confirmados</option>
            <option value="pendiente">Pendientes</option>
          </select>
        </div>

        {/* Buscador */}
        <div className="relative">
          <label htmlFor="buscarMovimientos" className="sr-only">
            Buscar movimientos
          </label>
          <input
            id="buscarMovimientos"
            type="text"
            placeholder="Buscar por comprobante, movimiento, depósito, fecha u hora…"
            // Input ajustado para la estética oscura
            className="w-full bg-[#fef2f2] text-stone-800 placeholder-stone-500 border border-[#e7e5e4] rounded-lg pl-10 pr-9 py-2 outline-none focus:ring-2 focus:ring-[#c62828]"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <span
            aria-hidden
            className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-600"
          >
            🔎
          </span>
          {q && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-600 hover:text-white"
              aria-label="Limpiar búsqueda"
              title="Limpiar"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Tabla */}
      {/* Contenedor de la tabla - Usamos el color de caja/fondo secundario: `#ffffff` */}
      <div className="bg-[#ffffff] border border-[#e7e5e4] rounded-xl p-0 overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            {/* Encabezado de la tabla */}
            <thead className="bg-[#e7e5e4] text-stone-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Comprobante</th>
                <th className="px-4 py-3 font-semibold">Movimiento</th>
                <th className="px-4 py-3 font-semibold">Depósito</th>
                <th className="px-4 py-3 font-semibold">Fecha</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 font-semibold text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e7e5e4]">
              {movimientosFiltrados.map((m) => (
                <tr key={m._id} className="hover:bg-[#fef2f2] transition">
                  <td className="px-4 py-3 text-white font-medium">
                    {m.tipoComprobante?.nombre ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-stone-600">
                    {m.tipoMovimiento?.nombre ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-stone-600">
                    {m.deposito?.nombre ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-stone-600 whitespace-nowrap">
                    {m.fecha_registro} {m.hora_registro}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium " +
                        (m.confirmado
                          ? "bg-green-500/15 text-green-400 ring-1 ring-green-500/30"
                          : "bg-yellow-500/15 text-yellow-400 ring-1 ring-yellow-500/30")
                      }
                    >
                      {m.confirmado ? "Confirmado" : "Pendiente"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      {/* Botón Abrir (teal/acento) */}
                      <button
                        className="rounded-lg bg-[#c62828] px-3 py-1.5 text-white hover:bg-[#b91c1c] transition"
                        onClick={() => router.push(`/movimientos/${m._id}`)}
                      >
                        Abrir
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {movimientosFiltrados.length === 0 && (
                <tr>
                  <td
                    className="px-4 py-6 text-center text-stone-600"
                    colSpan={6}
                  >
                    No hay resultados con los filtros y la búsqueda actual.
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