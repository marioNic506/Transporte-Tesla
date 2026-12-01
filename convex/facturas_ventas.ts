import { getAuthUserId } from "@convex-dev/auth/server";
import { staffMutation as mutation, staffQuery as query } from "./authz";
import { v, ConvexError } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { calcularTotalesPasajes } from "./lib/ticketTotals";
import {
  sugerirClasesServicio,
  tarifaParaAsiento,
} from "./lib/serviceFares";

function normalizeDocument(documento: string) {
  return documento.replace(/\D/g, "");
}

/* =========================================================
   🧾 CREAR FACTURA DE VENTA
   ========================================================= */
export const crear = mutation({
  args: {
    clienteId: v.id("clientes_ventas"),
    contratoId: v.optional(v.id("contratos_servicios")),
    numero: v.string(),
    tipoComprobante: v.union(
      v.literal("FACTURA_A"),
      v.literal("FACTURA_B"),
      v.literal("FACTURA_C")
    ),
    fecha: v.string(),
    hora: v.string(),
    items: v.array(
      v.object({
        viajeId: v.id("viajes"),
        descripcion: v.string(),
        cantidad: v.number(),
        precioUnitario: v.number(),
        subtotal: v.number(),
        asiento: v.number(),
        pasajeroAlias: v.optional(v.string()),
        pasajeroNombre: v.optional(v.string()),
        pasajeroDocumento: v.optional(v.string()),
        pasajeroTelefono: v.optional(v.string()),
        pasajeroDireccion: v.optional(v.string()),
        pasajeroEmail: v.optional(v.string()),
        pasajeroProvincia: v.optional(v.string()),
        pasajeroCiudad: v.optional(v.string()),
        pasajeroCodigoPostal: v.optional(v.string()),
      })
    ),
    subtotal: v.number(),
    iva: v.number(),
    total: v.number(),
    estado: v.union(
      v.literal("EMITIDA"),
      v.literal("PAGADA"),
      v.literal("VENCIDA"),
      v.literal("PENDIENTE")
    ),
  },
  handler: async (ctx, a) => {
    const cliente = await ctx.db.get(a.clienteId);
    if (!cliente || cliente.estado !== "ACTIVO") {
      throw new ConvexError("Selecciona un pasajero activo.");
    }
    if (a.items.length === 0) {
      throw new ConvexError("La venta debe incluir al menos un pasaje.");
    }

    const subtotalCalculado = a.items.reduce((total, item) => {
      if (
        item.cantidad !== 1 ||
        !Number.isFinite(item.precioUnitario) ||
        item.precioUnitario <= 0 ||
        Math.round(item.subtotal * 100) !==
          Math.round(item.precioUnitario * item.cantidad * 100)
      ) {
        throw new ConvexError("El importe de un pasaje no es válido.");
      }
      return total + item.subtotal;
    }, 0);
    const totalesCalculados = calcularTotalesPasajes(subtotalCalculado);
    if (
      Math.round(a.subtotal * 100) !==
        Math.round(totalesCalculados.importePasajes * 100) ||
      Math.round(a.iva * 100) !== Math.round(totalesCalculados.iva * 100) ||
      Math.round(a.total * 100) !== Math.round(totalesCalculados.total * 100)
    ) {
      throw new ConvexError("Los totales de la venta no coinciden.");
    }

    const asientosSolicitados = new Set<string>();
    const pasajeroPorViaje = new Map<string, Set<string>>();
    const documentosExistentesPorViaje = new Map<string, Set<string>>();
    const descripcionPorAsiento = new Map<string, string>();
    for (const item of a.items) {
      if (!Number.isInteger(item.asiento) || item.asiento < 1) {
        throw new ConvexError("Selecciona un número de asiento válido.");
      }

      const viaje = await ctx.db.get(item.viajeId);
      if (!viaje || viaje.estado !== "PENDIENTE") {
        throw new ConvexError("La salida seleccionada ya no está disponible.");
      }
      const salida =
        viaje.fecha && viaje.horaSalida
          ? Date.parse(`${viaje.fecha}T${viaje.horaSalida}:00-04:00`)
          : NaN;
      if (!Number.isFinite(salida) || salida <= Date.now()) {
        throw new ConvexError(
          "La salida seleccionada ya pasó o no tiene horario."
        );
      }

      if (!viaje.vehiculoId) {
        throw new ConvexError("La salida no tiene un bus asignado.");
      }
      const vehiculo = await ctx.db.get(viaje.vehiculoId);
      if (
        !vehiculo ||
        vehiculo.estado !== "OPERATIVO" ||
        !Number.isInteger(vehiculo.capacidad) ||
        !vehiculo.capacidad ||
        item.asiento > vehiculo.capacidad
      ) {
        throw new ConvexError("El asiento no corresponde a un bus disponible.");
      }
      const tipoVehiculo = await ctx.db.get(vehiculo.tipoVehiculoId);
      const tarifasServicio =
        viaje.tarifasServicio ??
        sugerirClasesServicio(
          vehiculo.capacidad,
          tipoVehiculo?.nombre ?? "Bus",
          vehiculo.asientosPiso1,
        ).map((clase) => ({
          ...clase,
          precio: viaje.precioPasaje ?? 0,
        }));
      const tarifa = tarifaParaAsiento(
        item.asiento,
        tarifasServicio,
        viaje.precioPasaje,
      );
      if (!tarifa || !Number.isFinite(tarifa.precio) || tarifa.precio <= 0) {
        throw new ConvexError(
          `No hay una tarifa configurada para el asiento ${item.asiento}.`,
        );
      }
      if (
        Math.round(item.precioUnitario * 100) !==
        Math.round(tarifa.precio * 100)
      ) {
        throw new ConvexError(
          "El precio del servicio cambió. Actualiza la venta e inténtalo otra vez.",
        );
      }
      descripcionPorAsiento.set(
        `${item.viajeId}:${item.asiento}`,
        `${viaje.origen} → ${viaje.destino} · ${tarifa.nombre} · Asiento ${item.asiento}`,
      );

      if (viaje.clienteId) {
        const ventasAnteriores = await ctx.db
          .query("facturas_ventas")
          .withIndex("by_cliente", (q) => q.eq("clienteId", viaje.clienteId!))
          .collect();
        const asientoSinAsignar = ventasAnteriores.some((factura) =>
          factura.items.some(
            (venta) =>
              venta.viajeId === item.viajeId && venta.asiento === undefined
          )
        );
        if (asientoSinAsignar) {
          throw new ConvexError(
            "Esta salida tiene una venta anterior sin asiento registrado. Revisa esa venta antes de ofrecer asientos."
          );
        }
      }

      const documentoInformado = item.pasajeroDocumento?.trim();
      const documentoPasajero = documentoInformado
        ? normalizeDocument(documentoInformado)
        : normalizeDocument(cliente.cuit);
      if (
        documentoInformado &&
        (documentoPasajero.length < 5 || documentoPasajero.length > 15)
      ) {
        throw new ConvexError(
          "El documento del pasajero debe tener entre 5 y 15 dígitos."
        );
      }
      const viajeKey = String(item.viajeId);
      const documentosSolicitados =
        pasajeroPorViaje.get(viajeKey) ?? new Set<string>();
      if (documentosSolicitados.has(documentoPasajero)) {
        throw new ConvexError(
          "Una persona solo puede ocupar un asiento en la misma salida."
        );
      }

      let documentosExistentes = documentosExistentesPorViaje.get(viajeKey);
      if (!documentosExistentes) {
        const pasajesExistentes = await ctx.db
          .query("pasajes")
          .withIndex("byViaje", (q) => q.eq("viajeId", item.viajeId))
          .collect();
        documentosExistentes = new Set(
          await Promise.all(
            pasajesExistentes.map(async (pasaje) => {
              const documento =
                pasaje.pasajeroDocumento ||
                (await ctx.db.get(pasaje.clienteId))?.cuit ||
                "";
              return normalizeDocument(documento);
            })
          )
        );
        documentosExistentesPorViaje.set(viajeKey, documentosExistentes);
      }
      if (documentosExistentes.has(documentoPasajero)) {
        throw new ConvexError(
          "Esta persona ya tiene un asiento vendido para esta salida."
        );
      }
      documentosSolicitados.add(documentoPasajero);
      pasajeroPorViaje.set(viajeKey, documentosSolicitados);

      const claveAsiento = `${item.viajeId}:${item.asiento}`;
      if (asientosSolicitados.has(claveAsiento)) {
        throw new ConvexError("No puedes vender dos veces el mismo asiento.");
      }
      asientosSolicitados.add(claveAsiento);

      const existente = await ctx.db
        .query("pasajes")
        .withIndex("byViajeAsiento", (q) =>
          q.eq("viajeId", item.viajeId).eq("asiento", item.asiento)
        )
        .first();
      if (existente) {
        throw new ConvexError(`El asiento ${item.asiento} ya fue vendido.`);
      }
    }

    const itemsConServicio = a.items.map((item) => {
      const descripcion = descripcionPorAsiento.get(
        `${item.viajeId}:${item.asiento}`,
      );
      return {
        ...item,
        descripcion: descripcion ?? item.descripcion,
      };
    });
    const userId = await getAuthUserId(ctx);
    const user = userId ? await ctx.db.get(userId) : null;
    const id = await ctx.db.insert("facturas_ventas", {
      clienteId: a.clienteId,
      vendedorId: user?.role === "vendedor" ? user._id : undefined,
      contratoId: a.contratoId,
      numero: a.numero,
      tipoComprobante: a.tipoComprobante,
      fecha: a.fecha,
      hora: a.hora,
      items: itemsConServicio,
      subtotal: a.subtotal,
      iva: a.iva,
      total: a.total,
      estado: a.estado,
      creadoEn: Date.now(),
      actualizadoEn: Date.now(),
    });

    for (const item of itemsConServicio) {
      await ctx.db.insert("pasajes", {
        viajeId: item.viajeId,
        asiento: item.asiento,
        facturaId: id,
        clienteId: a.clienteId,
        ...(item.pasajeroAlias
          ? { pasajeroAlias: item.pasajeroAlias }
          : {}),
        ...(item.pasajeroNombre
          ? { pasajeroNombre: item.pasajeroNombre }
          : {}),
        ...(item.pasajeroDocumento
          ? { pasajeroDocumento: item.pasajeroDocumento }
          : {}),
        ...(item.pasajeroTelefono
          ? { pasajeroTelefono: item.pasajeroTelefono }
          : {}),
        ...(item.pasajeroDireccion
          ? { pasajeroDireccion: item.pasajeroDireccion }
          : {}),
        ...(item.pasajeroEmail
          ? { pasajeroEmail: item.pasajeroEmail }
          : {}),
        ...(item.pasajeroProvincia
          ? { pasajeroProvincia: item.pasajeroProvincia }
          : {}),
        ...(item.pasajeroCiudad
          ? { pasajeroCiudad: item.pasajeroCiudad }
          : {}),
        ...(item.pasajeroCodigoPostal
          ? { pasajeroCodigoPostal: item.pasajeroCodigoPostal }
          : {}),
        creadoEn: Date.now(),
      });
    }

    return id;
  },
});

