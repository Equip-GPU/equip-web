'use client';
/**
 * Masked word reveal for large headings (DESIGN_SYSTEM.md §5.5). Server output is plain text.
 * After mount, only headings that start below the fold are split into words and armed, so a
 * failure can never leave text hidden on screen. The accessible name is preserved with
 * aria-label. `manual` headings are revealed by a `equip:reveal` event (closing scene).
 */
import { Children, cloneElement, isValidElement, useEffect, useRef, useState, type ElementType, type ReactElement, type ReactNode } from 'react';
import { hasMotion } from './env';

interface Props {
  as?: ElementType;
  id: string;
  className: string;
  children: ReactNode;
  manual?: boolean;
  [attr: `data-${string}`]: string | undefined;
}

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return '';
}

function split(node: ReactNode, counter: { i: number }): ReactNode {
  return Children.map(node, (child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      return String(child).split(/(\s+)/).map((part, k) => {
        if (!part) return null;
        if (/^\s+$/.test(part)) return ' ';
        const wi = counter.i++;
        return <span key={`${wi}-${k}`} className="w" aria-hidden="true" style={{ '--wi': wi }}><span>{part}</span></span>;
      });
    }
    if (isValidElement<{ children?: ReactNode }>(child)) {
      return cloneElement(child as ReactElement<{ children?: ReactNode }>, undefined, split(child.props.children, counter));
    }
    return child;
  });
}

export function RevealHeading({ as: Tag = 'h2', id, className, children, manual = false, ...rest }: Props): ReactNode {
  const ref = useRef<HTMLElement>(null);
  const [armed, setArmed] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !hasMotion() || !('IntersectionObserver' in window)) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    setArmed(true);
    if (manual) {
      const onReveal = (): void => setShown(true);
      el.addEventListener('equip:reveal', onReveal);
      return () => el.removeEventListener('equip:reveal', onReveal);
    }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { setShown(true); io.disconnect(); }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, [manual]);

  const cls = `${className}${armed ? ' rv-armed' : ''}${shown ? ' is-in' : ''}`;
  return (
    <Tag ref={ref} id={id} className={cls} aria-label={armed ? textOf(children).replace(/\s+/g, ' ').trim() : undefined} {...rest}>
      {armed ? split(children, { i: 0 }) : children}
    </Tag>
  );
}
