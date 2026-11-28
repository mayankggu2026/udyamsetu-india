/**
 * Turns on-screen money shorthand into words a voice reads naturally.
 *
 * "₹50.00L" is read by speech engines as "fifty point zero zero L".
 * People say "50 lakh rupees". This converts every rupee amount the app
 * shows (₹50.00L, ₹8.75 Lakh, ₹25 लाख, ₹1.5 Cr, ₹2k, ₹12,500/mo,
 * ₹1,500–₹5,000) into Indian-style spoken words in the user's language.
 *
 * Only the text sent to the voice changes; the screen still shows ₹50.00L.
 */

interface SpokenWords {
  crore: string;
  lakh: string;
  thousand: string;
  rupees: string;
  perYear: string;
  perMonth: string;
  perUnit: string;
  /** Word joining a range ("₹10L–₹25L"); empty keeps a short pause instead. */
  to: string;
}

const WORDS: Record<string, SpokenWords> = {
  en: { crore: 'crore', lakh: 'lakh', thousand: 'thousand', rupees: 'rupees', perYear: 'per year', perMonth: 'per month', perUnit: 'per unit', to: 'to' },
  hi: { crore: 'करोड़', lakh: 'लाख', thousand: 'हज़ार', rupees: 'रुपये', perYear: 'प्रति वर्ष', perMonth: 'प्रति माह', perUnit: 'प्रति यूनिट', to: 'से' },
  mr: { crore: 'कोटी', lakh: 'लाख', thousand: 'हजार', rupees: 'रुपये', perYear: 'दरवर्षी', perMonth: 'दरमहा', perUnit: 'प्रति युनिट', to: 'ते' },
  bn: { crore: 'কোটি', lakh: 'লাখ', thousand: 'হাজার', rupees: 'টাকা', perYear: 'প্রতি বছর', perMonth: 'প্রতি মাসে', perUnit: 'প্রতি ইউনিট', to: '' },
  ta: { crore: 'கோடி', lakh: 'லட்சம்', thousand: 'ஆயிரம்', rupees: 'ரூபாய்', perYear: 'ஆண்டுக்கு', perMonth: 'மாதத்திற்கு', perUnit: 'ஒரு யூனிட்டுக்கு', to: '' },
  te: { crore: 'కోట్లు', lakh: 'లక్షలు', thousand: 'వేలు', rupees: 'రూపాయలు', perYear: 'సంవత్సరానికి', perMonth: 'నెలకు', perUnit: 'యూనిట్‌కు', to: '' },
  gu: { crore: 'કરોડ', lakh: 'લાખ', thousand: 'હજાર', rupees: 'રૂપિયા', perYear: 'પ્રતિ વર્ષ', perMonth: 'પ્રતિ મહિને', perUnit: 'પ્રતિ યુનિટ', to: '' },
  kn: { crore: 'ಕೋಟಿ', lakh: 'ಲಕ್ಷ', thousand: 'ಸಾವಿರ', rupees: 'ರೂಪಾಯಿ', perYear: 'ವರ್ಷಕ್ಕೆ', perMonth: 'ತಿಂಗಳಿಗೆ', perUnit: 'ಪ್ರತಿ ಯೂನಿಟ್‌ಗೆ', to: '' },
  ml: { crore: 'കോടി', lakh: 'ലക്ഷം', thousand: 'ആയിരം', rupees: 'രൂപ', perYear: 'പ്രതിവർഷം', perMonth: 'പ്രതിമാസം', perUnit: 'യൂണിറ്റിന്', to: '' },
  pa: { crore: 'ਕਰੋੜ', lakh: 'ਲੱਖ', thousand: 'ਹਜ਼ਾਰ', rupees: 'ਰੁਪਏ', perYear: 'ਪ੍ਰਤੀ ਸਾਲ', perMonth: 'ਪ੍ਰਤੀ ਮਹੀਨਾ', perUnit: 'ਪ੍ਰਤੀ ਯੂਨਿਟ', to: '' },
  or: { crore: 'କୋଟି', lakh: 'ଲକ୍ଷ', thousand: 'ହଜାର', rupees: 'ଟଙ୍କା', perYear: 'ପ୍ରତି ବର୍ଷ', perMonth: 'ପ୍ରତି ମାସ', perUnit: 'ପ୍ରତି ୟୁନିଟ', to: '' },
};

function wordsFor(speechLang: string): SpokenWords {
  const code = (speechLang || 'en').toLowerCase().split('-')[0];
  return WORDS[code] ?? WORDS.en;
}

