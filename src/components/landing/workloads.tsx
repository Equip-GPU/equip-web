/**
 * Workloads (landing section 3, use cases; order and copy from brief 2026-12-30). Procedural plates are generated
 * on the server at build time (DESIGN_SYSTEM.md §8.2). On large screens the section pins and the cards travel sideways as the page scrolls
 * (LandingMotion, styles/narrative.css); otherwise they stay in the original staggered grid.
 */
import type { ReactNode } from 'react';
import { RevealHeading } from '@/components/motion/reveal-heading';
import { ProceduralPlate } from './procedural-plate';

export function Workloads(): ReactNode {
  return (
    <section className="sec work" id="workloads" aria-labelledby="work-h"><div className="work__pin"><div className="work__stick"><div className="wrap work__track">
        <div className="grid sec-top work__intro">
          <RevealHeading as="h2" className="h-xl rv" id="work-h">Private AI for work that shouldn&rsquo;t leave the room.</RevealHeading>
          <p className="lead">Live today: instance rental. You get a machine, you run your job, you stop it. What comes later is marked as planned, and none of it is presented as live.</p>
        </div>
        <div className="grid work__g">
          <article className="wl wl--a">
            <figure className="plate plate--a" data-sc="">
              <ProceduralPlate name="stream" viewBox="0 0 640 520" />
              <figcaption className="plate__cap">Token stream</figcaption>
            </figure>
            <div className="wl__body">
              <h3>Private inference</h3>
              <p>Serve an open-weight model from an instance you manage yourself. Ask questions of internal documents or code without a third-party model API.</p>
              <p className="wl__spec">Available: 24 GB GPUs such as L4 and RTX PRO 4000</p>
              <p className="wl__status">
                Live: self-hosted on an instance
                <span>Planned: inference API</span>
              </p>
            </div>
          </article>
          <article className="wl wl--b">
            <figure className="plate plate--b" data-sc="">
              <ProceduralPlate name="agents" viewBox="0 0 960 440" />
              <figcaption className="plate__cap">Agent loop</figcaption>
            </figure>
            <div className="wl__body">
              <h3>Private AI agents</h3>
              <p>Build and run agents next to your own model, on a GPU you control.</p>
              <p className="wl__spec">Available: from 16 GB, iterative</p>
              <p className="wl__status">
                Live: instance rental
                <span>Planned: agent-managed compute</span>
              </p>
            </div>
          </article>
          <article className="wl wl--c">
            <figure className="plate plate--c" data-sc="">
              <ProceduralPlate name="matrix" viewBox="0 0 640 520" />
              <figcaption className="plate__cap">Weight delta</figcaption>
            </figure>
            <div className="wl__body">
              <h3>Private fine-tuning</h3>
              <p>Adapt an open model to your data on one high-memory GPU.</p>
              <p className="wl__spec">Available: 32 to 48 GB GPUs, billed per hour</p>
              <p className="wl__status">Live: instance rental</p>
            </div>
          </article>
          <article className="wl wl--d">
            <figure className="plate plate--d" data-sc="">
              <ProceduralPlate name="hall" viewBox="0 0 800 640" />
              <figcaption className="plate__cap">Training hall</figcaption>
            </figure>
            <div className="wl__body">
              <h3>AI model training</h3>
              <p>Training runs that fit on one GPU, for hours or days. Rent by the hour, stop when the run ends, and the unused hours of your escrow are refunded.</p>
              <p className="wl__spec">Available: 48 GB GPUs such as A40 and RTX A6000, one GPU per order</p>
              <p className="wl__status">Live: instance rental</p>
            </div>
          </article>
        </div>
      </div>
      <div className="wrap work__prog" aria-hidden="true"><i></i></div>
      </div></div></section>
  );
}
