/**
 * Is a business probably eligible for the capital subsidy and state incentives we show?
 *
 * Why this exists: the subsidy engine works out a rupee figure for every business. But
 * the schemes do not cover every activity. The rules below come from official sources
 * and are deliberately conservative ("usually", "confirm with DIC"):
 *
 *  - PMEGP (KVIC, kviconline.gov.in): for NEW manufacturing units (project cost up to
 *    Rs 50 lakh) and service units (up to Rs 20 lakh). Its negative list excludes farming
 *    and animal rearing (poultry, piggery, fisheries, ...), rural transport, meat and
 *    tobacco. Shops that only buy and sell goods (no manufacturing or value addition)
 *    are not the target of the scheme; trading outlets are allowed only in a few special
 *    areas (North-East, LWE districts, A&N) under a separate cap.
 *  - PMFME (pmfme.mofpi.gov.in): food-PROCESSING units, 35% credit-linked subsidy up to
 *    Rs 10 lakh per unit; new enterprises only for the district's ODOP product.
 *  - State capital subsidies and SGST/interest benefits come from each state's industrial
 *    policy, which mostly targets manufacturing and services units, so trading shops are
 *    usually outside them too.
 *
 * Where we cannot tell, the answer is "check": we show a figure only with the plain
 * label "only if you are eligible".
 */
import type { BusinessKindId } from './businessLicences';

export type SubsidyEligibility = 'likely' | 'check' | 'notUsually';

/** The PMEGP project-cost ceilings (Rs lakh). Above these PMEGP margin money is not available. */
export const PMEGP_MANUFACTURING_CEILING_LAKHS = 50;
export const PMEGP_SERVICE_CEILING_LAKHS = 20;

/** Safety limit: shown subsidy (capital + 5-year state savings) never exceeds this share of project cost. */
export const DISPLAY_BENEFIT_CAP_PERCENT = 40;

const NOT_USUALLY: BusinessKindId[] = [
  'pharmaRetail',
  'pharmaWholesale',
  'retail',
  'onlineSelling',
  'jewellery',
  'animalFarm',
  'organic',
  'agriInputs',
  'cropFarm',
  'transport',
  'passengerVehicle',
];

const LIKELY: BusinessKindId[] = [
  'pharmaManufacturing',
  'food',
  'restaurant',
  'cloudKitchen',
  'salon',
  'tailoring',
  'manufacturing',
  'ayushCosmetics',
  'printing',
  'handloom',
  'repairShop',
  'autoGarage',
  'localService',
];

export function assessSubsidyEligibility(kind: BusinessKindId): SubsidyEligibility {
  if (NOT_USUALLY.includes(kind)) return 'notUsually';
  if (LIKELY.includes(kind)) return 'likely';
  return 'check';
}

type Lang3 = { en: string; hi: string; mr: string };

export const ELIGIBILITY_TEXT: Record<
  SubsidyEligibility,
  { headline: Lang3; body: Lang3 }
