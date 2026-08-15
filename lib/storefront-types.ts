import { Id } from '@/convex/_generated/dataModel';

/**
 * Slim product shape returned by `getStorefrontProductsSummary` and rendered by
 * the storefront grid / product cards. Heavy fields (description, sku, etc.) are
 * intentionally dropped to shrink the storefront landing payload.
 *
 * A full `Doc<'products'>` is structurally assignable to this, so components
 * typed with it also accept full product docs (e.g. related products elsewhere).
 */
export interface StorefrontGridProduct {
  _id: Id<'products'>;
  _creationTime: number;
  name: string;
  price: number;
  salePrice?: number;
  minOrderQuantity?: number;
  status: 'active' | 'low_stock' | 'out_of_stock';
  stock: number;
  categoryId?: Id<'categories'>;
  sortOrder?: number;
  imageKeys?: string[];
  sizes?: string[];
  colors?: string[];
  ratingAvg?: number;
  ratingCount?: number;
}
