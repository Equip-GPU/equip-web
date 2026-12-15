import { describe, expect, it } from 'vitest';
import { parseTokenStatus } from './token-status';

describe('NEXT_PUBLIC_TOKEN_STATUS parser (P4-12)', () => {
  it('keeps the pre-launch state for missing, empty and explicit values', () => {
    expect(parseTokenStatus(undefined)).toEqual({ state: 'not-launched' });
    expect(parseTokenStatus('')).toEqual({ state: 'not-launched' });
    expect(parseTokenStatus('not-launched')).toEqual({ state: 'not-launched' });
  });
  it('accepts a launched address and normalizes it to the EIP-55 checksum', () => {
    const lower = 'launched:0x52908400098527886e0f7030069857d2e4169ee7';
    expect(parseTokenStatus(lower)).toEqual({ state: 'launched', address: '0x52908400098527886E0F7030069857D2E4169EE7' });
    expect(parseTokenStatus('launched:0x52908400098527886E0F7030069857D2E4169EE7').state).toBe('launched');
  });
  it('rejects malformed, zero and mis-checksummed values', () => {
    expect(() => parseTokenStatus('launched')).toThrow(/must be/);
    expect(() => parseTokenStatus('launched:0x123')).toThrow(/must be/);
    expect(() => parseTokenStatus('launched:5fc5360d0400a0fd4f2af552add042d716f1d168')).toThrow(/must be/);
    expect(() => parseTokenStatus('launched: 0x52908400098527886e0f7030069857d2e4169ee7')).toThrow(/must be/);
    expect(() => parseTokenStatus('LAUNCHED:0x52908400098527886e0f7030069857d2e4169ee7')).toThrow(/must be/);
    expect(() => parseTokenStatus('launched:0x0000000000000000000000000000000000000000')).toThrow(/zero address/);
    expect(() => parseTokenStatus('launched:0x52908400098527886e0F7030069857D2E4169EE7')).toThrow(/checksum/);
    expect(() => parseTokenStatus('tbd')).toThrow(/must be/);
  });
});
