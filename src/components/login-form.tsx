"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { CIUDADES_POR_DEPARTAMENTO } from "@convex/bolivia_locations";
import {
  ciNitBoliviaSchema,
  correoRequeridoSchema,
  fieldErrorFor,
  getConvexErrorMessage,
  getFieldErrors,
  telefonoBoliviaSchema,
  trimmedText,
  type FieldErrors,
} from "@/lib/validators";
import { z } from "zod";

const authCredentialsSchema = z.object({
  email: correoRequeridoSchema,
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(128, "La contraseña no puede superar 128 caracteres."),
});

const signupDetailsSchema = z.object({
  name: trimmedText("El nombre completo", 2, 120),
  phone: telefonoBoliviaSchema,
  documentNumber: ciNitBoliviaSchema,
  address: trimmedText("La dirección", 2, 200),
});

type Role = "admin" | "vendedor" | "cliente";
const homeByRole: Record<Role, string> = {
  admin: "/admin",
  vendedor: "/vendedor",
  cliente: "/cliente",
};

export default function LoginForm({
  adminOnly = false,
}: {
  adminOnly?: boolean;
}) {
  const router = useRouter();
  const { signIn, signOut } = useAuthActions();
  const { isAuthenticated } = useConvexAuth();
  const [flow, setFlow] = useState<"signIn" | "signUp" | "reset">("signIn");
  const [role, setRole] = useState<Role>(adminOnly ? "admin" : "cliente");
  const [pendingRole, setPendingRole] = useState<Role | null>(null);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [rejectingSession, setRejectingSession] = useState(false);
  const user = useQuery(api.authz.currentUser, isAuthenticated ? {} : "skip");
  const branding = useQuery(api.configuracion.obtenerMarcaPublica, {});
  const setupStatus = useQuery(
    api.authz.adminSetupStatus,
    adminOnly ? {} : "skip",
  );
  const hasActiveSession = isAuthenticated && user !== undefined;
  const activeSessionRoleAllowed =
    user?.role &&
    (adminOnly
      ? user.role === "admin"
      : user.role === "cliente" || user.role === "vendedor");

  function clearFieldError(field: string) {
    setFieldErrors((current) => ({ ...current, [field]: "" }));
  }

  function authErrorMessage(cause: unknown) {
    const message = getConvexErrorMessage(cause, "");
    if (
      flow === "signUp" &&
      /InvalidAccountId/i.test(message)
    ) {
      return "Este correo ya tiene una cuenta. Inicia sesión o usa otro correo.";
    }
    if (
      flow === "reset" &&
      /Invalid code|Could not verify code|InvalidAccountId/i.test(message)
    ) {
      return "El correo o el código no corresponden, o el código ya venció. Pide uno nuevo al administrador.";
    }
    if (/InvalidSecret|InvalidAccountId|Invalid credentials/i.test(message)) {
      return "El correo o la contraseña son incorrectos. Verifica tus datos e inténtalo de nuevo.";
    }
    if (/TooManyFailedAttempts/i.test(message)) {
      return "Hubo demasiados intentos fallidos. Espera un momento antes de volver a intentarlo.";
    }
    return message || "No se pudo completar el acceso. Inténtalo nuevamente.";
  }

  useEffect(() => {
    if (
      !isAuthenticated ||
      user === undefined ||
      rejectingSession
    ) {
      return;
    }
    const roleAllowed = user?.role
      ? adminOnly
        ? user.role === "admin"
        : user.role === "cliente" || user.role === "vendedor"
      : false;
    const roleMismatch =
      pendingRole !== null && user?.role !== pendingRole;
    if (!roleAllowed || roleMismatch) {
      const message = !roleAllowed
        ? !user?.role
          ? "La sesión activa no tiene un usuario o rol válido. Se cerró; inicia sesión nuevamente."
          : adminOnly
            ? "La sesión activa no es de administrador. Se cerró; inicia sesión con la cuenta administrativa."
            : "La sesión activa no es válida para este inicio de sesión. Se cerró; inicia sesión nuevamente."
        : `Las credenciales corresponden a una cuenta ${user?.role}. Selecciona ese tipo de cuenta e inténtalo otra vez.`;
      setRejectingSession(true);
      setBusy(true);
      void signOut()
        .then(() => {
          setPendingRole(null);
          setError(message);
        })
        .catch((cause) => {
          setError(getConvexErrorMessage(cause, "No se pudo validar el tipo de cuenta."));
        })
        .finally(() => {
          setBusy(false);
        });
      return;
    }
    if (pendingRole && user?.role) {
      router.replace(homeByRole[user.role]);
    }
  }, [
    adminOnly,
    isAuthenticated,
    pendingRole,
    rejectingSession,
    router,
    signOut,
    user,
  ]);

  useEffect(() => {
    if (
      adminOnly &&
      flow === "signUp" &&
      role === "admin" &&
      setupStatus?.adminExists &&
      !setupStatus.adminRecoveryAvailable
    ) {
      setFlow("signIn");
      setError("La cuenta administrativa ya tiene credenciales de acceso.");
    }
  }, [adminOnly, flow, role, setupStatus]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(
      formData.get(flow === "reset" ? "newPassword" : "password") ?? "",
    );
    const credentials = authCredentialsSchema.safeParse({ email, password });
    const errors: FieldErrors = credentials.success
      ? {}
      : getFieldErrors(credentials.error);
    if (flow === "reset" && errors.password) {
      errors.newPassword = errors.password;
      delete errors.password;
    }

    if (flow === "signUp" && (!adminOnly || !setupStatus?.adminRecoveryAvailable)) {
      const requiredDetails =
        !adminOnly && role === "vendedor"
          ? {
              name: formData.get("name"),
              phone: formData.get("phone"),
              documentNumber: formData.get("documentNumber"),
              address: formData.get("address"),
            }
          : { name: formData.get("name") };
      const detailsSchema =
        !adminOnly && role === "vendedor"
          ? signupDetailsSchema
          : z.object({ name: trimmedText("El nombre completo", 2, 120) });
      const details = detailsSchema.safeParse(requiredDetails);
      if (!details.success) Object.assign(errors, getFieldErrors(details.error));
      else {
        if ("phone" in requiredDetails) {
          formData.set("phone", String(formData.get("phone") ?? "").trim());
        }
        if ("documentNumber" in requiredDetails) {
          formData.set(
            "documentNumber",
            String(formData.get("documentNumber") ?? "").trim().replace(/\s+/g, ""),
          );
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError("Revisa los campos indicados antes de continuar.");
      return;
    }

    formData.set("email", String(formData.get("email") ?? "").trim());
    if (formData.has("name")) {
      formData.set("name", String(formData.get("name") ?? "").trim());
    }
    if (formData.has("address")) {
      formData.set("address", String(formData.get("address") ?? "").trim());
    }
    formData.set("flow", flow === "reset" ? "reset-verification" : flow);
    formData.set("accountType", role);
    setBusy(true);
    setRejectingSession(false);
    setPendingRole(role);

    try {
      await signIn("password", formData);
    } catch (cause) {
      setPendingRole(null);
      const message = getConvexErrorMessage(
        cause,
        "No se pudo completar el acceso. Inténtalo nuevamente.",
      );
      if (
        adminOnly &&
        flow === "signIn" &&
        setupStatus?.adminRecoveryAvailable &&
        message.includes("InvalidAccountId")
      ) {
        setFlow("signUp");
        setError(
          "El administrador existe, pero no tiene una cuenta de contraseña vinculada. Completa la recuperación con el código temporal configurado en Convex y define una contraseña nueva.",
        );
      } else {
        setError(authErrorMessage(cause));
      }
    } finally {
      setBusy(false);
    }
  }

  async function changeAccount() {
    setBusy(true);
    setError("");
    try {
      await signOut();
      setPendingRole(null);
    } catch (cause) {
      setError(getConvexErrorMessage(cause, "No se pudo cerrar la sesión actual."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf9f7] px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-stone-200 border-t-4 border-t-[#c62828] bg-white p-7 shadow-lg">
        <p className="text-sm font-bold tracking-widest text-[#c62828]">
          {adminOnly ? "ACCESO ADMINISTRATIVO · " : ""}
          {branding?.nombreComercial ?? "Transporte Tesla"} ·{" "}
          {branding?.ciudadBase ?? "Potosí"}
        </p>
        <h1 className="mt-5 text-2xl font-bold text-stone-900">
          {flow === "signIn"
            ? "Iniciar sesión"
            : adminOnly && setupStatus?.adminRecoveryAvailable
              ? "Recuperar acceso administrativo"
              : flow === "reset"
                ? "Restablecer contraseña"
                : "Crear una cuenta"}
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          {flow === "signIn"
            ? adminOnly
              ? "Acceso exclusivo para administración."
              : "Elige cliente o vendedor e ingresa tus credenciales."
            : flow === "reset"
              ? "Solicita al administrador un código temporal y úsalo aquí para elegir una contraseña nueva."
              : adminOnly && setupStatus?.adminRecoveryAvailable
                ? "Vincula una nueva contraseña al administrador existente. Sus datos no se eliminarán."
                : adminOnly
                  ? "Activa la cuenta inicial de administración."
                  : "Elige el tipo de cuenta que te corresponde."}
        </p>

        {(flow === "signIn" || flow === "reset") && !adminOnly && (
          <label className="mt-6 block text-sm font-medium text-stone-700">
            Tipo de cuenta
            <select
              value={role}
              onChange={(event) => {
                setRole(event.target.value as Role);
                setError("");
                setFieldErrors({});
              }}
              disabled={busy || hasActiveSession}
              className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5"
            >
              <option value="cliente">Cliente</option>
              <option value="vendedor">Vendedor</option>
            </select>
          </label>
        )}

        {hasActiveSession ? (
          <div className="mt-6 space-y-4 rounded-lg border border-stone-200 bg-stone-50 p-4">
            {user?.role && activeSessionRoleAllowed ? (
              <>
                <p className="text-sm text-stone-700">
                  Ya hay una sesión activa como{" "}
                  <strong className="capitalize">{user.role}</strong>.
                </p>
                {pendingRole && user.role !== pendingRole && (
                  <p role="alert" className="text-sm text-red-700">
                    Esta cuenta no corresponde al tipo seleccionado. Cierra la
                    sesión y vuelve a ingresar con el rol correcto.
                  </p>
                )}
                <Link
                  href={homeByRole[user.role]}
                  className="block rounded-lg bg-[#c62828] px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#a61f1f]"
                >
                  Continuar a mi espacio
                </Link>
              </>
            ) : (
              <p role="alert" className="text-sm text-red-700">
                {!user?.role
                  ? "La sesión actual no tiene un rol válido. Cierra sesión para volver a ingresar."
                  : adminOnly
                    ? "Esta sesión no es de administrador. Se cerrará para mostrar el acceso correcto."
                    : "Las cuentas de administrador deben usar /admin."}
              </p>
            )}
            <button
              type="button"
              onClick={() => void changeAccount()}
              disabled={busy}
              className="w-full rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-white disabled:opacity-60"
            >
              {busy ? "Cerrando sesión…" : "Cerrar sesión y cambiar de cuenta"}
            </button>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="mt-6 space-y-4">
            {adminOnly && flow === "signUp" && setupStatus === undefined ? (
              <p className="rounded-lg bg-stone-50 px-3 py-2 text-sm text-stone-600">
                Verificando si hace falta activar la cuenta inicial…
              </p>
            ) : (
              flow === "signUp" && (
                <>
                  {!adminOnly && (
                    <label className="block text-sm font-medium text-stone-700">
                      Tipo de cuenta
                      <select
                        name="accountType"
                        value={role}
                        onChange={(event) => {
                          setRole(event.target.value as Role);
                          setFieldErrors({});
                        }}
                        className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5"
                      >
                        <option value="cliente">Cliente</option>
                        <option value="vendedor">
                          Vendedor (requiere invitación)
                        </option>
                      </select>
                    </label>
                  )}
                  {(!adminOnly || !setupStatus?.adminRecoveryAvailable) && (
                    <label className="block text-sm font-medium text-stone-700">
                      Nombre completo
                      <input
                        name="name"
                        autoComplete="name"
                        required
                        {...fieldErrorFor(fieldErrors, "name")}
                        onChange={() => clearFieldError("name")}
                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5"
                      />
                      {fieldErrors.name && <span id="name-error" className="mt-1 block text-sm text-red-700">{fieldErrors.name}</span>}
                    </label>
                  )}
                  {role === "vendedor" && (
                    <>
                      <label className="block text-sm font-medium text-stone-700">
                        Teléfono
                        <input
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          required
                          {...fieldErrorFor(fieldErrors, "phone")}
                          onChange={() => clearFieldError("phone")}
                          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5"
                        />
                        {fieldErrors.phone && <span id="phone-error" className="mt-1 block text-sm text-red-700">{fieldErrors.phone}</span>}
                      </label>
                      <label className="block text-sm font-medium text-stone-700">
                        CI / documento de identidad
                        <input
                          name="documentNumber"
                          autoComplete="off"
                          required
                          {...fieldErrorFor(fieldErrors, "documentNumber")}
                          onChange={() => clearFieldError("documentNumber")}
                          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5"
                        />
                        {fieldErrors.documentNumber && <span id="documentNumber-error" className="mt-1 block text-sm text-red-700">{fieldErrors.documentNumber}</span>}
                      </label>
                      <label className="block text-sm font-medium text-stone-700">
                        Dirección
                        <input
                          name="address"
                          autoComplete="street-address"
                          required
                          {...fieldErrorFor(fieldErrors, "address")}
                          onChange={() => clearFieldError("address")}
                          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5"
                        />
                        {fieldErrors.address && <span id="address-error" className="mt-1 block text-sm text-red-700">{fieldErrors.address}</span>}
                      </label>
                      <label className="block text-sm font-medium text-stone-700">
                        Ciudad/departamento donde operas
                        <select
                          name="sellerLocation"
                          required
                          defaultValue=""
                          className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5"
                        >
                          <option value="" disabled>
                            Selecciona tu ubicación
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
                    </>
                  )}
                  {(adminOnly || role === "vendedor") && (
                    <label className="block text-sm font-medium text-stone-700">
                      {adminOnly && setupStatus?.adminRecoveryAvailable
                        ? "Código temporal de recuperación"
                        : adminOnly
                          ? "Código inicial de configuración"
                          : "Código de invitación"}
                      <input
                        name="invitationCode"
                        type="password"
                        autoComplete="off"
                        required
                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5"
                      />
                    </label>
                  )}
                </>
              )
            )}

            <label className="block text-sm font-medium text-stone-700">
              Correo electrónico
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                {...fieldErrorFor(fieldErrors, "email")}
                onChange={() => clearFieldError("email")}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5"
              />
              {fieldErrors.email && <span id="email-error" className="mt-1 block text-sm text-red-700">{fieldErrors.email}</span>}
            </label>
            {flow === "reset" && (
              <label className="block text-sm font-medium text-stone-700">
                Código temporal del administrador
                <input
                  name="code"
                  autoComplete="one-time-code"
                  required
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5"
                />
              </label>
            )}
            <label className="block text-sm font-medium text-stone-700">
              {flow === "reset" ? "Nueva contraseña" : "Contraseña"}
              <input
                name={flow === "reset" ? "newPassword" : "password"}
                type="password"
                autoComplete={
                  flow === "signIn" ? "current-password" : "new-password"
                }
                minLength={8}
                required
                {...fieldErrorFor(fieldErrors, flow === "reset" ? "newPassword" : "password")}
                onChange={() =>
                  clearFieldError(flow === "reset" ? "newPassword" : "password")
                }
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5"
              />
              {fieldErrors[flow === "reset" ? "newPassword" : "password"] && (
                <span id={`${flow === "reset" ? "newPassword" : "password"}-error`} className="mt-1 block text-sm text-red-700">
                  {fieldErrors[flow === "reset" ? "newPassword" : "password"]}
                </span>
              )}
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={
                busy ||
                (flow === "signUp" &&
                  adminOnly &&
                  (setupStatus === undefined ||
                    (setupStatus.adminExists &&
                      !setupStatus.adminRecoveryAvailable)))
              }
              className="w-full rounded-lg bg-[#c62828] px-4 py-3 font-semibold text-white hover:bg-[#a61f1f] disabled:opacity-60"
            >
              {busy
                ? "Procesando…"
                : flow === "signIn"
                  ? "Ingresar"
                  : flow === "reset"
                    ? "Cambiar contraseña"
                    : adminOnly && setupStatus?.adminRecoveryAvailable
                      ? "Restablecer acceso administrativo"
                      : "Crear cuenta"}
            </button>
          </form>
        )}

        {!hasActiveSession && (
          <button
            type="button"
            onClick={() => {
              if (
                flow === "signIn" &&
                adminOnly &&
                (setupStatus === undefined ||
                  (setupStatus.adminExists &&
                    !setupStatus.adminRecoveryAvailable))
              ) {
                setError(
                  setupStatus?.adminExists
                    ? "La cuenta administrativa ya tiene credenciales. Inicia sesión con ellas."
                    : "Espera a que se compruebe el estado de la cuenta inicial.",
                );
                return;
              }
              setFlow(flow === "signIn" ? "signUp" : "signIn");
              setError("");
              setFieldErrors({});
            }}
            hidden={
              adminOnly &&
              flow === "signIn" &&
              setupStatus?.adminExists === true &&
              !setupStatus.adminRecoveryAvailable
            }
            className="mt-4 w-full text-sm font-medium text-[#b91c1c] hover:underline"
          >
            {flow === "signIn"
              ? adminOnly
                ? setupStatus?.adminRecoveryAvailable
                  ? "Recuperar acceso de administrador"
                  : "Activar cuenta inicial de administrador"
                : "¿Eres nuevo? Crear cuenta"
              : "Ya tengo cuenta"}
          </button>
        )}
        {!hasActiveSession && !adminOnly && flow === "signIn" && (
          <button
            type="button"
            onClick={() => {
              setFlow("reset");
              setError("");
              setFieldErrors({});
            }}
            className="mt-2 w-full text-sm font-medium text-stone-600 hover:text-[#b91c1c] hover:underline"
          >
            ¿Olvidaste tu contraseña? Recuperar con código
          </button>
        )}
        {!hasActiveSession && flow === "reset" && (
          <button
            type="button"
            onClick={() => {
              setFlow("signIn");
              setError("");
              setFieldErrors({});
            }}
            className="mt-2 w-full text-sm font-medium text-stone-600 hover:text-[#b91c1c] hover:underline"
          >
            Volver al inicio de sesión
          </button>
        )}
        {!hasActiveSession &&
          !adminOnly &&
          flow === "signUp" &&
          role === "cliente" && (
            <p className="mt-4 text-xs leading-5 text-stone-500">
              La cuenta de cliente es para consultar salidas, reservar asientos
              y ver tus recibos.
            </p>
          )}
      </section>
    </main>
  );
}
