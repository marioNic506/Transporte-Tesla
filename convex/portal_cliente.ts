import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { customerMutation, customerQuery } from "./authz";
import type { MutationCtx, QueryCtx } from "./_generated/server";

async function getCustomerProfile(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new ConvexError("Inicia sesión con una cuenta de cliente.");

  const customer = await ctx.db
    .query("clientes_ventas")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .first();
  return { userId, customer };
}

export const miPerfil = customerQuery({
  args: {},
  handler: async (ctx) => {
    const { customer } = await getCustomerProfile(ctx);
    return customer;
  },
});

export const crearPerfil = customerMutation({
  args: {
    nombre: v.string(),
    alias: v.optional(v.string()),
    documento: v.string(),
    telefono: v.string(),
    direccion: v.string(),
    provincia: v.optional(v.string()),
    ciudad: v.optional(v.string()),
    codigoPostal: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId, customer } = await getCustomerProfile(ctx);
    if (customer) throw new ConvexError("Tu perfil de pasajero ya está registrado.");

    const nombre = args.nombre.trim();
    const documento = args.documento.replace(/\D/g, "");
    const telefono = args.telefono.trim();
    const alias = args.alias?.trim() ?? "";
    const direccion = args.direccion.trim();
    const provincia = args.provincia?.trim() ?? "";
    const ciudad = args.ciudad?.trim() ?? "";
    const codigoPostal = args.codigoPostal?.trim() ?? "";
    if (nombre.length < 2) throw new ConvexError("Ingresa tu nombre completo.");
    if (documento.length < 5 || documento.length > 15) {
      throw new ConvexError("El documento debe tener entre 5 y 15 dígitos.");
    }
    if (!telefono) throw new ConvexError("Ingresa un teléfono de contacto.");
    if (!direccion) throw new ConvexError("Ingresa tu dirección.");

    const existente = await ctx.db
      .query("clientes_ventas")
      .withIndex("by_cuit", (q) => q.eq("cuit", documento))
      .first();
    const user = await ctx.db.get(userId);
    const email = user?.email?.trim().toLowerCase() ?? "";
    if (existente && existente.userId) {
      throw new ConvexError(
        "Ese documento ya está vinculado a una cuenta. Contacta a la empresa para verificarlo."
      );
    }

    if (existente) {
      const normalizarNombre = (value: string) =>
        value.trim().replace(/\s+/g, " ").toLocaleLowerCase("es");
      const emailExistente = existente.email?.trim().toLowerCase() ?? "";
      const telefonoExistente = existente.telefono?.replace(/\D/g, "") ?? "";
      const telefonoCoincide =
        telefonoExistente.length >= 7 &&
        telefonoExistente === telefono.replace(/\D/g, "");
      const contactoCoincide = emailExistente
        ? emailExistente === email
        : telefonoCoincide;
      if (
        existente.estado !== "ACTIVO" ||
        normalizarNombre(existente.razonSocial) !== normalizarNombre(nombre) ||
        !contactoCoincide
      ) {
        throw new ConvexError(
          "Ese documento ya está registrado. El nombre y correo o teléfono deben coincidir con el registro del pasajero; si no, contacta a la empresa."
        );
      }

      await ctx.db.patch(existente._id, {
        userId,
        alias: alias || existente.alias || "",
        razonSocial: nombre,
        direccion,
        provincia,
        ciudad,
        codigoPostal,
        telefono,
        email,
        actualizadoEn: Date.now(),
      });
      return existente._id;
    }

    return await ctx.db.insert("clientes_ventas", {
      userId,
      razonSocial: nombre,
      alias,
      cuit: documento,
      direccion,
      provincia,
      ciudad,
      codigoPostal,
      telefono,
      email,
      estado: "ACTIVO",
      creadoPor: userId,
      canalRegistro: "pagina",
      creadoEn: Date.now(),
      actualizadoEn: Date.now(),
    });
  },
});

export const salidasDisponibles = customerQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const viajes = await ctx.db.query("viajes").collect();

    const salidas = [];
    for (const viaje of viajes) {
      const departure = Date.parse(
        `${viaje.fecha ?? ""}T${viaje.horaSalida ?? ""}:00-04:00`
      );
      if (
        viaje.archivadoEn ||
        viaje.estado !== "PENDIENTE" ||
        !Number.isFinite(departure) ||
        departure <= now
      ) {
        continue;
      }

      const vehicle = viaje.vehiculoId ? await ctx.db.get(viaje.vehiculoId) : null;
      if (
        !vehicle ||
        vehicle.estado !== "OPERATIVO" ||
        !Number.isInteger(vehicle.capacidad) ||
        !vehicle.capacidad
      ) {
        continue;
      }

      const [sold, type, driver] = await Promise.all([
        ctx.db
          .query("pasajes")
          .withIndex("byViaje", (q) => q.eq("viajeId", viaje._id))
          .collect(),
        ctx.db.get(vehicle.tipoVehiculoId),
        ctx.db.get(viaje.choferId),
      ]);
      const base =
        viaje.precioPasaje && viaje.precioPasaje > 0
          ? viaje.precioPasaje
          : 0;
      const subtotal = base * 1.1;
      const total = subtotal * 1.13;

      salidas.push({
        _id: viaje._id,
        origen: viaje.origen,
        destino: viaje.destino,
        fecha: viaje.fecha!,
        horaSalida: viaje.horaSalida!,
        precioPasaje: base,
        capacidad: vehicle.capacidad,
        asientosOcupados: sold.map((pasaje) => pasaje.asiento),
        tipoVehiculoNombre: type?.nombre ?? "Bus",
        vehiculoNombre: vehicle.nombre,
        choferNombre:
          driver?.estado === "ACTIVO"
            ? `${driver.nombre} ${driver.apellido}`.trim()
            : "Por confirmar",
        total: base > 0 ? total : null,
      });
    }

    return salidas.sort((a, b) =>
      `${a.fecha}T${a.horaSalida}`.localeCompare(`${b.fecha}T${b.horaSalida}`)
    );
  },
});

