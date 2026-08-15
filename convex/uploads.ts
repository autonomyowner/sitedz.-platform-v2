"use node";

import { action } from "./_generated/server";
import { v } from "convex/values";
import { AwsClient } from "aws4fetch";

/**
 * Generate a presigned R2 PUT URL for an authenticated seller (mobile app).
 *
 * The mobile app authenticates to Convex directly with its JWT (the same path
 * that powers all its queries), so this runs in a proven auth context — unlike
 * the web /api/upload route, which round-trips the JWT and was returning 401.
 *
 * Returns { uploadUrl, key }. The client PUTs the image bytes to uploadUrl with
 * the SAME Content-Type, then stores `key` in the product's imageKeys.
 */
export const generateUploadUrl = action({
  args: {
    contentType: v.optional(v.string()),
    ext: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthorized");
    }

    const accountId = process.env.R2_ACCOUNT_ID;
    const bucket = process.env.R2_BUCKET_NAME || "sitedz";
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    if (!accountId || !accessKeyId || !secretAccessKey) {
      throw new Error("R2 storage is not configured");
    }

    const ext = (args.ext || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const contentType = args.contentType || "image/jpeg";
    const rand = Math.random().toString(36).slice(2, 8);
    const key = `images/products/${Date.now()}-${rand}.${ext}`;

    const r2 = new AwsClient({ accessKeyId, secretAccessKey });
    const url = new URL(
      `https://${accountId}.r2.cloudflarestorage.com/${bucket}/${key}`
    );
    url.searchParams.set("X-Amz-Expires", "3600");

    const signed = await r2.sign(
      new Request(url.toString(), {
        method: "PUT",
        headers: { "Content-Type": contentType },
      }),
      { aws: { signQuery: true } }
    );

    return { uploadUrl: signed.url, key };
  },
});
