"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Search, UserPlus, Eye } from "lucide-react";
import { ExportCsvButton } from "@/components/ExportCsvButton";

function nombreCanalRegistro(canal?: string) {
  switch (canal) {
    case "pagina":
      return "Página web";
    case "vendedor":
      return "Vendedor";
    case "administracion":
      return "Administración";
    default:
      return "Sin dato";
  }
}

export default function ClientesVentasPage() {
  const [busqueda, setBusqueda] = useState("");
  const clientes = useQuery(api.clientes_ventas.listar, { busqueda }) ?? [];

  return (
    <div className="min-h-screen bg-[#f8fafa] dark:bg-[#faf9f7] p-6 space-y-8 transition-colors">
      {/* 🔹 Encabezado */}
      <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Pasajeros</h1>
          <p className="text-stone-500 text-sm">
            Registro de pasajeros y sus datos de contacto en Bolivia.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ExportCsvButton
            filename={`pasajeros-${new Date().toISOString().slice(0, 10)}.csv`}
            headers={["Nombre para boleto", "Nombre completo", "CI / NIT", "Celular", "Correo", "Fecha de registro", "Canal de registro", "Estado"]}
            rows={clientes.map((cliente) => [
              cliente.alias?.trim() || cliente.razonSocial,
              cliente.razonSocial,
              cliente.cuit,
              cliente.telefono,
              cliente.email,
              new Date(cliente.creadoEn).toLocaleString("es-BO"),
              nombreCanalRegistro(cliente.canalRegistro),
              cliente.estado,
            ])}
          />
          <Link
            href="/clientes-ventas/nuevo"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#c62828] hover:bg-[#a61f1f] text-white font-semibold shadow-sm"
          >
            <UserPlus size={18} /> Registrar pasajero
          </Link>
        </div>
      </header>

      {/* 🔹 Buscador */}
      <div className="relative w-full md:max-w-md">
        <Search className="absolute left-3 top-2.5 text-stone-400" size={20} />
        <input
          type="text"
          placeholder="Buscar por nombre, CI/NIT o celular…"
          className="pl-10 pr-4 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600 bg-white text-stone-700 w-full shadow-sm placeholder:text-stone-500"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      {/* 🔹 Tabla de resultados */}
      <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
        {clientes.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-100 text-stone-600 text-sm">
                  <th className="p-3 font-medium">Nombre para boleto</th>
                  <th className="p-3 font-medium">Nombre completo</th>
                  <th className="p-3 font-medium">CI / NIT</th>
                  <th className="p-3 font-medium">Celular</th>
                  <th className="p-3 font-medium">Correo</th>
                  <th className="p-3 font-medium">Fecha de registro</th>
                  <th className="p-3 font-medium">Canal de registro</th>
                  <th className="p-3 font-medium">Estado</th>
                  <th className="p-3 font-medium text-center">Acciones</th>
                </tr>
              </thead>

              <tbody>
                {clientes.map((c) => (
                  <tr
                    key={c._id}
                    className="border-t border-stone-200 hover:bg-red-50 transition"
                  >
                    <td className="p-3 text-stone-900 font-medium">
                      {c.alias && c.alias.trim() !== ""
                        ? c.alias
                        : c.razonSocial}
                    </td>
                    <td className="p-3 text-stone-700">{c.razonSocial}</td>
                    <td className="p-3 text-stone-700">{c.cuit}</td>
                    <td className="p-3 text-stone-700">{c.telefono || "—"}</td>
                    <td className="p-3 text-stone-700">{c.email || "—"}</td>
                    <td className="whitespace-nowrap p-3 text-stone-700">
                      {new Date(c.creadoEn).toLocaleString("es-BO")}
                    </td>
                    <td className="p-3 text-stone-700">
                      {nombreCanalRegistro(c.canalRegistro)}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-3 py-1 text-xs rounded-full font-semibold ${
                          c.estado === "ACTIVO"
                            ? "bg-green-100 text-green-800 dark:bg-green-800/30 dark:text-green-300"
                            : "bg-red-100 text-red-800 dark:bg-red-800/30 dark:text-red-300"
                        }`}
                      >
                        {c.estado}
                      </span>
                    </td>

                    {/* 🔹 Botón Ver Detalle */}
                    <td className="p-3 text-center">
                      <Link
                        href={`/clientes-ventas/${c._id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#c62828] hover:bg-[#a61f1f] text-white text-xs font-medium transition"
                      >
                        <Eye size={14} /> Ver
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-6 text-center text-stone-500">
            No se encontraron pasajeros.
          </div>
        )}
      </div>
    </div>
  );
}
