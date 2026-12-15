/**
 * Workloads (landing section 8). Procedural plates are generated on the server at build time
 * (DESIGN_SYSTEM.md §8.2); only their parallax drift runs on the client.
 */
import type { ReactNode } from 'react';
import { RevealHeading } from '@/components/motion/reveal-heading';
import { ProceduralPlate } from './procedural-plate';

export function Workloads(): ReactNode {
  return (
    <section className="sec sec--light work" id="workloads" aria-labelledby="work-h"><div className="wrap">
        <div className="grid sec-top">
          <RevealHeading as="h2" className="h-xl rv" id="work-h">Compute for the work, not the narrative.</RevealHeading>
          <p className="lead">Live today: instance rental. You get a machine, you run your job, you stop it. What comes later is marked as planned, and none of it is presented as live.</p>
        </div>
        <div className="grid work__g">
          <article className="wl wl--a">
            <figure className="plate plate--a" data-sc="">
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
          <article className="wl wl--b">
            <figure className="plate plate--b" data-sc="">
              <ProceduralPlate name="matrix" viewBox="0 0 640 520" />
              <figcaption className="plate__cap">Weight delta</figcaption>
            </figure>
            <div className="wl__body">
              <h3>Fine-tuning</h3>
              <p>Adapt an open model to your own data on one high-memory GPU. Short, bounded jobs are a natural fit for paying straight from a stock position.</p>
              <p className="wl__spec">Available: 32 to 48 GB GPUs, billed per hour</p>
              <p className="wl__status">Live: instance rental</p>
            </div>
          </article>
          <article className="wl wl--c">
            <figure className="plate plate--c" data-sc="">
              <ProceduralPlate name="stream" viewBox="0 0 640 520" />
              <figcaption className="plate__cap">Token stream</figcaption>
            </figure>
            <div className="wl__body">
              <h3>LLM inference</h3>
              <p>Serve a model from an instance you rent and manage yourself. A pay-per-request inference API is planned; today you run the model yourself.</p>
              <p className="wl__spec">Available: 24 GB GPUs such as L4 and RTX PRO 4000</p>
              <p className="wl__status">
                Live: self-hosted on an instance
                <span>Planned: inference API</span>
              </p>
            </div>
          </article>
          <article className="wl wl--d">
            <figure className="plate plate--d" data-sc="">
              <ProceduralPlate name="agents" viewBox="0 0 960 440" />
              <figcaption className="plate__cap">Agent loop</figcaption>
            </figure>
            <div className="wl__body">
              <h3>AI agent development</h3>
              <p>Build and evaluate agents on rented GPUs. Agents that rent and pay for their own compute automatically belong to a later phase.</p>
              <p className="wl__spec">Available: from 16 GB, iterative</p>
              <p className="wl__status">
                Live: instance rental
                <span>Planned: agent-managed compute</span>
              </p>
            </div>
          </article>
        </div>
      </div></section>
  );
}
