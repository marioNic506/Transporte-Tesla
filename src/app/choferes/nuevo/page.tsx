"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import {
  ciNitBoliviaSchema,
  fieldErrorFor,
  getConvexErrorMessage,
  getFieldErrors,
  telefonoBoliviaSchema,
  trimmedText,
  type FieldErrors,
} from "@/lib/validators";
import { z } from "zod";

const choferSchema = z.object({
  nombre: trimmedText("El nombre", 2, 80),
  apellido: trimmedText("El apellido", 2, 80),
  dni: ciNitBoliviaSchema,
  telefono: z.string().trim().refine(
    (value) => value === "" || telefonoBoliviaSchema.safeParse(value).success,
    "Ingresa un celular boliviano válido de 8 dígitos que empiece con 6 o 7.",
  ),
  licencia: trimmedText("La licencia", 1, 40),
});

export default function NuevoChoferPage() {
  const router = useRouter();
  const crearChofer = useMutation(api.choferes.crear);

  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [dni, setDni] = useState("");
  const [telefono, setTelefono] = useState("");
  const [licencia, setLicencia] = useState("");
  const [estado, setEstado] = useState<"ACTIVO" | "INACTIVO">("ACTIVO");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const clearFieldError = (field: string) =>
    setFieldErrors((current) => ({ ...current, [field]: "" }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = choferSchema.safeParse({ nombre, apellido, dni, telefono, licencia });
    if (!parsed.success) {
      setFieldErrors(getFieldErrors(parsed.error));
      setError("Revisa los campos indicados antes de guardar.");
      return;
    }
    setFieldErrors({});
    setLoading(true);

    try {
      await crearChofer({
        ...parsed.data,
        estado,
      });
      router.push("/choferes");
    } catch (err) {
      setError(getConvexErrorMessage(err, "Error al guardar el chofer."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf9f7] text-[#292524] p-6">
      <div className="max-w-2xl mx-auto bg-[#ffffff] rounded-2xl shadow border border-[#d6d3d1] p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-[#1a3b47] dark:text-[#292524]">
            Nuevo Chofer
          </h1>
          <Link href="/choferes" className="px-3 py-1.5 rounded-lg border border-[#d6d3d1] bg-[#e7e5e4] hover:bg-[#d6d3d1]">
            <ArrowLeft size={18} /> Volver
          </Link>
        </div>

        {/* Formulario */}
        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-100 text-red-700 px-4 py-2 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Nombre y Apellido */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-[#57534e]">Nombre</label>
              <input
                type="text"
                value={nombre}
                {...fieldErrorFor(fieldErrors, "nombre")}
                onChange={(e) => {
                  setNombre(e.target.value);
                  clearFieldError("nombre");
                }}
                required
                className="w-full px-3 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:ring-2 focus:ring-[#c62828] focus:outline-none"
              />
              {fieldErrors.nombre && <p id="nombre-error" className="mt-1 text-sm text-red-700">{fieldErrors.nombre}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1 text-[#57534e]">Apellido</label>
              <input
                type="text"
                value={apellido}
                {...fieldErrorFor(fieldErrors, "apellido")}
                onChange={(e) => {
                  setApellido(e.target.value);
                  clearFieldError("apellido");
                }}
                required
                className="w-full px-3 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:ring-2 focus:ring-[#c62828] focus:outline-none"
              />
              {fieldErrors.apellido && <p id="apellido-error" className="mt-1 text-sm text-red-700">{fieldErrors.apellido}</p>}
            </div>
          </div>

          {/* Cédula de identidad y licencia */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-[#78716c]">Cédula de identidad</label>
              <input
                type="text"
                inputMode="numeric"
                value={dni}
                {...fieldErrorFor(fieldErrors, "dni")}
                onChange={(e) => {
                  setDni(e.target.value);
                  clearFieldError("dni");
                }}
                maxLength={18}
                title="Ingresa una CI boliviana o NIT válido."
                required
                className="w-full px-3 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800"
              />
              {fieldErrors.dni && <p id="dni-error" className="mt-1 text-sm text-red-700">{fieldErrors.dni}</p>}
              <p className="mt-1 text-xs text-stone-500">CI de 5–10 dígitos con extensión opcional o NIT de 7–12 dígitos.</p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-[#57534e]">Licencia</label>
              <input
                type="text"
                value={licencia}
                {...fieldErrorFor(fieldErrors, "licencia")}
                onChange={(e) => {
                  setLicencia(e.target.value);
                  clearFieldError("licencia");
                }}
                required
                className="w-full px-3 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800"
              />
              {fieldErrors.licencia && <p id="licencia-error" className="mt-1 text-sm text-red-700">{fieldErrors.licencia}</p>}
            </div>
          </div>

          {/* Teléfono */}
          <div>
            <label className="block text-sm font-medium mb-1 text-[#57534e]">Teléfono</label>
            <input
              type="text"
              value={telefono}
              {...fieldErrorFor(fieldErrors, "telefono")}
              onChange={(e) => {
                setTelefono(e.target.value);
                clearFieldError("telefono");
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800"
            />
            {fieldErrors.telefono && <p id="telefono-error" className="mt-1 text-sm text-red-700">{fieldErrors.telefono}</p>}
          </div>

          {/* Estado */}
          <div>
            <label className="block text-sm font-medium mb-1 text-[#57534e]">Estado</label>
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value as "ACTIVO" | "INACTIVO")}
              className="w-full px-3 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800"
            >
              <option value="ACTIVO">Activo</option>
              <option value="INACTIVO">Inactivo</option>
            </select>
          </div>

          {/* Botón */}
          <button type="submit" disabled={loading} className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] text-white font-medium transition disabled:opacity-60">
            <Save size={18} />
            {loading ? "Guardando..." : "Guardar Chofer"}
          </button>
        </form>
      </div>
    </div>
  );
}
