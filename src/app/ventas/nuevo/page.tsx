import { redirect } from "next/navigation";

export default function LegacyNuevaVentaPage() {
  redirect("/facturas-ventas/nueva");
}