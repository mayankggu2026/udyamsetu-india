import { useCallback, useEffect, useMemo, useState } from 'react';
import { getLanguageInfo } from '../data/languages';
import type { LanguageCode } from '../types/msme';

/**
 * Translates a list of English strings once through the server (/api/ai/translate-policy) for languages that have
 * no hand-written text. Returns a function T(english) that gives the translation when it has arrived and the
 * English text otherwise (no key, slow call, error, wrong count): the screen never breaks and never shows blanks.
 */
export function useTranslatedStrings(strings: string[], language: string, enabled: boolean): (s: string) => string {
  const unique = useMemo(() => Array.from(new Set(strings.filter((s) => s && s.trim()))), [strings]);
  const key = useMemo(() => {
    if (!enabled || unique.length === 0) return '';
    const raw = language + '~' + unique.join('~');
    let h = 0;
    for (let i = 0; i < raw.length; i++) h = (h * 31 + raw.charCodeAt(i)) | 0;
    return `${language}-${unique.length}-${h}`;
  }, [enabled, language, unique]);
  const [done, setDone] = useState<{ key: string; map: Record<string, string> } | null>(null);

  useEffect(() => {
    if (!key || done?.key === key) return;
    const info = getLanguageInfo(language as LanguageCode);
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 12000);
    let live = true;
    fetch('/api/ai/translate-policy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctrl.signal,
      body: JSON.stringify({
        cacheKey: `ts-${key}`,
        targetLanguageCode: language,
        targetLanguageName: info.englishName,
        nativeName: info.nativeName,
        script: info.script,
        title: 'Guide',
        summary: '',
        items: unique,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (!live) return;
        if (d && d.source !== 'fallback' && Array.isArray(d.items) && d.items.length === unique.length) {
          const map: Record<string, string> = {};
          unique.forEach((s, i) => {
            const t = String(d.items[i] || '').trim();
            if (t) map[s] = t;
          });
          setDone({ key, map });
        }
      })
      .catch(() => {})
      .finally(() => window.clearTimeout(timer));
    return () => {
      live = false;
      window.clearTimeout(timer);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const map = done && done.key === key ? done.map : null;
  return useCallback((s: string) => (map && map[s]) || s, [map]);
}