/* =========================================================
   📋 LISTAR CON CLIENTE Y DATOS FORMATEADOS
   ========================================================= */
/** @deprecated Usa listarConClientePaginado para evitar lecturas sin límite. */
export const listarConCliente = query({
  args: {},
  handler: async (ctx) => {
    const facturas = await ctx.db.query("facturas_ventas").order("desc").collect();
    const clientes = await ctx.db.query("clientes_ventas").collect();
    const clientePorId = new Map(clientes.map((cliente) => [cliente._id, cliente]));
    const vendedorIds = [...new Set(facturas.flatMap((factura) => factura.vendedorId ? [factura.vendedorId] : []))];
    const vendedores = await Promise.all(vendedorIds.map((id) => ctx.db.get(id)));
    const vendedorPorId = new Map(
      vendedorIds.map((id, index) => [id, vendedores[index]])
    );

    return facturas.map((f) => {
      const cliente = clientePorId.get(f.clienteId);
      const vendedor = f.vendedorId ? vendedorPorId.get(f.vendedorId) : null;
      return {
        ...f,
        clienteRazonSocial: cliente?.razonSocial ?? "—",
        clienteAlias: cliente?.alias ?? "",
        clienteCuit: cliente?.cuit ?? "—",
        vendedorNombre: vendedor?.name ?? vendedor?.email ?? "—",
        totalFormateado: f.total.toLocaleString("es-BO", {
          style: "currency",
          currency: "BOB",
        }),
      };
    });
  },
});

