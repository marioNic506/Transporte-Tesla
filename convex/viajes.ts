import { getAuthUserId } from "@convex-dev/auth/server";
import {
  adminMutation as mutation,
  adminQuery,
  staffQuery as query,
} from "./authz";
import { v, ConvexError } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import type { Doc } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import {
  precioMinimoServicio,
  sugerirClasesServicio,
  validarTarifasServicio,
} from "./lib/serviceFares";
import { resolveVehicleSeatLayout } from "./lib/vehicleSeatLayout";

type EstadoTerminal = "FINALIZADO" | "CANCELADO";
const tarifaServicioValidator = v.object({
  nombre: v.string(),
  asientoDesde: v.number(),
  asientoHasta: v.number(),
  precio: v.number(),
});

function validarTarifas(tarifas: Parameters<typeof validarTarifasServicio>[0], capacidad: number) {
  try {
    return validarTarifasServicio(tarifas, capacidad);
  } catch (cause) {
    throw new ConvexError(
      cause instanceof Error ? cause.message : "Las tarifas del servicio no son válidas.",
    );
  }
}

async function facturasDelViaje(
  ctx: MutationCtx,
  viaje: Doc<"viajes">,
  pasajes: Doc<"pasajes">[]
) {
  const delCliente = viaje.clienteId
    ? await ctx.db
        .query("facturas_ventas")
        .withIndex("by_cliente", (q) => q.eq("clienteId", viaje.clienteId!))
        .collect()
    : [];
  const ids = new Set(pasajes.map((pasaje) => pasaje.facturaId));
  delCliente.forEach((factura) => ids.add(factura._id));
  const facturas = await Promise.all(
    Array.from(ids, (facturaId) => ctx.db.get(facturaId))
  );
  return facturas.filter(
    (factura): factura is Doc<"facturas_ventas"> => factura !== null
  );
}

async function guardarHistorial(
  ctx: MutationCtx,
  viaje: Doc<"viajes">,
  accion: EstadoTerminal
) {
  const registradoPor = await getAuthUserId(ctx);
  if (!registradoPor) throw new ConvexError("Inicia sesión como administrador.");

  const [chofer, vehiculo, pasajes] = await Promise.all([
    ctx.db.get(viaje.choferId),
    viaje.vehiculoId ? ctx.db.get(viaje.vehiculoId) : Promise.resolve(null),
    ctx.db
      .query("pasajes")
      .withIndex("byViaje", (q) => q.eq("viajeId", viaje._id))
      .collect(),
  ]);
  const facturas = await facturasDelViaje(ctx, viaje, pasajes);
  const pasajeros = await Promise.all(
    facturas.flatMap((factura) =>
      factura.items
        .filter((item) => item.viajeId === viaje._id)
        .map(async (item) => {
          const pasajero = await ctx.db.get(factura.clienteId);
          const pasaje = pasajes.find(
            (registro) =>
              registro.facturaId === factura._id &&
              registro.clienteId === factura.clienteId &&
              (item.asiento === undefined || registro.asiento === item.asiento)
          );
          return {
            pasajeroId: factura.clienteId,
            nombre:
              pasajero?.alias ||
              pasajero?.razonSocial ||
              "Pasajero no disponible",
            documento: pasajero?.cuit ?? "—",
            direccion: pasajero?.direccion ?? "",
            ...(pasajero?.telefono ? { telefono: pasajero.telefono } : {}),
            ...(pasajero?.email ? { email: pasajero.email } : {}),
            ...(item.asiento ?? pasaje?.asiento
              ? { asiento: item.asiento ?? pasaje?.asiento }
              : {}),
            facturaId: factura._id,
            facturaNumero: factura.numero,
            facturaTipo: factura.tipoComprobante,
            facturaFecha: factura.fecha,
            facturaHora: factura.hora,
            facturaSubtotal: factura.subtotal,
            facturaIva: factura.iva,
            facturaTotal: factura.total,
            facturaEstado: factura.estado,
            descripcion: item.descripcion,
            cantidad: item.cantidad,
            precioUnitario: item.precioUnitario,
            subtotalPasaje: item.subtotal,
          };
        })
    )
  );

  await ctx.db.insert("viajes_historial", {
    viajeId: viaje._id,
    accion,
    registradoEn: Date.now(),
    registradoPor,
    viaje: {
      ...(viaje.clienteId ? { clienteId: viaje.clienteId } : {}),
      choferId: viaje.choferId,
      ...(viaje.vehiculoId ? { vehiculoId: viaje.vehiculoId } : {}),
      origen: viaje.origen,
      destino: viaje.destino,
      ...(viaje.distanciaKm !== undefined
        ? { distanciaKm: viaje.distanciaKm }
        : {}),
      ...(viaje.precioPasaje !== undefined
        ? { precioPasaje: viaje.precioPasaje }
        : {}),
      ...(viaje.tarifasServicio
        ? { tarifasServicio: viaje.tarifasServicio }
        : {}),
      ...(viaje.fecha ? { fecha: viaje.fecha } : {}),
      ...(viaje.horaSalida ? { horaSalida: viaje.horaSalida } : {}),
      estado: accion,
      ...(viaje.notas ? { notas: viaje.notas } : {}),
      creadoEn: viaje.creadoEn,
      ...(viaje.actualizadoEn !== undefined
        ? { actualizadoEn: viaje.actualizadoEn }
        : {}),
    },
    ...(chofer
      ? {
          chofer: {
            nombre: chofer.nombre,
            apellido: chofer.apellido,
            dni: chofer.dni,
            ...(chofer.telefono ? { telefono: chofer.telefono } : {}),
            licencia: chofer.licencia,
            estado: chofer.estado,
            creadoEn: chofer.creadoEn,
          },
        }
      : {}),
    ...(vehiculo
      ? {
          vehiculo: {
            nombre: vehiculo.nombre,
            ...(vehiculo.patente ? { patente: vehiculo.patente } : {}),
            ...(vehiculo.capacidad !== undefined
              ? { capacidad: vehiculo.capacidad }
              : {}),
            estado: vehiculo.estado,
          },
        }
      : {}),
    pasajeros,
  });
}

