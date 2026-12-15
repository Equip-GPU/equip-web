/**
 * robots.txt (FR-SEO-03, FR-SEO-04). Production allows public routes and disallows app routes;
 * every other environment disallows everything. Robots rules are not access control: private
 * pages are protected by authentication from Phase 2/3.
 */
import type { MetadataRoute } from 'next';
import { absoluteUrl, indexingEnabled } from '@/lib/seo';
import { PRIVATE_PREFIXES } from '@/lib/seo-routes';

export default function robots(): MetadataRoute.Robots {
  if (!indexingEnabled()) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: [...PRIVATE_PREFIXES] },
    sitemap: absoluteUrl('/sitemap.xml'),
    host: absoluteUrl('/'),
  };
}
