import {
  sugerirClasesServicio,
  type ServiceFare,
} from "@convex/lib/serviceFares";

export type ServiceFareDraft = {
  nombre: string;
  asientoDesde: string;
  asientoHasta: string;
  precio: string;
};

export function crearTarifasSugeridas(
  capacidad: number,
  tipoVehiculoNombre: string,
  asientosPiso1?: number,
  precioLegado?: number,
): ServiceFareDraft[] {
  const tarifaAnterior =
    precioLegado && Number.isFinite(precioLegado) && precioLegado > 0
      ? String(precioLegado)
      : "";
  return sugerirClasesServicio(
    capacidad,
    tipoVehiculoNombre,
    asientosPiso1,
  ).map((clase) => ({
    nombre: clase.nombre,
    asientoDesde: String(clase.asientoDesde),
    asientoHasta: String(clase.asientoHasta),
    precio: tarifaAnterior,
  }));
}

export function convertirTarifasServicio(
  tarifas: ServiceFareDraft[],
): ServiceFare[] {
  return tarifas.map((tarifa) => ({
    nombre: tarifa.nombre.trim(),
    asientoDesde: Number(tarifa.asientoDesde),
    asientoHasta: Number(tarifa.asientoHasta),
    precio: Number(tarifa.precio),
  }));
}
