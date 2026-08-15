/**
 * sitedz-cdn — serves the public R2 bucket at cdn.sitedz.com.
 *
 * Exists because the main app's `*.sitedz.com/*` route would otherwise
 * swallow cdn.sitedz.com (Workers routes take precedence over R2 custom
 * domains). The more-specific `cdn.sitedz.com/*` route wins over the wildcard.
 *
 * Object keys are timestamped and never overwritten, so responses are
 * immutable-cacheable for a year, in both the browser and the Cloudflare edge.
 */
export default {
  async fetch(request, env, ctx) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    }

    const url = new URL(request.url);
    const key = decodeURIComponent(url.pathname.slice(1));
    if (!key) return new Response('Not Found', { status: 404 });

    const cache = caches.default;
    const cacheKey = new Request(url.toString(), { method: 'GET' });
    const cached = await cache.match(cacheKey);
    if (cached) {
      if (request.method === 'HEAD') return new Response(null, cached);
      const hit = new Response(cached.body, cached);
      hit.headers.set('X-Cache', 'HIT');
      return hit;
    }

    const object = await env.BUCKET.get(key);
    if (!object) return new Response('Not Found', { status: 404 });

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('ETag', object.httpEtag);
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('X-Cache', 'MISS');

    const response = new Response(object.body, { headers });
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
    if (request.method === 'HEAD') return new Response(null, response);
    return response;
  },
};
