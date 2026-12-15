/** `/docs/<section>`: one documentation section per crawlable route (FR-SEO-08). */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { DOCS, docById } from '@/content/docs';
import { DocsLayout } from '@/components/docs/docs-layout';
import { pageMetadata } from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams(): Array<{ section: string }> {
  return DOCS.map((d) => ({ section: d.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params;
  const d = docById(section);
  if (!d) return {};
  return pageMetadata({ title: `${d.toc} | Docs`, description: d.description, path: `/docs/${d.id}` });
}

export default async function DocSectionPage({ params }: { params: Promise<{ section: string }> }): Promise<ReactNode> {
  const { section } = await params;
  const d = docById(section);
  if (!d) notFound();
  const i = DOCS.indexOf(d);
  const prev = DOCS[i - 1];
  const next = DOCS[i + 1];
  return (
    <DocsLayout>
      <section id={`doc-${d.id}`}>
        <h2>{d.title}</h2>
        {d.body()}
      </section>
      <p className="fine" style={{ marginTop: 32 }}>
        {prev ? <Link className="ulink" href={`/docs/${prev.id}`}>← {prev.toc}</Link> : null}
        {prev && next ? ' · ' : null}
        {next ? <Link className="ulink" href={`/docs/${next.id}`}>{next.toc} →</Link> : null}
        {' · '}<Link className="ulink" href="/docs">All documentation</Link>
      </p>
    </DocsLayout>
  );
}
