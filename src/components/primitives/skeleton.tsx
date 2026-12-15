/**
 * NC-15 skeleton loading states (pending Head Developer approval): static muted blocks built from
 * existing surface tokens and list hairlines. Hidden from assistive technology; the surrounding
 * region carries aria-busy.
 */
import type { ReactNode } from 'react';

export function SkeletonRows({ rows = 3, label }: { rows?: number; label: string }): ReactNode {
  return (
    <div className="skulist" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => <span key={i} className="skel skel--row" aria-hidden="true" />)}
    </div>
  );
}

export function SkeletonLine({ width = '40%' }: { width?: string }): ReactNode {
  return <span className="skel skel--line" style={{ width }} aria-hidden="true" />;
}
