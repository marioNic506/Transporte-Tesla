// convex/vehiculos.ts
import { v, ConvexError } from "convex/values";
import {
  adminMutation as mutation,
  adminQuery as query,
  staffQuery,
} from "./authz";
import { now } from "./_lib"; // ✅ ya no usamos slugify ni norm aquí
import { resolveVehicleSeatLayout } from "./lib/vehicleSeatLayout";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";

function normalizarPatente(patente?: string) {
  const normalizada = patente?.trim().replace(/\s+/g, "").toUpperCase();
  if (normalizada && !/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(normalizada)) {
    throw new ConvexError(
      "La placa o código del bus solo puede contener letras, números y guiones."
    );
  }
  return normalizada || undefined;
}

function validarDistribucionPisos(
  capacidad: number | undefined,
  asientosPiso1: number | undefined,
) {
  if (!Number.isInteger(capacidad) || !capacidad || capacidad < 2) {
    throw new ConvexError("Registra una capacidad de al menos dos asientos.");
  }
  if (
    !Number.isInteger(asientosPiso1) ||
    !asientosPiso1 ||
    asientosPiso1 >= capacidad
  ) {
    throw new ConvexError(
      "Indica cuántos asientos corresponden al piso inferior."
    );
  }
}

const tiposImagenPermitidos = new Set(["image/jpeg", "image/png", "image/webp"]);
const maximoImagenBytes = 5 * 1024 * 1024;

async function validarImagen(
  ctx: MutationCtx,
  storageId: Id<"_storage">,
) {
  const metadata = await ctx.storage.getMetadata(storageId);
  if (
    !metadata ||
    !tiposImagenPermitidos.has(metadata.contentType ?? "") ||
    metadata.size > maximoImagenBytes
  ) {
    throw new ConvexError("Las imágenes deben ser JPG, PNG o WebP y pesar hasta 5 MB.");
  }
}

async function adjuntarUrls<T extends Doc<"vehiculos">>(
  ctx: QueryCtx,
  vehiculo: T,
): Promise<T & { fotoExteriorUrl: string | null; fotoInteriorUrl: string | null }> {
  const [fotoExteriorUrl, fotoInteriorUrl] = await Promise.all([
    vehiculo.fotoExteriorStorageId
      ? ctx.storage.getUrl(vehiculo.fotoExteriorStorageId)
      : null,
    vehiculo.fotoInteriorStorageId
      ? ctx.storage.getUrl(vehiculo.fotoInteriorStorageId)
      : null,
  ]);
  return { ...vehiculo, fotoExteriorUrl, fotoInteriorUrl };
}

export const generarUrlImagen = mutation({
  args: {},
  handler: async (ctx) => ctx.storage.generateUploadUrl(),
});

export const eliminarImagenTemporal = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    await ctx.storage.delete(storageId);
  },
});

// ============================
// 🔍 Buscar vehículos (filtro + marca + join con marcas y tipos)
// ============================
export const buscar = staffQuery({
  args: {
    q: v.optional(v.string()),
    marcaVehiculoId: v.optional(v.id("marcas_vehiculos")),
    marcaNombre: v.optional(v.string()),
    limit: v.optional(v.number()),
    cursor: v.optional(v.id("vehiculos")),
    incluirArchivados: v.optional(v.boolean()),
  },
  handler: async (
    ctx,
    {
      q,
      marcaVehiculoId,
      marcaNombre,
      limit = 50,
      cursor,
      incluirArchivados = false,
    }
  ) => {
    let qy = ctx.db.query("vehiculos");

    if (marcaVehiculoId) {
      qy = qy.filter((qb) => qb.eq(qb.field("marcaVehiculoId"), marcaVehiculoId));
    }

    if (cursor) {
      qy = qy.filter((qb) => qb.gt(qb.field("_id"), cursor));
    }

    const lote = (await qy.take(400)).filter(
      (vehiculo) => incluirArchivados || !vehiculo.archivadoEn
    );

    const nq = q?.toLowerCase().trim() ?? "";
    const nm = marcaNombre?.toLowerCase().trim() ?? "";

    // 🔹 JOIN con marcas y tipos
    const items = await Promise.all(
      lote.map(async (vehiculo) => {
        const marca = vehiculo.marcaVehiculoId
          ? await ctx.db.get(vehiculo.marcaVehiculoId)
          : null;

        const tipo = vehiculo.tipoVehiculoId
          ? await ctx.db.get(vehiculo.tipoVehiculoId)
          : null;

        const texto = [
          vehiculo.nombre,
          vehiculo.patente,
          marca?.nombre,
          tipo?.nombre,
        ]
          .join(" ")
          .toLowerCase();

        if (
          (!nq || texto.includes(nq)) &&
          (!nm || marca?.nombre.toLowerCase() === nm)
        ) {
          const seatLayout = resolveVehicleSeatLayout(
            vehiculo.capacidad,
            vehiculo.asientosPiso1,
            tipo?.nombre ?? "",
          );
          return {
            ...vehiculo,
            pisos: seatLayout.floors,
            asientosPiso1: seatLayout.lowerFloorSeats,
            marcaNombre: marca?.nombre ?? "",
            tipoVehiculoNombre: tipo?.nombre ?? "",
          };
        }
        return null;
      })
    );

    const filtrados = items.filter((x) => x !== null);

    const page = await Promise.all(
      filtrados.slice(0, limit).map((vehiculo) => adjuntarUrls(ctx, vehiculo)),
    );
    const nextCursor = page.length ? page[page.length - 1]!._id : undefined;

    return { items: page, nextCursor };
  },
});


