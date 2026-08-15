import {
  query,
  mutation,
  internalAction,
  internalMutation,
  internalQuery,
} from "./_generated/server";
import { api, internal } from "./_generated/api";
import { v } from "convex/values";
import { requireSeller, getAuthenticatedSeller, requireServerSecret } from "./auth";
import { extractProductFromPhoto, parsePriceQuantity } from "../lib/telegram-ai";
import { getR2PublicUrl } from "../lib/r2";

// ============ DASHBOARD FUNCTIONS (Clerk auth) ============

export const generateVerificationCode = mutation({
  args: {},
  handler: async (ctx) => {
    const seller = await requireSeller(ctx);
    const now = Date.now();

    // Generate 6-char alphanumeric code
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    const expiresAt = now + 10 * 60 * 1000; // 10 minutes

    // Check if seller already has a link record
    const existing = await ctx.db
      .query("telegramLinks")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        verificationCode: code,
        codeExpiresAt: expiresAt,
        status: existing.status === "linked" ? "linked" : "pending",
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("telegramLinks", {
        sellerId: seller._id,
        telegramUserId: "",
        verificationCode: code,
        codeExpiresAt: expiresAt,
        status: "pending",
        createdAt: now,
        updatedAt: now,
      });
    }

    return { code, expiresAt };
  },
});

export const getTelegramLink = query({
  args: {},
  handler: async (ctx) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return null;

    const link = await ctx.db
      .query("telegramLinks")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .first();

    if (!link) return null;

    return {
      status: link.status,
      telegramUsername: link.telegramUsername,
      linkedAt: link.linkedAt,
    };
  },
});

export const unlinkTelegram = mutation({
  args: {},
  handler: async (ctx) => {
    const seller = await requireSeller(ctx);

    const link = await ctx.db
      .query("telegramLinks")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .first();

    if (link) {
      // Delete any active sessions
      const sessions = await ctx.db
        .query("telegramSessions")
        .withIndex("by_telegram_user", (q) =>
          q.eq("telegramUserId", link.telegramUserId)
        )
        .collect();
      for (const session of sessions) {
        await ctx.db.delete(session._id);
      }

      await ctx.db.delete(link._id);
    }

    return true;
  },
});

// ============ WEBHOOK FUNCTIONS (no Clerk auth, verified by telegramUserId) ============

export const verifyTelegramCode = mutation({
  args: {
    secret: v.string(),
    code: v.string(),
    telegramUserId: v.string(),
    telegramUsername: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    requireServerSecret(args.secret);
    const now = Date.now();

    // Find link record with this code
    const links = await ctx.db
      .query("telegramLinks")
      .withIndex("by_verification_code", (q) =>
        q.eq("verificationCode", args.code.toUpperCase())
      )
      .collect();

    const link = links.find(
      (l) => l.verificationCode === args.code.toUpperCase()
    );

    if (!link) {
      return { success: false, error: "invalid_code" as const };
    }

    if (link.codeExpiresAt && link.codeExpiresAt < now) {
      return { success: false, error: "expired_code" as const };
    }

    // Check if this telegram user is already linked to another seller
    const existingLink = await ctx.db
      .query("telegramLinks")
      .withIndex("by_telegram_user", (q) =>
        q.eq("telegramUserId", args.telegramUserId)
      )
      .first();

    if (existingLink && existingLink._id !== link._id && existingLink.status === "linked") {
      return { success: false, error: "already_linked" as const };
    }

    // Link the account
    await ctx.db.patch(link._id, {
      telegramUserId: args.telegramUserId,
      telegramUsername: args.telegramUsername,
      verificationCode: undefined,
      codeExpiresAt: undefined,
      status: "linked",
      linkedAt: now,
      updatedAt: now,
    });

    // Get seller name
    const seller = await ctx.db.get(link.sellerId);

    return {
      success: true,
      sellerName: seller?.name || "Seller",
    };
  },
});

export const getSellerByTelegramUser = query({
  args: { secret: v.string(), telegramUserId: v.string() },
  handler: async (ctx, args) => {
    requireServerSecret(args.secret);
    const link = await ctx.db
      .query("telegramLinks")
      .withIndex("by_telegram_user", (q) =>
        q.eq("telegramUserId", args.telegramUserId)
      )
      .first();

    if (!link || link.status !== "linked") return null;

    const seller = await ctx.db.get(link.sellerId);
    return seller;
  },
});