/* =========================================================
   📋 VIAJES - CRUD + ESTADÍSTICAS
   ========================================================= */

/* ---------- CREAR ---------- */
export const crear = mutation({
  args: {
    clienteId: v.optional(v.id("clientes_ventas")),
    choferId: v.id("choferes"),
    vehiculoId: v.optional(v.id("vehiculos")), // ✅ agregado
    origen: v.string(),
    destino: v.string(),
    precioPasaje: v.optional(v.number()),
    tarifasServicio: v.optional(v.array(tarifaServicioValidator)),
    fecha: v.string(),
    horaSalida: v.string(),
  },
  handler: async (ctx, a) => {
    if (!a.origen.trim() || !a.destino.trim())
      throw new ConvexError("Debe indicar origen y destino.");
    if (a.origen.trim() === a.destino.trim())
      throw new ConvexError("El origen y el destino deben ser diferentes.");
    if (
      a.precioPasaje !== undefined &&
      (!Number.isFinite(a.precioPasaje) || a.precioPasaje <= 0)
    ) {
      throw new ConvexError("El precio por pasaje debe ser mayor que cero.");
    }

    const timestampSalida = Date.parse(
      `${a.fecha}T${a.horaSalida}:00-04:00`
    );
    if (!Number.isFinite(timestampSalida) || timestampSalida <= Date.now()) {
      throw new ConvexError("La fecha y hora de salida deben ser futuras.");
    }

    const vehiculo = a.vehiculoId ? await ctx.db.get(a.vehiculoId) : null;
    if (
      !vehiculo ||
      vehiculo.estado !== "OPERATIVO" ||
      !Number.isInteger(vehiculo.capacidad) ||
      !vehiculo.capacidad ||
      vehiculo.capacidad < 2
    ) {
      throw new ConvexError(
        "Asigna un bus operativo y registra su capacidad de asientos."
      );
    }
    const tarifasServicio = validarTarifas(
      a.tarifasServicio,
      vehiculo.capacidad,
    );
    const precioPasaje = precioMinimoServicio(
      tarifasServicio,
      a.precioPasaje,
    );
    if (!Number.isFinite(precioPasaje) || precioPasaje <= 0) {
      throw new ConvexError(
        "Configura una tarifa por clase de servicio o un precio único válido.",
      );
    }
    const chofer = await ctx.db.get(a.choferId);
    if (!chofer || chofer.estado !== "ACTIVO") {
      throw new ConvexError("Selecciona un conductor activo.");
    }

    const nuevoViajeId = await ctx.db.insert("viajes", {
      ...(a.clienteId ? { clienteId: a.clienteId } : {}),
      choferId: a.choferId,
      vehiculoId: a.vehiculoId, // ✅ agregado
      origen: a.origen.trim(),
      destino: a.destino.trim(),
      precioPasaje,
      ...(tarifasServicio ? { tarifasServicio } : {}),
      fecha: a.fecha,
      horaSalida: a.horaSalida,
      estado: "PENDIENTE",
      creadoEn: Date.now(),
    });

    return nuevoViajeId;
  },
});

