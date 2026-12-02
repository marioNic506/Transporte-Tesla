const IVA_INCLUIDO_PORCENTAJE = 0.13;

export function calcularTotalesPasajes(importeTotal: number) {
  const total = Math.round(importeTotal * 100) / 100;
  const iva = Math.round(total * IVA_INCLUIDO_PORCENTAJE * 100) / 100;

  return {
    importePasajes: total,
    iva,
    total,
  };
}