> = {
  notUsually: {
    headline: {
      en: 'Not usually eligible: check with DIC',
      hi: 'आमतौर पर पात्र नहीं: DIC से पूछें',
      mr: 'सहसा पात्र नाही: DIC कडे विचारा',
    },
    body: {
      en: 'Subsidy schemes such as PMEGP and PMFME usually do not cover this kind of activity (shops that only buy and sell, farm and animal rearing, transport). So we are not showing a subsidy amount. Ask your District Industries Centre which scheme applies, and ask your bank about a MUDRA loan, which is a loan and not a subsidy. Animal husbandry and fisheries departments run their own schemes for farms.',
      hi: 'PMEGP और PMFME जैसी सब्सिडी योजनाएँ आमतौर पर इस तरह के काम को कवर नहीं करतीं (सिर्फ़ खरीद-बिक्री की दुकान, खेती-पशुपालन, परिवहन)। इसलिए हम सब्सिडी की रकम नहीं दिखा रहे। कौन-सी योजना लागू है, यह जिला उद्योग केंद्र से पूछें, और बैंक से मुद्रा लोन के बारे में पूछें, जो लोन है, सब्सिडी नहीं। फार्म के लिए पशुपालन और मत्स्य विभाग की अपनी योजनाएँ होती हैं।',
      mr: 'PMEGP आणि PMFME सारख्या अनुदान योजना सहसा या प्रकारच्या कामाला लागू होत नाहीत (फक्त खरेदी-विक्रीचे दुकान, शेती-पशुपालन, वाहतूक). म्हणून आम्ही अनुदानाची रक्कम दाखवत नाही. कोणती योजना लागू आहे ते जिल्हा उद्योग केंद्राकडे विचारा, आणि बँकेकडे मुद्रा कर्जाबद्दल विचारा, ते कर्ज आहे, अनुदान नाही. फार्मसाठी पशुसंवर्धन आणि मत्स्य विभागाच्या स्वतःच्या योजना असतात.',
    },
  },
  check: {
    headline: {
      en: 'Only if you are eligible',
      hi: 'केवल अगर आप पात्र हों',
      mr: 'फक्त तुम्ही पात्र असाल तर',
    },
    body: {
      en: 'We could not confirm that this activity is covered, so the figures below are only what you could get if you are eligible. Confirm with your District Industries Centre before you plan around them.',
      hi: 'हम पक्का नहीं कर पाए कि यह काम योजना में आता है, इसलिए नीचे की रकम तभी मिल सकती है जब आप पात्र हों। इन पर योजना बनाने से पहले जिला उद्योग केंद्र से पुष्टि करें।',
      mr: 'हे काम योजनेत येते की नाही याची आम्हाला खात्री करता आली नाही, म्हणून खालील रक्कम तुम्ही पात्र असाल तरच मिळू शकते. यावर नियोजन करण्यापूर्वी जिल्हा उद्योग केंद्राकडे खात्री करा.',
    },
  },
  likely: {
    headline: {
      en: 'Possible, if you meet the scheme rules',
      hi: 'संभव, अगर आप योजना के नियम पूरे करें',
      mr: 'शक्य, तुम्ही योजनेचे नियम पूर्ण केल्यास',
    },
    body: {
      en: 'These are indicative estimates, not a promise. The scheme decides the final amount after it checks your project.',
      hi: 'ये अनुमान हैं, वादा नहीं। अंतिम रकम योजना आपके प्रोजेक्ट की जाँच के बाद तय करती है।',
      mr: 'हे अंदाज आहेत, वचन नाही. अंतिम रक्कम योजना तुमचा प्रकल्प तपासल्यानंतर ठरवते.',
    },
  },
};

/** Shown instead of any rupee figure when we did not recognise the activity (Round 3: no figure for an unrecognised business). */
export const UNRECOGNISED_TEXT: { headline: Lang3; body: Lang3 } = {
  headline: {
    en: 'Check with DIC: we did not recognise this activity',
    hi: 'DIC से पूछें: हम इस काम को पहचान नहीं पाए',
    mr: 'DIC कडे विचारा: आम्ही हे काम ओळखू शकलो नाही',
  },
  body: {
    en: 'We could not match your idea to a known kind of business, so we are not showing a subsidy amount. Tap the closest kind of business on the screen, or ask your District Industries Centre which scheme covers it. A bank loan is still possible; the bank decides.',
    hi: 'हम आपके काम को किसी जानी-पहचानी श्रेणी से नहीं मिला पाए, इसलिए हम सब्सिडी की रकम नहीं दिखा रहे। स्क्रीन पर सबसे नज़दीकी श्रेणी चुनें, या जिला उद्योग केंद्र से पूछें कि कौन-सी योजना लागू है। बैंक लोन फिर भी संभव है; फ़ैसला बैंक करता है।',
    mr: 'आम्ही तुमचे काम ओळखीच्या कोणत्याही प्रकारात बसवू शकलो नाही, म्हणून अनुदानाची रक्कम दाखवत नाही. स्क्रीनवरील सर्वात जवळचा प्रकार निवडा, किंवा कोणती योजना लागू आहे ते जिल्हा उद्योग केंद्राकडे विचारा. बँक कर्ज तरीही शक्य आहे; निर्णय बँक घेते.',
  },
};

