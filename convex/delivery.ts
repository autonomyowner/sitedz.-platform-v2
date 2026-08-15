import { query, mutation, action, internalQuery, internalMutation, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { v, ConvexError } from "convex/values";
import { requireSeller, getAuthenticatedSeller } from "./auth";
import { getProvider } from "../lib/delivery";
import type { DeliveryProviderType } from "../lib/delivery";
import { isAllowedEcotrackUrl, normalizeEcotrackUrl } from "../lib/delivery/types";
import { normalizeDzPhone } from "../lib/delivery/ecotrack";
import { toYalidineId } from "../lib/yalidine-wilaya-map";

// ============ QUERIES ============

export const getDeliverySettings = query({
  args: {},
  handler: async (ctx) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return null;
    if (!seller.deliverySettings) return null;
    const s = seller.deliverySettings;
    return {
      provider: s.provider,
      apiId: s.apiId || "",
      apiKey: s.apiKey || "",
      baseUrl: s.baseUrl || "",
      // Mask token for display: show first 4 and last 4 chars
      apiToken: s.apiToken.length > 8
        ? s.apiToken.slice(0, 4) + "****" + s.apiToken.slice(-4)
        : "****",
      originWilayaCode: s.originWilayaCode,
      isEnabled: s.isEnabled,
      defaultWeight: s.defaultWeight,
    };
  },
});

// Internal: get full credentials. internalQuery so it is NEVER reachable from a
// browser/ConvexHttpClient — only from server-side actions via ctx.runQuery.
export const getDeliveryCredentials = internalQuery({
  args: { sellerId: v.id("sellers") },
  handler: async (ctx, args) => {
    const seller = await ctx.db.get(args.sellerId);
    if (!seller || !seller.deliverySettings || !seller.deliverySettings.isEnabled) return null;
    return seller.deliverySettings;
  },
});

// Internal: get delivery credentials by storefront slug. internalQuery so raw
// carrier tokens can never be read directly by a client — the public-facing
// `getDeliveryFeeBySlug` action wraps this and returns only the computed fee.
export const getDeliveryCredentialsBySlug = internalQuery({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const storefront = await ctx.db
      .query("storefronts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug.toLowerCase()))
      .first();
    if (!storefront) return null;

    const seller = await ctx.db.get(storefront.sellerId);
    if (!seller || !seller.deliverySettings || !seller.deliverySettings.isEnabled) return null;

    const s = seller.deliverySettings;
    return {
      provider: s.provider,
      apiToken: s.apiToken,
      apiId: s.apiId,
      apiKey: s.apiKey,
      baseUrl: s.baseUrl,
      originWilayaCode: s.originWilayaCode,
    };
  },
});

// ============ PUBLIC ACTIONS ============

// Public fee lookup for storefront checkout. Computes the delivery fee INSIDE
// Convex (reading credentials via the internal query) and returns ONLY the fee —
// carrier tokens never cross the client boundary. Replaces the old pattern of
// shipping raw credentials to the Next.js route.
export const getDeliveryFeeBySlug = action({
  args: {
    slug: v.string(),
    toWilaya: v.string(),
    deliveryType: v.optional(v.union(v.literal("home"), v.literal("office"))),
  },
  handler: async (ctx, args): Promise<{ available: boolean; fee: number; wilayaDisabled?: boolean }> => {
    const toWilayaCode = toYalidineId(args.toWilaya);
    if (!toWilayaCode) return { available: false, fee: 0 };

    // Manual per-wilaya pricing comes first: it can disable a wilaya entirely
    // or override the carrier fee. Checked before credentials so sellers
    // without a connected carrier can still run on manual prices alone.
    const manual = await ctx.runQuery(internal.deliveryPricing.getManualPricingBySlug, {
      slug: args.slug,
      wilayaCode: String(toWilayaCode).padStart(2, "0"),
    });
    if (manual) {
      if (!manual.isEnabled) return { available: false, fee: 0, wilayaDisabled: true };
      const manualFee = args.deliveryType === "office" ? manual.officePrice : manual.homePrice;
      if (manualFee !== undefined) return { available: true, fee: manualFee };
    }

    const creds = await ctx.runQuery(internal.delivery.getDeliveryCredentialsBySlug, {
      slug: args.slug,
    });
    if (!creds) return { available: false, fee: 0 };

    const providerType = (creds.provider || "yalidine") as DeliveryProviderType;
    const fromWilayaCode = parseInt(creds.originWilayaCode, 10);
    if (!Number.isFinite(fromWilayaCode)) {
      return { available: false, fee: 0 };
    }

    try {
      const fees = await getProvider(providerType).getDeliveryFees(
        {
          provider: providerType,
          apiToken: creds.apiToken,
          apiId: creds.apiId,
          apiKey: creds.apiKey,
          baseUrl: creds.baseUrl,
          originWilayaCode: creds.originWilayaCode,
        },
        fromWilayaCode,
        toWilayaCode
      );
      const fee = args.deliveryType === "office" ? fees.desk_fee : fees.home_fee;
      return { available: true, fee };
    } catch (err) {
      console.error(`Delivery fee lookup failed for slug ${args.slug}:`, (err as Error)?.message);
      return { available: false, fee: 0 };
    }
  },
});

