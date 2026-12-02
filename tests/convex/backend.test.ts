import { convexTest } from "convex-test";
import { generateKeyPairSync } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import schema from "../../convex/schema";
import { api } from "../../convex/_generated/api";
import { hashCode } from "../../convex/_auth_helpers";

const modules = import.meta.glob("../../convex/**/*.ts");
const originalJwtPrivateKey = process.env.JWT_PRIVATE_KEY;
const originalConvexSiteUrl = process.env.CONVEX_SITE_URL;
beforeAll(() => {
  process.env.JWT_PRIVATE_KEY = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  }).privateKey;
  process.env.CONVEX_SITE_URL = "http://127.0.0.1:3211";
});
afterAll(() => {
  if (originalJwtPrivateKey === undefined) delete process.env.JWT_PRIVATE_KEY;
  else process.env.JWT_PRIVATE_KEY = originalJwtPrivateKey;
  if (originalConvexSiteUrl === undefined) delete process.env.CONVEX_SITE_URL;
  else process.env.CONVEX_SITE_URL = originalConvexSiteUrl;
});
const futureDate = () => {
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
};

async function seedBusAndDriver(t: ReturnType<typeof convexTest>) {
  return t.run(async (ctx) => {
    const typeId = await ctx.db.insert("tipos_vehiculo", {
      nombre: "Bus",
      creadoEn: Date.now(),
    });
    const brandId = await ctx.db.insert("marcas_vehiculos", {
      nombre: "Marca",
      slug: "marca",
      creadoEn: Date.now(),
      actualizadoEn: Date.now(),
    });
    const driverId = await ctx.db.insert("choferes", {
      nombre: "Ana",
      apellido: "Chofer",
      dni: "12345678",
      licencia: "ABC",
      estado: "ACTIVO",
      creadoEn: Date.now(),
    });
    const vehicleId = await ctx.db.insert("vehiculos", {
      nombre: "Bus de prueba",
      marcaVehiculoId: brandId,
      tipoVehiculoId: typeId,
      capacidad: 4,
      estado: "OPERATIVO",
      creadoEn: Date.now(),
      actualizadoEn: Date.now(),
    });
    return { typeId, driverId, vehicleId };
  });
}

async function seedCustomer(
  t: ReturnType<typeof convexTest>,
  userId: string,
  document: string,
) {
  return t.run((ctx) =>
    ctx.db.insert("clientes_ventas", {
      userId: userId as never,
      razonSocial: `Cliente ${document}`,
      cuit: document,
      direccion: "Calle 1",
      estado: "ACTIVO",
      creadoEn: Date.now(),
      actualizadoEn: Date.now(),
    }),
  );
}

async function seedTrip(
  t: ReturnType<typeof convexTest>,
  vehicleId: string,
  driverId: string,
  overrides: Record<string, unknown> = {},
) {
  return t.run((ctx) =>
    ctx.db.insert("viajes", {
      vehiculoId: vehicleId as never,
      choferId: driverId as never,
      origen: "Potosí",
      destino: "Uyuni",
      fecha: futureDate(),
      horaSalida: "10:00",
      estado: "PENDIENTE",
      precioPasaje: 52.5,
      creadoEn: Date.now(),
      ...overrides,
    } as never),
  );
}

function assertRejected(promise: Promise<unknown>, message: RegExp) {
  return expect(promise).rejects.toThrow(message);
}

