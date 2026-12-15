/** FAQ (landing section 11). Content shared with the FAQPage JSON-LD. */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { FAQ } from '@/content/faq';
import { Accordion } from '@/components/primitives/accordion';
import { Arrow } from '@/components/primitives/icons';
import { RevealHeading } from '@/components/motion/reveal-heading';

export function FaqSection(): ReactNode {
  return (
    <section className="sec sec--light faq" id="faq" aria-labelledby="faq-h">
      <div className="wrap">
        <div className="grid faq__g">
          <div className="faq__l">
            <RevealHeading as="h2" className="h-lg rv" id="faq-h">Questions, answered plainly.</RevealHeading>
            <p className="lead">If something here reads like a promise of returns, we have written it badly. EQUIP is about paying for compute.</p>
            <Link className="btn btn--line" href="/docs">Read the docs <Arrow /></Link>
          </div>
          <div className="faq__r">
            <Accordion id="faq-acc" items={FAQ} idPrefix="faq" />
          </div>
        </div>
      </div>
    </section>
  );
}
