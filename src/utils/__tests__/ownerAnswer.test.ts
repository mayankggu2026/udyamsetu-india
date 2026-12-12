import { describe, expect, it } from 'vitest';
import { parseOwnerAnswer } from '../guidedFlowHelpers';

describe('parseOwnerAnswer', () => {
  it('reads a wife or biwi as a woman owner', () => {
    expect(parseOwnerAnswer('my wife')).toMatchObject({ kind: 'matched', category: 'Women-Owned (>=51%)' });
    expect(parseOwnerAnswer('biwi ke naam')).toMatchObject({ kind: 'matched', category: 'Women-Owned (>=51%)' });
    expect(parseOwnerAnswer('पत्नी')).toMatchObject({ kind: 'matched', category: 'Women-Owned (>=51%)' });
  });

  it('asks again when wife and the speaker own it together instead of guessing woman-owned', () => {
    for (const t of ['my wife and I', 'wife and husband', 'we, me and my wife', 'main aur meri biwi']) {
      expect(parseOwnerAnswer(t).kind).toBe('unknown');
    }
    expect(parseOwnerAnswer('woman, my wife and I')).toMatchObject({ kind: 'matched', category: 'Women-Owned (>=51%)' });
  });

  it('keeps SC and ST together when both are said', () => {
    expect(parseOwnerAnswer('SC ST')).toMatchObject({ kind: 'matched', category: 'SC', scstBoth: true });
  });

  it('reads a single SC or ST on its own', () => {
    const sc = parseOwnerAnswer('SC');
    expect(sc).toMatchObject({ kind: 'matched', category: 'SC' });
    expect((sc as { scstBoth?: boolean }).scstBoth).toBeUndefined();
  });

  it('reads SHG as a group', () => {
    expect(parseOwnerAnswer('SHG')).toMatchObject({ kind: 'matched', category: 'SHG / FPO / Cooperative' });
  });

  it('reads general in common spellings', () => {
    for (const t of ['general', 'gen', 'jenral', 'khula']) {
      const r = parseOwnerAnswer(t);
      expect(r.kind).toBe('general');
    }
  });
});
