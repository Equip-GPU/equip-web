/**
 * Metadata helpers (FR-SEO-01 to FR-SEO-06, ARCHITECTURE.md §13). Canonicals always point to the
 * production domain paths; indexing is allowed only where INDEXING_ENABLED is true and the route
 * is public.
 */
import type { Metadata } from 'next';
import { SITE_URL, serverEnv } from './env';
import { siteCopy } from './site-copy';
import { X_HANDLE } from './social';

export const SITE_NAME = 'EQUIP';
export const LANDING_TITLE = 'EQUIP | GPU Compute Marketplace for Tokenized AI Equities';
export const LANDING_DESCRIPTION = siteCopy.landingDescription;
export const OG_DESCRIPTION = siteCopy.ogDescription;
export const X_DESCRIPTION = siteCopy.xDescription;
export { X_HANDLE };

/** Default social image (app/opengraph-image.tsx), referenced explicitly because a page-level
 * `openGraph` object replaces the inherited one. */
const OG_IMAGE = { url: '/opengraph-image', width: 1200, height: 630, alt: 'EQUIP: GPU Compute Marketplace for Tokenized AI Equities. AI equity in, GPU power out.' };

export const indexingEnabled = (): boolean => serverEnv().INDEXING_ENABLED;

interface PageMeta {
  /** Page name; rendered as "<title> | EQUIP" unless `absoluteTitle` is set. */
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
  /** Private or transactional routes are never indexed (FR-SEO-04). */
  index?: boolean;
}

export function pageMetadata({ title, description, path, absoluteTitle, index = true }: PageMeta): Metadata {
  const canIndex = index && indexingEnabled();
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    robots: canIndex ? { index: true, follow: true } : { index: false, follow: false, nocache: true },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: 'en_US',
      url: path,
      title: fullTitle,
      description: path === '/' ? OG_DESCRIPTION : description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      site: X_HANDLE,
      title: fullTitle,
      description: path === '/' ? X_DESCRIPTION : description,
      images: [OG_IMAGE.url],
    },
  };
}

export const absoluteUrl = (path: string): string => `${SITE_URL}${path === '/' ? '' : path}`;