describe("Convex backend contracts", () => {
  it("prevents two customers from reserving an already occupied seat", async () => {
    const t = convexTest(schema, modules);
    const userA = await t.run((ctx) =>
      ctx.db.insert("users", { role: "cliente", email: "a@example.com" }),
    );
    const userB = await t.run((ctx) =>
      ctx.db.insert("users", { role: "cliente", email: "b@example.com" }),
    );
    const customerA = await seedCustomer(t, userA, "12345678");
    await seedCustomer(t, userB, "87654321");
    const { vehicleId, driverId } = await seedBusAndDriver(t);
    const tripId = await seedTrip(t, vehicleId, driverId);
    const invoiceId = await t.run((ctx) =>
      ctx.db.insert("facturas_ventas", {
        clienteId: customerA,
        numero: "PT0100000001",
        tipoComprobante: "FACTURA_B",
        fecha: "2026-01-01",
        hora: "10:00",
        items: [],
        subtotal: 52.5,
        iva: 6.83,
        total: 52.5,
        estado: "PENDIENTE",
        creadoEn: Date.now(),
        actualizadoEn: Date.now(),
      }),
    );
    await t.run((ctx) =>
      ctx.db.insert("pasajes", {
        viajeId: tripId,
        asiento: 1,
        facturaId: invoiceId,
        clienteId: customerA,
        pasajeroDocumento: "12345678",
        creadoEn: Date.now(),
      }),
    );

    await assertRejected(
      t.withIdentity({ subject: userB }).mutation(api.portal_cliente.reservarAsiento, {
        viajeId: tripId,
        pasajeros: [{ asiento: 1, nombre: "Luis", parentesco: "Yo mismo/a", documento: "87654321" }],
      }),
      /asiento 1 ya fue reservado/,
    );
  });

  it("requires admin authentication for trip creation and rejects invalid trips", async () => {
    const t = convexTest(schema, modules);
    const { vehicleId, driverId } = await seedBusAndDriver(t);
    const tripArgs = {
      choferId: driverId,
      vehiculoId: vehicleId,
      origen: "Potosí",
      destino: "Uyuni",
      precioPasaje: 52.5,
      fecha: futureDate(),
      horaSalida: "10:00",
    };

    await assertRejected(
      t.mutation(api.viajes.crear, tripArgs),
      /Inicia sesión|permiso/,
    );
    const adminId = await t.run((ctx) =>
      ctx.db.insert("users", { role: "admin", email: "admin@example.com" }),
    );
    await assertRejected(
      t.withIdentity({ subject: adminId }).mutation(api.viajes.crear, {
        ...tripArgs,
        destino: "Potosí",
      }),
      /origen y el destino deben ser diferentes/,
    );
  });

  it("scopes customer purchase history to the signed-in customer", async () => {
    const t = convexTest(schema, modules);
    const userA = await t.run((ctx) =>
      ctx.db.insert("users", { role: "cliente", email: "a@example.com" }),
    );
    const userB = await t.run((ctx) =>
      ctx.db.insert("users", { role: "cliente", email: "b@example.com" }),
    );
    const customerA = await seedCustomer(t, userA, "12345678");
    const customerB = await seedCustomer(t, userB, "87654321");
    const { vehicleId, driverId } = await seedBusAndDriver(t);
    const tripId = await seedTrip(t, vehicleId, driverId);
    const createInvoice = (clienteId: typeof customerA, numero: string) =>
      t.run((ctx) =>
        ctx.db.insert("facturas_ventas", {
          clienteId,
          numero,
          tipoComprobante: "FACTURA_B",
          fecha: "2026-01-01",
          hora: "10:00",
          items: [{
            viajeId: tripId,
            descripcion: "Potosí → Uyuni",
            cantidad: 1,
            precioUnitario: 52.5,
            subtotal: 52.5,
            asiento: 1,
          }],
          subtotal: 52.5,
          iva: 6.83,
          total: 52.5,
          estado: "PENDIENTE",
          creadoEn: Date.now(),
          actualizadoEn: Date.now(),
        }),
      );
    await createInvoice(customerA, "PT0100000001");
    await createInvoice(customerB, "PT0100000002");

    const purchases = await t.withIdentity({ subject: userA }).query(
      api.portal_cliente.misCompras,
      {},
    );
    expect(purchases).toHaveLength(1);
    expect(purchases[0].numero).toBe("PT0100000001");
  });

  it("blocks sellers whose contract has been terminated", async () => {
    const t = convexTest(schema, modules);
    const adminId = await t.run((ctx) =>
      ctx.db.insert("users", { role: "admin", email: "admin@example.com" }),
    );
    const sellerId = await t.run((ctx) =>
      ctx.db.insert("users", {
        role: "vendedor",
        email: "seller@example.com",
        sellerStatus: "active",
      }),
    );
    await t.withIdentity({ subject: adminId }).mutation(
      api.admin_auth.terminateSellerContract,
      { userId: sellerId },
    );

    await assertRejected(
      t.withIdentity({ subject: sellerId }).query(api.clientes_ventas.listar, {}),
      /contrato fue finalizado/,
    );
  });

  it("rejects reusing a seller invitation during signup", async () => {
    const t = convexTest(schema, modules);
    const adminId = await t.run((ctx) =>
      ctx.db.insert("users", { role: "admin", email: "admin@example.com" }),
    );
    const code = "one-time-seller-invitation";
    await t.run(async (ctx) => {
      await ctx.db.insert("seller_invitations", {
        codeHash: await hashCode(code),
        createdBy: adminId,
        createdAt: Date.now(),
      });
    });
    const signup = (email: string) =>
      t.action(api.auth.signIn, {
        provider: "password",
        params: {
          flow: "signUp",
          email,
          password: "ValidPassword123!",
          accountType: "vendedor",
          invitationCode: code,
          name: "Vendedor Test",
          phone: "71234567",
          documentNumber: "12345678",
          address: "Calle 1",
          sellerLocation: "Potosí · Potosí",
        },
      });
    await signup("seller-one@example.com");
    await assertRejected(signup("seller-two@example.com"), /ya fue usado/);
  });

  it("enforces valid journey state transitions", async () => {
    const t = convexTest(schema, modules);
    const adminId = await t.run((ctx) =>
      ctx.db.insert("users", { role: "admin", email: "admin@example.com" }),
    );
    const { vehicleId, driverId } = await seedBusAndDriver(t);
    const tripId = await seedTrip(t, vehicleId, driverId);
    const admin = t.withIdentity({ subject: adminId });

    await admin.mutation(api.viajes.actualizar, { id: tripId, estado: "EN_CURSO" });
    await assertRejected(
      admin.mutation(api.viajes.actualizar, { id: tripId, estado: "PENDIENTE" }),
      /no puede volver a pendiente/,
    );
    await admin.mutation(api.viajes.actualizar, { id: tripId, estado: "CANCELADO" });
    await assertRejected(
      admin.mutation(api.viajes.actualizar, { id: tripId, estado: "EN_CURSO" }),
      /no se puede reabrir/,
    );
  });

  it("keeps legacy single-fare and new single-class trip prices equivalent", async () => {
    const t = convexTest(schema, modules);
    const customerId = await t.run((ctx) =>
      ctx.db.insert("users", { role: "cliente", email: "customer@example.com" }),
    );
    await seedCustomer(t, customerId, "12345678");
    const { vehicleId, driverId } = await seedBusAndDriver(t);
    await seedTrip(t, vehicleId, driverId, { origen: "Potosí", destino: "Uyuni" });
    await seedTrip(t, vehicleId, driverId, {
      origen: "Potosí",
      destino: "Tupiza",
      tarifasServicio: [{ nombre: "Servicio estándar", asientoDesde: 1, asientoHasta: 4, precio: 52.5 }],
    });

    const departures = await t.withIdentity({ subject: customerId }).query(
      api.portal_cliente.salidasDisponibles,
      {},
    );
    expect(departures).toHaveLength(2);
    expect(departures.map(({ precioPasaje, total }) => [precioPasaje, total])).toEqual([
      [52.5, 52.5],
      [52.5, 52.5],
    ]);
  });
});
