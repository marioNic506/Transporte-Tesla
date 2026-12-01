import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { hashCode } from "./_auth_helpers";
import { internalMutation } from "./_generated/server";
import { adminAction, adminMutation, adminQuery } from "./authz";
import { isSellerLocation } from "./bolivia_locations";

function makeCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const createSellerInvite = adminAction({
  args: {},
  handler: async (ctx) => {
    const createdBy = await getAuthUserId(ctx);
    if (!createdBy) throw new ConvexError("Inicia sesión como administrador.");

    const code = makeCode();
    await ctx.runMutation(internal.admin_auth.storeSellerInvite, {
      codeHash: await hashCode(code),
      createdBy,
    });
    return { code };
  },
});
export const storeSellerInvite = internalMutation({
  args: { codeHash: v.string(), createdBy: v.id("users") },
  handler: async (ctx, { codeHash, createdBy }) => {
    const user = await ctx.db.get(createdBy);
    if (user?.role !== "admin") {
      throw new ConvexError("Solo un administrador puede crear invitaciones.");
    }

    return await ctx.db.insert("seller_invitations", {
      codeHash,
      createdBy,
      createdAt: Date.now(),
    });
  },
});

export const listSellerInvites = adminQuery({
  args: {},
  handler: async (ctx) => {
    const invites = await ctx.db
      .query("seller_invitations")
      .order("desc")
      .collect();
    return invites.map((invite) => ({
      _id: invite._id,
      createdAt: invite.createdAt,
      usedAt: invite.usedAt,
      revokedAt: invite.revokedAt,
      status: invite.revokedAt
        ? "Revocada"
        : invite.usedBy
          ? "Utilizada"
          : "Disponible",
    }));
  },
});

export const listSellers = adminQuery({
  args: {},
  handler: async (ctx) => {
    const sellers = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "vendedor"))
      .order("desc")
      .collect();
    return Promise.all(sellers.map(async (seller) => ({
      _id: seller._id,
      name: seller.name ?? "",
      email: seller.email ?? "",
      profileImageUrl: seller.profileImageStorageId
        ? await ctx.storage.getUrl(seller.profileImageStorageId)
        : null,
      phone: seller.phone ?? "",
      documentNumber: seller.documentNumber ?? "",
      address: seller.address ?? "",
      sellerLocation: seller.sellerLocation ?? "",
      createdAt: seller._creationTime,
      status: seller.sellerContractDeletedAt
        ? "deleted"
        : seller.sellerStatus === "terminated"
          ? "terminated"
          : "active",
      terminatedAt: seller.sellerTerminatedAt ?? null,
    })));
  },
});

export const listPasswordRecoveryCandidates = adminQuery({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    return users
      .filter(
        (user) =>
          (user.role === "cliente" ||
            (user.role === "vendedor" &&
              user.sellerStatus !== "terminated" &&
              !user.sellerContractDeletedAt)) &&
          Boolean(user.email),
      )
      .map((user) => ({
        _id: user._id,
        name: user.name ?? "",
        email: user.email ?? "",
        role: user.role as "cliente" | "vendedor",
      }));
  },
});

export const issuePasswordRecoveryCode = adminMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId);
    if (
      !user?.email ||
      (user.role !== "cliente" && user.role !== "vendedor") ||
      (user.role === "vendedor" &&
        (user.sellerStatus === "terminated" || user.sellerContractDeletedAt))
    ) {
      throw new ConvexError("La cuenta no puede recuperar su contraseña.");
    }

    const email = user.email.trim().toLowerCase();
    const account = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", "password").eq("providerAccountId", email),
      )
      .unique();
    if (!account || account.userId !== userId) {
      throw new ConvexError("La cuenta no tiene credenciales de contraseña activas.");
    }

    const priorCodes = await ctx.db
      .query("authVerificationCodes")
      .withIndex("accountId", (q) => q.eq("accountId", account._id))
      .collect();
    for (const priorCode of priorCodes) {
      await ctx.db.delete(priorCode._id);
    }

    const code = makeCode();
    await ctx.db.insert("authVerificationCodes", {
      accountId: account._id,
      provider: "email",
      code: await hashCode(code),
      expirationTime: Date.now() + 10 * 60 * 1000,
    });
    return { code };
  },
});