export const createProductViaTelegram = mutation({
  args: {
    secret: v.string(),
    telegramUserId: v.string(),
    name: v.string(),
    price: v.number(),
    stock: v.optional(v.number()),
    description: v.optional(v.string()),
    imageKeys: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    requireServerSecret(args.secret);
    const link = await ctx.db
      .query("telegramLinks")
      .withIndex("by_telegram_user", (q) =>
        q.eq("telegramUserId", args.telegramUserId)
      )
      .first();

    if (!link || link.status !== "linked") {
      throw new Error("Telegram account not linked");
    }

    const now = Date.now();
    const stock = args.stock ?? 10;

    let status: "active" | "low_stock" | "out_of_stock" = "active";
    if (stock === 0) status = "out_of_stock";
    else if (stock <= 10) status = "low_stock";

    // Generate SKU
    const sku = `TG-${Date.now().toString(36).toUpperCase()}`;

    // Get highest sort order
    const products = await ctx.db
      .query("products")
      .withIndex("by_seller", (q) => q.eq("sellerId", link.sellerId))
      .collect();

    const maxSortOrder =
      products.length > 0
        ? Math.max(...products.map((p) => p.sortOrder || 0))
        : -1;

    const productId = await ctx.db.insert("products", {
      sellerId: link.sellerId,
      name: args.name,
      sku,
      stock,
      price: args.price,
      status,
      description: args.description,
      imageKeys: args.imageKeys,
      showOnStorefront: true,
      sortOrder: maxSortOrder + 1,
      createdAt: now,
      updatedAt: now,
    });

    return productId;
  },
});

export const updateProductViaTelegram = mutation({
  args: {
    secret: v.string(),
    telegramUserId: v.string(),
    productId: v.id("products"),
    name: v.optional(v.string()),
    price: v.optional(v.number()),
    stock: v.optional(v.number()),
    description: v.optional(v.string()),
    showOnStorefront: v.optional(v.boolean()),
    imageKeys: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    requireServerSecret(args.secret);
    const link = await ctx.db
      .query("telegramLinks")
      .withIndex("by_telegram_user", (q) =>
        q.eq("telegramUserId", args.telegramUserId)
      )
      .first();

    if (!link || link.status !== "linked") {
      throw new Error("Telegram account not linked");
    }

    const product = await ctx.db.get(args.productId);
    if (!product || product.sellerId !== link.sellerId) {
      throw new Error("Product not found");
    }

    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.name !== undefined) updates.name = args.name;
    if (args.price !== undefined) updates.price = args.price;
    if (args.description !== undefined) updates.description = args.description;
    if (args.showOnStorefront !== undefined)
      updates.showOnStorefront = args.showOnStorefront;
    if (args.imageKeys !== undefined) updates.imageKeys = args.imageKeys;

    if (args.stock !== undefined) {
      // Per-size products manage stock from the dashboard only —
      // a direct total update would silently drift from the size quantities
      if (product.sizeStock !== undefined) {
        throw new Error("PER_SIZE_STOCK");
      }
      updates.stock = args.stock;
      if (args.stock === 0) updates.status = "out_of_stock";
      else if (args.stock <= 10) updates.status = "low_stock";
      else updates.status = "active";
    }

    await ctx.db.patch(args.productId, updates);
    return args.productId;
  },
});

export const deleteProductViaTelegram = mutation({
  args: {
    secret: v.string(),
    telegramUserId: v.string(),
    productId: v.id("products"),
  },
  handler: async (ctx, args) => {
    requireServerSecret(args.secret);
    const link = await ctx.db
      .query("telegramLinks")
      .withIndex("by_telegram_user", (q) =>
        q.eq("telegramUserId", args.telegramUserId)
      )
      .first();

    if (!link || link.status !== "linked") {
      throw new Error("Telegram account not linked");
    }

    const product = await ctx.db.get(args.productId);
    if (!product || product.sellerId !== link.sellerId) {
      throw new Error("Product not found");
    }

    await ctx.db.delete(args.productId);
    return args.productId;
  },
});

