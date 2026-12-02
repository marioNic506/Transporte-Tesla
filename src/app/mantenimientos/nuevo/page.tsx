"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ReactNode } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";

export default function NuevoMantenimientoPage() {
  const router = useRouter();
  const crear = useMutation(api.mantenimientos.crear);
  const vehiculos = useQuery(api.vehiculos.listar) ?? [];

  const [form, setForm] = useState<{
    vehiculoId: Id<"vehiculos"> | "";
    tipo: string;
    fecha: string;
    costo: string;
    descripcion: string;
    estado: "PENDIENTE" | "EN_CURSO" | "FINALIZADO";
  }>({
    vehiculoId: "",
    tipo: "",
    fecha: "",
    costo: "",
    descripcion: "",
    estado: "PENDIENTE",
  });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.vehiculoId || !form.tipo || !form.fecha) {
      toast.error("⚠️ Completa los campos obligatorios.");
      return;
    }

    await crear({
      vehiculoId: form.vehiculoId,
      tipo: form.tipo,
      fecha: form.fecha,
      costo: form.costo ? Number(form.costo) : undefined,
      descripcion: form.descripcion,
      estado: form.estado,
    });

    toast.success("✅ Mantenimiento creado correctamente");
    router.push("/mantenimientos");
  };

  return (
    <div className="min-h-screen bg-[#faf9f7] text-[#292524] p-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/mantenimientos" className="flex items-center gap-2 text-[#c62828] hover:text-[#b91c1c]">
          <ArrowLeft size={18} />
          Volver
        </Link>
        <h1 className="text-2xl font-bold">Nuevo Mantenimiento</h1>
      </div>

      <form
        onSubmit={onSubmit}
        className="bg-[#ffffff] border border-[#e7e5e4] rounded-2xl p-8 shadow-lg max-w-2xl mx-auto space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Field label="Vehículo *">
            <select
              value={form.vehiculoId}
              onChange={(e) =>
                setForm({
                  ...form,
                  vehiculoId: e.target.value as Id<"vehiculos"> | "",
                })
              }
              className="bg-[#f5f5f4] text-stone-800 rounded-lg p-2 w-full focus:ring-2 focus:ring-[#c62828]"
            >
              <option value="">Seleccionar...</option>
              {vehiculos.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.nombre}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Tipo *">
            <input
              type="text"
              value={form.tipo}
              onChange={(e) => setForm({ ...form, tipo: e.target.value })}
              placeholder="Ej: Cambio de aceite"
              className="bg-[#f5f5f4] text-stone-800 rounded-lg p-2 w-full focus:ring-2 focus:ring-[#c62828]"
              required
            />
          </Field>

          <Field label="Fecha *">
            <input
              type="date"
              value={form.fecha}
              onChange={(e) => setForm({ ...form, fecha: e.target.value })}
              className="bg-[#f5f5f4] text-stone-800 rounded-lg p-2 w-full focus:ring-2 focus:ring-[#c62828]"
              required
            />
          </Field>

          <Field label="Costo (opcional)">
            <input
              type="number"
              value={form.costo}
              onChange={(e) => setForm({ ...form, costo: e.target.value })}
              placeholder="Ej: 45000"
              className="bg-[#f5f5f4] text-stone-800 rounded-lg p-2 w-full focus:ring-2 focus:ring-[#c62828]"
            />
          </Field>
        </div>

        <Field label="Descripción">
          <textarea
            value={form.descripcion}
            onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            placeholder="Detalle del trabajo realizado o a realizar..."
            className="bg-[#f5f5f4] text-stone-800 rounded-lg p-2 w-full focus:ring-2 focus:ring-[#c62828] h-28 resize-none"
          />
        </Field>

        <Field label="Estado">
          <select
            value={form.estado}
            onChange={(e) =>
              setForm({
                ...form,
                estado: e.target.value as
                  | "PENDIENTE"
                  | "EN_CURSO"
                  | "FINALIZADO",
              })
            }
            className="bg-[#f5f5f4] text-stone-800 rounded-lg p-2 w-full focus:ring-2 focus:ring-[#c62828]"
          >
            <option value="PENDIENTE">Pendiente</option>
            <option value="EN_CURSO">En curso</option>
            <option value="FINALIZADO">Finalizado</option>
          </select>
        </Field>

        <button
          type="submit"
          className="flex items-center gap-2 px-5 py-2 bg-[#c62828] hover:bg-[#b91c1c] text-white rounded-lg font-semibold transition"
        >
          <Save size={18} />
          Guardar
        </button>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm text-[#78716c]">{label}</label>
      {children}
    </div>
  );
}
