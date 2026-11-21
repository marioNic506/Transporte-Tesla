import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import {
  sellerOrCustomerMutation,
  sellerOrCustomerQuery,
} from "./authz";
import type { Doc } from "./_generated/dataModel";

const estadosPendientes = ["PENDIENTE", "EMITIDA"] as const;

export const listarPendientes = sellerOrCustomerQuery({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Inicia sesión para continuar.");

    const user = await ctx.db.get(userId);
    if (!user) throw new ConvexError("No se encontró la cuenta.");

    let invoices: Doc<"facturas_ventas">[];
    if (user.role === "cliente") {
      const customer = await ctx.db
        .query("clientes_ventas")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .first();
      if (!customer) return [];

      const batches = await Promise.all(
        estadosPendientes.map((estado) =>
          ctx.db
            .query("facturas_ventas")
            .withIndex("by_cliente_estado", (q) =>
              q.eq("clienteId", customer._id).eq("estado", estado)
            )
            .order("desc")
            .take(100)
        )
      );
      invoices = batches.flat();
    } else if (user.role === "vendedor") {
      const batches = await Promise.all(
        estadosPendientes.map((estado) =>
          ctx.db
            .query("facturas_ventas")
            .withIndex("by_vendedor_estado", (q) =>
              q.eq("vendedorId", userId).eq("estado", estado)
            )
            .order("desc")
            .take(100)
        )
      );
      invoices = batches.flat();
    } else {
      throw new ConvexError("El pago simulado solo está disponible para clientes y vendedores.");
    }

    const sortedInvoices = invoices.sort(
      (a, b) => b.creadoEn - a.creadoEn
    );
    return await Promise.all(
      sortedInvoices.map(async (invoice) => {
        const customer = await ctx.db.get(invoice.clienteId);
        return {
          _id: invoice._id,
          numero: invoice.numero,
          total: invoice.total,
          estado: invoice.estado,
          creadoEn: invoice.creadoEn,
          clienteNombre: customer?.razonSocial ?? "Pasajero",
          items: invoice.items.map((item) => ({
            descripcion: item.descripcion,
            asiento: item.asiento,
          })),
        };
      })
    );
  },
});

export const confirmar = sellerOrCustomerMutation({
  args: { facturaId: v.id("facturas_ventas") },
  handler: async (ctx, { facturaId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Inicia sesión para continuar.");

    const user = await ctx.db.get(userId);
    const invoice = await ctx.db.get(facturaId);
    if (!user || !invoice) {
      throw new ConvexError("No se encontró el recibo.");
    }

    if (user.role === "cliente") {
      const customer = await ctx.db
        .query("clientes_ventas")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .first();
      if (!customer || invoice.clienteId !== customer._id) {
        throw new ConvexError("Solo puedes pagar tus propios recibos.");
      }
    } else if (
      user.role !== "vendedor" ||
      invoice.vendedorId !== userId
    ) {
      throw new ConvexError("Solo puedes generar el QR de tus propias ventas.");
    }

    if (invoice.estado !== "PENDIENTE" && invoice.estado !== "EMITIDA") {
      throw new ConvexError("Este recibo ya no está pendiente de pago.");
    }
    if (!Number.isFinite(invoice.total) || invoice.total <= 0) {
      throw new ConvexError("El total del recibo no es válido.");
    }

    for (const item of invoice.items) {
      const trip = await ctx.db.get(item.viajeId);
      if (!trip || trip.archivadoEn || trip.estado === "CANCELADO") {
        throw new ConvexError("No se puede pagar un recibo de una salida cancelada.");
      }
    }

    const now = Date.now();
    await ctx.db.patch(facturaId, {
      estado: "PAGADA_SIMULADA",
      pagoSimuladoEn: now,
      actualizadoEn: now,
    });

    return { numero: invoice.numero, total: invoice.total };
  },
});