export const findProductByName = query({
  args: {
    secret: v.string(),
    telegramUserId: v.string(),
    searchName: v.string(),
  },
  handler: async (ctx, args) => {
    requireServerSecret(args.secret);
    const link = await ctx.db
      .query("telegramLinks")
      .withIndex("by_telegram_user", (q) =>
        q.eq("telegramUserId", args.telegramUserId)
      )
      .first();

    if (!link || link.status !== "linked") return [];

    const products = await ctx.db
      .query("products")
      .withIndex("by_seller", (q) => q.eq("sellerId", link.sellerId))
      .collect();

    const search = args.searchName.toLowerCase();
    return products.filter((p) => p.name.toLowerCase().includes(search));
  },
});

export const getProductsBySeller = query({
  args: { secret: v.string(), telegramUserId: v.string() },
  handler: async (ctx, args) => {
    requireServerSecret(args.secret);
    const link = await ctx.db
      .query("telegramLinks")
      .withIndex("by_telegram_user", (q) =>
        q.eq("telegramUserId", args.telegramUserId)
      )
      .first();

    if (!link || link.status !== "linked") return [];

    return await ctx.db
      .query("products")
      .withIndex("by_seller", (q) => q.eq("sellerId", link.sellerId))
      .collect();
  },
});

export const getOrdersBySeller = query({
  args: {
    secret: v.string(),
    telegramUserId: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    requireServerSecret(args.secret);
    const link = await ctx.db
      .query("telegramLinks")
      .withIndex("by_telegram_user", (q) =>
        q.eq("telegramUserId", args.telegramUserId)
      )
      .first();

    if (!link || link.status !== "linked") return [];

    const orders = await ctx.db
      .query("orders")
      .withIndex("by_seller", (q) => q.eq("sellerId", link.sellerId))
      .collect();

    // Sort by createdAt desc and limit
    orders.sort((a, b) => b.createdAt - a.createdAt);
    return orders.slice(0, args.limit || 10);
  },
});

export const getStatsBySeller = query({
  args: { secret: v.string(), telegramUserId: v.string() },
  handler: async (ctx, args) => {
    requireServerSecret(args.secret);
    const link = await ctx.db
      .query("telegramLinks")
      .withIndex("by_telegram_user", (q) =>
        q.eq("telegramUserId", args.telegramUserId)
      )
      .first();

    if (!link || link.status !== "linked") return null;

    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTodayMs = startOfToday.getTime();

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const startOfMonthMs = startOfMonth.getTime();

    const allOrders = await ctx.db
      .query("orders")
      .withIndex("by_seller", (q) => q.eq("sellerId", link.sellerId))
      .collect();

    const ordersToday = allOrders.filter(
      (o) => o.createdAt >= startOfTodayMs
    ).length;

    const pendingOrders = allOrders.filter(
      (o) => o.status === "pending" || o.status === "processing"
    ).length;

    const monthlyRevenue = allOrders
      .filter(
        (o) => o.createdAt >= startOfMonthMs && o.status === "delivered"
      )
      .reduce((sum, o) => sum + o.amount, 0);

    const products = await ctx.db
      .query("products")
      .withIndex("by_seller", (q) => q.eq("sellerId", link.sellerId))
      .collect();

    const totalProducts = products.length;
    const totalOrders = allOrders.length;
    const deliveredOrders = allOrders.filter(
      (o) => o.status === "delivered"
    ).length;

    return {
      ordersToday,
      pendingOrders,
      monthlyRevenue,
      totalProducts,
      totalOrders,
      deliveredOrders,
    };
  },
});

// ============ SESSION CRUD ============

export const getSession = query({
  args: { secret: v.string(), telegramUserId: v.string() },
  handler: async (ctx, args) => {
    requireServerSecret(args.secret);
    return await ctx.db
      .query("telegramSessions")
      .withIndex("by_telegram_user", (q) =>
        q.eq("telegramUserId", args.telegramUserId)
      )
      .first();
  },
});