export const misCompras = customerQuery({
  args: {},
  handler: async (ctx) => {
    const { customer } = await getCustomerProfile(ctx);
    if (!customer) return [];

    const invoices = await ctx.db
      .query("facturas_ventas")
      .withIndex("by_cliente", (q) => q.eq("clienteId", customer._id))
      .order("desc")
      .collect();
    return await Promise.all(
      invoices.map(async (invoice) => ({
        ...invoice,
        items: await Promise.all(
          invoice.items.map(async (item) => {
            const trip = await ctx.db.get(item.viajeId);
            const [driver, vehicle] = trip
              ? await Promise.all([
                  ctx.db.get(trip.choferId),
                  trip.vehiculoId ? ctx.db.get(trip.vehiculoId) : null,
                ])
              : [null, null];
            const vehicleType = vehicle
              ? await ctx.db.get(vehicle.tipoVehiculoId)
              : null;
            return {
              ...item,
              origen: trip?.origen ?? "—",
              destino: trip?.destino ?? "—",
              fechaSalida: trip?.fecha ?? "—",
              horaSalida: trip?.horaSalida ?? "—",
              choferNombre:
                driver?.estado === "ACTIVO"
                  ? `${driver.nombre} ${driver.apellido}`.trim()
                  : "Por confirmar",
              vehiculoNombre: vehicle?.nombre ?? "Por confirmar",
              tipoVehiculoNombre: vehicleType?.nombre ?? "Bus",
            };
          })
        ),
      }))
    );
  },
});

