/**
 * $EQUIP section (landing section 10). Status copy comes from the release-status configuration
 * (FR-LND-04); no contract address, sale or listing link appears anywhere (TOK-08).
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { RevealHeading } from '@/components/motion/reveal-heading';
import { releaseCopy } from '@/lib/release-status';
import { siteCopy } from '@/lib/site-copy';

export function TokenSection(): ReactNode {
  return (
    <section className="sec token" id="token" aria-labelledby="token-h">
      <svg className="token__lid" id="token-lid" aria-hidden="true"><use href="#pl-lid"></use></svg>
      <div className="wrap">
        <div className="grid token__top">
          <RevealHeading as="h2" className="h-xl rv" id="token-h">$EQUIP launches after the product works, not before.</RevealHeading>
          <div className="token__status">
            <b>{releaseCopy.tokenTag}</b>
            <p>{releaseCopy.tokenBody}</p>
          </div>
        </div>
        <ol className="gates" aria-label="Planned sequence before a token launch" data-sc="">
          {siteCopy.gates.map(([title, body, link], i) => (
            <li key={title} className={i === siteCopy.gatesNow ? 'is-now' : i < siteCopy.gatesNow ? 'is-done' : undefined}>
              {i < siteCopy.gatesNow ? (
                <svg className="gates__done" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              ) : null}
              {i === siteCopy.gatesNow ? <span className="tag">You are here</span> : null}
              <b>{title}{i < siteCopy.gatesNow ? <span className="sr"> (completed)</span> : null}</b>
              <span>{body}</span>
              {link ? <Link className="ulink gates__link" href={link[0]}>{link[1]} →</Link> : null}
            </li>
          ))}
        </ol>
        <div className="grid token__g">
          <div className="util" data-sc="">
            <h3>Proposed utility</h3>
            <dl>
              <div>
                <dt>Marketplace fee discounts</dt>
                <dd>A lower marketplace fee when you pay with or stake $EQUIP.</dd>
              </div>
              <div>
                <dt>Priority GPU access</dt>
                <dd>Earlier access to scarce GPUs such as H100 and B200 when supply is tight.</dd>
              </div>
              <div>
                <dt>Governance of non-critical parameters</dt>
                <dd>A say in things like the provider list and listed SKUs. Not custody, escrow or admin keys.</dd>
              </div>
            </dl>
            <p className="fine" style={{ marginTop: "16px", color: "var(--text-secondary)" }}>Proposed in the developer brief. None of this is implemented.</p>
          </div>
          <div className="token__not">
            <h3>What $EQUIP is not</h3>
            <ul>
              <li>A requirement. Renting compute works with stock tokens, USDG or credit alone.</li>
              <li>A promise of revenue share, buybacks or returns.</li>
              <li>A controller of funds. The token contract is designed to have no rights over the escrow, router or credit contracts.</li>
            </ul>
            <p>{siteCopy.tokenChannels}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
