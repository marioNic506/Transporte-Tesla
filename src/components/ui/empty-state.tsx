import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

export function EmptyState({
  title = "No hay resultados",
  description = "Cuando haya información disponible, aparecerá aquí.",
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white px-5 py-10 text-center">
      <Inbox aria-hidden="true" className="mb-3 text-stone-400" size={28} />
      <h2 className="font-semibold text-stone-800">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-stone-600">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
