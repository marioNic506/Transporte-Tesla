"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import type { Id } from "../../../../convex/_generated/dataModel";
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
import { confirmDialog } from "@/components/ui/confirm-dialog";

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

export default function EditChoferPage() {
  const params = useParams();
  const id = params.id as Id<"choferes">;
  const router = useRouter();

  const chofer = useQuery(api.choferes.obtener, id ? { id } : "skip") ?? null;
  const actualizar = useMutation(api.choferes.actualizar);
  const eliminar = useMutation(api.choferes.eliminar);

  const [form, setForm] = useState({
    nombre: "",
    apellido: "",
    dni: "",
    telefono: "",
    licencia: "",
    estado: "ACTIVO" as "ACTIVO" | "INACTIVO",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const clearFieldError = (field: string) =>
    setFieldErrors((current) => ({ ...current, [field]: "" }));

  useEffect(() => {
    if (chofer) {
      setForm({
        nombre: chofer.nombre,
        apellido: chofer.apellido,
        dni: chofer.dni,
        telefono: chofer.telefono ?? "",
        licencia: chofer.licencia,
        estado: chofer.estado,
      });
    }
  }, [chofer]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    clearFieldError(e.target.name);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = choferSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(getFieldErrors(parsed.error));
      setError("Revisa los campos indicados antes de guardar.");
      return;
    }
    setFieldErrors({});
    setLoading(true);

    try {
      await actualizar({
        id,
        ...parsed.data,
        estado: form.estado,
      });
      router.push("/choferes");
    } catch (err) {
      setError(getConvexErrorMessage(err, "Error al actualizar el chofer."));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!await confirmDialog("¿Seguro que deseas eliminar este chofer?")) return;
    setLoading(true);
    try {
      await eliminar({ id });
      router.push("/choferes");
    } catch (cause) {
      setError(getConvexErrorMessage(cause, "Error al eliminar el chofer."));
    } finally {
      setLoading(false);
    }
  };

  if (!id)
    return (
      <div className="p-6 text-gray-500 dark:text-stone-600">
        ID de chofer inválido.
      </div>
    );

  if (!chofer)
    return (
      <div className="p-6 text-gray-500 dark:text-stone-600">
        Cargando información del chofer...
      </div>
    );

  return (
    <div className="min-h-screen bg-[#f8fafa] dark:bg-[#faf9f7] p-6 text-gray-900 dark:text-stone-800 transition-colors">
      <div className="max-w-2xl mx-auto bg-white dark:bg-[#ffffff] rounded-2xl shadow-lg border border-[#e1efef] dark:border-[#e7e5e4] p-8 transition-all">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-[#1a3b47] dark:text-[#292524]">
            Editar Chofer
          </h1>
          <Link
            href="/choferes"
            className="flex items-center gap-2 text-[#c62828] hover:text-[#b91c1c] transition"
          >
            <ArrowLeft size={18} /> Volver
          </Link>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-100 text-red-700 px-4 py-2 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Nombre y apellido */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nombre</label>
              <input
                type="text"
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                {...fieldErrorFor(fieldErrors, "nombre")}
                required
                className="w-full px-4 py-2 rounded-lg border border-[#d2e6e9] dark:border-[#d6d3d1] bg-white dark:bg-[#ffffff]"
              />
              {fieldErrors.nombre && <p id="nombre-error" className="mt-1 text-sm text-red-700">{fieldErrors.nombre}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Apellido</label>
              <input
                type="text"
                name="apellido"
                value={form.apellido}
                onChange={handleChange}
                {...fieldErrorFor(fieldErrors, "apellido")}
                required
                className="w-full px-4 py-2 rounded-lg border border-[#d2e6e9] dark:border-[#d6d3d1] bg-white dark:bg-[#ffffff]"
              />
              {fieldErrors.apellido && <p id="apellido-error" className="mt-1 text-sm text-red-700">{fieldErrors.apellido}</p>}
            </div>
          </div>

          {/* Cédula de identidad y licencia */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Cédula de identidad</label>
              <input
                type="text"
                name="dni"
                inputMode="numeric"
                value={form.dni}
                onChange={handleChange}
                {...fieldErrorFor(fieldErrors, "dni")}
                maxLength={18}
                title="Ingresa una CI boliviana o NIT válido."
                required
                className="w-full px-4 py-2 rounded-lg border border-[#d2e6e9] dark:border-[#d6d3d1] bg-white dark:bg-[#ffffff]"
              />
              {fieldErrors.dni && <p id="dni-error" className="mt-1 text-sm text-red-700">{fieldErrors.dni}</p>}
              <p className="mt-1 text-xs text-stone-500">CI de 5–10 dígitos con extensión opcional o NIT de 7–12 dígitos.</p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Licencia</label>
              <input
                type="text"
                name="licencia"
                value={form.licencia}
                onChange={handleChange}
                {...fieldErrorFor(fieldErrors, "licencia")}
                required
                className="w-full px-4 py-2 rounded-lg border border-[#d2e6e9] dark:border-[#d6d3d1] bg-white dark:bg-[#ffffff]"
              />
              {fieldErrors.licencia && <p id="licencia-error" className="mt-1 text-sm text-red-700">{fieldErrors.licencia}</p>}
            </div>
          </div>

          {/* Teléfono */}
          <div>
            <label className="block text-sm font-medium mb-1">Teléfono</label>
            <input
              type="text"
              name="telefono"
              value={form.telefono}
              onChange={handleChange}
              {...fieldErrorFor(fieldErrors, "telefono")}
              className="w-full px-4 py-2 rounded-lg border border-[#d2e6e9] dark:border-[#d6d3d1] bg-white dark:bg-[#ffffff]"
            />
            {fieldErrors.telefono && <p id="telefono-error" className="mt-1 text-sm text-red-700">{fieldErrors.telefono}</p>}
          </div>

          {/* Estado */}
          <div>
            <label className="block text-sm font-medium mb-1">Estado</label>
            <select
              name="estado"
              value={form.estado}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-lg border border-[#d2e6e9] dark:border-[#d6d3d1] bg-white dark:bg-[#ffffff]"
            >
              <option value="ACTIVO">Activo</option>
              <option value="INACTIVO">Inactivo</option>
            </select>
          </div>

          {/* Botones */}
          <div className="flex items-center justify-between mt-6">
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 text-red-600 hover:text-red-700 transition"
            >
              <Trash2 size={18} /> Eliminar
            </button>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#c62828] text-white font-medium hover:bg-[#b91c1c] transition-all disabled:opacity-60"
            >
              <Save size={18} />
              {loading ? "Guardando..." : "Guardar Cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
