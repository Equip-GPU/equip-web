/** Custom 404 (FR-SEO-10, NC-16). Next.js serves it with status 404 and a noindex robots tag. */
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { StatusPage } from '@/components/app/status-page';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false, follow: false } };

export default function NotFound(): ReactNode {
  return (
    <StatusPage title="This page does not exist." body="The link may be out of date, or the page may have moved. Nothing on EQUIP was changed.">
      <Link className="btn btn--sm btn--plain btn--primary" href="/">Back to site</Link>
      <Link className="btn btn--sm btn--plain btn--ghost" href="/marketplace">Open marketplace</Link>
      <Link className="btn btn--sm btn--plain btn--ghost" href="/docs">Read the docs</Link>
    </StatusPage>
  );
}
