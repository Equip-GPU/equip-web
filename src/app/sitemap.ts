/**
 * XML sitemap (FR-SEO-03): public routes only. `/marketplace` is listed only when listings are
 * real (FR-SEO-05). Private and transactional routes are never listed.
 */
import type { MetadataRoute } from 'next';
import { PUBLIC_PATHS } from '@/lib/seo-routes';
import { absoluteUrl } from '@/lib/seo';
import { flags } from '@/lib/release-status';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = flags.marketplaceIndexable ? [...PUBLIC_PATHS, '/marketplace'] : PUBLIC_PATHS;
  return paths.map((p) => ({
    url: absoluteUrl(p),
    changeFrequency: p === '/' ? 'weekly' : 'monthly',
    priority: p === '/' ? 1 : p === '/docs' ? 0.8 : 0.6,
  }));
}
