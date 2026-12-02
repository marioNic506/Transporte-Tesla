"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import {
  ciNitBoliviaSchema,
  correoSchema,
  fieldErrorFor,
  getConvexErrorMessage,
  getFieldErrors,
  telefonoBoliviaSchema,
  trimmedText,
  type FieldErrors,
} from "@/lib/validators";
import { z } from "zod";

const clienteSchema = z.object({
  alias: z.string().trim().max(80, "El nombre para el boleto no puede superar 80 caracteres."),
  razonSocial: trimmedText("El nombre completo", 2, 120),
  cuit: ciNitBoliviaSchema,
  direccion: trimmedText("La dirección", 2, 200),
  telefono: telefonoBoliviaSchema,
  email: correoSchema,
  provincia: z.string().trim().max(80, "El departamento no puede superar 80 caracteres."),
  ciudad: z.string().trim().max(80, "La ciudad no puede superar 80 caracteres."),
  codigoPostal: z.string().trim().max(20, "El código postal no puede superar 20 caracteres."),
});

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
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const clearFieldError = (field: string) =>
    setFieldErrors((current) => ({ ...current, [field]: "" }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = clienteSchema.safeParse({
      alias,
      razonSocial,
      cuit,
      direccion,
      telefono,
      email,
      provincia,
      ciudad,
      codigoPostal,
    });
    if (!parsed.success) {
      setFieldErrors(getFieldErrors(parsed.error));
      setError("Revisa los campos indicados antes de guardar.");
      return;
    }
    setFieldErrors({});

    setLoading(true);

    try {
      await crear({
        ...parsed.data,
        estado,
      });

      router.push("/clientes-ventas");
    } catch (err) {
      console.error("❌ Error en crear cliente:", err);
      setError(getConvexErrorMessage(err, "Error al guardar el pasajero."));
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

        <form noValidate onSubmit={handleSubmit} className="grid gap-4">
          {/* Nombre */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm mb-1 block text-stone-700">Nombre para el boleto (opcional)</label>
              <input
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={alias}
                {...fieldErrorFor(fieldErrors, "alias")}
                onChange={(e) => {
                  setAlias(e.target.value);
                  clearFieldError("alias");
                }}
                placeholder="Ej.: María"
              />
              {fieldErrors.alias && <p id="alias-error" className="mt-1 text-sm text-red-700">{fieldErrors.alias}</p>}
            </div>
            <div>
              <label className="text-sm mb-1 block text-stone-700">Nombre completo *</label>
              <input
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={razonSocial}
                {...fieldErrorFor(fieldErrors, "razonSocial")}
                onChange={(e) => {
                  setRazonSocial(e.target.value);
                  clearFieldError("razonSocial");
                }}
              />
              {fieldErrors.razonSocial && <p id="razonSocial-error" className="mt-1 text-sm text-red-700">{fieldErrors.razonSocial}</p>}
            </div>
          </div>

          {/* Documento + Teléfono */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm mb-1 block text-stone-700">Cédula de identidad / NIT *</label>
              <input
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={cuit}
                {...fieldErrorFor(fieldErrors, "cuit")}
                onChange={(e) => {
                  setCuit(e.target.value);
                  clearFieldError("cuit");
                }}
                placeholder="Número de documento boliviano"
              />
              {fieldErrors.cuit && <p id="cuit-error" className="mt-1 text-sm text-red-700">{fieldErrors.cuit}</p>}
            </div>
            <div>
              <label className="text-sm mb-1 block text-stone-700">Celular *</label>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={telefono}
                {...fieldErrorFor(fieldErrors, "telefono")}
                onChange={(e) => {
                  setTelefono(e.target.value);
                  clearFieldError("telefono");
                }}
                placeholder="Ej.: 7XXXXXXX"
              />
              {fieldErrors.telefono && <p id="telefono-error" className="mt-1 text-sm text-red-700">{fieldErrors.telefono}</p>}
            </div>
          </div>

          {/* Dirección + Email */}
          <div>
            <label className="text-sm mb-1 block">Dirección *</label>
            <input
              className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
              value={direccion}
              {...fieldErrorFor(fieldErrors, "direccion")}
              onChange={(e) => {
                setDireccion(e.target.value);
                clearFieldError("direccion");
              }}
            />
            {fieldErrors.direccion && <p id="direccion-error" className="mt-1 text-sm text-red-700">{fieldErrors.direccion}</p>}
          </div>
          <div>
            <label className="text-sm mb-1 block">Correo electrónico</label>
            <input
              type="email"
              className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
              value={email}
              {...fieldErrorFor(fieldErrors, "email")}
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError("email");
              }}
              placeholder="cliente@empresa.com"
            />
            {fieldErrors.email && <p id="email-error" className="mt-1 text-sm text-red-700">{fieldErrors.email}</p>}
          </div>

          {/* Departamento + Ciudad + código postal */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm mb-1 block text-stone-700">Departamento</label>
              <input
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={provincia}
                {...fieldErrorFor(fieldErrors, "provincia")}
                onChange={(e) => {
                  setProvincia(e.target.value);
                  clearFieldError("provincia");
                }}
                placeholder="Ej.: Potosí"
              />
              {fieldErrors.provincia && <p id="provincia-error" className="mt-1 text-sm text-red-700">{fieldErrors.provincia}</p>}
            </div>
            <div>
              <label className="text-sm mb-1 block text-stone-700">Ciudad</label>
              <input
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={ciudad}
                {...fieldErrorFor(fieldErrors, "ciudad")}
                onChange={(e) => {
                  setCiudad(e.target.value);
                  clearFieldError("ciudad");
                }}
                placeholder="Ej.: Potosí"
              />
              {fieldErrors.ciudad && <p id="ciudad-error" className="mt-1 text-sm text-red-700">{fieldErrors.ciudad}</p>}
            </div>
            <div>
              <label className="text-sm mb-1 block text-stone-700">Zona / código postal (opcional)</label>
              <input
                className="w-full px-4 py-2 rounded-lg border border-stone-300 bg-white"
                value={codigoPostal}
                {...fieldErrorFor(fieldErrors, "codigoPostal")}
                onChange={(e) => {
                  setCodigoPostal(e.target.value);
                  clearFieldError("codigoPostal");
                }}
              />
              {fieldErrors.codigoPostal && <p id="codigoPostal-error" className="mt-1 text-sm text-red-700">{fieldErrors.codigoPostal}</p>}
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
