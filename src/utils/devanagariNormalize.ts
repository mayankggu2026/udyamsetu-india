/**
 * Makes Devanagari spellings comparable: drops the nukta dot (ज़ = ज, ड़ = ड), turns chandrabindu
 * into anusvara (गाँव = गांव) and removes zero-width joiners. People type the same word in
 * several ways, and keyboards produce different Unicode forms of the same letter.
 */
export function devNorm(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/़/g, '')
    .replace(/[‌‍]/g, '')
    .replace(/ँ/g, 'ं')
    .normalize('NFC');
}

const DEV_RE = /[ऀ-ॿ]/;

export function hasDevanagari(text: string): boolean {
  return DEV_RE.test(text);
}

const cache = new Map<string, RegExp>();

/**
 * True when the Devanagari word starts a word in the text (not in the middle of another word).
 * "लॉज" (lodge) must not match inside "पॅथॉलॉजी" (pathology).
 */
export function devWordIn(normalizedText: string, word: string): boolean {
  let re = cache.get(word);
  if (!re) {
    const w = devNorm(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    re = new RegExp(`(?<![\\u0900-\\u097f])${w}`);
    cache.set(word, re);
  }
  return re.test(normalizedText);
}
