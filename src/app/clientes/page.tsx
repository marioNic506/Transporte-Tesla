"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Search, UserPlus } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

export default function ListaDeClientes() {
  const [busqueda, setBusqueda] = useState("");
  const clientesQuery = useQuery(api.clientes.listar, { busqueda });
  const clientes = clientesQuery ?? [];

  if (clientesQuery === undefined) {
    return <main className="space-y-4 p-3 sm:p-6"><Skeleton className="h-10 w-48" /><Skeleton className="h-72 rounded-2xl" /></main>;
  }

  return (
    <div className="min-h-screen bg-[#faf9f7] p-6 space-y-8 transition-colors duration-300">
      {/* Header */}
      <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#292524]">Clientes</h1>
          <p className="text-[#78716c] text-sm">
            Listado general y acceso al detalle de cada cliente.
          </p>
        </div>

        {/* Botón Nuevo cliente */}
        <Link
          href="/clientes/nuevo"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] text-white font-semibold transition-colors shadow-sm"
        >
          <UserPlus size={18} />
          Nuevo Cliente
        </Link>
      </header>

      {/* Barra de búsqueda */}
      <div className="relative w-full md:max-w-md">
        <Search className="absolute left-3 top-2.5 text-[#78716c]" size={20} />
        <input
          type="text"
          placeholder="Buscar por nombre, correo o empresa…"
          className="pl-10 pr-4 py-2 border border-[#d6d3d1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#c62828] bg-[#ffffff] text-stone-800 w-full shadow-sm placeholder:text-stone-600"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      {/* Tabla de clientes */}
      <div className="bg-[#ffffff] rounded-2xl shadow-md border border-[#e7e5e4] overflow-hidden">
        {clientes.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f5f5f4] text-[#78716c] text-sm">
                  <th className="p-3 font-medium">Nombre</th>
                  <th className="p-3 font-medium">Correo</th>
                  <th className="p-3 font-medium">Empresa</th>
                  <th className="p-3 font-medium">Teléfono</th>
                  <th className="p-3 font-medium">Notas</th>
                  <th className="p-3 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((c) => (
                  <tr
                    key={c._id}
                    className="border-t border-[#e7e5e4] hover:bg-[#fef2f2] transition"
                  >
                    <td className="p-3 text-[#44403c] font-medium">
                      {c.nombre}
                    </td>
                    <td className="p-3 text-[#44403c]">{c.correo}</td>
                    <td className="p-3 text-[#44403c]">{c.empresa || "—"}</td>
                    <td className="p-3 text-[#44403c]">{c.telefono || "—"}</td>
                    <td className="p-3 text-[#44403c] max-w-xs truncate">
                      {c.notas || ""}
                    </td>
                    <td className="p-3">
                      <Link
                        href={`/clientes/${c._id}`}
                        className="text-[#c62828] font-semibold hover:underline"
                      >
                        Abrir
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No se encontraron clientes"
            description="Prueba con otros términos de búsqueda o registra un cliente nuevo."
          />
        )}
      </div>
    </div>
  );
}
