export type ServiceFare = {
  nombre: string;
  asientoDesde: number;
  asientoHasta: number;
  precio: number;
};

export type ServiceRange = Omit<ServiceFare, "precio">;

export function sugerirClasesServicio(
  capacidad: number,
  tipoVehiculoNombre: string,
  asientosPiso1?: number,
): ServiceRange[] {
  if (!Number.isInteger(capacidad) || capacidad < 1) return [];

  const nombreNormalizado = tipoVehiculoNombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
  const camaDeclarada = Number(
    nombreNormalizado.match(/\b(\d+)\s*CAMA\b/)?.[1],
  );
  const tieneCama = /\bCAMA\b/.test(nombreNormalizado);

  if (nombreNormalizado.includes("SEMICAMA") && tieneCama) {
    const asientosCama: number | undefined =
      Number.isInteger(camaDeclarada) && camaDeclarada > 0 && camaDeclarada < capacidad
        ? camaDeclarada
        : asientosPiso1;
    if (
      typeof asientosCama === "number" &&
      Number.isInteger(asientosCama) &&
      asientosCama > 0 &&
      asientosCama < capacidad
    ) {
      return [
        { nombre: "Cama", asientoDesde: 1, asientoHasta: asientosCama },
        {
          nombre: "Semicama",
          asientoDesde: asientosCama + 1,
          asientoHasta: capacidad,
        },
      ];
    }
  }

  const nombreServicio = nombreNormalizado.includes("LEITO")
    ? "Leito"
    : nombreNormalizado.includes("SEMICAMA")
      ? "Semicama"
      : tieneCama
        ? "Cama"
        : "Servicio estándar";

  return [{ nombre: nombreServicio, asientoDesde: 1, asientoHasta: capacidad }];
}

export function validarTarifasServicio(
  tarifas: ServiceFare[] | undefined,
  capacidad: number,
): ServiceFare[] | undefined {
  if (tarifas === undefined) return undefined;
  if (!tarifas.length) {
    throw new Error("Configura al menos una clase de servicio.");
  }
  if (!Number.isInteger(capacidad) || capacidad < 1) {
    throw new Error("El bus debe tener una capacidad válida.");
  }

  const nombres = new Set<string>();
  const ordenadas = tarifas
    .map((tarifa) => {
      const nombre = tarifa.nombre.trim().replace(/\s+/g, " ");
      const clave = nombre.toLocaleLowerCase();
      if (!nombre || nombre.length > 40 || nombres.has(clave)) {
        throw new Error("Cada clase de servicio debe tener un nombre único de hasta 40 caracteres.");
      }
      if (
        !Number.isInteger(tarifa.asientoDesde) ||
        !Number.isInteger(tarifa.asientoHasta) ||
        tarifa.asientoDesde < 1 ||
        tarifa.asientoHasta < tarifa.asientoDesde ||
        tarifa.asientoHasta > capacidad
      ) {
        throw new Error(`El rango de asientos de ${nombre} no es válido.`);
      }
      if (!Number.isFinite(tarifa.precio) || tarifa.precio <= 0) {
        throw new Error(`Ingresa una tarifa válida para ${nombre}.`);
      }

      nombres.add(clave);
      return { ...tarifa, nombre };
    })
    .sort((a, b) => a.asientoDesde - b.asientoDesde);

  let siguienteAsiento = 1;
  for (const tarifa of ordenadas) {
    if (tarifa.asientoDesde !== siguienteAsiento) {
      throw new Error("Los rangos de servicio deben cubrir cada asiento una sola vez, sin cruces ni espacios.");
    }
    siguienteAsiento = tarifa.asientoHasta + 1;
  }
  if (siguienteAsiento !== capacidad + 1) {
    throw new Error("Los rangos de servicio deben cubrir todos los asientos del bus.");
  }

  return ordenadas;
}

export function tarifaParaAsiento(
  asiento: number,
  tarifas: ServiceFare[] | undefined,
  precioLegado?: number,
): Pick<ServiceFare, "nombre" | "precio"> | undefined {
  const tarifa = tarifas?.find(
    (item) => asiento >= item.asientoDesde && asiento <= item.asientoHasta,
  );
  if (tarifa) return { nombre: tarifa.nombre, precio: tarifa.precio };
  if (tarifas?.length) return undefined;
  if (precioLegado && Number.isFinite(precioLegado) && precioLegado > 0) {
    return { nombre: "Servicio estándar", precio: precioLegado };
  }
  return undefined;
}

export function precioMinimoServicio(
  tarifas: ServiceFare[] | undefined,
  precioLegado?: number,
): number {
  return tarifas?.length
    ? Math.min(...tarifas.map((tarifa) => tarifa.precio))
    : precioLegado ?? 0;
}
