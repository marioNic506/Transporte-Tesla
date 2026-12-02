"use client";

import { FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";

const fieldClass =
  "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100";

type Draft = {
  nombreComercial: string;
  logoStorageId: Id<"_storage"> | null;
  colorMarca: string;
  whatsapp: string;
  direccion: string;
  moneda: string;
  textoPie: string;
  politicaCancelacion: string;
  ciudadBase: string;
  ocultarTallerYCompras: boolean;
};

function errorMessage(cause: unknown) {
  return cause instanceof Error
    ? cause.message.replace(/^Uncaught Error:\s*/, "")
    : "No se pudo guardar la configuración.";
}

export default function ConfiguracionEmpresaPage() {
  const config = useQuery(api.configuracion.obtener, {});
  const saveConfig = useMutation(api.configuracion.guardar);
  const generateUploadUrl = useMutation(
    api.configuracion.generarUrlSubidaLogo,
  );
  const [draft, setDraft] = useState<Draft | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!config) return;
    setDraft({
      nombreComercial: config.nombreComercial,
      logoStorageId: config.logoStorageId ?? null,
      colorMarca: config.colorMarca,
      whatsapp: config.whatsapp,
      direccion: config.direccion,
      moneda: config.moneda,
      textoPie: config.textoPie,
      politicaCancelacion: config.politicaCancelacion,
      ciudadBase: config.ciudadBase,
      ocultarTallerYCompras: config.ocultarTallerYCompras,
    });
  }, [config]);

  useEffect(
    () => () => {
      if (logoPreview?.startsWith("blob:")) URL.revokeObjectURL(logoPreview);
    },
    [logoPreview],
  );

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
    setSaved(false);
  }

  async function uploadLogo(file?: File) {
    if (!file || !draft) return;
    setError("");
    setSaved(false);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("El logo debe ser JPG, PNG o WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("El logo no puede pesar más de 5 MB.");
      return;
    }

    setBusy(true);
    try {
      const uploadUrl = await generateUploadUrl({});
      const response = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!response.ok) throw new Error("No se pudo cargar el logo.");
      const result = (await response.json()) as { storageId: Id<"_storage"> };
      setDraft((current) =>
        current ? { ...current, logoStorageId: result.storageId } : current,
      );
      setLogoPreview(URL.createObjectURL(file));
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await saveConfig(draft);
      setSaved(true);
      setLogoPreview(null);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  if (!draft) {
    return (
      <div className="flex min-h-64 items-center justify-center text-stone-600">
        Cargando configuración…
      </div>
    );
  }

  const preview = logoPreview ?? config?.logoUrl;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-red-700">
          Administración
        </p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">
          Configuración de empresa
        </h1>
        <p className="mt-2 text-stone-600">
          Personaliza la identidad, datos de contacto y textos de la empresa.
        </p>
      </header>

      <form
        onSubmit={submit}
        className="space-y-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7"
      >
        <section className="grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-medium text-stone-700">
            Nombre comercial
            <input
              className={fieldClass}
              value={draft.nombreComercial}
              onChange={(event) => update("nombreComercial", event.target.value)}
              required
              maxLength={120}
            />
          </label>
          <label className="text-sm font-medium text-stone-700">
            Ciudad base
            <input
              className={fieldClass}
              value={draft.ciudadBase}
              onChange={(event) => update("ciudadBase", event.target.value)}
              required
              maxLength={120}
            />
          </label>
          <label className="text-sm font-medium text-stone-700">
            Color de marca
            <span className="mt-1 flex gap-2">
              <input
                type="color"
                aria-label="Color de marca"
                className="h-10 w-14 rounded border border-stone-300 p-1"
                value={draft.colorMarca}
                onChange={(event) => update("colorMarca", event.target.value)}
              />
              <input
                className={`${fieldClass} mt-0`}
                value={draft.colorMarca}
                onChange={(event) => update("colorMarca", event.target.value)}
                pattern="^#[0-9a-fA-F]{6}$"
                required
              />
            </span>
          </label>
          <label className="text-sm font-medium text-stone-700">
            Moneda (código ISO)
            <input
              className={fieldClass}
              value={draft.moneda}
              onChange={(event) => update("moneda", event.target.value)}
              placeholder="BOB"
              maxLength={3}
              required
            />
          </label>
          <label className="text-sm font-medium text-stone-700">
            WhatsApp
            <input
              className={fieldClass}
              value={draft.whatsapp}
              onChange={(event) => update("whatsapp", event.target.value)}
              type="tel"
              maxLength={40}
            />
          </label>
          <label className="text-sm font-medium text-stone-700">
            Dirección
            <input
              className={fieldClass}
              value={draft.direccion}
              onChange={(event) => update("direccion", event.target.value)}
              maxLength={240}
            />
          </label>
        </section>

        <section className="space-y-4">
          <label className="block text-sm font-medium text-stone-700">
            Texto de pie de página
            <textarea
              className={fieldClass}
              rows={2}
              value={draft.textoPie}
              onChange={(event) => update("textoPie", event.target.value)}
              maxLength={500}
            />
          </label>
          <label className="block text-sm font-medium text-stone-700">
            Política de cancelación
            <textarea
              className={fieldClass}
              rows={3}
              value={draft.politicaCancelacion}
              onChange={(event) =>
                update("politicaCancelacion", event.target.value)
              }
              maxLength={2000}
            />
          </label>
        </section>

        <section className="flex flex-wrap items-center gap-4 border-t border-stone-100 pt-5">
          {preview && (
            <Image
              src={preview}
              alt="Logo de la empresa"
              width={72}
              height={72}
              unoptimized
              className="h-[72px] w-[72px] rounded-lg border border-stone-200 object-contain p-1"
            />
          )}
          <div className="flex-1">
            <label className="block text-sm font-medium text-stone-700">
              Logo (JPG, PNG o WebP; máximo 5 MB)
              <input
                className="mt-2 block w-full text-sm text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-red-50 file:px-3 file:py-2 file:font-semibold file:text-red-700 hover:file:bg-red-100"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={(event) => {
                  void uploadLogo(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
          </div>
          {draft.logoStorageId && (
            <button
              type="button"
              className="text-sm font-medium text-red-700 hover:text-red-900"
              onClick={() => {
                update("logoStorageId", null);
                setLogoPreview(null);
              }}
            >
              Quitar logo
            </button>
          )}
        </section>

        <label className="flex items-start gap-3 border-t border-stone-100 pt-5 text-sm text-stone-700">
          <input
            type="checkbox"
            className="mt-1 accent-red-700"
            checked={draft.ocultarTallerYCompras}
            onChange={(event) =>
              update("ocultarTallerYCompras", event.target.checked)
            }
          />
          <span>
            Ocultar los módulos de taller y compras en el menú de administración.
          </span>
        </label>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}
        {saved && (
          <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
            Configuración guardada.
          </p>
        )}
        <div className="flex justify-end border-t border-stone-100 pt-5">
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-red-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Guardando…" : "Guardar configuración"}
          </button>
        </div>
      </form>
    </div>
  );
}
