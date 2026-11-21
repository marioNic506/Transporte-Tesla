export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-live="polite"
      className="min-h-[50vh] space-y-6 p-2"
    >
      <p className="text-sm font-medium text-stone-600">Cargando módulo…</p>
      <div aria-hidden="true" className="animate-pulse space-y-6">
        <div className="h-8 w-56 rounded bg-stone-200" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-24 rounded-2xl bg-stone-200" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-stone-200" />
      </div>
    </main>
  );
}
