/** `/instances`: wallet-specific, never indexed (FR-SEO-04). */
import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { InstancesView } from '@/components/app/instances-view';
import { SkeletonRows } from '@/components/primitives/skeleton';
import { pageMetadata } from '@/lib/seo';
import { isLiveData } from '@/lib/public-config';
import { LiveInstances } from '@/components/app/live-views';

export const metadata: Metadata = pageMetadata({ title: 'Instances', description: 'Running and past GPU instances, usage, escrow releases and refunds.', path: '/instances', index: false });

export default function InstancesPage(): ReactNode {
  return (
    <Suspense fallback={<SkeletonRows rows={3} label="Loading instances" />}>
      {isLiveData ? <LiveInstances /> : <InstancesView />}
    </Suspense>
  );
}
