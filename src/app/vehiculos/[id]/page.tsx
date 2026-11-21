"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import Image from "next/image";
import { api } from "@convex/_generated/api";
import { ArrowLeft, Edit3, Truck } from "lucide-react";
import Link from "next/link";

export default function VehiculoDetallePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const vehiculos = useQuery(api.vehiculos.listar, {}) ?? [];
  const marcas = useQuery(api.marcas_vehiculos.listar, {}) ?? [];
  const tipos = useQuery(api.tipos_vehiculo.listar, {}) ?? [];

  const v = vehiculos.find((x) => String(x._id) === String(id));
  const marca = marcas.find((m) => m._id === v?.marcaVehiculoId);
  const tipo = tipos.find((t) => t._id === v?.tipoVehiculoId);

  if (!v)
    return (
      <div className="min-h-screen bg-[#faf9f7] text-[#292524] flex items-center justify-center">
        Cargando vehículo...
      </div>
    );

  return (
    <main className="min-h-screen bg-[#faf9f7] text-[#292524] px-6 py-10 flex flex-col items-center">
      {/* Header */}
      <div className="max-w-2xl w-full mb-6 flex items-center justify-between text-[#c62828]">
        <Link
          href="/vehiculos"
          className="flex items-center gap-2 hover:text-[#b91c1c] transition"
        >
          <ArrowLeft size={20} />
          <span>Volver</span>
        </Link>

        <button
          onClick={() => router.push(`/vehiculos/${String(v._id)}/editar`)}
          className="flex items-center gap-2 bg-[#c62828] hover:bg-[#b91c1c] text-white px-4 py-2 rounded-lg transition"
        >
          <Edit3 size={18} />
          Editar
        </button>
      </div>

      {/* Detalle */}
      <article className="w-full max-w-2xl bg-[#faf9f7] border border-[#d6d3d1] rounded-xl shadow-lg p-8 space-y-5">
        {(v.fotoExteriorUrl || v.fotoInteriorUrl) && (
          <div className="grid gap-4 sm:grid-cols-2">
            {v.fotoExteriorUrl && (
              <figure>
                <Image
                  src={v.fotoExteriorUrl}
                  alt={`Exterior de ${v.nombre}`}
                  width={600}
                  height={400}
                  unoptimized
                  className="h-52 w-full rounded-xl object-cover"
                />
                <figcaption className="mt-1 text-sm text-stone-600">Exterior</figcaption>
              </figure>
            )}
            {v.fotoInteriorUrl && (
              <figure>
                <Image
                  src={v.fotoInteriorUrl}
                  alt={`Interior de ${v.nombre}`}
                  width={600}
                  height={400}
                  unoptimized
                  className="h-52 w-full rounded-xl object-cover"
                />
                <figcaption className="mt-1 text-sm text-stone-600">Interior</figcaption>
              </figure>
            )}
          </div>
        )}
        <div className="flex items-center gap-3">
          <Truck size={32} className="text-[#c62828]" />
          <h1 className="text-3xl font-semibold">{v.nombre}</h1>
        </div>

        <div className="space-y-3 text-stone-700">
          <p>
            <strong>Marca:</strong> {marca ? marca.nombre : "Sin marca asignada"}
          </p>
          <p>
            <strong>Tipo:</strong> {tipo ? tipo.nombre : "Sin tipo asignado"}
          </p>
          <p>
            <strong>Placa:</strong> {v.patente || "No registrada"}
          </p>
          <p>
            <strong>Asientos:</strong> {v.capacidad ?? "No especificados"}
          </p>
          <p>
            <strong>Año:</strong> {v.anio ?? "No especificado"}
          </p>
          {v.descripcion && (
            <p>
              <strong>Descripción:</strong> {v.descripcion}
            </p>
          )}
          {v.caracteristicas && v.caracteristicas.length > 0 && (
            <div>
              <strong>Características:</strong>
              <ul className="mt-1 list-inside list-disc">
                {v.caracteristicas.map((caracteristica) => (
                  <li key={caracteristica}>{caracteristica}</li>
                ))}
              </ul>
            </div>
          )}
          <p>
            <strong>Estado:</strong>{" "}
            <span
              className={`px-2 py-1 rounded ${
                v.estado === "OPERATIVO"
                  ? "bg-emerald-700/30 text-emerald-300"
                  : v.estado === "MANTENIMIENTO"
                  ? "bg-amber-50 text-amber-900"
                  : "bg-red-50 border border-red-200 text-red-800"
              }`}
            >
              {v.estado}
            </span>
          </p>
        </div>
      </article>
    </main>
  );
}
