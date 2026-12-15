/**
 * Shared vector assets from the prototype: gradients, patterns, the wordmark path, logo glyph,
 * icons and the five Compute Core plates. Rendered once per page as an inline sprite
 * (no extra requests). Converted from index-v2.html lines 1420-1481.
 */
import type { ReactNode } from 'react';
import { MARK_GRADIENT, MARK_PATH, MARK_VIEWBOX, WORDMARK_PATH, WORDMARK_VIEWBOX } from './mark';

export function SvgSprite(): ReactNode {
  return (
    <svg className="sprite" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="g-metal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#EEF3F6"></stop>
          <stop offset=".5" stopColor="#9DB0BF"></stop>
          <stop offset="1" stopColor="#5B7286"></stop>
        </linearGradient>
        <linearGradient id="g-chrome" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F4F8FA"></stop>
          <stop offset=".28" stopColor="#7F93A4"></stop>
          <stop offset=".5" stopColor="#DCE6EC"></stop>
          <stop offset=".74" stopColor="#4E6477"></stop>
          <stop offset="1" stopColor="#B9C8D3"></stop>
        </linearGradient>
        <linearGradient id="g-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9FC5DF" stopOpacity=".4"></stop>
          <stop offset="1" stopColor="#467AA2" stopOpacity=".12"></stop>
        </linearGradient>
        <linearGradient id="g-sub" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1b2c3a"></stop>
          <stop offset="1" stopColor="#070d12"></stop>
        </linearGradient>
        <linearGradient id="g-foot" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9FC5DF"></stop>
          <stop offset=".45" stopColor="#467AA2"></stop>
          <stop offset="1" stopColor="#182835"></stop>
        </linearGradient>
        <radialGradient id="g-core" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#FBFBF9"></stop>
          <stop offset=".45" stopColor="#9FC5DF" stopOpacity=".7"></stop>
          <stop offset="1" stopColor="#467AA2" stopOpacity="0"></stop>
        </radialGradient>
        <pattern id="p-bga" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="2.2" fill="#9FC5DF" fillOpacity=".24"></circle></pattern>
        <pattern id="p-bump" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="1.1" fill="#E8EEF2" fillOpacity=".3"></circle></pattern>
        <pattern id="p-cell" width="17" height="17" patternUnits="userSpaceOnUse"><rect x="2" y="2" width="13" height="13" fill="#9FC5DF" fillOpacity=".26"></rect></pattern>
        <pattern id="p-brush" width="400" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 1H400" stroke="#fff" strokeOpacity=".2"></path>
          <path d="M0 3.5H400" stroke="#1b2a36" strokeOpacity=".13"></path>
        </pattern>
        <path id="wm-p" d={WORDMARK_PATH}></path>
        <path id="rt" d="M125 150H96V96H150M125 200H70V130M125 250H96V304H150M275 150H304V96H250M275 200H330V270M275 250H304V304H250M150 125V70M200 125V56M250 125V70M150 275V330M200 275V344M250 275V330"></path>
      </defs>
      <symbol id="wm" viewBox={WORDMARK_VIEWBOX}><use href="#wm-p"></use></symbol>
      {/* EQUIP mark (Logo-Equip.png), vectorised with a transparent background (rebrand 2026-12-14; geometry in ./mark). */}
      <symbol id="lg" viewBox={MARK_VIEWBOX}>
        <linearGradient id="lg-a" gradientUnits="userSpaceOnUse" x1={MARK_GRADIENT.x1} y1={MARK_GRADIENT.y1} x2={MARK_GRADIENT.x2} y2={MARK_GRADIENT.y2}>
          {MARK_GRADIENT.stops.map((s) => <stop key={s.offset} offset={s.offset} stopColor={s.color}></stop>)}
        </linearGradient>
        <path d={MARK_PATH} fill="url(#lg-a)"></path>
      </symbol>
      <symbol id="i-arr" viewBox="0 0 16 16"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5"></path></symbol>
      <symbol id="i-down" viewBox="0 0 16 16"><path d="M8 3v10M4 9l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5"></path></symbol>
      <symbol id="i-up" viewBox="0 0 16 16"><path d="M8 13V3M4 7l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.5"></path></symbol>
      <symbol id="pl-sub" viewBox="0 0 400 400">
        <rect x="2" y="2" width="396" height="396" rx="18" fill="url(#g-sub)" stroke="#3D6B8D" strokeWidth="1.5"></rect>
        <rect x="30" y="30" width="340" height="340" fill="url(#p-bga)"></rect>
        <g fill="none" stroke="#8FA2B3" strokeWidth="6" strokeDasharray="11 8" strokeOpacity=".85"><path d="M44 15H356M44 385H356M15 44V356M385 44V356"></path></g>
        <g fill="none" stroke="#9FC5DF" strokeOpacity=".6" strokeWidth="1.3"><path d="M40 40 96 96M360 40 304 96M40 360 96 304M360 360 304 304M200 26V70M26 200H70M200 374V330M374 200H330M120 26V50L142 72M280 26V50L258 72M120 374V350L142 328M280 374V350L258 328M26 120H50L72 142M26 280H50L72 258M374 120H350L328 142M374 280H350L328 258"></path></g>
        <rect x="76" y="76" width="248" height="248" rx="6" fill="#081017" stroke="#9FC5DF" strokeOpacity=".3"></rect>
      </symbol>
      <symbol id="pl-int" viewBox="0 0 400 400">
        <rect x="40" y="40" width="320" height="320" rx="10" fill="url(#g-glass)" stroke="#CFE6F5" strokeOpacity=".9" strokeWidth="1.5"></rect>
        <rect x="58" y="58" width="284" height="284" fill="url(#p-bump)"></rect>
        <use href="#rt" fill="none" stroke="#9FC5DF" strokeOpacity=".5" strokeWidth="1.3"></use>
        <rect x="125" y="125" width="150" height="150" fill="none" stroke="#CFE6F5" strokeOpacity=".5" strokeDasharray="2 5"></rect>
      </symbol>
      <symbol id="pl-int-lit" viewBox="0 0 400 400">
        <use href="#rt" fill="none" stroke="#FBFBF9" strokeOpacity=".95" strokeWidth="1.6"></use>
        <g fill="#FBFBF9"><path d="M146 92h8v8h-8zM66 126h8v8h-8zM146 300h8v8h-8zM246 92h8v8h-8zM326 266h8v8h-8zM246 300h8v8h-8zM146 66h8v8h-8zM196 52h8v8h-8zM246 66h8v8h-8zM146 326h8v8h-8zM196 340h8v8h-8zM246 326h8v8h-8z"></path></g>
      </symbol>
      <symbol id="pl-die" viewBox="0 0 400 400">
        <g fill="url(#g-chrome)" stroke="#E8EEF2" strokeOpacity=".55">
          <rect x="60" y="110" width="48" height="56" rx="3"></rect>
          <rect x="60" y="172" width="48" height="56" rx="3"></rect>
          <rect x="60" y="234" width="48" height="56" rx="3"></rect>
          <rect x="292" y="110" width="48" height="56" rx="3"></rect>
          <rect x="292" y="172" width="48" height="56" rx="3"></rect>
          <rect x="292" y="234" width="48" height="56" rx="3"></rect>
        </g>
        <rect x="125" y="125" width="150" height="150" rx="5" fill="#0f1c26" stroke="#9FC5DF" strokeOpacity=".8" strokeWidth="1.4"></rect>
        <rect x="132" y="132" width="136" height="136" fill="url(#p-cell)"></rect>
        <rect x="150" y="150" width="100" height="100" fill="url(#g-core)"></rect>
        <g fill="#FBFBF9"><path d="M168 168h13v13h-13zM202 168h13v13h-13zM185 185h13v13h-13zM219 185h13v13h-13zM168 202h13v13h-13zM202 202h13v13h-13zM185 219h13v13h-13zM134 134h13v13h-13zM253 151h13v13h-13zM151 253h13v13h-13zM236 236h13v13h-13z"></path></g>
      </symbol>
      <symbol id="pl-ring" viewBox="0 0 400 400">
        <path fillRule="evenodd" d="M48 30H352a18 18 0 0 1 18 18V352a18 18 0 0 1-18 18H48a18 18 0 0 1-18-18V48a18 18 0 0 1 18-18ZM76 66a10 10 0 0 0-10 10V324a10 10 0 0 0 10 10H324a10 10 0 0 0 10-10V76a10 10 0 0 0-10-10Z" fill="url(#g-chrome)" stroke="#F4F8FA" strokeOpacity=".6"></path>
        <rect x="48" y="48" width="304" height="304" rx="12" fill="none" stroke="#14222e" strokeOpacity=".35"></rect>
      </symbol>
      <symbol id="pl-lid" viewBox="0 0 400 400">
        <rect x="65" y="65" width="270" height="270" rx="16" fill="url(#g-metal)" stroke="#F4F8FA" strokeOpacity=".75" strokeWidth="1.5"></rect>
        <rect x="65" y="65" width="270" height="270" rx="16" fill="url(#p-brush)"></rect>
        <rect x="84" y="84" width="232" height="232" rx="6" fill="none" stroke="#14222e" strokeOpacity=".4"></rect>
        <use href="#wm-p" transform="translate(106 112) scale(.86)" fill="none" stroke="#0e1a24" strokeOpacity=".82" strokeWidth="2.7"></use>
        <g fill="none" stroke="#14222e" strokeOpacity=".5">
          <path d="M106 286h92M106 296h60"></path>
        </g>
        {/* EQUIP mark (same path as #lg) engraved in the corner where the prototype had a crosshair (developer request 2026-12-06), same 32-unit box. */}
        <g transform="translate(274 274) scale(.04324) translate(-261.5 -251)" fill="#0e1a24">
          <path d={MARK_PATH} fillOpacity=".66"></path>
        </g>
      </symbol>
    </svg>
  );
}