// Unit after a number, longest first. Devanagari words cannot use \b.
const UNIT = String.raw`(crores?|Crores?|करोड़|करोड|कोटी|Cr\b|cr\b|lakhs?|Lakhs?|lacs?|Lacs?|लाख|L\b|k\b|K\b)`;
const NUM = String.raw`(\d[\d,]*(?:\.\d+)?)`;

function unitMultiplier(unit: string | undefined): number {
  if (!unit) return 1;
  const u = unit.toLowerCase();
  if (u.startsWith('cr') || unit === 'करोड़' || unit === 'करोड' || unit === 'कोटी') return 1e7;
  if (u.startsWith('l') || unit === 'लाख') return 1e5;
  if (u === 'k') return 1e3;
  return 1;
}

/** 875000 → "8 lakh 75 thousand" (Indian grouping, digits kept for the voice). */
export function rupeesInWords(amount: number, speechLang: string, withCurrency = true): string {
  const w = wordsFor(speechLang);
  const n = Math.round(Math.max(0, amount));
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7);
  const lakh = Math.floor((n % 1e7) / 1e5);
  const thousand = Math.floor((n % 1e5) / 1e3);
  const rest = n % 1e3;
  if (crore) parts.push(`${crore} ${w.crore}`);
  if (lakh) parts.push(`${lakh} ${w.lakh}`);
  if (thousand) parts.push(`${thousand} ${w.thousand}`);
  if (rest || parts.length === 0) parts.push(String(rest));
  return withCurrency ? `${parts.join(' ')} ${w.rupees}` : parts.join(' ');
}

function toNumber(raw: string): number {
  return Number(raw.replace(/,/g, ''));
}

// Zero digit of each Indian script (Devanagari, Bengali, Gurmukhi, Gujarati,
// Odia, Tamil, Telugu, Kannada, Malayalam). Their digits run 0–9 in order.
const INDIC_ZEROS = [0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66];
const INDIC_DIGIT = /[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/g;

function asciiDigits(s: string): string {
  return s.replace(INDIC_DIGIT, (ch) => {
    const code = ch.charCodeAt(0);
    const zero = INDIC_ZEROS.find((z) => code >= z && code <= z + 9)!;
    return String(code - zero);
  });
}

export function toSpokenText(text: string, speechLang: string): string {
  if (!text) return text;
  const w = wordsFor(speechLang);
  // "₹१० लाख" → "₹10 लाख" so local-script amounts are read the same way.
  let out = text.replace(/₹\s?[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯][०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯,.]*/g, asciiDigits);

  // 1. Ranges between two rupee amounts: "₹1,500–₹5,000" → "… to …".
  out = out.replace(/(₹\s?\d[\d,.]*\s?[A-Za-zऀ-ॿ]*)\s?[–—-]\s?(?=₹)/g, (_m, a: string) =>
    w.to ? `${a} ${w.to} ` : `${a}, `
  );

  // 2. Every rupee amount, with or without a unit.
  out = out.replace(new RegExp(String.raw`₹\s?${NUM}(?:\s?${UNIT})?`, 'g'), (_m, num: string, unit?: string) =>
    rupeesInWords(toNumber(num) * unitMultiplier(unit), speechLang, true)
  );

  // 3. Decimal lakh/crore amounts written without ₹: "8.75 lakh" → "8 lakh 75 thousand".
  out = out.replace(
    new RegExp(String.raw`(\d[\d,]*\.\d+)\s?(crores?|Crores?|करोड़|करोड|कोटी|Cr\b|lakhs?|Lakhs?|लाख)`, 'g'),
    (_m, num: string, unit: string) => rupeesInWords(toNumber(num) * unitMultiplier(unit), speechLang, false)
  );

  // 4. Per-period shorthand after an amount.
  out = out
    .replace(/\s?\/\s?(?:yr|year|annum)\b/gi, ` ${w.perYear}`)
    .replace(/\s?\/\s?(?:साल|वर्ष)/g, ` ${w.perYear}`)
    .replace(/\s?\/\s?(?:mo|month)\b/gi, ` ${w.perMonth}`)
    .replace(/\s?\/\s?(?:माह|महीना|महिना)/g, ` ${w.perMonth}`)
    .replace(/\s?\/\s?unit\b/gi, ` ${w.perUnit}`)
    .replace(/(\d%?)\s?p\.a\.?(?=\s|\)|,|$)/g, `$1 ${w.perYear}`);

  return out;
}
