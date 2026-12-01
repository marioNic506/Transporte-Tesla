import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ConvexClientProvider from "./providers/convex-provider";
import AppShell from "../components/app-shell";
import { ConfirmDialogProvider } from "@/components/ui/confirm-dialog";
import { Toaster } from "@/components/ui/toaster";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: "Tesla Potosí | Venta de pasajes",
  description: "Sistema de gestión y venta de pasajes de Transporte Tesla, Potosí, Bolivia.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${geist.variable} ${geistMono.variable} antialiased bg-[#faf9f7] text-[#292524]`}>
        <ConvexClientProvider>
          <ConfirmDialogProvider>
            <AppShell>{children}</AppShell>
            <Toaster />
          </ConfirmDialogProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
