/**
 * NC-16 status page body for 404 and errors (pending Head Developer approval). Reuses the empty
 * state pattern on the default background with the logo for orientation; no new styles.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { LogoMark } from '@/components/brand/logo';

export function StatusPage({ title, body, children }: { title: string; body: string; children?: ReactNode }): ReactNode {
  return (
    <div className="wrap" style={{ paddingBlock: 'clamp(20px,3vw,44px) 96px' }}>
      <header style={{ minHeight: 72, display: 'flex', alignItems: 'center' }}>
        <Link className="logo" href="/" aria-label="EQUIP home"><LogoMark /></Link>
      </header>
      <main id="main">
        <div className="empty">
          <h1 className="h-md">{title}</h1>
          <p>{body}</p>
          <div className="empty__acts">{children}</div>
        </div>
      </main>
    </div>
  );
}
