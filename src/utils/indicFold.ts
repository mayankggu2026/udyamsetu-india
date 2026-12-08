/**
 * Round 5: ONE text-normalisation layer for Devanagari (Hindi / Marathi) and the Roman spellings people type.
 *
 * Why: the Round 4 detectors matched exact spellings. Marathi "अॅडव्हान्स" (advance) was not matched by the
 * Hindi "एडवांस" in the word list, so a machine paid for before the loan sanction was answered "शक्य ... ₹2.80 लाख".
 * The same problem will come back with any other spelling variant, so spelling is folded here, once, and the
 * new classifiers (advisorFacts, advisorPermitted) match only the folded form.
 *
 * foldIndic():
 *  - removes zero-width joiner / non-joiner, soft hyphen, BOM and direction marks
 *  - removes the nukta (ज़ -> ज, क़ -> क, ड़ -> ड, ...), also the precomposed forms
 *  - chandrabindu -> anusvara; a consonant + halant + (n or m) + consonant -> anusvara (एडवान्स / एडवांस, मंजूर)
 *  - candra-e / candra-o (ॅ ॉ ॲ ऑ) -> plain e / aa (अॅडव्हान्स, ऑर्डर, आर्डर, ओर्डर all meet)
 *  - long vowels ी ू ई ऊ -> short (मंजूर / मंजुर, मिळेल / मिलेल)
 *  - व्ह -> व, ळ -> ल, ऱ -> र (Marathi vs Hindi)
 *  - collapses repeated Latin letters in Roman spellings (advaance / advance, manjoor / manjur)
 *  - Western / Devanagari digits are left to normalizeIndicDigits (callers do that)
 */
const INVISIBLE = /[​-‏‪-‮⁠﻿­]/g;

const PRECOMPOSED: Record<string, string> = {
  'क़': 'क', 'ख़': 'ख', 'ग़': 'ग', 'ज़': 'ज', 'ड़': 'ड',
  'ढ़': 'ढ', 'फ़': 'फ', 'य़': 'य',
};

export function foldIndic(input: string): string {
  let s = String(input ?? '').normalize('NFC').toLowerCase().replace(INVISIBLE, '');
  s = s.replace(/[क़-य़]/g, (c) => PRECOMPOSED[c] ?? c);
  s = s.replace(/़/g, '');
  // candra-e spelled as a + candra (अॅ) is the letter ॲ
  s = s.replace(/अॅ/g, 'ए').replace(/[ॲऍ]/g, 'ए');
  s = s.replace(/ॅ/g, 'े').replace(/ॉ/g, 'ा').replace(/ऑ/g, 'आ');
  s = s.replace(/ँ/g, 'ं');
  // Marathi व्ह (हव्हान) is Hindi व
  s = s.replace(/व्ह/g, 'व');
  // dental / labial nasal + halant before a consonant = anusvara
  s = s.replace(/[नमङञण]्(?=[क-झट-भस])/g, 'ं');
  s = s.replace(/ळ/g, 'ल').replace(/ऱ/g, 'र').replace(/ऩ/g, 'न');
  s = s.replace(/ी/g, 'ि').replace(/ू/g, 'ु').replace(/ई/g, 'इ').replace(/ऊ/g, 'उ');
  // anusvara before a vowel sign is noise; chandrabindu before a vowel is handled above
  s = s.replace(/[ः]/g, '');
  // Roman: repeated letters (advaance, manjoor, pehlee) collapse to one; h after a consonant in Hinglish is kept
  s = s.replace(/oo/g, 'u').replace(/ee/g, 'i').replace(/w/g, 'v').replace(/z/g, 'j').replace(/([a-z])\1+/g, '$1');
  // ai / au vowel signs: पैसे / पेसे, कौन / कोन
  s = s.replace(/\u0948/g, '\u0947').replace(/\u094c/g, '\u094b');
  return s;
}

/** Fold a regex source the same way, so patterns can be written in any natural spelling. Escapes (\\b, \\s, \\d) are kept intact. */
export function frx(re: RegExp): RegExp {
  const DEV = '\\u0900-\\u097f';
  const parts = re.source.split(/(\\.)/);
  const src = parts
    .map((p, i) => (i % 2 === 1 ? p : foldIndic(p).replace(/\(\?<([a-z]+)>/g, '(?<$1>')))
    .join('');
  // Devanagari letters are not "word" characters for \b: treat the edge of a Devanagari letter as a word edge.
  const fixed = src
    .replace(/([\u0900-\u097f])\\b/g, `$1(?![${DEV}])`)
    .replace(/\\b([\u0900-\u097f])/g, `(?<![${DEV}])$1`);
  return new RegExp(fixed, re.flags.replace('g', ''));
}

/**
 * Light respelling toward the spellings the older detectors already know (Hindi, with nukta variants).
 * Used to give the legacy detectors a second look at a Marathi / voice-typed spelling.
 */
export function respellForLegacy(input: string): string {
  let s = String(input ?? '').normalize('NFC').replace(INVISIBLE, '');
  s = s.replace(/अॅ/g, 'ए').replace(/[ॲऍ]/g, 'ए');
  s = s.replace(/ॅ/g, 'े').replace(/ॉ/g, 'ा');
  s = s.replace(/व्ह/g, 'व');
  s = s.replace(/[नम]्(?=[क-झट-भस])/g, 'ं');
  s = s.replace(/ँ/g, 'ं');
  return s;
}
