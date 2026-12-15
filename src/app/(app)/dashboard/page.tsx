/** `/dashboard`: wallet-specific, never indexed (FR-SEO-04). Access control arrives with SIWE in Phase 2/3. */
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { DashboardView } from '@/components/app/dashboard-view';
import { pageMetadata } from '@/lib/seo';
import { isLiveData } from '@/lib/public-config';
import { LiveDashboard } from '@/components/app/live-views';

export const metadata: Metadata = pageMetadata({ title: 'Dashboard', description: 'GPU Power Index, holdings, credit position and active instances for the connected wallet.', path: '/dashboard', index: false });

export default function DashboardPage(): ReactNode {
  return isLiveData ? <LiveDashboard /> : <DashboardView />;
}
