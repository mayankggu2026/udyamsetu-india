/**
 * "Export and growth" card and "How to start" guide for the roadmap.
 *
 * Source: the research file export-subsidy-start-guide.md (data in exportGuideData.ts, generated).
 * The facts were only partly verified, so the display rules below are strict:
 *  - the export card shows only for kinds rated HIGH or MEDIUM; the start guide shows for every kind,
 *  - schemes with status LAPSED or REPLACED are never shown,
 *  - schemes with status UNSURE show their name and "ask your DIC / check the official site" only,
 *  - no rupee ceilings, percentages or rates are shown (RoDTEP and RoSCTL only say "check DGFT"),
 *  - every scheme line carries its official site.
 *
 * needs native check: all Hindi and Marathi text (here and in exportGuideData.ts) is machine written.
 */
import type { BusinessKindId } from './businessLicences';
import { toL3, type L3 } from './homeL10n';
import {
  RAW_COMMON_STEPS,
  RAW_EXPORT_BASICS,
  RAW_KIND_GUIDES,
  RAW_SCHEMES,
  type Lang3Text,
  type RawScheme,
} from './exportGuideData';

export type { L3 };

/** Schemes that belong on the export card. Everything else goes into the start guide's "ask about" list. */
export const EXPORT_SCHEME_IDS: ReadonlySet<string> = new Set([
  'rodtep',
  'rosctl',
  'epm_niryat_protsahan',
  'epm_niryat_disha',
  'epm_emerging',
  'cgse',
  'ecgc_sep',
  'drawback',
  'epcg',
  'advance_auth',
  'trade_connect',
  'zed',
]);

/** Schemes whose research summary carries rupee amounts or percentages: shown with this number-free text instead. */
// needs native check (hi, mr)
const NUMBER_FREE_SUMMARY: Record<string, Lang3Text> = {
  epm_niryat_protsahan: {
    en: 'Cheaper export loans, a guarantee so you need less collateral, and credit for e-commerce exporters. Needs IEC, usually Udyam. Apply through dgft.gov.in, then go to your bank.',
    hi: 'सस्ते निर्यात कर्ज़, कम गिरवी के लिए गारंटी और ई-कॉमर्स निर्यातकों के लिए क्रेडिट। IEC और आमतौर पर Udyam चाहिए। dgft.gov.in से आवेदन करें, फिर अपने बैंक जाएँ।',
    mr: 'स्वस्त निर्यात कर्ज, कमी तारणासाठी हमी आणि ई-कॉमर्स निर्यातदारांसाठी क्रेडिट. IEC आणि सहसा Udyam लागते. dgft.gov.in द्वारे अर्ज करा, मग तुमच्या बँकेत जा.',
  },
  mudra: {
    en: 'Collateral-free loans for small businesses in making, trading or services. Ask any bank, NBFC or micro-finance lender.',
    hi: 'बनाने, व्यापार या सेवा के छोटे कारोबार के लिए बिना गिरवी लोन। किसी भी बैंक, NBFC या माइक्रो-फाइनेंस से पूछें।',
    mr: 'उत्पादन, व्यापार किंवा सेवा अशा लहान व्यवसायांसाठी तारणाशिवाय कर्ज. कोणत्याही बँक, NBFC किंवा मायक्रो-फायनान्सकडे विचारा.',
  },
  standup: {
    en: 'Bank loan for a new business owned by a woman, SC or ST entrepreneur.',
    hi: 'महिला, SC या ST उद्यमी के नए कारोबार के लिए बैंक लोन।',
    mr: 'महिला, SC किंवा ST उद्योजकाच्या नवीन व्यवसायासाठी बँक कर्ज.',
  },
  aif: {
    en: 'Cheaper loans with interest relief for farm-gate and post-harvest infrastructure such as cold storage, packhouses and processing units.',
    hi: 'कोल्ड स्टोरेज, पैकहाउस, प्रोसेसिंग जैसे फार्म-गेट और कटाई-बाद के ढाँचे के लिए ब्याज राहत वाला सस्ता लोन।',
    mr: 'कोल्ड स्टोरेज, पॅकहाउस, प्रक्रिया युनिट अशा शेतमाल व काढणीनंतरच्या सुविधांसाठी व्याज सवलतीचे स्वस्त कर्ज.',
  },
  ahidf: {
    en: 'Interest relief on loans for dairy plants, meat processing and cattle-feed plants.',
    hi: 'डेयरी प्लांट, मीट प्रोसेसिंग और पशु-आहार प्लांट के लोन पर ब्याज राहत।',
    mr: 'दुग्ध प्रकल्प, मांस प्रक्रिया आणि पशुखाद्य प्रकल्पांच्या कर्जावर व्याज सवलत.',
  },
  nlm: {
    en: 'Capital subsidy for poultry, sheep-goat, pig and fodder enterprises, with limits. Not for dairy cattle.',
    hi: 'पोल्ट्री, भेड़-बकरी, सूअर पालन और चारा उद्यम पर पूँजी सब्सिडी (सीमा के साथ)। दुधारू गाय-भैंस के लिए नहीं।',
    mr: 'कुक्कुटपालन, मेंढी-शेळी, डुक्कर पालन आणि चारा उद्योगांवर भांडवली अनुदान (मर्यादेसह). दुभत्या गायी-म्हशींसाठी नाही.',
  },
  pm_surya_ghar: {
    en: "Subsidy for a home rooftop solar system. For houses only, not for shops or factories, and not for the installer's own business.",
    hi: 'घर की छत पर सोलर के लिए सब्सिडी। सिर्फ़ घरों के लिए, दुकान या फैक्ट्री के लिए नहीं, और इंस्टॉलर के अपने कारोबार के लिए भी नहीं।',
    mr: 'घराच्या छतावरील सौर यंत्रणेसाठी अनुदान. फक्त घरांसाठी, दुकान किंवा कारखान्यासाठी नाही, आणि इन्स्टॉलरच्या स्वतःच्या व्यवसायासाठीही नाही.',
  },
};

