/**
 * Edge proxy (Next.js 16 `proxy.ts`, ADR-25). Phase 1 scope: `X-Robots-Tag: noindex, nofollow` on
 * every response outside production and on private routes in production (FR-SEO-03/04).
 * The jurisdiction geofence (FR-GEO-01) is added here in Phase 2/3; it is not active yet.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { PRIVATE_PREFIXES } from '@/lib/seo-routes';

export function proxy(req: NextRequest): NextResponse {
  const res = NextResponse.next();
  const indexing = process.env.INDEXING_ENABLED === 'true';
  const path = req.nextUrl.pathname;
  if (!indexing || PRIVATE_PREFIXES.some((p) => path.startsWith(p))) res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
