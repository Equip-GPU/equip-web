/**
 * Private AI (landing section 2, brief 2026-12-30). One scene in two states: the light "ask" panel rises over the
 * pinned hero while prompts stream off the page, then the dark "room" grows out of the GPU tile until it fills the
 * screen and holds the answer. The scene is driven by LandingMotion (`--p` on `.priv__pin`); on small screens, with
 * reduced motion or without script the two states are plain stacked blocks. Styles: styles/narrative.css.
 *
 * Claims are limited to what the provisioning path guarantees: a whole GPU per order, the buyer's own SSH key, and
 * no prompt or output passing through EQUIP.
 */
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { RevealHeading } from '@/components/motion/reveal-heading';
import { Arrow } from '@/components/primitives/icons';

/** Decorative prompt stream: pill widths in em, or one of the three things the copy names. */
const STREAM: ReadonlyArray<ReadonlyArray<number | string>> = [
  [7, 12, 'your code', 5, 16, 9, 4, 13, 'your strategy', 8, 11, 6, 'your contracts', 14, 5, 10, 7, 12],
  [11, 5, 9, 'your contracts', 14, 6, 10, 'your code', 4, 13, 8, 5, 15, 'your strategy', 7, 9, 12, 6],
  [4, 14, 8, 6, 'your strategy', 11, 5, 13, 9, 'your contracts', 6, 12, 4, 10, 'your code', 8, 15, 5],
];

const cell = (n: number): CSSProperties => ({ '--n': n }) as CSSProperties;

function LatticeFigure(): ReactNode {
  return (
    <svg viewBox="0 0 320 180" fill="none" aria-hidden="true">
      <path d="M40 22H22v18M280 22h18v18M40 158H22v-18M280 158h18v-18" stroke="#9FC5DF" />
      {Array.from({ length: 60 }, (_, i) => (
        <rect key={i} className="room__cell" style={cell((i % 10) + Math.floor(i / 10))} x={40 + (i % 10) * 24.4} y={36 + Math.floor(i / 10) * 18.4} width="20" height="14" fill={i % 7 === 3 ? '#FBFBF9' : '#9FC5DF'} />
      ))}
    </svg>
  );
}

function LoopFigure(): ReactNode {
  return (
    <svg viewBox="0 0 320 180" fill="none" aria-hidden="true">
      <rect x="22.5" y="22.5" width="275" height="135" stroke="#9FC5DF" strokeOpacity=".55" />
      <path className="room__flow" d="M58 66H202" stroke="#FBFBF9" strokeWidth="1.4" />
      <path className="room__flow room__flow--back" d="M58 114H202" stroke="#9FC5DF" strokeWidth="1.4" />
      <path d="M194 60l7 6-7 6M66 108l-7 6 7 6" stroke="#FBFBF9" strokeWidth="1.4" />
      <rect x="212.5" y="52.5" width="58" height="75" fill="#091016" stroke="#FBFBF9" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={221 + (i % 3) * 15} y={62 + Math.floor(i / 3) * 15} width="11" height="11" fill="#9FC5DF" fillOpacity={i % 5 === 1 ? 1 : 0.4} />
      ))}
    </svg>
  );
}

function TerminalFigure(): ReactNode {
  return (
    <svg viewBox="0 0 320 180" fill="none" aria-hidden="true">
      <rect x="22.5" y="22.5" width="275" height="135" fill="#010101" fillOpacity=".5" stroke="#9FC5DF" strokeOpacity=".55" />
      <path d="M22 44.5h276" stroke="#9FC5DF" strokeOpacity=".55" />
      <rect x="32" y="30" width="7" height="7" fill="#9FC5DF" /><rect x="43" y="30" width="7" height="7" fill="#9FC5DF" fillOpacity=".4" />
      <g fontFamily="IBM Plex Mono, monospace" fontSize="14">
        <text x="38" y="74" fill="#FBFBF9">$ ssh root@instance</text>
        <text x="38" y="100" fill="#9FC5DF"># model, runtime, logs</text>
        <text x="38" y="126" fill="#FBFBF9">$</text>
      </g>
      <rect className="fig-pulse" x="54" y="114" width="9" height="16" fill="#FBFBF9" />
    </svg>
  );
}

export function PrivateSection(): ReactNode {
  return (
    <section className="priv" id="private" aria-labelledby="private-h">
      <div className="priv__pin">
        <div className="priv__stick">
          <div className="priv__ask light">
            <div className="wrap">
              <RevealHeading as="h2" className="priv__h rv" id="private-h">You hold AI. Why hand over every prompt?</RevealHeading>
              <p className="priv__lead">Every call to a hosted AI API sends your prompt to a server someone else runs: your code, your contracts, your strategy.</p>
            </div>
            <div className="priv__stream" aria-hidden="true">
              {STREAM.map((row, r) => (
                <div key={r} className="priv__row">
                  {row.map((w, i) => (typeof w === 'string'
                    ? <b key={i}>{w}</b>
                    : <i key={i} style={{ width: `${w}em` }} />))}
                </div>
              ))}
            </div>
          </div>
          <div className="priv__room" id="private-room">
            <div className="priv__seed" aria-hidden="true">
              {Array.from({ length: 64 }, (_, i) => <i key={i} className={i % 9 === 4 || i % 13 === 6 ? 'h' : undefined} />)}
            </div>
            <div className="wrap priv__in">
              <p className="priv__answer"><strong>EQUIP gives you another route.</strong>{' '}<span>Rent a dedicated GPU, load an open-weight model, and serve it from an endpoint you control.</span></p>
              <ul className="room">
                <li>
                  <LatticeFigure />
                  <h3>Dedicated GPU</h3>
                  <p>Your rented GPU is assigned to you alone for the full session.</p>
                </li>
                <li>
                  <LoopFigure />
                  <h3>Private inference</h3>
                  <p>Prompts and outputs go to your instance, not to a third-party model API.</p>
                </li>
                <li>
                  <TerminalFigure />
                  <h3>Your stack</h3>
                  <p>Root SSH access. You choose the model, the runtime, and what gets logged.</p>
                </li>
              </ul>
              <div className="priv__foot">
                <p className="fine">Instances run on hardware operated by compute providers. Payments settle on-chain and are public. <a className="ulink" href="#faq">How private is it?</a></p>
                <Link className="btn btn--primary" href="/marketplace">Launch a private GPU <Arrow /></Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
