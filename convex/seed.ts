import { adminMutation as mutation } from "./authz";
import { v, ConvexError } from "convex/values";
import type { Id } from "./_generated/dataModel";

export const seedViajes = mutation({
  args: { precioPasaje: v.number() },
  handler: async ({ db }, { precioPasaje }) => {
    if (!Number.isFinite(precioPasaje) || precioPasaje <= 0) {
      throw new ConvexError("El precio por pasaje debe ser mayor que cero.");
    }

    // 1️⃣ Buscar datos base desde Convex
    const clientes = await db.query("clientes_ventas").collect();
    const choferes = await db.query("choferes").collect();
    const vehiculos = await db.query("vehiculos").collect();

    if (clientes.length === 0 || choferes.length === 0 || vehiculos.length === 0) {
      throw new Error("Faltan datos base: asegúrate de tener clientes, choferes y vehículos cargados.");
    }

    const destinos = [
      "Sucre",
      "Uyuni",
      "Oruro",
      "La Paz",
      "Cochabamba",
      "Santa Cruz de la Sierra",
      "Tarija",
      "Tupiza",
      "Villazón",
    ];

    // 3️⃣ Crear 15 viajes combinando registros existentes
    const viajes = Array.from({ length: 15 }).map(() => {
      const cliente = clientes[Math.floor(Math.random() * clientes.length)];
      const chofer = choferes[Math.floor(Math.random() * choferes.length)];
      const vehiculo = vehiculos[Math.floor(Math.random() * vehiculos.length)];

      const origen = "Potosí";
      const destino = destinos[Math.floor(Math.random() * destinos.length)];

      const estados = ["PENDIENTE", "EN_CURSO", "FINALIZADO", "CANCELADO"] as const;
      const estado = estados[Math.floor(Math.random() * estados.length)];

      return {
        clienteId: cliente._id as Id<"clientes_ventas">,
        choferId: chofer._id as Id<"choferes">,
        vehiculoId: vehiculo._id as Id<"vehiculos">,
        origen,
        destino,
        precioPasaje,
        fecha: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        horaSalida: "08:00",
        estado,
        creadoEn: Date.now(),
        actualizadoEn: Date.now(),
      };
    });

    // 4️⃣ Insertar todos
    for (const v of viajes) {
      await db.insert("viajes", v);
    }

    return `${viajes.length} viajes insertados correctamente`;
  },
});


export const seedClientesVentas = mutation(async ({ db }) => {
  const clientes = [
    {
      alias: "María",
      razonSocial: "María Quispe",
      cuit: "5842391",
      direccion: "Zona central",
      telefono: "71234567",
      email: "maria.quispe@example.com",
      provincia: "Potosí",
      ciudad: "Potosí",
      codigoPostal: "",
      estado: "ACTIVO" as const,
    },
    {
      alias: "Juan",
      razonSocial: "Juan Condori",
      cuit: "6321458",
      direccion: "Barrio San Roque",
      telefono: "72234568",
      email: "juan.condori@example.com",
      provincia: "Chuquisaca",
      ciudad: "Sucre",
      codigoPostal: "",
      estado: "ACTIVO" as const,
    },
    {
      alias: "Ana",
      razonSocial: "Ana Flores",
      cuit: "7258914",
      direccion: "Zona sur",
      telefono: "73234569",
      email: "ana.flores@example.com",
      provincia: "Oruro",
      ciudad: "Oruro",
      codigoPostal: "",
      estado: "ACTIVO" as const,
    },
    {
      alias: "Carlos",
      razonSocial: "Carlos Mamani",
      cuit: "5987342",
      direccion: "Zona central",
      telefono: "74234560",
      email: "carlos.mamani@example.com",
      provincia: "Cochabamba",
      ciudad: "Cochabamba",
      codigoPostal: "",
      estado: "ACTIVO" as const,
    },
    {
      alias: "Lucía",
      razonSocial: "Lucía Choque",
      cuit: "6842317",
      direccion: "Zona norte",
      telefono: "75234561",
      email: "lucia.choque@example.com",
      provincia: "La Paz",
      ciudad: "La Paz",
      codigoPostal: "",
      estado: "INACTIVO" as const,
    },
  ];

  for (const c of clientes) {
    await db.insert("clientes_ventas", {
      ...c,
      creadoPor: "seed-script",
      creadoEn: Date.now(),
      actualizadoEn: Date.now(),
    });
  }

  return `${clientes.length} pasajeros insertados correctamente`;
});
