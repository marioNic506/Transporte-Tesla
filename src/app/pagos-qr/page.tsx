"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  BusFront,
  CheckCircle2,
  Clock3,
  CreditCard,
  QrCode,
  Receipt,
  Ticket,
  TriangleAlert,
} from "lucide-react";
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
  const [paidReceiptNumber, setPaidReceiptNumber] = useState<string | null>(null);
  const [clientReceiptFlow, setClientReceiptFlow] = useState(false);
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

  useEffect(() => {
    if (!invoices) return;
    const params = new URLSearchParams(window.location.search);
    const invoiceId = params.get("facturaId");
    const invoice = invoiceId
      ? invoices.find((item) => String(item._id) === invoiceId)
      : undefined;
    if (invoice) {
      setSelectedId(invoice._id);
      setClientReceiptFlow(params.get("origen") === "cliente");
    }
  }, [invoices]);

  async function simulatePayment() {
    if (!selectedInvoice) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await confirmarPago({ facturaId: selectedInvoice._id });
      setPaidReceiptNumber(result.numero);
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
    <div className="relative mx-auto max-w-6xl space-y-6 pb-10">
      <header className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-stone-950 via-red-950 to-[#9f1d1d] px-6 py-7 text-white shadow-xl sm:px-9 sm:py-9">
        <div
          aria-hidden="true"
          className="absolute -right-10 -top-20 h-72 w-72 rounded-full bg-red-300/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-orange-300/10 blur-3xl"
        />
        <div className="relative flex flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            {clientReceiptFlow && (
              <Link
                href="/cliente/reservas"
                className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-red-100 transition hover:text-white"
              >
                <Receipt size={16} aria-hidden="true" />
                Volver a mis reservas
              </Link>
            )}
            <div className="mb-5 flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/20 bg-white/10 shadow-inner">
                <BusFront size={25} aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-bold tracking-[0.2em]">TESLA</p>
                <p className="text-[0.65rem] font-semibold tracking-[0.22em] text-red-100">
                  TRANSPORTE · POTOSÍ
                </p>
              </div>
            </div>
            <p className="inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-amber-100/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-amber-100">
              <CreditCard size={14} aria-hidden="true" />
              Pago de pasajes · demostración
            </p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Completa tu compra
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-red-50/90 sm:text-base">
              Revisa el detalle de tus asientos y continúa con el paso de pago para terminar tu reserva.
            </p>
          </div>
          <div className="hidden rounded-2xl border border-white/15 bg-white/10 p-5 shadow-lg backdrop-blur-sm sm:block">
            <Ticket size={42} strokeWidth={1.4} aria-hidden="true" />
          </div>
        </div>
      </header>

      <nav
        aria-label="Progreso de compra"
        className="rounded-2xl border border-stone-200 bg-white px-4 py-5 shadow-sm sm:px-7"
      >
        <ol className="grid grid-cols-3 gap-2">
          <li className="flex items-center gap-2 text-emerald-800 sm:gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-100">
              <CheckCircle2 size={19} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-700 sm:text-xs">
                Paso 1
              </span>
              <span className="text-xs font-semibold sm:text-sm">Reserva</span>
            </span>
          </li>
          <li
            aria-current={paidReceiptNumber ? undefined : "step"}
            className={`flex items-center gap-2 sm:gap-3 ${
              paidReceiptNumber ? "text-emerald-800" : "text-[#a51f25]"
            }`}
          >
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                paidReceiptNumber ? "bg-emerald-100" : "bg-red-100"
              }`}
            >
              {paidReceiptNumber ? (
                <CheckCircle2 size={19} aria-hidden="true" />
              ) : (
                <CreditCard size={18} aria-hidden="true" />
              )}
            </span>
            <span>
              <span className="block text-[10px] font-bold uppercase tracking-wider sm:text-xs">
                Paso 2
              </span>
              <span className="text-xs font-semibold sm:text-sm">Pago</span>
            </span>
          </li>
          <li
            className={`flex items-center gap-2 sm:gap-3 ${
              paidReceiptNumber ? "text-emerald-800" : "text-stone-400"
            }`}
          >
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                paidReceiptNumber ? "bg-emerald-100" : "bg-stone-100"
              }`}
            >
              {paidReceiptNumber ? (
                <CheckCircle2 size={19} aria-hidden="true" />
              ) : (
                <Receipt size={18} aria-hidden="true" />
              )}
            </span>
            <span>
              <span className="block text-[10px] font-bold uppercase tracking-wider sm:text-xs">
                Paso 3
              </span>
              <span className="text-xs font-semibold sm:text-sm">Comprobante</span>
            </span>
          </li>
        </ol>
      </nav>

      <div className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-4 text-amber-950 shadow-sm sm:px-5">
        <TriangleAlert className="mt-0.5 shrink-0 text-amber-700" size={20} aria-hidden="true" />
        <div>
          <p className="text-sm font-bold">Modo de demostración: no se realizará un cobro real</p>
          <p className="mt-1 text-sm leading-5 text-amber-900">
            El código QR es ilustrativo. No lo escanees con tu banco ni ingreses datos financieros. Al confirmar, solo se actualizará el estado de prueba de la reserva.
          </p>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      {notice && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 shadow-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-700" size={21} aria-hidden="true" />
            <div>
              <p className="font-semibold">Demostración completada</p>
              <p className="mt-1 text-sm">{notice}</p>
            </div>
          </div>
          {clientReceiptFlow && paidReceiptNumber && (
            <Link
              href="/cliente/reservas"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900"
            >
              Ver mis pasajes
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          )}
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <header className="border-b border-stone-100 px-5 py-5 sm:px-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c62828]">
              Tus compras
            </p>
            <h2 className="mt-1 text-xl font-bold text-stone-900">
              Recibos pendientes
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Selecciona la reserva que quieres completar.
            </p>
          </header>

          <div className="space-y-3 p-4 sm:p-5">
            {invoices === undefined ? (
              <div role="status" className="space-y-3">
                <div className="h-24 animate-pulse rounded-xl bg-stone-100" />
                <div className="h-24 animate-pulse rounded-xl bg-stone-100" />
                <p className="sr-only">Cargando recibos pendientes…</p>
              </div>
            ) : invoices.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 px-5 py-8 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-stone-500 shadow-sm">
                  <Receipt size={23} aria-hidden="true" />
                </span>
                <p className="mt-3 font-semibold text-stone-800">
                  No hay pagos pendientes
                </p>
                <p className="mt-1 text-sm leading-5 text-stone-600">
                  Cuando reserves un pasaje pendiente, aparecerá aquí.
                </p>
                {clientReceiptFlow && (
                  <Link
                    href="/cliente"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#a51f25] hover:underline"
                  >
                    Volver a las salidas
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                )}
              </div>
            ) : (
              invoices.map((invoice) => {
                const active = invoice._id === selectedId;
                return (
                  <button
                    key={invoice._id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedId(invoice._id);
                      setError("");
                      setNotice("");
                      setPaidReceiptNumber(null);
                    }}
                    className={`group w-full rounded-xl border p-4 text-left transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 ${
                      active
                        ? "border-red-300 bg-red-50/70 ring-2 ring-red-100"
                        : "border-stone-200 bg-white hover:-translate-y-0.5 hover:border-red-200 hover:shadow-md"
                    }`}
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
                          Recibo {invoice.numero}
                        </span>
                        <span className="mt-1 block truncate font-semibold text-stone-900">
                          {invoice.clienteNombre}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                          active
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        Pendiente
                      </span>
                    </span>
                    <span className="mt-4 flex items-end justify-between border-t border-stone-200/70 pt-3">
                      <span className="text-xs text-stone-600">
                        {invoice.items.length} pasaje(s)
                      </span>
                      <span className="text-lg font-bold tabular-nums text-stone-900">
                        {formatCurrency(invoice.total)}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          {selectedInvoice ? (
            <div className="grid md:grid-cols-[1fr_0.88fr]">
              <div className="p-5 sm:p-7">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c62828]">
                      Resumen de compra
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-stone-900">
                      Tus pasajes
                    </h2>
                  </div>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-50 text-[#c62828]">
                    <Ticket size={22} aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-5 rounded-xl bg-stone-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                    Número de recibo
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-stone-900">
                    {selectedInvoice.numero}
                  </p>
                  <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-amber-800">
                    <Clock3 size={15} aria-hidden="true" />
                    Pendiente de pago
                  </p>
                </div>

                <div className="mt-5">
                  <h3 className="text-sm font-bold text-stone-800">
                    Detalle por asiento
                  </h3>
                  <ul className="mt-3 divide-y divide-stone-100">
                    {selectedInvoice.items.map((item, index) => (
                      <li
                        key={`${selectedInvoice._id}-${index}`}
                        className="flex gap-3 py-3"
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-stone-200 bg-white text-xs font-bold text-stone-700">
                          {item.asiento ?? index + 1}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-stone-900">
                            Asiento {item.asiento ?? index + 1}
                          </span>
                          <span className="mt-0.5 block text-xs leading-5 text-stone-600">
                            {item.descripcion}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 flex items-end justify-between border-t border-stone-200 pt-4">
                  <span className="text-sm font-medium text-stone-600">
                    Total de la reserva
                  </span>
                  <span className="text-2xl font-bold tabular-nums text-stone-950">
                    {formatCurrency(selectedInvoice.total)}
                  </span>
                </div>
              </div>

              <div className="border-t border-stone-200 bg-gradient-to-b from-stone-50 to-white p-5 sm:p-7 md:border-l md:border-t-0">
                <div className="text-center">
                  <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-red-100 text-[#a51f25]">
                    <QrCode size={22} aria-hidden="true" />
                  </span>
                  <h2 className="mt-3 text-lg font-bold text-stone-900">
                    Código QR de prueba
                  </h2>
                  <p className="mt-1 text-sm leading-5 text-stone-600">
                    Identifica esta demostración; no es un QR bancario.
                  </p>
                </div>

                <div className="mx-auto mt-5 grid w-fit place-items-center rounded-2xl border border-stone-200 bg-white p-3 shadow-[0_12px_35px_-18px_rgba(28,25,23,0.35)]">
                  <QRCodeSVG
                    value={qrValue}
                    size={200}
                    level="M"
                    includeMargin
                    aria-label={`QR de demostración para el recibo ${selectedInvoice.numero}`}
                  />
                </div>
                <p className="mt-3 text-center font-mono text-xs font-semibold tracking-wide text-stone-500">
                  {selectedInvoice.numero}
                </p>

                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-left">
                  <p className="flex items-center gap-2 text-xs font-bold text-amber-900">
                    <TriangleAlert size={15} aria-hidden="true" />
                    No escanear con la app del banco
                  </p>
                  <p className="mt-1 text-xs leading-5 text-amber-900/90">
                    Para probar el flujo, usa el botón de confirmación. No se realizará ningún cobro.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void simulatePayment()}
                  disabled={saving}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c62828] to-[#a51f25] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-950/15 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  <CheckCircle2 size={18} aria-hidden="true" />
                  {saving ? "Procesando demostración…" : "Confirmar pago de prueba"}
                </button>
                <p className="mt-3 text-center text-[11px] leading-4 text-stone-500">
                  Al confirmar, el recibo se marcará como pagado en modo demostración.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid min-h-96 place-items-center px-6 py-12 text-center">
              <div className="max-w-sm">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-red-50 text-[#c62828]">
                  <QrCode size={31} aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-xl font-bold text-stone-900">
                  {invoices === undefined
                    ? "Preparando tu pago"
                    : invoices.length === 0
                      ? "No hay una compra por pagar"
                      : "Selecciona una reserva"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-stone-600">
                  {invoices === undefined
                    ? "Estamos cargando los recibos pendientes de tu cuenta."
                    : invoices.length === 0
                      ? "Cuando tengas una reserva pendiente, el resumen y las opciones de pago aparecerán aquí."
                      : "Elige un recibo de la lista para revisar los asientos y ver el QR de demostración."}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      <footer className="rounded-2xl border border-stone-200 bg-white px-5 py-4 text-xs leading-5 text-stone-500 shadow-sm">
        Este flujo es una demostración y no procesa dinero. El recibo generado es un comprobante interno de pasaje; no es factura fiscal ni comprobante bancario.
      </footer>
    </div>
  );
}