export const terminateSellerContract = adminMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const adminId = await getAuthUserId(ctx);
    if (!adminId) throw new ConvexError("Inicia sesión como administrador.");
    const seller = await ctx.db.get(userId);
    if (!seller || seller.role !== "vendedor") {
      throw new ConvexError("La cuenta de vendedor no existe.");
    }
    if (seller.sellerStatus === "terminated") {
      throw new ConvexError("El contrato de este vendedor ya fue finalizado.");
    }

    await ctx.db.patch(userId, {
      sellerStatus: "terminated",
      sellerTerminatedAt: Date.now(),
      sellerTerminatedBy: adminId,
    });
  },
});

export const reactivateSeller = adminMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const adminId = await getAuthUserId(ctx);
    if (!adminId) throw new ConvexError("Inicia sesión como administrador.");
    const seller = await ctx.db.get(userId);
    if (!seller || seller.role !== "vendedor") {
      throw new ConvexError("La cuenta de vendedor no existe.");
    }
    if (seller.sellerStatus !== "terminated") {
      throw new ConvexError("La cuenta de este vendedor ya está activa.");
    }
    if (seller.sellerContractDeletedAt) {
      throw new ConvexError("El contrato de este vendedor ya fue eliminado.");
    }

    await ctx.db.patch(userId, {
      sellerStatus: "active",
      sellerReactivatedAt: Date.now(),
      sellerReactivatedBy: adminId,
    });
  },
});

export const deleteTerminatedSellerContract = adminMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const seller = await ctx.db.get(userId);
    if (!seller || seller.role !== "vendedor") {
      throw new ConvexError("La cuenta de vendedor no existe.");
    }
    if (seller.sellerStatus !== "terminated") {
      throw new ConvexError("Solo se puede eliminar un contrato ya finalizado.");
    }
    if (seller.sellerContractDeletedAt) {
      throw new ConvexError("El contrato de este vendedor ya fue eliminado.");
    }

    const accounts = await ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) => q.eq("userId", userId))
      .collect();
    for (const account of accounts) {
      const verificationCodes = await ctx.db
        .query("authVerificationCodes")
        .withIndex("accountId", (q) => q.eq("accountId", account._id))
        .collect();
      for (const verificationCode of verificationCodes) {
        await ctx.db.delete(verificationCode._id);
      }
      await ctx.db.delete(account._id);
    }

    const sessions = await ctx.db
      .query("authSessions")
      .withIndex("userId", (q) => q.eq("userId", userId))
      .collect();
    for (const session of sessions) {
      const refreshTokens = await ctx.db
        .query("authRefreshTokens")
        .withIndex("sessionId", (q) => q.eq("sessionId", session._id))
        .collect();
      for (const refreshToken of refreshTokens) {
        await ctx.db.delete(refreshToken._id);
      }
      await ctx.db.delete(session._id);
    }

    await ctx.db.patch(userId, { sellerContractDeletedAt: Date.now() });
  },
});

export const updateSellerPersonalData = adminMutation({
  args: {
    userId: v.id("users"),
    name: v.string(),
    phone: v.string(),
    documentNumber: v.string(),
    address: v.string(),
    sellerLocation: v.string(),
  },
  handler: async (
    ctx,
    { userId, name, phone, documentNumber, address, sellerLocation },
  ) => {
    const seller = await ctx.db.get(userId);
    if (!seller || seller.role !== "vendedor") {
      throw new ConvexError("La cuenta de vendedor no existe.");
    }

    const fields = {
      name: name.trim(),
      phone: phone.trim(),
      documentNumber: documentNumber.trim(),
      address: address.trim(),
      sellerLocation: sellerLocation.trim(),
    };
    if (Object.values(fields).some((value) => !value)) {
      throw new ConvexError("Completa todos los datos personales del vendedor.");
    }
    if (!isSellerLocation(fields.sellerLocation)) {
      throw new ConvexError("Selecciona una ciudad válida para la ubicación de operación.");
    }

    await ctx.db.patch(userId, fields);
  },
});

export const revokeSellerInvite = adminMutation({
  args: { id: v.id("seller_invitations") },
  handler: async (ctx, { id }) => {
    const invite = await ctx.db.get(id);
    if (!invite) throw new ConvexError("La invitación no existe.");
    if (invite.usedBy) {
      throw new ConvexError("La invitación ya fue utilizada.");
    }
    if (invite.revokedAt) {
      throw new ConvexError("La invitación ya fue revocada.");
    }

    await ctx.db.patch(id, { revokedAt: Date.now() });
  },
});