// ============ MUTATIONS ============

export const updateDeliverySettings = mutation({
  args: {
    provider: v.union(
      v.literal("yalidine"),
      v.literal("guepex"),
      v.literal("zr_express"),
      v.literal("procolis"),
      v.literal("maystro"),
      v.literal("ecotrack"),
      v.literal("noest")
    ),
    apiToken: v.string(),
    apiId: v.optional(v.string()),
    apiKey: v.optional(v.string()),
    baseUrl: v.optional(v.string()),
    originWilayaCode: v.string(),
    isEnabled: v.boolean(),
    defaultWeight: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    // Ecotrack is the only provider with a seller-supplied base URL — reject any
    // host outside the ecotrack.dz platform so it can't be aimed at internal
    // services (SSRF) with the carrier token attached.
    if (args.provider === "ecotrack" && args.baseUrl && !isAllowedEcotrackUrl(args.baseUrl)) {
      throw new ConvexError(
        "Invalid Ecotrack URL. It must be your company's *.ecotrack.dz address."
      );
    }
    // Store the canonical https origin so the settings display and every fetch
    // agree, no matter how the seller pasted it.
    const baseUrl =
      args.provider === "ecotrack" && args.baseUrl
        ? normalizeEcotrackUrl(args.baseUrl)
        : args.baseUrl;
    await ctx.db.patch(seller._id, {
      deliverySettings: {
        provider: args.provider,
        apiToken: args.apiToken,
        apiId: args.apiId,
        apiKey: args.apiKey,
        baseUrl,
        originWilayaCode: args.originWilayaCode,
        isEnabled: args.isEnabled,
        defaultWeight: args.defaultWeight,
      },
      updatedAt: Date.now(),
    });
    return seller._id;
  },
});

// Submit order to delivery provider (generic)
export const submitToDelivery = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    const order = await ctx.db.get(args.orderId);

    if (!order || order.sellerId !== seller._id) {
      throw new Error("Order not found");
    }
    // Check both new and legacy tracking fields
    if (order.deliveryTracking || order.yalidineTracking) {
      throw new Error("Order already submitted to delivery");
    }
    if (!seller.deliverySettings || !seller.deliverySettings.isEnabled) {
      throw new Error("Delivery settings not configured");
    }

    // Mark as submitting using new generic fields
    await ctx.db.patch(args.orderId, {
      deliveryProvider: seller.deliverySettings.provider,
      deliveryProviderStatus: "submitting",
      deliveryError: undefined,
      updatedAt: Date.now(),
    });

    // Schedule async action
    await ctx.scheduler.runAfter(0, internal.delivery.sendToDeliveryAction, {
      orderId: args.orderId,
      sellerId: seller._id,
    });
  },
});

// Keep old mutation name as alias for backward compat
export const submitToYalidine = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    const order = await ctx.db.get(args.orderId);

    if (!order || order.sellerId !== seller._id) {
      throw new Error("Order not found");
    }
    if (order.deliveryTracking || order.yalidineTracking) {
      throw new Error("Order already submitted to delivery");
    }
    if (!seller.deliverySettings || !seller.deliverySettings.isEnabled) {
      throw new Error("Delivery settings not configured");
    }

    await ctx.db.patch(args.orderId, {
      deliveryProvider: seller.deliverySettings.provider,
      deliveryProviderStatus: "submitting",
      yalidineStatus: "submitting",
      deliveryError: undefined,
      updatedAt: Date.now(),
    });

    await ctx.scheduler.runAfter(0, internal.delivery.sendToDeliveryAction, {
      orderId: args.orderId,
      sellerId: seller._id,
    });
  },
});

// Cancel delivery parcel (local-only cancellation)
export const cancelDeliveryParcel = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    const order = await ctx.db.get(args.orderId);

    if (!order || order.sellerId !== seller._id) {
      throw new Error("Order not found");
    }
    if (!order.deliveryTracking && !order.yalidineTracking) {
      throw new Error("No tracking number to cancel");
    }

    await ctx.db.patch(args.orderId, {
      deliveryProviderStatus: "cancelled",
      yalidineStatus: "cancelled",
      updatedAt: Date.now(),
    });
  },
});

// Keep old name as alias
export const cancelYalidineParcel = cancelDeliveryParcel;

// ============ INTERNAL ACTIONS ============

