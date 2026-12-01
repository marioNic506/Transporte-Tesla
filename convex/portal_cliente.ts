import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { customerMutation, customerQuery } from "./authz";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { calcularTotalesPasajes } from "./lib/ticketTotals";
import { resolveVehicleSeatLayout } from "./lib/vehicleSeatLayout";
import {
  precioMinimoServicio,
  sugerirClasesServicio,
  tarifaParaAsiento,
} from "./lib/serviceFares";

function normalizeDocument(documento: string) {
  return documento.replace(/\D/g, "");
}

const passengerRelationships = new Set([
  "Yo mismo/a",
  "Hijo",
  "Hija",
  "Padre",
  "Madre",
  "Abuelo",
  "Abuela",
  "Hermano",
  "Hermana",
  "Tío",
  "Tía",
  "Sobrino",
  "Sobrina",
  "Nieto",
  "Nieta",
  "Pareja",
  "Otro",
]);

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
    direccion: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId, customer } = await getCustomerProfile(ctx);
    if (customer) throw new ConvexError("Tu perfil de pasajero ya está registrado.");

    const nombre = args.nombre.trim();
    const documento = args.documento.replace(/\D/g, "");
    const telefono = args.telefono.trim();
    const alias = args.alias?.trim() ?? "";
    const direccion = args.direccion?.trim() ?? "";
    if (nombre.length < 2) throw new ConvexError("Ingresa tu nombre completo.");
    if (documento.length < 5 || documento.length > 15) {
      throw new ConvexError("El documento debe tener entre 5 y 15 dígitos.");
    }
    if (!telefono) throw new ConvexError("Ingresa un teléfono de contacto.");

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
        !vehicle.capacidad ||
        vehicle.capacidad < 2
      ) {
        continue;
      }

      const [
        sold,
        type,
        driver,
        fotoExteriorUrl,
        fotoInteriorUrl,
      ] = await Promise.all([
        ctx.db
          .query("pasajes")
          .withIndex("byViaje", (q) => q.eq("viajeId", viaje._id))
          .collect(),
        ctx.db.get(vehicle.tipoVehiculoId),
        ctx.db.get(viaje.choferId),
        vehicle.fotoExteriorStorageId
          ? ctx.storage.getUrl(vehicle.fotoExteriorStorageId)
          : null,
        vehicle.fotoInteriorStorageId
          ? ctx.storage.getUrl(vehicle.fotoInteriorStorageId)
          : null,
      ]);
      const vehicleTypeName = type?.nombre ?? "Bus";
      const precioLegado = viaje.precioPasaje ?? 0;
      const tarifasServicio =
        viaje.tarifasServicio ??
        sugerirClasesServicio(
          vehicle.capacidad,
          vehicleTypeName,
          vehicle.asientosPiso1,
        ).map((clase) => ({ ...clase, precio: precioLegado }));
      const base = precioMinimoServicio(tarifasServicio, precioLegado);
      const { total } = calcularTotalesPasajes(base);
      const seatLayout = resolveVehicleSeatLayout(
        vehicle.capacidad,
        vehicle.asientosPiso1,
        vehicleTypeName,
      );

      salidas.push({
        _id: viaje._id,
        origen: viaje.origen,
        destino: viaje.destino,
        fecha: viaje.fecha!,
        horaSalida: viaje.horaSalida!,
        precioPasaje: base,
        tarifasServicio,
        capacidad: vehicle.capacidad,
        pisos: seatLayout.floors,
        asientosPiso1: seatLayout.lowerFloorSeats,
        asientosOcupados: sold.map((pasaje) => pasaje.asiento),
        tipoVehiculoNombre: vehicleTypeName,
        vehiculoNombre: vehicle.nombre,
        fotoExteriorUrl,
        fotoInteriorUrl,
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
        nombre: v.string(),
        parentesco: v.string(),
        documento: v.string(),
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
    const passengerDocuments = new Set<string>();
    const existingPassengers = await ctx.db
      .query("pasajes")
      .withIndex("byViaje", (q) => q.eq("viajeId", viajeId))
      .collect();
    const existingPassengerDocuments = new Set(
      await Promise.all(
        existingPassengers.map(async (pasaje) => {
          const documento =
            pasaje.pasajeroDocumento ||
            (await ctx.db.get(pasaje.clienteId))?.cuit ||
            "";
          return normalizeDocument(documento);
        })
      )
    );
    for (const pasajero of pasajeros) {
      const nombre = pasajero.nombre.trim();
      const documento = normalizeDocument(pasajero.documento);
      if (!Number.isInteger(pasajero.asiento) || pasajero.asiento < 1 || pasajero.asiento > vehicle.capacidad) {
        throw new ConvexError("Uno de los asientos seleccionados no es válido.");
      }
      if (selectedSeats.has(pasajero.asiento)) {
        throw new ConvexError("No puedes reservar dos veces el mismo asiento.");
      }
      if (nombre.length < 2) {
        throw new ConvexError("Ingresa el nombre de cada pasajero.");
      }
      if (!passengerRelationships.has(pasajero.parentesco)) {
        throw new ConvexError("Selecciona el parentesco de cada pasajero.");
      }
      if (documento.length < 5 || documento.length > 15) {
        throw new ConvexError("Cada documento debe tener entre 5 y 15 dígitos.");
      }
      if (passengerDocuments.has(documento)) {
        throw new ConvexError(
          "Cada persona solo puede ocupar un asiento en la misma salida. Revisa los documentos ingresados."
        );
      }
      if (existingPassengerDocuments.has(documento)) {
        throw new ConvexError(
          "Esta persona ya tiene un asiento reservado para esta salida."
        );
      }
      selectedSeats.add(pasajero.asiento);
      passengerDocuments.add(documento);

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

    const tipoVehiculo = await ctx.db.get(vehicle.tipoVehiculoId);
    const tarifasServicio =
      viaje.tarifasServicio ??
      sugerirClasesServicio(
        vehicle.capacidad,
        tipoVehiculo?.nombre ?? "Bus",
        vehicle.asientosPiso1,
      ).map((clase) => ({
        ...clase,
        precio: viaje.precioPasaje ?? 0,
      }));
    const boletos = pasajeros.map((pasajero) => {
      const tarifa = tarifaParaAsiento(
        pasajero.asiento,
        tarifasServicio,
        viaje.precioPasaje,
      );
      if (!tarifa || !Number.isFinite(tarifa.precio) || tarifa.precio <= 0) {
        throw new ConvexError(
          `No hay una tarifa configurada para el asiento ${pasajero.asiento}. Contacta a la empresa.`,
        );
      }
      return { pasajero, tarifa };
    });
    const subtotal = boletos.reduce(
      (total, boleto) => total + boleto.tarifa.precio,
      0,
    );
    const { iva, total } = calcularTotalesPasajes(subtotal);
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
    const items = boletos.map(({ pasajero, tarifa }) => {
      const nombre = pasajero.nombre.trim();
      const documento = pasajero.documento.replace(/\D/g, "");
      return {
        viajeId,
        descripcion: `${viaje.origen} → ${viaje.destino} · ${tarifa.nombre} · Asiento ${pasajero.asiento} · ${nombre}`,
        cantidad: 1,
        precioUnitario: tarifa.precio,
        subtotal: tarifa.precio,
        asiento: pasajero.asiento,
        pasajeroNombre: nombre,
        pasajeroParentesco: pasajero.parentesco,
        pasajeroDocumento: documento,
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
          pasajeroNombre: pasajero.nombre.trim(),
          pasajeroParentesco: pasajero.parentesco,
          pasajeroDocumento: pasajero.documento.replace(/\D/g, ""),
          creadoEn: Date.now(),
        })
      )
    );

    return { facturaId, numero, total, cantidadPasajeros: pasajeros.length };
  },
});
