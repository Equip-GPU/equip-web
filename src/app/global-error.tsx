'use client';
/** Last-resort error boundary when the root layout itself fails (NC-16). Inline styles only: global CSS may be unavailable. */
import type { ReactNode } from 'react';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }): ReactNode {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#091016', color: '#FBFBF9', font: '400 1rem/1.6 system-ui, sans-serif' }}>
        <main style={{ maxWidth: 520, padding: 24, textAlign: 'center' }}>
          <h1 style={{ fontSize: '1.5rem', margin: '0 0 12px' }}>EQUIP could not load.</h1>
          <p style={{ color: '#B4C5D2', margin: '0 0 20px' }}>No transaction was started and nothing was signed.</p>
          <button type="button" onClick={reset} style={{ minHeight: 44, padding: '0 24px', borderRadius: 999, border: 0, background: '#FBFBF9', color: '#091016', font: '600 .9375rem/1 system-ui, sans-serif', cursor: 'pointer' }}>Try again</button>
        </main>
      </body>
    </html>
  );
}
