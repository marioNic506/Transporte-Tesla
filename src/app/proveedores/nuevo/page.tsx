"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import Link from "next/link";

/* ===== Helpers de validación ===== */
const onlyDigits = (s: string) => (s ?? "").toString().replace(/\D/g, "");

const esEmailValido = (s: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test((s ?? "").trim());

const esTelefonoBoliviano = (s: string) => {
  const length = onlyDigits(s).length;
  return length === 7 || length === 8;
};

const esNITValido = (s: string) => {
  const length = onlyDigits(s).length;
  return length >= 5 && length <= 15;
};

export default function ProveedoresNuevoPage() {
  const router = useRouter();
  const crearProveedor = useMutation(api.proveedores.crear);

  const [form, setForm] = useState({
    nombre: "",
    contacto_principal: "",
    telefono: "",
    email: "",
    direccion: "",
    cuit: "",
    codigo: "",
    activo: true,
    reputacion: 3,
    notas: "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Validaciones en vivo (campos no nulos + reglas)
  const nombreOk = form.nombre.trim().length >= 2;
  const contactoOk = form.contacto_principal.trim().length >= 2;
  const emailOk = esEmailValido(form.email);
  const telOk = esTelefonoBoliviano(form.telefono);
  const dirOk = form.direccion.trim().length >= 3;
  const cuitOk = esNITValido(form.cuit);
  const codigoOk = form.codigo.trim().length === 4;


  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    if (!nombreOk) return bail("Ingresá un nombre válido.");
    if (!contactoOk) return bail("Ingresá un contacto válido.");
    if (!telOk) return bail("Ingresá un teléfono boliviano de 7 u 8 dígitos.");
    if (!emailOk) return bail("Ingresá un email válido.");
    if (!dirOk) return bail("Ingresá una dirección válida.");
    if (!cuitOk) return bail("El NIT debe tener entre 5 y 15 dígitos.");
    if (!codigoOk) return bail("Codigo inválido.");

    // Normalizo antes de enviar
    const telefono = onlyDigits(form.telefono);
    const cuit = onlyDigits(form.cuit);

    try {
      await crearProveedor({
        nombre: form.nombre.trim(),
        contacto_principal: form.contacto_principal.trim(),
        telefono,
        email: form.email.trim().toLowerCase(),
        direccion: form.direccion.trim(),
        cuit,
        codigo: form.codigo.trim(),
        activo: form.activo,
        reputacion: Number(form.reputacion) || 3,
        notas: form.notas.trim(),
      });

      router.push("/proveedores");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al crear proveedor");
    } finally {
      setSaving(false);
    }
  }

  function bail(msg: string) {
    setError(msg);
    setSaving(false);
  }

  return (
    <div className="min-h-screen bg-[#faf9f7] text-[#292524] p-6 flex items-center justify-center">
      <article className="w-full max-w-3xl bg-[#ffffff] border border-[#d6d3d1] rounded-xl p-6 shadow-sm">
        <header className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold">Nuevo proveedor</h1>
          <Link href="/proveedores" className="px-3 py-1.5 rounded-lg border border-[#d6d3d1] bg-[#e7e5e4] hover:bg-[#d6d3d1]">
            ← Volver
          </Link>
        </header>

      <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Nombre*"
            placeholder="Ej: Repuestar SRL"
            value={form.nombre}
            onChange={(v) => setForm((s) => ({ ...s, nombre: v }))}
            error={!nombreOk && form.nombre.length > 0 ? "Nombre demasiado corto." : undefined}
          />
          <Input
            label="Contacto*"
            placeholder="Ej: Ana López"
            value={form.contacto_principal}
            onChange={(v) => setForm((s) => ({ ...s, contacto_principal: v }))}
            error={!contactoOk && form.contacto_principal.length > 0 ? "Contacto demasiado corto." : undefined}
          />
          <Input
            label="Teléfono"
            placeholder="Ej.: 7XXXXXXX"
            value={form.telefono}
            onChange={(v) => setForm((s) => ({ ...s, telefono: v }))}
            type="tel"
            inputMode="numeric"
            pattern="\d*"
            error={!telOk && form.telefono.length > 0 ? "Numero invalido." : undefined}
          />
          <Input
            label="Email*"
            type="email"
            placeholder="Ej: ventas@repuestar.com"
            value={form.email}
            onChange={(v) => setForm((s) => ({ ...s, email: v }))}
            error={!emailOk && form.email.length > 0 ? "Email inválido." : undefined}
          />
          <Input
            label="Dirección*"
            placeholder="Ej: Av. San Martín 450"
            value={form.direccion}
            onChange={(v) => setForm((s) => ({ ...s, direccion: v }))}
            className="sm:col-span-2"
            error={!dirOk && form.direccion.length > 0 ? "Dirección inválida." : undefined}
          />
          <Input
            label="NIT*"
            placeholder="Número de identificación tributaria"
            value={form.cuit}
            onChange={(v) => setForm((s) => ({ ...s, cuit: v }))}
            error={!cuitOk && form.cuit.length > 0 ? "El NIT debe tener entre 5 y 15 dígitos." : undefined}
          />
          <Input
            label="Codigo*"
            placeholder="Ej: ABCD"
            value={form.codigo}
            onChange={(v) => setForm((s) => ({ ...s, codigo: v }))}
            className="sm:col-span-2"
            error={!codigoOk && form.codigo.length > 0 ? "Codigo inválido." : undefined}
          />
          <div className="flex items-center gap-2">
            <input
              aria-label="Activo"
              type="checkbox"
              checked={form.activo}
              onChange={(e) => setForm((s) => ({ ...s, activo: e.target.checked }))}
            />
            <span>Activo</span>
          </div>

          <div>
            <label className="mb-1 block text-sm text-stone-600">Reputación</label>
            <input
              type="number"
              min={1}
              max={5}
              value={form.reputacion}
              onChange={(e) => setForm((s) => ({ ...s, reputacion: Number(e.target.value) }))}
              className="w-full rounded-md border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 outline-none focus:ring-2 focus:ring-blue-600"
            />
            <p className="mt-1 text-xs text-gray-500">Escala 1–5 (3 por defecto).</p>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm text-stone-600">Notas</label>
            <textarea
              rows={4}
              placeholder="Observaciones..."
              value={form.notas}
              onChange={(e) => setForm((s) => ({ ...s, notas: e.target.value }))}
              className="w-full rounded-md border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="flex gap-3 justify-end">
          <button
            disabled={saving}
            className="px-6 py-2.5 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] text-white text-sm font-semibold shadow-sm disabled:opacity-50"
          >
            {saving ? "Guardando..." : "Guardar"}
          </button>
          <Link
            href="/proveedores"
            className="px-4 py-2 rounded-lg border border-[#d6d3d1] bg-[#e7e5e4] hover:bg-[#d6d3d1] text-sm"
          >
            Cancelar
          </Link>
        </div>
      </form>
      </article>
    </div>
  );
}

/* ==== Input base ==== */
function Input({
  label,
  value,
  onChange,
  type = "text",
  className = "",
  placeholder,
  error,
  onBlur,
  inputMode,
  pattern,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  className?: string;
  placeholder?: string;
  error?: string;
  onBlur?: () => void;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  pattern?: string;
}) {
  const invalid = Boolean(error);
  return (
    <div className={className}>
      <label className="mb-1 block text-sm text-[#57534e]">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        type={type}
        placeholder={placeholder}
        inputMode={inputMode}
        pattern={pattern}
        className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 ${
          invalid
            ? "border-red-700 bg-red-950/40 text-red-200 focus:ring-red-700"
            : "border-[#d6d3d1] bg-[#ffffff] text-stone-800 focus:ring-[#c62828]"
        }`}
      />
      {invalid && <p className="mt-1 text-xs text-red-800">{error}</p>}
    </div>
  );
}