export const upsertSession = mutation({
  args: {
    secret: v.string(),
    telegramUserId: v.string(),
    sellerId: v.id("sellers"),
    command: v.string(),
    step: v.number(),
    data: v.object({
      name: v.optional(v.string()),
      price: v.optional(v.number()),
      stock: v.optional(v.number()),
      description: v.optional(v.string()),
      imageKeys: v.optional(v.array(v.string())),
      productId: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    requireServerSecret(args.secret);
    const now = Date.now();

    const existing = await ctx.db
      .query("telegramSessions")
      .withIndex("by_telegram_user", (q) =>
        q.eq("telegramUserId", args.telegramUserId)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        command: args.command,
        step: args.step,
        data: args.data,
        updatedAt: now,
      });
      return existing._id;
    }

    return await ctx.db.insert("telegramSessions", {
      telegramUserId: args.telegramUserId,
      sellerId: args.sellerId,
      command: args.command,
      step: args.step,
      data: args.data,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const deleteSession = mutation({
  args: { secret: v.string(), telegramUserId: v.string() },
  handler: async (ctx, args) => {
    requireServerSecret(args.secret);
    const session = await ctx.db
      .query("telegramSessions")
      .withIndex("by_telegram_user", (q) =>
        q.eq("telegramUserId", args.telegramUserId)
      )
      .first();

    if (session) {
      await ctx.db.delete(session._id);
    }

    return true;
  },
});

// ============ TELEGRAM ALBUM (multi-photo → one product gallery) ============

// Each album photo arrives as a SEPARATE webhook call sharing media_group_id, with
// no "album complete" event. We accumulate keys here and debounce a single finalize
// via the Convex scheduler (Workers can't run timers).

export const ingestAlbumPhoto = mutation({
  args: {
    secret: v.string(),
    telegramUserId: v.string(),
    sellerId: v.id("sellers"),
    chatId: v.number(),
    mediaGroupId: v.string(),
    key: v.string(),
    caption: v.optional(v.string()),
    lang: v.string(),
  },
  handler: async (ctx, args) => {
    requireServerSecret(args.secret);
    const existing = await ctx.db
      .query("telegramAlbumDrafts")
      .withIndex("by_media_group", (q) =>
        q.eq("mediaGroupId", args.mediaGroupId)
      )
      .first();

    // Get-or-create runs in a single serializable mutation, so concurrent
    // album photos converge onto one draft (OCC retries the loser).
    if (existing) {
      const patch: Record<string, unknown> = {
        imageKeys: [...existing.imageKeys, args.key],
      };
      if (!existing.caption && args.caption) patch.caption = args.caption;
      await ctx.db.patch(existing._id, patch);
      return;
    }

    await ctx.db.insert("telegramAlbumDrafts", {
      mediaGroupId: args.mediaGroupId,
      telegramUserId: args.telegramUserId,
      sellerId: args.sellerId,
      chatId: args.chatId,
      imageKeys: [args.key],
      caption: args.caption,
      lang: args.lang,
      createdAt: Date.now(),
    });

    // Wait for the rest of the album, then finalize exactly once.
    await ctx.scheduler.runAfter(3500, internal.telegram.finalizeAlbumProduct, {
      mediaGroupId: args.mediaGroupId,
    });
  },
});

export const getAlbumDraft = internalQuery({
  args: { mediaGroupId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("telegramAlbumDrafts")
      .withIndex("by_media_group", (q) =>
        q.eq("mediaGroupId", args.mediaGroupId)
      )
      .first();
  },
});

export const deleteAlbumDraft = internalMutation({
  args: { mediaGroupId: v.string() },
  handler: async (ctx, args) => {
    const draft = await ctx.db
      .query("telegramAlbumDrafts")
      .withIndex("by_media_group", (q) =>
        q.eq("mediaGroupId", args.mediaGroupId)
      )
      .first();
    if (draft) await ctx.db.delete(draft._id);
  },
});

// Sends a Telegram message directly (the finalize action runs in Convex, not the
// webhook). TELEGRAM_BOT_TOKEN is already set in Convex env (see notifications.ts).
async function tgSendMessage(
  chatId: number,
  text: string,
  inlineKeyboard?: Array<Array<{ text: string; callback_data: string }>>
) {
  const token = process.env.TELEGRAM_BOT_TOKEN || "";
  if (!token) {
    console.error("TELEGRAM_BOT_TOKEN not set in Convex env");
    return;
  }
  const body: Record<string, unknown> = {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
  };
  if (inlineKeyboard) body.reply_markup = { inline_keyboard: inlineKeyboard };
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) console.error("tgSendMessage error:", await res.text());
  } catch (e) {
    console.error("tgSendMessage failed:", e);
  }
}

function albumProductButtons(productId: string, lang: string) {
  return [
    [
      {
        text: lang === "ar" ? "✏️ تعديل" : "✏️ Edit",
        callback_data: `aiadd:edit:${productId}`,
      },
      {
        text: lang === "ar" ? "🗑️ حذف" : "🗑️ Delete",
        callback_data: `delete:${productId}`,
      },
    ],
  ];
}

export const finalizeAlbumProduct = internalAction({
  args: { mediaGroupId: v.string() },
  handler: async (ctx, args) => {
    const draft = await ctx.runQuery(internal.telegram.getAlbumDraft, {
      mediaGroupId: args.mediaGroupId,
    });
    if (!draft || draft.imageKeys.length === 0) return;

    const caption = draft.caption || "";
    const lang = draft.lang;
    const apiKey = process.env.OPENROUTER_API_KEY || "";

    const fast = parsePriceQuantity(caption);
    let ai: Awaited<ReturnType<typeof extractProductFromPhoto>> = null;
    if (apiKey) {
      const imageUrl = getR2PublicUrl(draft.imageKeys[0]);
      ai = await extractProductFromPhoto(imageUrl, caption, apiKey);
    }

    const name = ai?.name || (lang === "ar" ? "منتج جديد" : "New product");
    const description = ai?.description || undefined;
    let price = fast.price ?? ai?.price ?? null;
    const quantity = fast.quantity ?? ai?.quantity ?? null;
    if (price !== null && price <= 0) price = null;

    // Missing price → hand off to the ai_add session (same as single-photo flow)
    // so the seller can type it, preserving the whole gallery.
    if (price === null) {
      await ctx.runMutation(api.telegram.upsertSession, {
        secret: process.env.INTERNAL_API_SECRET || "",
        telegramUserId: draft.telegramUserId,
        sellerId: draft.sellerId,
        command: "ai_add",
        step: 1,
        data: {
          name,
          ...(description ? { description } : {}),
          ...(quantity !== null ? { stock: quantity } : {}),
          imageKeys: draft.imageKeys,
        },
      });
      await tgSendMessage(
        draft.chatId,
        lang === "ar"
          ? `حضّرت <b>${name}</b> (${draft.imageKeys.length} تصاور). شحال السعر؟ ابعت رقم برك (مثال: 2500)`
          : `Prepared <b>${name}</b> (${draft.imageKeys.length} photos). What's the price? Send a number (e.g. 2500)`
      );
      await ctx.runMutation(internal.telegram.deleteAlbumDraft, {
        mediaGroupId: args.mediaGroupId,
      });
      return;
    }

    const stock = quantity ?? 10;
    try {
      const productId = await ctx.runMutation(
        api.telegram.createProductViaTelegram,
        {
          secret: process.env.INTERNAL_API_SECRET || "",
          telegramUserId: draft.telegramUserId,
          name,
          price,
          stock,
          description,
          imageKeys: draft.imageKeys,
        }
      );

      const msg =
        lang === "ar"
          ? `✅ زدنا المنتج فالمتجر ديريكت!\n\n<b>${name}</b>\n` +
            (description ? `${description}\n` : "") +
            `السعر: ${price.toLocaleString()} دج · الكمية: ${stock}\n` +
            `الصور: ${draft.imageKeys.length}`
          : `✅ Product added to your store!\n\n<b>${name}</b>\n` +
            (description ? `${description}\n` : "") +
            `Price: ${price.toLocaleString()} DZD · Stock: ${stock}\n` +
            `Photos: ${draft.imageKeys.length}`;

      await tgSendMessage(
        draft.chatId,
        msg,
        albumProductButtons(String(productId), lang)
      );
    } catch (err) {
      console.error("Album finalize error:", err);
      await tgSendMessage(
        draft.chatId,
        lang === "ar" ? "فشل اضافة المنتج." : "Failed to add product."
      );
    }

    await ctx.runMutation(internal.telegram.deleteAlbumDraft, {
      mediaGroupId: args.mediaGroupId,
    });
  },
});