/* ---------- ACTUALIZAR ---------- */
export const actualizar = mutation({
  args: {
    id: v.id("viajes"),
    clienteId: v.optional(v.id("clientes_ventas")),
    choferId: v.optional(v.id("choferes")),
    vehiculoId: v.optional(v.id("vehiculos")), // ✅ agregado
    origen: v.optional(v.string()),
    destino: v.optional(v.string()),
    precioPasaje: v.optional(v.number()),
    tarifasServicio: v.optional(v.array(tarifaServicioValidator)),
    fecha: v.optional(v.string()),
    horaSalida: v.optional(v.string()),
    estado: v.optional(
      v.union(
        v.literal("PENDIENTE"),
        v.literal("EN_CURSO"),
        v.literal("FINALIZADO"),
        v.literal("CANCELADO")
      )
    ),
  },
  handler: async (ctx, a) => {
    const viaje = await ctx.db.get(a.id);
    if (!viaje) throw new ConvexError("Viaje no encontrado.");
    if (viaje.archivadoEn) {
      throw new ConvexError("Restaura el viaje archivado antes de editarlo.");
    }
    if (
      a.precioPasaje !== undefined &&
      (!Number.isFinite(a.precioPasaje) || a.precioPasaje <= 0)
    ) {
      throw new ConvexError("El precio por pasaje debe ser mayor que cero.");
    }

    const vehiculoIdDestino = a.vehiculoId ?? viaje.vehiculoId;
    const vehiculoDestino = vehiculoIdDestino
      ? await ctx.db.get(vehiculoIdDestino)
      : null;
    const tarifasEntrada =
      a.tarifasServicio !== undefined
        ? a.tarifasServicio
        : viaje.tarifasServicio;
    const tarifasServicio =
      tarifasEntrada &&
      (a.tarifasServicio !== undefined ||
        a.vehiculoId !== undefined && a.vehiculoId !== viaje.vehiculoId)
        ? validarTarifas(tarifasEntrada, vehiculoDestino?.capacidad ?? 0)
        : viaje.tarifasServicio;
    const precioPasaje = tarifasServicio?.length
      ? precioMinimoServicio(tarifasServicio)
      : a.precioPasaje ?? viaje.precioPasaje;
    if (
      tarifasServicio?.length &&
      a.precioPasaje !== undefined &&
      precioPasaje !== undefined &&
      Math.round(a.precioPasaje * 100) !== Math.round(precioPasaje * 100)
    ) {
      throw new ConvexError(
        "El precio general debe coincidir con la tarifa mínima de las clases configuradas.",
      );
    }

    const pasajes = await ctx.db
      .query("pasajes")
      .withIndex("byViaje", (q) => q.eq("viajeId", a.id))
      .collect();
    const ventasAnteriores = await facturasDelViaje(ctx, viaje, pasajes);
    const ventaRegistrada = ventasAnteriores.some((factura) =>
      factura.items.some((item) => item.viajeId === a.id)
    );
    const cambioSalida =
      (a.clienteId !== undefined && a.clienteId !== viaje.clienteId) ||
      (a.choferId !== undefined && a.choferId !== viaje.choferId) ||
      (a.vehiculoId !== undefined && a.vehiculoId !== viaje.vehiculoId) ||
      (a.origen !== undefined && a.origen.trim() !== viaje.origen) ||
      (a.destino !== undefined && a.destino.trim() !== viaje.destino) ||
      (precioPasaje !== undefined && precioPasaje !== viaje.precioPasaje) ||
      (a.tarifasServicio !== undefined &&
        JSON.stringify(tarifasServicio) !==
          JSON.stringify(viaje.tarifasServicio)) ||
      (a.fecha !== undefined && a.fecha !== viaje.fecha) ||
      (a.horaSalida !== undefined && a.horaSalida !== viaje.horaSalida);
    if ((pasajes.length || ventaRegistrada) && cambioSalida) {
      throw new ConvexError(
        "El viaje tiene pasajes vendidos: no cambies su ruta, horario, precio, conductor ni bus. Puedes finalizarlo o cancelarlo."
      );
    }

    let accionHistorial: EstadoTerminal | undefined;
    if (a.estado && a.estado !== viaje.estado) {
      if (viaje.estado === "FINALIZADO" || viaje.estado === "CANCELADO") {
        throw new ConvexError("Un viaje finalizado o cancelado no se puede reabrir.");
      }
      if (viaje.estado === "EN_CURSO" && a.estado === "PENDIENTE") {
        throw new ConvexError("Un viaje en curso no puede volver a pendiente.");
      }
      if (a.estado === "FINALIZADO" || a.estado === "CANCELADO") {
        accionHistorial = a.estado;
      }
    }

    await ctx.db.patch(a.id, {
      ...(a.clienteId ? { clienteId: a.clienteId } : {}),
      ...(a.choferId ? { choferId: a.choferId } : {}),
      ...(a.vehiculoId ? { vehiculoId: a.vehiculoId } : {}), // ✅ agregado
      ...(a.origen ? { origen: a.origen.trim() } : {}),
      ...(a.destino ? { destino: a.destino.trim() } : {}),
      ...(precioPasaje !== undefined
        ? { precioPasaje }
        : {}),
      ...(tarifasServicio ? { tarifasServicio } : {}),
      ...(a.fecha !== undefined ? { fecha: a.fecha || undefined } : {}),
      ...(a.horaSalida !== undefined
        ? { horaSalida: a.horaSalida || undefined }
        : {}),
      ...(a.estado ? { estado: a.estado } : {}),
      actualizadoEn: Date.now(),
    });
    if (accionHistorial) {
      const viajeActualizado = await ctx.db.get(a.id);
      if (!viajeActualizado) throw new ConvexError("Viaje no encontrado.");
      await guardarHistorial(ctx, viajeActualizado, accionHistorial);
    }
  },
});

