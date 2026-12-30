/**
 * Value proposition (landing section 4). Static copy from the approved HTML; the three steps fan out of one deck as
 * the section scrolls (`--p` on `.fan`, styles/narrative.css).
 */
import type { ReactNode } from 'react';
import { RevealHeading } from '@/components/motion/reveal-heading';

export function ValueSection(): ReactNode {
  return (
    <section className="sec sec--light value before-fins" id="value" aria-labelledby="value-h"><div className="wrap">
        <RevealHeading as="h2" className="value__h rv" id="value-h" data-sc="">
          <span className="l1">AI equity in,</span>{' '}
          <span className="l2">GPU power out.</span>
        </RevealHeading>
        <div className="grid value__g">
          <p className="value__lead">
            EQUIP is a GPU marketplace that accepts{' '}
            <em>tokenized AI equities</em>
            {' '}as payment and as collateral. Hold AI stock tokens, receive GPU compute, in one application.
          </p>
          <aside className="value__prob cut" aria-labelledby="prob-h" data-sc="">
            <h3 id="prob-h">Compute and AI equity live in two separate worlds.</h3>
            <ul>
              <li>Holders of AI stock tokens who need compute have to sell first, then buy GPU time with the proceeds. The position is gone.</li>
              <li>Existing GPU marketplaces take their own native tokens or stablecoins. None accept stock tokens as payment or collateral.</li>
              <li>Lending against stock tokens returns stablecoins only. Users are left to stitch borrowing and compute together themselves.</li>
            </ul>
          </aside>
          <ol className="path3 fan" data-fan="">
            <li>
              <svg viewBox="0 0 92 92" fill="none" aria-hidden="true">
                <ellipse cx="46" cy="64" rx="34" ry="12" fill="#C9D6DF" stroke="#091016"></ellipse>
                <ellipse cx="46" cy="48" rx="34" ry="12" fill="#DCE5EB" stroke="#091016"></ellipse>
                <ellipse cx="46" cy="32" rx="34" ry="12" fill="#091016"></ellipse>
                <path d="M33 32h26M46 26v12" stroke="#E8EEF2" strokeWidth="1.4"></path>
              </svg>
              <span className="tag">Hold</span>
              <h3>AI stock tokens</h3>
              <p>Tokenized AI equities already sitting in your wallet on Robinhood Chain.</p>
            </li>
            <li>
              <svg viewBox="0 0 92 92" fill="none" aria-hidden="true">
                <path d="M4 46h22M26 46c14 0 12-22 28-22h10M26 46c14 0 12 22 28 22h10" stroke="currentColor" strokeWidth="1.4"></path>
                <path d="M58 18l6 6-6 6M58 62l6 6-6 6" stroke="currentColor" strokeWidth="1.4"></path>
                <rect x="68" y="14" width="20" height="20" fill="currentColor"></rect>
                <rect x="68.5" y="58.5" width="19" height="19" stroke="currentColor"></rect>
                <path d="M73 68v-4a5 5 0 0 1 10 0v4" stroke="currentColor" strokeWidth="1.2"></path>
                <circle cx="4" cy="46" r="3" fill="currentColor"></circle>
              </svg>
              <span className="tag">Swap or pledge</span>
              <h3>USDG</h3>
              <p>Swap tokens to USDG in a single transaction, or borrow USDG against them through an external lending protocol.</p>
            </li>
            <li>
              <svg viewBox="0 0 92 92" fill="none" aria-hidden="true">
                <rect x="6.5" y="6.5" width="79" height="79" stroke="currentColor"></rect>
                <g fill="currentColor">
                  <rect x="14" y="14" width="13" height="13"></rect>
                  <rect x="31" y="14" width="13" height="13"></rect>
                  <rect x="48" y="14" width="13" height="13"></rect>
                  <rect x="65" y="14" width="13" height="13"></rect>
                  <rect x="14" y="31" width="13" height="13"></rect>
                  <rect x="31" y="31" width="13" height="13"></rect>
                </g>
                <g fill="currentColor" fillOpacity=".28">
                  <rect x="48" y="31" width="13" height="13"></rect>
                  <rect x="65" y="31" width="13" height="13"></rect>
                  <rect x="14" y="48" width="13" height="13"></rect>
                  <rect x="31" y="48" width="13" height="13"></rect>
                  <rect x="48" y="48" width="13" height="13"></rect>
                  <rect x="65" y="48" width="13" height="13"></rect>
                  <rect x="14" y="65" width="13" height="13"></rect>
                  <rect x="31" y="65" width="13" height="13"></rect>
                  <rect x="48" y="65" width="13" height="13"></rect>
                  <rect x="65" y="65" width="13" height="13"></rect>
                </g>
              </svg>
              <span className="tag">Compute</span>
              <h3>GPU-hours</h3>
              <p>USDG is held in escrow and released to the provider hour by hour while your instance runs.</p>
            </li>
          </ol>
          <div className="isnt">
            <div>
              <h3>EQUIP is</h3>
              <ul>
                <li>A marketplace for real GPU instances from curated providers</li>
                <li>A payment and escrow layer settled in USDG</li>
                <li>An interface to credit supplied by external lending protocols</li>
                <li>A single number for your compute capacity: the GPU Power Index</li>
              </ul>
            </div>
            <div className="not">
              <h3>EQUIP is not</h3>
              <ul>
                <li>A memecoin or a token launchpad</li>
                <li>A lending pool. Credit comes from other protocols</li>
                <li>An issuer of stock tokens or synthetic equities</li>
                <li>An owner or operator of data centres</li>
              </ul>
            </div>
          </div>
          <p className="value__note">Stock tokens are issued by a third party, not by EQUIP, and do not confer ownership of the underlying shares. EQUIP is not affiliated with the companies those tokens reference.</p>
        </div>
      </div></section>
  );
}
