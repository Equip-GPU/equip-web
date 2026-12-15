/**
 * Protocol architecture (landing section 6, deep surface). The board is a client island.
 */
import type { ReactNode } from 'react';
import { Architecture } from './architecture';

export function ArchitectureSection(): ReactNode {
  return (
    <section className="sec sec--deep arch" id="architecture" aria-labelledby="how-h">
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
      <Architecture />
    </section>
  );
}
