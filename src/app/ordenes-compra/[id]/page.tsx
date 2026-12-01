'use client';

import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { DownloadOcPdfButton } from "../../../components/DownloadOcPdfButton";
import type { Id } from "../../../../convex/_generated/dataModel";

// 🔑 Formato moneda argentino
const moneyFmt = (moneda: string) =>
  new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency: moneda || "BOB",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function OCDetail() {
  const { id } = useParams<{ id: Id<"ordenes_compra"> }>();
  const data = useQuery(api.ordenesCompra.obtenerConNombres, { id: id });

  if (!data)
    return (
      // Fondo principal: Usamos el color oscuro `#faf9f7`
      <div className="min-h-screen bg-[#faf9f7] text-[#292524] p-6 flex items-center justify-center">
        Cargando...
      </div>
    );
  const { oc, items } = data;

  const subTot = oc.subtotal;
  const descTot = oc.totalDescuento;
  const grand = oc.totalGeneral;

  return (
    // Fondo principal: Usamos el color oscuro `#faf9f7`
    <div className="min-h-screen bg-[#faf9f7] text-stone-800 p-6 space-y-6">
      {/* Encabezado de la vista */}
      <div className="flex items-center justify-between max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-[#292524]">Orden de compra</h1>
        {/* El componente DownloadOcPdfButton queda tal cual para no modificar la funcionalidad */}
        <DownloadOcPdfButton oc={oc} items={items} />
      </div>

      {/* Datos principales - Usamos el color de caja/fondo secundario: `#ffffff` */}
      <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-3 border border-[#e7e5e4] rounded-xl p-4 bg-[#ffffff] shadow-lg">
        <Info label="N° OC" value={oc.numeroOrden} />
        <Info label="Fecha" value={new Date(oc.fechaOrden).toLocaleDateString("es-BO")} />
        <Info label="Estado" value={oc.estado} />
        <Info label="Proveedor" value={oc.proveedorNombre} />
        <Info label="Depósito destino" value={oc.depositoNombre} />
        <Info
          label="Plazo de entrega"
          value={
            oc.fechaEsperada
              ? new Date(oc.fechaEsperada).toLocaleDateString("es-BO")
              : "—"
          }
        />
      </div>

      {/* Tabla de ítems - Usamos el color de caja/fondo secundario: `#ffffff` */}
      <div className="max-w-5xl mx-auto rounded-xl border border-[#e7e5e4] overflow-hidden bg-[#ffffff] shadow-lg">
        <table className="w-full text-sm">
          {/* Encabezado de la tabla ajustado */}
          <thead className="bg-[#e7e5e4] text-[#d2e6e9]">
            <tr>
              <th className="p-3 text-left">Cantidad</th>
              <th className="p-3 text-left">Descripción</th>
              <th className="p-3 text-right">Precio unitario</th>
              <th className="p-3 text-right">Importe</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const importe =
                it.cantidadPedida *
                it.precioUnitario *
                (1 - (it.descuentoPorc ?? 0) / 100);
              return (
                <tr 
                  key={String(it._id)} 
                  // Borde y hover ajustados a la nueva gama de colores
                  className="border-t border-[#e7e5e4] hover:bg-[#e7e5e4] transition"
                >
                  <td className="p-3">{it.cantidadPedida}</td>
                  {/* Color de texto para la descripción ajustado */}
                  <td className="p-3 text-stone-600">{it.descripcion}</td>
                  <td className="p-3 text-right">
                    {moneyFmt(oc.moneda).format(it.precioUnitario)}
                  </td>
                  <td className="p-3 text-right">
                    {moneyFmt(oc.moneda).format(importe)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          {/* Pie de tabla (tfoot) ajustado */}
          <tfoot className="bg-[#e7e5e4] text-[#d2e6e9]">
            <tr>
              <td colSpan={2} />
              <td className="p-3 text-right font-medium">Subtotal</td>
              <td className="p-3 text-right">{moneyFmt(oc.moneda).format(subTot)}</td>
            </tr>
            <tr>
              <td colSpan={2} />
              <td className="p-3 text-right font-medium">Descuento</td>
              <td className="p-3 text-right">
                {moneyFmt(oc.moneda).format(descTot)}
              </td>
            </tr>
            <tr>
              <td colSpan={2} />
              <td className="p-3 text-right font-semibold">Total</td>
              <td className="p-3 text-right font-semibold">
                {moneyFmt(oc.moneda).format(grand)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      {/* Color de etiqueta ajustado */}
      <div className="text-xs uppercase tracking-wide text-stone-600">{label}</div>
      <div className="text-sm text-[#292524]">{value}</div>
    </div>
  );
}