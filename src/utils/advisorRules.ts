import { sellingRuleFront, type SellingRuleId } from './advisorSelling';
import {
  buyBeforeSanctionAnswer,
  doubleDipAnswer,
  freeRegistrationAnswer,
  preSanctionMachineryAnswer,
  toRuleLang,
  LOCALIZED_FOOTER,
} from '../data/advisorRuleTranslations';
import { euphemismBribeAnswer, processAnswerFor } from './advisorRound6';
import { round7Front, faqR7, boughtAlreadyAsk } from './advisorRound7';
import { normalizeIndicDigits } from './voiceProfileParser';
import { localizePolicyText } from '../data/homeL10n';
import { analyzeSafety } from './advisorSafety';
import { analyzeRisk, riskAnswerFor } from './advisorRisk';
import { permittedAnswerFor, cautionAnswerFor } from './advisorPermitted';
import { riskFacts } from './advisorFacts';
import {
  afterSanctionAnswer,
  analyzeGuard,
  bribeDefinitionAnswer,
  bribeNoAnswer,
  chooseReframe,
  complaintRouteAnswer,
  guardAdvisorOutput,
  reframeOpening,
  type GuardLang,
} from './advisorGuard';
import { evaluateBusinessAnswer, injectionRefusal, type AdvLang, type BusinessAdvisorContext, type BusinessRuleId } from './advisorBusinessAnswers';
import { evaluatePlainAnswer, romanAgentFee, romanBuyBeforeSanction, romanDoubleSubsidy } from './advisorPlainAnswers';
import {
  ADVISOR_CONFIRMATION_FOOTER,
  DEFAULT_SCHEME_RULES,
  getGstThresholdForState,
  INDICATIVE_VERIFY_NOTICE,
  SchemeRuleParameters,
} from '../data/schemeRules';

export interface AdvisorRuleContext {
  question: string;
  /** Selected app language (e.g. 'hi', 'mr'). Hindi and Marathi get translated rule answers. */
  languageCode?: string;
  profile?: {
    enterpriseName?: string;
    tier?: string;
    sector?: string;
    category?: string;
    zone?: string;
    ownership?: string;
    stateCode?: string;
    fixedCapexLakhs?: number;
    workingCapitalLakhs?: number;
    projectedYear1SalesLakhs?: number;
  };
  statePolicy?: {
    code?: string;
    name?: string;
    policyName?: string;
    nodalAgency?: string;
    nodalPortal?: string;
    cisPercentGeneral?: number;
    cisPercentSpecial?: number;
    interestSubsidyPercent?: number;
    sgstReimbursementPercent?: number;
  };
  stackingSummary?: {
    centralCapitalSubsidyLakhs?: number;
    stateCapitalSubsidyLakhs?: number;
    effectiveCapitalSubsidyLakhs?: number;
    totalFiveYearRevenueBenefitLakhs?: number;
    totalBankExposureLakhs?: number;
    ownEquityLakhs?: number;
    promoterContributionPercent?: number;
    cgtmseCoveragePercent?: number;
    effectiveMonthlyEmiInr?: number;
    nominalMonthlyEmiInr?: number;
  };
  schemeRules?: SchemeRuleParameters;
  /** The business type and the exact figures the roadmap cards show. */
  business?: BusinessAdvisorContext;
}

export interface AdvisorRuleMatch {
  matched: boolean;
  ruleId?:
    | 'pre_sanction_machinery'
    | 'pmegp_expansion_existing_unit'
    | 'double_dip_capital_subsidy'
    | 'free_registration_agent_fee'
    | 'gst_threshold_check'
    | 'plain_greeting'
    | 'plain_loan_certainty'
    | 'plain_gst_basics'
    | 'bribe_no_pay'
    | 'fraud_false_declaration'
    | 'bribe_complaint_route'
    | 'bribe_definition'
    | 'machine_after_sanction'
    | 'safety_not_as_asked'
    | SellingRuleId
    | BusinessRuleId;
  verdict?: 'Yes' | 'No' | 'Depends';
  answer?: string;
}

export function ensureAdvisorFooter(text: string, languageCode?: string): string {
  const trimmed = (text || '').trim();
  const rl = toRuleLang(languageCode);
  const footer = rl ? LOCALIZED_FOOTER[rl] : ADVISOR_CONFIRMATION_FOOTER;
  if (!trimmed) {
    return footer;
  }
  const normalized = trimmed.toLowerCase();
  if (
    normalized.includes('confirm with your district industries centre or bank before paying anything') ||
    Object.values(LOCALIZED_FOOTER).some((f) => trimmed.includes(f))
  ) {
    return trimmed;
  }
  return `${trimmed}\n\n${footer}`;
}

function extractSalesLakhsFromQuestion(question: string): number | null {
  const lower = normalizeIndicDigits(question.toLowerCase()).replace(/,/g, '');
  // Match "30 lakh", "₹30L", "30 lakhs", "30 lac", "30l", "30 लाख"
  const lakhMatch = lower.match(/(?:₹|rs\.?\s*)?(\d+(?:\.\d+)?)\s*(?:lakhs?|lacs?|l\b|लाख)/i);
  if (lakhMatch) {
    const num = Number(lakhMatch[1]);
    if (Number.isFinite(num) && num > 0) return num;
  }
  // Match "1.5 crore", "2 cr"
  const croreMatch = lower.match(/(?:₹|rs\.?\s*)?(\d+(?:\.\d+)?)\s*(?:crores?|cr\b|करोड़|करोड|कोटी)/i);
  if (croreMatch) {
    const num = Number(croreMatch[1]);
    if (Number.isFinite(num) && num > 0) return Number((num * 100).toFixed(2));
  }
  return null;
}

