"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useConvexAuth, useQuery } from "convex/react";
import Image from "next/image";
import { api } from "@convex/_generated/api";
import { Menu, X } from "lucide-react";
import Sidebar from "./sidebar";

type Role = "admin" | "vendedor" | "cliente";

function isAllowed(pathname: string, role: Role) {
  if (
    pathname === "/catalogos/marcas" ||
    pathname === "/catalogos/modelos" ||
    pathname === "/catalogos/vehiculos"
  ) {
    return true;
  }
  if (pathname === "/cliente" || pathname.startsWith("/cliente/")) {
    return role === "cliente";
  }
  if (pathname === "/pagos-qr" || pathname.startsWith("/pagos-qr/")) {
    return role === "cliente" || role === "vendedor";
  }
  if (role === "admin") return true;
  if (role === "cliente") return pathname === "/cliente" || pathname.startsWith("/cliente/");

  return (
    pathname === "/vendedor" ||
    /^\/viajes\/[^/]+\/manifiesto$/.test(pathname) ||
    pathname === "/clientes-ventas" ||
    pathname.startsWith("/clientes-ventas/") ||
    pathname === "/facturas-ventas" ||
    pathname.startsWith("/facturas-ventas/") ||
    pathname === "/ventas" ||
    pathname === "/viajes"
  );
}

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center text-sm text-stone-600">
      Verificando acceso…
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const user = useQuery(api.authz.currentUser, isAuthenticated ? {} : "skip");
  const config = useQuery(
    api.configuracion.obtener,
    isAuthenticated ? {} : "skip",
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (pathname === "/") {
      router.replace("/login");
      return;
    }
    if (
      pathname === "/login" ||
      pathname === "/admin/login" ||
      isLoading ||
      (isAuthenticated && user === undefined)
    ) {
      return;
    }
    if (!isAuthenticated || !user?.role || !isAllowed(pathname, user.role)) {
      router.replace(pathname === "/admin" || pathname.startsWith("/admin/") ? "/admin/login" : "/login");
    }
  }, [isAuthenticated, isLoading, pathname, router, user]);

  if (pathname === "/login" || pathname === "/admin/login") {
    return <>{children}</>;
  }
  if (isLoading || (isAuthenticated && user === undefined)) return <LoadingScreen />;
  if (!isAuthenticated || !user?.role || !isAllowed(pathname, user.role)) {
    return <LoadingScreen />;
  }
  if (pathname === "/") return <LoadingScreen />;

  return (
    <div className="min-h-screen min-w-0 grid grid-cols-1 md:grid-cols-[16rem_minmax(0,1fr)] print:block">
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 transition-transform duration-200 print:hidden md:static md:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Sidebar role={user.role} />
      </div>
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      <div className="flex min-h-screen flex-col bg-[#faf9f7]">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/70 bg-white/85 px-6 py-4 shadow-sm backdrop-blur-xl print:hidden">
          <div
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r via-red-500 to-amber-400"
            style={{ backgroundImage: `linear-gradient(to right, ${config?.colorMarca ?? "#c62828"}, #ef4444, #fbbf24)` }}
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={mobileMenuOpen}
              className="rounded-lg p-2 text-stone-700 hover:bg-stone-100 md:hidden"
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            {config?.logoUrl && (
              <Image
                src={config.logoUrl}
                alt=""
                width={36}
                height={36}
                unoptimized
                className="h-9 w-9 rounded object-contain"
              />
            )}
            <div>
              <h1 className="text-lg font-bold tracking-wide text-[#292524]">
                {config?.nombreComercial ?? "Transporte Tesla"}{" "}
                <span
                  className="font-medium"
                  style={{ color: config?.colorMarca ?? "#c62828" }}
                >
                  {config?.ciudadBase ?? "Potosí"}
                </span>
              </h1>
              <p className="text-xs text-stone-500">Transporte terrestre · Bolivia</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-stone-800">
              {user.name || user.email}
            </p>
            <p className="text-xs capitalize text-stone-500">{user.role}</p>
          </div>
        </header>
        <main className="app-main min-w-0 flex-1 overflow-y-auto p-3 sm:p-6 print:overflow-visible print:bg-white print:p-0">
          <div key={pathname} className="route-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
