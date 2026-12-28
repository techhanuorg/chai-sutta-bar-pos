# High-Traffic Caching & Cloudflare Free CDN Setup

## 1. Built-in Node.js Protection
- `GET /api/menu` and `GET /api/settings/public` use an in-memory 90s TTL cache (`server/src/utils/publicCache.ts`) with **request coalescing** (if 1,000+ users hit an expired cache simultaneously, only 1 Google Sheets read fires).
- Admin mutations (`POST/PATCH /api/menu`, `PATCH /api/settings`) immediately invalidate the cache.
- Public read-only endpoints emit:
  `Cache-Control: public, max-age=30, s-maxage=120, stale-while-revalidate=300`

## 2. Cloudflare Free CDN Setup (for 100k+ Concurrent Visitors)
1. Add your custom domain to **Cloudflare (Free Plan)** and point a proxied `CNAME` (orange cloud ON) to `chai-sutta-bar-demo.onrender.com`.
2. In **Caching → Cache Rules**, create a rule:
   - **When**: `URI Path` equals `/api/menu` OR `URI Path` equals `/api/settings/public`
   - **Then**: `Eligible for cache`, **Edge TTL**: `Use cache-control header if present`.
3. Never cache `/api/events` (SSE), `/api/orders`, or `/api/admin/*` (these bypass CDN automatically).

## 3. Local Load Test
Run with [k6](https://k6.io/):
```bash
k6 run -e BASE_URL=https://chai-sutta-bar-demo.onrender.com scripts/load-test-menu.js
```
