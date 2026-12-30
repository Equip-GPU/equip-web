/**
 * Procedural workload plates (port of the prototype `PLATES`, index-v2.html L3107-L3179).
 * Output is deterministic (seeded mulberry32-style PRNG), so the SVG markup is generated once on
 * the server at build time and shipped as static markup (DESIGN_SYSTEM.md §8.2).
 * The code is kept close to the prototype on purpose so the drawings stay identical.
 */
/* eslint-disable prefer-const */

function rng(seed: number): () => number {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export type PlateName = 'hall' | 'matrix' | 'stream' | 'agents';

export const PLATES: Record<PlateName, () => string> = {
  hall: (): string => {
    let o = '<defs><linearGradient id="ph-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#010101"/><stop offset=".5" stop-color="#132230"/><stop offset="1" stop-color="#05090d"/></linearGradient><radialGradient id="ph-gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9FC5DF" stop-opacity=".95"/><stop offset=".25" stop-color="#467AA2" stop-opacity=".55"/><stop offset="1" stop-color="#467AA2" stop-opacity="0"/></radialGradient></defs>';
    o += '<rect width="800" height="640" fill="url(#ph-bg)"/><ellipse cx="400" cy="318" rx="330" ry="250" fill="url(#ph-gl)"/>';
    let vx = 400, vy = 318;
    function wall(sign: number): string {
      const r = rng(7); // same seed per wall, so the rack lights mirror each other around the door
      let nearX = sign < 0 ? -60 : 860, farX = vx + sign * 46, s = '';
      const us: number[] = []; for (let i = 0; i <= 9; i++) us.push(1 - Math.pow(0.7, i)); us.push(1);
      const X = (u: number): number => nearX + (farX - nearX) * u, T = (u: number): number => -20 + (vy - 34 + 20) * u, B = (u: number): number => 660 + (vy + 34 - 660) * u;
      for (let k = 0; k < us.length - 1; k++) {
        let a = us[k]!, b = us[k + 1]!, op = 0.16 + 0.5 * a;
        s += '<path d="M' + X(a).toFixed(1) + ' ' + T(a).toFixed(1) + 'L' + X(b).toFixed(1) + ' ' + T(b).toFixed(1) + 'L' + X(b).toFixed(1) + ' ' + B(b).toFixed(1) + 'L' + X(a).toFixed(1) + ' ' + B(a).toFixed(1) + 'Z" fill="#0b141c" fill-opacity="' + (0.92 - a * 0.5).toFixed(2) + '" stroke="#9FC5DF" stroke-opacity="' + op.toFixed(2) + '" stroke-width="1"/>';
        let rows = 14;
        for (let j = 1; j < rows; j++) {
          let f = j / rows, ya = T(a) + (B(a) - T(a)) * f, yb = T(b) + (B(b) - T(b)) * f;
          s += '<path d="M' + X(a).toFixed(1) + ' ' + ya.toFixed(1) + 'L' + X(b).toFixed(1) + ' ' + yb.toFixed(1) + '" stroke="#9FC5DF" stroke-opacity="' + (op * 0.42).toFixed(2) + '" stroke-width=".7"/>';
          if (r() > 0.45) { let u = a + (b - a) * (0.2 + r() * 0.6), yy = T(u) + (B(u) - T(u)) * (f - 0.5 / rows); s += '<circle cx="' + X(u).toFixed(1) + '" cy="' + yy.toFixed(1) + '" r="' + (2.4 * (1 - a) + 0.6).toFixed(1) + '" fill="' + (r() > 0.8 ? '#FBFBF9' : '#9FC5DF') + '" fill-opacity="' + (0.5 + r() * 0.5).toFixed(2) + '"/>'; }
        }
      }
      return s;
    }
    o += wall(-1) + wall(1);
    for (let i = -6; i <= 6; i++) o += '<path d="M' + vx + ' ' + (vy + 34) + 'L' + (vx + i * 150) + ' 660" stroke="#9FC5DF" stroke-opacity=".2"/>';
    for (let k = 1; k < 8; k++) { let u = 1 - Math.pow(0.66, k), y = 660 + (vy + 34 - 660) * u, hw = 460 * (1 - u) + 46 * u; o += '<path d="M' + (vx - hw) + ' ' + y.toFixed(1) + 'H' + (vx + hw) + '" stroke="#9FC5DF" stroke-opacity="' + (0.1 + u * 0.25).toFixed(2) + '"/>'; }
    for (let c = -2; c <= 2; c++) o += '<path d="M' + vx + ' ' + (vy - 34) + 'L' + (vx + c * 210) + ' -20" stroke="#FBFBF9" stroke-opacity="' + (c === 0 ? 0.55 : 0.16) + '" stroke-width="' + (c === 0 ? 2 : 1) + '"/>';
    o += '<rect x="' + (vx - 20) + '" y="' + (vy - 34) + '" width="40" height="68" fill="#FBFBF9" fill-opacity=".9"/>';
    return o;
  },
  matrix: (): string => {
    let r = rng(21), o = '<defs><linearGradient id="pm-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#091016"/><stop offset=".6" stop-color="#182835"/><stop offset="1" stop-color="#2F526E"/></linearGradient></defs><rect width="640" height="520" fill="url(#pm-bg)"/>';
    let cols = 22, rows = 17, cs = 20, gap = 5, ox = 48, oy = 44, bc = [13, 14], br = [5, 6];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let inC = bc.indexOf(x) > -1, inR = br.indexOf(y) > -1, op = inC && inR ? 1 : inC || inR ? 0.55 + r() * 0.4 : 0.05 + Math.pow(r(), 2.2) * 0.42;
      o += '<rect x="' + (ox + x * (cs + gap)) + '" y="' + (oy + y * (cs + gap)) + '" width="' + cs + '" height="' + cs + '" fill="' + (inC || inR ? '#FBFBF9' : '#9FC5DF') + '" fill-opacity="' + op.toFixed(2) + '"/>';
    }
    let bx = ox + bc[0]! * (cs + gap) - 5, by = oy + br[0]! * (cs + gap) - 5;
    o += '<rect x="' + bx + '" y="' + (oy - 8) + '" width="' + (2 * (cs + gap) + 5) + '" height="' + (rows * (cs + gap) + 11) + '" stroke="#FBFBF9" stroke-opacity=".7" fill="none"/>';
    o += '<rect x="' + (ox - 8) + '" y="' + by + '" width="' + (cols * (cs + gap) + 11) + '" height="' + (2 * (cs + gap) + 5) + '" stroke="#FBFBF9" stroke-opacity=".7" fill="none"/>';
    return o;
  },
  stream: (): string => {
    let r = rng(5), o = '<defs><linearGradient id="ps-bg" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F526E"/><stop offset=".5" stop-color="#14222e"/><stop offset="1" stop-color="#010101"/></linearGradient></defs><rect width="640" height="520" fill="url(#ps-bg)"/>';
    let rows = 9, y0 = 96;
    for (let i = 0; i < rows; i++) {
      let x = 48, y = y0 + i * 38, last = i === rows - 1, lim = last ? 300 : 590;
      while (x < lim) { let w = 18 + Math.floor(r() * 78); if (x + w > lim) w = lim - x; if (w < 10) break; let hot = r() > 0.86;
        o += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="16" rx="8" fill="' + (hot ? '#FBFBF9' : '#9FC5DF') + '" fill-opacity="' + (hot ? 0.95 : (0.14 + r() * 0.42)).toFixed(2) + '"/>'; x += w + 8; }
      if (last) o += '<rect class="fig-pulse" x="' + (x + 2) + '" y="' + (y - 3) + '" width="11" height="22" fill="#FBFBF9"/>';
    }
    o += '<path d="M48 452H592" stroke="#9FC5DF" stroke-opacity=".6"/>';
    for (let t = 0; t <= 34; t++) o += '<path d="M' + (48 + t * 16) + ' 452v' + (t % 5 === 0 ? -14 : -7) + '" stroke="#9FC5DF" stroke-opacity="' + (t % 5 === 0 ? 0.9 : 0.45) + '"/>';
    return o;
  },
  agents: (): string => {
    let o = '<defs><linearGradient id="pa-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#010101"/><stop offset=".35" stop-color="#0d1820"/><stop offset=".75" stop-color="#2F526E"/><stop offset="1" stop-color="#467AA2"/></linearGradient><radialGradient id="pa-gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9FC5DF" stop-opacity=".5"/><stop offset="1" stop-color="#9FC5DF" stop-opacity="0"/></radialGradient></defs><rect width="960" height="440" fill="url(#pa-bg)"/>';
    let cx = 480, cy = 220;
    o += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="300" ry="200" fill="url(#pa-gl)"/>';
    [[150, 62], [262, 108], [372, 154]].forEach((e, i) => { o += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + e[0] + '" ry="' + e[1] + '" stroke="#9FC5DF" stroke-opacity="' + (0.6 - i * 0.16) + '" stroke-dasharray="' + (i === 0 ? 'none' : '3 8') + '" fill="none"/>'; });
    const nodes: Array<[string, number, number, number]> = [['PLAN', 262, 108, 205], ['ACT', 262, 108, 330], ['OBSERVE', 262, 108, 25], ['PAY', 262, 108, 150], ['RENT', 372, 154, 192], ['STOP', 372, 154, 348]];
    nodes.forEach((n) => {
      let a = n[3] * Math.PI / 180, x = cx + Math.cos(a) * n[1], y = cy + Math.sin(a) * n[2], planned = n[1] === 372 || n[0] === 'PAY', inward = n[1] === 372;
      o += '<path d="M' + cx + ' ' + cy + 'L' + x.toFixed(1) + ' ' + y.toFixed(1) + '" stroke="#9FC5DF" stroke-opacity=".35"' + (planned ? ' stroke-dasharray="3 6"' : '') + '/>';
      o += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="9" fill="' + (planned ? '#0d1820' : '#FBFBF9') + '" stroke="#FBFBF9"' + (planned ? ' stroke-dasharray="2 3"' : '') + '/>';
      o += '<text x="' + (x + ((Math.cos(a) >= 0) !== inward ? 18 : -18)).toFixed(1) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="' + ((Math.cos(a) >= 0) !== inward ? 'start' : 'end') + '" font-family="IBM Plex Mono, monospace" font-size="11" letter-spacing="1.4" fill="#FBFBF9" fill-opacity="' + (planned ? 0.6 : 1) + '">' + n[0] + '</text>';
    });
    o += '<rect x="' + (cx - 42) + '" y="' + (cy - 42) + '" width="84" height="84" fill="#091016" stroke="#FBFBF9"/>';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o += '<rect x="' + (cx - 30 + i * 16) + '" y="' + (cy - 30 + j * 16) + '" width="12" height="12" fill="#9FC5DF" fill-opacity="' + ((i === 1 || i === 2) && (j === 1 || j === 2) ? 1 : 0.28) + '"/>';
    o += '<text x="480" y="396" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" letter-spacing="1.4" fill="#9FC5DF">DASHED = PLANNED</text>';
    return o;
  }
};
