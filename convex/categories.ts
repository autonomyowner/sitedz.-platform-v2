import { query, mutation, MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import { getAuthenticatedSeller, requireActiveSeller } from "./auth";
import { Doc, Id } from "./_generated/dataModel";

const SLUG_HISTORY_CAP = 5;

export function slugifyCategory(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\u0600-\u06ff]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "category"
  );
}

async function ensureUniqueSlug(
  ctx: MutationCtx,
  sellerId: Id<"sellers">,
  desired: string,
  excludeId?: Id<"categories">,
): Promise<string> {
  const base = slugifyCategory(desired);
  let candidate = base;
  let i = 2;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existing = await ctx.db
      .query("categories")
      .withIndex("by_seller_slug", (q) =>
        q.eq("sellerId", sellerId).eq("slug", candidate),
      )
      .first();

    if (!existing || existing._id === excludeId) {
      return candidate;
    }

    candidate = `${base}-${i++}`;
  }
}

export const getCategories = query({
  args: {},
  handler: async (ctx) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return [];

    const categories = await ctx.db
      .query("categories")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .collect();

    return categories.sort((a, b) => a.sortOrder - b.sortOrder);
  },
});

export const getCategoriesBySeller = query({
  args: { sellerId: v.id("sellers") },
  handler: async (ctx, args) => {
    const categories = await ctx.db
      .query("categories")
      .withIndex("by_seller", (q) => q.eq("sellerId", args.sellerId))
      .collect();

    return categories.sort((a, b) => a.sortOrder - b.sortOrder);
  },
});

export const checkCategorySlugAvailability = query({
  args: {
    slug: v.string(),
    excludeId: v.optional(v.id("categories")),
  },
  handler: async (ctx, args) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return { available: false, reason: "unauthenticated" as const };

    const slug = slugifyCategory(args.slug);
    if (slug.length < 1) {
      return { available: false, reason: "invalid" as const };
    }

    const existing = await ctx.db
      .query("categories")
      .withIndex("by_seller_slug", (q) =>
        q.eq("sellerId", seller._id).eq("slug", slug),
      )
      .first();

    if (existing && existing._id !== args.excludeId) {
      return { available: false, reason: "taken" as const, slug };
    }

    return { available: true, slug };
  },
});

export const createCategory = mutation({
  args: {
    name: v.string(),
    nameAr: v.string(),
    parentId: v.optional(v.id("categories")),
    slug: v.optional(v.string()),
    descriptionAr: v.optional(v.string()),
    descriptionEn: v.optional(v.string()),
    imageKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const seller = await requireActiveSeller(ctx);

    // Enforce 2-level hierarchy: parent must be a top-level category owned by this seller
    if (args.parentId) {
      const parent = await ctx.db.get(args.parentId);
      if (!parent || parent.sellerId !== seller._id) {
        throw new Error("Invalid parent category");
      }
      if (parent.parentId) {
        throw new Error("Categories can only be 2 levels deep");
      }
    }

    // Get the highest sort order within this sibling group
    const siblings = await ctx.db
      .query("categories")
      .withIndex("by_seller_parent", (q) =>
        q.eq("sellerId", seller._id).eq("parentId", args.parentId),
      )
      .collect();

    const maxSortOrder = siblings.length > 0
      ? Math.max(...siblings.map((c) => c.sortOrder))
      : -1;

    const desiredSlug = args.slug && args.slug.trim().length > 0 ? args.slug : args.name;
    const finalSlug = await ensureUniqueSlug(ctx, seller._id, desiredSlug);

    const categoryId = await ctx.db.insert("categories", {
      sellerId: seller._id,
      name: args.name,
      nameAr: args.nameAr,
      sortOrder: maxSortOrder + 1,
      createdAt: Date.now(),
      parentId: args.parentId,
      slug: finalSlug,
      descriptionAr: args.descriptionAr,
      descriptionEn: args.descriptionEn,
      imageKey: args.imageKey,
    });

    return categoryId;
  },
});

export const updateCategory = mutation({
  args: {
    categoryId: v.id("categories"),
    name: v.optional(v.string()),
    nameAr: v.optional(v.string()),
    sortOrder: v.optional(v.number()),
    parentId: v.optional(v.union(v.id("categories"), v.null())),
    slug: v.optional(v.string()),
    descriptionAr: v.optional(v.string()),
    descriptionEn: v.optional(v.string()),
    imageKey: v.optional(v.union(v.string(), v.null())),
  },
  handler: async (ctx, args) => {
    const seller = await requireActiveSeller(ctx);

    const category = await ctx.db.get(args.categoryId);
    if (!category || category.sellerId !== seller._id) {
      throw new Error("Category not found");
    }

    const updates: Partial<Doc<"categories">> = {};

    if (args.name !== undefined) updates.name = args.name;
    if (args.nameAr !== undefined) updates.nameAr = args.nameAr;
    if (args.sortOrder !== undefined) updates.sortOrder = args.sortOrder;
    if (args.descriptionAr !== undefined) updates.descriptionAr = args.descriptionAr;
    if (args.descriptionEn !== undefined) updates.descriptionEn = args.descriptionEn;
    if (args.imageKey !== undefined) {
      updates.imageKey = args.imageKey === null ? undefined : args.imageKey;
    }

    if (args.parentId !== undefined) {
      const newParentId = args.parentId === null ? undefined : args.parentId;

      if (newParentId) {
        // Cannot re-parent a category that itself has children (would exceed 2 levels)
        const children = await ctx.db
          .query("categories")
          .withIndex("by_seller_parent", (q) =>
            q.eq("sellerId", seller._id).eq("parentId", args.categoryId),
          )
          .first();
        if (children) {
          throw new Error("Cannot move a parent category under another category");
        }

        const parent = await ctx.db.get(newParentId);
        if (!parent || parent.sellerId !== seller._id) {
          throw new Error("Invalid parent category");
        }
        if (parent.parentId) {
          throw new Error("Categories can only be 2 levels deep");
        }
        if (newParentId === args.categoryId) {
          throw new Error("Category cannot be its own parent");
        }
      }

      updates.parentId = newParentId;
    }

    if (args.slug !== undefined) {
      const desired = args.slug.trim();
      const newSlug = await ensureUniqueSlug(ctx, seller._id, desired || category.name, args.categoryId);

      if (category.slug && category.slug !== newSlug) {
        const history = [category.slug, ...(category.slugHistory ?? [])];
        // Dedupe and cap
        const seen = new Set<string>();
        updates.slugHistory = history.filter((s) => {
          if (seen.has(s) || s === newSlug) return false;
          seen.add(s);
          return true;
        }).slice(0, SLUG_HISTORY_CAP);
      }

      updates.slug = newSlug;
    }

    await ctx.db.patch(args.categoryId, updates);
    return args.categoryId;
  },
});