/* ---------- LISTAR CON NOMBRES ---------- */
/** @deprecated Usa listarConNombresPaginado para evitar lecturas sin límite. */
export const listarConNombres = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    const user = userId ? await ctx.db.get(userId) : null;
    const todosLosViajes = await ctx.db.query("viajes").order("desc").collect();
    const viajes =
      user?.role === "admin"
        ? todosLosViajes
        : todosLosViajes.filter((viaje) => !viaje.archivadoEn);

    const cacheClientes = new Map();
    const cacheChoferes = new Map();
    const cacheVehiculos = new Map();
    const cacheTipos = new Map();

    const resultados = await Promise.all(
      viajes.map(async (v) => {
        // Cliente
        if (v.clienteId && !cacheClientes.has(v.clienteId)) {
          cacheClientes.set(v.clienteId, await ctx.db.get(v.clienteId));
        }
        const cliente = v.clienteId ? cacheClientes.get(v.clienteId) : null;

        // Chofer
        if (!cacheChoferes.has(v.choferId)) {
          cacheChoferes.set(v.choferId, await ctx.db.get(v.choferId));
        }
        const chofer = cacheChoferes.get(v.choferId);

        // Vehículo ✅
        let vehiculo = null;
        if (v.vehiculoId) {
          if (!cacheVehiculos.has(v.vehiculoId)) {
            cacheVehiculos.set(v.vehiculoId, await ctx.db.get(v.vehiculoId));
          }
          vehiculo = cacheVehiculos.get(v.vehiculoId);
        }
        let tipoVehiculo = null;
        if (vehiculo && !cacheTipos.has(vehiculo.tipoVehiculoId)) {
          cacheTipos.set(
            vehiculo.tipoVehiculoId,
            await ctx.db.get(vehiculo.tipoVehiculoId),
          );
        }
        if (vehiculo) {
          tipoVehiculo = cacheTipos.get(vehiculo.tipoVehiculoId);
        }
        const tarifasServicio =
          v.tarifasServicio ??
          (vehiculo
            ? sugerirClasesServicio(
                vehiculo.capacidad ?? 0,
                tipoVehiculo?.nombre ?? "Bus",
                vehiculo.asientosPiso1,
              ).map((clase) => ({
                ...clase,
                precio: v.precioPasaje ?? 0,
              }))
            : []);

        return {
          ...v,
          tarifasServicio,
          precioPasaje: precioMinimoServicio(
            tarifasServicio,
            v.precioPasaje,
          ),
          clienteNombre: cliente?.razonSocial || cliente?.alias || "Salida abierta",
          choferNombre: chofer
            ? `${chofer.nombre ?? ""} ${chofer.apellido ?? ""}`.trim()
            : "—",
          vehiculoNombre: vehiculo?.nombre ?? "—",
        };
      })
    );

    return resultados;
  },
});

export const listarConNombresPaginado = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const userId = await getAuthUserId(ctx);
    const user = userId ? await ctx.db.get(userId) : null;
    const page = await ctx.db.query("viajes").order("desc").paginate(paginationOpts);
    const viajes =
      user?.role === "admin"
        ? page.page
        : page.page.filter((viaje) => !viaje.archivadoEn);

    const resultados = await Promise.all(
      viajes.map(async (viaje) => {
        const [cliente, chofer, vehiculo] = await Promise.all([
          viaje.clienteId ? ctx.db.get(viaje.clienteId) : null,
          ctx.db.get(viaje.choferId),
          viaje.vehiculoId ? ctx.db.get(viaje.vehiculoId) : null,
        ]);
        const tipoVehiculo = vehiculo
          ? await ctx.db.get(vehiculo.tipoVehiculoId)
          : null;
        const tarifasServicio =
          viaje.tarifasServicio ??
          (vehiculo
            ? sugerirClasesServicio(
                vehiculo.capacidad ?? 0,
                tipoVehiculo?.nombre ?? "Bus",
                vehiculo.asientosPiso1,
              ).map((clase) => ({
                ...clase,
                precio: viaje.precioPasaje ?? 0,
              }))
            : []);

        return {
          ...viaje,
          tarifasServicio,
          precioPasaje: precioMinimoServicio(
            tarifasServicio,
            viaje.precioPasaje,
          ),
          clienteNombre:
            cliente?.razonSocial || cliente?.alias || "Salida abierta",
          choferNombre: chofer
            ? `${chofer.nombre ?? ""} ${chofer.apellido ?? ""}`.trim()
            : "—",
          vehiculoNombre: vehiculo?.nombre ?? "—",
        };
      }),
    );

    return { ...page, page: resultados };
  },
});
/* ---------- OBTENER ---------- */
export const obtener = query({
  args: { id: v.id("viajes") },
  handler: async (ctx, a) => {
    const viaje = await ctx.db.get(a.id);
    if (!viaje) throw new ConvexError("Viaje no encontrado.");
    return viaje;
  },
});

/* ---------- ACTUALIZAR ---------- */



