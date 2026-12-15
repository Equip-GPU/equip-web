'use client';
/**
 * Lazy entry points for the testnet views (`NEXT_PUBLIC_DATA_MODE=testnet`). Demo builds render the
 * Phase 1 views and never load these chunks.
 */
import dynamic from 'next/dynamic';
import { SkeletonRows } from '@/components/primitives/skeleton';

const loading = (label: string) => function LoadingView() { return <SkeletonRows rows={3} label={label} />; };

export const LiveCheckout = dynamic(() => import('@/live/views/checkout'), { ssr: false, loading: loading('Loading checkout') });
export const LiveInstances = dynamic(() => import('@/live/views/instances'), { ssr: false, loading: loading('Loading instances') });
export const LiveDashboard = dynamic(() => import('@/live/views/account').then((m) => m.LiveDashboardView), { ssr: false, loading: loading('Loading dashboard') });
export const LiveHistory = dynamic(() => import('@/live/views/account').then((m) => m.LiveHistoryView), { ssr: false, loading: loading('Loading history') });
export const LiveCatalogStatus = dynamic(() => import('@/live/catalog-status'), { ssr: false });
