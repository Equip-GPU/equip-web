/** `/history`: wallet-specific, never indexed (FR-SEO-04). */
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { HistoryView } from '@/components/app/history-view';
import { pageMetadata } from '@/lib/seo';
import { isLiveData } from '@/lib/public-config';
import { LiveHistory } from '@/components/app/live-views';

export const metadata: Metadata = pageMetadata({ title: 'Transaction history', description: 'Orders, hourly escrow releases and refunds for the connected wallet.', path: '/history', index: false });

export default function HistoryPage(): ReactNode {
  return isLiveData ? <LiveHistory /> : <HistoryView />;
}
