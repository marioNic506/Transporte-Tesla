import type { Metadata } from "next";
import "./globals.css";
import ConvexClientProvider from "./providers/convex-provider";
import AppShell from "../components/app-shell";

export const metadata: Metadata = {
  title: "Tesla Potosí | Venta de pasajes",
  description: "Sistema de gestión y venta de pasajes de Transporte Tesla, Potosí, Bolivia.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="antialiased bg-[#faf9f7] text-[#292524]">
        <ConvexClientProvider>
          <AppShell>{children}</AppShell>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
