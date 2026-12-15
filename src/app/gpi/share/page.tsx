/**
 * Shared GPI link target (FR-GPI-06). Serves the dynamic card as its Open Graph / X image and shows the
 * same card to visitors with a link to calculate their own. Not indexed. 404 unless the share flag is on.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { formatHours } from '@equip-gpu/shared';
import { gpiShareQuery, parseGpiShare } from '@/lib/gpi-share';
import { publicConfig } from '@/lib/public-config';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const TITLE = 'GPU Power Index | EQUIP';

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const s = publicConfig.gpiShare ? parseGpiShare(await searchParams) : null;
  if (!s) return { title: TITLE, robots: { index: false, follow: false } };
  const q = gpiShareQuery(s);
  const description = `Wallet GPI ${formatHours(s.w)} ${s.g}-hours, Credit GPI ${formatHours(s.c)} ${s.g}-hours. Estimate from demo prices.`;
  const image = { url: `/og/gpi?${q}`, width: 1200, height: 630, alt: `GPU Power Index card: ${description}` };
  return {
    title: { absolute: TITLE },
    description,
    robots: { index: false, follow: true },
    alternates: { canonical: '/#gpi' },
    openGraph: { type: 'website', siteName: 'EQUIP', url: `/gpi/share?${q}`, title: TITLE, description, images: [image] },
    twitter: { card: 'summary_large_image', title: TITLE, description, images: [image.url] },
  };
}

export default async function GpiSharePage({ searchParams }: Props): Promise<ReactNode> {
  const s = publicConfig.gpiShare ? parseGpiShare(await searchParams) : null;
  if (!s) notFound();
  const q = gpiShareQuery(s);
  return (
    <main id="main" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 20px' }}>
      <div style={{ width: '100%', maxWidth: 960, display: 'flex', flexDirection: 'column', gap: 28 }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- generated PNG, fixed size */}
        <img src={`/og/gpi?${q}`} width={1200} height={630} alt={`GPU Power Index card. Wallet GPI ${formatHours(s.w)} ${s.g}-hours, Credit GPI ${formatHours(s.c)} ${s.g}-hours, estimate from demo prices.`} style={{ width: '100%', height: 'auto', display: 'block' }} />
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link className="btn btn--steel" href="/#gpi">Calculate your GPI</Link>
          <Link className="btn btn--plain btn--ghost" href="/marketplace">Open marketplace</Link>
        </div>
      </div>
    </main>
  );
}
