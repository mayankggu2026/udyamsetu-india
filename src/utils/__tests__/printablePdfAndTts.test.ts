import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEMO_PRESETS } from '../../data/demoPresets';
import { FULL_UI_LANGUAGES } from '../../data/languages';
import { getStatePolicy } from '../../data/statePolicies';
import { calculatePolicyStack, generateDprProjections } from '../calculations';
import { buildDprPrintablePayload } from '../dprPdf';
import { buildPrintableA4Html, escapeHtml } from '../printablePdf';
import { requestCloudTtsAudio, shouldUseCloudTtsFallback } from '../speech';

describe('printablePdf & dprPdf Unicode A4 export', () => {
  it('escapes HTML special characters to neutralize XSS in printable DPR and checklists', () => {
    const dirty = '<script>alert("xss")</script> & "test"';
    const clean = escapeHtml(dirty);
    expect(clean).not.toContain('<script>');
    expect(clean).toContain('&lt;script&gt;');
    expect(clean).toContain('&amp;');
    expect(clean).toContain('&quot;');
  });

  it('renders crisp Noto Indic fonts & preserves non-Latin Unicode scripts in DPR A4 export across all 11 languages', () => {
    const profile = {
      ...DEMO_PRESETS[0].profile,
      enterpriseName: 'କଳିଙ୍ଗ ମସଲା ଉଦ୍ୟୋଗ <safe>',
    };
    const statePolicy = getStatePolicy(profile.stateCode);
    const stacking = calculatePolicyStack(profile, statePolicy);
    const dpr = generateDprProjections(profile, stacking, statePolicy);
    const emiSnapshot = {
      nominalEmiInr: 18500,
      effectiveEmiInr: 15400,
      effectiveRatePct: 7.5,
      totalInterestLakhs: 3.4,
      totalPayableLakhs: 14.2,
    };

    const payloadOr = buildDprPrintablePayload(
      profile,
      statePolicy,
      stacking,
      dpr,
      emiSnapshot,
      null,
      'or'
    );
    const htmlOr = buildPrintableA4Html(payloadOr);

    expect(htmlOr).toContain('Noto+Sans+Oriya');
    expect(htmlOr).toContain('@page');
    expect(htmlOr).toContain('କଳିଙ୍ଗ ମସଲା ଉଦ୍ୟୋଗ &lt;safe&gt;');
    expect(htmlOr).toContain('ବିସ୍ତୃତ ପ୍ରକଳ୍ପ ରିପୋର୍ଟ');

    const enPayload = buildDprPrintablePayload(profile, statePolicy, stacking, dpr, emiSnapshot, null, 'en');
    for (const lang of FULL_UI_LANGUAGES) {
      const p = buildDprPrintablePayload(profile, statePolicy, stacking, dpr, emiSnapshot, null, lang);
      const html = buildPrintableA4Html(p);
      expect(html).toContain(`<html lang="${lang}">`);
      if (lang !== 'en') {
        expect(p.bannerTitle).not.toBe(enPayload.bannerTitle);
      }
    }
  });
});

describe('speech.ts Gemini Cloud TTS fallback', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('activates Cloud TTS fallback when browser has voices loaded but lacks Odia/Assamese/Urdu/Nepali/Konkani voice', () => {
    vi.stubGlobal('Audio', class FakeAudio {});
    vi.stubGlobal('window', {
      speechSynthesis: {
        getVoices: () => [
          { lang: 'en-IN', name: 'Rishi' },
          { lang: 'hi-IN', name: 'Lekha' },
        ],
      },
    });

    expect(shouldUseCloudTtsFallback('hi-IN')).toBe(false);
    expect(shouldUseCloudTtsFallback('or-IN')).toBe(true);
    expect(shouldUseCloudTtsFallback('as-IN')).toBe(true);
    expect(shouldUseCloudTtsFallback('ur-IN')).toBe(true);
    expect(shouldUseCloudTtsFallback('ne-NP')).toBe(true);
    expect(shouldUseCloudTtsFallback('kok-IN')).toBe(true);
  });

  it('fetches audio clip from POST /api/ai/tts and caches result safely', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ audioBase64: 'UklGRgAAAABXQVZF', mimeType: 'audio/wav' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const clip = await requestCloudTtsAudio('ଆପଣଙ୍କ ଉଦ୍ୟମ ପଞ୍ଜୀକରଣ ମାଗଣା ଅଟେ।', 'or-IN');
    expect(clip).not.toBeNull();
    expect(clip?.mimeType).toBe('audio/wav');
    expect(clip?.audioBase64).toBe('UklGRgAAAABXQVZF');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Second identical call should hit in-memory client cache
    const cached = await requestCloudTtsAudio('ଆପଣଙ୍କ ଉଦ୍ୟମ ପଞ୍ଜୀକରଣ ମାଗଣା ଅଟେ।', 'or-IN');
    expect(cached).toEqual(clip);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
