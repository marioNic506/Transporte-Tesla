import { describe, expect, it } from "vitest";
import { calcularTotalesPasajes } from "../../convex/lib/ticketTotals";

describe("calcularTotalesPasajes", () => {
  it("rounds the subtotal and included tax to cents", () => {
    expect(calcularTotalesPasajes(100.005)).toEqual({
      importePasajes: 100.01,
      iva: 13,
      total: 100.01,
    });
  });

  it("keeps the existing included-tax behavior for zero and decimal amounts", () => {
    expect(calcularTotalesPasajes(0)).toEqual({
      importePasajes: 0,
      iva: 0,
      total: 0,
    });
    expect(calcularTotalesPasajes(52.5)).toEqual({
      importePasajes: 52.5,
      iva: 6.83,
      total: 52.5,
    });
  });
});