export const listarConClientePaginado = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const page = await ctx.db
      .query("facturas_ventas")
      .order("desc")
      .paginate(paginationOpts);
    const enriched = await Promise.all(
      page.page.map(async (factura) => {
        const [cliente, vendedor] = await Promise.all([
          ctx.db.get(factura.clienteId),
          factura.vendedorId ? ctx.db.get(factura.vendedorId) : null,
        ]);
        return {
          ...factura,
          clienteRazonSocial: cliente?.razonSocial ?? "—",
          clienteAlias: cliente?.alias ?? "",
          clienteCuit: cliente?.cuit ?? "—",
          vendedorNombre: vendedor?.name ?? vendedor?.email ?? "—",
          totalFormateado: factura.total.toLocaleString("es-BO", {
            style: "currency",
            currency: "BOB",
          }),
        };
      }),
    );
    return { ...page, page: enriched };
  },
});

export const obtenerConCliente = query({
  args: { id: v.id("facturas_ventas") },
  handler: async (ctx, { id }) => {
    const factura = await ctx.db.get(id);
    if (!factura) return null;
    const [cliente, vendedor] = await Promise.all([
      ctx.db.get(factura.clienteId),
      factura.vendedorId ? ctx.db.get(factura.vendedorId) : null,
    ]);
    return {
      ...factura,
      clienteRazonSocial: cliente?.razonSocial ?? "—",
      clienteAlias: cliente?.alias ?? "",
      clienteCuit: cliente?.cuit ?? "—",
      vendedorNombre: vendedor?.name ?? vendedor?.email ?? "—",
      totalFormateado: factura.total.toLocaleString("es-BO", {
        style: "currency",
        currency: "BOB",
      }),
    };
  },
});