/* ---------- ARCHIVAR ---------- */
export const archivar = mutation({
  args: { id: v.id("viajes") },
  handler: async (ctx, { id }) => {
    const viaje = await ctx.db.get(id);
    if (!viaje) throw new ConvexError("Viaje no encontrado.");
    if (viaje.estado !== "FINALIZADO" && viaje.estado !== "CANCELADO") {
      throw new ConvexError("Finaliza o cancela el viaje antes de archivarlo.");
    }
    if (viaje.archivadoEn) throw new ConvexError("El viaje ya está archivado.");

    const historial = await ctx.db
      .query("viajes_historial")
      .withIndex("by_viaje", (q) => q.eq("viajeId", id))
      .collect();
    if (!historial.some((registro) => registro.accion === viaje.estado)) {
      await guardarHistorial(ctx, viaje, viaje.estado);
    }

    await ctx.db.patch(id, {
      archivadoEn: Date.now(),
      actualizadoEn: Date.now(),
    });
  },
});

export const restaurar = mutation({
  args: { id: v.id("viajes") },
  handler: async (ctx, { id }) => {
    const viaje = await ctx.db.get(id);
    if (!viaje) throw new ConvexError("Viaje no encontrado.");
    if (!viaje.archivadoEn) throw new ConvexError("El viaje no está archivado.");

    await ctx.db.patch(id, {
      archivadoEn: undefined,
      actualizadoEn: Date.now(),
    });
  },
});

export const historialDeViaje = adminQuery({
  args: { viajeId: v.id("viajes") },
  handler: async (ctx, { viajeId }) => {
    return await ctx.db
      .query("viajes_historial")
      .withIndex("by_viaje", (q) => q.eq("viajeId", viajeId))
      .order("desc")
      .collect();
  },
});

/* ---------- ESTADÍSTICAS ---------- */
/** @deprecated Usa estadisticasResumen para una consulta acotada. */
export const estadisticas = query({
  args: {},
  handler: async (ctx) => {
    const viajes = await ctx.db.query("viajes").collect();
    const activos = viajes.filter((viaje) => !viaje.archivadoEn);

    return {
      total: activos.length,
      pendientes: activos.filter((viaje) => viaje.estado === "PENDIENTE").length,
      enCurso: activos.filter((viaje) => viaje.estado === "EN_CURSO").length,
      finalizados: activos.filter((viaje) => viaje.estado === "FINALIZADO").length,
      cancelados: activos.filter((viaje) => viaje.estado === "CANCELADO").length,
    };
  },
});

export const estadisticasResumen = query({
  args: {},
  handler: async (ctx) => {
    const muestra = await ctx.db.query("viajes").order("desc").take(501);
    const viajes = muestra.slice(0, 500);
    const activos = viajes.filter((viaje) => !viaje.archivadoEn);

    return {
      total: activos.length,
      pendientes: activos.filter((viaje) => viaje.estado === "PENDIENTE").length,
      enCurso: activos.filter((viaje) => viaje.estado === "EN_CURSO").length,
      finalizados: activos.filter((viaje) => viaje.estado === "FINALIZADO").length,
      cancelados: activos.filter((viaje) => viaje.estado === "CANCELADO").length,
      truncado: muestra.length > 500,
    };
  },
});

/** @deprecated Usa listarConVehiculoYPrecioPaginado para evitar cargar toda la tabla. */
export const listarConVehiculoYPrecio = query({
  handler: async (ctx) => {
    const viajes = (await ctx.db.query("viajes").collect()).filter(
      (viaje) => !viaje.archivadoEn
    );
    const vehiculos = await ctx.db.query("vehiculos").collect();
    const tipos = await ctx.db.query("tipos_vehiculo").collect();

    return viajes.map((v) => {
      // Buscar el vehículo asociado
      const vehiculo = vehiculos.find((vh) => vh._id === v.vehiculoId);

      // ✅ Verificación segura
      if (!vehiculo) {
        return {
          ...v,
          vehiculoNombre: "Sin vehículo",
          capacidad: 0,
          vehiculoEstado: null,
          tipoVehiculoNombre: "Sin tipo",
          tipoVehiculoId: null,
          precioPasaje: precioMinimoServicio(
            v.tarifasServicio,
            v.precioPasaje,
          ),
        };
      }

      // Buscar el tipo de vehículo
      const tipoVehiculo = tipos.find(
        (t) => t._id === vehiculo.tipoVehiculoId
      );
      const tarifasServicio =
        v.tarifasServicio ??
        sugerirClasesServicio(
          vehiculo.capacidad ?? 0,
          tipoVehiculo?.nombre ?? "Bus",
          vehiculo.asientosPiso1,
        ).map((clase) => ({
          ...clase,
          precio: v.precioPasaje ?? 0,
        }));

      return {
        ...v,
        vehiculoNombre: vehiculo.nombre ?? "—",
        capacidad: vehiculo.capacidad ?? 0,
        vehiculoEstado: vehiculo.estado,
        tipoVehiculoNombre: tipoVehiculo?.nombre ?? "Sin tipo",
        tipoVehiculoId: tipoVehiculo?._id ?? null,
        tarifasServicio,
        precioPasaje: precioMinimoServicio(
          tarifasServicio,
          v.precioPasaje,
        ),
      };
    });
  },
});

