import { redirect } from "next/navigation";

export default async function LegacyVentaDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/facturas-ventas/${encodeURIComponent(id)}`);
}