export const sendToDeliveryAction = internalAction({
  args: {
    orderId: v.id("orders"),
    sellerId: v.id("sellers"),
  },
  handler: async (ctx, args) => {
    const order = await ctx.runQuery(internal.delivery.internalGetOrder, { orderId: args.orderId });
    const seller = await ctx.runQuery(internal.delivery.internalGetSeller, { sellerId: args.sellerId });

    if (!order || !seller || !seller.deliverySettings) {
      await ctx.runMutation(internal.delivery.updateDeliveryStatus, {
        orderId: args.orderId,
        status: "failed",
      });
      return;
    }

    const settings = seller.deliverySettings;
    const provider = settings.provider;

    try {
      // Build credentials object
      const creds = {
        provider,
        apiToken: settings.apiToken,
        apiId: settings.apiId,
        apiKey: settings.apiKey,
        baseUrl: settings.baseUrl,
        originWilayaCode: settings.originWilayaCode,
        defaultWeight: settings.defaultWeight,
      };

      // Build parcel input
      const wilayaNameMap: Record<string, string> = { Algiers: "Alger" };
      const toWilayaName = wilayaNameMap[order.wilaya] || order.wilaya;
      const communeName = order.commune || toWilayaName;
      const codPrice = order.amount + (order.deliveryFee || 0);
      const originCode = parseInt(settings.originWilayaCode, 10);

      // Dispatch to provider-specific API
      let tracking: string;

      if (provider === "yalidine" || provider === "guepex") {
        tracking = await sendYalidine(creds, order, toWilayaName, communeName, codPrice, originCode, provider);
      } else if (provider === "procolis" || provider === "zr_express") {
        tracking = await sendProcolis(creds, order, toWilayaName, communeName, codPrice);
      } else if (provider === "maystro") {
        tracking = await sendMaystro(creds, order, toWilayaName, communeName, codPrice);
      } else if (provider === "ecotrack") {
        tracking = await sendEcotrack(creds, order, toWilayaName, communeName, codPrice);
      } else if (provider === "noest") {
        tracking = await sendNoest(creds, order, communeName, codPrice);
      } else {
        throw new Error(`Unknown provider: ${provider}`);
      }

      // Success
      await ctx.runMutation(internal.delivery.updateDeliverySuccess, {
        orderId: args.orderId,
        tracking,
        provider,
      });
    } catch (error: unknown) {
      console.error(`Delivery submission failed (${provider}):`, error);
      const message = error instanceof Error ? error.message : String(error);
      await ctx.runMutation(internal.delivery.updateDeliveryStatus, {
        orderId: args.orderId,
        status: "failed",
        error: message.slice(0, 300),
      });
    }
  },
});

// Keep old action name for cron compatibility
export const sendToYalidineAction = sendToDeliveryAction;

// Polling action for status sync (all providers)
export const pollDeliveryStatuses = internalAction({
  args: {},
  handler: async (ctx) => {
    const orders = await ctx.runQuery(internal.delivery.getPendingDeliveryOrders, {});

    for (const order of orders) {
      const tracking = order.deliveryTracking || order.yalidineTracking;
      if (!tracking || !order.sellerId) continue;

      const seller = await ctx.runQuery(internal.delivery.internalGetSeller, {
        sellerId: order.sellerId,
      });
      if (!seller?.deliverySettings) continue;

      const provider = order.deliveryProvider || seller.deliverySettings.provider;

      try {
        let latestStatus: string | null = null;

        if (provider === "yalidine" || provider === "guepex") {
          latestStatus = await pollYalidine(seller.deliverySettings, tracking, provider);
        } else if (provider === "procolis" || provider === "zr_express") {
          latestStatus = await pollProcolis(seller.deliverySettings, tracking, provider);
        } else if (provider === "maystro") {
          latestStatus = await pollMaystro(seller.deliverySettings, tracking);
        } else if (provider === "noest") {
          latestStatus = await pollNoest(seller.deliverySettings, tracking);
        }
        // Ecotrack has no tracking API

        if (latestStatus) {
          const mappedStatus = mapProviderStatus(provider, latestStatus);
          const currentStatus = order.deliveryProviderStatus || order.yalidineStatus;
          if (mappedStatus && latestStatus !== currentStatus) {
            await ctx.runMutation(internal.delivery.updateOrderDeliveryStatus, {
              orderId: order._id,
              providerStatus: latestStatus,
              orderStatus: mappedStatus,
            });
          }
        }
      } catch (err) {
        console.error(`Poll failed for ${tracking} (${provider}):`, err);
      }
    }
  },
});

// Keep old name as alias
export const pollYalidineStatuses = pollDeliveryStatuses;

// ============ INTERNAL QUERIES ============

export const internalGetOrder = internalQuery({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.orderId);
  },
});

export const internalGetSeller = internalQuery({
  args: { sellerId: v.id("sellers") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.sellerId);
  },
});

