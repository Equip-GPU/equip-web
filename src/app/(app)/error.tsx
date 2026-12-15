'use client';
/** Error boundary for application views: keeps the app shell and shows the error in the view area (NC-16). */
import { useEffect, type ReactNode } from 'react';

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }): ReactNode {
  useEffect(() => { console.error('[EQUIP] view error', error.digest ?? error.message); }, [error]);
  return (
    <div className="empty" role="alert">
      <h2>This view could not be shown.</h2>
      <p>No transaction was started and nothing was signed. Try again, or open another view from the menu.</p>
      <button className="btn btn--sm btn--plain btn--primary" type="button" onClick={reset}>Try again</button>
    </div>
  );
}
