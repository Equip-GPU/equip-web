import { describe, expect, it } from 'vitest';
import { gpiShareQuery, parseGpiShare } from './gpi-share';

describe('GPI share link (FR-GPI-06)', () => {
  it('round-trips the shared numbers and carries nothing else', () => {
    const q = gpiShareQuery({ w: 412_000_000n, c: 180_000_000n, g: 'H100', p: '2.50' });
    expect(q).toBe('w=412000000&c=180000000&g=H100&p=2.50');
    expect(parseGpiShare(new URLSearchParams(q))).toEqual({ w: 412_000_000n, c: 180_000_000n, g: 'H100', p: '2.50' });
  });

  it('rejects missing, malformed or hostile values', () => {
    for (const q of ['', 'w=1&c=1&g=H100', 'w=-1&c=1&g=H100&p=2', 'w=1.5&c=1&g=H100&p=2', 'w=1&c=1&g=<b>&p=2', 'w=1&c=1&g=H100&p=0', 'w=1&c=1&g=H100&p=2.555', 'w=12345678901234567&c=1&g=H100&p=2', 'w=1&c=1&g=h100&p=2']) {
      expect(parseGpiShare(new URLSearchParams(q))).toBeNull();
    }
    expect(parseGpiShare({ w: ['1', '2'], c: '1', g: 'H100', p: '2' })).toBeNull();
  });
});
