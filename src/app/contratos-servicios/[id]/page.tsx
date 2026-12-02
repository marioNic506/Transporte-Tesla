"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useState, useEffect } from "react";
import { ArrowLeft, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import type { Id } from "../../../../convex/_generated/dataModel";
import { confirmDialog } from "@/components/ui/confirm-dialog";

export default function EditContratoPage() {
  const { id } = useParams<{ id: Id<"contratos_servicios"> }>();
  const router = useRouter();

  const contrato = useQuery(api.contratos_servicios.obtener, { id: id });
  const actualizar = useMutation(api.contratos_servicios.actualizar);
  const eliminar = useMutation(api.contratos_servicios.eliminar);
  const clientes = useQuery(api.clientes_ventas.listar, {}) ?? [];

  const tiposServicio = [
    "Transporte interdepartamental de pasajeros",
    "Traslado de personal",
    "Logística minera",
    "Alquiler de maquinaria",
    "Mantenimiento y soporte",
    "Gestión de residuos",
  ];

  type ContractForm = {
    estado: string;
    tipo: string;
    clienteId: Id<"clientes_ventas">;
    fechaInicio: string;
    fechaFin?: string;
    tarifaBase: number;
    notas?: string;
  };
  const [data, setData] = useState<ContractForm | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (contrato) setData(contrato);
  }, [contrato]);

  const handleChange = (key: string, value: string) => {
    setData((current) => (current ? { ...current, [key]: value } : current));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setLoading(true);
    try {
      await actualizar({ id: id, ...data });
      router.push("/contratos-servicios");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar el contrato."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!data)
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf9f7] text-[#292524]">
        Cargando contrato...
      </div>
    );

  return (
    <div className="min-h-screen bg-[#faf9f7] p-8 text-[#292524]">
      <div className="max-w-3xl mx-auto bg-[#ffffff] rounded-2xl border border-[#e7e5e4] shadow-lg p-8 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Editar Contrato</h1>
          <Link
            href="/contratos-servicios"
            className="flex items-center gap-2 text-[#c62828] hover:text-[#b91c1c]"
          >
            <ArrowLeft size={18} /> Volver
          </Link>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-2 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="grid gap-4">
          {/* Cliente */}
          <div>
            <label className="text-sm mb-1 block text-[#78716c]">Cliente</label>
            <select
              value={data.clienteId}
              onChange={(e) => handleChange("clienteId", e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            >
              {clientes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.alias && c.alias.trim() !== ""
                    ? `${c.alias} (${c.razonSocial})`
                    : c.razonSocial}
                </option>
              ))}
            </select>
          </div>

          {/* Tipo de servicio */}
          <div>
            <label className="text-sm mb-1 block text-[#78716c]">Tipo de servicio</label>
            <select
              value={data.tipo}
              onChange={(e) => handleChange("tipo", e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            >
              {tiposServicio.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <input
            type="number"
            value={data.tarifaBase}
            onChange={(e) => handleChange("tarifaBase", e.target.value)}
            placeholder="Tarifa base"
            className="px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="date"
              value={data.fechaInicio}
              onChange={(e) => handleChange("fechaInicio", e.target.value)}
              className="px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            />
            <input
              type="date"
              value={data.fechaFin || ""}
              onChange={(e) => handleChange("fechaFin", e.target.value)}
              className="px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
            />
          </div>

          <select
            value={data.estado}
            onChange={(e) => handleChange("estado", e.target.value)}
            className="px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
          >
            <option value="VIGENTE">VIGENTE</option>
            <option value="FINALIZADO">FINALIZADO</option>
            <option value="PENDIENTE">PENDIENTE</option>
          </select>

          <textarea
            value={data.notas || ""}
            onChange={(e) => handleChange("notas", e.target.value)}
            rows={3}
            placeholder="Notas"
            className="px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#c62828]"
          />

          <div className="flex items-center gap-3 mt-2">
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-[#c62828] hover:bg-[#b91c1c] text-white font-semibold disabled:opacity-60"
            >
              <Save size={18} className="inline-block mr-1" />
              Guardar cambios
            </button>
            <button
              type="button"
              onClick={async () => {
                if (
                  await confirmDialog("¿Seguro que deseas eliminar este contrato?")
                ) {
                  await eliminar({ id: id });
                  router.push("/contratos-servicios");
                }
              }}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold"
            >
              <Trash2 size={18} className="inline-block mr-1" />
              Eliminar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
