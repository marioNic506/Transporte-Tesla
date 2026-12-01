// convex/scripts/migrarVehiculos.ts
import { internalMutation } from "../_generated/server"; // ✅ ruta correcta
import type { MutationCtx } from "../_generated/server"; // ✅ tipos correctos
import { resolveVehicleSeatLayout } from "../lib/vehicleSeatLayout";

/**
 * 🧩 Script de migración de vehículos antiguos
 * Asigna tipoVehiculoId a los documentos que todavía tienen el campo 'tipo' (string).
 */
export const migrarVehiculos = internalMutation({
  args: {},
  handler: async (ctx: MutationCtx) => {
    const tipos = await ctx.db.query("tipos_vehiculo").collect();
    const vehiculos = await ctx.db.query("vehiculos").collect();
    let actualizados = 0;
    let omitidos = 0;

    for (const vehiculo of vehiculos) {
      const legacyTypeName = (
        vehiculo as typeof vehiculo & { tipo?: string }
      ).tipo;
      const legacyType = legacyTypeName
        ? tipos.find(
            (tipo) =>
              tipo.nombre.toLowerCase() === legacyTypeName.toLowerCase(),
          )
        : undefined;
      const tipoVehiculoId = vehiculo.tipoVehiculoId ?? legacyType?._id;
      const tipoVehiculo = tipos.find((tipo) => tipo._id === tipoVehiculoId);
      const seatLayout = resolveVehicleSeatLayout(
        vehiculo.capacidad,
        vehiculo.asientosPiso1,
        tipoVehiculo?.nombre ?? legacyTypeName ?? "",
      );

      if (!tipoVehiculoId || !seatLayout.lowerFloorSeats) {
        console.warn(
          `No se pudo migrar ${vehiculo.nombre}: falta tipo o una capacidad válida de dos pisos.`,
        );
        omitidos += 1;
        continue;
      }

      await ctx.db.patch(vehiculo._id, {
        tipoVehiculoId,
        pisos: 2,
        asientosPiso1: seatLayout.lowerFloorSeats,
        actualizadoEn: Date.now(),
      });
      actualizados += 1;
    }

    return { actualizados, omitidos };
  },
});
