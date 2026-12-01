"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import {
  Bus,
  ClipboardList,
  Command,
  CornerDownLeft,
  FileText,
  Gauge,
  LogOut,
  Package,
  QrCode,
  Receipt,
  Search,
  Settings,
  Truck,
  Users,
  Wrench,
  X,
} from "lucide-react";

type Role = "admin" | "vendedor" | "cliente";
type Icon = typeof Gauge;
type MenuLink = { href: string; label: string; icon: Icon };
type MenuGroup = { label: string; links: MenuLink[] };

const menuByRole: Record<Role, MenuGroup[]> = {
  admin: [
    {
      label: "Operación",
      links: [
        { href: "/viajes", label: "Viajes", icon: Bus },
        { href: "/ventas", label: "Ventas", icon: Receipt },
        { href: "/clientes-ventas", label: "Pasajeros", icon: Users },
        { href: "/vehiculos", label: "Flota", icon: Truck },
        { href: "/choferes", label: "Choferes", icon: Users },
      ],
    },
    {
      label: "Taller y compras",
      links: [
        { href: "/repuestos", label: "Repuestos", icon: Package },
        { href: "/depositos", label: "Depósitos", icon: Package },
        { href: "/traspasos", label: "Traspasos", icon: ClipboardList },
        { href: "/movimientos", label: "Movimientos", icon: ClipboardList },
        { href: "/proveedores", label: "Proveedores", icon: Users },
        { href: "/ordenes-compra", label: "Órdenes de compra", icon: FileText },
        { href: "/facturas", label: "Facturas de proveedor", icon: Receipt },
        { href: "/mantenimientos", label: "Mantenimientos", icon: Wrench },
      ],
    },
    {
      label: "Administración",
      links: [
        { href: "/admin", label: "Panel", icon: Gauge },
        { href: "/admin/vendedores", label: "Cuentas e invitaciones", icon: Users },
        { href: "/admin/configuracion", label: "Configuración de empresa", icon: Settings },
        { href: "/dashboard", label: "Reportes", icon: ClipboardList },
      ],
    },
    {
      label: "Clientes y contratos",
      links: [
        { href: "/clientes", label: "Clientes empresariales", icon: Users },
        { href: "/contratos-servicios", label: "Contratos de servicio", icon: FileText },
        { href: "/contratos-choferes", label: "Contratos de choferes", icon: FileText },
        { href: "/facturas-ventas", label: "Facturación de ventas", icon: Receipt },
      ],
    },
    {
      label: "Catálogos y cobros",
      links: [
        { href: "/catalogos/marcas", label: "Marcas", icon: Settings },
        { href: "/catalogos/modelos", label: "Modelos", icon: Settings },
        { href: "/catalogos/vehiculos", label: "Tipos de vehículo", icon: Settings },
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
      links: [
        { href: "/cliente", label: "Comprar y reservar", icon: Bus },
        {
          href: "/cliente/reservas",
          label: "Mis reservas y recibos",
          icon: Receipt,
        },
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
  const router = useRouter();
  const { signOut } = useAuthActions();
  const config = useQuery(api.configuracion.obtener, {});
  const [commandOpen, setCommandOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const menuGroups = useMemo(() => {
    return menuByRole[role].filter(
      (group) =>
        !(
          role === "admin" &&
          config?.ocultarTallerYCompras &&
          group.label === "Taller y compras"
        ),
    );
  }, [config?.ocultarTallerYCompras, role]);

  const filteredGroups = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return menuGroups
      .map((group) => ({
        ...group,
        links: group.links.filter(
          (link) =>
            !term ||
            `${group.label} ${link.label}`.toLocaleLowerCase().includes(term),
        ),
      }))
      .filter((group) => group.links.length > 0);
  }, [menuGroups, search]);

  const results = useMemo(
    () => filteredGroups.flatMap((group) => group.links),
    [filteredGroups],
  );

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
      if (event.key === "Escape") setCommandOpen(false);
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    setCommandOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (commandOpen) {
      inputRef.current?.focus();
    } else {
      setSearch("");
      setActiveIndex(0);
    }
  }, [commandOpen]);

  function navigateTo(href: string) {
    setCommandOpen(false);
    router.push(href);
  }

  return (
    <aside className="flex min-h-screen w-64 flex-col overflow-y-auto border-r-4 border-[#c62828] bg-gradient-to-b from-[#292524] to-[#1c1917] text-white">
      <Link
        href={`/${role === "admin" ? "admin" : role === "vendedor" ? "vendedor" : "cliente"}`}
        className="flex items-center gap-3 border-b border-white/10 p-5"
      >
        <span className="brand-emblem overflow-hidden">
          {config?.logoUrl ? (
            <Image
              src={config.logoUrl}
              alt=""
              width={44}
              height={44}
              unoptimized
              className="h-full w-full object-contain"
            />
          ) : (
            <Bus size={22} strokeWidth={2.2} />
          )}
        </span>
        <span>
          <span className="block text-sm font-bold tracking-wide">
            {config?.nombreComercial ?? "Transporte Tesla"}
          </span>
          <span className="block text-[10px] tracking-[0.18em] text-stone-300">
            {(config?.ciudadBase ?? "Potosí").toUpperCase()} · {roleName[role].toUpperCase()}
          </span>
        </span>
      </Link>

      <div className="px-3 pt-4">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5 text-left text-sm text-stone-300 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
          aria-keyshortcuts="Control+K Meta+K"
          aria-haspopup="dialog"
          aria-expanded={commandOpen}
        >
          <Search size={16} />
          <span className="flex-1">Buscar módulo</span>
          <kbd className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-stone-400">
            Ctrl / ⌘ K
          </kbd>
        </button>
      </div>

      <nav className="flex-1 space-y-6 py-5">
        {menuGroups.map((group) => (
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
                    className={`nav-link mx-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                      active
                        ? "bg-gradient-to-r from-red-700 to-red-600 text-white shadow-lg shadow-red-950/20"
                        : "text-stone-300 hover:bg-white/[0.08] hover:text-white"
                    }`}
                  >
                    <IconComponent size={18} className={active ? "text-white" : "text-stone-400"} />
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

      {commandOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-start justify-center bg-stone-950/60 p-4 pt-[12vh] backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setCommandOpen(false);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="module-search-title"
              className="command-panel w-full max-w-xl overflow-hidden rounded-2xl border border-white/70 bg-white shadow-2xl shadow-black/30"
            >
              <h2 id="module-search-title" className="sr-only">
                Buscar módulos
              </h2>
              <div className="flex items-center gap-3 border-b border-stone-200 px-4">
                <Search size={19} className="shrink-0 text-[#c62828]" />
                <input
                  ref={inputRef}
                  id="module-search-input"
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      if (results.length > 0) {
                        setActiveIndex((index) =>
                          Math.min(index + 1, results.length - 1),
                        );
                      }
                    } else if (event.key === "ArrowUp") {
                      event.preventDefault();
                      if (results.length > 0) {
                        setActiveIndex((index) => Math.max(index - 1, 0));
                      }
                    } else if (event.key === "Enter" && results[activeIndex]) {
                      event.preventDefault();
                      navigateTo(results[activeIndex].href);
                    }
                  }}
                  placeholder="Busca viajes, ventas, flota..."
                  className="h-14 min-w-0 flex-1 border-0 bg-transparent text-sm text-stone-900 outline-none placeholder:text-stone-400 focus:ring-0"
                  aria-label="Buscar módulos"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={results.length > 0}
                  aria-controls="module-search-results"
                  aria-activedescendant={
                    results[activeIndex]
                      ? `module-result-${activeIndex}`
                      : undefined
                  }
                />
                <button
                  type="button"
                  onClick={() => setCommandOpen(false)}
                  className="rounded-lg p-2 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
                  aria-label="Cerrar búsqueda"
                >
                  <X size={18} />
                </button>
              </div>

              <div
                id="module-search-results"
                className="max-h-[55vh] overflow-y-auto p-2"
                role="listbox"
                aria-label="Módulos disponibles"
              >
                {filteredGroups.length === 0 ? (
                  <p className="px-3 py-8 text-center text-sm text-stone-500">
                    No se encontraron módulos para “{search}”.
                  </p>
                ) : (
                  filteredGroups.map((group) => (
                    <section
                      key={group.label}
                      className="py-1"
                      role="group"
                      aria-label={group.label}
                    >
                      <h3
                        aria-hidden="true"
                        className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400"
                      >
                        {group.label}
                      </h3>
                      {group.links.map(
                        ({ href, label, icon: IconComponent }) => {
                          const index = results.findIndex(
                            (result) => result.href === href,
                          );
                          return (
                            <button
                              key={href}
                              id={`module-result-${index}`}
                              type="button"
                              role="option"
                              aria-selected={activeIndex === index}
                              onMouseEnter={() => setActiveIndex(index)}
                              onClick={() => navigateTo(href)}
                              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                                activeIndex === index
                                  ? "bg-red-50 text-red-800"
                                  : "text-stone-700 hover:bg-stone-50"
                              }`}
                            >
                              <span
                                className={`rounded-lg p-2 ${
                                  activeIndex === index
                                    ? "bg-white text-[#c62828] shadow-sm"
                                    : "bg-stone-100 text-stone-500"
                                }`}
                              >
                                <IconComponent size={17} />
                              </span>
                              <span className="flex-1 font-medium">
                                {label}
                              </span>
                              {activeIndex === index && (
                                <CornerDownLeft
                                  size={15}
                                  className="text-red-500"
                                />
                              )}
                            </button>
                          );
                        },
                      )}
                    </section>
                  ))
                )}
              </div>
              <footer className="flex items-center justify-between border-t border-stone-100 bg-stone-50/80 px-4 py-2.5 text-[11px] text-stone-500">
                <span>
                  Navega más rápido por {config?.nombreComercial ?? "Transporte Tesla"}
                </span>
                <span className="flex items-center gap-1">
                  <Command size={12} /> Ctrl / ⌘ K para abrir
                </span>
              </footer>
            </section>
          </div>,
          document.body,
        )}
    </aside>
  );
}
