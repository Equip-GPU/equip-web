/**
 * Closing CTA (landing section 12). The closed Compute Core opens as the FAQ panel lifts away;
 * the scene is driven by LandingMotion.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { RevealHeading } from '@/components/motion/reveal-heading';
import { siteCopy } from '@/lib/site-copy';

export function ClosingCta(): ReactNode {
  return (
    <section className="cta" id="start" aria-labelledby="cta-h">
      <div className="cta__arc" aria-hidden="true"></div>
      <div className="grain" aria-hidden="true"></div>
      <div className="wrap cta__in">
        <div className="cta__copy">
          <RevealHeading as="h2" className="cta__h rv" id="cta-h" manual>
            The AI you hold can run your private AI{' '}
            <em>today.</em>
          </RevealHeading>
          <div className="cta__row">
            <p>{siteCopy.closingCta}</p>
            <div className="cta__btns">
              <Link className="btn btn--primary" href="/marketplace">
                Explore Compute{' '}
                <span className="arr"><svg aria-hidden="true"><use href="#i-arr"></use></svg></span>
              </Link>
              {' '}
              <a className="btn btn--ink" href="#gpi">
                Calculate GPI{' '}
                <span className="arr"><svg aria-hidden="true"><use href="#i-up"></use></svg></span>
              </a>
            </div>
          </div>
        </div>
        <div className="cta__stage" aria-hidden="true"><div className="core" id="cta-core">
            <i className="pl pe" style={{ '--z': "-186", '--c': "#04080b" }}></i>
            <i className="pl pe" style={{ '--z': "-178", '--c': "#12202b" }}></i>
            <svg className="pl" style={{ '--z': "-170" }}><use href="#pl-sub"></use></svg>
            <svg className="pl" style={{ '--z': "-62" }}><use href="#pl-int"></use></svg>
            <svg className="pl" style={{ '--z': "-61" }}><use href="#pl-int-lit"></use></svg>
            <svg className="pl" style={{ '--z': "36" }}><use href="#pl-die"></use></svg>
            <svg className="pl" style={{ '--z': "112" }}><use href="#pl-ring"></use></svg>
            <i className="pl pe" style={{ '--z': "208", '--s': ".675", '--c': "#465c70", '--r': "6%" }}></i>
            <i className="pl pe" style={{ '--z': "215", '--s': ".675", '--c': "#61788c", '--r': "6%" }}></i>
            <svg className="pl" style={{ '--z': "222" }}><use href="#pl-lid"></use></svg>
          </div></div>
      </div>
    </section>
  );
}
