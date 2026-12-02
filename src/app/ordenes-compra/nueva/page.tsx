'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { Id } from '../../../../convex/_generated/dataModel';

type ItemRow = {
  repuestoId?: Id<"repuestos"> | "";
  descripcion: string;
  cantidad: number;
  precio: number;
};

export default function NuevaOC() {
  const router = useRouter();
  const crear = useMutation(api.ordenesCompra.crear);

  // Datos para selects
  const proveedores = useQuery(api.proveedores.listar, { ordenarPor: "nombre", orden: "asc" }) ?? [];
  const depositos   = useQuery(api.depositos.listar, {}) ?? [];
  const repuestos   = useQuery(api.repuestos.listar, {}) ?? [];

  // Header
  const [h, setH] = useState({
    proveedorId: "" as Id<"proveedores"> | "",
    fechaOrden: new Date().toISOString(),
    fechaEsperada: "",
    depositoEntregaId: "" as Id<"depositos"> | "",
    moneda: "BOB" as "BOB" | "ARS" | "USD",
    tipoCambio: 1,
    condicionesPago: "",
    notas: "",
  });

  // Ajuste automático del tipo de cambio
  useEffect(() => {
    if (h.moneda === "BOB" || h.moneda === "ARS") {
      setH(s => ({ ...s, tipoCambio: 1 }));
    } else if (h.moneda === "USD") {
      setH(s => ({ ...s, tipoCambio: 6.96 }));
    }
  }, [h.moneda]);

  // Items
  const [items, setItems] = useState<ItemRow[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Formateador de moneda (para totales)
  const moneyFmt = (n: number, moneda: string) =>
    new Intl.NumberFormat("es-BO", {
      style: "currency",
      currency: moneda || "BOB",
      minimumFractionDigits: 2,
    }).format(n ?? 0);

  // Quick add de fila
  const addRow = () =>
    setItems(a => [...a, { repuestoId: "", descripcion: "", cantidad: 1, precio: 0 }]);

  const removeRow = (i: number) =>
    setItems(a => a.filter((_, ix) => ix !== i));

  const updateRow = (i: number, patch: Partial<ItemRow>) =>
    setItems(a => a.map((row, ix) => (ix === i ? { ...row, ...patch } : row)));

  // Totales preview
  const preview = useMemo(() => {
    const subtotal = items.reduce((acc, it) => acc + (it.cantidad || 0) * (it.precio || 0), 0);
    
    return {
      subtotal,
      
      totalGeneral: subtotal
    };
  }, [items]);

  async function submit() {
    setErr(null);
    if (!h.proveedorId) return setErr("Seleccioná un proveedor.");
    if (!h.depositoEntregaId) return setErr("Seleccioná el depósito de entrega.");
    if (items.length === 0) return setErr("Agregá al menos un ítem.");

    try {
      setSaving(true);
      await crear({
        proveedorId: h.proveedorId,
        fechaOrden: h.fechaOrden,
        fechaEsperada: h.fechaEsperada || undefined,
        depositoEntregaId: h.depositoEntregaId,
        moneda: h.moneda,
        tipoCambio: Number(h.tipoCambio) || 1,
        condicionesPago: h.condicionesPago || undefined,
        notas: h.notas || undefined,
        items: items.map((it) => ({
          repuestoId: it.repuestoId as Id<"repuestos">,
          descripcion: it.descripcion || (repuestos.find(r => String(r._id) === String(it.repuestoId))?.nombre ?? ""),
          unidadMedida: "un",
          cantidadPedida: Number(it.cantidad) || 0,
          precioUnitario: Number(it.precio) || 0,
          descuentoPorc: 0,
          
          depositoId: h.depositoEntregaId as Id<"depositos">,
        })),
      });

      router.push("/ordenes-compra");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "No se pudo guardar la OC");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#faf9f7] text-[#292524] p-6 space-y-6">
      <h1 className="text-2xl font-bold">Nueva orden de compra</h1>

      {err && <div className="rounded border border-red-600 bg-red-900/30 text-red-200 px-3 py-2">{err}</div>}

      {/* Encabezado */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {/* Proveedor */}
        <div>
          <label className="block text-sm text-[#78716c] mb-1">Proveedor</label>
          <select
            className="w-full bg-[#ffffff] border border-[#d6d3d1] rounded p-2 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            value={h.proveedorId ?? ""}
            onChange={(e) => setH(s => ({ ...s, proveedorId: e.target.value as Id<"proveedores"> | "" }))}
          >
            <option value="">Seleccionar un proveedor</option>
            {proveedores.map((p) => (
              <option key={p._id} value={p._id}>{p.nombre} {p.cuit ? `— NIT ${p.cuit}` : ""}</option>
            ))}
          </select>
        </div>

        {/* Depósito destino */}
        <div>
          <label className="block text-sm text-[#78716c] mb-1">Depósito de entrega</label>
          <select
            className="w-full bg-[#ffffff] border border-[#d6d3d1] rounded p-2 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            value={h.depositoEntregaId ?? ""}
            onChange={(e) => setH(s => ({ ...s, depositoEntregaId: e.target.value as Id<"depositos"> | "" }))}
          >
            <option value="">Seleccionar depósito</option>
            {depositos.map((d) => (
              <option key={d._id} value={d._id}>{d.nombre}</option>
            ))}
          </select>
        </div>

        {/* Fecha orden (solo lectura) */}
        <div>
          <label className="block text-sm text-[#78716c] mb-1">Fecha de orden</label>
          <input
            className="w-full bg-[#ffffff] border border-[#d6d3d1] rounded p-2"
            value={new Date(h.fechaOrden).toLocaleString("es-BO")}
            readOnly
          />
        </div>

        {/* Fecha esperada */}
        <div>
          <label className="block text-sm text-[#78716c] mb-1">Fecha esperada</label>
          <input
            type="date"
            className="w-full bg-[#ffffff] border border-[#d6d3d1] rounded p-2 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            placeholder="Fecha prevista de entrega"
            onChange={(e) => {
              const d = e.target.value ? new Date(e.target.value) : null;
              setH(s => ({ ...s, fechaEsperada: d ? d.toISOString() : "" }));
            }}
          />
        </div>

        {/* Moneda / Tipo de cambio */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-sm text-[#78716c] mb-1">Moneda</label>
            <select
              className="w-full bg-[#ffffff] border border-[#d6d3d1] rounded p-2 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
              value={h.moneda}
              onChange={(e) => setH(s => ({ ...s, moneda: e.target.value as "BOB" | "ARS" | "USD" }))}
            >
              <option value="BOB">BOB (bolivianos)</option>
              <option value="ARS">ARS (histórico)</option>
              <option value="USD">USD (dólar)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-[#78716c] mb-1">Tipo de cambio</label>
            {h.moneda !== "USD" ? (
              <input
                type="text"
                className="w-full bg-[#ffffff] border border-[#d6d3d1] rounded p-2 text-center text-[#78716c]"
                value="-"
                disabled
              />
            ) : (
              <input
                type="number"
                step="0.0001"
                className="w-full bg-[#ffffff] border border-[#d6d3d1] rounded p-2 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
                placeholder="Ej.: 6.96"
                value={h.tipoCambio}
                onChange={(e) => setH(s => ({ ...s, tipoCambio: Number(e.target.value) || 1 }))}
              />
            )}
          </div>
        </div>

        {/* Condiciones de pago */}
        <div>
          <label className="block text-sm text-[#78716c] mb-1">Condiciones de pago</label>
          <input
            className="w-full bg-[#ffffff] border border-[#d6d3d1] rounded p-2 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            placeholder="Ej: 30 días FF / Contado / Transferencia"
            value={h.condicionesPago}
            onChange={(e) => setH(s => ({ ...s, condicionesPago: e.target.value }))}
          />
        </div>

        <div className="lg:col-span-3">
          <label className="block text-sm text-[#78716c] mb-1">Notas</label>
          <textarea
            rows={3}
            className="w-full bg-[#ffffff] border border-[#d6d3d1] rounded p-2 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            placeholder="Observaciones / instrucciones de entrega…"
            value={h.notas}
            onChange={(e) => setH(s => ({ ...s, notas: e.target.value }))}
          />
        </div>
      </div>

      {/* Items */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">Ítems</h2>
          <button
            className="px-3 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-100"
            onClick={addRow}
          >
            Agregar ítem
          </button>
        </div>

        <div className="rounded border border-neutral-800 overflow-hidden bg-[#0c0c0c]">
          <table className="w-full text-sm">
            <thead className="bg-neutral-900 text-neutral-100">
              <tr>
                <th className="p-2 text-left">Repuesto</th>
                <th className="p-2 text-left">Descripción</th>
                <th className="p-2 text-right">Cant.</th>
                <th className="p-2 text-right">P.Unit</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody className="text-neutral-200">
              {items.map((it, i) => (
                <tr key={i} className="border-t border-neutral-800">
                  <td className="p-2">
                    <select
                      className="w-full bg-neutral-900 border border-neutral-800 rounded p-1"
                      value={String(it.repuestoId ?? "")}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateRow(i, { repuestoId: val as Id<"repuestos"> | "" });
                        const r = repuestos.find(r => String(r._id) === String(val));
                        if (r && !it.descripcion) {
                          updateRow(i, { descripcion: r.nombre, precio: r.precioUnitario ?? 0 });
                        }
                      }}
                    >
                      <option value="">Elegí un repuesto…</option>
                      {repuestos.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.codigo ? `${r.codigo} — ` : ""}{r.nombre}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-2">
                    <input
                      className="w-full bg-neutral-900 border border-neutral-800 rounded p-1"
                      placeholder="Descripción visible en la OC"
                      value={it.descripcion}
                      onChange={(e) => updateRow(i, { descripcion: e.target.value })}
                    />
                  </td>
                  <td className="p-2 text-right">
                    <input
                      type="number"
                      className="w-24 bg-neutral-900 border border-neutral-800 rounded p-1 text-right"
                      placeholder="0"
                      value={it.cantidad}
                      onChange={(e) => updateRow(i, { cantidad: Number(e.target.value) || 0 })}
                    />
                  </td>
                  <td className="p-2 text-right">
                    <input
                      type="number"
                      step="0.01"
                      className="w-28 bg-neutral-900 border border-neutral-800 rounded p-1 text-right"
                      placeholder="0.00"
                      value={it.precio}
                      onChange={(e) => updateRow(i, { precio: Number(e.target.value) || 0 })}
                    />
                  </td>
                  <td className="p-2 text-right">
                    <button
                      className="px-2 py-1 bg-red-600/80 hover:bg-red-600 rounded text-white"
                      onClick={() => removeRow(i)}
                    >
                      Del
                    </button>
                  </td>
                </tr>
              ))}

              {items.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-neutral-400">
                    Agregá al menos un ítem.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Totales */}
        <div className="flex justify-end text-sm text-neutral-200">
          <div className="w-full sm:w-80">
            <div className="flex justify-between py-1">
              <span>Subtotal</span>
              <span>{moneyFmt(preview.subtotal, h.moneda)}</span>
            </div>
            
            <div className="flex justify-between border-t border-neutral-800 mt-1 pt-2 font-semibold">
              <span>Total</span>
              <span>{moneyFmt(preview.totalGeneral, h.moneda)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Botonera */}
      <div className="flex gap-2">
        <button
          onClick={submit}
          disabled={saving}
          className="px-4 py-2 rounded bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white"
        >
          {saving ? 'Guardando…' : 'Guardar Orden de Compra'}
        </button>
        <button
          onClick={() => window.history.back()}
          className="px-4 py-2 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