export const reservarAsiento = customerMutation({
  args: {
    viajeId: v.id("viajes"),
    pasajeros: v.array(
      v.object({
        asiento: v.number(),
        alias: v.optional(v.string()),
        nombre: v.string(),
        documento: v.string(),
        telefono: v.string(),
        direccion: v.string(),
        email: v.optional(v.string()),
        provincia: v.optional(v.string()),
        ciudad: v.optional(v.string()),
        codigoPostal: v.optional(v.string()),
      })
    ),
  },
  handler: async (ctx, { viajeId, pasajeros }) => {
    const { customer } = await getCustomerProfile(ctx);
    if (!customer || customer.estado !== "ACTIVO") {
      throw new ConvexError("Completa y activa tu perfil de pasajero primero.");
    }
    if (pasajeros.length === 0) {
      throw new ConvexError("Selecciona al menos un asiento y registra al pasajero.");
    }

    const viaje = await ctx.db.get(viajeId);
    if (!viaje || viaje.archivadoEn || viaje.estado !== "PENDIENTE") {
      throw new ConvexError("La salida ya no está disponible.");
    }
    const salida = Date.parse(
      `${viaje.fecha ?? ""}T${viaje.horaSalida ?? ""}:00-04:00`
    );
    if (!Number.isFinite(salida) || salida <= Date.now()) {
      throw new ConvexError("La salida ya pasó o no tiene horario válido.");
    }

    const vehicle = viaje.vehiculoId ? await ctx.db.get(viaje.vehiculoId) : null;
    if (
      !vehicle ||
      vehicle.estado !== "OPERATIVO" ||
      !Number.isInteger(vehicle.capacidad) ||
      !vehicle.capacidad
    ) {
      throw new ConvexError("El bus de esta salida no está disponible.");
    }

    if (pasajeros.length > vehicle.capacidad) {
      throw new ConvexError("La cantidad de pasajeros supera la capacidad del bus.");
    }

    const selectedSeats = new Set<number>();
    for (const pasajero of pasajeros) {
      const nombre = pasajero.nombre.trim();
      const documento = pasajero.documento.replace(/\D/g, "");
      const telefono = pasajero.telefono.trim();
      const direccion = pasajero.direccion.trim();
      const email = pasajero.email?.trim() ?? "";
      if (!Number.isInteger(pasajero.asiento) || pasajero.asiento < 1 || pasajero.asiento > vehicle.capacidad) {
        throw new ConvexError("Uno de los asientos seleccionados no es válido.");
      }
      if (selectedSeats.has(pasajero.asiento)) {
        throw new ConvexError("No puedes reservar dos veces el mismo asiento.");
      }
      if (nombre.length < 2) {
        throw new ConvexError("Ingresa el nombre de cada pasajero.");
      }
      if (documento.length < 5 || documento.length > 15) {
        throw new ConvexError("Cada documento debe tener entre 5 y 15 dígitos.");
      }
      if (!telefono) throw new ConvexError("Ingresa el teléfono de cada pasajero.");
      if (!direccion) throw new ConvexError("Ingresa la dirección de cada pasajero.");
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new ConvexError("Uno de los correos electrónicos no es válido.");
      }
      selectedSeats.add(pasajero.asiento);

      const existingSeat = await ctx.db
        .query("pasajes")
        .withIndex("byViajeAsiento", (q) =>
          q.eq("viajeId", viajeId).eq("asiento", pasajero.asiento)
        )
        .first();
      if (existingSeat) {
        throw new ConvexError(`El asiento ${pasajero.asiento} ya fue reservado.`);
      }
    }

    const precioPasaje = viaje.precioPasaje;
    if (!precioPasaje || precioPasaje <= 0) {
      throw new ConvexError(
        "El precio por pasaje de esta salida aún no está configurado. Contacta a la empresa."
      );
    }

    const precioUnitario = precioPasaje * 1.1;
    const subtotal = precioUnitario * pasajeros.length;
    const iva = subtotal * 0.13;
    const total = subtotal + iva;
    const invoices = await ctx.db.query("facturas_ventas").collect();
    const latestNumber = invoices.reduce((latest, invoice) => {
      const suffix = invoice.numero.startsWith("PT01")
        ? Number(invoice.numero.slice(4))
        : 0;
      return Number.isFinite(suffix) ? Math.max(latest, suffix) : latest;
    }, 0);
    const numero = `PT01${String(latestNumber + 1).padStart(8, "0")}`;
    const fecha = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/La_Paz",
    }).format(new Date());
    const hora = new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/La_Paz",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date());
    const items = pasajeros.map((pasajero) => {
      const alias = pasajero.alias?.trim() ?? "";
      const nombre = pasajero.nombre.trim();
      const documento = pasajero.documento.replace(/\D/g, "");
      const telefono = pasajero.telefono.trim();
      const direccion = pasajero.direccion.trim();
      const email = pasajero.email?.trim().toLowerCase() ?? "";
      const provincia = pasajero.provincia?.trim() ?? "";
      const ciudad = pasajero.ciudad?.trim() ?? "";
      const codigoPostal = pasajero.codigoPostal?.trim() ?? "";
      return {
        viajeId,
        descripcion: `${viaje.origen} → ${viaje.destino} · Asiento ${pasajero.asiento} · ${nombre}`,
        cantidad: 1,
        precioUnitario,
        subtotal: precioUnitario,
        asiento: pasajero.asiento,
        ...(alias ? { pasajeroAlias: alias } : {}),
        pasajeroNombre: nombre,
        pasajeroDocumento: documento,
        pasajeroTelefono: telefono,
        pasajeroDireccion: direccion,
        ...(email ? { pasajeroEmail: email } : {}),
        ...(provincia ? { pasajeroProvincia: provincia } : {}),
        ...(ciudad ? { pasajeroCiudad: ciudad } : {}),
        ...(codigoPostal ? { pasajeroCodigoPostal: codigoPostal } : {}),
      };
    });

    const facturaId = await ctx.db.insert("facturas_ventas", {
      clienteId: customer._id,
      numero,
      tipoComprobante: "FACTURA_B",
      fecha,
      hora,
      items,
      subtotal,
      iva,
      total,
      estado: "PENDIENTE",
      creadoEn: Date.now(),
      actualizadoEn: Date.now(),
    });

    await Promise.all(
      pasajeros.map((pasajero) =>
        ctx.db.insert("pasajes", {
          viajeId,
          asiento: pasajero.asiento,
          facturaId,
          clienteId: customer._id,
          ...(pasajero.alias?.trim()
            ? { pasajeroAlias: pasajero.alias.trim() }
            : {}),
          pasajeroNombre: pasajero.nombre.trim(),
          pasajeroDocumento: pasajero.documento.replace(/\D/g, ""),
          pasajeroTelefono: pasajero.telefono.trim(),
          pasajeroDireccion: pasajero.direccion.trim(),
          ...(pasajero.email?.trim()
            ? { pasajeroEmail: pasajero.email.trim().toLowerCase() }
            : {}),
          ...(pasajero.provincia?.trim()
            ? { pasajeroProvincia: pasajero.provincia.trim() }
            : {}),
          ...(pasajero.ciudad?.trim()
            ? { pasajeroCiudad: pasajero.ciudad.trim() }
            : {}),
          ...(pasajero.codigoPostal?.trim()
            ? { pasajeroCodigoPostal: pasajero.codigoPostal.trim() }
            : {}),
          creadoEn: Date.now(),
        })
      )
    );

    return { facturaId, numero, total, cantidadPasajeros: pasajeros.length };
  },
});
