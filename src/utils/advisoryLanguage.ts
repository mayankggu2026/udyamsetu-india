import { buildNotSureAnswer, isOnTopicForRuleEngine } from './advisorPlainAnswers';
import { wantsEstimate } from './advisorRound6';
import type { LanguageCode } from '../types/msme.ts';
import { detectBusinessIntent, generalAdvice, licenceAnswer, loanAnswer, subsidyAnswer, type BusinessAdvisorContext } from './advisorBusinessAnswers';
import { assessSubsidyEligibility } from '../data/subsidyEligibility';
import { localizePolicyText } from '../data/homeL10n';
import { isNonLicenceTopic } from './advisorRound7';

export interface ResolvedAdvisoryLanguage {
  code: LanguageCode;
  name: string;
  nativeName: string;
  script: string;
  speechLang: string;
  detectedFromQuery: boolean;
}

interface LangMeta {
  code: LanguageCode;
  englishName: string;
  nativeName: string;
  script: string;
  speechLang: string;
  fallbackCode?: LanguageCode;
}

const LANG_META: Record<string, LangMeta> = {
  en: { code: 'en', englishName: 'English', nativeName: 'English', script: 'Latin', speechLang: 'en-IN' },
  hi: { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', script: 'Devanagari', speechLang: 'hi-IN' },
  bn: { code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা', script: 'Bengali-Assamese', speechLang: 'bn-IN' },
  mr: { code: 'mr', englishName: 'Marathi', nativeName: 'मराठी', script: 'Devanagari', speechLang: 'mr-IN' },
  te: { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', script: 'Telugu', speechLang: 'te-IN' },
  ta: { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', script: 'Tamil', speechLang: 'ta-IN' },
  gu: { code: 'gu', englishName: 'Gujarati', nativeName: 'ગુજરાતી', script: 'Gujarati', speechLang: 'gu-IN' },
  kn: { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', script: 'Kannada', speechLang: 'kn-IN' },
  ml: { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', script: 'Malayalam', speechLang: 'ml-IN' },
  pa: { code: 'pa', englishName: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', script: 'Gurmukhi', speechLang: 'pa-IN' },
  or: { code: 'or', englishName: 'Odia', nativeName: 'ଓଡ଼ିଆ', script: 'Odia', speechLang: 'or-IN' },
  as: { code: 'as', englishName: 'Assamese', nativeName: 'অসমীয়া', script: 'Bengali-Assamese', speechLang: 'as-IN', fallbackCode: 'bn' },
  ur: { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', script: 'Perso-Arabic', speechLang: 'ur-IN', fallbackCode: 'hi' },
  mai: { code: 'mai', englishName: 'Maithili', nativeName: 'मैथिली', script: 'Devanagari', speechLang: 'hi-IN', fallbackCode: 'hi' },
  sa: { code: 'sa', englishName: 'Sanskrit', nativeName: 'संस्कृतम्', script: 'Devanagari', speechLang: 'sa-IN', fallbackCode: 'hi' },
  sat: { code: 'sat', englishName: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', script: 'Ol Chiki', speechLang: 'bn-IN', fallbackCode: 'bn' },
  ne: { code: 'ne', englishName: 'Nepali', nativeName: 'नेपाली', script: 'Devanagari', speechLang: 'ne-NP', fallbackCode: 'hi' },
  sd: { code: 'sd', englishName: 'Sindhi', nativeName: 'سنڌي / सिन्धी', script: 'Arabic / Devanagari', speechLang: 'sd-IN', fallbackCode: 'hi' },
  kok: { code: 'kok', englishName: 'Konkani', nativeName: 'कोंकणी', script: 'Devanagari', speechLang: 'kok-IN', fallbackCode: 'mr' },
  doi: { code: 'doi', englishName: 'Dogri', nativeName: 'डोगरी', script: 'Devanagari', speechLang: 'hi-IN', fallbackCode: 'hi' },
  mni: { code: 'mni', englishName: 'Manipuri (Meitei)', nativeName: 'ꯃꯩꯇꯩꯂꯣꯟ', script: 'Meitei Mayek', speechLang: 'bn-IN', fallbackCode: 'bn' },
  brx: { code: 'brx', englishName: 'Bodo', nativeName: 'बड़ो', script: 'Devanagari', speechLang: 'hi-IN', fallbackCode: 'hi' },
  ks: { code: 'ks', englishName: 'Kashmiri', nativeName: 'कॉशुर / کٲشُر', script: 'Perso-Arabic / Devanagari', speechLang: 'ur-IN', fallbackCode: 'hi' },
};

function resolveSelfContainedLang(code?: string): { requested: LangMeta; effective: LangMeta } {
  const requested = (code && LANG_META[code]) || LANG_META.en;
  const effective = requested.fallbackCode ? (LANG_META[requested.fallbackCode] || LANG_META.en) : requested;
  return { requested, effective };
}

const SCRIPT_DETECTORS: Array<{
  regex: RegExp;
  code: LanguageCode;
  name: string;
  nativeName: string;
  script: string;
  speechLang: string;
}> = [
  { regex: /[\u0900-\u097F]/, code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', script: 'Devanagari', speechLang: 'hi-IN' },
  { regex: /[\u0980-\u09FF]/, code: 'bn', name: 'Bengali', nativeName: 'বাংলা', script: 'Bengali-Assamese', speechLang: 'bn-IN' },
  { regex: /[\u0C00-\u0C7F]/, code: 'te', name: 'Telugu', nativeName: 'తెలుగు', script: 'Telugu', speechLang: 'te-IN' },
  { regex: /[\u0B80-\u0BFF]/, code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', script: 'Tamil', speechLang: 'ta-IN' },
  { regex: /[\u0A80-\u0AFF]/, code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', script: 'Gujarati', speechLang: 'gu-IN' },
  { regex: /[\u0C80-\u0CFF]/, code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', script: 'Kannada', speechLang: 'kn-IN' },
  { regex: /[\u0D00-\u0D7F]/, code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', script: 'Malayalam', speechLang: 'ml-IN' },
  { regex: /[\u0A00-\u0A7F]/, code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', script: 'Gurmukhi', speechLang: 'pa-IN' },
  { regex: /[\u0B00-\u0B7F]/, code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', script: 'Odia', speechLang: 'or-IN' },
];

const ROMANIZED_HINDI_HINTS =
  /\b(kya|kaise|kitna|kitni|milega|milegi|chahiye|batao|bataye|batayein|kahan|kaun\s*sa|kaun\s*se|dastavez|kagaz|kholna|shuru\s+karna|madad\s+chahiye|vyapar|udyog|paise\s+chahiye)\b/i;

export function detectTextScriptLanguage(text: string): ResolvedAdvisoryLanguage | null {
  const clean = String(text || '').trim();
  if (!clean) return null;

  for (const detector of SCRIPT_DETECTORS) {
    if (detector.regex.test(clean)) {
      return {
        code: detector.code,
        name: detector.name,
        nativeName: detector.nativeName,
        script: detector.script,
        speechLang: detector.speechLang,
        detectedFromQuery: true,
      };
    }
  }

  if (ROMANIZED_HINDI_HINTS.test(clean)) {
    return {
      code: 'hi',
      name: 'Hindi',
      nativeName: 'हिन्दी',
      script: 'Devanagari',
      speechLang: 'hi-IN',
      detectedFromQuery: true,
    };
  }

  return null;
}

export function resolveEffectiveAdvisoryLanguage(input: {
  question?: string;
  languageCode?: string;
  languageName?: string;
  nativeName?: string;
  script?: string;
}): ResolvedAdvisoryLanguage {
  const reqCode = (input.languageCode || 'en') as LanguageCode;
  const { effective, requested } = resolveSelfContainedLang(reqCode);

  const isCallerEnglish =
    effective.code === 'en' &&
    (!input.languageName || input.languageName.toLowerCase() === 'english');

  if (isCallerEnglish && input.question) {
    const detected = detectTextScriptLanguage(input.question);
    if (detected) {
      return detected;
    }
  }

  return {
    code: effective.code,
    name: input.languageName && input.languageName !== 'English' ? input.languageName : effective.englishName,
    nativeName: input.nativeName && input.nativeName !== 'English' ? input.nativeName : effective.nativeName,
    script: input.script && effective.code !== 'en' ? input.script : effective.script,
    speechLang: requested.speechLang || effective.speechLang,
    detectedFromQuery: false,
  };
}

export interface AdvisoryFallbackBody {
  question?: string;
  languageCode?: string;
  languageName?: string;
  nativeName?: string;
  script?: string;
  /** Answer in the chosen screen language even if the question is typed in another script. */
  lockLanguage?: boolean;
  /** Business type and the figures the roadmap cards show. */
  business?: BusinessAdvisorContext;
  profile?: {
    stateCode?: string;
    category?: string;
    tier?: string;
    sector?: string;
    fixedCapexLakhs?: number;
    workingCapitalLakhs?: number;
    zone?: string;
  };
  statePolicy?: {
    code?: string;
    name?: string;
    policyName?: string;
    cisPercentSpecial?: number;
    interestSubsidyPercent?: number;
    sgstReimbursementPercent?: number;
    nodalAgency?: string;
    nodalPortal?: string;
  };
  stackingSummary?: {
    effectiveCapitalSubsidyLakhs?: number;
    totalFiveYearRevenueBenefitLakhs?: number;
    totalBankExposureLakhs?: number;
    cgtmseCoveragePercent?: number;
  };
}

function isDocumentOrSetupQuestion(q: string): boolean {
  return /(document|noc|registration|udyam|gst|land|clu|na\b|license|licence|pollution|spcb|fssai|दस्तावेज़|दस्तावेज|कागज|कागज़|रजिस्ट्रेशन|लाइसेंस|प्रदूषण|ज़मीन|जमीन|उद्यम|जीएसटी|कैसे शुरू|नियम|पंजीकरण)/i.test(
    q
  );
}

export function buildLocalizedRuleBasedAdvisory(body: AdvisoryFallbackBody): string {
  const lang = body.lockLanguage
    ? (() => {
        const meta = resolveSelfContainedLang(body.languageCode);
        return { code: meta.effective.code, name: meta.effective.englishName, nativeName: meta.effective.nativeName, script: meta.effective.script, speechLang: meta.requested.speechLang, detectedFromQuery: false };
      })()
    : resolveEffectiveAdvisoryLanguage({
    question: body.question,
    languageCode: body.languageCode,
    languageName: body.languageName,
    nativeName: body.nativeName,
    script: body.script,
  });

  const isDocQuery = isDocumentOrSetupQuestion(body.question || '');
  const stateName = body.statePolicy?.name ?? 'आपके चयनित राज्य/केंद्र शासित प्रदेश';
  const enStateName = body.statePolicy?.name ?? 'your selected State/UT';
  const policyName = localizePolicyText(body.statePolicy?.policyName ?? 'State MSME Policy', body.statePolicy?.code ?? '', body.statePolicy?.name ?? '', body.languageCode || 'en');
  const capSubsidy = (body.stackingSummary?.effectiveCapitalSubsidyLakhs ?? 0).toFixed(2);
  const revBenefit = (body.stackingSummary?.totalFiveYearRevenueBenefitLakhs ?? 0).toFixed(2);
  const exposure = (body.stackingSummary?.totalBankExposureLakhs ?? 0).toFixed(2);
  const cgtmse = body.stackingSummary?.cgtmseCoveragePercent ?? 75;
  const interestPct = body.statePolicy?.interestSubsidyPercent ?? 5;
  const sgstPct = body.statePolicy?.sgstReimbursementPercent ?? 75;
  const nodalAgency = localizePolicyText(body.statePolicy?.nodalAgency ?? 'जिला उद्योग केंद्र (DIC)', body.statePolicy?.code ?? '', body.statePolicy?.name ?? '', body.languageCode || 'en');
  const tier = body.profile?.tier ?? 'Micro';
  const category = body.profile?.category ?? 'General';
  const sector = body.profile?.sector ?? 'Manufacturing';

  // Off-topic question: give a short honest "not sure" instead of a long essay.
  if (
    body.question &&
    body.question.trim() &&
    (lang.code === 'en' || lang.code === 'hi' || lang.code === 'mr') &&
    !isOnTopicForRuleEngine(body.question)
  ) {
    return buildNotSureAnswer(lang.code, body.question, body.statePolicy?.name);
  }

  // English, Hindi and Marathi get short plain answers that know the business type (no generic essay).
  if (lang.code === 'en' || lang.code === 'hi' || lang.code === 'mr') {
    const kind = body.business?.kind ?? 'unknown';
    const ctx: BusinessAdvisorContext = {
      ...(body.business ?? {}),
      kind,
      eligibility: body.business?.eligibility ?? (body.business ? assessSubsidyEligibility(kind) : 'check'),
      capitalLakhs: body.business?.capitalLakhs ?? body.stackingSummary?.effectiveCapitalSubsidyLakhs,
      stateFiveYearLakhs: body.business?.stateFiveYearLakhs ?? body.stackingSummary?.totalFiveYearRevenueBenefitLakhs,
      loanLakhs: body.business?.loanLakhs ?? body.stackingSummary?.totalBankExposureLakhs,
      cgtmsePercent: body.business?.cgtmsePercent ?? body.stackingSummary?.cgtmseCoveragePercent,
      stateName: body.business?.stateName ?? body.statePolicy?.name,
    };
    const intent = detectBusinessIntent(body.question || '') ?? (isDocQuery ? 'licence' : null);
    // ROUND 7: a question about Udyam, the DIC, bank papers or PMEGP rules that names no licence never gets the licence card.
    if (intent === 'licence' && isNonLicenceTopic(body.question || '')) return buildNotSureAnswer(lang.code, body.question || '', body.statePolicy?.name);
    if (intent === 'licence') return licenceAnswer(lang.code, ctx).answer;
    // ROUND 6: a how / when / why / what-is question without an amount cue never gets the estimate box.
    if ((intent === 'subsidy' || intent === 'loan') && !wantsEstimate(body.question || '')) return buildNotSureAnswer(lang.code, body.question || '', body.statePolicy?.name);
    if (intent === 'subsidy') return subsidyAnswer(lang.code, ctx).answer;
    if (intent === 'loan') return loanAnswer(lang.code, ctx).answer;
    return generalAdvice(lang.code, ctx);
  }

  switch (lang.code) {
    case 'bn':
      return [
        `${enStateName}-এ ${tier} ${sector} (${category}) ইউনিটের জন্য সরকারি নির্দেশিকা:`,
        `1. মূলধন ও রাজ্য ভর্তুকি (${policyName}): আনুমানিক মূলধন ভর্তুকি ₹${capSubsidy} লক্ষ এবং ৫ বছরে সুদ (${interestPct}%), নেট SGST (${sgstPct}%), স্ট্যাম্প ডিউটি ও বিদ্যুৎ ছাড় সহ ₹${revBenefit} লক্ষ সুবিধা প্রযোজ্য।`,
        `2. জামানত-মুক্ত ব্যাংক ঋণ: ₹${exposure} লক্ষ ঋণের জন্য CGTMSE (${cgtmse}% কভার) এবং RBI-এর ₹১০ লক্ষ পর্যন্ত জামানত-মুক্ত ঋণ সুবিধা ব্যবহার করুন।`,
        `3. পরবর্তী পদক্ষেপ: বিনামূল্যে Udyam, GST প্রফর্মা ইনভয়েস, SPCB/FSSAI NOC ও ৫-বছরের DPR সহ ${body.statePolicy?.nodalAgency ?? 'জেলা শিল্প কেন্দ্র (DIC)'} বা JanSamarth পোর্টালে আবেদন করুন।`,
      ].join('\n\n');

    case 'te':
      return [
        `${enStateName} లో ${tier} ${sector} (${category}) యూనిట్ కోసం సలహా:`,
        `1. కేంద్ర + రాష్ట్ర రాయితీ (${policyName}): అంచనా క్యాపిటల్ సబ్సిడీ ₹${capSubsidy} లక్షలు మరియు 5 ఏళ్లలో వడ్డీ (${interestPct}%), SGST (${sgstPct}%), స్టాంప్ డ్యూటీ ద్వారా ₹${revBenefit} లక్షల ఆదా లభిస్తుంది.`,
        `2. కొల్లేటరల్ లేని బ్యాంక్ రుణం: ₹${exposure} లక్షల రుణానికి CGTMSE (${cgtmse}% కవర్) మరియు ₹10 లక్షల వరకు RBI కొల్లేటరల్ మినహాయింపు ఉపయోగించండి.`,
        `3. తదుపరి చర్య: ఉచిత Udyam, GST ప్రొఫార్మా ఇన్వాయిస్, NOCలు మరియు 5-ఏళ్ల DPRతో ${body.statePolicy?.nodalAgency ?? 'జిల్లా పరిశ్రమల కేంద్రం (DIC)'} లేదా JanSamarth లో దరఖాస్తు చేయండి.`,
      ].join('\n\n');

    case 'ta':
      return [
        `${enStateName} மாநிலத்தில் ${tier} ${sector} (${category}) தொழிலுக்கான வழிகாட்டி:`,
        `1. மத்திய + மாநில மானியம் (${policyName}): மதிப்பிடப்பட்ட மூலதன மானியம் ₹${capSubsidy} லட்சம் மற்றும் 5 ஆண்டுகளில் வட்டி மானியம் (${interestPct}%), SGST (${sgstPct}%), முத்திரைத்தாள் சலுகை மூலம் ₹${revBenefit} லட்சம் பயன் கிடைக்கும்.`,
        `2. பிணையமற்ற வங்கிக் கடன்: ₹${exposure} லட்சம் கடனுக்கு CGTMSE (${cgtmse}% உத்தரவாதம்) மற்றும் RBI ₹10 லட்சம் பிணைய விலக்கு விதியைப் பயன்படுத்தவும்.`,
        `3. அடுத்த படி: இலவச Udyam பதிவு, GST இயந்திர விலைப்பட்டியல், NOC மற்றும் 5-ஆண்டு DPR உடன் ${body.statePolicy?.nodalAgency ?? 'மாவட்ட தொழில் மையம் (DIC)'} அல்லது JanSamarth தளத்தில் விண்ணப்பிக்கவும்.`,
      ].join('\n\n');

    case 'gu':
      return [
        `${enStateName} માં ${tier} ${sector} (${category}) એકમ માટે માર્ગદર્શન:`,
        `1. કેન્દ્ર + રાજ્ય સબસિડી (${policyName}): અંદાજિત કેપિટલ સબસિડી ₹${capSubsidy} લાખ અને 5 વર્ષમાં વ્યાજ (${interestPct}%), SGST (${sgstPct}%), સ્ટેમ્પ ડ્યુટી અને વીજ રાહત દ્વારા ₹${revBenefit} લાખનો લાભ મળવાપાત્ર છે.`,
        `2. ગેરંટી વિના બેંક લોન: ₹${exposure} લાખની લોન માટે CGTMSE (${cgtmse}% કવર) અને RBI ₹10 લાખની કોલેટરલ-મુક્ત જોગવાઈનો લાભ લો.`,
        `3. આગળનું પગલું: મફત Udyam, GST મશીનરી ક્વોટેશન, જરૂરી NOC અને 5-વર્ષના DPR સાથે ${body.statePolicy?.nodalAgency ?? 'જિલ્લા ઉદ્યોગ કેન્દ્ર (DIC)'} અથવા JanSamarth પોર્ટલ પર અરજી કરો.`,
      ].join('\n\n');

    case 'kn':
      return [
        `${enStateName} ನಲ್ಲಿ ${tier} ${sector} (${category}) ಘಟಕಕ್ಕಾಗಿ ಮಾರ್ಗದರ್ಶಿ:`,
        `1. ಕೇಂದ್ರ + ರಾಜ್ಯ ಸಬ್ಸಿಡಿ (${policyName}): ಅಂದಾಜು ಬಂಡವಾಳ ಸಬ್ಸಿಡಿ ₹${capSubsidy} ಲಕ್ಷ ಮತ್ತು 5 ವರ್ಷಗಳಲ್ಲಿ ಬಡ್ಡಿ (${interestPct}%), SGST (${sgstPct}%) ರಿಯಾಯಿತಿ ಮೂಲಕ ₹${revBenefit} ಲಕ್ಷ ಪ್ರಯೋಜನ ಲಭ್ಯವಿದೆ.`,
        `2. ಅಡಮಾನ ರಹಿತ ಬ್ಯಾಂಕ್ ಸಾಲ: ₹${exposure} ಲಕ್ಷ ಸಾಲಕ್ಕೆ CGTMSE (${cgtmse}% ಕವರ್) ಮತ್ತು RBI ₹10 ಲಕ್ಷದವರೆಗಿನ ನಿಯಮ ಬಳಸಿ.`,
        `3. ಮುಂದಿನ ಕ್ರಮ: ಉಚಿತ Udyam, GST ಕೊಟೇಶನ್, NOCಗಳು ಮತ್ತು 5-ವರ್ಷದ DPR ನೊಂದಿಗೆ ${body.statePolicy?.nodalAgency ?? 'ಜಿಲ್ಲಾ ಕೈಗಾರಿಕಾ ಕೇಂದ್ರ (DIC)'} ಅಥವಾ JanSamarth ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.`,
      ].join('\n\n');

    case 'ml':
      return [
        `${enStateName}-ൽ ${tier} ${sector} (${category}) യൂണിറ്റിനുള്ള മാർഗ്ഗനിർദ്ദേശം:`,
        `1. കേന്ദ്ര + സംസ്ഥാന സബ്‌സിഡി (${policyName}): ഏകദേശ മൂലധന സബ്‌സിഡി ₹${capSubsidy} ലക്ഷവും 5 വർഷത്തിൽ പലിശ (${interestPct}%), SGST (${sgstPct}%) ഇളവുകളിലൂടെ ₹${revBenefit} ലക്ഷവും ലഭിക്കും.`,
        `2. ഈടില്ലാത്ത ബാങ്ക് വായ്പ: ₹${exposure} ലക്ഷം വായ്പയ്ക്ക് CGTMSE (${cgtmse}% കവർ) കൂടാതെ RBI-യുടെ ₹10 ലക്ഷം വരെയുള്ള ഈട് ഇളവും ഉപയോഗിക്കുക.`,
        `3. അടുത്ത ഘട്ടം: സൗജന്യ Udyam, GST ഇൻവോയ്‌സ്, NOC, 5-വർഷത്തെ DPR എന്നിവയുമായി ${body.statePolicy?.nodalAgency ?? 'ജില്ലാ വ്യവസായ കേന്ദ്രം (DIC)'} അല്ലെങ്കിൽ JanSamarth പോർട്ടലിൽ അപേക്ഷിക്കുക.`,
      ].join('\n\n');

    case 'pa':
      return [
        `${enStateName} ਵਿੱਚ ${tier} ${sector} (${category}) ਯੂਨਿਟ ਲਈ ਸਲਾਹ:`,
        `1. ਕੇਂਦਰ + ਰਾਜ ਸਬਸਿਡੀ (${policyName}): ਅੰਦਾਜ਼ਨ ਕੈਪੀਟਲ ਸਬਸਿਡੀ ₹${capSubsidy} ਲੱਖ ਅਤੇ 5 ਸਾਲਾਂ ਵਿੱਚ ਵਿਆਜ (${interestPct}%), SGST (${sgstPct}%) ਛੋਟ ਨਾਲ ₹${revBenefit} ਲੱਖ ਲਾਭ ਮਿਲ ਸਕਦਾ ਹੈ।`,
        `2. ਬਿਨਾਂ ਗਾਰੰਟੀ ਬੈਂਕ ਲੋਨ: ₹${exposure} ਲੱਖ ਕਰਜ਼ੇ ਲਈ CGTMSE (${cgtmse}% ਕਵਰ) ਅਤੇ RBI ਦੇ ₹10 ਲੱਖ ਤੱਕ ਬਿਨਾਂ ਜ਼ਮਾਨਤ ਨਿਯਮ ਦੀ ਵਰਤੋਂ ਕਰੋ।`,
        `3. ਅਗਲਾ ਕਦਮ: ਮੁਫ਼ਤ Udyam, GST ਮਸ਼ੀਨਰੀ ਕੋਟੇਸ਼ਨ, NOC ਅਤੇ 5-ਸਾਲਾ DPR ਸਮੇਤ ${body.statePolicy?.nodalAgency ?? 'ਜ਼ਿਲ੍ਹਾ ਉਦਯੋਗ ਕੇਂਦਰ (DIC)'} ਜਾਂ JanSamarth ਪੋਰਟਲ 'ਤੇ ਅਰਜ਼ੀ ਦਿਓ।`,
      ].join('\n\n');

    case 'or':
      return [
        `${enStateName} ରେ ${tier} ${sector} (${category}) ୟୁନିଟ୍ ପାଇଁ ପରାମର୍ଶ:`,
        `1. କେନ୍ଦ୍ର + ରାଜ୍ୟ ସବସିଡି (${policyName}): ଆନୁମାନିକ ପୁଞ୍ଜି ସବସିଡି ₹${capSubsidy} ଲକ୍ଷ ଏବଂ 5 ବର୍ଷରେ ସୁଧ (${interestPct}%), SGST (${sgstPct}%) ରିହାତି ମାଧ୍ୟମରେ ₹${revBenefit} ଲକ୍ଷ ଲାଭ ମିଳିବ।`,
        `2. ବିନା ବନ୍ଧକ ବ୍ୟାଙ୍କ ଋଣ: ₹${exposure} ଲକ୍ଷ ଋଣ ପାଇଁ CGTMSE (${cgtmse}% କଭର୍) ଏବଂ RBI ₹10 ଲକ୍ଷ ପର୍ଯ୍ୟନ୍ତ ବିନା ବନ୍ଧକ ନିୟମ ବ୍ୟବହାର କରନ୍ତୁ।`,
        `3. ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ: ମାଗଣା Udyam, GST କୋଟେସନ୍, NOC ଏବଂ 5-ବର୍ଷୀୟ DPR ସହ ${body.statePolicy?.nodalAgency ?? 'ଜିଲ୍ଲା ଶିଳ୍ପ କେନ୍ଦ୍ର (DIC)'} କିମ୍ବା JanSamarth ପୋର୍ଟାଲରେ ଆବେଦନ କରନ୍ତୁ।`,
      ].join('\n\n');

    default:
      if (isDocQuery) {
        return [
          `Setup Documents & NOCs for ${tier} ${sector} (${category}) in ${enStateName}:`,
          `1. Identity & Free Udyam: PAN, Aadhaar, Business Current Account, and ₹0 Udyam Registration on udyamregistration.gov.in.`,
          `2. Land, NOCs & GST: Registered Rent Agreement / Land Title + Landlord NOC, Shop & Establishment License, State Pollution Control Board CTE/CTO, FSSAI (if agri/food), and GSTIN.`,
          `3. Finance Submission: Prepare GST Machinery Proforma Invoices and a 5-Year Bankable DPR, then apply via ${body.statePolicy?.nodalAgency ?? 'State DIC Single Window'} or JanSamarth / PMEGP (CGTMSE ${cgtmse}% collateral-free cover).`,
        ].join('\n\n');
      }
      return [
        `Grounded Advisory for ${tier} ${sector} (${category}) in ${enStateName}:`,
        `1. Capital & Revenue Stacking: Under Central + ${policyName}, your estimated Capital Subsidy is ₹${capSubsidy} Lakh, plus ₹${revBenefit} Lakh in 5-year State Interest (${interestPct}% p.a.), Net SGST (${sgstPct}%), Stamp Duty, and Power savings.`,
        `2. Collateral-Free Bank Finance: For total bank exposure of ₹${exposure} Lakh, invoke CGTMSE (${cgtmse}% guarantee cover up to ₹5 Crore) and RBI Master Direction mandatory collateral waiver up to ₹10 Lakh.`,
        `3. Next Action: Keep Udyam Registration, GST Proforma Invoices, and Bankable 5-Year DPR ready and submit through ${body.statePolicy?.nodalAgency ?? 'your State DIC Single Window'} or JanSamarth / PMEGP portal.`,
      ].join('\n\n');
  }
}

export function buildLocalizedSearchFallback(stateName: string, languageCode?: string): string {
  const { effective } = resolveSelfContainedLang(languageCode || 'en');
  if (effective.code === 'hi') {
    return `लाइव वेब खोज इस समय धीमी या अनुपलब्ध है। कृपया नीचे दिए गए ${stateName} और केंद्रीय MSME नीति विवरण व आधिकारिक पोर्टल लिंक देखें।`;
  }
  if (effective.code === 'bn') {
    return `লাইভ ওয়েব অনুসন্ধান এই মুহূর্তে অনুপলব্ধ। অনুগ্রহ করে নিচের ${stateName} এবং কেন্দ্রীয় MSME নীতির বিবরণ দেখুন।`;
  }
  if (effective.code === 'mr') {
    return `थेट वेब शोध सध्या उपलब्ध नाही. कृपया खालील ${stateName} आणि केंद्रीय MSME धोरण माहिती व पोर्टल दुवे पहा.`;
  }
  return `Live web search timed out or is unavailable right now. Review verified Central & ${stateName} MSME policy windows and portal links below.`;
}
