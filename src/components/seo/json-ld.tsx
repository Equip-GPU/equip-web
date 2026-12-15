/**
 * JSON-LD structured data (FR-SEO-06). Only facts visible on the page: no ratings, offers or
 * reviews. `sameAs` lists the X account linked in the header and footer (OQ-32, confirmed 2026-12-05).
 */
import type { ReactNode } from 'react';
import { FAQ } from '@/content/faq';
import { SITE_URL } from '@/lib/env';
import { siteCopy } from '@/lib/site-copy';
import { X_URL } from '@/lib/social';

const json = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c');

export function LandingJsonLd(): ReactNode {
  const data = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'EQUIP',
      alternateName: ['EQUIP GPU', 'EquipGPU'],
      url: SITE_URL,
      // Raster logo (Google requires a crawlable image of at least 112×112 px for Organization logos).
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/brand/logo-equip-512.png`, width: 512, height: 512 },
      sameAs: [X_URL],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'EQUIP',
      alternateName: ['EQUIP GPU', 'EquipGPU', 'equipgpu.com'],
      url: SITE_URL,
      inLanguage: 'en',
      description: siteCopy.jsonLdDescription,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a.join(' ') } })),
    },
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json(data) }} />;
}
