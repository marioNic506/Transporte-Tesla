"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import {
  Bus,
  ClipboardList,
  Package,
  Receipt,
  Settings,
  Truck,
  Users,
  Wrench,
} from "lucide-react";

const groups = [
  {
    title: "Cuentas y permisos",
    links: [
      { href: "/admin/vendedores", label: "Invitaciones de vendedores", icon: Users },
    ],
  },
  {
    title: "Pasajes y ventas",
    links: [
      { href: "/clientes-ventas", label: "Pasajeros", icon: Users },
      { href: "/clientes", label: "Clientes empresariales", icon: Users },
      { href: "/contratos-servicios", label: "Contratos de servicio", icon: ClipboardList },
      { href: "/viajes", label: "Salidas y viajes", icon: Bus },
      { href: "/facturas-ventas", label: "Ventas y recibos", icon: Receipt },
    ],
  },
  {
    title: "Flota y personal",
    links: [
      { href: "/vehiculos", label: "Vehículos", icon: Truck },
      { href: "/choferes", label: "Choferes", icon: Users },
      { href: "/contratos-choferes", label: "Contratos de choferes", icon: ClipboardList },
      { href: "/mantenimientos", label: "Mantenimientos", icon: Wrench },
    ],
  },
  {
    title: "Compras e inventario",
    links: [
      { href: "/repuestos", label: "Repuestos", icon: Package },
      { href: "/depositos", label: "Depósitos", icon: Package },
      { href: "/movimientos", label: "Movimientos", icon: ClipboardList },
      { href: "/proveedores", label: "Proveedores", icon: Users },
      { href: "/ordenes-compra", label: "Órdenes de compra", icon: ClipboardList },
      { href: "/facturas", label: "Facturas de proveedor", icon: Receipt },
      { href: "/pagos", label: "Pagos a proveedores", icon: Receipt },
      { href: "/traspasos", label: "Traspasos", icon: Package },
    ],
  },
  {
    title: "Configuración y reportes",
    links: [
      { href: "/dashboard", label: "Dashboard y reportes", icon: ClipboardList },
      { href: "/catalogos/categorias", label: "Catálogos", icon: Settings },
      { href: "/catalogos/marcas", label: "Marcas", icon: Settings },
      { href: "/catalogos/modelos", label: "Modelos", icon: Settings },
      { href: "/catalogos/vehiculos", label: "Tipos de vehículo", icon: Settings },
      { href: "/combos", label: "Formas de pago", icon: Settings },
    ],
  },
];

export default function AdminPage() {
  const config = useQuery(api.configuracion.obtener, {});
  const visibleGroups = config?.ocultarTallerYCompras
    ? groups
        .filter((group) => group.title !== "Compras e inventario")
        .map((group) =>
          group.title === "Flota y personal"
            ? {
                ...group,
                links: group.links.filter((link) => link.href !== "/mantenimientos"),
              }
            : group,
        )
    : groups;

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <header className="rounded-2xl border border-stone-200 border-t-4 border-t-[#c62828] bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c62828]">
          Área privada
        </p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">
          Panel de administración
        </h1>
        <p className="mt-2 text-stone-600">
          Gestión de operaciones, flota, compras, ventas y configuración de Transporte Tesla.
        </p>
      </header>

      {visibleGroups.map((group) => (
        <section key={group.title}>
          <h2 className="mb-3 text-lg font-semibold text-stone-900">{group.title}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {group.links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-4 text-sm font-semibold text-stone-700 shadow-sm transition hover:border-red-300 hover:bg-red-50"
              >
                <Icon className="text-[#c62828]" size={20} />
                {label}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