/**
 * Catalogue says ACTIVE, but the research notes that continuation was not confirmed (ZED: the MSME Champions scheme period was
 * 2021-22 to 2025-26). Treated like UNSURE: name only, "ask your DIC / check the official site".
 */
export const FORCE_UNSURE_IDS: ReadonlySet<string> = new Set(['zed']);

export function effectiveStatus(s: RawScheme): RawScheme['status'] {
  return FORCE_UNSURE_IDS.has(s.id) ? 'UNSURE' : s.status;
}

/** RoDTEP and RoSCTL: no rates, only where to check and when the period ends. needs native check (hi, mr) */
export const RATE_SCHEME_LINE: Lang3Text = {
  en: 'Check DGFT for the current rate. Scheme period ends 31 Dec 2026.',
  hi: 'मौजूदा दर DGFT पर देखें। योजना की अवधि 31 दिसंबर 2026 को खत्म होती है।',
  mr: 'सध्याचा दर DGFT वर पाहा. योजनेची मुदत 31 डिसेंबर 2026 रोजी संपते.',
};
const RATE_SCHEME_IDS: ReadonlySet<string> = new Set(['rodtep', 'rosctl']);

/** Screen wording. needs native check (hi, mr) */
export const EXPORT_GUIDE_COPY = {
  exportTitle: { en: 'Export and growth', hi: 'निर्यात और विस्तार', mr: 'निर्यात आणि वाढ' },
  guideTitle: { en: 'How to start', hi: 'शुरू कैसे करें', mr: 'सुरुवात कशी करावी' },
  exportBadge: { en: 'Export is possible', hi: 'निर्यात संभव है', mr: 'निर्यात शक्य आहे' },
  guideBadge: { en: 'Step by step', hi: 'कदम दर कदम', mr: 'पायरीपायरीने' },
  indicative: {
    en: 'Indicative, confirm with DIC/DGFT',
    hi: 'अंदाजित, DIC/DGFT से पुष्टि करें',
    mr: 'अंदाजित, DIC/DGFT कडे खात्री करा',
  },
  firstSteps: { en: 'First steps to export', hi: 'निर्यात के पहले कदम', mr: 'निर्यातची पहिली पावले' },
  exportSchemes: { en: 'Help for exporters', hi: 'निर्यातकों के लिए मदद', mr: 'निर्यातदारांसाठी मदत' },
  otherSchemes: { en: 'Schemes to ask about', hi: 'इन योजनाओं के बारे में पूछें', mr: 'या योजनांबद्दल विचारा' },
  askDic: {
    en: 'Ask your DIC / check the official site',
    hi: 'अपने DIC से पूछें / आधिकारिक साइट देखें',
    mr: 'तुमच्या DIC ला विचारा / अधिकृत संकेतस्थळ पाहा',
  },
  fitYes: { en: 'Usually fits you', hi: 'आमतौर पर आपके लिए ठीक', mr: 'सहसा तुमच्यासाठी योग्य' },
  fitMaybe: { en: 'May fit, check', hi: 'बैठ सकती है, जाँचें', mr: 'बसू शकते, तपासा' },
  officialSite: { en: 'Official site', hi: 'आधिकारिक साइट', mr: 'अधिकृत साइट' },
  open: { en: 'Open', hi: 'खोलें', mr: 'उघडा' },
} satisfies Record<string, Lang3Text>;

export function t3(text: Lang3Text, language: string): string {
  return text[toL3(language)];
}

export interface SchemeLine {
  id: string;
  name: string;
  /** What the person reads under the name. Never carries a number. */
  text: string;
  url: string;
  /** Domain shown as the link text. */
  domain: string;
  fit: 'yes' | 'maybe' | null;
  unsure: boolean;
}

