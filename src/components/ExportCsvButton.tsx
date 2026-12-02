"use client";

import { Download } from "lucide-react";
import { downloadCsv } from "@/lib/csv";

type ExportCsvButtonProps = {
  filename: string;
  headers: readonly string[];
  rows: readonly (readonly unknown[])[];
};

export function ExportCsvButton({
  filename,
  headers,
  rows,
}: ExportCsvButtonProps) {
  return (
    <button
      type="button"
      onClick={() => downloadCsv(filename, headers, rows)}
      className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
    >
      <Download size={16} />
      Exportar a CSV
    </button>
  );
}
