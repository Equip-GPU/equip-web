/**
 * `/checkout/[skuId]`: transactional page, never indexed (FR-SEO-04). Demo builds prerender the demo
 * listing slugs and return 404 for anything else. Testnet builds accept catalog UUIDs and load the
 * listing from the API on the client.
 */
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { CheckoutView } from '@/components/app/checkout-view';
import { LiveCheckout } from '@/components/app/live-views';
import { isLiveData } from '@/lib/public-config';
import { getCatalog } from '@/services/server';
import { pageMetadata } from '@/lib/seo';
import { siteCopy } from '@/lib/site-copy';

export function generateStaticParams(): Array<{ skuId: string }> {
  // Testnet builds load listings by UUID at request time; only demo slugs are prerendered.
  return isLiveData ? [] : getCatalog().map((s) => ({ skuId: s.id }));
}

export const metadata: Metadata = pageMetadata({
  title: 'Configure & pay',
  description: siteCopy.checkoutMeta,
  path: '/checkout',
  index: false,
});

export default async function CheckoutPage({ params }: { params: Promise<{ skuId: string }> }): Promise<ReactNode> {
  const { skuId } = await params;
  if (isLiveData) {
    if (!/^[0-9a-f-]{36}$/i.test(skuId)) notFound();
    return <LiveCheckout skuId={skuId} />;
  }
  if (!getCatalog().some((s) => s.id === skuId)) notFound();
  return <CheckoutView skuId={skuId} />;
}
