"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { useRouter } from "next/navigation";
import { useState, useEffect, use } from "react";

// Selectores asíncronos
import SelectCategoria from "@/components/selectores/SelectCategoria";
import SelectMarca from "@/components/selectores/SelectMarca";
import SelectVehiculo from "@/components/selectores/SelectVehiculo";
import SelectModelo from "@/components/selectores/SelectModelo";

export default function EditarRepuestoPage({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const router = useRouter();
  const { codigo } = use(params); // unwrap Promise (app router)
  const repuesto = useQuery(api.repuestos.obtenerPorCodigo, { codigo });

  const actualizarRepuestoPorCodigo = useMutation(api.repuestos.actualizarPorCodigo);

  // Estado del form (strings compatibles con tu API)
  const [form, setForm] = useState({
    nombre: "",
    descripcion: "",
    
    marca: "",
    modeloCompatible: "",
    categoria: "",
    vehiculo: "",
  });

  // ids para filtros dependientes
  const [marcaId, setMarcaId] = useState<string | undefined>(undefined);
  const [vehiculoId, setVehiculoId] = useState<string | undefined>(undefined);
  const [categoriaId, setCategoriaId] = useState<string | undefined>(undefined);
  const [modeloId, setModeloId] = useState<string | undefined>(undefined);

  const [loading, setLoading] = useState(false);

  // Cargar datos al montar / actualizar query
  useEffect(() => {
    if (repuesto) {
      setForm({
        nombre: repuesto.nombre ?? "",
        descripcion: repuesto.descripcion ?? "",
        
        marca: repuesto.marca ?? "",
        modeloCompatible: repuesto.modeloCompatible ?? "",
        categoria: repuesto.categoria ?? "",
        vehiculo: repuesto.vehiculo ?? "",
      });
      // si ya guardás ids en el doc, podés precargar:
      setMarcaId(repuesto.marcaId);
      setVehiculoId(repuesto.vehiculoId);
      setCategoriaId(repuesto.categoriaId);
      setModeloId(repuesto.modeloId);
    }
  }, [repuesto]);

  // Handlers
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === "precioUnitario" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim()) {
      alert("El nombre es obligatorio");
      return;
    }
    setLoading(true);
    try {
      await actualizarRepuestoPorCodigo({ codigo, ...form });
      alert("Repuesto actualizado ✅");
      router.push("/repuestos");
    } catch (err) {
      console.error(err);
      alert("❌ Error al actualizar");
    } finally {
      setLoading(false);
    }
  };

  // Estados de carga
  if (repuesto === undefined)
    return (
      <main className="min-h-screen bg-[#faf9f7] text-[#292524] p-6 flex items-center justify-center">
        <div className="h-24 w-1/2 max-w-xl rounded-xl bg-[#ffffff] border border-[#d6d3d1] animate-pulse" />
      </main>
    );
  if (repuesto === null)
    return (
      <main className="min-h-screen bg-[#faf9f7] text-[#292524] p-6 flex items-center justify-center">
        <p className="text-[#57534e]">No se encontró el repuesto.</p>
      </main>
    );

  return (
    <main className="min-h-screen bg-[#faf9f7] text-[#292524] p-6">
      <article className="max-w-3xl mx-auto bg-[#ffffff] rounded-xl border border-[#d6d3d1] p-6 shadow-sm">
        <h1 className="text-2xl font-bold mb-6">✏️ Editar repuesto</h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-5">
            <Field label="Código">
              <Input value={codigo} disabled />
            </Field>

            <Field label="Nombre">
              <Input
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                required
              />
            </Field>

            <Field label="Descripción" className="flex-1 min-w-[260px]">
              <Textarea
                name="descripcion"
                value={form.descripcion}
                onChange={handleChange}
                rows={3}
              />
            </Field>

            {/* Selectores asíncronos */}
            <SelectCategoria
              valueName={form.categoria}
              onPick={(nombre, id) => {
                setForm((p) => ({ ...p, categoria: nombre }));
                setCategoriaId(id);
              }}
            />
            <SelectMarca
              valueName={form.marca}
              onPick={(nombre, id) => {
                setForm((p) => ({ ...p, marca: nombre }));
                setMarcaId(id);
                setForm((p) => ({ ...p, vehiculo: "", modeloCompatible: "" }));
                setVehiculoId(undefined);
                setModeloId(undefined);
              }}
            />
            <SelectVehiculo
              valueName={form.vehiculo}
              marcaNombre={form.marca}
              onPick={(nombre, id) => {
                setForm((p) => ({ ...p, vehiculo: nombre }));
                setVehiculoId(id);
                setForm((p) => ({ ...p, modeloCompatible: "" }));
                setModeloId(undefined);
              }}
            />
            <SelectModelo
              valueName={form.modeloCompatible}
              marcaId={marcaId ?? null}
              vehiculoId={vehiculoId ?? null}
              onPick={(nombre, id) => {
                setForm((p) => ({ ...p, modeloCompatible: nombre }));
                setModeloId(id);
              }}
            />

            
          </div>

          {/* Botonera */}
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#e7e5e4] hover:bg-[#d6d3d1] text-[#292524]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-6 py-2.5 rounded-lg text-white font-semibold shadow transition ${
                loading ? "bg-gray-400" : "bg-[#b91c1c] hover:bg-[#991b1b]"
              }`}
            >
              {loading ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>
      </article>
    </main>
  );
}

/* ---------- Helpers ---------- */

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col flex-1 min-w-[220px] ${className}`}>
      <label className="text-sm font-medium text-[#57534e] mb-1">
        {label}
      </label>
      {children}
    </div>
  );
}

function Input({
  type = "text",
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type={type}
      {...props}
      className={[
        "border border-[#d6d3d1]",
        "bg-[#ffffff]",
        "text-stone-800",
        "placeholder-stone-500",
        "caret-current",
        "rounded-lg px-3 py-2 w-full text-sm shadow-sm",
        "focus:ring-2 focus:ring-[#c62828] focus:outline-none",
        className,
      ].join(" ")}
    />
  );
}

function Textarea({
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={[
        "border border-[#d6d3d1]",
        "bg-[#ffffff]",
        "text-stone-800",
        "placeholder-stone-500",
        "caret-current",
        "rounded-lg px-3 py-2 w-full text-sm shadow-sm",
        "focus:ring-2 focus:ring-[#c62828] focus:outline-none",
        "resize-y",
        className,
      ].join(" ")}
    />
  );
}
