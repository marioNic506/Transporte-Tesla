import { describe, expect, it } from "vitest";
import { resolveVehicleSeatLayout } from "../../convex/lib/vehicleSeatLayout";

describe("resolveVehicleSeatLayout", () => {
  it("prefers declared lower-floor seats, then configured seats, then a balanced layout", () => {
    expect(resolveVehicleSeatLayout(40, 18, "Bus 20 cama")).toEqual({
      floors: 2,
      lowerFloorSeats: 20,
    });
    expect(resolveVehicleSeatLayout(40, 18, "Bus")).toEqual({
      floors: 2,
      lowerFloorSeats: 18,
    });
    expect(resolveVehicleSeatLayout(5, undefined, "Bus")).toEqual({
      floors: 2,
      lowerFloorSeats: 3,
    });
  });

  it("rejects invalid configured layouts", () => {
    expect(resolveVehicleSeatLayout(1, 1, "Bus").lowerFloorSeats).toBeUndefined();
    expect(resolveVehicleSeatLayout(10, 10, "Bus").lowerFloorSeats).toBe(5);
    expect(resolveVehicleSeatLayout(undefined, 3, "Bus").lowerFloorSeats).toBeUndefined();
  });
});
