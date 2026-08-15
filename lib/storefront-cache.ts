/**
 * In-memory stale-while-revalidate cache for server-side Convex queries.
 * Used by storefront server components to avoid re-fetching on every request.
 *
 * - 1 min fresh: serve from cache
 * - 5 min stale: serve stale, revalidate in background
 * - >5 min: cache miss, fetch fresh
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const FRESH_MS = 60 * 1000;      // 1 minute
const STALE_MS = 5 * 60 * 1000;  // 5 minutes

const cache = new Map<string, CacheEntry<unknown>>();

// Lazy ConvexHttpClient (Workers-compatible)
let _convex: import('convex/browser').ConvexHttpClient;
function getConvex() {
  if (!_convex) {
    const { ConvexHttpClient } = require('convex/browser');
    _convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  }
  return _convex;
}

/**
 * Cached wrapper around ConvexHttpClient.query().
 * Returns cached data when fresh, stale data while revalidating, or fresh fetch on miss.
 */
export async function cachedQuery<T>(
  queryFn: unknown,
  args: Record<string, unknown>,
  cacheKey?: string
): Promise<T | null> {
  const key = cacheKey || JSON.stringify({ q: String(queryFn), a: args });
  const now = Date.now();
  const entry = cache.get(key) as CacheEntry<T> | undefined;

  if (entry) {
    const age = now - entry.timestamp;

    if (age < FRESH_MS) {
      // Fresh — serve from cache
      return entry.data;
    }

    if (age < STALE_MS) {
      // Stale — serve stale, revalidate in background
      revalidate<T>(key, queryFn, args);
      return entry.data;
    }

    // Expired — remove and fetch fresh
    cache.delete(key);
  }

  // Cache miss — fetch fresh
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = await getConvex().query(queryFn as any, args) as T;
    cache.set(key, { data, timestamp: now });
    return data;
  } catch (err) {
    console.error('[storefront-cache] Query failed:', err);
    // Return stale data if available
    if (entry) return entry.data;
    return null;
  }
}

/**
 * Uncached direct query — always fetches the latest data from Convex.
 *
 * Use for data that must reflect the most recent write immediately, where serving
 * stale would cause a visible glitch. The storefront config (template/theme/sections)
 * is the prime case: serving it stale makes a seller's just-saved template flash the
 * OLD design for a second on reload before the live query swaps it in.
 */
export async function freshQuery<T>(
  queryFn: unknown,
  args: Record<string, unknown>
): Promise<T | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (await getConvex().query(queryFn as any, args)) as T;
  } catch (err) {
    console.error('[storefront-cache] freshQuery failed:', err);
    return null;
  }
}

function revalidate<T>(
  key: string,
  queryFn: unknown,
  args: Record<string, unknown>
) {
  // Fire and forget — don't block the response
  getConvex()
    .query(queryFn as never, args as never)
    .then((data: unknown) => {
      cache.set(key, { data, timestamp: Date.now() });
    })
    .catch((err: Error) => {
      console.error('[storefront-cache] Revalidation failed:', err);
    });
}

// Cleanup old entries periodically (max 500 entries)
const MAX_ENTRIES = 500;
export function pruneCache() {
  if (cache.size > MAX_ENTRIES) {
    const entries = [...cache.entries()].sort((a, b) => a[1].timestamp - b[1].timestamp);
    const toRemove = entries.slice(0, cache.size - MAX_ENTRIES);
    for (const [key] of toRemove) {
      cache.delete(key);
    }
  }
}