export interface ExportCardData {
  potential: 'HIGH' | 'MEDIUM';
  notes: string;
  firstSteps: string[];
  schemes: SchemeLine[];
  speech: string;
}

export interface StartGuideData {
  steps: string[];
  schemes: SchemeLine[];
  speech: string;
}

export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** A scheme may be shown unless it has ended or been replaced. */
export function isShowable(s: RawScheme | undefined): s is RawScheme {
  return !!s && s.status !== 'LAPSED' && s.status !== 'REPLACED';
}

function schemeLine(ref: string, eligible: 'yes' | 'maybe' | 'no', note: Lang3Text | undefined, l: L3): SchemeLine | null {
  const s = RAW_SCHEMES[ref];
  if (!isShowable(s) || eligible === 'no') return null;
  const fit = eligible === 'yes' ? 'yes' : 'maybe';
  const base = { id: s.id, name: s.name, url: s.url, domain: domainOf(s.url), fit } as const;
  if (effectiveStatus(s) === 'UNSURE') {
    return { ...base, fit: null, text: EXPORT_GUIDE_COPY.askDic[l], unsure: true };
  }
  if (RATE_SCHEME_IDS.has(s.id)) {
    return { ...base, text: RATE_SCHEME_LINE[l], unsure: false };
  }
  const summary = NUMBER_FREE_SUMMARY[s.id]?.[l] ?? s.summary?.[l] ?? '';
  const text = [summary, note?.[l] ?? ''].filter(Boolean).join(' ');
  return { ...base, text, unsure: false };
}

function basicsLines(l: L3): string[] {
  const b = RAW_EXPORT_BASICS;
  return [
    b.whoCanExport[l],
    ...b.iec[`steps_${l}`],
    b.udyamGstBank[l],
    b.rcmc[l],
    b.lut[l],
    b.findBuyers[l],
  ];
}

function expandSteps(kind: BusinessKindId, l: L3): string[] {
  return RAW_KIND_GUIDES[kind].startSteps[l].map((s) => (s.startsWith('@') ? RAW_COMMON_STEPS[s.slice(1)][l] : s));
}

export function hasExportCard(kind: BusinessKindId): boolean {
  const p = RAW_KIND_GUIDES[kind]?.exportPotential;
  return p === 'HIGH' || p === 'MEDIUM';
}

/** Export card, or null when the business kind has little or no export potential (NONE / LOW). */
export function getExportCard(kind: BusinessKindId, language: string): ExportCardData | null {
  if (!hasExportCard(kind)) return null;
  const g = RAW_KIND_GUIDES[kind];
  const l = toL3(language);
  const schemes: SchemeLine[] = [];
  for (const r of g.subsidies) {
    if (!EXPORT_SCHEME_IDS.has(r.ref)) continue;
    const line = schemeLine(r.ref, r.eligible, r.note, l);
    if (line && !schemes.some((x) => x.id === line.id)) schemes.push(line);
  }
  const notes = g.exportNotes[l] ?? g.exportNotes.en ?? '';
  const firstSteps = basicsLines(l);
  const speech = [EXPORT_GUIDE_COPY.exportTitle[l], notes, ...firstSteps, EXPORT_GUIDE_COPY.indicative[l]].join(' ');
  return { potential: g.exportPotential as 'HIGH' | 'MEDIUM', notes, firstSteps, schemes, speech };
}

/** Start guide: every business kind has one. */
export function getStartGuide(kind: BusinessKindId, language: string): StartGuideData {
  const g = RAW_KIND_GUIDES[kind] ?? RAW_KIND_GUIDES.unknown;
  const k = RAW_KIND_GUIDES[kind] ? kind : 'unknown';
  const l = toL3(language);
  const steps = expandSteps(k, l);
  const schemes: SchemeLine[] = [];
  for (const r of g.subsidies) {
    if (EXPORT_SCHEME_IDS.has(r.ref)) continue;
    const line = schemeLine(r.ref, r.eligible, r.note, l);
    if (line && !schemes.some((x) => x.id === line.id)) schemes.push(line);
  }
  const speech = [EXPORT_GUIDE_COPY.guideTitle[l], ...steps.map((s, i) => `${i + 1}. ${s}`), EXPORT_GUIDE_COPY.indicative[l]].join(' ');
  return { steps, schemes, speech };
}

/** Every string the two sections can show for a kind and language. Used by the tests. */
export function allVisibleText(kind: BusinessKindId, language: string): string[] {
  const out: string[] = [];
  const guide = getStartGuide(kind, language);
  out.push(...guide.steps);
  for (const s of guide.schemes) out.push(s.name, s.text);
  const card = getExportCard(kind, language);
  if (card) {
    out.push(card.notes, ...card.firstSteps);
    for (const s of card.schemes) out.push(s.name, s.text);
  }
  return out;
}
