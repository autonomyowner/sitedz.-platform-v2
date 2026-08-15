import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { ConvexError } from "convex/values";
import { components } from "./_generated/api";
import { DataModel } from "./_generated/dataModel";
import { QueryCtx, MutationCtx } from "./_generated/server";
import { betterAuth } from "better-auth";
import authConfig from "./auth.config";

// baseURL must point to the FRONTEND (Next.js) URL, not Convex
// OAuth callbacks go to Next.js /api/auth/* which proxies to Convex
const siteUrl = process.env.SITE_URL || "http://localhost:3000";

export const authComponent = createClient<DataModel>(components.betterAuth);

export const createAuth = (ctx: GenericCtx<DataModel>) => {
  return betterAuth({
    baseURL: siteUrl,
    database: authComponent.adapter(ctx),
    trustedOrigins: [
      "https://www.sitedz.com",
      "https://sitedz.com",
      "http://localhost:3000",
      "exp://",
      "sitedz://",
    ],
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: 8,
    },
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      },
    },
    plugins: [convex({ authConfig })],
  });
};

// Get authenticated seller (replaces getCurrentSeller)
export async function getAuthenticatedSeller(ctx: QueryCtx | MutationCtx) {
  try {
    const authUser = await authComponent.getAuthUser(ctx);
    if (!authUser || !authUser.email) return null;

    const seller = await ctx.db
      .query("sellers")
      .withIndex("by_email", (q) => q.eq("email", authUser.email))
      .first();
    return seller;
  } catch {
    return null;
  }
}

// Alias for backwards compatibility
export const getCurrentSeller = getAuthenticatedSeller;

export async function requireSeller(ctx: QueryCtx | MutationCtx) {
  const seller = await getAuthenticatedSeller(ctx);
  if (!seller) {
    // ConvexError (not plain Error) so the real reason reaches the client —
    // Convex masks plain Error as "Server Error" in production.
    throw new ConvexError("Seller not found. Please complete onboarding.");
  }
  return seller;
}

// Require seller with active access (activated OR trial not expired)
// Use this for gated feature mutations (storefront, chatbot, landing pages)
export async function requireActiveSeller(ctx: QueryCtx | MutationCtx) {
  const seller = await requireSeller(ctx);
  const hasAccess =
    seller.isActivated ||
    (seller.trialEndsAt !== undefined && seller.trialEndsAt > Date.now());
  if (!hasAccess) {
    throw new Error("Your trial has expired. Please subscribe to continue.");
  }
  return seller;
}

// Require seller with paid activation (isActivated only, no trial)
// Use this for AI features that consume expensive API credits (chatbot, image studio, voice studio)
export async function requirePaidSeller(ctx: QueryCtx | MutationCtx) {
  const seller = await requireSeller(ctx);
  if (!seller.isActivated) {
    throw new Error("This feature requires activation. Contact support.");
  }
  return seller;
}

// Get auth user directly (for onboarding)
export async function getAuthUser(ctx: QueryCtx | MutationCtx) {
  try {
    return await authComponent.getAuthUser(ctx);
  } catch {
    return null;
  }
}

// Admin access is granted to authenticated better-auth users whose email is in
// the ADMIN_EMAILS env var (comma-separated). Fails closed if the var is unset.
export async function isAdminUser(ctx: QueryCtx | MutationCtx) {
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (adminEmails.length === 0) return false;

  const authUser = await getAuthUser(ctx);
  if (!authUser?.email) return false;
  return adminEmails.includes(authUser.email.toLowerCase());
}

export async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  if (!(await isAdminUser(ctx))) {
    throw new ConvexError("Unauthorized");
  }
}

// Gate for functions that are PUBLIC (callable via ConvexHttpClient from a
// trusted Next.js server route) but must NOT be reachable directly from a
// browser. The route passes process.env.INTERNAL_API_SECRET; the secret never
// ships to the client. Fails closed if the env var is unset.
export function requireServerSecret(secret: string | undefined) {
  const expected = process.env.INTERNAL_API_SECRET;
  if (!expected || secret !== expected) {
    throw new ConvexError("Unauthorized");
  }
}
