// convex/depositos.ts
import { adminQuery as query, adminMutation as mutation } from "./authz";
import { v } from "convex/values";

// === LISTAR TODOS LOS DEPÓSITOS ===
export const listar = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("depositos").collect();
  },
});

// === OBTENER UN DEPÓSITO POR ID ===
export const obtener = query({
  args: { id: v.id("depositos") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// === CREAR DEPÓSITO ===
export const crear = mutation({
  args: {
    nombre: v.string(),
    provincia: v.string(),
    ciudad: v.string(),
    calle: v.string(),
    codigoPostal: v.string(),
    capacidad_total: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("depositos", {
      nombre: args.nombre,
      provincia: args.provincia,
      ciudad: args.ciudad,
      calle: args.calle,
      codigoPostal: args.codigoPostal,
      capacidad_total: args.capacidad_total,
    });
  },
});

// === ACTUALIZAR DEPÓSITO ===
export const actualizar = mutation({
  args: {
    id: v.id("depositos"),
    nombre: v.optional(v.string()),
    provincia: v.optional(v.string()),
    ciudad: v.optional(v.string()),
    calle: v.optional(v.string()),
    codigoPostal: v.optional(v.string()),
    capacidad_total: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { id, ...rest } = args;
    await ctx.db.patch(id, rest);
    return id;
  },
});

// === ELIMINAR DEPÓSITO ===
export const eliminar = mutation({
  args: { id: v.id("depositos") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
    return args.id;
  },
});

// === BUSCAR POR PROVINCIA ===
export const buscarPorProvincia = query({
  args: { provincia: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("depositos")
      .withIndex("byProvincia", (q) => q.eq("provincia", args.provincia))
      .collect();
  },
});

// === BUSCAR POR CIUDAD ===
export const buscarPorCiudad = query({
  args: { ciudad: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("depositos")
      .withIndex("byCiudad", (q) => q.eq("ciudad", args.ciudad))
      .collect();
  },
});

export const getDeposito = query({
  args: { depositoId: v.id("depositos") },
  handler: async (ctx, { depositoId }) => {
    return await ctx.db.get(depositoId);
  },
});

export const listarStockPorDeposito = query({
  args: { depositoId: v.id("depositos") },
  handler: async (ctx, { depositoId }) => {
    const stock = await ctx.db
      .query("repuestos_por_deposito")
      .filter((q) => q.eq(q.field("depositoId"), depositoId))
      .collect();

    const stockConRepuesto = await Promise.all(
      stock.map(async (s) => {
        const repuesto = await ctx.db.get(s.repuestoId);
        return {
          ...s,
          repuesto,
        };
      })
    );

    return stockConRepuesto;
  },
});