// ============================
// 📋 Listar todos (simple)
// ============================
export const listar = query({
  args: {},
  handler: async (ctx) => {
    const vehiculos = await ctx.db.query("vehiculos").order("desc").collect();
    return await Promise.all(
      vehiculos.map(async (vehiculo) => {
        const [vehiculoConFotos, tipo] = await Promise.all([
          adjuntarUrls(ctx, vehiculo),
          ctx.db.get(vehiculo.tipoVehiculoId),
        ]);
        const seatLayout = resolveVehicleSeatLayout(
          vehiculo.capacidad,
          vehiculo.asientosPiso1,
          tipo?.nombre ?? "",
        );
        return {
          ...vehiculoConFotos,
          tipoVehiculoNombre: tipo?.nombre ?? "",
          pisos: seatLayout.floors,
          asientosPiso1: seatLayout.lowerFloorSeats,
        };
      }),
    );
  },
});

// ============================
// ➕ Crear vehículo
// ============================
export const crear = mutation({
  args: {
    nombre: v.string(),
    marcaVehiculoId: v.id("marcas_vehiculos"),
    tipoVehiculoId: v.id("tipos_vehiculo"), // ✅ nuevo campo obligatorio
    patente: v.optional(v.string()),
    capacidad: v.optional(v.number()),
    pisos: v.optional(v.number()),
    asientosPiso1: v.optional(v.number()),
    anio: v.optional(v.number()),
    descripcion: v.optional(v.string()),
    caracteristicas: v.optional(v.array(v.string())),
    fotoExteriorStorageId: v.optional(v.id("_storage")),
    fotoInteriorStorageId: v.optional(v.id("_storage")),
    estado: v.optional(
      v.union(
        v.literal("OPERATIVO"),
        v.literal("MANTENIMIENTO"),
        v.literal("FUERA_SERVICIO")
      )
    ),
  },
  handler: async (
    ctx,
    {
      nombre,
      marcaVehiculoId,
      tipoVehiculoId,
      patente,
      capacidad,
      asientosPiso1,
      anio,
      descripcion,
      caracteristicas,
      fotoExteriorStorageId,
      fotoInteriorStorageId,
      estado,
    }
  ) => {
    const patenteNormalizada = normalizarPatente(patente);
    if (
      capacidad !== undefined &&
      (!Number.isInteger(capacidad) || capacidad < 1)
    ) {
      throw new ConvexError("La capacidad debe ser un número entero de asientos.");
    }
    const tipo = await ctx.db.get(tipoVehiculoId);
    if (!tipo) throw new ConvexError("El tipo de vehículo no existe.");
    const seatLayout = resolveVehicleSeatLayout(
      capacidad,
      asientosPiso1,
      tipo.nombre,
    );
    validarDistribucionPisos(capacidad, seatLayout.lowerFloorSeats);
    if (anio !== undefined && (!Number.isInteger(anio) || anio < 1900 || anio > new Date().getFullYear() + 1)) {
      throw new ConvexError("Ingresa un año de fabricación válido.");
    }
    if (descripcion && descripcion.length > 2000) {
      throw new ConvexError("La descripción no puede superar 2000 caracteres.");
    }
    const caracteristicasLimpias = caracteristicas
      ?.map((item) => item.trim())
      .filter(Boolean);
    if (
      caracteristicasLimpias &&
      (caracteristicasLimpias.length > 20 ||
        caracteristicasLimpias.some((item) => item.length > 100))
    ) {
      throw new ConvexError("Registra hasta 20 características de máximo 100 caracteres.");
    }
    await Promise.all(
      [fotoExteriorStorageId, fotoInteriorStorageId]
        .filter((storageId): storageId is Id<"_storage"> => storageId !== undefined)
        .map((storageId) => validarImagen(ctx, storageId)),
    );

    // Evita duplicados por nombre + marca
    const ya = await ctx.db
      .query("vehiculos")
      .filter((qb) => qb.eq(qb.field("nombre"), nombre.trim()))
      .filter((qb) => qb.eq(qb.field("marcaVehiculoId"), marcaVehiculoId))
      .first();

    if (ya) {
      throw new ConvexError("Ya existe un vehículo con ese nombre y marca.");
    }

    return await ctx.db.insert("vehiculos", {
      nombre: nombre.trim(),
      marcaVehiculoId,
      tipoVehiculoId,
      patente: patenteNormalizada,
      capacidad,
      pisos: seatLayout.floors,
      asientosPiso1:
        seatLayout.floors === 2 ? seatLayout.lowerFloorSeats : undefined,
      anio,
      descripcion: descripcion?.trim() || undefined,
      caracteristicas: caracteristicasLimpias,
      fotoExteriorStorageId,
      fotoInteriorStorageId,
      estado: estado ?? "OPERATIVO",
      creadoEn: now(),
      actualizadoEn: now(),
    });
  },
});

