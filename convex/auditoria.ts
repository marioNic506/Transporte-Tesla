import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

export const registrar = internalMutation({
  args: {
    usuarioId: v.optional(v.id("users")),
    accion: v.string(),
    entidad: v.string(),
    entidadId: v.optional(v.string()),
    detalles: v.optional(v.string()),
  },
  handler: async (ctx, { usuarioId, accion, entidad, entidadId, detalles }) =>
    await ctx.db.insert("auditoria", {
      usuarioId,
      accion,
      entidad,
      entidadId,
      detalles,
      creadoEn: Date.now(),
    }),
});
