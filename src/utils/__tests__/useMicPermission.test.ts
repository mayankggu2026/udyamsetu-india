import { describe, expect, it } from 'vitest';
import { FULL_UI_LANGUAGES } from '../../data/languages';
import {
  classifyMicPermissionError,
  getMicPermissionToastCopy,
  MicToastVariant,
} from '../../hooks/useMicPermission';

describe('classifyMicPermissionError', () => {
  it('classifies permission denial DOMExceptions and strings as denied', () => {
    expect(classifyMicPermissionError({ name: 'NotAllowedError', message: 'Permission denied' })).toBe('denied');
    expect(classifyMicPermissionError({ name: 'PermissionDeniedError', message: '' })).toBe('denied');
    expect(classifyMicPermissionError({ name: 'SecurityError', message: 'Blocked' })).toBe('denied');
    expect(classifyMicPermissionError(new Error('Permission dismissed by user'))).toBe('denied');
  });

  it('classifies missing hardware errors as no-microphone', () => {
    expect(classifyMicPermissionError({ name: 'NotFoundError', message: '' })).toBe('no-microphone');
    expect(classifyMicPermissionError({ name: 'DevicesNotFoundError', message: '' })).toBe('no-microphone');
    expect(classifyMicPermissionError(new Error('Requested device not found'))).toBe('no-microphone');
  });

  it('classifies unavailable / unsupported errors as unsupported', () => {
    expect(classifyMicPermissionError(new Error('MediaDevices unavailable in this frame'))).toBe('unsupported');
    expect(classifyMicPermissionError(new Error('Audio capture is not supported here'))).toBe('unsupported');
  });

  it('defaults unknown errors safely to denied', () => {
    expect(classifyMicPermissionError(new Error('Something unexpected'))).toBe('denied');
    expect(classifyMicPermissionError(null)).toBe('denied');
  });
});

describe('getMicPermissionToastCopy', () => {
  const variants: MicToastVariant[] = ['denied', 'no-microphone', 'unsupported'];

  it('returns localized title, message, and actionLabel for all 11 full UI languages', () => {
    for (const lang of FULL_UI_LANGUAGES) {
      for (const variant of variants) {
        const copy = getMicPermissionToastCopy(lang, variant);
        expect(copy.title.trim().length).toBeGreaterThan(3);
        expect(copy.message.trim().length).toBeGreaterThan(8);
        expect(copy.actionLabel.trim().length).toBeGreaterThan(2);
      }
    }
  });

  it('resolves Eighth Schedule fallback languages to their mapped regional toast copy', () => {
    // Assamese -> Bengali, Urdu -> Hindi, Konkani -> Marathi
    expect(getMicPermissionToastCopy('as', 'denied')).toEqual(getMicPermissionToastCopy('bn', 'denied'));
    expect(getMicPermissionToastCopy('ur', 'denied')).toEqual(getMicPermissionToastCopy('hi', 'denied'));
    expect(getMicPermissionToastCopy('kok', 'no-microphone')).toEqual(
      getMicPermissionToastCopy('mr', 'no-microphone')
    );
  });
});