/* =========================================================
   📊 ESTADÍSTICAS DE FACTURAS
   ========================================================= */
/** @deprecated Usa estadisticasResumen para una consulta acotada. */
export const estadisticas = query({
  args: {},
  handler: async (ctx) => {
    const facturas = await ctx.db.query("facturas_ventas").collect();
    const facturasReales = facturas.filter(
      (factura) => factura.estado !== "PAGADA_SIMULADA"
    );
    const totalFacturado = facturasReales.reduce((acc, f) => acc + f.total, 0);
    const emitidas = facturasReales.filter((f) => f.estado === "EMITIDA").length;
    const pagadas = facturasReales.filter((f) => f.estado === "PAGADA").length;
    const pendientes = facturasReales.filter((f) => f.estado === "PENDIENTE").length;
    const vencidas = facturasReales.filter((f) => f.estado === "VENCIDA").length;
    const pagosSimulados = facturas.filter(
      (f) => f.estado === "PAGADA_SIMULADA"
    ).length;

    return {
      totalFacturado,
      emitidas,
      pagadas,
      pendientes,
      vencidas,
      pagosSimulados,
      totalFormateado: totalFacturado.toLocaleString("es-BO", {
        style: "currency",
        currency: "BOB",
      }),
    };
  },
});

export const estadisticasResumen = query({
  args: {},
  handler: async (ctx) => {
    const muestra = await ctx.db
      .query("facturas_ventas")
      .order("desc")
      .take(501);
    const facturas = muestra.slice(0, 500);
    const reales = facturas.filter(
      (factura) => factura.estado !== "PAGADA_SIMULADA",
    );
    const totalFacturado = reales.reduce((total, factura) => total + factura.total, 0);

    return {
      totalFacturado,
      emitidas: reales.filter((factura) => factura.estado === "EMITIDA").length,
      pagadas: reales.filter((factura) => factura.estado === "PAGADA").length,
      pendientes: reales.filter((factura) => factura.estado === "PENDIENTE").length,
      vencidas: reales.filter((factura) => factura.estado === "VENCIDA").length,
      pagosSimulados: facturas.filter(
        (factura) => factura.estado === "PAGADA_SIMULADA",
      ).length,
      totalFormateado: totalFacturado.toLocaleString("es-BO", {
        style: "currency",
        currency: "BOB",
      }),
      truncado: muestra.length > 500,
    };
  },
});

export const ultimoNumeroPorSucursal = query({
  args: { sucursal: v.string() },
  handler: async (ctx, { sucursal }) => {
    // Traemos las facturas ordenadas por número descendente (más nuevas primero)
    const facturas = await ctx.db.query("facturas_ventas").order("desc").take(100);

    // Filtramos en memoria las que pertenecen a la sucursal dada
    const facturasSucursal = facturas.filter((f) => f.numero.startsWith(sucursal));

    if (facturasSucursal.length === 0) return sucursal + "00000000";
    return facturasSucursal[0].numero;
  },
});
