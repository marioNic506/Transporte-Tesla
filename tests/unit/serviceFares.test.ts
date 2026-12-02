import { describe, expect, it } from "vitest";
import {
  precioMinimoServicio,
  sugerirClasesServicio,
  tarifaParaAsiento,
  validarTarifasServicio,
  type ServiceFare,
} from "../../convex/lib/serviceFares";

const tarifas: ServiceFare[] = [
  { nombre: " Cama  ", asientoDesde: 1, asientoHasta: 2, precio: 120 },
  { nombre: "Semicama", asientoDesde: 3, asientoHasta: 4, precio: 80 },
];

describe("service fares", () => {
  it("suggests and normalizes mixed service classes", () => {
    expect(sugerirClasesServicio(4, "Bus 2 cama semicama")).toEqual([
      { nombre: "Cama", asientoDesde: 1, asientoHasta: 2 },
      { nombre: "Semicama", asientoDesde: 3, asientoHasta: 4 },
    ]);
  });

  it("validates a complete, non-overlapping set of ranges", () => {
    expect(validarTarifasServicio(tarifas, 4)).toEqual([
      { nombre: "Cama", asientoDesde: 1, asientoHasta: 2, precio: 120 },
      { nombre: "Semicama", asientoDesde: 3, asientoHasta: 4, precio: 80 },
    ]);
    expect(() =>
      validarTarifasServicio(
        [{ nombre: "Cama", asientoDesde: 1, asientoHasta: 2, precio: 50 }],
        4,
      ),
    ).toThrow(/cubrir todos los asientos/);
    expect(() =>
      validarTarifasServicio(
        [
          { nombre: "Cama", asientoDesde: 1, asientoHasta: 3, precio: 50 },
          { nombre: "Cama", asientoDesde: 4, asientoHasta: 4, precio: 60 },
        ],
        4,
      ),
    ).toThrow(/nombre único/);
  });

  it("finds seat prices, legacy fallback, and minimum fare", () => {
    expect(tarifaParaAsiento(3, tarifas)?.precio).toBe(80);
    expect(tarifaParaAsiento(8, tarifas)).toBeUndefined();
    expect(tarifaParaAsiento(8, undefined, 40)).toEqual({
      nombre: "Servicio estándar",
      precio: 40,
    });
    expect(precioMinimoServicio(tarifas)).toBe(80);
    expect(precioMinimoServicio(undefined, 40)).toBe(40);
  });
});