export const getPendingDeliveryOrders = internalQuery({
  args: {},
  handler: async (ctx) => {
    // Only read orders that actually carry a tracking number, via the tracking
    // indexes — never scan the whole `orders` table. Orders that were never
    // submitted to a provider have these fields undefined, which sorts before
    // any string, so `gt("")` excludes them.
    const [withDeliveryTracking, withYalidineTracking] = await Promise.all([
      ctx.db
        .query("orders")
        .withIndex("by_delivery_tracking", (q) => q.gt("deliveryTracking", ""))
        .collect(),
      ctx.db
        .query("orders")
        .withIndex("by_yalidine_tracking", (q) => q.gt("yalidineTracking", ""))
        .collect(),
    ]);

    // An order can carry both the generic and the legacy Yalidine tracking, so
    // merge and dedupe by id before filtering.
    const byId = new Map<string, (typeof withDeliveryTracking)[number]>();
    for (const o of [...withDeliveryTracking, ...withYalidineTracking]) {
      byId.set(o._id, o);
    }

    return [...byId.values()].filter(
      (o) =>
        (o.deliveryTracking || o.yalidineTracking) &&
        o.status !== "delivered" &&
        o.status !== "cancelled" &&
        (o.deliveryProviderStatus || o.yalidineStatus) !== "cancelled"
    );
  },
});

// Keep old name for backward compat
export const getPendingYalidineOrders = getPendingDeliveryOrders;

// ============ INTERNAL MUTATIONS ============

export const updateDeliveryStatus = internalMutation({
  args: {
    orderId: v.id("orders"),
    status: v.string(),
    error: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.orderId, {
      deliveryProviderStatus: args.status,
      yalidineStatus: args.status, // backward compat
      deliveryError: args.error,
      updatedAt: Date.now(),
    });
  },
});

// Keep old name as alias
export const updateYalidineStatus = updateDeliveryStatus;

export const updateDeliverySuccess = internalMutation({
  args: {
    orderId: v.id("orders"),
    tracking: v.string(),
    provider: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.orderId, {
      deliveryProvider: args.provider,
      deliveryTracking: args.tracking,
      deliveryProviderStatus: "submitted",
      deliverySubmittedAt: Date.now(),
      deliveryError: undefined,
      // Also write to legacy fields for backward compat
      yalidineTracking: args.tracking,
      yalidineStatus: "submitted",
      yalidineSubmittedAt: Date.now(),
      status: "processing",
      updatedAt: Date.now(),
    });
  },
});

// Keep old name
export const updateYalidineSuccess = internalMutation({
  args: {
    orderId: v.id("orders"),
    tracking: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.orderId, {
      deliveryTracking: args.tracking,
      deliveryProviderStatus: "submitted",
      deliverySubmittedAt: Date.now(),
      yalidineTracking: args.tracking,
      yalidineStatus: "submitted",
      yalidineSubmittedAt: Date.now(),
      status: "processing",
      updatedAt: Date.now(),
    });
  },
});

export const updateOrderDeliveryStatus = internalMutation({
  args: {
    orderId: v.id("orders"),
    providerStatus: v.string(),
    orderStatus: v.string(),
  },
  handler: async (ctx, args) => {
    const updates: Record<string, unknown> = {
      deliveryProviderStatus: args.providerStatus,
      yalidineStatus: args.providerStatus, // backward compat
      updatedAt: Date.now(),
    };
    const validStatuses = ["pending", "processing", "shipped", "delivered", "cancelled"];
    if (validStatuses.includes(args.orderStatus)) {
      updates.status = args.orderStatus;
    }
    await ctx.db.patch(args.orderId, updates);
  },
});

// Webhook handler mutation (Yalidine webhooks)
export const handleYalidineWebhook = internalMutation({
  args: {
    tracking: v.string(),
    newStatus: v.string(),
  },
  handler: async (ctx, args) => {
    // Try new index first, then legacy
    let order = await ctx.db
      .query("orders")
      .withIndex("by_delivery_tracking", (q) => q.eq("deliveryTracking", args.tracking))
      .first();

    if (!order) {
      order = await ctx.db
        .query("orders")
        .withIndex("by_yalidine_tracking", (q) => q.eq("yalidineTracking", args.tracking))
        .first();
    }

    if (!order) return;

    const provider = order.deliveryProvider || "yalidine";
    const mappedStatus = mapProviderStatus(provider, args.newStatus);
    if (!mappedStatus) return;

    const updates: Record<string, unknown> = {
      deliveryProviderStatus: args.newStatus,
      yalidineStatus: args.newStatus,
      updatedAt: Date.now(),
    };

    const validStatuses = ["pending", "processing", "shipped", "delivered", "cancelled"];
    if (validStatuses.includes(mappedStatus)) {
      updates.status = mappedStatus;
    }

    await ctx.db.patch(order._id, updates);
  },
});

