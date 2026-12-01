"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Download,
  Eye,
  Printer,
  QrCode,
  Receipt,
  Ticket,
  X,
} from "lucide-react";
import { api } from "@convex/_generated/api";
import { jsPDF } from "jspdf";

function formatCurrency(value: number, currency = "BOB") {
  return value.toLocaleString("es-BO", {
    style: "currency",
    currency,
  });
}

function maskedDocument(documento?: string) {
  return documento ? `****${documento.slice(-4)}` : "";
}

function purchaseStatus(estado: string) {
  if (estado === "PENDIENTE") {
    return {
      label: "Pendiente de pago",
      className: "bg-amber-50 text-amber-800 ring-amber-200",
    };
  }
  if (estado === "EMITIDA") {
    return {
      label: "Emitida · pago pendiente",
      className: "bg-sky-50 text-sky-800 ring-sky-200",
    };
  }
  if (estado === "PAGADA_SIMULADA") {
    return {
      label: "Pago de demostración · no real",
      className: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    };
  }
  return {
    label: estado,
    className: "bg-stone-100 text-stone-700 ring-stone-200",
  };
}

export default function ClienteReservasPage() {
  const purchases = useQuery(api.portal_cliente.misCompras, {});
  const profile = useQuery(api.portal_cliente.miPerfil, {});
  const config = useQuery(api.configuracion.obtener, {});
  type Purchase = NonNullable<typeof purchases>[number];
  type PurchaseItem = Purchase["items"][number];
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFilename, setPreviewFilename] = useState("");
  const previewFrameRef = useRef<HTMLIFrameElement>(null);
  const hasPendingPayment = purchases?.some(
    (purchase) => purchase.estado === "PENDIENTE" || purchase.estado === "EMITIDA"
  );

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function createSeatReceiptPdf(purchase: Purchase, item: PurchaseItem) {
    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 16;
    const tableWidth = pageWidth - margin * 2;
    const labelWidth = 39;
    let y = 18;

    pdf.setTextColor(0, 0, 0);
    pdf.setDrawColor(0, 0, 0);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(15);
    pdf.text(config?.nombreComercial ?? "Transporte Tesla", margin, y);
    pdf.setFontSize(9);
    pdf.text(
      `${config?.ciudadBase ?? "Potosí"} - BOLIVIA`,
      pageWidth - margin,
      y,
      { align: "right" },
    );
    y += 5;
    pdf.setLineWidth(0.7);
    pdf.line(margin, y, pageWidth - margin, y);
    y += 10;

    pdf.setFontSize(13);
    pdf.text("RECIBO DE COMPRA DE PASAJE", margin, y);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.text(`N. ${purchase.numero}`, pageWidth - margin, y, {
      align: "right",
    });
    y += 9;

    const addRow = (label: string, value: string) => {
      const lines = pdf.splitTextToSize(
        value || "No informado",
        tableWidth - labelWidth - 7,
      );
      const rowHeight = Math.max(10, lines.length * 4.5 + 5);
      if (y + rowHeight > pageHeight - 22) {
        pdf.addPage();
        y = 18;
      }

      pdf.setLineWidth(0.25);
      pdf.rect(margin, y, tableWidth, rowHeight);
      pdf.line(margin + labelWidth, y, margin + labelWidth, y + rowHeight);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(8.5);
      pdf.text(label, margin + 2.5, y + 6.5);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.text(lines, margin + labelWidth + 3, y + 6.5);
      y += rowHeight;
    };

    addRow("Pasajero", item.pasajeroNombre || profile?.razonSocial || "");
    addRow("Documento", maskedDocument(item.pasajeroDocumento));
    addRow("Parentesco", item.pasajeroParentesco || "");
    addRow("Ruta", `${item.origen} - ${item.destino}`);
    addRow("Fecha de salida", item.fechaSalida);
    addRow("Hora de salida", item.horaSalida);
    addRow("Bus", item.vehiculoNombre);
    addRow("Servicio", item.tipoVehiculoNombre);
    addRow("Conductor", item.choferNombre);
    addRow("Asiento", String(item.asiento ?? "No asignado"));
    addRow(
      "Estado del pago",
      purchase.estado === "PAGADA_SIMULADA"
        ? "PAGADO - SIMULACION, SIN TRANSACCION REAL"
        : "PAGADO",
    );

    y += 7;
    pdf.setLineWidth(0.6);
    pdf.rect(margin, y, tableWidth, 17);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.text("TOTAL DE ESTE PASAJE", margin + 3, y + 10.5);
    pdf.setFontSize(12);
    pdf.text(formatCurrency(item.precioUnitario, config?.moneda ?? "BOB"), pageWidth - margin - 3, y + 10.5, {
      align: "right",
    });
    y += 25;

    pdf.setLineWidth(0.5);
    pdf.line(margin, y, pageWidth - margin, y);
    y += 6;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.text(
      config?.textoPie ||
        "Comprobante interno de pasaje. No es factura fiscal ni comprobante bancario.",
      margin,
      y,
    );
    if (purchase.estado === "PAGADA_SIMULADA") {
      y += 5;
      pdf.text(
        "El pago fue marcado en modo demostracion; no se movio dinero.",
        margin,
        y,
      );
    }

    return pdf;
  }

  function previewSeatReceipt(purchase: Purchase, item: PurchaseItem) {
    const company = (config?.nombreComercial ?? "Transporte Tesla")
      .replace(/[^\w-]+/g, "_")
      .replace(/^_+|_+$/g, "");
    const fileName = `${company}-${purchase.numero}-asiento-${item.asiento ?? "pasaje"}.pdf`;
    const url = URL.createObjectURL(
      createSeatReceiptPdf(purchase, item).output("blob"),
    );
    setPreviewFilename(fileName);
    setPreviewUrl(url);
  }

  function printPreview() {
    const previewWindow = previewFrameRef.current?.contentWindow;
    if (previewWindow) {
      previewWindow.focus();
      previewWindow.print();
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="client-welcome relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-stone-950 via-red-950 to-red-800 px-6 py-7 text-white shadow-xl sm:px-8">
        <div
          aria-hidden="true"
          className="client-welcome-orb absolute -right-10 -top-20 h-64 w-64 rounded-full bg-red-400/25 blur-3xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <Link
              href="/cliente"
              className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-red-100 transition hover:text-white"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Volver a comprar pasajes
            </Link>
            <div className="flex items-center gap-3">
              <span className="brand-emblem">
                <Receipt size={23} aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-100">
                  Mi cuenta {config?.nombreComercial ?? "Transporte Tesla"} ·{" "}
                  {config?.ciudadBase ?? "Potosí"}
                </p>
                <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
                  Mis reservas y recibos
                </h1>
              </div>
            </div>
            <p className="mt-4 max-w-xl text-sm leading-6 text-red-50/90">
              Revisa los datos de tus viajeros, asientos y comprobantes en un solo lugar.
            </p>
          </div>
          <div
            aria-hidden="true"
            className="client-welcome-art hidden rounded-2xl border border-white/15 bg-white/10 p-5 sm:block"
          >
            <Ticket size={42} strokeWidth={1.4} />
          </div>
        </div>
      </header>

      {hasPendingPayment && (
        <div className="flex flex-col gap-3 rounded-2xl border border-red-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-stone-900">Tienes recibos pendientes</h2>
            <p className="mt-1 text-sm text-stone-600">
              Continúa al QR demostrativo para completar el flujo de pago.
            </p>
          </div>
          <Link
            href="/pagos-qr"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#c62828] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#a61f1f]"
          >
            <QrCode size={17} aria-hidden="true" />
            Continuar al pago
          </Link>
        </div>
      )}

      {purchases === undefined ? (
        <div
          role="status"
          className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600 shadow-sm"
        >
          Cargando tus reservas…
        </div>
      ) : purchases.length === 0 ? (
        <section className="client-section-enter rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center shadow-sm">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-[#c62828]">
            <Ticket size={27} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-stone-900">
            Todavía no tienes reservas
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">
            Cuando reserves un pasaje, aquí podrás consultar el recibo, los asientos y los datos del viaje.
          </p>
          <Link
            href="/cliente"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#c62828] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#a61f1f]"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Buscar salidas
          </Link>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex items-center gap-2 px-1 text-sm text-stone-600">
            <CalendarDays size={17} aria-hidden="true" />
            <span>{purchases.length} recibo(s)</span>
            {profile?.razonSocial && (
              <span className="ml-auto hidden sm:inline">
                Cuenta: {profile.razonSocial}
              </span>
            )}
          </div>
          {purchases.map((purchase) => {
            const status = purchaseStatus(purchase.estado);
            return (
              <article
                key={purchase._id}
                className="client-section-enter overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                      Recibo interno
                    </p>
                    <h2 className="mt-1 font-bold text-stone-900">
                      {purchase.numero}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${status.className}`}
                    >
                      {status.label}
                    </span>
                    {(purchase.estado === "PENDIENTE" ||
                      purchase.estado === "EMITIDA") && (
                      <Link
                        href={`/pagos-qr?facturaId=${encodeURIComponent(String(purchase._id))}&origen=cliente`}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#c62828] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#a61f1f]"
                      >
                        <QrCode size={15} aria-hidden="true" />
                        Pagar ahora
                      </Link>
                    )}
                  </div>
                </div>
                <div className="px-5 py-4">
                  <p className="text-sm font-semibold text-stone-700">
                    {purchase.fecha} · Total {formatCurrency(purchase.total)}
                  </p>
                  <ul className="mt-4 space-y-3">
                    {purchase.items.map((item, index) => (
                      <li
                        key={`${purchase._id}-${index}`}
                        className="rounded-xl border border-stone-100 bg-stone-50 p-4"
                      >
                        <p className="font-semibold text-stone-900">
                          {item.origen} → {item.destino}
                        </p>
                        <p className="mt-1 text-sm text-stone-600">
                          Salida: {item.fechaSalida} · {item.horaSalida}
                        </p>
                        <p className="mt-2 text-sm text-stone-700">
                          Viajero: {item.pasajeroNombre || profile?.razonSocial || "—"}
                          {item.pasajeroParentesco
                            ? ` · ${item.pasajeroParentesco}`
                            : ""}
                          {item.pasajeroAlias ? ` (${item.pasajeroAlias})` : ""}
                          {item.pasajeroDocumento
                            ? ` · Documento ${maskedDocument(item.pasajeroDocumento)}`
                            : ""}
                        </p>
                        <p className="mt-1 text-sm text-stone-600">
                          Asiento {item.asiento} · Bus {item.vehiculoNombre} (
                          {item.tipoVehiculoNombre}) · Conductor: {item.choferNombre}
                        </p>
                        {(purchase.estado === "PAGADA" ||
                          purchase.estado === "PAGADA_SIMULADA") &&
                          item.asiento !== undefined && (
                            <button
                              type="button"
                              onClick={() => previewSeatReceipt(purchase, item)}
                              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                            >
                              <Eye size={16} aria-hidden="true" />
                              Ver pasaje
                            </button>
                          )}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <p className="text-xs leading-5 text-stone-500">
        Los recibos se consultan en vista previa y son comprobantes internos, no facturas fiscales ni comprobantes bancarios. El QR de demostración no procesa pagos reales.
      </p>

      {previewUrl && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-950/75 p-2 backdrop-blur-sm sm:p-6"
          onClick={(event) => {
            if (event.target === event.currentTarget) setPreviewUrl(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="seat-receipt-preview-title"
            className="flex h-[94vh] w-full max-w-5xl flex-col overflow-hidden border border-black bg-white text-black shadow-2xl"
          >
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-black bg-white px-4 py-3 sm:px-6">
              <div>
                <h2
                  id="seat-receipt-preview-title"
                  className="font-bold uppercase tracking-wide"
                >
                  Vista previa del recibo
                </h2>
                <p className="mt-1 text-xs">
                  Descarga o imprime el comprobante del pasaje
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={previewUrl}
                  download={previewFilename}
                  className="inline-flex items-center gap-2 border border-black bg-white px-3 py-2 text-sm font-semibold text-black hover:bg-gray-100"
                >
                  <Download size={16} aria-hidden="true" />
                  Descargar PDF
                </a>
                <button
                  type="button"
                  onClick={printPreview}
                  className="inline-flex items-center gap-2 border border-black bg-black px-3 py-2 text-sm font-semibold text-white hover:bg-gray-800"
                >
                  <Printer size={16} aria-hidden="true" />
                  Imprimir
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewUrl(null)}
                  aria-label="Cerrar vista previa"
                  className="grid h-10 w-10 shrink-0 place-items-center border border-black bg-white text-black hover:bg-gray-100"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
            </header>
            <iframe
              ref={previewFrameRef}
              src={previewUrl}
              title="Vista previa del recibo de pasaje"
              className="min-h-0 w-full flex-1 bg-white"
            />
          </section>
        </div>
      )}
    </div>
  );
}