export const deleteCategory = mutation({
  args: { categoryId: v.id("categories") },
  handler: async (ctx, args) => {
    const seller = await requireActiveSeller(ctx);

    const category = await ctx.db.get(args.categoryId);
    if (!category || category.sellerId !== seller._id) {
      throw new Error("Category not found");
    }

    // Reparent children to top-level so we don't orphan products
    const children = await ctx.db
      .query("categories")
      .withIndex("by_seller_parent", (q) =>
        q.eq("sellerId", seller._id).eq("parentId", args.categoryId),
      )
      .collect();

    for (const child of children) {
      await ctx.db.patch(child._id, { parentId: undefined });
    }

    // Remove category from all products that use it
    const products = await ctx.db
      .query("products")
      .withIndex("by_category", (q) => q.eq("categoryId", args.categoryId))
      .collect();

    for (const product of products) {
      await ctx.db.patch(product._id, { categoryId: undefined });
    }

    await ctx.db.delete(args.categoryId);
    return args.categoryId;
  },
});

// Bulk-create a category preset (parents + their children) in one mutation.
// Skips parents whose name already exists for this seller.
export const applyCategoryPreset = mutation({
  args: {
    parents: v.array(
      v.object({
        name: v.string(),
        nameAr: v.string(),
        children: v.optional(
          v.array(
            v.object({
              name: v.string(),
              nameAr: v.string(),
            }),
          ),
        ),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const seller = await requireActiveSeller(ctx);

    const existing = await ctx.db
      .query("categories")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .collect();

    const existingNames = new Set(existing.map((c) => c.name.toLowerCase()));
    const existingSlugs = new Set(existing.map((c) => c.slug).filter((s): s is string => Boolean(s)));

    let parentSort = existing.filter((c) => !c.parentId).reduce((m, c) => Math.max(m, c.sortOrder), -1);

    let createdParents = 0;
    let createdChildren = 0;

    for (const parent of args.parents) {
      // Skip if a top-level category with this name already exists
      if (existingNames.has(parent.name.toLowerCase())) continue;

      let parentSlug = slugifyCategory(parent.name);
      let i = 2;
      while (existingSlugs.has(parentSlug)) {
        parentSlug = `${slugifyCategory(parent.name)}-${i++}`;
      }
      existingSlugs.add(parentSlug);
      existingNames.add(parent.name.toLowerCase());

      parentSort += 1;
      const parentId = await ctx.db.insert("categories", {
        sellerId: seller._id,
        name: parent.name,
        nameAr: parent.nameAr,
        sortOrder: parentSort,
        createdAt: Date.now(),
        slug: parentSlug,
      });
      createdParents++;

      // Create children under this parent
      if (parent.children && parent.children.length > 0) {
        let childSort = -1;
        for (const child of parent.children) {
          let childSlug = slugifyCategory(child.name);
          let j = 2;
          while (existingSlugs.has(childSlug)) {
            childSlug = `${slugifyCategory(child.name)}-${j++}`;
          }
          existingSlugs.add(childSlug);

          childSort += 1;
          await ctx.db.insert("categories", {
            sellerId: seller._id,
            name: child.name,
            nameAr: child.nameAr,
            sortOrder: childSort,
            createdAt: Date.now(),
            parentId,
            slug: childSlug,
          });
          createdChildren++;
        }
      }
    }

    return { createdParents, createdChildren };
  },
});

export const reorderCategories = mutation({
  args: {
    parentId: v.optional(v.union(v.id("categories"), v.null())),
    categoryIds: v.array(v.id("categories")),
  },
  handler: async (ctx, args) => {
    const seller = await requireActiveSeller(ctx);
    const expectedParent = args.parentId === null ? undefined : args.parentId;

    for (let i = 0; i < args.categoryIds.length; i++) {
      const category = await ctx.db.get(args.categoryIds[i]);
      if (!category || category.sellerId !== seller._id) {
        throw new Error("Category not found");
      }
      if ((category.parentId ?? undefined) !== expectedParent) {
        throw new Error("Reorder spans different sibling groups");
      }
      await ctx.db.patch(args.categoryIds[i], { sortOrder: i });
    }

    return true;
  },
});

