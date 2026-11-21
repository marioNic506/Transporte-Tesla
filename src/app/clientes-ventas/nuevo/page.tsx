"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";

export default function NuevoClienteVentas() {
  const router = useRouter();
  const crear = useMutation(api.clientes_ventas.crear);

  // 🧱 Estados del formulario
  const [alias, setAlias] = useState("");
  const [razonSocial, setRazonSocial] = useState("");
  const [cuit, setCuit] = useState("");
  const [direccion, setDireccion] = useState("");
  const [telefono, setTelefono] = useState("");
  const [email, setEmail] = useState("");
  const [provincia, setProvincia] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [codigoPostal, setCodigoPostal] = useState("");
  const [estado, setEstado] = useState<"ACTIVO" | "INACTIVO">("ACTIVO");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!razonSocial || !cuit || !direccion || !telefono) {
      setError("Por favor completa todos los campos obligatorios (*).");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await crear({
        alias,
        razonSocial,
        cuit,
        direccion,
        telefono,
        email,
        provincia,
        ciudad,
        codigoPostal,
        estado,
      });

      router.push("/clientes-ventas");
    } catch (err) {
      console.error("❌ Error en crear cliente:", err);
      setError(
        err instanceof Error
          ? err.message.replace(/^Uncaught Error:\s*/, "")
          : "Error al guardar el pasajero.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf9f7] p-8 text-stone-800">
      <div className="max-w-3xl mx-auto bg-white rounded-xl p-8 border border-stone-200 border-t-4 border-t-[#c62828] shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">Transporte Tesla · Potosí</p>
            <h1 className="text-2xl font-bold text-stone-900">Registrar pasajero</h1>
          </div>
          <Link
            href="/clientes-ventas"
            className="flex items-center gap-2 text-red-700 hover:text-red-900"
          >
            <ArrowLeft size={18} /> Volver
          </Link>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 border border-red-200 px-4 py-2 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid gap-4">
          {/* Nombre */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm mb-1 block text-stone-700">Nombre para el boleto (opcional)</label>
              <input
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                placeholder="Ej.: María"
              />
            </div>
            <div>
              <label className="text-sm mb-1 block text-stone-700">Nombre completo *</label>
              <input
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={razonSocial}
                onChange={(e) => setRazonSocial(e.target.value)}
              />
            </div>
          </div>

          {/* Documento + Teléfono */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm mb-1 block text-stone-700">Cédula de identidad / NIT *</label>
              <input
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={cuit}
                onChange={(e) => setCuit(e.target.value)}
                placeholder="Número de documento boliviano"
              />
            </div>
            <div>
              <label className="text-sm mb-1 block text-stone-700">Celular *</label>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="Ej.: 7XXXXXXX"
              />
            </div>
          </div>

          {/* Dirección + Email */}
          <div>
            <label className="text-sm mb-1 block">Dirección *</label>
            <input
              className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm mb-1 block">Correo electrónico</label>
            <input
              type="email"
              className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="cliente@empresa.com"
            />
          </div>

          {/* Provincia + Ciudad + CP */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm mb-1 block text-stone-700">Departamento</label>
              <input
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={provincia}
                onChange={(e) => setProvincia(e.target.value)}
                placeholder="Ej.: Potosí"
              />
            </div>
            <div>
              <label className="text-sm mb-1 block text-stone-700">Ciudad</label>
              <input
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
                placeholder="Ej.: Potosí"
              />
            </div>
            <div>
              <label className="text-sm mb-1 block text-stone-700">Código postal (opcional)</label>
              <input
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={codigoPostal}
                onChange={(e) => setCodigoPostal(e.target.value)}
              />
            </div>
          </div>

          {/* Estado */}
          <div>
            <label className="text-sm mb-1 block">Estado</label>
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value as "ACTIVO" | "INACTIVO")}
              className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
            >
              <option value="ACTIVO">ACTIVO</option>
              <option value="INACTIVO">INACTIVO</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#c62828] hover:bg-[#a61f1f] text-white font-semibold transition disabled:opacity-60"
          >
            <Save size={18} />
            {loading ? "Guardando..." : "Guardar pasajero"}
          </button>
        </form>
      </div>
    </div>
  );
}
