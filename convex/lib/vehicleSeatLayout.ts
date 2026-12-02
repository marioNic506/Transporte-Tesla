export type VehicleSeatLayout = {
  floors: 2;
  lowerFloorSeats: number | undefined;
};

export function resolveVehicleSeatLayout(
  capacity: number | undefined,
  configuredLowerFloorSeats: number | undefined,
  vehicleTypeName: string,
): VehicleSeatLayout {
  const normalizedType = vehicleTypeName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
  // Use a declared bed-seat count to keep mixed-class buses aligned by floor.
  const declaredLowerFloorSeats = Number(
    normalizedType.match(/\b(\d+)\s*CAMA\b/)?.[1],
  );
  const isSeatCountValid = (seatCount: number | undefined): seatCount is number =>
    capacity !== undefined &&
    Number.isInteger(capacity) &&
    capacity > 1 &&
    seatCount !== undefined &&
    Number.isInteger(seatCount) &&
    seatCount > 0 &&
    seatCount < capacity;

  return {
    floors: 2,
    lowerFloorSeats: isSeatCountValid(declaredLowerFloorSeats)
      ? declaredLowerFloorSeats
      : isSeatCountValid(configuredLowerFloorSeats)
        ? configuredLowerFloorSeats
        : capacity !== undefined && Number.isInteger(capacity) && capacity > 1
          ? Math.ceil(capacity / 2)
          : undefined,
  };
}
