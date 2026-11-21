"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  Bus,
  ClipboardList,
  FileText,
  Gauge,
  LogOut,
  QrCode,
  Receipt,
  Settings,
  Truck,
  Users,
  Wrench,
} from "lucide-react";

type Role = "admin" | "vendedor" | "cliente";
type Icon = typeof Gauge;
type MenuLink = { href: string; label: string; icon: Icon };
type MenuGroup = { label: string; links: MenuLink[] };

const menuByRole: Record<Role, MenuGroup[]> = {
  admin: [
    {
      label: "Panel",
      links: [
        { href: "/admin", label: "Administración", icon: Gauge },
        { href: "/admin/vendedores", label: "Cuentas e invitaciones", icon: Users },
        { href: "/dashboard", label: "Reportes", icon: ClipboardList },
      ],
    },
    {
      label: "Pasajes y ventas",
      links: [
        { href: "/clientes-ventas", label: "Pasajeros", icon: Users },
        { href: "/clientes", label: "Clientes empresariales", icon: Users },
        { href: "/contratos-servicios", label: "Contratos", icon: FileText },
        { href: "/viajes", label: "Salidas y viajes", icon: Bus },
        { href: "/facturas-ventas", label: "Facturación", icon: Receipt },
      ],
    },
    {
      label: "Flota",
      links: [
        { href: "/vehiculos", label: "Vehículos", icon: Truck },
        { href: "/choferes", label: "Choferes", icon: Users },
        { href: "/contratos-choferes", label: "Contratos de choferes", icon: FileText },
        { href: "/mantenimientos", label: "Mantenimientos", icon: Wrench },
      ],
    },
    {
      label: "Catálogos de flota",
      links: [
        { href: "/catalogos/marcas", label: "Marcas", icon: Settings },
        { href: "/catalogos/modelos", label: "Modelos", icon: Settings },
        { href: "/catalogos/vehiculos", label: "Tipos de vehículo", icon: Settings },
      ],
    },
    {
      label: "Cobros",
      links: [
        { href: "/combos", label: "Formas de pago", icon: Settings },
      ],
    },
  ],
  vendedor: [
    {
      label: "Venta de pasajes",
      links: [
        { href: "/vendedor", label: "Inicio", icon: Gauge },
        { href: "/viajes", label: "Salidas disponibles", icon: Bus },
        { href: "/clientes-ventas", label: "Registrar pasajero", icon: Users },
        { href: "/facturas-ventas/nueva", label: "Vender pasaje", icon: Receipt },
        { href: "/facturas-ventas", label: "Ventas y recibos", icon: FileText },
        { href: "/pagos-qr", label: "Generar QR de pago", icon: QrCode },
      ],
    },
    {
      label: "Catálogos de flota",
      links: [
        { href: "/catalogos/marcas", label: "Marcas", icon: Settings },
        { href: "/catalogos/modelos", label: "Modelos", icon: Settings },
        { href: "/catalogos/vehiculos", label: "Tipos de vehículo", icon: Settings },
      ],
    },
  ],
  cliente: [
    {
      label: "Mi cuenta",
      links: [{ href: "/cliente", label: "Comprar y reservar", icon: Bus }],
    },
    {
      label: "Catálogos de flota",
      links: [
        { href: "/catalogos/marcas", label: "Marcas", icon: Settings },
        { href: "/catalogos/modelos", label: "Modelos", icon: Settings },
        { href: "/catalogos/vehiculos", label: "Tipos de vehículo", icon: Settings },
      ],
    },
    {
      label: "Pagos",
      links: [{ href: "/pagos-qr", label: "Generar QR de pago", icon: QrCode }],
    },
  ],
};

const roleName: Record<Role, string> = {
  admin: "Administración",
  vendedor: "Vendedor",
  cliente: "Cliente",
};

export default function Sidebar({ role }: { role: Role }) {
  const pathname = usePathname();
  const { signOut } = useAuthActions();

  return (
    <aside className="flex min-h-screen w-64 flex-col overflow-y-auto border-r-4 border-[#c62828] bg-gradient-to-b from-[#292524] to-[#1c1917] text-white">
      <Link href={`/${role === "admin" ? "admin" : role === "vendedor" ? "vendedor" : "cliente"}`} className="border-b border-white/10 p-4">
        <span className="block text-lg font-bold">TESLA</span>
        <span className="block text-[10px] tracking-[0.18em] text-stone-300">
          POTOSÍ · {roleName[role].toUpperCase()}
        </span>
      </Link>

      <nav className="flex-1 space-y-6 py-5">
        {menuByRole[role].map((group) => (
          <section key={group.label}>
            <h2 className="px-4 pb-2 text-xs font-semibold uppercase tracking-wider text-red-300">
              {group.label}
            </h2>
            <div className="space-y-1">
              {group.links.map(({ href, label, icon: IconComponent }) => {
                const active =
                  pathname === href ||
                  (href !== "/admin" &&
                    href !== "/vendedor" &&
                    href !== "/cliente" &&
                    pathname.startsWith(`${href}/`));
                return (
                  <Link
                    key={href}
                    href={href}
                    prefetch={false}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 px-4 py-2.5 text-sm transition ${
                      active
                        ? "bg-red-700 text-white"
                        : "text-stone-200 hover:bg-red-800/60"
                    }`}
                  >
                    <IconComponent size={18} />
                    {label}
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </nav>

      <button
        type="button"
        onClick={() => void signOut()}
        className="flex items-center gap-3 border-t border-white/10 px-4 py-4 text-sm text-stone-200 hover:bg-red-800/60"
      >
        <LogOut size={18} />
        Cerrar sesión
      </button>
    </aside>
  );
}
