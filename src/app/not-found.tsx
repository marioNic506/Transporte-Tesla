import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold text-red-700">404</p>
      <h1 className="mt-2 text-2xl font-bold text-stone-900">No encontramos esa página</h1>
      <p className="mt-2 text-sm text-stone-600">La dirección puede haber cambiado o ya no estar disponible.</p>
      <Link href="/dashboard" className="mt-5 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800">Volver al panel</Link>
    </main>
  );
}
