/** `/docs`: the full documentation (all sections), statically generated and indexable. */
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { DOCS } from '@/content/docs';
import { DocsLayout } from '@/components/docs/docs-layout';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Documentation',
  description: 'How the EQUIP GPU compute marketplace works: payment paths, GPU Power Index, escrow and refunds, fees, risks, restricted jurisdictions and roadmap.',
  path: '/docs',
});

export default function DocsPage(): ReactNode {
  return (
    <DocsLayout>
      {DOCS.map((d) => (
        <section key={d.id} id={`doc-${d.id}`}>
          <h2>{d.title}</h2>
          {d.body()}
        </section>
      ))}
    </DocsLayout>
  );
}
