/**
 * Server-rendered procedural plate. The markup comes from our own deterministic generator
 * (`lib/plates.ts`), never from user input, so injecting it as SVG children is safe.
 */
import type { ReactNode } from 'react';
import { PLATES, type PlateName } from '@/lib/plates';

export function ProceduralPlate({ name, viewBox }: { name: PlateName; viewBox: string }): ReactNode {
  return (
    <svg
      data-plate={name}
      data-parallax=""
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: PLATES[name]() }}
    />
  );
}
