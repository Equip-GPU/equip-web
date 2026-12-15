/**
 * `/restricted`: NC-04 restricted-jurisdiction screen (pending Head Developer approval). Static in
 * Phase 1: no geofence is active yet (FR-GEO-01 arrives with the edge proxy in Phase 2/3).
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ title: 'Access restricted', description: 'EQUIP is not available in your jurisdiction.', path: '/restricted', index: false });

export default function RestrictedPage(): ReactNode {
  return (
    <section className="view" aria-labelledby="view-title">
      <div className="empty">
        <h2>EQUIP is not available in your jurisdiction.</h2>
        <p>Stock tokens are not available to US persons and are restricted in other jurisdictions, including Canada, the United Kingdom and Switzerland. The application is not offered where they are restricted.</p>
        <div className="empty__acts">
          <Link className="btn btn--sm btn--plain btn--ghost" href="/docs/jurisdictions">Who cannot use this</Link>
          <Link className="btn btn--sm btn--plain btn--primary" href="/">Back to site</Link>
        </div>
      </div>
    </section>
  );
}