export const listarConVehiculoYPrecioPaginado = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const page = await ctx.db
      .query("viajes")
      .order("desc")
      .paginate(paginationOpts);
    const viajes = page.page.filter((viaje) => !viaje.archivadoEn);
    const resultados = await Promise.all(
      viajes.map(async (viaje) => {
        const vehiculo = viaje.vehiculoId
          ? await ctx.db.get(viaje.vehiculoId)
          : null;
        const tipoVehiculo = vehiculo
          ? await ctx.db.get(vehiculo.tipoVehiculoId)
          : null;
        if (!vehiculo) {
          return {
            ...viaje,
            vehiculoNombre: "Sin vehículo",
            capacidad: 0,
            pisos: 1,
            asientosPiso1: undefined,
            vehiculoEstado: null,
            tipoVehiculoNombre: "Sin tipo",
            tipoVehiculoId: null,
            precioPasaje: precioMinimoServicio(
              viaje.tarifasServicio,
              viaje.precioPasaje,
            ),
          };
        }

        const tarifasServicio =
          viaje.tarifasServicio ??
          sugerirClasesServicio(
            vehiculo.capacidad ?? 0,
            tipoVehiculo?.nombre ?? "Bus",
            vehiculo.asientosPiso1,
          ).map((clase) => ({
            ...clase,
            precio: viaje.precioPasaje ?? 0,
          }));
        const seatLayout = resolveVehicleSeatLayout(
          vehiculo.capacidad,
          vehiculo.asientosPiso1,
          tipoVehiculo?.nombre ?? "Bus",
        );

        return {
          ...viaje,
          vehiculoNombre: vehiculo.nombre ?? "—",
          capacidad: vehiculo.capacidad ?? 0,
          pisos: seatLayout.floors,
          asientosPiso1: seatLayout.lowerFloorSeats,
          vehiculoEstado: vehiculo.estado,
          tipoVehiculoNombre: tipoVehiculo?.nombre ?? "Sin tipo",
          tipoVehiculoId: tipoVehiculo?._id ?? null,
          tarifasServicio,
          precioPasaje: precioMinimoServicio(
            tarifasServicio,
            viaje.precioPasaje,
          ),
        };
      }),
    );

    return { ...page, page: resultados };
  },
});

export const asientosDelViaje = query({
  args: { viajeId: v.id("viajes") },
  handler: async (ctx, { viajeId }) => {
    const viaje = await ctx.db.get(viajeId);
    if (!viaje) throw new ConvexError("Salida no encontrada.");

    const vehiculo = viaje.vehiculoId
      ? await ctx.db.get(viaje.vehiculoId)
      : null;
    const [pasajes, tipoVehiculo] = await Promise.all([
      ctx.db
      .query("pasajes")
      .withIndex("byViaje", (q) => q.eq("viajeId", viajeId))
      .collect(),
      vehiculo ? ctx.db.get(vehiculo.tipoVehiculoId) : null,
    ]);
    const seatLayout = vehiculo
      ? resolveVehicleSeatLayout(
          vehiculo.capacidad,
          vehiculo.asientosPiso1,
          tipoVehiculo?.nombre ?? "Bus",
        )
      : { floors: 1, lowerFloorSeats: undefined };
    const ventasAnteriores = viaje.clienteId
      ? await ctx.db
          .query("facturas_ventas")
          .withIndex("by_cliente", (q) =>
            q.eq("clienteId", viaje.clienteId!)
          )
          .collect()
      : [];
    const ventaSinAsiento = ventasAnteriores.some((factura) =>
      factura.items.some(
        (item) => item.viajeId === viajeId && item.asiento === undefined
      )
    );

    return {
      capacidad: vehiculo?.capacidad ?? 0,
      pisos: seatLayout.floors,
      asientosPiso1: seatLayout.lowerFloorSeats,
      asientosVendidos: pasajes.map((pasaje) => pasaje.asiento),
      ventaSinAsiento,
      tarifasServicio:
        viaje.tarifasServicio ??
        (vehiculo
          ? sugerirClasesServicio(
              vehiculo.capacidad ?? 0,
              tipoVehiculo?.nombre ?? "Bus",
              vehiculo.asientosPiso1,
            ).map((clase) => ({
              ...clase,
              precio: viaje.precioPasaje ?? 0,
            }))
          : []),
      precioPasaje: precioMinimoServicio(
        viaje.tarifasServicio,
        viaje.precioPasaje,
      ),
    };
  },
});

