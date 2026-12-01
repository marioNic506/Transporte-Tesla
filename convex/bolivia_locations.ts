export const CIUDADES_POR_DEPARTAMENTO = [
  { departamento: "Chuquisaca", ciudades: ["Sucre", "Monteagudo"] },
  { departamento: "La Paz", ciudades: ["La Paz", "El Alto", "Copacabana"] },
  { departamento: "Cochabamba", ciudades: ["Cochabamba", "Quillacollo"] },
  { departamento: "Oruro", ciudades: ["Oruro"] },
  { departamento: "Potosí", ciudades: ["Potosí", "Uyuni", "Tupiza", "Villazón"] },
  { departamento: "Tarija", ciudades: ["Tarija", "Yacuiba", "Bermejo"] },
  {
    departamento: "Santa Cruz",
    ciudades: ["Santa Cruz de la Sierra", "Montero"],
  },
  { departamento: "Beni", ciudades: ["Trinidad", "Riberalta"] },
  { departamento: "Pando", ciudades: ["Cobija"] },
] as const;

export const sellerLocations = CIUDADES_POR_DEPARTAMENTO.flatMap(
  ({ departamento, ciudades }) =>
    ciudades.map((ciudad) => `${ciudad} · ${departamento}`),
);

export function isSellerLocation(value: string) {
  return sellerLocations.includes(value);
}