// ============ PROVIDER-SPECIFIC API CALLS ============

// Yalidine and Guepex share the same platform/API — only the host differs
function yalidinePlatformUrl(provider: string): string {
  return provider === "guepex" ? "https://api.guepex.app/v1" : "https://api.yalidine.app/v1";
}

async function sendYalidine(
  creds: { apiId?: string; apiToken: string; originWilayaCode: string; defaultWeight?: number },
  order: { orderNumber: string; customerName: string; customerPhone?: string; deliveryAddress?: string; commune?: string; wilaya: string; productName: string; deliveryType?: string; amount: number; deliveryFee?: number },
  toWilayaName: string,
  communeName: string,
  codPrice: number,
  originCode: number,
  provider: string = "yalidine"
): Promise<string> {
  const nameParts = order.customerName.trim().split(/\s+/);
  const firstname = nameParts[0] || order.customerName;
  const familyname = nameParts.slice(1).join(" ") || firstname;

  const parcelData = {
    order_id: order.orderNumber,
    from_wilaya_name: getWilayaNameByCode(originCode),
    firstname,
    familyname,
    contact_phone: order.customerPhone || "",
    address: order.deliveryAddress || "",
    to_commune_name: communeName,
    to_wilaya_name: toWilayaName,
    product_list: order.productName,
    price: codPrice,
    is_stopdesk: order.deliveryType === "office",
    has_exchange: false,
    weight: creds.defaultWeight || 1,
  };

  const res = await fetch(`${yalidinePlatformUrl(provider)}/parcels/`, {
    method: "POST",
    headers: {
      "X-API-ID": creds.apiId || "",
      "X-API-TOKEN": creds.apiToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([parcelData]),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Yalidine API error: ${res.status} - ${text}`);
  }

  const data = await res.json();
  const result = Array.isArray(data) ? data[0] : data;
  if (!result.tracking) {
    throw new Error(`No tracking returned: ${JSON.stringify(result)}`);
  }
  return result.tracking;
}

async function sendProcolis(
  creds: { apiToken: string; apiKey?: string; defaultWeight?: number; provider: string },
  order: { orderNumber: string; customerName: string; customerPhone?: string; deliveryAddress?: string; commune?: string; wilaya: string; productName: string; deliveryType?: string },
  _toWilayaName: string,
  communeName: string,
  codPrice: number
): Promise<string> {
  const base = creds.provider === "zr_express"
    ? "https://api.zrexpress.com/api_v1"
    : "https://procolis.com/api_v1";

  const res = await fetch(`${base}/add_colis`, {
    method: "POST",
    headers: {
      token: creds.apiToken,
      key: creds.apiKey || "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      Ession: order.orderNumber,
      Nom: order.customerName,
      Telephone: order.customerPhone || "",
      Adresse: order.deliveryAddress || "",
      Commune: communeName,
      Wilaya: order.wilaya,
      Produit: order.productName,
      Prix: codPrice,
      is_stopdesk: order.deliveryType === "office" ? 1 : 0,
      Poids: creds.defaultWeight || 1,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${creds.provider} API error: ${res.status} - ${text}`);
  }

  const data = await res.json();
  const tracking = data.tracking || data.code_suivi || data.Tracking;
  if (!tracking) {
    throw new Error(`No tracking returned: ${JSON.stringify(data)}`);
  }
  return tracking;
}

async function sendMaystro(
  creds: { apiToken: string; defaultWeight?: number },
  order: { orderNumber: string; customerName: string; customerPhone?: string; deliveryAddress?: string; commune?: string; wilaya: string; productName: string; deliveryType?: string },
  _toWilayaName: string,
  communeName: string,
  codPrice: number
): Promise<string> {
  const res = await fetch("https://backend.maystro-delivery.com/api/stores/orders/", {
    method: "POST",
    headers: {
      Authorization: `Token ${creds.apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      reference: order.orderNumber,
      destination_text: `${communeName}, ${order.wilaya}`,
      customer_name: order.customerName,
      customer_phone: order.customerPhone || "",
      address: order.deliveryAddress || `${communeName}, ${order.wilaya}`,
      product_name: order.productName,
      price: codPrice,
      wilaya: order.wilaya,
      commune: communeName,
      is_stopdesk: order.deliveryType === "office",
      weight: creds.defaultWeight || 1,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Maystro API error: ${res.status} - ${text}`);
  }

  const data = await res.json();
  const tracking = data.code || data.tracking || data.id?.toString();
  if (!tracking) {
    throw new Error(`No tracking returned: ${JSON.stringify(data)}`);
  }
  return tracking;
}

async function sendEcotrack(
  creds: { apiToken: string; baseUrl?: string; originWilayaCode: string; defaultWeight?: number },
  order: { orderNumber: string; customerName: string; customerPhone?: string; deliveryAddress?: string; commune?: string; wilaya: string; productName: string; deliveryType?: string },
  _toWilayaName: string,
  communeName: string,
  codPrice: number
): Promise<string> {
  // Ecotrack requires the numeric wilaya code — the name string is rejected.
  const wilayaId = getWilayaIdByName(order.wilaya);
  if (!wilayaId) {
    throw new Error(`Ecotrack: unknown wilaya "${order.wilaya}"`);
  }

  const res = await fetch(`${normalizeEcotrackUrl(creds.baseUrl)}/api/v1/create/order`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${creds.apiToken}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      reference: order.orderNumber,
      nom_client: order.customerName,
      telephone: normalizeDzPhone(order.customerPhone),
      adresse: order.deliveryAddress || `${communeName}, ${order.wilaya}`,
      commune: communeName,
      code_wilaya: wilayaId,
      montant: codPrice,
      produit: order.productName,
      type: 1, // 1 = livraison, 2 = échange, 3 = pickup, 4 = recouvrement
      stop_desk: order.deliveryType === "office" ? 1 : 0,
      poids: creds.defaultWeight || 1,
      remarque: "",
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ecotrack API error: ${res.status} - ${text}`);
  }

  const data = await res.json();
  // Ecotrack answers 200 with { success: false, message } on logical failures
  if (data?.success === false) {
    throw new Error(`Ecotrack rejected the order: ${data.message ?? "unknown reason"}`);
  }
  const tracking = data.tracking || data.code_suivi || data.reference;
  if (!tracking) {
    throw new Error(`No tracking returned: ${JSON.stringify(data)}`);
  }
  return tracking;
}

// ============ NOEST EXPRESS ============
// https://app.noest-dz.com — auth is api_token + user_guid in the request body.
// api_token is stored in apiToken, user_guid in apiId.

const NOEST_BASE = "https://app.noest-dz.com/api/public";

async function noestPost(
  creds: { apiToken: string; apiId?: string },
  path: string,
  body: Record<string, unknown> = {}
): Promise<Response> {
  return fetch(`${NOEST_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ api_token: creds.apiToken, user_guid: creds.apiId || "", ...body }),
  });
}

