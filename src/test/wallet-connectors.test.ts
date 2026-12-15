import { describe, expect, it } from 'vitest';
import { visibleConnectors } from '@/live/ui';

describe('wallet picker connectors', () => {
  it('hides the generic injected connector when EIP-6963 wallets announced themselves', () => {
    const list = [{ id: 'injected' }, { id: 'com.bitget.web3' }, { id: 'app.phantom' }];
    expect(visibleConnectors(list).map((c) => c.id)).toEqual(['com.bitget.web3', 'app.phantom']);
  });
  it('keeps the generic injected connector when it is the only wallet', () => {
    expect(visibleConnectors([{ id: 'injected' }]).map((c) => c.id)).toEqual(['injected']);
  });
  it('returns nothing when no wallet is present', () => {
    expect(visibleConnectors([])).toEqual([]);
  });
});