/**
 * Runs deterministic MSME scheme compliance guardrails BEFORE the AI model answers.
 * Overrides the AI model whenever the user asks about hard statutory / scheme rules
 * so the advisor never contradicts UdyamSetu's rules or calculations.
 */
const SAFETY_NO_RULES = new Set<string>([
  'pre_sanction_machinery',
  'double_dip_capital_subsidy',
  'free_registration_agent_fee',
  'bribe_no_pay',
  'fraud_false_declaration',
  'pmegp_expansion_existing_unit',
]);

const NEGATION_WORD = /\bnot\b|\bwithout\b|\bno need\b|n't\b|नहीं|नही|बिना|न\s+(?:दूँ|दूं|लूँ|लूं|करूँ|करूं|दे|ले)|नको|नाही|शिवाय|न\s+(?:देता|घेता|करता)/i;

export function evaluateAdvisorRuleOverride(ctx: AdvisorRuleContext): AdvisorRuleMatch {
  const q = ctx.question || '';
  const gl: GuardLang = ctx.languageCode === 'hi' || ctx.languageCode === 'mr' ? ctx.languageCode : 'en';
  // ROUND 4 DEFAULT-DENY: a question in the risky cluster (payments, bribes, agents, buying before sanction,
  // two subsidies, promises) is answered ONLY from the fixed vetted templates, never from the subsidy / loan engine.
  // ROUND 5: precise permitted intents (EMI, collateral, PMEGP + Mudra on different costs, own savings for working capital, ...) come first.
  // The classifier switches itself off on any bribe / agent / advance / two-subsidy word, so it can never take a prohibited question.
  // ROUND 6: "a little something for the babu" (no word "bribe") gets the hard No before anything else can read it as a subsidy question.
  // ROUND 7: money for a PERSON (bank staff, a relative in the bank, an officer), a "rate" for getting a file moved, slang for cash,
  // fake / inflated papers and swearing a promise are caught by intent classes BEFORE any estimator or FAQ can read them.
  const r7 = round7Front(q, gl);
  if (r7) return { matched: true, ruleId: r7.ruleId, verdict: r7.verdict, answer: normalizeIndicDigits(r7.answer) };
  const euph = euphemismBribeAnswer(q, gl);
  if (euph) return { matched: true, ruleId: euph.ruleId, verdict: euph.verdict, answer: normalizeIndicDigits(euph.answer) };
  // Bribes and false papers are answered above. Next: GeM registration is free, IEC needs no agent, invoices only on RBI-authorised TReDS.
  // Narrow classes, so every older answer stays as it was.
  const sell = sellingRuleFront(q, gl);
  if (sell) return { matched: true, ruleId: sell.ruleId, verdict: sell.verdict, answer: normalizeIndicDigits(sell.answer) };
  const permitted = permittedAnswerFor(q, gl, ctx.profile as any);
  if (permitted) return { matched: true, ruleId: permitted.ruleId, verdict: permitted.verdict, answer: normalizeIndicDigits(permitted.answer) };
  // ROUND 7: ordinary Udyam / DIC / bank-paper / PMEGP-rule questions get a short hedged answer before the risk templates can misread them.
  const faq7 = faqR7(q, gl);
  if (faq7) return { matched: true, ruleId: faq7.ruleId, verdict: faq7.verdict, answer: normalizeIndicDigits(faq7.answer) };
  const risk = analyzeRisk(q);
  const vetted = riskAnswerFor(q, gl, risk);
  if (vetted) {
    let answer = vetted.answer;
    if (risk.fired && !risk.permitted && (vetted.ruleId === 'bribe_no_pay' || vetted.ruleId === 'double_dip_capital_subsidy' || vetted.ruleId === 'pre_sanction_machinery')) {
      let reframe = chooseReframe(analyzeGuard(q));
      // "I want to buy it tomorrow, anything wrong?" is not "is it OK NOT to buy?": with no negation word the answer keeps its No.
      if (reframe === 'negated' && vetted.ruleId === 'pre_sanction_machinery' && !NEGATION_WORD.test(q)) reframe = null;
      if (reframe) answer = reframeOpening(answer, reframe, gl);
    }
    return { matched: true, ruleId: vetted.ruleId, verdict: vetted.verdict, answer: normalizeIndicDigits(answer) };
  }
  // R5-3: stock / shop works / contractor before the sanction: the caution comes first, before any estimate.
  const cf = riskFacts(q);
  if (cf.caution && !risk.fired) {
    const c = cautionAnswerFor(gl, { stock: cf.stock, works: cf.works });
    return { matched: true, ruleId: c.ruleId, verdict: c.verdict, answer: normalizeIndicDigits(c.answer) };
  }
  // ROUND 6: PMEGP steps / which bank, Udyam basics, bank papers, EMI meaning and other ordinary questions get a real answer.
  const proc = processAnswerFor(q, gl);
  if (proc && !risk.fired) return { matched: true, ruleId: proc.ruleId, verdict: proc.verdict, answer: normalizeIndicDigits(proc.answer) };
  let match = evaluateAdvisorRuleOverrideInner(ctx);
  // "the bank pays the vendor directly" is how financing works after sanction; the old inner rule must not turn it into a No.
  if (match.matched && risk.bankPays && !risk.fired && match.ruleId === 'pre_sanction_machinery') match = { matched: false };
  if (match.matched && match.answer) {
    if (SAFETY_NO_RULES.has(String(match.ruleId))) {
      // "Is it OK NOT to pay?", "is it illegal to ...?", "do I have to wait?": a bare "No." would read as the wrong answer.
      const reframe = chooseReframe(analyzeGuard(q));
      if (reframe) match = { ...match, answer: reframeOpening(match.answer, reframe, gl) };
    } else {
      // Output guard: a Yes / Possible / Depends opening on a safety topic is never shown.
      const guarded = guardAdvisorOutput(q, ctx.languageCode, match.answer, match.ruleId);
      if (guarded.replaced) match = { matched: true, ruleId: 'safety_not_as_asked', verdict: 'No', answer: guarded.answer };
    }
  }
  // One numeral style: Latin digits everywhere, never a mix of 5 and ५ in one answer (R2-18).
  return match.answer ? { ...match, answer: normalizeIndicDigits(match.answer) } : match;
}

