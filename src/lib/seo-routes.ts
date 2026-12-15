/** Route lists used by the sitemap, robots and the noindex proxy (FR-SEO-03 to FR-SEO-05). */
import { DOCS } from '@/content/docs';

export const PUBLIC_PATHS: readonly string[] = ['/', '/docs', ...DOCS.map((d) => `/docs/${d.id}`), '/terms', '/privacy', '/risk-disclosure'];
export const PRIVATE_PREFIXES: readonly string[] = ['/api/', '/checkout/', '/dashboard', '/instances', '/history', '/restricted'];