async function sendNoest(
  creds: { apiToken: string; apiId?: string; defaultWeight?: number },
  order: { orderNumber: string; customerName: string; customerPhone?: string; deliveryAddress?: string; commune?: string; wilaya: string; productName: string; deliveryType?: string },
  communeName: string,
  codPrice: number
): Promise<string> {
  const wilayaId = getWilayaIdByName(order.wilaya);
  if (!wilayaId) {
    throw new Error(`Noest: unknown wilaya "${order.wilaya}"`);
  }

  // Stop-desk orders need a station code; stations are keyed by
  // zero-padded wilaya id + letter (e.g. "16A" for Alger).
  let stationCode = "";
  if (order.deliveryType === "office") {
    const desksRes = await noestPost(creds, "/desks");
    if (desksRes.ok) {
      const desks = await desksRes.json();
      const prefix = String(wilayaId).padStart(2, "0");
      for (const key of Object.keys(desks || {})) {
        if (key.startsWith(prefix)) {
          stationCode = desks[key]?.code || "";
          break;
        }
      }
    }
  }
  const useStopDesk = order.deliveryType === "office" && !!stationCode;

  const res = await noestPost(creds, "/create/order", {
    reference: order.orderNumber,
    client: order.customerName,
    phone: (order.customerPhone || "").replace(/\D/g, "").slice(0, 10),
    adresse: order.deliveryAddress || `${communeName}, ${order.wilaya}`,
    wilaya_id: wilayaId,
    commune: communeName,
    montant: codPrice,
    produit: order.productName,
    type_id: 1, // 1 = delivery
    poids: Math.max(1, Math.round(creds.defaultWeight || 1)),
    stop_desk: useStopDesk ? 1 : 0,
    ...(useStopDesk ? { station_code: stationCode } : {}),
    stock: 0,
    can_open: 1,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Noest API error: ${res.status} - ${text}`);
  }

  const data = await res.json();
  if (!data?.tracking) {
    throw new Error(`No tracking returned: ${JSON.stringify(data)}`);
  }

  // Orders stay in draft until validated — validate so the parcel enters the pipeline
  const validRes = await noestPost(creds, "/valid/order", { tracking: data.tracking });
  if (!validRes.ok) {
    console.error(`Noest: order ${data.tracking} created but validation failed (${validRes.status})`);
  }

  return data.tracking;
}

// ============ POLLING HELPERS ============

async function pollYalidine(
  settings: { apiId?: string; apiToken: string },
  tracking: string,
  provider: string = "yalidine"
): Promise<string | null> {
  const res = await fetch(
    `${yalidinePlatformUrl(provider)}/parcels/${tracking}`,
    {
      headers: {
        "X-API-ID": settings.apiId || "",
        "X-API-TOKEN": settings.apiToken,
      },
    }
  );
  if (!res.ok) return null;
  const data = await res.json();
  const history = data.historique || [];
  if (history.length === 0) return null;
  return history[history.length - 1]?.status || null;
}

async function pollProcolis(
  settings: { apiToken: string; apiKey?: string },
  tracking: string,
  provider: string
): Promise<string | null> {
  const base = provider === "zr_express"
    ? "https://api.zrexpress.com/api_v1"
    : "https://procolis.com/api_v1";

  const res = await fetch(`${base}/lire`, {
    method: "POST",
    headers: {
      token: settings.apiToken,
      key: settings.apiKey || "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ tracking }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.statut || data.status || null;
}

async function pollNoest(
  settings: { apiToken: string; apiId?: string },
  tracking: string
): Promise<string | null> {
  const res = await noestPost(settings, "/get/trackings/info", { trackings: [tracking] });
  if (!res.ok) return null;
  const data = await res.json();
  const activity = data?.[tracking]?.activity;
  if (!Array.isArray(activity) || activity.length === 0) return null;
  const latest = activity[0] || activity[activity.length - 1];
  return latest?.event || latest?.event_key || null;
}

async function pollMaystro(
  settings: { apiToken: string },
  tracking: string
): Promise<string | null> {
  const res = await fetch(
    `https://backend.maystro-delivery.com/api/stores/orders/${tracking}/`,
    {
      headers: {
        Authorization: `Token ${settings.apiToken}`,
      },
    }
  );
  if (!res.ok) return null;
  const data = await res.json();
  return data.status || data.status_display || null;
}

// ============ HELPERS ============

function mapProviderStatus(provider: string, rawStatus: string): string | null {
  const normalized = rawStatus.toLowerCase().trim();

  if (provider === "yalidine" || provider === "guepex") {
    if (normalized.includes("preparation")) return "processing";
    if (normalized.includes("expedie") || normalized.includes("en cours") || normalized.includes("transfere")) return "shipped";
    if (normalized.includes("livre") || normalized.includes("delivered")) return "delivered";
    if (normalized.includes("retourne") || normalized.includes("echoue")) return "cancelled";
  } else if (provider === "noest") {
    // Noest events are French strings like "Uploadé sur le système", "Validé",
    // "Colis Ramassé", "En livraison", "Livré", "Retour transmis au partenaire"
    if (normalized.includes("upload") || normalized.includes("valid") || normalized.includes("ramass") || normalized.includes("reception") || normalized.includes("enlev")) return "processing";
    if (normalized.includes("en livraison") || normalized.includes("tentative")) return "shipped";
    if (normalized.includes("livre") || normalized.includes("livred")) return "delivered";
    if (normalized.includes("retour") || normalized.includes("suspendu") || normalized.includes("suppression")) return "cancelled";
  } else if (provider === "procolis" || provider === "zr_express") {
    if (normalized.includes("en preparation") || normalized.includes("prise en charge")) return "processing";
    if (normalized.includes("en livraison") || normalized.includes("transfere") || normalized.includes("en cours")) return "shipped";
    if (normalized.includes("livre") || normalized.includes("delivered")) return "delivered";
    if (normalized.includes("retour") || normalized.includes("echoue") || normalized.includes("annule")) return "cancelled";
  } else if (provider === "maystro") {
    if (normalized.includes("pending") || normalized.includes("preparation") || normalized.includes("picked")) return "processing";
    if (normalized.includes("transit") || normalized.includes("shipping") || normalized.includes("dispatch")) return "shipped";
    if (normalized.includes("delivered") || normalized.includes("livre")) return "delivered";
    if (normalized.includes("return") || normalized.includes("cancel") || normalized.includes("failed")) return "cancelled";
  } else if (provider === "ecotrack") {
    if (normalized.includes("preparation") || normalized.includes("pris en charge")) return "processing";
    if (normalized.includes("livraison") || normalized.includes("transfere")) return "shipped";
    if (normalized.includes("livre")) return "delivered";
    if (normalized.includes("retour") || normalized.includes("echoue")) return "cancelled";
  }

  // Fallback: try common patterns
  if (normalized.includes("livre") || normalized.includes("delivered")) return "delivered";
  if (normalized.includes("en cours") || normalized.includes("shipping")) return "shipped";
  if (normalized.includes("retour") || normalized.includes("cancel")) return "cancelled";

  return null;
}

// Resolve a wilaya id from the name stored on the order (French or Arabic).
// Accent-insensitive so "Béjaïa" and "Bejaia" both match.
function getWilayaIdByName(name: string): number {
  const frenchNames: Record<number, string> = {
    1: "Adrar", 2: "Chlef", 3: "Laghouat", 4: "Oum El Bouaghi", 5: "Batna",
    6: "Bejaia", 7: "Biskra", 8: "Bechar", 9: "Blida", 10: "Bouira",
    11: "Tamanrasset", 12: "Tebessa", 13: "Tlemcen", 14: "Tiaret", 15: "Tizi Ouzou",
    16: "Alger", 17: "Djelfa", 18: "Jijel", 19: "Setif", 20: "Saida",
    21: "Skikda", 22: "Sidi Bel Abbes", 23: "Annaba", 24: "Guelma", 25: "Constantine",
    26: "Medea", 27: "Mostaganem", 28: "M'Sila", 29: "Mascara", 30: "Ouargla",
    31: "Oran", 32: "El Bayadh", 33: "Illizi", 34: "Bordj Bou Arreridj", 35: "Boumerdes",
    36: "El Tarf", 37: "Tindouf", 38: "Tissemsilt", 39: "El Oued", 40: "Khenchela",
    41: "Souk Ahras", 42: "Tipaza", 43: "Mila", 44: "Ain Defla", 45: "Naama",
    46: "Ain Temouchent", 47: "Ghardaia", 48: "Relizane", 49: "Timimoun",
    50: "Bordj Badji Mokhtar", 51: "Ouled Djellal", 52: "Beni Abbes", 53: "In Salah",
    54: "In Guezzam", 55: "Touggourt", 56: "Djanet", 57: "El M'Ghair", 58: "El Meniaa",
  };
  const arabicNames: Record<number, string> = {
    1: "أدرار", 2: "الشلف", 3: "الأغواط", 4: "أم البواقي", 5: "باتنة",
    6: "بجاية", 7: "بسكرة", 8: "بشار", 9: "البليدة", 10: "البويرة",
    11: "تمنراست", 12: "تبسة", 13: "تلمسان", 14: "تيارت", 15: "تيزي وزو",
    16: "الجزائر", 17: "الجلفة", 18: "جيجل", 19: "سطيف", 20: "سعيدة",
    21: "سكيكدة", 22: "سيدي بلعباس", 23: "عنابة", 24: "قالمة", 25: "قسنطينة",
    26: "المدية", 27: "مستغانم", 28: "المسيلة", 29: "معسكر", 30: "ورقلة",
    31: "وهران", 32: "البيض", 33: "إليزي", 34: "برج بوعريريج", 35: "بومرداس",
    36: "الطارف", 37: "تندوف", 38: "تيسمسيلت", 39: "الوادي", 40: "خنشلة",
    41: "سوق أهراس", 42: "تيبازة", 43: "ميلة", 44: "عين الدفلى", 45: "النعامة",
    46: "عين تموشنت", 47: "غرداية", 48: "غليزان", 49: "تيميمون",
    50: "برج باجي مختار", 51: "أولاد جلال", 52: "بني عباس", 53: "عين صالح",
    54: "عين قزام", 55: "تقرت", 56: "جانت", 57: "المغير", 58: "المنيعة",
  };
  const strip = (s: string) =>
    s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const target = strip(name === "Algiers" ? "Alger" : name);
  for (const [id, fr] of Object.entries(frenchNames)) {
    if (strip(fr) === target) return Number(id);
  }
  for (const [id, ar] of Object.entries(arabicNames)) {
    if (ar === name.trim()) return Number(id);
  }
  return 0;
}

function getWilayaNameByCode(code: number): string {
  const wilayaNames: Record<number, string> = {
    1: "Adrar", 2: "Chlef", 3: "Laghouat", 4: "Oum El Bouaghi", 5: "Batna",
    6: "Bejaia", 7: "Biskra", 8: "Bechar", 9: "Blida", 10: "Bouira",
    11: "Tamanrasset", 12: "Tebessa", 13: "Tlemcen", 14: "Tiaret", 15: "Tizi Ouzou",
    16: "Alger", 17: "Djelfa", 18: "Jijel", 19: "Setif", 20: "Saida",
    21: "Skikda", 22: "Sidi Bel Abbes", 23: "Annaba", 24: "Guelma", 25: "Constantine",
    26: "Medea", 27: "Mostaganem", 28: "M'Sila", 29: "Mascara", 30: "Ouargla",
    31: "Oran", 32: "El Bayadh", 33: "Illizi", 34: "Bordj Bou Arreridj", 35: "Boumerdes",
    36: "El Tarf", 37: "Tindouf", 38: "Tissemsilt", 39: "El Oued", 40: "Khenchela",
    41: "Souk Ahras", 42: "Tipaza", 43: "Mila", 44: "Ain Defla", 45: "Naama",
    46: "Ain Temouchent", 47: "Ghardaia", 48: "Relizane",
  };
  return wilayaNames[code] || "Alger";
}
