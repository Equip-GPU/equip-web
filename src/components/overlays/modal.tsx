'use client';
/**
 * Dialog host (port of the prototype `Modal`, DESIGN_SYSTEM.md §6.11): role="dialog",
 * aria-modal, labelled by #modal-title; focus moves to [data-autofocus] or the box; Tab is
 * trapped; Escape closes; focus returns to the opener; page scroll is locked. A dialog can be
 * locked (no close) while a simulated step sequence runs. Below 640px it is a bottom sheet (CSS).
 */
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { IconClose } from '@/components/primitives/icons';

export interface ModalOptions { wide?: boolean; onClose?: () => void }
export interface ModalApi {
  open: (content: ReactNode, opts?: ModalOptions) => void;
  close: () => void;
  lock: (locked: boolean) => void;
  isOpen: () => boolean;
}

const ModalContext = createContext<ModalApi | null>(null);
export function useModal(): ModalApi {
  const m = useContext(ModalContext);
  if (!m) throw new Error('useModal must be used inside <ModalProvider>.');
  return m;
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

export function ModalProvider({ children }: { children: ReactNode }): ReactNode {
  const [state, setState] = useState<{ content: ReactNode; wide: boolean; key: number } | null>(null);
  const [locked, setLocked] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  const onClose = useRef<(() => void) | undefined>(undefined);
  const openRef = useRef(false);
  const lockedRef = useRef(false);
  const seq = useRef(0);

  const open = useCallback((content: ReactNode, opts: ModalOptions = {}) => {
    if (!openRef.current) opener.current = document.activeElement;
    openRef.current = true;
    onClose.current = opts.onClose;
    lockedRef.current = false;
    setLocked(false);
    setState({ content, wide: !!opts.wide, key: ++seq.current });
    document.documentElement.classList.add('lock');
  }, []);

  const close = useCallback(() => {
    if (!openRef.current || lockedRef.current) return;
    openRef.current = false;
    setState(null);
    document.documentElement.classList.remove('lock');
    const cb = onClose.current;
    onClose.current = undefined;
    cb?.();
    const back = opener.current;
    if (back instanceof HTMLElement && document.contains(back)) back.focus({ preventScroll: true });
  }, []);

  const lock = useCallback((v: boolean) => { lockedRef.current = v; setLocked(v); }, []);
  const api = useMemo<ModalApi>(() => ({ open, close, lock, isOpen: () => openRef.current }), [open, close, lock]);

  // Initial focus after each content swap.
  useLayoutEffect(() => {
    if (!state || !box.current) return;
    box.current.scrollTop = 0;
    const f = box.current.querySelector<HTMLElement>('[data-autofocus]');
    (f ?? box.current).focus({ preventScroll: true });
  }, [state]);

  useEffect(() => {
    if (!state) return;
    const onKey = (e: KeyboardEvent): void => {
      const b = box.current;
      if (!b) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      // Skip controls inside hidden subtrees (for example the close button while the dialog is locked).
      const f = Array.from(b.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => !n.closest('[hidden]'));
      const first = f[0];
      const last = f[f.length - 1];
      if (!first || !last) { e.preventDefault(); b.focus(); return; }
      if (e.shiftKey && (document.activeElement === first || document.activeElement === b)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [state, close]);

  return (
    <ModalContext.Provider value={api}>
      {children}
      <div className="modal" id="modal" hidden={!state}>
        <div className="modal__scrim" onClick={close} />
        <div className={`modal__box${state?.wide ? ' modal__box--wide' : ''}`} id="modal-box" ref={box} role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex={-1}>
          <button className="modal__x" type="button" aria-label="Close dialog" onClick={close} hidden={locked}><IconClose /></button>
          <div id="modal-body" key={state?.key}>{state?.content}</div>
        </div>
      </div>
    </ModalContext.Provider>
  );
}
