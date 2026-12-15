/** Documentation layout (`.docs`): table of contents plus article, as in the prototype docs view. */
import type { ReactNode } from 'react';
import { DocsToc } from './docs-toc';

export function DocsLayout({ children }: { children: ReactNode }): ReactNode {
  return (
    <section className="view" id="v-docs" aria-labelledby="view-title">
      <div className="docs">
        <DocsToc />
        <article>{children}</article>
      </div>
    </section>
  );
}
