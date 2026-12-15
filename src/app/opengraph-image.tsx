/**
 * Default social sharing image (FR-SEO-02): 1200x630, signature gradient, the EQUIP mark, stroked wordmark and
 * the tagline. Generated at build time with next/og; no claims beyond the approved copy.
 */
import { ImageResponse } from 'next/og';
import { MARK_GRADIENT, MARK_PATH, MARK_VIEWBOX, WORDMARK_PATH, WORDMARK_VIEWBOX } from '@/components/brand/mark';

export const alt = 'EQUIP: GPU Compute Marketplace for Tokenized AI Equities. AI equity in, GPU power out.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage(): ImageResponse {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: 'linear-gradient(135deg,#010101 0%,#091016 20%,#182835 45%,#2F526E 70%,#467AA2 100%)', color: '#FBFBF9' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          {/* Same EQUIP mark as the header, favicon and app icons (svg-sprite #lg). */}
          <svg width="96" height="96" viewBox={MARK_VIEWBOX}>
            <defs>
              <linearGradient id="a" gradientUnits="userSpaceOnUse" x1={MARK_GRADIENT.x1} y1={MARK_GRADIENT.y1} x2={MARK_GRADIENT.x2} y2={MARK_GRADIENT.y2}>
                {MARK_GRADIENT.stops.map((s) => <stop key={s.offset} offset={s.offset} stopColor={s.color} />)}
              </linearGradient>
            </defs>
            <path d={MARK_PATH} fill="url(#a)" />
          </svg>
          <svg width="420" height="81" viewBox={WORDMARK_VIEWBOX}>
            <path d={WORDMARK_PATH} fill="none" stroke="#FBFBF9" strokeWidth="2.5" />
          </svg>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 68, lineHeight: 1.02, letterSpacing: -2, maxWidth: 900 }}>AI equity in, GPU power out.</div>
          <div style={{ fontSize: 30, color: '#B4C5D2' }}>GPU compute marketplace for tokenized AI equities on Robinhood Chain.</div>
        </div>
      </div>
    ),
    size,
  );
}
