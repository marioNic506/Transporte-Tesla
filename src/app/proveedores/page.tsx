// app/facturas/page.tsx
"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import Link from "next/link";

type OrdenarPor =
  | "nombre"
  | "contacto_principal"
  | "email"
  | "reputacion"
  | "estado"
  | "cuit";

export default function ProveedoresPage() {
  const [buscar, setBuscar] = useState("");
  const [soloActivos, setSoloActivos] = useState(false);
  const [ordenarPor, setOrdenarPor] = useState<OrdenarPor>("nombre");
  const [orden, setOrden] = useState<"asc" | "desc">("asc");

  const proveedores = useQuery(api.proveedores.listar, {
    buscar,
    soloActivos,
    ordenarPor,
    orden,
  });

  const activar = useMutation(api.proveedores.activar);
  const desactivar = useMutation(api.proveedores.desactivar);

  const toggleOrden = (campo: OrdenarPor) => {
    if (ordenarPor === campo) {
      setOrden((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setOrdenarPor(campo);
      setOrden("asc");
    }
  };

  const data = proveedores ?? [];

  return (
    // Fondo principal: Usamos el color oscuro `#faf9f7`
    <div className="min-h-screen bg-[#faf9f7] text-stone-800 p-6 space-y-6">
      
      {/* HEADER: Sin límites de ancho (se ajusta al p-6 del div padre) */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Proveedores</h1>
        <Link
          href="/proveedores/nuevo"
          className="px-4 py-2 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white font-semibold shadow-md transition"
        >
          + Nuevo proveedor
        </Link>
      </div>

      {/* Contenedor principal de la lista (ocupa el 100% del ancho disponible) */}
      <div className="overflow-hidden rounded-xl border border-[#e7e5e4] bg-[#ffffff] shadow-lg">
        
        {/* Barra de filtros */}
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-[#e7e5e4]">
          <input
            className="w-80 rounded-lg border border-[#e7e5e4] bg-[#fef2f2] px-3 py-2 text-sm text-stone-800 placeholder-stone-500 outline-none focus:ring-2 focus:ring-[#c62828]"
            placeholder="Buscar por nombre, contacto, email o NIT"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
          />

          <label className="inline-flex items-center gap-2 text-sm text-stone-600">
            <input
              type="checkbox"
              checked={soloActivos}
              onChange={(e) => setSoloActivos(e.target.checked)}
            />
            <span>Solo activos</span>
          </label>

          <div className="flex items-center gap-2 text-sm">
            <span className="text-stone-600">Ordenar:</span>
            {(["nombre", "contacto_principal", "email", "reputacion", "cuit"] as OrdenarPor[]).map(
              (campo) => (
                <button
                  key={campo}
                  onClick={() => toggleOrden(campo)}
                  className={`rounded-md px-2 py-1 transition ${
                    ordenarPor === campo
                      ? "bg-[#e7e5e4] text-stone-800"
                      : "text-stone-600 hover:bg-[#fef2f2] hover:text-stone-800"
                  }`}
                >
                  {campo === "contacto_principal"
                    ? "Contacto"
                    : campo === "cuit"
                      ? "NIT"
                      : campo[0].toUpperCase() + campo.slice(1)}{" "}
                  {ordenarPor === campo ? (orden === "asc" ? "▲" : "▼") : ""}
                </button>
              )
            )}
          </div>
        </div>
        
        {/* Tabla */}
        <div className="overflow-x-auto"> {/* Asegura que la tabla maneje el scroll si no cabe */}
          <table className="min-w-full divide-y divide-[#e7e5e4]">
            <thead className="bg-[#e7e5e4] text-stone-600">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium">Nombre</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Contacto</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Teléfono</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Email</th>
                <th className="px-4 py-3 text-left text-sm font-medium">NIT</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Código</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Estado</th>
                
                <th className="px-4 py-3 text-left text-sm font-medium">Reputación</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e7e5e4]">
              {data.map((p) => (
                <tr key={String(p._id)} className="hover:bg-[#fef2f2] transition">
                  <td className="px-4 py-2.5 font-medium text-white">{p.nombre}</td>
                  <td className="px-4 py-2.5">{p.contacto_principal}</td>
                  <td className="px-4 py-2.5 text-stone-600">{p.telefono}</td>
                  <td className="px-4 py-2.5 text-stone-600">{p.email}</td>
                  <td className="px-4 py-2.5 text-stone-600">{p.cuit ?? "-"}</td>
                  <td className="px-4 py-2.5 text-stone-600">{p.codigo ?? "-"}</td>

                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        p.activo
                          ? "bg-emerald-600/20 text-emerald-400"
                          : "bg-gray-600/20 text-stone-600"
                      }`}
                    >
                      {p.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-stone-600">
                    {p.reputacion ? `${p.reputacion}/5` : "-"}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2 justify-start">
                      {/* Botón Ver (teal/acento) */}
                      <Link
                        href={`/proveedores/${String(p._id)}`}
                        className="px-3 py-1.5 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white text-xs font-medium transition"
                      >
                        Ver
                      </Link>
                      {/* Botón Editar (teal/acento) */}
                      <Link
                        href={`/proveedores/${String(p._id)}/editar`}
                        className="px-3 py-1.5 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white text-xs font-medium transition"
                      >
                        Editar
                      </Link>
                      {p.activo ? (
                        // Botón Desactivar (Rojo ajustado)
                        <button
                          onClick={() => desactivar({ id: p._id })}
                          className="px-3 py-1.5 rounded-lg bg-red-700/70 hover:bg-red-600/80 text-white text-xs font-medium transition"
                        >
                          Desactivar
                        </button>
                      ) : (
                        // Botón Activar (teal/acento)
                        <button
                          onClick={() => activar({ id: p._id })}
                          className="px-3 py-1.5 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white text-xs font-medium transition"
                        >
                          Activar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-12 text-center text-sm text-stone-600"
                  >
                    Sin resultados.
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