/** @deprecated Usa manifiestoInfo y manifiestoPasajerosPaginado. */
export const manifiesto = query({
  args: { id: v.id("viajes") },
  handler: async (ctx, { id }) => {
    const viaje = await ctx.db.get(id);
    if (!viaje) throw new ConvexError("Viaje no encontrado.");
    const userId = await getAuthUserId(ctx);
    const user = userId ? await ctx.db.get(userId) : null;
    if (user?.role === "vendedor" && viaje.archivadoEn) {
      throw new ConvexError("No se puede consultar el manifiesto de un viaje archivado.");
    }

    const [chofer, vehiculo, pasajes, facturasConBoletos] = await Promise.all([
      ctx.db.get(viaje.choferId),
      viaje.vehiculoId ? ctx.db.get(viaje.vehiculoId) : Promise.resolve(null),
      ctx.db
        .query("pasajes")
        .withIndex("byViaje", (q) => q.eq("viajeId", id))
        .take(501),
      viaje.clienteId
        ? ctx.db
            .query("facturas_ventas")
            .withIndex("by_cliente", (q) => q.eq("clienteId", viaje.clienteId!))
            .take(501)
        : Promise.resolve([]),
    ]);

    const asientosRegistrados = new Set(
      pasajes.map((pasaje) => `${pasaje.facturaId}:${pasaje.asiento}`)
    );
    const pasajerosRegistrados = new Set(
      pasajes.map(
        (pasaje) =>
          `${pasaje.facturaId}:${pasaje.pasajeroNombre ?? ""}:${pasaje.pasajeroDocumento ?? ""}`
      )
    );
    const registrosLegados = facturasConBoletos.flatMap((factura) =>
      factura.items.flatMap((item, index) => {
        if (item.viajeId !== id) return [];

        const yaRegistrado =
          item.asiento !== undefined
            ? asientosRegistrados.has(`${factura._id}:${item.asiento}`)
            : Boolean(item.pasajeroNombre || item.pasajeroDocumento) &&
              pasajerosRegistrados.has(
                `${factura._id}:${item.pasajeroNombre ?? ""}:${item.pasajeroDocumento ?? ""}`
              );
        if (yaRegistrado) return [];

        return [
          {
            clave: `${factura._id}-${index}`,
            facturaId: factura._id,
            asiento: item.asiento ?? null,
            clienteId: factura.clienteId,
            pasajeroNombre: item.pasajeroNombre,
            pasajeroDocumento: item.pasajeroDocumento,
          },
        ];
      })
    );

    const registros = [
      ...pasajes.map((pasaje) => ({
        clave: pasaje._id,
        facturaId: pasaje.facturaId,
        asiento: pasaje.asiento,
        clienteId: pasaje.clienteId,
        pasajeroNombre: pasaje.pasajeroNombre,
        pasajeroDocumento: pasaje.pasajeroDocumento,
      })),
      ...registrosLegados,
    ];
    const facturaIds = Array.from(
      new Set(registros.map((registro) => registro.facturaId))
    );
    const facturas = (
      await Promise.all(facturaIds.map((facturaId) => ctx.db.get(facturaId)))
    ).filter(
      (factura): factura is Doc<"facturas_ventas"> => factura !== null
    );
    const facturasPorId = new Map(
      facturas.map((factura) => [factura._id, factura] as const)
    );
    const vendedorIds = Array.from(
      new Set(
        facturas.flatMap((factura) =>
          factura.vendedorId ? [factura.vendedorId] : []
        )
      )
    );
    const vendedores = (
      await Promise.all(vendedorIds.map((vendedorId) => ctx.db.get(vendedorId)))
    ).filter((vendedor): vendedor is Doc<"users"> => vendedor !== null);
    const vendedoresPorId = new Map(
      vendedores.map((vendedor) => [vendedor._id, vendedor] as const)
    );
    const pasajeros = await Promise.all(
      registros.map(async (registro) => {
        const pasajero = await ctx.db.get(registro.clienteId);
        const factura = facturasPorId.get(registro.facturaId);
        const vendedor = factura?.vendedorId
          ? vendedoresPorId.get(factura.vendedorId)
          : null;
        return {
          clave: registro.clave,
          asiento: registro.asiento,
          nombre:
            registro.pasajeroNombre ||
            pasajero?.alias ||
            pasajero?.razonSocial ||
            "Pasajero no disponible",
          ci: registro.pasajeroDocumento || pasajero?.cuit || "—",
          vendedor:
            vendedor?.name?.trim() ||
            (factura?.vendedorId ? "Vendedor no disponible" : "No registrado"),
        };
      })
    );

    pasajeros.sort(
      (a, b) =>
        (a.asiento ?? Number.POSITIVE_INFINITY) -
        (b.asiento ?? Number.POSITIVE_INFINITY)
    );

    return {
      viaje: {
        origen: viaje.origen,
        destino: viaje.destino,
        fecha: viaje.fecha ?? "",
        horaSalida: viaje.horaSalida ?? "",
        estado: viaje.estado,
      },
      chofer: chofer
        ? {
            nombre: `${chofer.nombre} ${chofer.apellido}`.trim(),
            licencia: chofer.licencia,
          }
        : null,
      vehiculo: vehiculo
        ? {
            nombre: vehiculo.nombre,
            patente: vehiculo.patente ?? "—",
            capacidad: vehiculo.capacidad ?? 0,
          }
        : null,
      pasajeros,
    };
  },
});

