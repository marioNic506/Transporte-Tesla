"use client";

import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import Link from "next/link";
import { ArrowLeft, FileText, User } from "lucide-react";
import type { Id } from "../../../../convex/_generated/dataModel";

function nombreCanalRegistro(canal?: string) {
  switch (canal) {
    case "pagina":
      return "Página web";
    case "vendedor":
      return "Vendedor";
    case "administracion":
      return "Administración";
    default:
      return "Sin dato";
  }
}

// Colores de la estética:
// Fondo: #f8fafa (claro) / #faf9f7 (oscuro) -> Usaremos el oscuro #faf9f7 o similar para el detalle
// Elementos de fondo: white (claro) / #ffffff (oscuro)
// Borde: #e1efef (claro) / #e7e5e4 (oscuro)
// Título/Texto primario: #1a3b47 (claro) / #292524 (oscuro)
// Acento: #c62828 (teal/turquesa)

export default function DetalleClienteVentas() {
  const { id } = useParams<{ id: string }>();
  // Usamos api.clientes_ventas.obtener para obtener los datos del cliente, asegurando el tipo.
  const cliente = useQuery(api.clientes_ventas.obtener, {
    id: id as Id<"clientes_ventas">,
  });
  // Usamos api.contratos_servicios.listarConCliente, pero la lista está vacía en este fragmento.
  // Asumo que el objetivo es solo estilizar. Mantengo la lógica de carga.
  const contratos = useQuery(api.contratos_servicios.listarConCliente, {}) ?? [];

  if (!cliente)
    return (
      // Fondo oscuro principal del layout
      <div className="min-h-screen bg-[#faf9f7] text-[#292524] flex items-center justify-center">
        Cargando pasajero...
      </div>
    );

  const contratosCliente = contratos.filter((c) => String(c.clienteId) === id);

  return (
    // Fondo oscuro principal
    <div className="min-h-screen bg-[#faf9f7] p-6 transition-colors">
      {/* 🔹 Encabezado */}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-[#292524]">
          {cliente.alias
            ? `${cliente.alias} (${cliente.razonSocial})`
            : cliente.razonSocial}
        </h1>
        {/* Enlace de Volver con estilo de acento */}
        <Link
          href="/clientes-ventas"
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-[#c62828] hover:text-[#b91c1c] font-medium transition border border-[#c62828] hover:border-[#b91c1c]"
        >
          <ArrowLeft size={18} /> Volver
        </Link>
      </div>

      {/* 🔹 Ficha de información */}
      {/* Contenedor oscuro, borde y sombra sutil */}
      <div className="bg-[#ffffff] rounded-2xl shadow-md border border-[#e7e5e4] p-6 mb-8 transition-all">
        <h2 className="text-xl font-bold text-[#292524] mb-4 flex items-center gap-2">
          <User size={22} className="text-[#c62828]" /> Datos del pasajero
        </h2>
        <div className="grid md:grid-cols-2 gap-y-3 gap-x-6 text-[#44403c]">
          <p>
            <strong className="text-[#78716c] font-semibold">Nombre completo:</strong> {cliente.razonSocial}
          </p>
          {cliente.alias && (
            <p>
              <strong className="text-[#78716c] font-semibold">Alias:</strong> {cliente.alias}
            </p>
          )}
          <p>
            <strong className="text-[#78716c] font-semibold">CI / NIT:</strong> {cliente.cuit}
          </p>
          <p>
            <strong className="text-[#78716c] font-semibold">Celular:</strong> {cliente.telefono || "—"}
          </p>
          <p>
            <strong className="text-[#78716c] font-semibold">Email:</strong> {cliente.email || "—"}
          </p>
          <p>
            <strong className="text-[#78716c] font-semibold">Dirección:</strong> {cliente.direccion}
          </p>
          {cliente.ciudad && (
            <p>
              <strong className="text-[#78716c] font-semibold">Ciudad:</strong> {cliente.ciudad}
            </p>
          )}
          {cliente.provincia && (
            <p>
              <strong className="text-[#78716c] font-semibold">Departamento:</strong> {cliente.provincia}
            </p>
          )}
          {cliente.codigoPostal && (
            <p>
              <strong className="text-[#78716c] font-semibold">Zona / código postal:</strong>{" "}
              {cliente.codigoPostal}
            </p>
          )}
          <p>
            <strong className="text-[#78716c] font-semibold">Estado:</strong>{" "}
            {/* Uso el componente `Estado` o su lógica para mantener la consistencia */}
            <Estado estado={cliente.estado} />
          </p>
          <p>
            <strong className="text-[#78716c] font-semibold">Fecha de registro:</strong>{" "}
            {new Date(cliente.creadoEn).toLocaleString("es-BO")}
          </p>
          <p>
            <strong className="text-[#78716c] font-semibold">Canal de registro:</strong>{" "}
            {nombreCanalRegistro(cliente.canalRegistro)}
          </p>
        </div>
      </div>

      {/* 🔹 Contratos asociados */}
      {/* Contenedor oscuro, borde y sombra sutil */}
      <div className="bg-[#ffffff] rounded-2xl shadow-md border border-[#e7e5e4] p-6 transition-all">
        <h2 className="text-xl font-bold text-[#292524] mb-4 flex items-center gap-2">
          <FileText size={22} className="text-[#c62828]" /> Historial de viajes
        </h2>

        {contratosCliente.length > 0 ? (
          // Usamos la estética de la tabla para la lista
          <ul className="divide-y divide-[#e7e5e4]">
            {contratosCliente.map((c) => (
              <li
                key={c._id}
                className="py-4 flex justify-between items-center text-sm hover:bg-[#fef2f2] transition px-2 -mx-2 rounded"
              >
                <div>
                  <p className="font-medium text-[#44403c] mb-1">
                    {c.tipo}
                  </p>
                  <p className="text-[#78716c] text-xs">
                    Inicio: {c.fechaInicio}{" "}
                    {c.fechaFin && <>• Fin: {c.fechaFin}</>}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  {/* Estado del contrato con estética similar a `Estado` */}
                  <span
                    className={`px-3 py-1 text-xs font-semibold rounded-full ${
                      c.estado === "VIGENTE"
                        ? "bg-green-50 text-green-800"
                        : c.estado === "FINALIZADO"
                        ? "bg-gray-800/30 text-stone-600"
                        : "bg-amber-50 text-amber-900"
                    }`}
                  >
                    {c.estado}
                  </span>
                  {/* Enlace con estilo de acento */}
                  <Link
                    href={`/contratos-servicios/${c._id}`}
                    className="text-[#c62828] hover:text-[#b91c1c] font-medium transition"
                  >
                    Ver contrato
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[#78716c] text-sm py-4">
            No hay viajes asociados a este pasajero aún.
          </p>
        )}
      </div>
    </div>
  );
}

/* === COMPONENTES AUXILIARES COPIADOS Y ADAPTADOS === */

function Estado({ estado }: { estado: string }) {
  const map: Record<string, string> = {
    ACTIVO:
      "bg-green-50 text-green-800", // Adaptado para fondo oscuro
    INACTIVO:
      "bg-red-50 border border-red-200 text-red-800", // Adaptado para fondo oscuro
  };

  return (
    <span
      className={`px-3 py-1 text-xs font-semibold rounded-full ${
        map[estado] ?? "bg-gray-800/30 text-stone-600"
      }`}
    >
      {estado}
    </span>
  );
}