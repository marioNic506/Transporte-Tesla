import { ConvexError, v } from "convex/values";
import { adminMutation as mutation, adminQuery as query } from "./authz";

const avisoRevision =
  "Verificar identidad, licencia y condiciones laborales conforme a la normativa boliviana antes de firmar.";

function categoriaLicencia(licencia?: string) {
  return licencia?.match(/\b([ABCP])\b/i)?.[1].toUpperCase() ?? "—";
}

function ciConFormato(ci?: string) {
  const normalizada = ci?.trim() ?? "";
  return /^\d{7,8}$/.test(normalizada) ? normalizada : "Por verificar";
}

function tieneDatosConFormato(chofer: {
  dni: string;
  licencia: string;
}) {
  return ciConFormato(chofer.dni) !== "Por verificar" &&
    categoriaLicencia(chofer.licencia) !== "—";
}

export const listar = query({
  args: {},
  handler: async (ctx) => {
    const contratos = await ctx.db.query("contratos_choferes").collect();
    const contratosConChofer = await Promise.all(
      contratos.map(async (contrato) => {
        const chofer = await ctx.db.get(contrato.choferId);
        return {
          ...contrato,
          estado: "BORRADOR",
          choferNombre: chofer
            ? `${chofer.nombre} ${chofer.apellido}`.trim()
            : "Conductor no disponible",
          choferCi: ciConFormato(chofer?.dni),
          licencia: categoriaLicencia(chofer?.licencia),
          datosConFormato: chofer ? tieneDatosConFormato(chofer) : false,
        };
      })
    );
    return contratosConChofer.filter((contrato) => contrato.datosConFormato);
  },
});

export const obtener = query({
  args: { id: v.id("contratos_choferes") },
  handler: async (ctx, { id }) => {
    const contrato = await ctx.db.get(id);
    if (!contrato) throw new ConvexError("Borrador de contrato no encontrado.");
    const chofer = await ctx.db.get(contrato.choferId);
    if (!chofer) throw new ConvexError("Conductor asociado no encontrado.");
    if (!tieneDatosConFormato(chofer)) {
      throw new ConvexError(
        "Completa la CI real de 7 u 8 dígitos y la categoría de licencia del conductor."
      );
    }
    return {
      ...contrato,
      estado: "BORRADOR",
      chofer: {
        nombre: `${chofer.nombre} ${chofer.apellido}`.trim(),
        ci: ciConFormato(chofer.dni),
        telefono: chofer.telefono ?? "",
        licencia: categoriaLicencia(chofer.licencia),
      },
    };
  },
});

export const crearBorrador = mutation({
  args: {
    choferId: v.id("choferes"),
    cargo: v.string(),
    fechaInicio: v.string(),
    fechaFin: v.string(),
    remuneracionBs: v.optional(v.number()),
    jornada: v.string(),
  },
  handler: async (ctx, args) => {
    const chofer = await ctx.db.get(args.choferId);
    if (!chofer) throw new ConvexError("Selecciona un conductor existente.");
    if (!/^\d{7,8}$/.test(chofer.dni.trim())) {
      throw new ConvexError("La CI del conductor debe tener 7 u 8 dígitos.");
    }
    if (categoriaLicencia(chofer.licencia) === "—") {
      throw new ConvexError("Registra la categoría de licencia del conductor.");
    }
    if (!args.cargo.trim() || !args.jornada.trim()) {
      throw new ConvexError("El cargo y la jornada deben estar indicados.");
    }

    const inicio = Date.parse(`${args.fechaInicio}T00:00:00Z`);
    const fin = Date.parse(`${args.fechaFin}T00:00:00Z`);
    if (!Number.isFinite(inicio) || !Number.isFinite(fin) || fin < inicio) {
      throw new ConvexError("Revisa las fechas del borrador.");
    }
    if (
      args.remuneracionBs !== undefined &&
      (!Number.isFinite(args.remuneracionBs) || args.remuneracionBs < 0)
    ) {
      throw new ConvexError("La remuneración debe ser cero o un valor positivo.");
    }

    const contratosExistentes = await ctx.db
      .query("contratos_choferes")
      .withIndex("byChofer", (q) => q.eq("choferId", args.choferId))
      .collect();
    if (contratosExistentes.length > 0) {
      throw new ConvexError("Este conductor ya tiene un borrador de contrato.");
    }

    let numeroContrato = "";
    for (let intento = 0; intento < 10; intento++) {
      const letras = Array.from({ length: 3 }, () =>
        String.fromCharCode(65 + Math.floor(Math.random() * 26))
      ).join("");
      const numeros = Math.floor(Math.random() * 100)
        .toString()
        .padStart(2, "0");
      const candidato = `${letras}${numeros}`;
      const existente = await ctx.db
        .query("contratos_choferes")
        .withIndex("byNumero", (q) => q.eq("numeroContrato", candidato))
        .first();
      if (!existente) {
        numeroContrato = candidato;
        break;
      }
    }
    if (!numeroContrato) {
      throw new ConvexError("No se pudo generar un código único para el contrato.");
    }

    const ahora = Date.now();
    return ctx.db.insert("contratos_choferes", {
      choferId: args.choferId,
      numeroContrato,
      cargo: args.cargo.trim(),
      fechaInicio: args.fechaInicio,
      fechaFin: args.fechaFin,
      ...(args.remuneracionBs !== undefined
        ? { remuneracionBs: args.remuneracionBs }
        : {}),
      jornada: args.jornada.trim(),
      estado: "BORRADOR",
      notas: avisoRevision,
      creadoEn: ahora,
    });
  },
});
