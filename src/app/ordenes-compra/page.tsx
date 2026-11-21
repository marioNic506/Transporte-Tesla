// src/app/(panel)/ordenes-compra/page.tsx
'use client';
import Link from "next/link";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";

// 🔑 Formato moneda argentino
const moneyFmt = (moneda: string) =>
  new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency: moneda || "BOB",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function OCList() {
  const list = useQuery(api.ordenesCompra.listarConNombres, {}) ?? [];
  const cambiarEstado = useMutation(api.ordenesCompra.cambiarEstado);

  return (
    // Fondo principal: Usamos el color oscuro `#faf9f7`
    <div className="min-h-screen bg-[#faf9f7] text-stone-800 p-6 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Órdenes de compra</h1>
        {/* Botón Nueva OC - Mantenemos el color de acento teal */}
        <Link
          href="/ordenes-compra/nueva"
          className="px-4 py-2 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white font-semibold shadow-md transition"
        >
          Nueva Orden de Compra
        </Link>
      </div>

      {/* Contenedor de la tabla - Usamos el color de caja/fondo secundario: `#ffffff` */}
      <div className="bg-[#ffffff] border border-[#e7e5e4] rounded-xl overflow-hidden shadow-lg">
        <table className="w-full text-sm">
          {/* Encabezado de la tabla */}
          <thead className="bg-[#e7e5e4] text-stone-600">
            <tr>
              <th className="p-3 text-left">N°</th>
              <th className="p-3 text-left">Proveedor</th>
              <th className="p-3 text-left">Depósito</th>
              <th className="p-3 text-left">Fecha</th>
              <th className="p-3 text-left">Estado</th>
              <th className="p-3 text-right">Total</th>
              <th className="p-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {list.map((po: any) => (
              <tr
                key={po._id}
                // Fila y hover ajustados
                className="border-t border-[#e7e5e4] hover:bg-[#fef2f2] transition"
              >
                <td className="p-3 text-white font-medium">{po.numeroOrden}</td>
                <td className="p-3">{po.proveedorNombre}</td>
                <td className="p-3">{po.depositoNombre}</td>
                <td className="p-3 text-stone-600">
                  {new Date(po.fechaOrden).toLocaleDateString("es-BO")}
                </td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                    po.estado === "APROBADA" 
                    ? 'bg-green-600/20 text-green-400' 
                    : po.estado === "BORRADOR" 
                      ? 'bg-gray-600/20 text-stone-600'
                      : 'bg-yellow-600/20 text-yellow-400'
                  }`}>
                    {po.estado}
                  </span>
                </td>
                <td className="p-3 text-right font-semibold text-[#c62828]">
                  {moneyFmt(po.moneda).format(po.totalGeneral)}
                </td>
                <td className="p-3">
                  <div className="flex gap-2 justify-end">
                    {/* Botón Ver */}
                    <Link
                      className="px-3 py-1.5 rounded-lg bg-[#e7e5e4] hover:bg-[#e7e5e4] text-stone-600 text-xs font-medium transition"
                      href={`/ordenes-compra/${po._id}`}
                    >
                      Ver
                    </Link>
                    
                    {/* Botón Aprobar */}
                    {(po.estado === "BORRADOR" ||
                      po.estado === "PENDIENTE_APROBACION") && (
                      <button
                        onClick={() =>
                          cambiarEstado({ id: po._id, estado: "APROBADA" })
                        }
                        className="px-3 py-1.5 rounded-lg bg-green-700 hover:bg-green-600 text-white text-xs font-medium transition"
                      >
                        Aprobar
                      </button>
                    )}
                    
                    {/* Botón Enviar */}
                    {po.estado === "APROBADA" && (
                      <button
                        onClick={() =>
                          cambiarEstado({ id: po._id, estado: "ENVIADA" })
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white text-xs font-medium transition"
                      >
                        Enviar
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={7} className="p-4 text-center text-stone-600">
                  No hay órdenes.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}