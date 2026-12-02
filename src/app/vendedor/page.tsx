"use client";

import Link from "next/link";
import Image from "next/image";
import { Bus, MapPin, Plus, QrCode, Receipt, Users } from "lucide-react";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { uploadImage } from "@/lib/upload-image";

const actions = [
  {
    href: "/facturas-ventas/nueva",
    title: "Vender pasaje",
    description: "Registrar al pasajero, elegir salida y asiento, y emitir el recibo.",
    icon: Plus,
  },
  {
    href: "/clientes-ventas",
    title: "Pasajeros",
    description: "Registrar o buscar los datos del cliente.",
    icon: Users,
  },
  {
    href: "/viajes",
    title: "Salidas disponibles",
    description: "Consultar las salidas programadas para la venta.",
    icon: Bus,
  },
  {
    href: "/facturas-ventas",
    title: "Ventas y recibos",
    description: "Consultar los comprobantes de pasajes emitidos.",
    icon: Receipt,
  },
  {
    href: "/pagos-qr",
    title: "Generar QR de pago",
    description: "Mostrar un QR demostrativo para una venta pendiente, sin mover dinero.",
    icon: QrCode,
  },
];

export default function VendedorPage() {
  const user = useQuery(api.authz.currentUser, {});
  const generateUploadUrl = useMutation(api.authz.generateProfileImageUploadUrl);
  const updateProfileImage = useMutation(api.authz.updateProfileImage);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState("");

  async function handleProfilePhoto(file?: File) {
    if (!file) return;
    setPhotoError("");
    setUploadingPhoto(true);
    try {
      const storageId = await uploadImage(file, () => generateUploadUrl({}));
      await updateProfileImage({ storageId });
    } catch (cause) {
      setPhotoError(
        cause instanceof Error
          ? cause.message.replace(/^Uncaught Error:\s*/, "")
          : "No se pudo actualizar la foto de perfil.",
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="rounded-2xl border border-stone-200 border-t-4 border-t-[#c62828] bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c62828]">
              Área de ventas
            </p>
            <h1 className="mt-1 text-3xl font-bold text-stone-900">Panel del vendedor</h1>
            <p className="mt-2 text-stone-600">
              Registra pasajeros, vende pasajes y consulta recibos. Las opciones de administración no están disponibles en esta cuenta.
            </p>
          </div>
          <div className="flex items-center gap-4">
            {user?.profileImageUrl ? (
              <Image
                src={user.profileImageUrl}
                alt="Foto de perfil del vendedor"
                width={80}
                height={80}
                unoptimized
                className="h-20 w-20 rounded-full border border-stone-200 object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-50 text-2xl font-semibold text-[#c62828]">
                {(user?.name || "V").slice(0, 1).toUpperCase()}
              </div>
            )}
            <label className="cursor-pointer rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">
              {uploadingPhoto ? "Subiendo…" : "Cambiar foto"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploadingPhoto}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  void handleProfilePhoto(file);
                }}
                className="sr-only"
              />
            </label>
          </div>
        </div>
        {user?.sellerLocation && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1.5 text-sm font-medium text-red-800">
            <MapPin size={16} aria-hidden="true" />
            Operando en {user.sellerLocation}
          </div>
        )}
        {photoError && (
          <p role="alert" className="mt-3 text-sm text-red-700">{photoError}</p>
        )}
        <p className="mt-2 text-xs text-stone-500">JPG, PNG o WebP; máximo 5 MB.</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        {actions.map(({ href, title, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm transition hover:border-red-300 hover:bg-red-50"
          >
            <Icon className="text-[#c62828]" size={24} />
            <h2 className="mt-4 text-lg font-semibold text-stone-900">{title}</h2>
            <p className="mt-1 text-sm text-stone-600">{description}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
