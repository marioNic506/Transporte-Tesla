"use client";

import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { ArrowLeft, Printer } from "lucide-react";
import Link from "next/link";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

export default function ContratoChoferPage() {
  const params = useParams<{ id: string }>();
  const id = params.id as Id<"contratos_choferes">;
  const contrato = useQuery(api.contratos_choferes.obtener, id ? { id } : "skip");

  if (contrato === undefined) {
    return <main className="p-8 text-stone-700">Cargando borrador...</main>;
  }
  if (!contrato) {
    return <main className="p-8 text-red-800">No se encontró el borrador.</main>;
  }

  return (
    <main className="min-h-screen bg-[#faf9f7] p-6 text-stone-800 md:p-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            href="/contratos-choferes"
            className="inline-flex items-center gap-2 text-red-700 hover:text-red-900"
          >
            <ArrowLeft size={18} />
            Contratos de choferes
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800"
          >
            <Printer size={18} />
            Imprimir borrador
          </button>
        </div>

        <article className="rounded-xl border-2 border-stone-300 bg-white p-6 shadow-sm md:p-10 print:rounded-none print:border print:shadow-none">
          <div className="space-y-6">
            <header className="border-b border-stone-300 pb-5 text-center">
              <p className="text-sm font-bold uppercase tracking-widest text-red-800">
                Transporte Tesla · Potosí · Bolivia
              </p>
              <h1 className="mt-3 text-2xl font-bold text-stone-900">
                Formato de contrato laboral
              </h1>
              <p className="mt-2 font-mono text-sm">{contrato.numeroContrato}</p>
              <p className="mt-3 inline-block rounded bg-stone-100 px-3 py-1 text-sm font-bold text-stone-800">
                BORRADOR
              </p>
            </header>

            <section className="rounded-lg border border-stone-300 bg-stone-50 p-4 text-sm leading-6 text-stone-800">
              Verifica la identidad, licencia, remuneración, jornada y demás
              condiciones laborales conforme a la normativa boliviana antes de
              firmar.
            </section>

            <section className="grid gap-4 sm:grid-cols-2">
              <Dato label="Empleador" value="Transporte Tesla" />
              <Dato label="Lugar" value="Potosí, Bolivia" />
              <Dato label="Trabajador" value={contrato.chofer.nombre} />
              <Dato label="CI" value={contrato.chofer.ci} />
              <Dato label="Teléfono" value={contrato.chofer.telefono || "No registrado"} />
              <Dato label="Licencia" value={contrato.chofer.licencia} />
              <Dato label="Cargo" value={contrato.cargo} />
              <Dato
                label="Vigencia del contrato"
                value={`${contrato.fechaInicio} al ${contrato.fechaFin}`}
              />
              <Dato
                label="Remuneración mensual"
                value={
                  contrato.remuneracionBs === undefined
                    ? "PENDIENTE DE DEFINIR"
                    : `Bs ${contrato.remuneracionBs.toFixed(2)}`
                }
              />
              <Dato label="Jornada" value={contrato.jornada} />
            </section>

            <section className="space-y-2 text-sm leading-6">
              <h2 className="font-bold text-stone-900">Condiciones pendientes</h2>
              <p>
                Las partes deben definir y revisar la remuneración, jornada,
                descansos, beneficios y demás condiciones aplicables conforme a
                la normativa boliviana.
              </p>
            </section>

            <section className="grid gap-10 pt-8 sm:grid-cols-2">
              <Firma label="Representante de la empresa" />
              <Firma label="Conductor" />
            </section>

            <footer className="border-t border-stone-300 pt-4 text-center text-xs font-semibold text-stone-600">
              Revisar los datos y condiciones antes de firmar.
            </footer>
          </div>
        </article>
      </div>
    </main>
  );
}

function Dato({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-stone-200 pb-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-1 break-words font-medium text-stone-900">{value}</p>
    </div>
  );
}

function Firma({ label }: { label: string }) {
  return (
    <div className="pt-8 text-center">
      <div className="border-t border-stone-500 pt-2 text-sm">{label}</div>
      <p className="mt-1 text-xs text-stone-500">Firma</p>
    </div>
  );
}
