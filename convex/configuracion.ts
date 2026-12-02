import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { adminMutation } from "./authz";
import { query, type QueryCtx } from "./_generated/server";

const LOGO_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_LOGO_SIZE = 5 * 1024 * 1024;

const DEFAULTS = {
  nombreComercial: "Transporte Tesla",
  colorMarca: "#c62828",
  whatsapp: "",
  direccion: "",
  moneda: "BOB",
  textoPie: "",
  politicaCancelacion: "",
  ciudadBase: "Potosí",
  ocultarTallerYCompras: false,
};

async function getConfiguracion(ctx: QueryCtx) {
  const saved = await ctx.db.query("configuracion_empresa").first();
  const logoUrl = saved?.logoStorageId
    ? await ctx.storage.getUrl(saved.logoStorageId)
    : null;
  return {
    ...DEFAULTS,
    ...(saved?.logoStorageId ? { logoStorageId: saved.logoStorageId } : {}),
    nombreComercial: saved?.nombreComercial ?? DEFAULTS.nombreComercial,
    colorMarca: saved?.colorMarca ?? DEFAULTS.colorMarca,
    whatsapp: saved?.whatsapp ?? DEFAULTS.whatsapp,
    direccion: saved?.direccion ?? DEFAULTS.direccion,
    moneda: saved?.moneda ?? DEFAULTS.moneda,
    textoPie: saved?.textoPie ?? DEFAULTS.textoPie,
    politicaCancelacion:
      saved?.politicaCancelacion ?? DEFAULTS.politicaCancelacion,
    ciudadBase: saved?.ciudadBase ?? DEFAULTS.ciudadBase,
    ocultarTallerYCompras:
      saved?.ocultarTallerYCompras ?? DEFAULTS.ocultarTallerYCompras,
    logoUrl,
  };
}

export const obtener = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Inicia sesión para continuar.");
    return getConfiguracion(ctx);
  },
});

export const obtenerMarcaPublica = query({
  args: {},
  handler: async (ctx) => {
    const config = await getConfiguracion(ctx);
    return {
      nombreComercial: config.nombreComercial,
      ciudadBase: config.ciudadBase,
      logoUrl: config.logoUrl,
    };
  },
});

export const generarUrlSubidaLogo = adminMutation({
  args: {},
  handler: async (ctx) => ctx.storage.generateUploadUrl(),
});

export const guardar = adminMutation({
  args: {
    nombreComercial: v.string(),
    logoStorageId: v.union(v.id("_storage"), v.null()),
    colorMarca: v.string(),
    whatsapp: v.string(),
    direccion: v.string(),
    moneda: v.string(),
    textoPie: v.string(),
    politicaCancelacion: v.string(),
    ciudadBase: v.string(),
    ocultarTallerYCompras: v.boolean(),
  },
  handler: async (ctx, args) => {
    const nombreComercial = args.nombreComercial.trim();
    const colorMarca = args.colorMarca.trim();
    const moneda = args.moneda.trim().toUpperCase();
    const ciudadBase = args.ciudadBase.trim();
    if (!nombreComercial || !ciudadBase || !moneda) {
      throw new ConvexError("Completa el nombre comercial, la ciudad base y la moneda.");
    }
    if (!/^#[0-9a-f]{6}$/i.test(colorMarca)) {
      throw new ConvexError("El color de marca debe ser un color hexadecimal válido.");
    }

    if (args.logoStorageId) {
      const metadata = await ctx.storage.getMetadata(args.logoStorageId);
      if (
        !metadata ||
        !LOGO_CONTENT_TYPES.includes(metadata.contentType ?? "") ||
        metadata.size > MAX_LOGO_SIZE
      ) {
        throw new ConvexError("El logo debe ser JPG, PNG o WebP y pesar hasta 5 MB.");
      }
    }

    const values = {
      ...args,
      logoStorageId: args.logoStorageId ?? undefined,
      nombreComercial,
      colorMarca,
      moneda,
      ciudadBase,
    };
    const existing = await ctx.db.query("configuracion_empresa").first();
    if (existing) {
      await ctx.db.patch(existing._id, values);
    } else {
      await ctx.db.insert("configuracion_empresa", values);
    }
  },
});
