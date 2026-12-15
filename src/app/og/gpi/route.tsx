/**
 * Dynamic GPI share card (FR-GPI-06): 1200x630 PNG with the same layout and wording as the in-browser
 * "Download card". Only the numbers from the share link are drawn. Disabled unless NEXT_PUBLIC_GPI_SHARE=true.
 */
import { ImageResponse } from 'next/og';
import { formatHours } from '@equip-gpu/shared';
import { WORDMARK_PATH } from '@/components/brand/logo';
import { parseGpiShare } from '@/lib/gpi-share';
import { publicConfig } from '@/lib/public-config';
import { siteCopy } from '@/lib/site-copy';

export const runtime = 'nodejs';

export function GET(req: Request): Response {
  const s = publicConfig.gpiShare ? parseGpiShare(new URL(req.url).searchParams) : null;
  if (!s) return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
  const w = formatHours(s.w);
  const c = formatHours(s.c);
  const muted = '#B4C5D2';
  const steel = '#9FC5DF';
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: '70px 72px 48px', background: 'linear-gradient(135deg,#010101 0%,#091016 20%,#182835 45%,#2F526E 70%,#467AA2 100%)', color: '#FBFBF9' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <svg width="210" height="41" viewBox="-2 -3.5 140 27">
            <path d={WORDMARK_PATH} fill="none" stroke="#FBFBF9" strokeWidth="1.7" />
          </svg>
          <div style={{ fontSize: 22, color: muted, letterSpacing: 1 }}>GPU Power Index</div>
        </div>
        <div style={{ display: 'flex', marginTop: 70 }}>
          <div style={{ display: 'flex', flexDirection: 'column', width: 568 }}>
            <div style={{ fontSize: 26, fontWeight: 600 }}>Wallet GPI</div>
            <div style={{ fontSize: 132, lineHeight: 1.1, letterSpacing: -4 }}>{w}</div>
            <div style={{ fontSize: 26, color: steel }}>{`${s.g}-hours`}</div>
            <div style={{ fontSize: 21, color: muted, marginTop: 14 }}>Estimated purchasing power</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', width: 488 }}>
            <div style={{ fontSize: 26, fontWeight: 600 }}>Credit GPI</div>
            <div style={{ fontSize: 132, lineHeight: 1.1, letterSpacing: -4, color: steel }}>{c}</div>
            <div style={{ fontSize: 26, color: steel }}>{`${s.g}-hours`}</div>
            <div style={{ fontSize: 21, color: muted, marginTop: 14 }}>Borrowing capacity, which is debt</div>
          </div>
        </div>
        <div style={{ display: 'flex', height: 1, background: 'rgba(159,197,223,.3)', marginTop: 'auto' }} />
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 19, color: muted, marginTop: 22, gap: 8 }}>
          <div>{`Estimate at ${s.g} $${s.p} per hour, demo price. Fees, swap spread, slippage and borrowing costs not included.`}</div>
          <div>{siteCopy.gpiCardFine}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'cache-control': 'public, max-age=86400, immutable' } },
  );
}
