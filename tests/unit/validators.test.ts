import { describe, expect, it } from "vitest";
import {
  capacidadVehiculoSchema,
  ciNitBoliviaSchema,
  correoSchema,
  fieldErrorFor,
  getConvexErrorMessage,
  getFieldErrors,
  montoBobSchema,
  telefonoBoliviaSchema,
  trimmedText,
} from "../../src/lib/validators";
import { ConvexError } from "convex/values";
import { z } from "zod";

describe("validators", () => {
  it("normalizes whitespace and validates Bolivian identity and phone values", () => {
    expect(ciNitBoliviaSchema.parse(" 12345 ")).toBe("12345");
    expect(ciNitBoliviaSchema.safeParse("123").success).toBe(false);
    expect(telefonoBoliviaSchema.safeParse("+591 71234567").success).toBe(true);
    expect(telefonoBoliviaSchema.safeParse("51234567").success).toBe(false);
    expect(correoSchema.safeParse("").success).toBe(true);
  });

  it("coerces valid vehicle and currency values while rejecting invalid values", () => {
    expect(capacidadVehiculoSchema.parse("42")).toBe(42);
    expect(capacidadVehiculoSchema.safeParse("1").success).toBe(false);
    expect(montoBobSchema.parse("12.50")).toBe(12.5);
    expect(montoBobSchema.safeParse("12.555").success).toBe(false);
  });

  it("maps validation and Convex failures to accessible Spanish field errors", () => {
    const parsed = z.object({ nombre: trimmedText("Nombre", 2) }).safeParse({ nombre: " " });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const errors = getFieldErrors(parsed.error);
      expect(errors).toEqual({ nombre: "Nombre debe tener al menos 2 caracteres." });
      expect(fieldErrorFor(errors, "nombre")["aria-invalid"]).toBe(true);
    }

    expect(getConvexErrorMessage(new ConvexError("Sin permiso"), "Error")).toBe("Sin permiso");
    expect(getConvexErrorMessage(new Error("Uncaught Error: Falló"), "Error")).toBe("Falló");
  });
});
