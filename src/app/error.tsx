'use client';
/** Route error boundary (NC-16). Shows a recoverable error state; details stay out of the UI. */
import Link from 'next/link';
import { useEffect, type ReactNode } from 'react';
import { StatusPage } from '@/components/app/status-page';

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }): ReactNode {
  useEffect(() => { console.error('[EQUIP] route error', error.digest ?? error.message); }, [error]);
  return (
    <StatusPage title="Something went wrong on this page." body="No transaction was started and nothing was signed. Try again, or go back to the site.">
      <button className="btn btn--sm btn--plain btn--primary" type="button" onClick={reset}>Try again</button>
      <Link className="btn btn--sm btn--plain btn--ghost" href="/">Back to site</Link>
    </StatusPage>
  );
}
