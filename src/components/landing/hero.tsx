/**
 * Hero (landing section 1): the EQUIP Compute Core, heading, CTAs and specs row.
 * Static copy renders on the server; the Core stage is a client island.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { releaseCopy } from '@/lib/release-status';
import { HeroStage } from './hero-stage';

export function Hero(): ReactNode {
  return (
    <section className="hero" id="top" aria-labelledby="hero-h">
      <div className="hero__bg" aria-hidden="true"></div>
      <div className="hero__glow" aria-hidden="true"></div>
      <div className="hero__sweep" aria-hidden="true"></div>
      <div className="hero__grain" aria-hidden="true"></div>
      <div className="wrap hero__in" id="hero-in">
        <HeroStage />
        <div className="hero__body">
          <h1 className="hero__h" id="hero-h">
            Hold AI equity. Run{' '}
            <em>private&nbsp;AI.</em>
          </h1>
          <p className="hero__sub">
            Turn tokenized AI equities into a dedicated GPU for private inference on Robinhood Chain.{' '}
            <strong>Your model, your prompts, your instance.</strong>
          </p>
          <div className="hero__ctas">
            <Link className="btn btn--primary" href="/marketplace">
              Launch a private GPU{' '}
              <span className="arr"><svg aria-hidden="true"><use href="#i-arr"></use></svg></span>
            </Link>
            {' '}
            <a className="btn btn--ghost" href="#gpi">
              Calculate GPI{' '}
              <span className="arr"><svg aria-hidden="true"><use href="#i-down"></use></svg></span>
            </a>
          </div>
        </div>
        <dl className="hero__specs">
          <div>
            <dt>Pay with</dt>
            <dd>AI stock tokens, USDG or credit</dd>
          </div>
          <div>
            <dt>Settlement</dt>
            <dd>USDG escrow, released per hour</dd>
          </div>
          <div>
            <dt>Network</dt>
            <dd>Robinhood Chain, chain ID 4663</dd>
          </div>
          <div>
            <dt>Build status</dt>
            <dd>{releaseCopy.buildStatus}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
