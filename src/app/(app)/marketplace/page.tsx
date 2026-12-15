/**
 * `/marketplace`: GPU catalog. Not indexed while listings are demo data (FR-SEO-05, OQ-42).
 */
import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { MarketplaceView } from '@/components/app/marketplace-view';
import { SkeletonRows } from '@/components/primitives/skeleton';
import { flags } from '@/lib/release-status';
import { pageMetadata } from '@/lib/seo';
import { isLiveData } from '@/lib/public-config';
import { LiveCatalogStatus } from '@/components/app/live-views';
import { siteCopy } from '@/lib/site-copy';

// Server-rendered per request so the filtered list is in the HTML (no client-side bailout from
// useSearchParams); ARCHITECTURE.md §4.9.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'GPU Marketplace',
  description: siteCopy.marketplaceMeta ?? 'Rent GPU instances from curated providers, priced per GPU-hour in USDG. Filter by GPU, region, price and availability. Listings shown are demo data.',
  path: '/marketplace',
  index: flags.marketplaceIndexable,
});

export default function MarketplacePage(): ReactNode {
  return (
    <Suspense fallback={<SkeletonRows rows={5} label="Loading listings" />}>
      {isLiveData ? <LiveCatalogStatus /> : null}
      <MarketplaceView />
    </Suspense>
  );
}