export const manifiestoInfo = query({
  args: { id: v.id("viajes") },
  handler: async (ctx, { id }) => {
    const viaje = await ctx.db.get(id);
    if (!viaje) throw new ConvexError("Viaje no encontrado.");
    const userId = await getAuthUserId(ctx);
    const user = userId ? await ctx.db.get(userId) : null;
    if (user?.role === "vendedor" && viaje.archivadoEn) {
      throw new ConvexError("No se puede consultar el manifiesto de un viaje archivado.");
    }
    const [chofer, vehiculo] = await Promise.all([
      ctx.db.get(viaje.choferId),
      viaje.vehiculoId ? ctx.db.get(viaje.vehiculoId) : null,
    ]);
    return {
      viaje: {
        origen: viaje.origen,
        destino: viaje.destino,
        fecha: viaje.fecha ?? "",
        horaSalida: viaje.horaSalida ?? "",
        estado: viaje.estado,
      },
      chofer: chofer
        ? {
            nombre: `${chofer.nombre} ${chofer.apellido}`.trim(),
            licencia: chofer.licencia,
          }
        : null,
      vehiculo: vehiculo
        ? {
            nombre: vehiculo.nombre,
            patente: vehiculo.patente ?? "—",
            capacidad: vehiculo.capacidad ?? 0,
          }
        : null,
    };
  },
});

export const manifiestoPasajerosPaginado = query({
  args: {
    id: v.id("viajes"),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, { id, paginationOpts }) => {
    const viaje = await ctx.db.get(id);
    if (!viaje) throw new ConvexError("Viaje no encontrado.");
    const userId = await getAuthUserId(ctx);
    const user = userId ? await ctx.db.get(userId) : null;
    if (user?.role === "vendedor" && viaje.archivadoEn) {
      throw new ConvexError("No se puede consultar el manifiesto de un viaje archivado.");
    }

    const page = await ctx.db
      .query("pasajes")
      .withIndex("byViaje", (q) => q.eq("viajeId", id))
      .order("desc")
      .paginate(paginationOpts);
    const pasajerosRegistrados = await Promise.all(
      page.page.map(async (pasaje) => {
        const [cliente, factura] = await Promise.all([
          ctx.db.get(pasaje.clienteId),
          ctx.db.get(pasaje.facturaId),
        ]);
        const vendedor =
          factura?.vendedorId ? await ctx.db.get(factura.vendedorId) : null;
        return {
          clave: pasaje._id,
          asiento: pasaje.asiento,
          nombre:
            pasaje.pasajeroNombre ||
            cliente?.alias ||
            cliente?.razonSocial ||
            "Pasajero no disponible",
          ci: pasaje.pasajeroDocumento || cliente?.cuit || "—",
          vendedor:
            vendedor?.name?.trim() ||
            (factura?.vendedorId ? "Vendedor no disponible" : "No registrado"),
        };
      }),
    );

    let pasajerosLegados: {
      clave: string;
      asiento: number | null;
      nombre: string;
      ci: string;
      vendedor: string;
    }[] = [];
    if (paginationOpts.cursor === null && viaje.clienteId) {
      const [pasajesExistentes, facturas] = await Promise.all([
        ctx.db
          .query("pasajes")
          .withIndex("byViaje", (q) => q.eq("viajeId", id))
          .take(501),
        ctx.db
          .query("facturas_ventas")
          .withIndex("by_cliente", (q) => q.eq("clienteId", viaje.clienteId!))
          .order("desc")
          .take(501),
      ]);
      const asientosRegistrados = new Set(
        pasajesExistentes.map(
          (pasaje) => `${pasaje.facturaId}:${pasaje.asiento}`,
        ),
      );
      const pasajerosRegistrados = new Set(
        pasajesExistentes.map(
          (pasaje) =>
            `${pasaje.facturaId}:${pasaje.pasajeroNombre ?? ""}:${pasaje.pasajeroDocumento ?? ""}`,
        ),
      );
      const candidatos = facturas.flatMap((factura) =>
        factura.items.flatMap((item, index) => {
          if (item.viajeId !== id) return [];
          const yaRegistrado =
            item.asiento !== undefined
              ? asientosRegistrados.has(`${factura._id}:${item.asiento}`)
              : Boolean(item.pasajeroNombre || item.pasajeroDocumento) &&
                pasajerosRegistrados.has(
                  `${factura._id}:${item.pasajeroNombre ?? ""}:${item.pasajeroDocumento ?? ""}`,
                );
          return yaRegistrado ? [] : [{ factura, item, index }];
        }),
      );
      pasajerosLegados = await Promise.all(
        candidatos.map(async ({ factura, item, index }) => {
          const [cliente, vendedor] = await Promise.all([
            ctx.db.get(factura.clienteId),
            factura.vendedorId ? ctx.db.get(factura.vendedorId) : null,
          ]);
          return {
            clave: `${factura._id}-${index}`,
            asiento: item.asiento ?? null,
            nombre:
              item.pasajeroNombre ||
              cliente?.alias ||
              cliente?.razonSocial ||
              "Pasajero no disponible",
            ci: item.pasajeroDocumento || cliente?.cuit || "—",
            vendedor:
              vendedor?.name?.trim() ||
              (factura.vendedorId ? "Vendedor no disponible" : "No registrado"),
          };
        }),
      );
    }

    const pasajeros = [...pasajerosRegistrados, ...pasajerosLegados];
    pasajeros.sort(
      (a, b) =>
        (a.asiento ?? Number.POSITIVE_INFINITY) -
        (b.asiento ?? Number.POSITIVE_INFINITY),
    );
    return { ...page, page: pasajeros };
  },
});
