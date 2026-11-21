"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { FileText, Plus } from "lucide-react";
import { api } from "../../../convex/_generated/api";

export default function ContratosChoferesPage() {
  const contratos = useQuery(api.contratos_choferes.listar, {}) ?? [];

  return (
    <main className="min-h-screen bg-[#faf9f7] p-6 text-stone-800 md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-stone-900">
              Contratos de choferes
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              Administra los borradores laborales de tus conductores.
            </p>
          </div>
          <Link
            href="/contratos-choferes/nuevo"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800"
          >
            <Plus size={18} />
            Nuevo borrador
          </Link>
        </header>

        <aside
          role="note"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          Verifica la identidad, licencia y condiciones laborales conforme a la
          normativa boliviana antes de firmar.
        </aside>

        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-stone-200 p-5">
            <FileText className="text-red-700" size={22} />
            <div>
              <h2 className="font-semibold text-stone-900">Borradores registrados</h2>
              <p className="text-sm text-stone-600">{contratos.length} contratos</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-stone-100 text-stone-700">
                <tr>
                  <th className="p-3 font-semibold">Código</th>
                  <th className="p-3 font-semibold">Conductor</th>
                  <th className="p-3 font-semibold">CI</th>
                  <th className="p-3 font-semibold">Licencia</th>
                  <th className="p-3 font-semibold">Vigencia del contrato</th>
                  <th className="p-3 font-semibold">Estado</th>
                  <th className="p-3 font-semibold">Documento</th>
                </tr>
              </thead>
              <tbody>
                {contratos.map((contrato) => (
                  <tr key={contrato._id} className="border-t border-stone-200">
                    <td className="p-3 font-mono text-xs">{contrato.numeroContrato}</td>
                    <td className="p-3 font-medium">{contrato.choferNombre}</td>
                    <td className="p-3">{contrato.choferCi}</td>
                    <td className="p-3">{contrato.licencia}</td>
                    <td className="p-3">
                      {contrato.fechaInicio} — {contrato.fechaFin}
                    </td>
                    <td className="p-3">
                      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
                        BORRADOR
                      </span>
                    </td>
                    <td className="p-3">
                      <Link
                        href={`/contratos-choferes/${contrato._id}`}
                        className="font-semibold text-red-700 hover:text-red-900"
                      >
                        Ver borrador
                      </Link>
                    </td>
                  </tr>
                ))}
                {contratos.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-stone-600">
                      Aún no hay borradores de contrato.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