/** Wording shown instead of a subsidy figure when the project is above the PMEGP limit. */
export function aboveLimitText(ceilingLakhs: number): { headline: Lang3; body: Lang3 } {
  return {
    headline: {
      en: 'Subsidy depends on scheme limits: check with DIC',
      hi: 'सब्सिडी योजना की सीमाओं पर निर्भर है: DIC से पूछें',
      mr: 'अनुदान योजनेच्या मर्यादांवर अवलंबून आहे: DIC कडे विचारा',
    },
    body: {
      en: `Your project is bigger than the PMEGP project limit (about ₹${ceilingLakhs} lakh), so PMEGP margin money is not available for it, and state schemes have their own limits. We are not showing a subsidy amount. Ask your District Industries Centre which scheme fits a project of this size. A bank loan is still possible; the bank decides.`,
      hi: `आपका प्रोजेक्ट PMEGP की प्रोजेक्ट सीमा (लगभग ₹${ceilingLakhs} लाख) से बड़ा है, इसलिए इस पर PMEGP मार्जिन मनी नहीं मिलेगी, और राज्य योजनाओं की अपनी सीमाएँ होती हैं। इसलिए हम सब्सिडी की रकम नहीं दिखा रहे। इतने बड़े प्रोजेक्ट के लिए कौन-सी योजना सही है, यह जिला उद्योग केंद्र से पूछें। बैंक लोन फिर भी संभव है; फ़ैसला बैंक करता है।`,
      mr: `तुमचा प्रकल्प PMEGP च्या प्रकल्प मर्यादेपेक्षा (सुमारे ₹${ceilingLakhs} लाख) मोठा आहे, म्हणून त्यावर PMEGP मार्जिन मनी मिळणार नाही, आणि राज्य योजनांच्या स्वतःच्या मर्यादा असतात. म्हणून आम्ही अनुदानाची रक्कम दाखवत नाही. एवढ्या मोठ्या प्रकल्पासाठी कोणती योजना योग्य आहे ते जिल्हा उद्योग केंद्राकडे विचारा. बँक कर्ज तरीही शक्य आहे; निर्णय बँक घेते.`,
    },
  };
}

/** The PMEGP project-cost ceiling that applies to this kind of business (Rs lakh). */
export function pmegpCeilingFor(kind: BusinessKindId): number {
  const serviceLike = kind === 'repairShop' || kind === 'autoGarage' || kind === 'cyberCafe' || kind === 'drivingSchool' || kind === 'salon' || kind === 'localService' || kind === 'restaurant' || kind === 'cloudKitchen';
  return serviceLike ? PMEGP_SERVICE_CEILING_LAKHS : PMEGP_MANUFACTURING_CEILING_LAKHS;
}

/** Extra note when the project is above the PMEGP ceilings. */
export function pmegpCeilingNote(totalLakhs: number, kind: BusinessKindId): Lang3 | null {
  const ceiling = pmegpCeilingFor(kind);
  if (totalLakhs <= ceiling) return null;
  return {
    en: `Your budget is above the PMEGP project limit (about ₹${ceiling} lakh), so PMEGP margin money is not available for the full amount. State subsidy depends on your state policy.`,
    hi: `आपका बजट PMEGP की प्रोजेक्ट सीमा (लगभग ₹${ceiling} लाख) से ऊपर है, इसलिए पूरी रकम पर PMEGP मार्जिन मनी नहीं मिलेगी। राज्य सब्सिडी आपके राज्य की नीति पर निर्भर है।`,
    mr: `तुमचे बजेट PMEGP च्या प्रकल्प मर्यादेपेक्षा (सुमारे ₹${ceiling} लाख) जास्त आहे, म्हणून पूर्ण रकमेवर PMEGP मार्जिन मनी मिळणार नाही. राज्य अनुदान तुमच्या राज्याच्या धोरणावर अवलंबून आहे.`,
  };
}

