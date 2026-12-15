/**
 * Payment methods (landing section 4). Header on the server; the three interactive panels are a
 * client island (PaymentsBento).
 */
import type { ReactNode } from 'react';
import { RevealHeading } from '@/components/motion/reveal-heading';
import { PaymentsBento } from './payments-bento';

export function PaymentsSection(): ReactNode {
  return (
    <section className="sec unlock" id="payments" aria-labelledby="unlock-h"><div className="wrap">
        <div className="grid sec-top">
          <RevealHeading as="h2" className="h-xl rv" id="unlock-h">Three ways to turn value into compute.</RevealHeading>
          <p className="lead">Every path ends in the same place: USDG held in escrow for your instance. What differs is what happens to your assets on the way there.</p>
        </div>
        <PaymentsBento />
  
      </div></section>
  );
}
