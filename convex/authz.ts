import { getAuthUserId } from "@convex-dev/auth/server";
import {
  customAction,
  customMutation,
  customQuery,
} from "convex-helpers/server/customFunctions";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import {
  action,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";

export type AppRole = "admin" | "vendedor" | "cliente";
type RoleContext = QueryCtx | MutationCtx;

async function requireRole(ctx: RoleContext, allowedRoles: readonly AppRole[]) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new ConvexError("Inicia sesión para continuar.");
  }

  const user = await ctx.db.get(userId);
  if (!user || !user.role || !allowedRoles.includes(user.role)) {
    throw new ConvexError("No tienes permiso para realizar esta acción.");
  }
  if (
    user.role === "vendedor" &&
    (user.sellerStatus === "terminated" || user.sellerContractDeletedAt)
  ) {
    throw new ConvexError("Tu contrato fue finalizado. Comunícate con el administrador.");
  }
}

function roleQuery(allowedRoles: readonly AppRole[]) {
  return customQuery(query, {
    args: {},
    input: async (ctx, args) => {
      await requireRole(ctx, allowedRoles);
      return { ctx, args };
    },
  });
}

function roleMutation(allowedRoles: readonly AppRole[]) {
  return customMutation(mutation, {
    args: {},
    input: async (ctx, args) => {
      await requireRole(ctx, allowedRoles);
      return { ctx, args };
    },
  });
}

function roleAction(allowedRoles: readonly AppRole[]) {
  return customAction(action, {
    args: {},
    input: async (ctx, args) => {
      const userId = await getAuthUserId(ctx);
      const role = userId
        ? await ctx.runQuery(internal.authz.roleForUser, { userId })
        : null;
      if (!role || !allowedRoles.includes(role)) {
        throw new ConvexError("No tienes permiso para realizar esta acción.");
      }
      return { ctx, args };
    },
  });
}

export const adminQuery = roleQuery(["admin"]);
export const adminMutation = roleMutation(["admin"]);
export const adminAction = roleAction(["admin"]);
export const staffQuery = roleQuery(["admin", "vendedor"]);
export const staffMutation = roleMutation(["admin", "vendedor"]);
export const sellerMutation = roleMutation(["vendedor"]);
export const fleetCatalogQuery = roleQuery(["admin", "vendedor", "cliente"]);
export const customerQuery = roleQuery(["cliente"]);
export const customerMutation = roleMutation(["cliente"]);
export const sellerOrCustomerQuery = roleQuery(["vendedor", "cliente"]);
export const sellerOrCustomerMutation = roleMutation(["vendedor", "cliente"]);

export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const user = await ctx.db.get(userId);
    if (!user) return null;
    const profileImageUrl = user.profileImageStorageId
      ? await ctx.storage.getUrl(user.profileImageStorageId)
      : null;
    return {
      _id: user._id,
      name: user.name ?? "",
      email: user.email ?? "",
      profileImageUrl,
      sellerLocation: user.sellerLocation ?? null,
      role:
        user.role === "vendedor" &&
        (user.sellerStatus === "terminated" || user.sellerContractDeletedAt)
          ? null
          : user.role ?? null,
    };
  },
});

export const generateProfileImageUploadUrl = sellerMutation({
  args: {},
  handler: async (ctx) => ctx.storage.generateUploadUrl(),
});

export const updateProfileImage = sellerMutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError("Inicia sesión para continuar.");
    const metadata = await ctx.storage.getMetadata(storageId);
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (
      !metadata ||
      !allowedTypes.includes(metadata.contentType ?? "") ||
      metadata.size > 5 * 1024 * 1024
    ) {
      throw new ConvexError("La foto debe ser JPG, PNG o WebP y pesar hasta 5 MB.");
    }

    const user = await ctx.db.get(userId);
    if (!user || user.role !== "vendedor") {
      throw new ConvexError("Solo un vendedor puede actualizar su foto de perfil.");
    }

    const previousStorageId = user.profileImageStorageId;
    await ctx.db.patch(userId, { profileImageStorageId: storageId });
    if (previousStorageId && previousStorageId !== storageId) {
      await ctx.storage.delete(previousStorageId);
    }
  },
});

export const adminSetupStatus = query({
  args: {},
  handler: async (ctx) => {
    const admins = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .collect();
    const admin = admins[0];
    if (admins.length !== 1 || !admin?.email) {
      return {
        adminExists: admins.length > 0,
        adminRecoveryAvailable: false,
      };
    }

    const passwordAccount = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q
          .eq("provider", "password")
          .eq("providerAccountId", admin.email!.trim().toLowerCase()),
      )
      .first();

    return {
      adminExists: true,
      adminRecoveryAvailable: passwordAccount === null,
    };
  },
});

export const roleForUser = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId);
    return user?.role === "vendedor" &&
      (user.sellerStatus === "terminated" || user.sellerContractDeletedAt)
      ? null
      : user?.role ?? null;
  },
});