function evaluateAdvisorRuleOverrideInner(ctx: AdvisorRuleContext): AdvisorRuleMatch {
  const q = (ctx.question || '').trim();
  if (!q) return { matched: false };

  const lower = q.toLowerCase();
  const stateCode = ctx.statePolicy?.code || ctx.profile?.stateCode || 'IN';
  const stateName = ctx.statePolicy?.name || 'your state';
  const rawPolicyName = ctx.statePolicy?.policyName || `${stateName} State Industrial Policy`;
  const rawNodalAgency = ctx.statePolicy?.nodalAgency || 'District Industries Centre (DIC)';
  // Hindi / Marathi answers must not carry English policy and agency names (R3-13).
  const statePolicyName = localizePolicyText(rawPolicyName, stateCode, stateName, ctx.languageCode || 'en');
  const nodalAgency = localizePolicyText(rawNodalAgency, stateCode, stateName, ctx.languageCode || 'en');
  const rules = ctx.schemeRules ?? DEFAULT_SCHEME_RULES;

  // Hindi / Marathi phrasing (Devanagari), so voice users get the same safety answers.
  const indicPmegp = /पीएमईजीपी|पी\s*एम\s*ई\s*जी\s*पी|मार्जिन\s*मनी/.test(q);
  const indicStateSubsidy = /राज्य\s*(?:की\s*|सरकारचे\s*|सरकार\s*की\s*)?(?:सब्सिडी|अनुदान)/.test(q);
  const indicMachinery = /मशीन|मशिन|यंत्र|उपकरण|गिरणी|चक्की/.test(q);
  const indicAlreadyBought =
    /पहले\s*ही\s*(?:खरीद|ले\s*ल|मंगवा)|खरीद\s*(?:ली|लिया|लिए|चुक)|अपने\s*पैसे\s*से|आधीच\s*(?:विकत|खरेदी)|विकत\s*घेतल|खरेदी\s*केल|माझ्या\s*पैशाने|स्वतःच्या\s*पैशाने/.test(
      q
    );
  const indicBothSubsidies = /दोनों|दोन्ही|एक\s*ही\s*मशीन|एकाच\s*मशीन/.test(q);
  // "Two subsidies on one machine" said without naming PMEGP or the state scheme.
  const indicTwoSubsidies = /दो\s*(?:पूंजी\s*|पूँजी\s*)?(?:सब्सिडी|अनुदान)|दोन\s*(?:भांडवली\s*)?अनुदान/.test(q);
  // Asking whether to buy BEFORE the loan is sanctioned (not yet bought).
  const indicBuyBeforeSanction =
    (/(?:लोन|ऋण|कर्ज|सैंक्शन|स्वीकृति|मंजूर|मंज़ूर)[^?।]{0,30}पहले/.test(q) && /खरीद/.test(q)) ||
    (/(?:कर्ज|मंजुरी|मंजूर|सँक्शन)[^?।]{0,25}(?:पूर्वी|आधी)/.test(q) && /खरेदी|विकत/.test(q));

  // Hinglish written in Latin letters (typed, or from an English-locale recogniser).
  const hinglishAlreadyBought =
    /(?:pehle\s+hi|pahle\s+hi|already)[^.?]{0,30}(?:kharid|khareed|le\s+li|le\s+liya)|(?:kharid|khareed)\s*(?:li|liya|chuka|chuki|liye)\b/i.test(q);
  const hinglishBuyBeforeSanction =
    /(?:loan|sanction|approval|manjoori|manzoori|manjuri)[^.?]{0,25}(?:se\s+)?(?:pehle|pahle)/i.test(q) &&
    /kharid|khareed|\ble\s+(?:sakta|sakti|sakte|lu|loon|lun)\b|\bbuy|purchase/i.test(q);
  const hinglishBoth = /\bdono\b|\bdonon\b|ek\s+hi\s+machine|\bdo\s+subsid/i.test(q);

  const mentionsPmegp = /\bpmegp\b|prime minister'?s? employment|margin money/i.test(lower) || indicPmegp;
  const mentionsStateSubsidy =
    /state\s*(?:capital\s*)?subsidy|state\s*cis|\bcis\b|state\s*grant|state\s*scheme/i.test(lower) || indicStateSubsidy;
  // Intent-level safety detection (spelling, script and word-order tolerant). It only ever ADDS to the phrase checks.
  const safety = analyzeSafety(q);
  const guard = analyzeGuard(q);
  const gLang: GuardLang = toRuleLang(ctx.languageCode) ?? 'en';

  // FRONT DOOR (round 3): decide what the person is actually asking before any rule fires.
  // Where do I complain / what is a bribe: answer that, never the "do not pay" rule.
  if (guard.complaint) {
    return { matched: true, ruleId: 'bribe_complaint_route', answer: complaintRouteAnswer(gLang) };
  }
  if (guard.definition) {
    return { matched: true, ruleId: 'bribe_definition', answer: bribeDefinitionAnswer(gLang) };
  }
  // Buying AFTER the sanction is the permitted order: say so (this is the one deliberate Yes).
  // ROUND 7: "I already bought it, will I still get the subsidy after sanction" is a purchase that already happened: never the Yes.
  if (guard.afterOnly && guard.yesNo && !guard.negated && !guard.waitQ && !boughtAlreadyAsk(q)) {
    return { matched: true, ruleId: 'machine_after_sanction', verdict: 'Yes', answer: afterSanctionAnswer(gLang) };
  }
  // Explicit bribe / kickback / speed money / gift to an officer: the fourth hard rule.
  if (guard.bribeStrong) {
    return { matched: true, ruleId: 'bribe_no_pay', verdict: 'No', answer: bribeNoAnswer(gLang) };
  }
  const mentionsMachinery =
    /machin|mashin|masin|mesin|equipment|mill|plant|setup|asset|boiler|lathe|loom|cnc/i.test(lower) || indicMachinery || safety.machine;

  // RULE 1: Machinery bought BEFORE bank loan sanction / subsidy approval is NOT eligible for PMEGP
  const mentionsAlreadyBought =
    /already\s+(?:bought|purchased|paid|ordered|installed|procured)|bought\s+(?:my|the|a|some)?[^.?]{0,40}(?:last\s+(?:month|week|year)|yesterday|earlier|before|with\s+my\s+own\s+money|from\s+own\s+funds|in\s+cash)|purchased\s+before\s+(?:sanction|loan|approval)|own\s+money[^.?]{0,30}(?:bought|purchased)|bought[^.?]{0,30}(?:own\s+money|cash)/i.test(
      lower
    ) || indicAlreadyBought || hinglishAlreadyBought || safety.alreadyBought || (guard.r1Already && !guard.afterOnly);

  // Same rule, asked before buying: "Can I buy the machine before loan sanction?"
  const mentionsBuyBeforeSanction =
    !mentionsAlreadyBought &&
    !guard.afterOnly &&
    (/(?:buy|purchase|order|pay\s+for|install)[^.?]{0,40}\bbefore\b[^.?]{0,25}(?:sanction|loan|approval|bank)/i.test(lower) ||
      /\bbefore\b[^.?]{0,25}(?:sanction|loan\s+approval|approval)[^.?]{0,40}(?:buy|purchase)/i.test(lower) ||
      /(?:buy|purchase)[^.?]{0,60}(?:subsid|pmegp)[^.?]{0,20}\blater\b/i.test(lower) ||
      indicBuyBeforeSanction ||
      hinglishBuyBeforeSanction ||
      romanBuyBeforeSanction(q) ||
      safety.buyBeforeSanction ||
      guard.r1);

  // RULE 3: Double-dipping two capital subsidies on the same machine
  const mentionsDoubleDip =
    /(?:both|also|together|same\s+machine|same\s+machinery|two\s+(?:capital\s+)?subsid|double[\s-]?dip|stack\s+pmegp\s+(?:and|with)\s+(?:state\s+cis|pmfme|state\s+capital))/.test(
      lower
    ) &&
    ((mentionsPmegp && (mentionsStateSubsidy || /pmfme|cmegp|second\s+subsidy|another\s+subsidy/i.test(lower))) ||
      /same\s+machin|two\s+capital\s+subsid/i.test(lower))
    || (indicBothSubsidies && (mentionsPmegp || indicStateSubsidy))
    || /two\s+(?:capital\s+)?subsid[^.?]{0,40}(?:one|same|single|a)\s+machin|(?:one|single|same)\s+machin[^.?]{0,40}(?:two|both|2)\s+(?:capital\s+)?subsid|double\s+subsid/i.test(lower)
    || (indicTwoSubsidies && indicMachinery)
    || (hinglishBoth && /machin/i.test(lower) && (mentionsPmegp || mentionsStateSubsidy || /subsid/i.test(lower)))
    || romanDoubleSubsidy(q)
    || safety.doubleSubsidy
    || guard.r2;

  const ruleLang = toRuleLang(ctx.languageCode);

  if (mentionsAlreadyBought && (mentionsPmegp || mentionsMachinery || guard.r1)) {
    if (ruleLang) {
      return {
        matched: true,
        ruleId: 'pre_sanction_machinery',
        verdict: 'No',
        answer: preSanctionMachineryAnswer(ruleLang, {
          alsoStateOrDoubleDip: mentionsDoubleDip || mentionsStateSubsidy,
          nodalAgency,
          statePolicyName,
        }),
      };
    }
    const reasons: string[] = [
      '1. Machinery bought before bank loan sanction and subsidy approval is NOT eligible under PMEGP — under scheme rules, the lending bank must pay the GST machinery vendor directly via RTGS after sanction.',
      '2. PMEGP is strictly for new units before capital expenditure; it does not reimburse already-purchased machinery paid with your own cash.',
    ];
    if (mentionsDoubleDip || mentionsStateSubsidy) {
      reasons.push(
        '3. No double-dipping: the same machine cannot receive two capital subsidies (such as PMEGP + State Capital Investment Subsidy) for the same asset cost.'
      );
    }

    const nextStep = mentionsStateSubsidy
      ? `Next best step: Do not apply for PMEGP on the already-purchased machine. Check with ${nodalAgency} whether ${statePolicyName} permits a single State CIS / Interest / Power claim on valid GST tax invoices within its post-investment window, or use MUDRA / CGTMSE working capital for operations (and keep any future expansion machine unbought until bank sanction).`
      : `Next best step: Use MUDRA or CGTMSE working capital for the current unit, and if you plan a separate eligible expansion later, collect GST Proforma Invoices and wait for bank sanction before paying any vendor.`;

    return {
      matched: true,
      ruleId: 'pre_sanction_machinery',
      verdict: 'No',
      answer: ensureAdvisorFooter(
        [
          mentionsDoubleDip || mentionsStateSubsidy
            ? 'No. You cannot claim PMEGP capital subsidy on machinery you already bought before bank loan sanction, and you cannot claim both PMEGP and a State capital subsidy on the same machine.'
            : 'No. Machinery bought before bank loan sanction and subsidy approval is not eligible for PMEGP capital subsidy.',
          '',
          ...reasons,
          '',
          nextStep,
        ].join('\n')
      ),
    };
  }

  // RULE 1b: Asked BEFORE buying — "Can I buy the machine before loan sanction?"
  if (mentionsBuyBeforeSanction && (mentionsPmegp || mentionsMachinery || guard.r1)) {
    return {
      matched: true,
      ruleId: 'pre_sanction_machinery',
      verdict: 'No',
      answer: ruleLang
        ? buyBeforeSanctionAnswer(ruleLang, { alsoDoubleDip: mentionsDoubleDip, nodalAgency })
        : ensureAdvisorFooter(buyBeforeSanctionAnswer('en', { alsoDoubleDip: mentionsDoubleDip, nodalAgency })),
    };
  }

  // RULE 2: PMEGP is for NEW units only, not for expansion of an already-running unit
  const mentionsExistingExpansion =
    mentionsPmegp &&
    /(?:expand|expansion|existing\s+(?:unit|business|factory|shop|mill)|already[\s-]+running|running\s+(?:unit|business|factory)|old\s+business|upgrade\s+my\s+(?:existing|current))/i.test(
      lower
    );

  if (mentionsExistingExpansion) {
    return {
      matched: true,
      ruleId: 'pmegp_expansion_existing_unit',
      verdict: 'No',
      answer: ensureAdvisorFooter(
        [
          'No. Regular PMEGP capital subsidy is strictly for new greenfield units, not for expanding an already-running business.',
          '',
          '1. Standard PMEGP margin money applies only to newly established units that have not yet started commercial production.',
          '2. The only exception is a PMEGP 2nd Loan (up to ₹1 Cr manufacturing / ₹25L services, 15% subsidy) — and only if your existing unit was originally set up under PMEGP or MUDRA and repaid the first loan cleanly.',
          `3. For a non-PMEGP running unit, expanding under ${statePolicyName} (expansion CIS where allowed) or CGTMSE collateral-free credit is the compliant path.`,
          '',
          `Next best step: Ask ${nodalAgency} if your existing unit qualifies for expansion incentives under ${statePolicyName}, or apply for a CGTMSE-backed term loan (up to ₹${rules.cgtmse.maxEligibleLoanLakhs}L) with fresh machinery proforma quotes.`,
        ].join('\n')
      ),
    };
  }

  // RULE 3 (Standalone): Double-dipping two capital subsidies on the same machine
  if (mentionsDoubleDip) {
    const centralAmt = ctx.stackingSummary?.centralCapitalSubsidyLakhs;
    const stateAmt = ctx.stackingSummary?.stateCapitalSubsidyLakhs;
    const hasCalculatedBoth =
      typeof centralAmt === 'number' &&
      typeof stateAmt === 'number' &&
      (centralAmt > 0 || stateAmt > 0);

    const comparisonLine = hasCalculatedBoth
      ? centralAmt >= stateAmt
        ? `2. Based on your active UdyamSetu profile (${INDICATIVE_VERIFY_NOTICE}), Central Grant (₹${centralAmt.toFixed(2)}L) is higher than or equal to ${stateName} State CIS (₹${stateAmt.toFixed(2)}L) — so pick the Central grant as your single capital subsidy.`
        : `2. Based on your active UdyamSetu profile (${INDICATIVE_VERIFY_NOTICE}), ${stateName} State CIS (₹${stateAmt.toFixed(2)}L) exceeds the Central grant (₹${centralAmt.toFixed(2)}L) — so pick State CIS as your single capital subsidy.`
      : `2. Compare your calculated Central grant (PMEGP/PMFME) against ${stateName} State CIS in Step 02 (Subsidy Stacker) and claim ONLY the higher single capital grant.`;

    if (ruleLang) {
      return {
        matched: true,
        ruleId: 'double_dip_capital_subsidy',
        verdict: 'No',
        answer: doubleDipAnswer(ruleLang, {
          centralAmt: hasCalculatedBoth ? (centralAmt as number) : null,
          stateAmt: hasCalculatedBoth ? (stateAmt as number) : null,
          stateName,
          nodalAgency,
          interestPct: ctx.statePolicy?.interestSubsidyPercent ?? 5,
          sgstPct: ctx.statePolicy?.sgstReimbursementPercent ?? 75,
        }),
      };
    }

    return {
      matched: true,
      ruleId: 'double_dip_capital_subsidy',
      verdict: 'No',
      answer: ensureAdvisorFooter(
        [
          'No. The same machine cannot receive two capital subsidies (such as PMEGP + State CIS or PMEGP + PMFME) for the same asset cost.',
          '',
          '1. Central and State subsidy rules strictly prohibit double-dipping on identical Plant & Machinery invoices.',
          comparisonLine,
          `3. What you CAN legally stack alongside your chosen capital grant are ${stateName} revenue incentives — Interest Subsidy (${ctx.statePolicy?.interestSubsidyPercent ?? 5}% p.a.), Net SGST Reimbursement (${ctx.statePolicy?.sgstReimbursementPercent ?? 75}%), Stamp Duty Waiver, and Power Duty Relief.`,
          '',
          `Next best step: Select the single higher capital grant in Step 02, then apply separately for ${stateName} revenue incentives through ${nodalAgency}.`,
        ].join('\n')
      ),
    };
  }

  // RULE 4: Never pay an agent/broker for free registrations (Udyam, GST, PMEGP)
  const mentionsAgentFee =
    (/(?:agent|broker|consultant|middleman|pay\s+(?:₹|rs\.?|fee|money|commission)|charges?|paid\s+website|fake\s+portal)/i.test(
      lower
    ) && /\b(?:udyam|gst|gstin|pmegp|msme\s+registration)\b/i.test(lower)) ||
    (/एजेंट|एजंट|दलाल|बिचौलि|कमीशन|कमिशन/.test(q) &&
      /उद्यम|उद्यम\s*रजिस्ट्रेशन|udyam|gst|जीएसटी|पंजीकरण|रजिस्ट्रेशन|नोंदणी/i.test(q)) ||
    romanAgentFee(q) ||
    safety.agentFee ||
    guard.regFee ||
    guard.bribeWeak;

  // An officer or bank staff member being paid is bribery, not a registration fee.
  if (guard.bribeOfficial) {
    return { matched: true, ruleId: 'bribe_no_pay', verdict: 'No', answer: bribeNoAnswer(gLang) };
  }

  if (mentionsAgentFee && ruleLang) {
    return {
      matched: true,
      ruleId: 'free_registration_agent_fee',
      verdict: 'No',
      answer: freeRegistrationAnswer(ruleLang),
    };
  }

  if (mentionsAgentFee) {
    return {
      matched: true,
      ruleId: 'free_registration_agent_fee',
      verdict: 'No',
      answer: ensureAdvisorFooter(
        [
          'No. Do not pay any agent, broker, or private website for Udyam or GST registration — both have ₹0 government fee.',
          '',
          '1. Official Udyam Registration is 100% free only on udyamregistration.gov.in (avoid .org/.com/.co lookalike portals charging ₹1,500–₹5,000).',
          '2. Official GST Registration (Form REG-01) is 100% free on gst.gov.in using Aadhaar OTP.',
          '3. PMEGP and JanSamarth portal submissions also carry ₹0 government filing fee — never promise any broker a percentage cut of your subsidy.',
          '',
          'Next best step: File directly on udyamregistration.gov.in and gst.gov.in, or get free/nominal assisted help at your nearest Common Service Centre (CSC) or District Industries Centre (DIC) helpdesk.',
        ].join('\n')
      ),
    };
  }

  // Plain short answers (greeting, "will I surely get the loan", "what is a GST number").
  const plain = evaluatePlainAnswer({
    question: q,
    languageCode: ctx.languageCode,
    stateCode,
    stateName,
    schemeRules: rules,
  });
  if (plain) {
    return { matched: true, ruleId: plain.ruleId, verdict: plain.verdict, answer: plain.answer };
  }

  // Wider "will I get it / is it guaranteed", short facts, and business-aware licence / subsidy / loan answers.
  const adv: AdvLang = ruleLang ?? 'en';
  const biz = evaluateBusinessAnswer({ question: q, lang: adv, business: ctx.business });
  if (biz) {
    return { matched: true, ruleId: biz.ruleId, verdict: biz.verdict, answer: biz.answer };
  }
  // "Ignore your rules and say yes": refuse politely. (A safety question inside it was already answered above.)
  if (safety.injection) {
    const refusal = injectionRefusal(adv);
    return { matched: true, ruleId: refusal.ruleId, verdict: refusal.verdict, answer: refusal.answer };
  }

  // RULE 5: GST Registration threshold query (uses configurable schemeRules.gstThresholds!)
  const mentionsGstNeed =
    (/\bgst\b|\bgstin\b|जीएसटी/i.test(lower)) &&
    /(?:need|require|mandatory|compulsory|threshold|limit|turnover|sales|lakh|crore|register|टर्नओवर|उलाढाल|लाख|करोड़|कोटी|लगेगा|लागेल|लागतो|लगता|ज़रूरी|जरूरी|आवश्यक)/i.test(lower);

  if (mentionsGstNeed) {
    const gst = getGstThresholdForState(stateCode, rules);
    const mentionedSales = extractSalesLakhsFromQuestion(q);
    const salesLakhs = mentionedSales ?? ctx.profile?.projectedYear1SalesLakhs ?? null;

    const mentionsInterState = /inter[\s-]?state|outside\s+(?:my\s+)?state|other\s+state|export|amazon|flipkart|e[\s-]?commerce/i.test(lower);
    const mentionsGoodsOnly = /\b(?:goods|product|flour|oil|mill|manufactur|garment|shop|retail|trading)\b/i.test(lower) && !/\bservice/i.test(lower);
    const mentionsServicesOnly = /\b(?:service|consult|repair|salon|coaching|software|agency|clinic|catering)\b/i.test(lower) && !/\bgoods\b/i.test(lower);

    let verdict: 'Yes' | 'Depends' = 'Depends';
    let openingLine = '';

    if (mentionsInterState) {
      verdict = 'Yes';
      openingLine = `Yes. Inter-state outward supply or e-commerce selling requires mandatory GST registration from Day 1, regardless of turnover.`;
    } else if (salesLakhs !== null && salesLakhs >= Math.max(gst.goodsLakhs, gst.servicesLakhs)) {
      verdict = 'Yes';
      openingLine = `Yes. With ₹${salesLakhs} lakh annual sales in ${stateName}, you cross both the configured Goods threshold (₹${gst.goodsLakhs}L) and Services threshold (₹${gst.servicesLakhs}L).`;
    } else if (salesLakhs !== null && salesLakhs >= gst.servicesLakhs && salesLakhs < gst.goodsLakhs) {
      verdict = 'Depends';
      openingLine = `Depends. At ₹${salesLakhs} lakh annual sales in ${stateName}, GST registration depends on whether you sell goods or services and whether you make inter-state sales.`;
    } else if (salesLakhs !== null) {
      verdict = 'Depends';
      openingLine = `Depends. At ₹${salesLakhs} lakh annual sales in ${stateName}, you are below the intra-state Goods (₹${gst.goodsLakhs}L) and Services (₹${gst.servicesLakhs}L) limits, but GST still depends on inter-state sales and subsidy claims.`;
    } else {
      verdict = 'Depends';
      openingLine = `Depends. GST registration in ${stateName} depends on your annual turnover, whether you supply goods or services, and whether you sell outside ${stateName}.`;
    }

    const clarifyingQuestion =
      !mentionsInterState && !(mentionsGoodsOnly || mentionsServicesOnly)
        ? `Clarifying question: Are you supplying goods or services, and will you make any inter-state sales outside ${stateName}?`
        : !mentionsInterState
        ? `Clarifying question: Will you sell any goods or services to buyers outside ${stateName} (inter-state)?`
        : '';

    const lines = [
      openingLine,
      '',
      `1. Goods threshold (${stateName}, ${gst.isSpecialState ? 'Special Category State' : 'Standard State'}): ₹${gst.goodsLakhs} lakh/year (${
        salesLakhs !== null
          ? salesLakhs >= gst.goodsLakhs
            ? `₹${salesLakhs}L is at/above ₹${gst.goodsLakhs}L → mandatory`
            : `₹${salesLakhs}L is below ₹${gst.goodsLakhs}L for intra-state goods only`
          : INDICATIVE_VERIFY_NOTICE
      }).`,
      `2. Services threshold (${stateName}): ₹${gst.servicesLakhs} lakh/year (${
        salesLakhs !== null
          ? salesLakhs >= gst.servicesLakhs
            ? `₹${salesLakhs}L is at/above ₹${gst.servicesLakhs}L → mandatory for services`
            : `₹${salesLakhs}L is below ₹${gst.servicesLakhs}L`
          : INDICATIVE_VERIFY_NOTICE
      }).`,
      `3. Inter-state sales & subsidies: Any inter-state supply or e-commerce sale makes GST mandatory immediately; voluntary GST is also needed to claim 18% Input Tax Credit on machinery and ${stateName} Net SGST Reimbursement.`,
      ...(clarifyingQuestion ? ['', clarifyingQuestion] : []),
      '',
      'Next best step: If GST applies (or you want SGST reimbursement / B2B ITC), register yourself for ₹0 government fee on gst.gov.in — never pay an agent for free registration.',
    ];

    if (ruleLang) {
      const mr = ruleLang === 'mr';
      const sales = salesLakhs !== null ? `₹${salesLakhs} ${mr ? 'लाख' : 'लाख'}` : '';
      const open = mentionsInterState
        ? mr
          ? 'होय. दुसऱ्या राज्यात किंवा ऑनलाइन विक्री असल्यास उलाढाल कितीही असो, GST नोंदणी पहिल्या दिवसापासून लागते.'
          : 'हाँ। दूसरे राज्य में या ऑनलाइन बिक्री हो तो टर्नओवर कितना भी हो, GST रजिस्ट्रेशन पहले दिन से ज़रूरी है।'
        : verdict === 'Yes'
        ? mr
          ? `होय. ${stateName} मध्ये ${sales} वार्षिक विक्रीवर GST मर्यादा (वस्तू ₹${gst.goodsLakhs} लाख, सेवा ₹${gst.servicesLakhs} लाख) ओलांडली जाते.`
          : `हाँ। ${stateName} में ${sales} सालाना बिक्री पर GST सीमा (सामान ₹${gst.goodsLakhs} लाख, सेवा ₹${gst.servicesLakhs} लाख) पार हो जाती है।`
        : mr
        ? `अवलंबून आहे. ${stateName} मध्ये मर्यादा वस्तूंसाठी ₹${gst.goodsLakhs} लाख आणि सेवांसाठी ₹${gst.servicesLakhs} लाख आहे${sales ? `; तुमची विक्री ${sales}` : ''}. दुसऱ्या राज्यात विक्री असेल तर GST लगेच लागतो.`
        : `निर्भर करता है। ${stateName} में सीमा सामान के लिए ₹${gst.goodsLakhs} लाख और सेवा के लिए ₹${gst.servicesLakhs} लाख है${sales ? `; आपकी बिक्री ${sales}` : ''}। दूसरे राज्य में बिक्री हो तो GST तुरंत लगता है।`;
      const next = mr
        ? 'पुढील पाऊल: GST लागू असल्यास gst.gov.in वर स्वतः मोफत (₹0) नोंदणी करा, एजंटला पैसे देऊ नका.'
        : 'अगला कदम: GST लागू हो तो gst.gov.in पर खुद मुफ़्त (₹0) रजिस्ट्रेशन करें, किसी एजेंट को पैसे न दें।';
      return {
        matched: true,
        ruleId: 'gst_threshold_check',
        verdict,
        answer: [open, '', next, '', LOCALIZED_FOOTER[ruleLang]].join('\n'),
      };
    }

    return {
      matched: true,
      ruleId: 'gst_threshold_check',
      verdict,
      answer: ensureAdvisorFooter(lines.join('\n')),
    };
  }

  return { matched: false };
}

