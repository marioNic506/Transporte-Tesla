// src/app/repuestos/page.tsx
"use client";

import Link from "next/link";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useState, useMemo } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

export default function RepuestosPage() {
  const listQuery = useQuery(api.repuestos.listar);
  const list = useMemo(() => listQuery ?? [], [listQuery]);
  const eliminarRepuesto = useMutation(api.repuestos.eliminar);

  // Buscador global
  const [buscar, setBuscar] = useState("");

  // Filtros
  const [marcaFiltro, setMarcaFiltro] = useState("");
  const [modeloFiltro, setModeloFiltro] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("");
  const [vehiculoFiltro, setVehiculoFiltro] = useState("");

  // Normalizador
  const norm = (s: string | undefined) =>
    (s ?? "")
      .toString()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  // Opciones únicas para selects
  const marcas = [...new Set(list.map((r) => r.marca).filter(Boolean))];
  const modelos = [...new Set(list.map((r) => r.modeloCompatible).filter(Boolean))];
  const categorias = [...new Set(list.map((r) => r.categoria).filter(Boolean))];
  const vehiculos = [...new Set(list.map((r) => r.vehiculo).filter(Boolean))];

  // Filtrado combinado
  const filtered = useMemo(() => {
    const q = norm(buscar).trim();

    return list.filter((r) => {
      // Filtros select
      if (marcaFiltro && r.marca !== marcaFiltro) return false;
      if (modeloFiltro && r.modeloCompatible !== modeloFiltro) return false;
      if (categoriaFiltro && r.categoria !== categoriaFiltro) return false;
      if (vehiculoFiltro && r.vehiculo !== vehiculoFiltro) return false;

      // Buscador general
      if (q) {
        const fields = [
          r.codigo,
          r.nombre,
          r.descripcion,
          r.categoria,
          r.vehiculo,
          r.marca,
          r.modeloCompatible,
          r.precioUnitario?.toString(),
        ];
        return fields.map(norm).some((x) => x.includes(q));
      }

      return true;
    });
  }, [list, buscar, marcaFiltro, modeloFiltro, categoriaFiltro, vehiculoFiltro]);

  if (listQuery === undefined) {
    return <main className="space-y-4 p-3 sm:p-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-72 rounded-2xl" /></main>;
  }

  return (
    // Fondo principal: Usamos el color oscuro `#faf9f7`
    <div className="min-h-screen bg-[#faf9f7] p-6 space-y-4 text-stone-800">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-white">📦 Repuestos</h1>
        <div className="flex gap-2">
          {/* Botón Asignar Repuesto (teal/acento) */}
          <Link
            href="/repuestos/asignar"
            className="px-4 py-2 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white font-semibold transition shadow-md"
          >
            Asignar Repuesto
          </Link>
          {/* Botón Nuevo Repuesto (teal/acento) */}
          <Link
            href="/repuestos/nuevo"
            className="px-4 py-2 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white font-semibold transition shadow-md"
          >
            Nuevo Repuesto
          </Link>
        </div>
      </div>

      {/* Buscador + filtros */}
      <div className="flex flex-wrap gap-3 items-center p-4 rounded-xl bg-[#ffffff] border border-[#e7e5e4] shadow-lg">
        {/* Buscador */}
        <input
          value={buscar}
          onChange={(e) => setBuscar(e.target.value)}
          placeholder="Buscar..."
          // Input ajustado para la estética oscura
          className="px-3 py-2 text-sm rounded-lg border border-[#e7e5e4] bg-[#fef2f2] text-stone-800 min-w-[250px] placeholder-stone-500 focus:ring-2 focus:ring-[#c62828] outline-none"
        />
        {buscar && (
          <button
            onClick={() => setBuscar("")}
            // Botón Limpiar ajustado
            className="px-3 py-2 text-sm rounded-lg border border-[#e7e5e4] bg-[#fef2f2] hover:bg-[#e7e5e4] text-stone-600 transition"
          >
            Limpiar
          </button>
        )}

        {/* Select filtros - Ajustados para la estética oscura */}
        <select
          value={marcaFiltro}
          onChange={(e) => setMarcaFiltro(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[#e7e5e4] bg-[#fef2f2] text-stone-600 text-sm focus:ring-2 focus:ring-[#c62828] outline-none"
        >
          <option value="">Todas las marcas</option>
          {marcas.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={modeloFiltro}
          onChange={(e) => setModeloFiltro(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[#e7e5e4] bg-[#fef2f2] text-stone-600 text-sm focus:ring-2 focus:ring-[#c62828] outline-none"
        >
          <option value="">Todos los modelos</option>
          {modelos.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={categoriaFiltro}
          onChange={(e) => setCategoriaFiltro(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[#e7e5e4] bg-[#fef2f2] text-stone-600 text-sm focus:ring-2 focus:ring-[#c62828] outline-none"
        >
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={vehiculoFiltro}
          onChange={(e) => setVehiculoFiltro(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[#e7e5e4] bg-[#fef2f2] text-stone-600 text-sm focus:ring-2 focus:ring-[#c62828] outline-none"
        >
          <option value="">Todos los vehículos</option>
          {vehiculos.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </div>

      {/* Tabla con scroll */}
      <div className="rounded-xl border border-[#e7e5e4] overflow-hidden bg-[#ffffff] shadow-lg">
        <div className="max-h-[600px] overflow-y-auto">
          <table className="w-full text-sm">
            {/* Encabezado de la tabla */}
            <thead className="bg-[#e7e5e4] sticky top-0 z-10 text-stone-600">
              <tr>
                <th className="p-3 text-left">Código</th>
                <th className="p-3 text-left">Nombre</th>
                <th className="p-3 text-left">Descripción</th>
                <th className="p-3 text-left">Categoría</th>
                <th className="p-3 text-left">Vehículo</th>
                <th className="p-3 text-left">Marca</th>
                <th className="p-3 text-left">Modelo</th>
                
                <th className="p-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr
                  key={r._id}
                  // Fila ajustada
                  className="border-t border-[#e7e5e4] hover:bg-[#fef2f2] transition"
                >
                  <td className="p-3 font-medium text-white">{r.codigo}</td>
                  <td className="p-3 text-stone-600">{r.nombre}</td>
                  <td className="p-3 max-w-[280px] truncate text-stone-600" title={r.descripcion}>
                    {r.descripcion}
                  </td>
                  <td className="p-3 text-stone-600">{r.categoria}</td>
                  <td className="p-3 text-stone-600">{r.vehiculo}</td>
                  <td className="p-3 text-stone-600">{r.marca}</td>
                  <td className="p-3 text-stone-600">{r.modeloCompatible}</td>
                  
                  <td className="p-3">
                    <div className="flex gap-2 justify-end">
                      {/* Botón Ver (secundario) */}
                      <Link
                        className="px-3 py-1.5 rounded-lg bg-[#e7e5e4] hover:bg-[#e7e5e4] text-stone-600 text-xs font-medium transition"
                        href={`/repuestos/${r._id}`}
                      >
                        Ver
                      </Link>
                      {/* Botón Editar (teal/acento) */}
                      <Link
                        className="px-3 py-1.5 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white text-xs font-medium transition"
                        href={`/repuestos/${r.codigo}/editar`}
                      >
                        Editar
                      </Link>
                      {/* Botón Eliminar (Rojo ajustado) */}
                      <button
                        onClick={() => eliminarRepuesto({ id: r._id })}
                        className="px-3 py-1.5 rounded-lg bg-red-700/70 hover:bg-red-600/80 text-white text-xs font-medium transition"
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-4">
                    <EmptyState
                      title="No se encontraron repuestos"
                      description="Ajusta los filtros o crea un repuesto para comenzar."
                    />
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