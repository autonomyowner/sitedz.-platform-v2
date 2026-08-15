// Shared in-memory rate limiter for API routes. On Cloudflare Workers each
// isolate keeps its own map (not global), so this is a best-effort throttle to
// blunt abuse/cost spikes — not a hard guarantee. A durable store (KV/Durable
// Object) would be needed for strict limits. Keyed on cf-connecting-ip, which
// Cloudflare sets and clients cannot spoof (unlike x-forwarded-for).

const buckets = new Map<string, Map<string, { count: number; resetAt: number }>>();

export function getClientIp(request: Request): string {
  const h = request.headers;
  return (
    h.get('cf-connecting-ip') ||
    h.get('x-real-ip') ||
    (h.get('x-forwarded-for') || '').split(',')[0].trim() ||
    'unknown'
  );
}

/**
 * Returns true if this request should be blocked (limit exceeded).
 * @param bucket  logical group (e.g. 'image-studio') so routes don't share counters
 * @param limit   max requests allowed per window
 * @param windowMs window length in ms (default 60s)
 */
export function rateLimit(
  request: Request,
  bucket: string,
  limit: number,
  windowMs = 60_000
): boolean {
  const key = getClientIp(request);
  const now = Date.now();

  let map = buckets.get(bucket);
  if (!map) {
    map = new Map();
    buckets.set(bucket, map);
  }
  // Inline cleanup (Workers don't support setInterval)
  if (map.size > 500) {
    for (const [k, v] of map) {
      if (now > v.resetAt) map.delete(k);
    }
  }

  const entry = map.get(key);
  if (!entry || now > entry.resetAt) {
    map.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count++;
  return entry.count > limit;
}
