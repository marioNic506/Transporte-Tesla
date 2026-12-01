"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function FacturaDetallePage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const factura = useQuery(api.facturas_ventas.obtenerConCliente, {
    id: id as Id<"facturas_ventas">,
  });

  if (!factura)
    return (
      <div className="min-h-screen bg-[#faf9f7] flex items-center justify-center text-stone-600">
        Cargando factura...
      </div>
    );

  const fmt = (n: number) =>
    new Intl.NumberFormat("es-BO", {
      style: "currency",
      currency: "BOB",
      minimumFractionDigits: 2,
    }).format(n);

  return (
    <div className="min-h-screen bg-[#faf9f7] text-[#292524] p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Detalle de venta</h1>
          <p className="text-[#78716c] text-sm">
            Visualización del comprobante y sus servicios asociados.
          </p>
        </div>
        <Link
          href="/facturas-ventas"
          className="flex items-center gap-2 text-[#c62828] hover:text-[#b91c1c]"
        >
          <ArrowLeft size={18} /> Volver
        </Link>
      </div>

      {/* Cabecera */}
      <div className="bg-[#ffffff] border border-[#e7e5e4] rounded-2xl p-6 shadow-lg max-w-4xl space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <h2 className="text-lg font-semibold text-stone-900 mb-2">Datos del pasajero</h2>
            <div className="text-sm space-y-1">
              <p>
                <span className="text-[#78716c]">Nombre:</span>{" "}
                {factura.clienteRazonSocial}
              </p>
              <p>
                <span className="text-[#78716c]">CI / NIT:</span>{" "}
                {factura.clienteCuit || "—"}
              </p>
              {factura.clienteAlias && (
                <p>
                  <span className="text-[#78716c]">Alias:</span>{" "}
                  {factura.clienteAlias}
                </p>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-stone-900 mb-2">Comprobante</h2>
            <div className="text-sm space-y-1">
              <p>
                <span className="text-[#78716c]">Tipo:</span>{" "}
                Comprobante interno Tesla
              </p>
              <p>
                <span className="text-[#78716c]">Número:</span> {factura.numero}
              </p>
              <p>
                <span className="text-[#78716c]">Fecha:</span>{" "}
                {new Date(factura.fecha).toLocaleDateString("es-BO")}
              </p>
              <p>
                <span className="text-[#78716c]">Hora:</span>{" "}
                {factura.hora ?? "—"}
              </p>
              <p>
                <span className="text-[#78716c]">Estado:</span>{" "}
                <EstadoPill estado={factura.estado} />
              </p>
            </div>
          </div>
        </div>

        {/* Ítems */}
        <div>
          <h2 className="text-lg font-semibold mt-6 mb-2 text-stone-900">Viajes registrados</h2>
          <div className="border border-[#e7e5e4] rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-[#faf9f7] text-[#78716c]">
                <tr>
                  <th className="p-2 text-left">Descripción</th>
                  <th className="p-2 text-center">Asiento</th>
                  <th className="p-2 text-right">Cantidad</th>
                  <th className="p-2 text-right">Precio unitario</th>
                  <th className="p-2 text-right">Importe</th>
                </tr>
              </thead>
              <tbody>
                {factura.items.map((i, idx: number) => (
                  <tr
                    key={idx}
                    className="border-t border-[#e7e5e4] hover:bg-[#fef2f2] transition"
                  >
                    <td className="p-2">{i.descripcion}</td>
                    <td className="p-2 text-center font-semibold">
                      {i.asiento ?? "—"}
                    </td>
                    <td className="p-2 text-right">{i.cantidad}</td>
                    <td className="p-2 text-right">{fmt(i.precioUnitario)}</td>
                    <td className="p-2 text-right">{fmt(i.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Totales */}
        <div className="bg-[#f5f5f4] rounded-xl border border-[#e7e5e4] p-4 space-y-1 text-sm">
          <div className="flex justify-between">
            <span>Importe registrado:</span>
            <span>{fmt(factura.subtotal)}</span>
          </div>
          <div className="flex justify-between text-stone-600">
            <span>IVA informado (13%):</span>
            <span>{fmt(factura.iva)}</span>
          </div>
          <div className="flex justify-between text-lg font-semibold text-stone-900 pt-1">
            <span>Total registrado:</span>
            <span>{fmt(factura.total)}</span>
          </div>
        </div>

        <p className="text-xs leading-5 text-stone-500">
          Este comprobante es un registro interno y no reemplaza una factura fiscal emitida mediante el SIAT.
        </p>

        {/* Botones de acción */}
        <div className="flex justify-end gap-3 pt-4">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 transition"
          >
            Volver
          </button>
          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white font-semibold"
          >
            Imprimir / Exportar PDF
          </button>
        </div>
      </div>
    </div>
  );
}

function EstadoPill({ estado }: { estado: string }) {
  const map: Record<string, string> = {
    EMITIDA: "bg-blue-50 text-blue-800",
    PAGADA: "bg-green-50 text-green-800",
    PAGADA_SIMULADA: "bg-violet-50 text-violet-800",
    VENCIDA: "bg-red-50 border border-red-200 text-red-800",
    PENDIENTE: "bg-amber-50 text-amber-900",
  };

  return (
    <span
      className={`px-2 py-0.5 text-xs font-semibold rounded-full ${map[estado] ?? ""}`}
    >
      {estado === "PAGADA_SIMULADA" ? "PAGADA (SIMULADA)" : estado}
    </span>
  );
}
