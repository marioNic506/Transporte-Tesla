"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <h1 className="text-2xl font-bold text-stone-900">No se pudo cargar esta página</h1>
      <p className="mt-2 text-sm text-stone-600">Inténtalo nuevamente. Si el problema continúa, vuelve más tarde.</p>
      <Button className="mt-5" onClick={reset}>Reintentar</Button>
    </main>
  );
}