export interface DisplayEconomics {
  eligibility: SubsidyEligibility;
  /** Capital subsidy to show in lakhs (0 when not usually eligible). */
  capitalLakhs: number;
  /** Possible 5-year state savings to show in lakhs (0 when not usually eligible). */
  stateFiveYearLakhs: number;
  /** True when the safety cap reduced the figures. */
  capped: boolean;
  /**
   * True when the project is bigger than the PMEGP project-cost limit for this kind of business.
   * We then show NO subsidy amount, only "depends on scheme limits", because the central margin money
   * is not available above the limit and state limits differ.
   */
  aboveSchemeLimit: boolean;
  /** The PMEGP project-cost limit (Rs lakh) that was compared with the project. */
  schemeCeilingLakhs: number;
  /** Bank loan estimate in lakhs. */
  loanLakhs: number;
  /** Own share in lakhs and percent. */
  ownShareLakhs: number;
  ownSharePercent: number;
  /** One monthly instalment (rupees) on the term loan. */
  emiInr: number;
}

interface EconomicsInput {
  eligibility: SubsidyEligibility;
  /** Business type; picks the PMEGP ceiling (manufacturing Rs 50 lakh, service Rs 20 lakh). */
  kind?: BusinessKindId;
  totalLakhs: number;
  fixedCapexLakhs: number;
  workingCapitalLakhs: number;
  loanTenureYears: number;
  interestRatePercent: number;
  stacking: {
    effectiveCapitalSubsidyLakhs: number;
    totalFiveYearRevenueBenefitLakhs: number;
    promoterContributionPercent: number;
  };
  /** Own-share percent a bank usually asks when no subsidy scheme applies. */
  standardOwnSharePercent: number;
}

function emi(principalLakhs: number, years: number, ratePercent: number): number {
  const principal = Math.max(0, principalLakhs) * 100000;
  if (principal <= 0) return 0;
  const months = Math.max(12, years * 12);
  const r = ratePercent / 12 / 100;
  if (r <= 0) return Math.round(principal / months);
  const f = Math.pow(1 + r, months);
  return Math.round((principal * r * f) / (f - 1));
}

/**
 * The figures the home screen shows, adjusted for eligibility and the safety cap.
 * The loan estimate is the bank loan BEFORE any subsidy (a subsidy, if you get one,
 * is credited to the loan account later), so it does not change with the subsidy.
 */
export function buildDisplayEconomics(i: EconomicsInput): DisplayEconomics {
  const notUsually = i.eligibility === 'notUsually';
  const ownPct = notUsually ? i.standardOwnSharePercent : i.stacking.promoterContributionPercent;
  const own = Number(((i.totalLakhs * ownPct) / 100).toFixed(2));
  const termLoan = Math.max(0, i.fixedCapexLakhs * (1 - ownPct / 100));
  const wcLoan = Math.max(0, i.workingCapitalLakhs * (1 - ownPct / 100));
  const loanFields = {
    loanLakhs: Number((termLoan + wcLoan).toFixed(2)),
    ownShareLakhs: own,
    ownSharePercent: ownPct,
    emiInr: emi(termLoan, i.loanTenureYears, i.interestRatePercent),
  };

  const schemeCeilingLakhs = pmegpCeilingFor(i.kind ?? 'manufacturing');
  if (notUsually || i.kind === 'unknown') {
    return { eligibility: i.eligibility, capitalLakhs: 0, stateFiveYearLakhs: 0, capped: false, aboveSchemeLimit: false, schemeCeilingLakhs, ...loanFields };
  }
  if (i.totalLakhs > schemeCeilingLakhs) {
    // Large project: never show a big subsidy figure we cannot stand behind.
    return { eligibility: i.eligibility, capitalLakhs: 0, stateFiveYearLakhs: 0, capped: false, aboveSchemeLimit: true, schemeCeilingLakhs, ...loanFields };
  }

  const cap = (i.totalLakhs * DISPLAY_BENEFIT_CAP_PERCENT) / 100;
  let capital = i.stacking.effectiveCapitalSubsidyLakhs;
  let state = i.stacking.totalFiveYearRevenueBenefitLakhs;
  let capped = false;
  if (capital > cap) {
    capital = cap;
    capped = true;
  }
  if (capital + state > cap) {
    state = Math.max(0, cap - capital);
    capped = true;
  }
  return {
    eligibility: i.eligibility,
    capitalLakhs: Number(capital.toFixed(2)),
    stateFiveYearLakhs: Number(state.toFixed(2)),
    capped,
    aboveSchemeLimit: false,
    schemeCeilingLakhs,
    ...loanFields,
  };
}
