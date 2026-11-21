"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!nombre.trim() || !apellido.trim() || !dni.trim()) {
      setError("Por favor completa todos los campos obligatorios.");
      setLoading(false);
      return;
    }

    try {
      await crearChofer({
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        dni: dni.trim(),
        telefono: telefono.trim(),
        licencia: licencia.trim(),
        estado,
      });
      router.push("/choferes");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al guardar el chofer."
      );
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
        <form onSubmit={handleSubmit} className="space-y-4">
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
                onChange={(e) => setNombre(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:ring-2 focus:ring-[#c62828] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1 text-[#57534e]">Apellido</label>
              <input
                type="text"
                value={apellido}
                onChange={(e) => setApellido(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:ring-2 focus:ring-[#c62828] focus:outline-none"
              />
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
                onChange={(e) => setDni(e.target.value)}
                pattern="[0-9]{7,8}"
                maxLength={8}
                title="Ingresa la CI real de 7 u 8 dígitos."
                required
                className="w-full px-3 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800"
              />
              <p className="mt-1 text-xs text-stone-500">Solo números, 7 u 8 dígitos.</p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-[#57534e]">Licencia</label>
              <input
                type="text"
                value={licencia}
                onChange={(e) => setLicencia(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800"
              />
            </div>
          </div>

          {/* Teléfono */}
          <div>
            <label className="block text-sm font-medium mb-1 text-[#57534e]">Teléfono</label>
            <input
              type="text"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#d6d3d1] bg-[#ffffff] text-stone-800"
            />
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
