/**
 * NC-17 legal page shell (pending Head Developer approval; content requires legal review,
 * FR-DOC-02, OQ-05, OQ-07, OQ-35). Uses the documentation layout and existing callout styles.
 * The body only restates disclosures already approved in the prototype; it is not legal text.
 */
import type { ReactNode } from 'react';
import { DocsLayout } from './docs-layout';
import { IconWarn } from '@/components/primitives/icons';

export function LegalShell({ title, children }: { title: string; children: ReactNode }): ReactNode {
  return (
    <DocsLayout>
      <section>
        <h2>{title}</h2>
        <div className="callout callout--warn legal__status">
          <IconWarn />
          <span><strong>Pending legal review.</strong> This page has not been reviewed or approved by legal counsel and is not a binding document. The final text will be published before EQUIP handles real funds.</span>
        </div>
        {children}
      </section>
    </DocsLayout>
  );
}
