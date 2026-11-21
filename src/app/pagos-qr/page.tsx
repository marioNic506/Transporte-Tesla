"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { QRCodeSVG } from "qrcode.react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";

function formatCurrency(value: number) {
  return value.toLocaleString("es-BO", {
    style: "currency",
    currency: "BOB",
  });
}

export default function PagosQrPage() {
  const invoices = useQuery(api.pagos_simulados.listarPendientes, {});
  const confirmarPago = useMutation(api.pagos_simulados.confirmar);
  const [selectedId, setSelectedId] =
    useState<Id<"facturas_ventas"> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const selectedInvoice = invoices?.find(
    (invoice) => invoice._id === selectedId
  );
  const qrValue = selectedInvoice
    ? [
        "TESLA-POTOSI",
        "PAGO-SIMULADO",
        selectedInvoice.numero,
        selectedInvoice.total.toFixed(2),
        String(selectedInvoice._id),
      ].join("|")
    : "";

  async function simulatePayment() {
    if (!selectedInvoice) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await confirmarPago({ facturaId: selectedInvoice._id });
      setSelectedId(null);
      setNotice(
        `El recibo ${result.numero} quedó como PAGADA (SIMULADA). No se movió dinero.`
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message.replace(/^Uncaught Error:\s*/, "")
          : "No se pudo completar la simulación."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="rounded-2xl border border-stone-200 border-t-4 border-t-[#c62828] bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c62828]">
          Demostración · cliente y vendedor
        </p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">
          Generar QR de pago
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          El QR solo muestra una referencia ficticia. No se conecta a un banco,
          no inicia transferencias y no mueve dinero.
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {notice}
        </p>
      )}

      <section className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-stone-900">
          Recibos pendientes
        </h2>
        {invoices === undefined ? (
          <p className="mt-4 text-sm text-stone-600">Cargando recibos…</p>
        ) : invoices.length === 0 ? (
          <p className="mt-4 rounded-lg bg-stone-50 p-4 text-sm text-stone-600">
            No tienes recibos pendientes disponibles para generar un QR.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {invoices.map((invoice) => (
              <button
                key={invoice._id}
                type="button"
                aria-pressed={invoice._id === selectedId}
                onClick={() => {
                  setSelectedId(invoice._id);
                  setError("");
                  setNotice("");
                }}
                className={`rounded-lg border p-4 text-left transition ${
                  invoice._id === selectedId
                    ? "border-red-400 bg-red-50"
                    : "border-stone-200 hover:border-red-300"
                }`}
              >
                <span className="block font-semibold text-stone-900">
                  Recibo {invoice.numero}
                </span>
                <span className="mt-1 block text-sm text-stone-600">
                  {invoice.clienteNombre} · {invoice.estado}
                </span>
                <span className="mt-2 block font-semibold text-stone-800">
                  {formatCurrency(invoice.total)}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {selectedInvoice && (
        <section className="grid gap-6 rounded-xl border border-stone-200 bg-white p-6 shadow-sm md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="text-xl font-semibold text-stone-900">
              QR simulado · recibo {selectedInvoice.numero}
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              Total de demostración:{" "}
              <span className="font-semibold text-stone-900">
                {formatCurrency(selectedInvoice.total)}
              </span>
            </p>
            <ul className="mt-4 space-y-1 text-sm text-stone-700">
              {selectedInvoice.items.map((item, index) => (
                <li key={`${selectedInvoice._id}-${index}`}>
                  {item.descripcion}
                  {item.asiento ? ` · Asiento ${item.asiento}` : ""}
                </li>
              ))}
            </ul>
            <p className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              Escanear este QR no paga el recibo. Para probar el flujo de la
              aplicación, usa el botón de simulación.
            </p>
            <button
              type="button"
              onClick={() => void simulatePayment()}
              disabled={saving}
              className="mt-4 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Procesando simulación…" : "Simular pago (sin dinero real)"}
            </button>
          </div>
          <div className="justify-self-center rounded-xl border border-stone-200 bg-white p-4 text-center">
            <QRCodeSVG
              value={qrValue}
              size={220}
              level="M"
              includeMargin
              aria-label={`QR simulado para el recibo ${selectedInvoice.numero}`}
            />
            <p className="mt-2 text-xs font-bold tracking-wide text-red-700">
              SOLO DEMOSTRACIÓN
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