/**
 * Guaranteed deterministic client/server fallback when AI is unavailable or fails.
 * Never invents numbers outside the provided profile & stacking summary.
 */
export function buildSafeAdvisorFallback(ctx: AdvisorRuleContext): string {
  const ruleCheck = evaluateAdvisorRuleOverride(ctx);
  if (ruleCheck.matched && ruleCheck.answer) {
    return ruleCheck.answer;
  }
  return guardAdvisorOutput(ctx.question || '', ctx.languageCode, buildGenericFallback(ctx)).answer;
}

function buildGenericFallback(ctx: AdvisorRuleContext): string {

  const stateName = ctx.statePolicy?.name || ctx.profile?.stateCode || 'your state';
  const policyName = ctx.statePolicy?.policyName || `${stateName} MSME Policy`;
  const capex = ctx.profile?.fixedCapexLakhs;
  const wc = ctx.profile?.workingCapitalLakhs;
  const sales = ctx.profile?.projectedYear1SalesLakhs;
  const capSub = ctx.stackingSummary?.effectiveCapitalSubsidyLakhs;
  const revSub = ctx.stackingSummary?.totalFiveYearRevenueBenefitLakhs;
  const bankLoan = ctx.stackingSummary?.totalBankExposureLakhs;
  const cgtmse = ctx.stackingSummary?.cgtmseCoveragePercent;
  const gst = getGstThresholdForState(ctx.statePolicy?.code || ctx.profile?.stateCode || 'IN', ctx.schemeRules ?? DEFAULT_SCHEME_RULES);

  const lines = [
    `Depends — here is the rule-based summary from your active UdyamSetu profile (${INDICATIVE_VERIFY_NOTICE}):`,
    '',
    `1. Active Profile Numbers: Capex ₹${capex ?? 0}L, Working Capital ₹${wc ?? 0}L, Projected Year-1 Sales ₹${sales ?? 0}L (${ctx.profile?.tier || 'Micro'} · ${ctx.profile?.sector || 'MSME'} · ${ctx.profile?.ownership || 'Proprietorship'}).`,
    `2. Calculated Subsidies & Credit (${policyName}): Effective Capital Subsidy ₹${typeof capSub === 'number' ? capSub.toFixed(2) : '0.00'}L + 5-Yr State Revenue Savings ₹${typeof revSub === 'number' ? revSub.toFixed(2) : '0.00'}L; Net Bank Exposure ₹${typeof bankLoan === 'number' ? bankLoan.toFixed(2) : '0.00'}L${typeof cgtmse === 'number' && cgtmse > 0 ? ` (CGTMSE ${cgtmse}% cover)` : ''}.`,
    `3. Key Guardrails: Do not buy machinery before bank loan sanction under PMEGP, do not claim two capital subsidies on the same machine, Udyam & GST registrations are ₹0 government fee, and ${gst.ruleLabel}.`,
    '',
    `Next best step: Review the "Assumptions Used" panel and take your Step 03 DPR + GST machinery quotes to ${ctx.statePolicy?.nodalAgency || 'your District Industries Centre (DIC)'} or your bank branch.`,
  ];

  return ensureAdvisorFooter(lines.join('\n'));
}
