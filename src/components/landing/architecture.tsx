'use client';
/**
 * Protocol architecture board (DESIGN_SYSTEM.md §5.5, §7.1 section 6): payment-path tablist with
 * arrow-key navigation, board nodes that light up from the step list, the escrow cells that fill
 * hour by hour (only while visible, unpaused and the tab is shown), and the pinned scene that steps
 * through the three paths as the page scrolls (1100px+ wide and 820px+ tall, motion enabled).
 */
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { PATHS, PATH_ORDER, PATH_TAB_LABEL, type NodeKey, type PathKey } from '@/content/architecture';
import { RevealHeading } from '@/components/motion/reveal-heading';
import { addScene } from '@/components/motion/scenes';
import { clamp, hasMotion, isPaused, setVar } from '@/components/motion/env';
import { siteCopy } from '@/lib/site-copy';

const ESCROW_CELLS = 12;

export function Architecture(): ReactNode {
  const [path, setPath] = useState<PathKey>('stocks');
  const [focus, setFocus] = useState<NodeKey | null>(null);
  const [step, setStep] = useState<number | null>(null);
  const [filled, setFilled] = useState(5);
  const flow = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const prog = useRef<HTMLElement>(null);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const scroll = useRef({ pinned: false, hold: 0, last: 'stocks' as PathKey });
  const P = PATHS[path];

  const set = useCallback((p: PathKey) => { setPath(p); setFocus(null); setStep(null); }, []);

  /** Scrolls the pinned scene to the chosen path so scrolling and tabs stay in sync. */
  const goTo = useCallback((p: PathKey) => {
    const s = scroll.current;
    s.last = p;
    const el = pin.current;
    if (!s.pinned || !el) return;
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const span = Math.max(1, r.height - (vh - 72));
    const y = r.top + window.scrollY - 72 + span * ((PATH_ORDER.indexOf(p) + 0.5) / 3);
    s.hold = Date.now() + 1100;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }, []);

  const choose = useCallback((p: PathKey, scrollTo: boolean) => { set(p); if (scrollTo) goTo(p); }, [set, goTo]);

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number): void => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + PATH_ORDER.length) % PATH_ORDER.length;
    tabs.current[n]?.focus({ preventScroll: true });
    const p = PATH_ORDER[n];
    if (p) choose(p, true);
  };

  const pick = (i: number, node: NodeKey): void => { setStep(i); setFocus(node); };

  const nodeClass = (n: string): string => `bn${focus === n ? ' is-focus' : ''}`;
  const laneClass = (p: PathKey): string => `lane${path === p ? ' is-on' : ''}${path === p && focus === 'lane' ? ' is-focus' : ''}`;

  // Escrow cells fill hour by hour on the figure.
  useEffect(() => {
    if (!hasMotion()) return;
    const id = setInterval(() => {
      if (document.hidden || isPaused() || !flow.current?.classList.contains('is-live')) return;
      setFilled((f) => (f >= ESCROW_CELLS ? 1 : f + 1));
    }, 1100);
    return () => clearInterval(id);
  }, []);

  // Pinned scene: scrolling through it steps stock tokens, USDG, credit.
  useEffect(() => {
    const el = pin.current;
    const st = stick.current;
    if (!el || !st) return;
    const s = scroll.current;
    const check = (): void => { s.pinned = hasMotion() && getComputedStyle(st).position === 'sticky'; };
    check();
    window.addEventListener('resize', check);
    const off = addScene(el, (r, vh) => {
      if (!s.pinned) return;
      const p = clamp((72 - r.top) / Math.max(1, r.height - (vh - 72)), 0, 1);
      const k = PATH_ORDER[Math.min(2, Math.floor(p * 3))] ?? 'stocks';
      setVar(prog.current, '--p', p.toFixed(3));
      if (k !== s.last && Date.now() > s.hold) { s.last = k; set(k); }
    });
    return () => { window.removeEventListener('resize', check); off(); };
  }, [set]);

  return (
    <div className="wrap">
      <div className="arch__pin" ref={pin}><div className="arch__stick" ref={stick}>
          <div className="grid arch__top">
            <RevealHeading as="h2" className="h-xl rv" id="how-h">From stock token to running GPU.</RevealHeading>
            <div className="seg arch__tabs" role="tablist" aria-label="Payment path" id="how-tabs">
              {PATH_ORDER.map((p, i) => (
                <button key={p} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" aria-selected={path === p} data-path={p} id={`how-tab-${p}`} aria-controls="flow" tabIndex={path === p ? 0 : -1} onClick={() => choose(p, true)} onKeyDown={(e) => onTabKey(e, i)}>{PATH_TAB_LABEL[p]}</button>
              ))}
            </div>
            <div className="arch__prog" aria-hidden="true"><i ref={prog}></i></div>
          </div>
          <p className="arch__sum" id="arch-sum"><strong>{P.sum.lead}</strong> {P.sum.text}</p>
          <div className="board" id="flow" ref={flow} role="tabpanel" aria-labelledby={`how-tab-${path}`} data-path={path} data-sc="">
            <div className={nodeClass('wallet')} data-node="wallet">
              <span className="bn__where">On-chain, your custody</span>
              <h3>Your wallet</h3>
              <svg className="bn__fig" viewBox="0 0 240 76" fill="none" aria-hidden="true">
                <g data-fig="tokens" opacity={P.fig === 'tokens' ? 1 : 0.28}>
                  <circle cx="38" cy="38" r="28" stroke="#9FC5DF" strokeOpacity=".5"></circle>
                  <circle cx="38" cy="38" r="20" fill="#203646" stroke="#9FC5DF"></circle>
                  <circle cx="92" cy="38" r="28" stroke="#9FC5DF" strokeOpacity=".3"></circle>
                  <circle cx="92" cy="38" r="20" fill="#182835" stroke="#9FC5DF" strokeOpacity=".6"></circle>
                  <g style={{ fontFamily: 'var(--font-mono)' }} fontSize="9.5" fill="#FBFBF9" textAnchor="middle" letterSpacing=".5">
                    <text x="38" y="41">ANT</text>
                    <text x="92" y="41" fillOpacity=".8">NVDA</text>
                  </g>
                </g>
                <g data-fig="usdg" opacity={P.fig === 'usdg' ? 1 : 0.28}>
                  <rect x="140.5" y="18.5" width="62" height="39" stroke="#9FC5DF" strokeOpacity=".6" fill="#0d1820"></rect>
                  <text x="171.500" y="42" textAnchor="middle" style={{ fontFamily: 'var(--font-mono)' }} fontSize="10" fill="#FBFBF9" letterSpacing=".6">USDG</text>
                </g>
                <path d="M212 38h22M228 32l6 6-6 6" stroke="#9FC5DF" strokeOpacity=".6"></path>
              </svg>
              <p className="bn__cap" data-cap="wallet">{P.caps.wallet}</p>
              <p className="bn__meta">Stock tokens and USDG stay in your wallet until you sign</p>
            </div>
            <div className="bw" aria-hidden="true"><svg viewBox="0 0 56 300" preserveAspectRatio="none">
                <path data-w="stocks" className={path === 'stocks' ? 'is-on' : undefined} d="M0 150C30 150 26 50 56 50"></path>
                <path data-w="usdg" className={path === 'usdg' ? 'is-on' : undefined} d="M0 150H56"></path>
                <path data-w="credit" className={path === 'credit' ? 'is-on' : undefined} d="M0 150C30 150 26 250 56 250"></path>
              </svg></div>
            <div className="lanes">
              <div className={laneClass('stocks')} data-lane="stocks" data-node="lane">
                <svg viewBox="0 0 26 26" fill="none" aria-hidden="true"><path d="M4 9h16M16 5l4 4-4 4M22 17H6M10 13l-4 4 4 4" stroke="currentColor" strokeWidth="1.3"></path></svg>
                <span>
                  <b>PayRouter</b>
                  Pulls the token, swaps it to USDG on a whitelisted DEX route, returns any change
                </span>
              </div>
              <div className={laneClass('usdg')} data-lane="usdg" data-node="lane">
                <svg viewBox="0 0 26 26" fill="none" aria-hidden="true"><path d="M4 13h18M17 8l5 5-5 5" stroke="currentColor" strokeWidth="1.3"></path></svg>
                <span>
                  <b>Direct transfer</b>
                  USDG moves straight to escrow with no conversion
                </span>
              </div>
              <div className={laneClass('credit')} data-lane="credit" data-node="lane">
                <svg viewBox="0 0 26 26" fill="none" aria-hidden="true">
                  <rect x="5" y="12" width="16" height="10" stroke="currentColor" strokeWidth="1.3"></rect>
                  <path d="M8.500 12V9a4.500 4.500 0 0 1 9 0v3" stroke="currentColor" strokeWidth="1.3"></path>
                </svg>
                <span>
                  <b>CreditAdapter</b>
                  Borrows USDG for you against collateral held at a lending protocol
                  <small>External lender, not EQUIP</small>
                </span>
              </div>
            </div>
            <div className="bw" aria-hidden="true"><svg viewBox="0 0 56 300" preserveAspectRatio="none">
                <path data-w="stocks" className={path === 'stocks' ? 'is-on' : undefined} d="M0 50C30 50 26 150 56 150"></path>
                <path data-w="usdg" className={path === 'usdg' ? 'is-on' : undefined} d="M0 150H56"></path>
                <path data-w="credit" className={path === 'credit' ? 'is-on' : undefined} d="M0 250C30 250 26 150 56 150"></path>
              </svg></div>
            <div className={nodeClass('escrow')} data-node="escrow">
              <span className="bn__where">On-chain, EQUIP contract</span>
              <h3>GpuEscrow</h3>
              <svg className="bn__fig" viewBox="0 0 240 76" fill="none" aria-hidden="true" id="fig-escrow">
                <rect x=".5" y="10.500" width="239" height="46" stroke="#9FC5DF" strokeOpacity=".6"></rect>
                <g id="fig-escrow-cells">
                  {Array.from({ length: ESCROW_CELLS }, (_, i) => (
                    <rect key={i} className="fig-cell" x={(6 + i * 19.1).toFixed(1)} y="16" width="15.6" height="35" fill={i < filled ? '#FBFBF9' : '#9FC5DF'} fillOpacity={i < filled ? '1' : '.14'} />
                  ))}
                </g>
                <g style={{ fontFamily: 'var(--font-mono)' }} fontSize="9" fill="#8398AA" letterSpacing=".4">
                  <text x="0" y="72">Released per hour</text>
                  <text x="240" y="72" textAnchor="end">Refundable</text>
                </g>
              </svg>
              <p className="bn__cap" data-cap="escrow">{P.caps.escrow}</p>
              <p className="bn__meta">Order, hourly release, refund, dispute</p>
            </div>
            <div className="bw bw--line bw--bound" aria-hidden="true">
              <i></i>
              <span className="bw__b">On-chain | Off-chain</span>
            </div>
            <div className="bn bn--off">
              <div className={nodeClass('prov')} data-node="prov">
                <span className="bn__where bn__where--off">Off-chain, EQUIP backend</span>
                <h3>Provisioner</h3>
                <p className="bn__cap">Sees the order event, starts the instance with the provider and confirms the start on-chain.</p>
              </div>
              <div className={nodeClass('gpu')} data-node="gpu">
                <span className="bn__where bn__where--off">Off-chain, GPU provider</span>
                <h3>GPU instance</h3>
                <svg className="bn__fig" viewBox="0 0 240 76" fill="none" aria-hidden="true" style={{ height: "56px", margin: "12px 0 10px" }}>
                  <g stroke="#9FC5DF" strokeOpacity=".45"><path d="M70 6v64M86 6v64M102 6v64M118 6v64M134 6v64M150 6v64M166 6v64M56 20h128M56 38h128M56 56h128"></path></g>
                  <rect x="78" y="12" width="84" height="52" fill="#182835" stroke="#FBFBF9"></rect>
                  <rect className="fig-pulse" x="98" y="24" width="44" height="28" fill="#9FC5DF"></rect>
                </svg>
                <p className="bn__cap" data-cap="gpu">{P.caps.gpu}</p>
              </div>
            </div>
          </div>
        </div></div>
      <div className="grid arch__below">
        <div className="arch__steps">
          <h3 id="how-steps-h">Step by step: {P.label}</h3>
          <ol className="steps" id="how-steps">
              {P.steps.map(([text, node], i) => (
                <li key={`${path}-${i}`}><button type="button" data-n={node} aria-current={step === i ? 'step' : undefined} onClick={() => pick(i, node)} onMouseOver={() => pick(i, node)} onFocus={() => pick(i, node)}><span>{text}</span></button></li>
              ))}
            </ol>
        </div>
        <div className="arch__princ">
          <h3>Design principles</h3>
          <ul>
            <li>EQUIP contracts are designed never to hold stock tokens for longer than a single transaction.</li>
            <li>Every price is quoted in USD and settled in USDG. Stock tokens are a means of payment or collateral only.</li>
            <li>Credit is the responsibility of the lending protocol, not EQUIP.</li>
            <li>The one critical off-chain component is the provisioner: idempotent, and auditable through its logs.</li>
          </ul>
          <p className="fine" style={{ marginTop: "18px" }}>{siteCopy.architectureFine}</p>
        </div>
      </div>
    </div>
  );
}
