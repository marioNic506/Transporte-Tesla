"use client";

import { FormEvent, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import Image from "next/image";
import {
  Check,
  Copy,
  KeyRound,
  Pencil,
  Save,
  UserPlus,
  UserRoundX,
  UserRoundCheck,
  X,
} from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { CIUDADES_POR_DEPARTAMENTO } from "@convex/bolivia_locations";
import { confirmDialog } from "@/components/ui/confirm-dialog";

type SellerRecord = {
  _id: Id<"users">;
  name: string;
  email: string;
  profileImageUrl: string | null;
  phone: string;
  documentNumber: string;
  address: string;
  sellerLocation: string;
  createdAt: number;
  status: string;
  terminatedAt: number | null;
};

function errorMessage(cause: unknown) {
  return cause instanceof Error
    ? cause.message.replace(/^Uncaught Error:\s*/, "")
    : "No se pudo completar la operación. Inténtalo nuevamente.";
}

export default function SellerInvitationsPage() {
  const invitations = useQuery(api.admin_auth.listSellerInvites, {});
  const sellers = useQuery(api.admin_auth.listSellers, {});
  const recoveryCandidates = useQuery(
    api.admin_auth.listPasswordRecoveryCandidates,
    {},
  );
  const createInvite = useAction(api.admin_auth.createSellerInvite);
  const revokeInvite = useMutation(api.admin_auth.revokeSellerInvite);
  const terminateSeller = useMutation(api.admin_auth.terminateSellerContract);
  const reactivateSeller = useMutation(api.admin_auth.reactivateSeller);
  const updateSeller = useMutation(api.admin_auth.updateSellerPersonalData);
  const deleteSellerContract = useMutation(
    api.admin_auth.deleteTerminatedSellerContract,
  );
  const issueRecoveryCode = useMutation(
    api.admin_auth.issuePasswordRecoveryCode,
  );
  const [generatedCode, setGeneratedCode] = useState("");
  const [generatedRecoveryCode, setGeneratedRecoveryCode] = useState("");
  const [recoveryRecipient, setRecoveryRecipient] = useState("");
  const [busy, setBusy] = useState(false);
  const [revokingId, setRevokingId] = useState<Id<"seller_invitations"> | null>(null);
  const [updatingSellerId, setUpdatingSellerId] = useState<Id<"users"> | null>(null);
  const [issuingRecoveryFor, setIssuingRecoveryFor] =
    useState<Id<"users"> | null>(null);
  const [editingSeller, setEditingSeller] = useState<SellerRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function generateInvite() {
    setBusy(true);
    setError("");
    setGeneratedCode("");
    setCopied(false);
    try {
      const result = await createInvite({});
      setGeneratedCode(result.code);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      setError("");
    } catch (cause) {
      setError(`No se pudo copiar el código: ${errorMessage(cause)}`);
    }
  }

  async function issueRecovery(userId: Id<"users">, recipient: string) {
    setIssuingRecoveryFor(userId);
    setGeneratedRecoveryCode("");
    setRecoveryRecipient("");
    setError("");
    try {
      const result = await issueRecoveryCode({ userId });
      setGeneratedRecoveryCode(result.code);
      setRecoveryRecipient(recipient);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setIssuingRecoveryFor(null);
    }
  }

  async function copyRecoveryCode() {
    try {
      await navigator.clipboard.writeText(generatedRecoveryCode);
      setError("");
    } catch (cause) {
      setError(`No se pudo copiar el código: ${errorMessage(cause)}`);
    }
  }

  async function revoke(id: Id<"seller_invitations">) {
    if (!await confirmDialog("¿Revocar esta invitación? El código dejará de funcionar.")) {
      return;
    }
    setRevokingId(id);
    setError("");
    try {
      await revokeInvite({ id });
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setRevokingId(null);
    }
  }

  async function changeSellerStatus(
    userId: Id<"users">,
    action: "terminate" | "reactivate"
  ) {
    const message =
      action === "terminate"
        ? "¿Finalizar el contrato? El vendedor perderá acceso, pero sus datos e historial se conservarán."
        : "¿Reactivar el acceso de este vendedor?";
    if (!await confirmDialog(message)) return;

    setUpdatingSellerId(userId);
    setError("");
    try {
      if (action === "terminate") {
        await terminateSeller({ userId });
      } else {
        await reactivateSeller({ userId });
      }
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setUpdatingSellerId(null);
    }
  }

  async function deleteContract(userId: Id<"users">, name: string) {
    if (
      !await confirmDialog(
        `¿Eliminar el contrato finalizado de ${name}? Se quitarán sus credenciales y acceso; las ventas y su identificación histórica se conservarán. Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }
    setUpdatingSellerId(userId);
    setError("");
    try {
      await deleteSellerContract({ userId });
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setUpdatingSellerId(null);
    }
  }

  async function saveSellerData(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingSeller) return;
    const formData = new FormData(event.currentTarget);
    setUpdatingSellerId(editingSeller._id);
    setError("");
    try {
      await updateSeller({
        userId: editingSeller._id,
        name: String(formData.get("name") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        documentNumber: String(formData.get("documentNumber") ?? ""),
        address: String(formData.get("address") ?? ""),
        sellerLocation: String(formData.get("sellerLocation") ?? ""),
      });
      setEditingSeller(null);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setUpdatingSellerId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c62828]">
          Administración de usuarios
        </p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">
          Gestión de vendedores
        </h1>
        <p className="mt-2 text-stone-600">
          Consulta los datos personales, administra el acceso y gestiona invitaciones.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="border-b border-stone-200 px-6 py-4">
          <h2 className="font-semibold text-stone-900">Vendedores registrados</h2>
          <p className="mt-1 text-sm text-stone-600">
            Finalizar el contrato bloquea el acceso y conserva los datos de la cuenta.
          </p>
        </div>
        {editingSeller && (
          <form
            key={editingSeller._id}
            onSubmit={saveSellerData}
            className="grid gap-4 border-b border-stone-200 bg-stone-50 p-6 sm:grid-cols-2"
          >
            <h3 className="font-semibold text-stone-900 sm:col-span-2">
              Completar datos de {editingSeller.name || editingSeller.email}
            </h3>
            <label className="text-sm font-medium text-stone-700">
              Nombre completo
              <input
                name="name"
                defaultValue={editingSeller.name}
                required
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
              />
            </label>
            <label className="text-sm font-medium text-stone-700">
              Correo electrónico (no editable)
              <input
                value={editingSeller.email}
                readOnly
                className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-100 px-3 py-2 text-stone-500"
              />
            </label>
            <label className="text-sm font-medium text-stone-700">
              Teléfono
              <input
                name="phone"
                type="tel"
                defaultValue={editingSeller.phone}
                required
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
              />
            </label>
            <label className="text-sm font-medium text-stone-700">
              CI / documento de identidad
              <input
                name="documentNumber"
                defaultValue={editingSeller.documentNumber}
                required
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
              />
            </label>
            <label className="text-sm font-medium text-stone-700 sm:col-span-2">
              Dirección
              <input
                name="address"
                defaultValue={editingSeller.address}
                required
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
              />
            </label>
            <label className="text-sm font-medium text-stone-700 sm:col-span-2">
              Ciudad/departamento de operación
              <select
                name="sellerLocation"
                defaultValue={editingSeller.sellerLocation}
                required
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2"
              >
                <option value="" disabled>
                  Selecciona la ubicación
                </option>
                {CIUDADES_POR_DEPARTAMENTO.map(
                  ({ departamento, ciudades }) => (
                    <optgroup key={departamento} label={departamento}>
                      {ciudades.map((ciudad) => (
                        <option
                          key={ciudad}
                          value={`${ciudad} · ${departamento}`}
                        >
                          {ciudad}
                        </option>
                      ))}
                    </optgroup>
                  ),
                )}
              </select>
            </label>
            <div className="flex gap-3 sm:col-span-2">
              <button
                type="submit"
                disabled={updatingSellerId === editingSeller._id}
                className="inline-flex items-center gap-2 rounded-lg bg-[#c62828] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a61f1f] disabled:opacity-60"
              >
                <Save size={16} />
                {updatingSellerId === editingSeller._id ? "Guardando…" : "Guardar datos"}
              </button>
              <button
                type="button"
                onClick={() => setEditingSeller(null)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-white"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
        {sellers === undefined ? (
          <p className="px-6 py-5 text-sm text-stone-600">Cargando vendedores…</p>
        ) : sellers.length === 0 ? (
          <p className="px-6 py-5 text-sm text-stone-600">
            Todavía no hay vendedores registrados.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[76rem] text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nombre / correo</th>
                  <th className="px-4 py-3 font-semibold">Teléfono</th>
                  <th className="px-4 py-3 font-semibold">CI / documento</th>
                  <th className="px-4 py-3 font-semibold">Dirección</th>
                  <th className="px-4 py-3 font-semibold">Ubicación</th>
                  <th className="px-4 py-3 font-semibold">Registro / estado</th>
                  <th className="px-4 py-3 font-semibold">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {sellers.map((seller) => (
                  <tr key={seller._id}>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        {seller.profileImageUrl ? (
                          <Image
                            src={seller.profileImageUrl}
                            alt={`Foto de ${seller.name || seller.email}`}
                            width={40}
                            height={40}
                            unoptimized
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 font-semibold text-stone-500"
                          >
                            {(seller.name || seller.email || "V").slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-stone-900">{seller.name || "—"}</p>
                          <p className="text-stone-600">{seller.email || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-stone-700">{seller.phone || "—"}</td>
                    <td className="px-4 py-4 text-stone-700">
                      {seller.documentNumber || "—"}
                    </td>
                    <td className="max-w-xs px-4 py-4 text-stone-700">
                      {seller.address || "—"}
                    </td>
                    <td className="px-4 py-4 text-stone-700">
                      {seller.sellerLocation || "Sin ubicación"}
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-stone-700">
                        {new Date(seller.createdAt).toLocaleDateString("es-BO")}
                      </p>
                      <span
                        className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          seller.status === "active"
                            ? "bg-emerald-100 text-emerald-800"
                            : seller.status === "deleted"
                              ? "bg-stone-200 text-stone-700"
                              : "bg-red-100 text-red-800"
                        }`}
                      >
                        {seller.status === "active"
                          ? "Activo"
                          : seller.status === "deleted"
                            ? "Contrato eliminado · acceso retirado"
                            : "Contrato finalizado"}
                      </span>
                      {seller.status === "terminated" && seller.terminatedAt !== null && (
                        <p className="mt-1 text-xs text-stone-500">
                          Baja: {new Date(seller.terminatedAt).toLocaleDateString("es-BO")}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col items-start gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSeller(seller);
                            setError("");
                          }}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-stone-700 hover:text-stone-900"
                        >
                          <Pencil size={15} />
                          Editar datos
                        </button>
                        {seller.status === "active" ? (
                          <button
                            type="button"
                            onClick={() => void changeSellerStatus(seller._id, "terminate")}
                            disabled={updatingSellerId === seller._id}
                            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-red-700 hover:text-red-900 disabled:opacity-60"
                          >
                            <UserRoundX size={15} />
                            {updatingSellerId === seller._id ? "Guardando…" : "Finalizar contrato"}
                          </button>
                        ) : seller.status === "terminated" ? (
                          <>
                          <button
                            type="button"
                            onClick={() => void changeSellerStatus(seller._id, "reactivate")}
                            disabled={updatingSellerId === seller._id}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-900 disabled:opacity-60"
                          >
                            <UserRoundCheck size={15} />
                            {updatingSellerId === seller._id ? "Guardando…" : "Reactivar"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void deleteContract(
                                seller._id,
                                seller.name || seller.email,
                              )
                            }
                            disabled={updatingSellerId === seller._id}
                            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-red-700 hover:text-red-900 disabled:opacity-60"
                          >
                            <UserRoundX size={15} />
                            {updatingSellerId === seller._id
                              ? "Eliminando…"
                              : "Eliminar contrato finalizado"}
                          </button>
                          </>
                        ) : (
                          <span className="text-xs text-stone-500">
                            Sin acceso y sin contrato activo
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="border-b border-stone-200 px-6 py-4">
          <h2 className="font-semibold text-stone-900">
            Recuperación de contraseñas
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Emite un código de un solo uso, válido por 10 minutos. Entrégalo
            directamente al titular; nunca solicites ni compartas su contraseña.
          </p>
        </div>
        {recoveryCandidates === undefined ? (
          <p className="px-6 py-5 text-sm text-stone-600">
            Cargando cuentas…
          </p>
        ) : recoveryCandidates.length === 0 ? (
          <p className="px-6 py-5 text-sm text-stone-600">
            No hay cuentas activas para recuperar.
          </p>
        ) : (
          <div className="divide-y divide-stone-100">
            {recoveryCandidates.map((candidate) => (
              <div
                key={candidate._id}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
              >
                <div>
                  <p className="font-medium text-stone-900">
                    {candidate.name || candidate.email}
                  </p>
                  <p className="text-sm text-stone-600">
                    {candidate.email} ·{" "}
                    {candidate.role === "cliente" ? "Cliente" : "Vendedor"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void issueRecovery(candidate._id, candidate.email)
                  }
                  disabled={issuingRecoveryFor !== null}
                  className="inline-flex items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-60"
                >
                  <KeyRound size={15} />
                  {issuingRecoveryFor === candidate._id
                    ? "Generando…"
                    : "Emitir código"}
                </button>
              </div>
            ))}
          </div>
        )}
        {generatedRecoveryCode && (
          <div className="m-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-semibold text-emerald-900">
              Código para {recoveryRecipient}. Entrégalo al titular ahora; solo
              se muestra una vez y vence en 10 minutos.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <code className="break-all rounded bg-white px-3 py-2 font-mono text-sm text-stone-900">
                {generatedRecoveryCode}
              </code>
              <button
                type="button"
                onClick={() => void copyRecoveryCode()}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-100"
              >
                <Copy size={16} />
                Copiar código
              </button>
            </div>
          </div>
        )}
      </section>

      <header>
        <h2 className="text-xl font-bold text-stone-900">Invitaciones de vendedores</h2>
        <p className="mt-1 text-sm text-stone-600">
          Cada código se usa una sola vez y no vence; puedes revocarlo antes de que se utilice.
        </p>
      </header>

      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-red-50 p-2 text-[#c62828]">
            <UserPlus size={20} />
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-stone-900">Crear código de invitación</h2>
            <p className="mt-1 text-sm text-stone-600">
              Comparte el código únicamente con el vendedor autorizado. Se muestra
              una sola vez y no se puede recuperar después.
            </p>
            <button
              type="button"
              onClick={() => void generateInvite()}
              disabled={busy}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#c62828] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#a61f1f] disabled:opacity-60"
            >
              <KeyRound size={16} />
              {busy ? "Generando…" : "Generar invitación"}
            </button>
          </div>
        </div>

        {generatedCode && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-semibold text-emerald-900">
              Copia y entrega este código ahora. No volverá a mostrarse.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <code className="break-all rounded bg-white px-3 py-2 font-mono text-sm text-stone-900">
                {generatedCode}
              </code>
              <button
                type="button"
                onClick={() => void copyCode()}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-100"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? "Copiado" : "Copiar"}
              </button>
            </div>
          </div>
        )}
      </section>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="border-b border-stone-200 px-6 py-4">
          <h2 className="font-semibold text-stone-900">Códigos emitidos</h2>
        </div>
        {invitations === undefined ? (
          <p className="px-6 py-5 text-sm text-stone-600">Cargando invitaciones…</p>
        ) : invitations.length === 0 ? (
          <p className="px-6 py-5 text-sm text-stone-600">
            Todavía no se han generado invitaciones.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Creada</th>
                  <th className="px-6 py-3 font-semibold">Estado</th>
                  <th className="px-6 py-3 font-semibold">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {invitations.map((invite) => (
                  <tr key={invite._id}>
                    <td className="px-6 py-4 text-stone-700">
                      {new Date(invite.createdAt).toLocaleString("es-BO")}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          invite.status === "Disponible"
                            ? "bg-emerald-100 text-emerald-800"
                            : invite.status === "Utilizada"
                              ? "bg-stone-100 text-stone-700"
                              : "bg-red-100 text-red-800"
                        }`}
                      >
                        {invite.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {invite.status === "Disponible" ? (
                        <button
                          type="button"
                          onClick={() => void revoke(invite._id)}
                          disabled={revokingId === invite._id}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-red-700 hover:text-red-900 disabled:opacity-60"
                        >
                          <X size={15} />
                          {revokingId === invite._id ? "Revocando…" : "Revocar"}
                        </button>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
