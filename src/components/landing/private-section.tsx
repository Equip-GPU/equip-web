/**
 * Private AI (landing section 2, brief 2026-12-30). Light editorial panel that rises over the pinned hero,
 * reusing the value-section patterns (`.value` scene, `.path3` cards, `.value__note`). Claims are limited to
 * what the provisioning path guarantees: a whole GPU per order, the buyer's own SSH key, and no prompt or
 * output passing through EQUIP.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { RevealHeading } from '@/components/motion/reveal-heading';
import { Arrow } from '@/components/primitives/icons';

export function PrivateSection(): ReactNode {
  return (
    <section className="sec sec--light value priv" id="private" aria-labelledby="private-h"><div className="wrap">
        <div className="grid sec-top">
          <RevealHeading as="h2" className="h-xl rv" id="private-h">You hold AI. Why hand over every prompt?</RevealHeading>
          <p className="lead">Every call to a hosted AI API sends your prompt to a server someone else runs: your code, your contracts, your strategy. EQUIP gives you another route. Rent a dedicated GPU, load an open-weight model, and serve it from an endpoint you control.</p>
        </div>
        <div className="grid priv__g">
          <ul className="path3" data-sc="">
            <li>
              <svg viewBox="0 0 92 92" fill="none" aria-hidden="true">
                <rect x="6.5" y="6.5" width="79" height="79" stroke="#091016"></rect>
                <rect x="24" y="24" width="44" height="44" fill="#091016"></rect>
                <path d="M32 6.5v-4M46 6.5v-4M60 6.5v-4M32 89.5v-4M46 89.5v-4M60 89.5v-4M6.5 32h-4M6.5 46h-4M6.5 60h-4M89.5 32h-4M89.5 46h-4M89.5 60h-4" stroke="#091016" strokeWidth="1.4"></path>
                <path d="M38 46h16M46 38v16" stroke="#E8EEF2" strokeWidth="1.4"></path>
              </svg>
              <h3>Dedicated GPU</h3>
              <p>Your rented GPU is assigned to you alone for the full session.</p>
            </li>
            <li>
              <svg viewBox="0 0 92 92" fill="none" aria-hidden="true">
                <path d="M4 34h40M4 58h40" stroke="#091016" strokeWidth="1.4"></path>
                <path d="M38 28l6 6-6 6M10 52l-6 6 6 6" stroke="#091016" strokeWidth="1.4"></path>
                <rect x="50.5" y="20.5" width="37" height="51" stroke="#091016"></rect>
                <rect x="58" y="28" width="22" height="22" fill="#091016"></rect>
                <path d="M58 58h22M58 64h14" stroke="#091016" strokeWidth="1.2"></path>
              </svg>
              <h3>Private inference</h3>
              <p>Prompts and outputs go to your instance, not to a third-party model API.</p>
            </li>
            <li>
              <svg viewBox="0 0 92 92" fill="none" aria-hidden="true">
                <rect x="6.5" y="14.5" width="79" height="63" stroke="#091016"></rect>
                <rect x="6" y="14" width="80" height="12" fill="#091016"></rect>
                <path d="M18 40l10 8-10 8" stroke="#091016" strokeWidth="1.4"></path>
                <path d="M34 58h18" stroke="#3D6B8D" strokeWidth="2"></path>
              </svg>
              <h3>Your stack</h3>
              <p>Root SSH access. You choose the model, the runtime, and what gets logged.</p>
            </li>
          </ul>
          <p className="value__note">Instances run on hardware operated by compute providers. Payments settle on-chain and are public. <a className="ulink" href="#faq">How private is it?</a></p>
          <div className="priv__cta">
            <Link className="btn btn--line" href="/marketplace">Launch a private GPU <Arrow /></Link>
          </div>
        </div>
      </div></section>
  );
}
