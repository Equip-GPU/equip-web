'use client';
/**
 * Accordion (`.acc`, DESIGN_SYSTEM.md §5.6): h3 > button with aria-expanded/aria-controls,
 * panels as labelled regions; grid-row transition handled by CSS (`.acc__panel.is-open`).
 */
import { useState, type ReactNode } from 'react';

export interface AccordionItem { q: string; a: readonly string[] }

export function Accordion({ id, items, idPrefix }: { id: string; items: readonly AccordionItem[]; idPrefix: string }): ReactNode {
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  const toggle = (i: number): void => setOpen((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  return (
    <div className="acc" id={id}>
      {items.map((it, i) => {
        const k = i + 1;
        const isOpen = open.has(i);
        return (
          <div className="acc__item" key={k}>
            <h3>
              <button className="acc__btn" type="button" aria-expanded={isOpen} aria-controls={`${idPrefix}-p${k}`} id={`${idPrefix}-b${k}`} onClick={() => toggle(i)}>
                <span className="q">{it.q}</span>
                <span className="pm" aria-hidden="true"></span>
              </button>
            </h3>
            <div className={`acc__panel${isOpen ? ' is-open' : ''}`} id={`${idPrefix}-p${k}`} role="region" aria-labelledby={`${idPrefix}-b${k}`}>
              <div>{it.a.map((p, j) => <p key={j}>{p}</p>)}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
