/**
 * GPU Power Index section (landing section 3). Header renders on the server; the calculator is a
 * client island fed with demo reference prices from the catalog service.
 */
import type { ReactNode } from 'react';
import { RevealHeading } from '@/components/motion/reveal-heading';
import type { ReferenceGpu } from '@equip-gpu/shared';
import { GpiCalculator } from './gpi-calculator';

export function GpiSection({ references }: { references: readonly ReferenceGpu[] }): ReactNode {
  return (
    <section className="sec gpi" id="gpi" aria-labelledby="gpi-h">
      <div className="fins" data-fins="" aria-hidden="true">
        <i></i>
        <i></i>
        <i></i>
        <i></i>
        <i></i>
        <i></i>
        <i></i>
        <i></i>
        <i></i>
        <i></i>
        <i></i>
        <i></i>
      </div>
      <div className="wrap">
        <div className="grid sec-top">
          <RevealHeading as="h2" className="h-xl rv" id="gpi-h">How much compute is your portfolio?</RevealHeading>
          <p className="lead">GPI converts a dollar value into hours on a reference GPU. It gives you two numbers that mean different things, so they are never added together.</p>
        </div>
        <GpiCalculator references={references} />
      </div>
    </section>
  );
}