// ============================
// 🧩 Actualizar vehículo
// ============================
export const actualizar = mutation({
  args: {
    id: v.id("vehiculos"),
    nombre: v.string(),
    marcaVehiculoId: v.id("marcas_vehiculos"),
    tipoVehiculoId: v.optional(v.id("tipos_vehiculo")),
    patente: v.optional(v.string()),
    capacidad: v.optional(v.number()),
    pisos: v.optional(v.number()),
    asientosPiso1: v.optional(v.number()),
    anio: v.optional(v.number()),
    descripcion: v.optional(v.string()),
    caracteristicas: v.optional(v.array(v.string())),
    fotoExteriorStorageId: v.optional(v.id("_storage")),
    fotoInteriorStorageId: v.optional(v.id("_storage")),
    estado: v.optional(
      v.union(
        v.literal("OPERATIVO"),
        v.literal("MANTENIMIENTO"),
        v.literal("FUERA_SERVICIO")
      )
    ),
  },
  handler: async (ctx, { id, nombre, ...data }) => {
    const patenteNormalizada = normalizarPatente(data.patente);
    const vehiculo = await ctx.db.get(id);
    if (!vehiculo) throw new ConvexError("Vehículo no encontrado.");
    if (vehiculo.archivadoEn) {
      throw new ConvexError("Restaura el bus antes de editar sus datos.");
    }
    if (
      data.capacidad !== undefined &&
      (!Number.isInteger(data.capacidad) || data.capacidad < 1)
    ) {
      throw new ConvexError("La capacidad debe ser un número entero de asientos.");
    }
    const capacidad = data.capacidad ?? vehiculo.capacidad;
    const asientosPiso1 =
      data.asientosPiso1 ?? vehiculo.asientosPiso1;
    const tipo = await ctx.db.get(data.tipoVehiculoId ?? vehiculo.tipoVehiculoId);
    if (!tipo) throw new ConvexError("El tipo de vehículo no existe.");
    const seatLayout = resolveVehicleSeatLayout(
      capacidad,
      asientosPiso1,
      tipo.nombre,
    );
    const pisos = seatLayout.floors;
    validarDistribucionPisos(capacidad, seatLayout.lowerFloorSeats);
    if (data.anio !== undefined && (!Number.isInteger(data.anio) || data.anio < 1900 || data.anio > new Date().getFullYear() + 1)) {
      throw new ConvexError("Ingresa un año de fabricación válido.");
    }
    if (data.descripcion && data.descripcion.length > 2000) {
      throw new ConvexError("La descripción no puede superar 2000 caracteres.");
    }
    const caracteristicasLimpias = data.caracteristicas
      ?.map((item) => item.trim())
      .filter(Boolean);
    if (
      caracteristicasLimpias &&
      (caracteristicasLimpias.length > 20 ||
        caracteristicasLimpias.some((item) => item.length > 100))
    ) {
      throw new ConvexError("Registra hasta 20 características de máximo 100 caracteres.");
    }
    await Promise.all(
      [data.fotoExteriorStorageId, data.fotoInteriorStorageId]
        .filter((storageId): storageId is NonNullable<typeof storageId> => Boolean(storageId))
        .map((storageId) => validarImagen(ctx, storageId)),
    );

    if (data.capacidad !== undefined && data.capacidad < (vehiculo.capacidad ?? 0)) {
      const viajes = await ctx.db
        .query("viajes")
        .withIndex("byVehiculo", (q) => q.eq("vehiculoId", id))
        .collect();
      for (const viaje of viajes) {
        const asientosVendidos = await ctx.db
          .query("pasajes")
          .withIndex("byViaje", (q) => q.eq("viajeId", viaje._id))
          .collect();
        if (asientosVendidos.some((pasaje) => pasaje.asiento > data.capacidad!)) {
          throw new ConvexError(
            "La nueva capacidad no puede ser menor que un asiento ya vendido."
          );
        }
      }
    }

    const changes = {
      ...data,
      pisos,
      asientosPiso1:
        pisos === 2 ? seatLayout.lowerFloorSeats : undefined,
      ...(data.descripcion !== undefined
        ? { descripcion: data.descripcion.trim() || undefined }
        : {}),
      ...(data.caracteristicas !== undefined
        ? { caracteristicas: caracteristicasLimpias }
        : {}),
      patente: patenteNormalizada,
      nombre: nombre.trim(),
      actualizadoEn: now(),
    };
    await ctx.db.patch(id, changes);
    if (
      data.fotoExteriorStorageId &&
      vehiculo.fotoExteriorStorageId &&
      data.fotoExteriorStorageId !== vehiculo.fotoExteriorStorageId
    ) {
      await ctx.storage.delete(vehiculo.fotoExteriorStorageId);
    }
    if (
      data.fotoInteriorStorageId &&
      vehiculo.fotoInteriorStorageId &&
      data.fotoInteriorStorageId !== vehiculo.fotoInteriorStorageId
    ) {
      await ctx.storage.delete(vehiculo.fotoInteriorStorageId);
    }
  },
});

