import { Email } from "@convex-dev/auth/providers/Email";
import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";
import type { MutationCtx } from "./_generated/server";
import { hashCode } from "./_auth_helpers";
import { isSellerLocation } from "./bolivia_locations";

function normalizeEmail(value: unknown) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Ingresa un correo electrónico válido.");
  }
  return email;
}

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Password({
      reset: Email({
        maxAge: 10 * 60,
        sendVerificationRequest: async () => {
          throw new Error("Solicita un código de recuperación al administrador.");
        },
      }),
      profile(params): { email: string; [key: string]: string } {
        const email = normalizeEmail(params.email);
        if (params.flow !== "signUp") return { email };

        const name = typeof params.name === "string" ? params.name.trim() : "";
        const role = params.accountType;

        if (role === "admin") {
          const configuredEmail = process.env.INITIAL_ADMIN_EMAIL
            ?.trim()
            .toLowerCase();
          const setupCode = process.env.INITIAL_ADMIN_SETUP_CODE;
          if (!configuredEmail || !setupCode) {
            throw new Error("La configuración inicial del administrador no está habilitada.");
          }
          if (
            email !== configuredEmail ||
            typeof params.invitationCode !== "string" ||
            params.invitationCode.trim() !== setupCode.trim()
          ) {
            throw new Error("El correo o código de configuración del administrador no es válido.");
          }
          return { email, ...(name ? { name } : {}), role: "admin" as const };
        }

        if (role === "vendedor") {
          const code =
            typeof params.invitationCode === "string"
              ? params.invitationCode.trim()
              : "";
          if (!code) throw new Error("Ingresa el código de invitación del vendedor.");
          const name = typeof params.name === "string" ? params.name.trim() : "";
          const phone = typeof params.phone === "string" ? params.phone.trim() : "";
          const documentNumber =
            typeof params.documentNumber === "string"
              ? params.documentNumber.trim()
              : "";
          const address =
            typeof params.address === "string" ? params.address.trim() : "";
          const sellerLocation =
            typeof params.sellerLocation === "string"
              ? params.sellerLocation.trim()
              : "";
          if (!name || !phone || !documentNumber || !address || !sellerLocation) {
            throw new Error("Completa tus datos personales y selecciona tu ubicación de operación.");
          }
          if (!isSellerLocation(sellerLocation)) {
            throw new Error("Selecciona una ciudad válida para tu ubicación de operación.");
          }

          return {
            email,
            name,
            phone,
            documentNumber,
            address,
            sellerLocation,
            role: "vendedor" as const,
            sellerInviteCode: code,
            sellerStatus: "active" as const,
          };
        }

        return {
          email,
          ...(name ? { name } : {}),
          role: "cliente" as const,
        };
      },
    }),
  ],
  callbacks: {
    async createOrUpdateUser(ctx, { existingUserId, profile }) {
      const typedCtx = ctx as MutationCtx;

      if (existingUserId !== null) {
        if (!(await typedCtx.db.get(existingUserId))) {
          throw new Error("No se encontró el usuario asociado a esta cuenta.");
        }
        return existingUserId;
      }

      const email = typeof profile.email === "string" ? profile.email : "";
      const name = typeof profile.name === "string" ? profile.name : undefined;

      if (profile.role === "admin") {
        const admins = await typedCtx.db
          .query("users")
          .withIndex("by_role", (q) => q.eq("role", "admin"))
          .collect();

        if (admins.length > 0) {
          const [admin] = admins;
          if (
            admins.length !== 1 ||
            admin.email?.trim().toLowerCase() !== email
          ) {
            throw new Error(
              "No se pudo vincular la cuenta. Verifica el correo del administrador y la configuración de Convex.",
            );
          }
          return admin._id;
        }

        return typedCtx.db.insert("users", {
          email,
          ...(name ? { name } : {}),
          role: "admin",
          canalRegistro: "administracion",
        });
      }

      if (profile.role === "vendedor") {
        if (typeof profile.sellerInviteCode !== "string") {
          throw new Error("No se encontró la invitación del vendedor.");
        }
        const phone = typeof profile.phone === "string" ? profile.phone : "";
        const documentNumber =
          typeof profile.documentNumber === "string"
            ? profile.documentNumber
            : "";
        const address =
          typeof profile.address === "string" ? profile.address : "";
        const sellerLocation =
          typeof profile.sellerLocation === "string"
            ? profile.sellerLocation
            : "";
        if (!email || !name || !phone || !documentNumber || !address || !sellerLocation) {
          throw new Error("Completa todos los datos del vendedor.");
        }
        if (!isSellerLocation(sellerLocation)) {
          throw new Error("La ubicación de operación seleccionada no es válida.");
        }

        const codeHash = await hashCode(profile.sellerInviteCode);
        const invite = await typedCtx.db
          .query("seller_invitations")
          .withIndex("by_code_hash", (q) => q.eq("codeHash", codeHash))
          .first();
        if (!invite || invite.usedBy || invite.revokedAt) {
          throw new Error("El código de invitación no existe, ya fue usado o fue revocado.");
        }

        const userId = await typedCtx.db.insert("users", {
          email,
          name,
          phone,
          documentNumber,
          address,
          sellerLocation,
          role: "vendedor",
          canalRegistro: "vendedor",
          sellerStatus: "active",
        });
        await typedCtx.db.patch(invite._id, {
          usedBy: userId,
          usedAt: Date.now(),
        });
        return userId;
      }

      return typedCtx.db.insert("users", {
        email,
        ...(name ? { name } : {}),
        role: "cliente",
        canalRegistro: "pagina",
      });
    },
    async beforeSessionCreation(ctx, { userId }) {
      const user = await ctx.db.get(userId);
      if (
        user?.role === "vendedor" &&
        (user.sellerStatus === "terminated" || user.sellerContractDeletedAt)
      ) {
        throw new Error("Tu contrato fue finalizado. Comunícate con el administrador.");
      }
    },
  },
});
