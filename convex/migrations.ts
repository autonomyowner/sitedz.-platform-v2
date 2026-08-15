import { internalMutation } from "./_generated/server";
import { slugifyCategory } from "./categories";

// Backfills slugs for categories created before the slug field existed.
// Idempotent: skips categories that already have a slug.
// Run via: npx convex run migrations:backfillCategorySlugs
export const backfillCategorySlugs = internalMutation({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("categories").collect();

    const bySeller = new Map<string, typeof all>();
    for (const c of all) {
      const list = bySeller.get(c.sellerId) ?? [];
      list.push(c);
      bySeller.set(c.sellerId, list);
    }

    let updated = 0;
    for (const [, sellerCats] of bySeller) {
      const taken = new Set<string>();
      for (const c of sellerCats) {
        if (c.slug) taken.add(c.slug);
      }
      for (const c of sellerCats) {
        if (c.slug) continue;
        const base = slugifyCategory(c.name || c.nameAr || "category");
        let candidate = base;
        let i = 2;
        while (taken.has(candidate)) {
          candidate = `${base}-${i++}`;
        }
        taken.add(candidate);
        await ctx.db.patch(c._id, { slug: candidate });
        updated++;
      }
    }

    return { updated };
  },
});