// ============================
// ❌ Eliminar vehículo
// ============================
export const eliminar = mutation({
  args: { id: v.id("vehiculos") },
  handler: async (ctx, { id }) => {
    const vehiculo = await ctx.db.get(id);
    if (!vehiculo) throw new ConvexError("Vehículo no encontrado.");

    const [viajes, mantenimientos, modelos, repuestos] = await Promise.all([
      ctx.db
        .query("viajes")
        .withIndex("byVehiculo", (q) => q.eq("vehiculoId", id))
        .collect(),
      ctx.db
        .query("mantenimientos")
        .withIndex("byVehiculo", (q) => q.eq("vehiculoId", id))
        .collect(),
      ctx.db
        .query("modelos")
        .withIndex("by_vehiculo", (q) => q.eq("vehiculoId", id))
        .collect(),
      ctx.db
        .query("repuestos")
        .withIndex("byVehiculoId", (q) => q.eq("vehiculoId", id))
        .collect(),
    ]);

    const referencias =
      viajes.length + mantenimientos.length + modelos.length + repuestos.length;
    if (referencias > 0) {
      await ctx.db.patch(id, {
        archivadoEn: now(),
        estado: "FUERA_SERVICIO",
        actualizadoEn: now(),
      });
      return { eliminado: false, archivado: true, referencias };
    }

    await ctx.db.delete(id);
    await Promise.all(
      [vehiculo.fotoExteriorStorageId, vehiculo.fotoInteriorStorageId]
        .filter((storageId): storageId is Id<"_storage"> => storageId !== undefined)
        .map((storageId) => ctx.storage.delete(storageId)),
    );
    return { eliminado: true, archivado: false, referencias: 0 };
  },
});

export const restaurar = mutation({
  args: { id: v.id("vehiculos") },
  handler: async (ctx, { id }) => {
    const vehiculo = await ctx.db.get(id);
    if (!vehiculo) throw new ConvexError("Vehículo no encontrado.");
    if (!vehiculo.archivadoEn) {
      throw new ConvexError("El bus no está archivado.");
    }

    await ctx.db.patch(id, {
      archivadoEn: undefined,
      actualizadoEn: now(),
    });
  },
});

// ============================
// 📊 KPI / Estadísticas
// ============================
export const estadisticas = query({
  args: {},
  handler: async (ctx) => {
    const vehiculos = await ctx.db.query("vehiculos").collect();
    const total = vehiculos.length;
    const operativos = vehiculos.filter(
      (v) => v.estado === "OPERATIVO"
    ).length;
    const mantenimiento = vehiculos.filter(
      (v) => v.estado === "MANTENIMIENTO"
    ).length;
    const fuera = vehiculos.filter(
      (v) => v.estado === "FUERA_SERVICIO"
    ).length;

    return { total, operativos, mantenimiento, fuera };
  },
});
