/**
 * EQUIP brand geometry, single source for the header glyph (svg-sprite `#lg`), the corner engraving,
 * the social image and the generated app icons.
 *
 * Mark: Logo-Equip.png (1254 x 1254) traced to one path in the source pixel space, transparent
 * background, hairline edge artefacts removed (rebrand, 2026-12-14).
 *
 * Wordmark: drawn from stroked paths, never from a typeface (DESIGN_SYSTEM.md §1.2). Both variants
 * use the existing wordmark box (0..136 x 0..20 inside viewBox `-2 -3.5 140 27`), so every container,
 * the intro loader and the shared-element handoff keep their size. The angular variant is wired as
 * the interim default; the curved variant waits for the Head Dev's choice
 * (docs/rebrand/wordmark-mockups.html).
 */

export const MARK_VIEWBOX = '261.5 251 740 740';

export const MARK_PATH =
  'M714.5 254.6C712.9 254.8 706.6 255.5 700.5 256.1C577.8 268.3 446.9 354.4 395.7 456.5C370.4 507.2 361.6 559.3 373.9 585.6C386.1 611.6 425.5 620.8 489.9 612.4C617.2 596 767 522.3 864 428.3C929.9 364.6 934.7 323.9 880.5 290.2C851.7 272.3 804.8 258.5 761.6 255C749.7 254.1 721.4 253.8 714.5 254.6Z' +
  'M888.5 413.2C834.3 496.5 697.6 584.4 556.1 627.1C427.1 666.1 328.4 670.4 297.3 638.3C293.7 634.6 292.4 634 289 634C285.1 634 285 634.1 285 637.6C285 649.1 297.8 684.8 310.7 709C337.7 759.7 364.1 776.7 448.5 797.7C497.5 809.9 553.1 818 608 821.1C631.3 822.4 710.7 821.7 734 820.1C843.4 812.1 902.9 796.3 937.9 765.7C945 759.5 953.5 743.3 960.9 721.8C997.8 614 975.4 497.4 901.1 411.2C897.6 407.2 891.9 408.1 888.5 413.2Z' +
  'M876.5 803.4C805.8 830.6 734.8 845.6 641.5 853.2C620 854.9 530.3 854.9 508 853.2C417.2 846.2 348.4 829.6 312.2 806.1C307.5 803 304.9 802 302 802L298 802L298 806.2C298 817.4 328.7 859.8 358 889C432.3 963.4 530.7 998 635 986.4C739.2 974.8 830.1 915.8 887.4 822.6C895.1 810.1 896 808.1 896 803.8L896 799L891.8 799.1C889.3 799.1 882.9 800.9 876.5 803.4Z';

/** Diagonal fill sampled from the source artwork, in the mark's user space (userSpaceOnUse). */
export const MARK_GRADIENT = {
  x1: 330,
  y1: 300,
  x2: 960,
  y2: 920,
  stops: [
    { offset: 0, color: '#F6FAFF' },
    { offset: 0.55, color: '#D3E6FC' },
    { offset: 1, color: '#A3CBF6' },
  ],
} as const;

/** Wordmark viewBox shared by the nav, footer, loader and social image. */
export const WORDMARK_VIEWBOX = '-2 -3.5 140 27';

/** EQUIP, straight strokes only (same construction as the previous wordmark: E has no spine). */
export const WORDMARK_ANGULAR =
  'M0 0H18M0 10H16M0 20H18M31.5 0H55.5V20H31.5ZM48 13 57.5 22.5M69 0V20H91V0M104.5 0V20M118 20V0H136V10H118';

/** EQUIP with rounded Q, U and P. Pending Head Dev choice. */
export const WORDMARK_CURVED =
  'M0 0H18M0 10H16M0 20H18M41.5 0H45.5A10 10 0 0 1 45.5 20H41.5A10 10 0 0 1 41.5 0ZM48 13 57.5 22.5M69 0V9A11 11 0 0 0 91 9V0M104.5 0V20M118 20V0H131A5 5 0 0 1 131 10H118';

/** The wordmark in use. Switch to WORDMARK_CURVED here if the Head Dev picks the curved variant. */
export const WORDMARK_PATH = WORDMARK_ANGULAR;
