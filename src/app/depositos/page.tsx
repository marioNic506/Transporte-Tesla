// src/app/depositos/page.tsx
"use client";

import React from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useState, useMemo } from "react";
import Link from "next/link";
import type { Id } from "../../../convex/_generated/dataModel";

export default function DepositosPage() {
  // === DATA ===
  const depositosQuery = useQuery(api.depositos.listar);
  const depositos = useMemo(() => depositosQuery || [], [depositosQuery]);
  const eliminarDeposito = useMutation(api.depositos.eliminar);

  // Ocupación de cada depósito
  const ocupadosQuery = useQuery(api.repuestos_por_deposito.ocupadoPorDeposito, {
    depositoId: undefined,
  });
  const ocupados = useMemo(() => ocupadosQuery || {}, [ocupadosQuery]);

  // === UI STATE ===
  const [selectedDeposito, setSelectedDeposito] = useState<Id<"depositos"> | "all">(
    "all"
  );
  const [q, setQ] = useState("");

  // Lista de repuestos del depósito expandido (cuando se elige uno)
  const repuestosPorDeposito =
    useQuery(api.repuestos_por_deposito.listarPorDeposito, {
      depositoId:
        selectedDeposito === "all" ? undefined : (selectedDeposito),
    }) || [];

  // === HELPERS ===
  const normalize = (v: string | undefined) =>
    (v ?? "")
      .toString()
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "");

  // Filtrado por búsqueda (no altera el cálculo de stats)
  const depositosFiltrados = useMemo(() => {
    if (!q) return depositos;
    const nq = normalize(q);
    return (depositos).filter((d) => {
      const nombre = normalize(d.nombre);
      const provincia = normalize(d.provincia);
      const ciudad = normalize(d.ciudad);
      const calle = normalize(d.calle);
      const cp = normalize(d.codigoPostal);
      return (
        nombre.includes(nq) ||
        provincia.includes(nq) ||
        ciudad.includes(nq) ||
        calle.includes(nq) ||
        cp.includes(nq)
      );
    });
  }, [depositos, q]);

  // === CÁLCULO DE ESTADÍSTICAS ===
  // Mantengo el comportamiento original: stats dependen de "selectedDeposito", no de la búsqueda.
  const stats = useMemo(() => {
    if (!depositos || !ocupados) return null;

    let filtered = depositos;
    if (selectedDeposito !== "all") {
      filtered = (depositos).filter((d) => d._id === selectedDeposito);
    }

    let capacidadTotal = 0;
    let ocupado = 0;

    for (const d of filtered) {
      capacidadTotal += d.capacidad_total || 0;
      ocupado += ocupados[d._id] || 0;
    }

    const porcentaje =
      capacidadTotal > 0 ? ((ocupado / capacidadTotal) * 100).toFixed(1) : "0";

    return {
      capacidadTotal,
      ocupado,
      porcentaje,
      cantidadDepositos: filtered.length,
    };
  }, [depositos, ocupados, selectedDeposito]);

  const handleDelete = async (id: Id<"depositos">) => {
    await eliminarDeposito({ id: id });
  };

  const clearSearch = () => setQ("");

  return (
    // Fondo principal: Usamos el color oscuro `#faf9f7`
    <div className="min-h-screen bg-[#faf9f7] text-stone-800 p-6 space-y-8">
      {/* HEADER */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h1 className="text-2xl font-bold text-white">Gestión de Depósitos</h1>
        {/* Botón Nuevo depósito (teal/acento) */}
        <Link
          href="/depositos/nuevo"
          className="inline-flex items-center justify-center rounded-lg bg-[#c62828] px-4 py-2 text-white hover:bg-[#b91c1c] transition font-semibold shadow-md"
        >
          Nuevo depósito
        </Link>
      </div>

      {/* CONTROLES: STATS + SELECT + BUSCADOR */}
      {stats && (
        <>
          {/* Stats - Usamos el color de caja/fondo secundario: `#ffffff` */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-[#ffffff] border border-[#e7e5e4] rounded-xl p-4 shadow-lg">
              <p className="text-sm text-stone-600">Capacidad total</p>
              <p className="text-2xl font-bold text-white">{stats.capacidadTotal}</p>
            </div>
            <div className="bg-[#ffffff] border border-[#e7e5e4] rounded-xl p-4 shadow-lg">
              <p className="text-sm text-stone-600">Ocupado</p>
              <p className="text-2xl font-bold text-white">{stats.ocupado}</p>
            </div>
            <div className="bg-[#ffffff] border border-[#e7e5e4] rounded-xl p-4 shadow-lg">
              <p className="text-sm text-stone-600">% Ocupado</p>
              <p className="text-2xl font-bold text-white">{stats.porcentaje}%</p>
            </div>
            <div className="bg-[#ffffff] border border-[#e7e5e4] rounded-xl p-4 shadow-lg">
              <p className="text-sm text-stone-600"># Depósitos</p>
              <p className="text-2xl font-bold text-white">{stats.cantidadDepositos}</p>
            </div>
          </div>

          {/* Filtros superiores: Select + Buscador */}
          <div className="mt-2 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* Select de depósito */}
            <div className="flex items-center gap-2">
              <label className="sr-only" htmlFor="depositoSelect">
                Selecciona depósito
              </label>
              <select
                id="depositoSelect"
                // Select ajustado para la estética oscura
                className="w-[260px] bg-[#fef2f2] text-stone-800 border border-[#e7e5e4] rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
                value={selectedDeposito}
                onChange={(e) =>
                  setSelectedDeposito(e.target.value as Id<"depositos"> | "all")
                }
              >
                <option value="all">Todos</option>
                {depositos?.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.nombre}
                  </option>
                ))}
              </select>
            </div>

            {/* Buscador */}
            <div className="relative w-full md:w-[360px]">
              <label htmlFor="searchDepositos" className="sr-only">
                Buscar depósitos
              </label>
              <input
                id="searchDepositos"
                type="text"
                placeholder="Buscar por nombre, ubicación, dirección o CP…"
                // Input ajustado para la estética oscura
                className="w-full bg-[#fef2f2] text-stone-800 placeholder-stone-500 border border-[#e7e5e4] rounded-lg pl-10 pr-9 py-2 outline-none focus:ring-2 focus:ring-[#c62828]"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              {/* Icono lupa */}
              <span
                aria-hidden
                className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-600"
              >
                🔎
              </span>
              {/* Botón clear */}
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
        </>
      )}

      {/* TABLA DE DEPÓSITOS */}
      {/* Contenedor principal de la tabla - Usamos el color de caja/fondo secundario: `#ffffff` */}
      <div className="bg-[#ffffff] border border-[#e7e5e4] rounded-xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            {/* Encabezado de la tabla */}
            <thead className="bg-[#e7e5e4] text-stone-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Nombre</th>
                <th className="px-4 py-3 font-semibold">Ubicación</th>
                <th className="px-4 py-3 font-semibold">Dirección</th>
                <th className="px-4 py-3 font-semibold">CP</th>
                <th className="px-4 py-3 font-semibold">Capacidad</th>
                <th className="px-4 py-3 font-semibold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e7e5e4]">
              {depositosFiltrados?.map((d) => {
                const isExpanded = selectedDeposito === d._id;
                return (
                  <React.Fragment key={d._id}>
                    {/* Fila del depósito */}
                    <tr className="hover:bg-[#fef2f2] transition">
                      <td className="px-4 py-3 font-medium text-white">{d.nombre}</td>
                      <td className="px-4 py-3 text-stone-600">
                        {d.provincia} - {d.ciudad}
                      </td>
                      <td className="px-4 py-3 text-stone-600">{d.calle}</td>
                      <td className="px-4 py-3 text-stone-600">
                        {d.codigoPostal}
                      </td>
                      <td className="px-4 py-3 text-stone-600">
                        {d.capacidad_total ?? "Sin límite"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          {/* Botón Ver (teal/acento) */}
                          <Link
                            href={`/depositos/${d._id}`}
                            className="rounded-lg bg-[#c62828] px-3 py-1.5 text-white hover:bg-[#b91c1c] transition text-xs font-medium"
                          >
                            Ver
                          </Link>
                          {/* Botón Editar (teal/acento) */}
                          <Link
                            href={`/depositos/${d._id}/editar`}
                            className="rounded-lg bg-[#c62828] px-3 py-1.5 text-white hover:bg-[#b91c1c] transition text-xs font-medium"
                          >
                            Editar
                          </Link>
                          {/* Botón Eliminar (Rojo ajustado) */}
                          <button
                            className="rounded-lg bg-red-700/70 px-3 py-1.5 text-white hover:bg-red-600/80 transition text-xs font-medium"
                            onClick={() => handleDelete(d._id)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Fila expandida con repuestos del depósito seleccionado */}
                    {isExpanded && (
                      <tr key={`${d._id}-expanded`}>
                        {/* Fondo de la fila expandida ligeramente diferente para distinción */}
                        <td colSpan={6} className="bg-[#fef2f2] px-4 py-4 border-t border-[#e7e5e4]">
                          <div>
                            <h2 className="text-base font-semibold mb-3 text-white">
                              Repuestos en este depósito
                            </h2>

                            <div className="overflow-x-auto rounded-lg ring-1 ring-[#e7e5e4]">
                              <table className="min-w-full text-sm">
                                {/* Encabezado de la tabla interna */}
                                <thead className="bg-[#e7e5e4] text-stone-600">
                                  <tr>
                                    <th className="px-3 py-2 font-medium text-left">Repuesto</th>
                                    <th className="px-3 py-2 font-medium text-left">Cantidad</th>
                                  </tr>
                                </thead>
                                {/* Cuerpo de la tabla interna */}
                                <tbody className="divide-y divide-[#e7e5e4]">
                                  {repuestosPorDeposito.map((r) => (
                                    <tr key={r._id}>
                                      <td className="px-3 py-2 text-stone-600">{r.nombre}</td>
                                      <td className="px-3 py-2 text-stone-600">{r.cantidad} unidades</td>
                                    </tr>
                                  ))}

                                  {repuestosPorDeposito.length === 0 && (
                                    <tr>
                                      <td className="px-3 py-4 text-stone-600" colSpan={2}>
                                        No hay repuestos en este depósito.
                                      </td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}

              {depositosFiltrados?.length === 0 && (
                <tr>
                  <td
                    className="px-4 py-6 text-center text-stone-600"
                    colSpan={6}
                  >
                    No hay depósitos que coincidan con la búsqueda.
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