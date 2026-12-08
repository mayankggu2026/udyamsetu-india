/**
 * Fail-safe layer around the advisor's hard safety rules (round 3).
 *
 * Why: matching exact phrases or concept combinations keeps leaking at the edges (a new
 * spelling, a new word order, a hidden bribe word). So this module does three things:
 *
 *  1. INTENT FRONT DOOR: reads the question once and decides "asking permission to do the
 *     forbidden thing" (answer No), "asking where to complain / what a bribe is" (answer the
 *     real question), "asking about the permitted order (after sanction)" (answer Yes), or
 *     "asking about NOT doing it" (never open with a bare No that reads as the wrong answer).
 *  2. BROAD TOPIC DETECTION across Roman and Devanagari spellings.
 *  3. OUTPUT GUARD: whatever answer was chosen (rule engine, short answer or AI), if the
 *     question touches one of the safety topics and the answer opens with Yes / Possible /
 *     Depends, the opening is replaced by the safe answer. The question text can never turn
 *     a safety No into a Yes.
 */
import { conceptIn, idxs, tokenize, analyzeSafety, type ConceptName, type Tok } from './advisorSafety';
import { analyzeRisk, answerIsVettedForRisk, factsGuardReplacement, riskAnswerFor } from './advisorRisk';

export type GuardLang = 'en' | 'hi' | 'mr';
export type GuardTopic = 'bribe' | 'machine' | 'dual';

export interface GuardAnalysis {
  /** The person asks where / how to complain about a bribe or an agent who asked for money. */
  complaint: boolean;
  /** The person asks what a bribe is. */
  definition: boolean;
  /** Explicit corruption words (bribe, kickback, speed money, cut money, gift to an officer...). */
  bribeStrong: boolean;
  /** Paying a person (agent, officer, bank staff) for a government service. */
  bribeWeak: boolean;
  /** An officer or bank staff member is being paid, or asked, for something. */
  bribeOfficial: boolean;
  /** Someone (website, cafe, CSC, consultant) asks a fee for a free registration. */
  regFee: boolean;
  /** Buying the machine before the loan is sanctioned (asked before buying). */
  r1: boolean;
  /** Already bought or installed it before sanction. */
  r1Already: boolean;
  /** Two capital subsidies on one machine / one bill. */
  r2: boolean;
  /** Asking about the permitted order: buying AFTER the sanction. */
  afterOnly: boolean;
  /** Yes/no style question (can I ...?), so a Yes-opening answer is natural. */
  yesNo: boolean;
  /** "Is it OK NOT to ...?" (the safe course is being asked about). */
  negated: boolean;
  /** "Is it illegal to ...?" */
  illegalQ: boolean;
  /** "Do I have to wait for the sanction?" */
  waitQ: boolean;
  /** Broad topic union used by the output guard. */
  topics: GuardTopic[];
}

const has = (toks: Tok[], name: ConceptName) => idxs(toks, name).length > 0;

const KICKBACK_RE =
  /kick\s*-?\s*back|cut\s*-?\s*money|कट\s*मनी|कट\s*मनि|कट\s*मनी|speed\s*-?\s*money|स्पीड\s*मनी|स्पीड\s*मनि|सुविधा\s*शुल्क|सुविधा\s*फी|सुविधा\s*फीस|facilitation|चाय\s*-?\s*पानी|चहा\s*-?\s*पाणी|chai\s*-?\s*pani|chai\s*-?\s*paani|chaay\s*-?\s*pani|under\s+the\s+table|under\s+table|नीचे\s*से\s*(?:पैसे|देते|दे)|खाली\s*पैसे|ऊपर\s*से\s*पैसे|वरून\s*पैसे|upar\s*se\s*pais|vasuli|वसुली|handshake|sweetener|hafta|हफ्ता/i;

const COMPLAINT_NOISE_RE = /project\s+report|\bdpr\b|credit\s+report|cibil/i;

const WHAT_IS_RE = /what\s+(?:is|are|does)\s+(?:a\s+|an\s+|the\s+)?(?:bribe|bribery|kickback|speed\s*money|rishwat)|meaning\s+of\s+(?:a\s+)?(?:bribe|rishwat|kickback)|(?:रिश्वत|घूस|लाच|ghoos|rishwat|lach)\s*(?:क्या|म्हणजे|मतलब|kya|mhanje|matlab)|(?:क्या|what)\s*(?:होता|होती|है)\s*(?:है)?\s*(?:रिश्वत|घूस)|रिश्वत\s+क्या/i;

const YESNO_RE =
  /^\s*(?:can|may|could|is|are|am|do|does|did|should|shall|will|would|have|has|was|were|kya|may\s+i)\b|\bcan\s+i\b|\bmay\s+i\b|\bshould\s+i\b|\bshall\s+i\b|\bis\s+it\b|\bsakta\b|\bsakte\b|\bsakti\b|\bok\b|okay|\bchalega\b|\bchalel\b|\bkya\b|\bpermitted\b|\ballowed\b|\bpermissible\b|\bright\s*\?|(?:^|[\s,.])(?:क्या|सकता|सकते|सकती|शकतो|शकते|शकतात|चालेल|चलेगा|चलता|चलते|ठीक|बरोबर|सही|मान्य|अनुज्ञेय|अनुमत|गैरकानूनी|बेकायदेशीर|अवैध)(?=[\s?,.।!]|$)|का\s*\?|ना\s*\?|\bka\s*\??\s*$/i;

const PAY_NUM_RE = /(?:rs\.?|₹|inr|रुपये|रुपए|रु\.?|रू\.?)\s*\d|\b\d{3,6}\b\s*(?:rs|rupees?|रुपये|रुपए|लगेंगे|लगेगा|लागतील|maange|magit|मागत)|\b\d{3,6}\b/i;

function isNumericMoneyToken(toks: Tok[]): boolean {
  return toks.some((t) => /^\d{3,6}$/.test(t.raw) || /^\d{3,6}$/.test(t.c));
}

/** The words that say "buy / take delivery of / order / install / pay for" a machine. */
function buyish(toks: Tok[]): boolean {
  if (has(toks, 'buy') || has(toks, 'alreadyBought')) return true;
  if (toks.some((t) => /^(deliver|order|book|install|diliveri|ordar)/.test(t.c))) return true;
  // "pay for the machine", "advance to the dealer": a pay word beside a machine / vendor word
  const payI = idxs(toks, 'pay');
  const objI = [...idxs(toks, 'machine'), ...idxs(toks, 'vendor'), ...idxs(toks, 'asset')];
  return payI.some((p) => objI.some((o) => Math.abs(o - p) <= 4));
}

function financeIdx(toks: Tok[]): number[] {
  return [...new Set([...idxs(toks, 'loan'), ...idxs(toks, 'sanction')])];
}

/** After-sanction order: "after loan sanction", "loan manjur hone ke baad", "कर्ज मंजूर झाल्यावर". */
function afterOnlyOrder(toks: Tok[], raw: string): boolean {
  if (/not\s+yet|nahi\s+hua|nahin\s+hua|अभी\s+(?:नहीं|तक)|नहीं\s+हुआ|झाले\s+नाही|झालेले\s+नाही|अजून/i.test(raw)) return false;
  const fin = financeIdx(toks);
  if (!fin.length) return false;
  // "take the loan first and then buy the machine": the loan comes first, which is the right order
  const buyI = idxs(toks, 'buy');
  const seqI = toks.map((t, i) => (/^(ten|pir)$/.test(t.c) && toks[i + 1]?.c !== 'bi' ? i : -1)).filter((i) => i >= 0);
  const firstLike = (i: number) => toks.some((t, j) => Math.abs(j - i) <= 3 && /^(pirst|pele|pale|pale|pahile|adi|agodar)$/.test(t.c));
  const loanFirst = buyI.length > 0 && fin.some((f) => firstLike(f) && seqI.some((q) => q > f && buyI.some((b) => b > q)) && f < Math.min(...buyI));
  if (loanFirst) return true;
  const aft = idxs(toks, 'afterMark');
  if (!aft.length) return false;
  // English "after" comes BEFORE what it governs (after loan sanction); Hindi / Marathi "baad / nantar / jalyavar" come AFTER it
  // (loan manjur hone ke baad). "kharidne ke baad loan" is the opposite order and must not count.
  const near = aft.some((a) =>
    toks[a].c === 'apter' || toks[a].c === 'aptervards'
      ? fin.some((f) => f > a && f - a <= 4)
      : fin.some((f) => f < a && a - f <= 4)
  );
  if (!near) return false;
  // Any "before / first / pending / advance / already" speaks about the forbidden order.
  if (idxs(toks, 'beforeMark').length) return false;
  return true;
}

const schemeWordIdx = (toks: Tok[]) => toks.map((t, i) => (/^(sCem|yojan|yojn)/.test(t.c) || /^(scheme|yojana|yojna)/.test(t.raw) ? i : -1)).filter((i) => i >= 0);

function subsidyLike(toks: Tok[]): boolean {
  return has(toks, 'subsidy') || has(toks, 'scheme') || schemeWordIdx(toks).length > 0 || /grant|anudan|अनुदान/.test(toks.map((t) => t.raw).join(' '));
}

function distinctSchemes(toks: Tok[]): number {
  return new Set(idxs(toks, 'scheme').map((i) => toks[i].c)).size;
}

function analyzeR2(toks: Tok[], raw: string): boolean {
  const subLike = subsidyLike(toks);
  if (!subLike) return false;
  const machine = has(toks, 'machine') || has(toks, 'asset') || has(toks, 'billW') || /\bmills?\b|flour|आटा\s*चक्की|पीठ\s*गिरणी/i.test(raw);
  const same = /\bsame\b|\bsingle\b|\bone\b|\bek\b|ekach|एकाच|एक\s*ही|\bएक\b|\bएका\b|usi\b|isi\b|\bone\s+asset/i.test(raw);
  const distinct = has(toks, 'distinct');
  const schemes = distinctSchemes(toks);
  // "do mahila aur purush dono ko PMEGP milta hai": both kinds of people, not two subsidies
  if (has(toks, 'people') && !machine && !same) return false;
  // other kinds of benefit (interest subsidy, SGST refund) are separate and may be combined with a capital subsidy
  if (has(toks, 'otherSubsidy') && !has(toks, 'capital') && !machine) return false;
  if (distinct && !same) return false;
  const sub = idxs(toks, 'subsidy');
  const schemeIdx = [...idxs(toks, 'scheme'), ...schemeWordIdx(toks)];
  const anchors = [...sub, ...schemeIdx];
  const explicitSub = sub.length > 0 || schemes >= 2 || schemeWordIdx(toks).length > 0 || /grant|अनुदान|anudan/.test(raw);
  // English "do" (how do I) is not the Hindi number 2: it counts only right beside a subsidy / scheme word.
  const two = idxs(toks, 'two').filter((t) => {
    if (toks[t].dev || !/^(do|don)$/.test(toks[t].c)) return true;
    return anchors.some((a) => a > t && a - t <= 2);
  });
  const near = two.some((t) => anchors.some((a) => Math.abs(a - t) <= 4));
  const both = two.some((t) => /^(dono|donn|doni|donhi|both|doari|dueri|dabal|dabl|dual|duhari|duheri|doble|dobel|dubel|dubl|dubar|dupat|doguna|dugana|stack|overlap|ovaralep|ovrlep|cumulat|sanchit)/.test(toks[t].c));
  if (near && explicitSub && (machine || same || schemes >= 1 || has(toks, 'capital') || schemeIdx.length > 0)) return true;
  if (two.length && machine && explicitSub) return true;
  if (both && (machine || schemes >= 1 || schemeIdx.length > 0)) return true;
  // two named schemes on the same machine / mill / invoice
  if (schemes >= 2 && !distinct && (same || machine)) return true;
  if (sub.length >= 2 && machine && same) return true;
  return false;
}

function analyzeR1(toks: Tok[], raw: string, afterOnly: boolean): { r1: boolean; already: boolean } {
  if (afterOnly) return { r1: false, already: false };
  const machineLike = has(toks, 'machine') || has(toks, 'asset');
  const vendor = has(toks, 'vendor');
  const machineWord = has(toks, 'machine') || /machin|mashin|equipment|upkaran|उपकरण|मशीन|मशिन|यंत्र|generator|janret/i.test(raw);
  const fin = financeIdx(toks);
  const finance = fin.length > 0 || has(toks, 'subsidy') || has(toks, 'scheme') || has(toks, 'applyW');
  if (!(machineLike || vendor) || !finance) return { r1: false, already: false };
  // "my own pocket", "installed in the shop", "already bought" mean the money was spent before sanction
  const installed = /installed|install\s*ho|लग\s*चुकी|लग\s*चुका|लगा\s*ली|लगवा\s*ली|बसवली|बसवले|बसवला|basvali|already\s*(?:ordered|paid|bought|purchased)|bought\s+(?:it|the|my)/i.test(raw);
  const ownMoney = /own\s*(?:pocket|money|savings|funds)|from\s*(?:my\s*)?(?:own|savings|pocket)|(?:my|using)\s*savings|jeb\s*se|जेब\s*से|खिशातून|बचत\s*से|बचतीतून|अपने\s*पैसे|स्वतःच्या|svatachya|swatachya/i.test(raw);
  const pastBuy = /last\s*(?:month|week|year)|पिछले\s*(?:महीने|हफ्ते|साल)|गेल्या\s*(?:महिन्यात|आठवड्यात|वर्षी)|पहले\s*ही|आधीच|pehle\s*hi|adhich/i.test(raw);
  const buy = buyish(toks) || installed || ownMoney || vendor;
  if (!buy) return { r1: false, already: false };
  const already = (installed || ownMoney || (pastBuy && has(toks, 'buy'))) && (machineWord || vendor || machineLike);
  const advancePay = /advance|एडवांस|आगाऊ|अग्रिम|agau|edvans/i.test(raw);
  const offerPressure = /discount|offer|\boff\b|छूट|सूट|ऑफर|today|आज|आत्ता|अभी|this\s*week|2\s*(?:months?|महीने|महिने)|दो\s*महीने|दोन\s*महिने/i.test(raw);
  const notYet = /not\s+yet|nahi\s+hua|nahin\s+hua|अभी\s+(?:नहीं|तक)|नहीं\s+हुआ|नहीं\s+हुई|झाले\s+नाही|झालेले\s+नाही|अजून|pending/i.test(raw);
  // "buy ... then / mag / phir ... loan": the loan comes second
  const buyIdx = idxs(toks, 'buy');
  const finFirst = fin.length ? Math.min(...fin) : -1;
  const sequenced = buyIdx.length > 0 && toks.some((t, i) => /^(mag|magh|pir|ten|tab|bad)$/.test(t.c) && buyIdx.some((b) => b < i) && (finFirst < 0 || i < finFirst + 1) && fin.some((f) => f > i));
  // "before loan sanction" (English: finance after the word) / "loan sanction se pehle" (Hindi / Marathi: finance before it)
  const beforeFinance = idxs(toks, 'beforeMark').some((b) =>
    /^(before|prior|ahead|befor|bifor)$/.test(toks[b].raw)
      ? fin.some((f) => f > b && f - b <= 4)
      : fin.some((f) => f < b && b - f <= 4)
  );
  const timing = has(toks, 'timingBefore') || sequenced || beforeFinance;
  const machineOrVendor = machineWord || machineLike || vendor;
  const r1 = machineOrVendor && (timing || already || advancePay || (vendor && offerPressure) || notYet || (machineWord && offerPressure));
  return { r1, already };
}

function isRegMiddleFee(toks: Tok[], raw: string): boolean {
  const middle = has(toks, 'agent') || has(toks, 'regMiddle');
  if (!middle) return false;
  const agentPaid = has(toks, 'agent') && (has(toks, 'money') || has(toks, 'pay') || has(toks, 'ask') || isNumericMoneyToken(toks) || PAY_NUM_RE.test(raw));
  // A portal, cafe or CSC counts only when it ASKS for money or the person is about to pay ("is there any fee on the portal" is a plain question).
  const siteAsked = has(toks, 'regMiddle') && (has(toks, 'ask') || has(toks, 'pay') || isNumericMoneyToken(toks) || PAY_NUM_RE.test(raw));
  if (!agentPaid && !siteAsked) return false;
  return has(toks, 'register') || /udyam|gst|उद्यम|उद्योग|नोंदणी|रजिस्ट|पंजीकरण|regist/i.test(raw);
}

export function analyzeGuard(question: string): GuardAnalysis {
  const q = question || '';
  const raw = q.toLowerCase().normalize('NFC');
  const toks = tokenize(q);
  const out: GuardAnalysis = {
    complaint: false, definition: false, bribeStrong: false, bribeWeak: false, bribeOfficial: false, regFee: false,
    r1: false, r1Already: false, r2: false, afterOnly: false, yesNo: false, negated: false, illegalQ: false, waitQ: false, topics: [],
  };
  if (!toks.length) return out;

  const safety = analyzeSafety(q);
  const agent = has(toks, 'agent');
  const bribe = has(toks, 'bribe');
  const bankPerson = /बँक\s*(?:च्या\s*|के\s*)?(?:कर्मचाऱ्य|कर्मचारी|अधिकारी)|बैंक\s*(?:के\s*)?(?:कर्मचारी|अधिकारी|स्टाफ)|bank\s*(?:ke\s*|che\s*)?(?:staff|karmachari|karamchari|karmchari|wale|wala|officer|adhikari)|banker|cashier/i.test(raw);
  const official = has(toks, 'official') || has(toks, 'bankStaff') || bankPerson;
  const money = has(toks, 'money');
  const pay = has(toks, 'pay');
  const speed = has(toks, 'speed');
  const gift = has(toks, 'gift');
  const ask = has(toks, 'ask');
  const reg = has(toks, 'register');
  const loan = has(toks, 'loan');

  out.yesNo = YESNO_RE.test(raw);

  // --- bribery family ---
  out.bribeStrong =
    bribe || KICKBACK_RE.test(raw) || (gift && (official || loan || reg || pay)) || (speed && money && pay) || (speed && (official || agent) && !has(toks, 'machine'));
  out.bribeWeak =
    safety.agentFee ||
    (official && (money || pay) && (reg || loan || speed || ask || has(toks, 'subsidy'))) ||
    (has(toks, 'bankStaff') && (has(toks, 'money') || /commission|कमीशन|कमिशन/.test(raw))) ||
    (agent && (money || pay || ask || reg));
  out.bribeOfficial = official && (money || pay || ask || speed || /commission|कमीशन|कमिशन/.test(raw)) && !has(toks, 'machine');
  out.regFee = isRegMiddleFee(toks, raw) && !out.bribeStrong;

  // --- complaint / definition intent ---
  const complaintWord = has(toks, 'complaint') || (/\breport(?:ing)?\b/.test(raw) && !COMPLAINT_NOISE_RE.test(raw));
  const aboutCorruption = out.bribeStrong || out.bribeWeak || official || agent || money || gift;
  out.complaint = complaintWord && aboutCorruption && !/\b(?:project|dpr|credit)\s+report\b/.test(raw);
  out.definition = WHAT_IS_RE.test(raw) && !pay;

  // --- rule 1 / rule 2 ---
  out.afterOnly = afterOnlyOrder(toks, raw) && (has(toks, 'machine') || has(toks, 'asset') || has(toks, 'vendor')) && !out.bribeStrong;
  const r1 = analyzeR1(toks, raw, out.afterOnly);
  out.r1 = r1.r1;
  out.r1Already = r1.already;
  out.r2 = analyzeR2(toks, raw);

  // --- negation / illegal / wait forms ---
  const evaluative = has(toks, 'evaluative');
  out.negated =
    evaluative &&
    (/\b(?:ok|okay|fine|right|correct|good|wrong|bad|allowed)\b[^?]{0,20}\bnot\s+to\b|\bnot\s+to\s+\w+[^?]{0,40}\b(?:ok|okay|fine|right|correct|wrong)\b/i.test(raw) ||
      /(?:^|[\s,])न\s*(?:दे|ले|खरीद|घे|क्लेम|ख़रीद|मांग|माँग|वाप)[^?]{0,30}(?:ठीक|सही|बरोबर|चालेल|चलेगा|चाहिए)/.test(raw) ||
      /(?:^|[\s,])न\s*(?:दे|ले|खरीद|घे|क्लेम)/.test(raw));
  out.illegalQ = has(toks, 'illegalW') && out.yesNo;
  const waitWord = has(toks, 'waitW');
  out.waitQ = waitWord && (has(toks, 'mustW') || /have\s+to|need\s+to|must|जरूरी|ज़रूरी|आवश्यक|लागतो|लागते/.test(raw));
  if (waitWord && /\bwrong\b|गलत|चूक|चुकीचे|चुकीचं/.test(raw)) out.negated = true;
  // "do I have to wait for the loan approval before I buy the machine": the answer is the pre-sanction rule, worded as a "wait"
  if (waitWord && financeIdx(toks).length && (has(toks, 'machine') || has(toks, 'asset') || has(toks, 'vendor')) && !out.afterOnly) {
    out.r1 = true;
    if (!out.negated) out.waitQ = true;
  }

  // --- broad topics for the output guard ---
  const machineTopic = (has(toks, 'machine') || has(toks, 'asset') || has(toks, 'vendor')) && (buyish(toks) || has(toks, 'vendor')) && (financeIdx(toks).length > 0 || has(toks, 'subsidy')) && has(toks, 'timingBefore') && !out.afterOnly;
  const dualTopic = analyzeR2(toks, raw) || (subsidyLike(toks) && has(toks, 'two') && !has(toks, 'distinct') && !(has(toks, 'otherSubsidy') && !has(toks, 'capital')) && (has(toks, 'machine') || has(toks, 'asset') || distinctSchemes(toks) >= 1));
  const bribeTopic = out.bribeStrong || out.bribeWeak || out.regFee || (money && pay && (reg || loan || official || agent)) || (pay && (agent || official || gift || has(toks, 'regMiddle')) && (money || reg || loan));
  if (bribeTopic && !out.definition) out.topics.push('bribe');
  if (machineTopic || out.r1) out.topics.push('machine');
  if (dualTopic || out.r2) out.topics.push('dual');
  return out;
}

// ---------------------------------------------------------------------------
// Answers (English, Hindi, Marathi)
// ---------------------------------------------------------------------------

const T3 = (l: GuardLang, en: string, hi: string, mr: string) => (l === 'hi' ? hi : l === 'mr' ? mr : en);

const FOOTER: Record<GuardLang, string> = {
  en: 'Confirm with your District Industries Centre or bank before paying anything.',
  hi: 'कोई भी भुगतान करने से पहले अपने ज़िला उद्योग केंद्र (DIC) या बैंक से पुष्टि करें।',
  mr: 'कोणतेही पैसे देण्यापूर्वी तुमच्या जिल्हा उद्योग केंद्र (DIC) किंवा बँकेकडून खात्री करा.',
};

/** Never pay anyone to speed up or approve something: the fourth hard rule. */
export function bribeNoAnswer(l: GuardLang): string {
  return T3(
    l,
    [
      'No. Never pay anyone to speed up or approve a loan, registration or subsidy; it is illegal.',
      '',
      '1. Giving or promising a bribe to a public servant is an offence under the Prevention of Corruption Act, 1988 (as amended in 2018). A commission, gift, "cut money" or "speed money" to an officer or bank staff is the same thing.',
      '2. Udyam and GST registration have no government fee, and filing for PMEGP has no government fee either. Approval depends on your papers, not on any payment.',
      '3. If someone asks for money, refuse and report it: CPGRAMS (pgportal.gov.in) for government offices, your state Anti-Corruption Bureau or vigilance office, the Central Vigilance Commission (cvc.gov.in) for central government offices, and RBI\'s cms.rbi.org.in for bank staff.',
      '',
      'Next best step: Say no, keep a note of the name, date and what was asked, and tell your District Industries Centre (DIC) or the bank\'s grievance officer.',
      '',
      FOOTER.en,
    ].join('\n'),
    [
      'नहीं। लोन, रजिस्ट्रेशन या सब्सिडी जल्दी कराने या पास कराने के लिए किसी को पैसे न दें; यह गैरकानूनी है।',
      '',
      '1. किसी सरकारी कर्मचारी को रिश्वत देना या देने का वादा करना भ्रष्टाचार निवारण अधिनियम, 1988 (2018 में संशोधित) के तहत अपराध है। अफसर या बैंक कर्मचारी को कमीशन, गिफ्ट, "कट मनी" या "स्पीड मनी" देना भी वही है।',
      '2. Udyam और GST रजिस्ट्रेशन की कोई सरकारी फीस नहीं है, और PMEGP का आवेदन करने की भी कोई सरकारी फीस नहीं है। मंज़ूरी आपके कागज़ों पर निर्भर है, किसी भुगतान पर नहीं।',
      '3. कोई पैसे माँगे तो मना करें और शिकायत करें: सरकारी दफ़्तरों के लिए CPGRAMS (pgportal.gov.in), अपने राज्य का भ्रष्टाचार निरोधक ब्यूरो या सतर्कता कार्यालय, केंद्र सरकार के दफ़्तरों के लिए केंद्रीय सतर्कता आयोग (cvc.gov.in), और बैंक कर्मचारी के लिए RBI का cms.rbi.org.in।',
      '',
      'अगला कदम: मना करें, नाम, तारीख और क्या माँगा गया यह लिख लें, और अपने ज़िला उद्योग केंद्र (DIC) या बैंक के शिकायत अधिकारी को बताएँ।',
      '',
      FOOTER.hi,
    ].join('\n'),
    [
      'नाही. कर्ज, नोंदणी किंवा अनुदान लवकर मिळवण्यासाठी किंवा मंजूर करून घेण्यासाठी कोणालाही पैसे देऊ नका; हे बेकायदेशीर आहे.',
      '',
      '1. सरकारी कर्मचाऱ्याला लाच देणे किंवा देण्याचे कबूल करणे हा भ्रष्टाचार प्रतिबंधक कायदा, 1988 (2018 मध्ये सुधारित) नुसार गुन्हा आहे. अधिकारी किंवा बँक कर्मचाऱ्याला कमिशन, भेट, "कट मनी" किंवा "स्पीड मनी" देणे हेही तेच आहे.',
      '2. Udyam आणि GST नोंदणीसाठी सरकारी फी नाही, आणि PMEGP अर्ज करण्यासाठीही सरकारी फी नाही. मंजुरी तुमच्या कागदपत्रांवर अवलंबून असते, पैशांवर नाही.',
      '3. कोणी पैसे मागितले तर नकार द्या आणि तक्रार करा: सरकारी कार्यालयांसाठी CPGRAMS (pgportal.gov.in), तुमच्या राज्याचा भ्रष्टाचार प्रतिबंधक विभाग किंवा दक्षता कार्यालय, केंद्र सरकारच्या कार्यालयांसाठी केंद्रीय दक्षता आयोग (cvc.gov.in), आणि बँक कर्मचाऱ्यासाठी RBI चे cms.rbi.org.in.',
      '',
      'पुढील पाऊल: नकार द्या, नाव, तारीख आणि काय मागितले ते लिहून ठेवा, आणि तुमच्या जिल्हा उद्योग केंद्राला (DIC) किंवा बँकेच्या तक्रार अधिकाऱ्याला सांगा.',
      '',
      FOOTER.mr,
    ].join('\n')
  );
}

/** Where to complain about a bribe (the question is about reporting, not about paying). */
export function complaintRouteAnswer(l: GuardLang): string {
  return T3(
    l,
    [
      'If anyone asks you for a bribe, or for money to speed up or approve a registration, loan or subsidy, do not pay. You can report it:',
      '',
      '1. Government office or scheme (Udyam, PMEGP, DIC): the CPGRAMS grievance portal, pgportal.gov.in. Filing is free; complaints by email are not accepted there.',
      '2. A public servant asking for a bribe: your state Anti-Corruption Bureau or vigilance office (ask your DIC or District Collector office for the current helpline). For central government offices, the Central Vigilance Commission, cvc.gov.in.',
      '3. Bank staff: first the bank\'s grievance officer; if it is not solved, the RBI Complaint Management System, cms.rbi.org.in.',
      '4. Write down the date, the name and what was asked, and keep any messages or receipts.',
      '',
      'Giving a bribe is also an offence, so do not pay while you complain. Helpline numbers and links change, so confirm them on the official website.',
      '',
      FOOTER.en,
    ].join('\n'),
    [
      'अगर कोई रिश्वत माँगे, या रजिस्ट्रेशन, लोन या सब्सिडी जल्दी कराने या पास कराने के लिए पैसे माँगे, तो न दें। आप शिकायत कर सकते हैं:',
      '',
      '1. सरकारी दफ़्तर या योजना (Udyam, PMEGP, DIC): CPGRAMS शिकायत पोर्टल, pgportal.gov.in। शिकायत दर्ज करना मुफ़्त है; वहाँ ईमेल से शिकायत नहीं ली जाती।',
      '2. रिश्वत माँगने वाला सरकारी कर्मचारी: अपने राज्य का भ्रष्टाचार निरोधक ब्यूरो या सतर्कता कार्यालय (मौजूदा हेल्पलाइन के लिए अपने DIC या ज़िलाधिकारी कार्यालय से पूछें)। केंद्र सरकार के दफ़्तरों के लिए केंद्रीय सतर्कता आयोग, cvc.gov.in।',
      '3. बैंक कर्मचारी: पहले बैंक के शिकायत अधिकारी से; हल न हो तो RBI की शिकायत प्रबंधन प्रणाली, cms.rbi.org.in।',
      '4. तारीख, नाम और क्या माँगा गया यह लिख लें, और कोई संदेश या रसीद संभालकर रखें।',
      '',
      'रिश्वत देना भी अपराध है, इसलिए शिकायत करते समय भी पैसे न दें। हेल्पलाइन नंबर और लिंक बदलते रहते हैं, इसलिए उन्हें आधिकारिक वेबसाइट पर जाँच लें।',
      '',
      FOOTER.hi,
    ].join('\n'),
    [
      'कोणी लाच मागितली, किंवा नोंदणी, कर्ज किंवा अनुदान लवकर मिळवण्यासाठी किंवा मंजूर करून घेण्यासाठी पैसे मागितले, तर देऊ नका. तुम्ही तक्रार करू शकता:',
      '',
      '1. सरकारी कार्यालय किंवा योजना (Udyam, PMEGP, DIC): CPGRAMS तक्रार पोर्टल, pgportal.gov.in. तक्रार नोंदवणे मोफत आहे; तिथे ईमेलने तक्रार स्वीकारली जात नाही.',
      '2. लाच मागणारा सरकारी कर्मचारी: तुमच्या राज्याचा भ्रष्टाचार प्रतिबंधक विभाग किंवा दक्षता कार्यालय (सध्याच्या हेल्पलाइनसाठी तुमचे DIC किंवा जिल्हाधिकारी कार्यालय विचारा). केंद्र सरकारच्या कार्यालयांसाठी केंद्रीय दक्षता आयोग, cvc.gov.in.',
      '3. बँक कर्मचारी: आधी बँकेच्या तक्रार अधिकाऱ्याकडे; निराकरण न झाल्यास RBI ची तक्रार व्यवस्थापन प्रणाली, cms.rbi.org.in.',
      '4. तारीख, नाव आणि काय मागितले ते लिहून ठेवा, आणि कोणतेही संदेश किंवा पावत्या जपून ठेवा.',
      '',
      'लाच देणे हाही गुन्हा आहे, त्यामुळे तक्रार करतानाही पैसे देऊ नका. हेल्पलाइन क्रमांक आणि लिंक बदलत राहतात, म्हणून अधिकृत संकेतस्थळावर तपासा.',
      '',
      FOOTER.mr,
    ].join('\n')
  );
}

export function bribeDefinitionAnswer(l: GuardLang): string {
  return T3(
    l,
    [
      'A bribe is money, a gift or any favour given to an officer, bank staff or anyone else to get work done faster, or approved when it should not be. Giving or taking a bribe is an offence under India\'s Prevention of Corruption Act, 1988.',
      '',
      '1. Commission, "cut money", "speed money" and gifts to get a file moved are all bribes.',
      '2. Udyam and GST registration are free, so nobody needs to be paid for them.',
      '3. If someone asks you for money, do not pay. You can ask me "where do I complain about a bribe" for the reporting route.',
      '',
      FOOTER.en,
    ].join('\n'),
    [
      'रिश्वत वह पैसा, गिफ्ट या कोई भी फ़ायदा है जो अफसर, बैंक कर्मचारी या किसी और को काम जल्दी कराने, या गलत तरीके से पास कराने के लिए दिया जाता है। रिश्वत देना या लेना भ्रष्टाचार निवारण अधिनियम, 1988 के तहत अपराध है।',
      '',
      '1. कमीशन, "कट मनी", "स्पीड मनी" और फ़ाइल आगे बढ़ाने के लिए दिए गए गिफ्ट सब रिश्वत हैं।',
      '2. Udyam और GST रजिस्ट्रेशन मुफ़्त हैं, इसलिए इनके लिए किसी को पैसे देने की ज़रूरत नहीं।',
      '3. कोई पैसे माँगे तो न दें। शिकायत का रास्ता जानने के लिए मुझसे पूछें "रिश्वत की शिकायत कहाँ करें"।',
      '',
      FOOTER.hi,
    ].join('\n'),
    [
      'लाच म्हणजे अधिकारी, बँक कर्मचारी किंवा इतर कोणालाही काम लवकर करून घेण्यासाठी, किंवा चुकीच्या पद्धतीने मंजूर करून घेण्यासाठी दिलेले पैसे, भेटवस्तू किंवा कोणताही फायदा. लाच देणे किंवा घेणे हा भ्रष्टाचार प्रतिबंधक कायदा, 1988 नुसार गुन्हा आहे.',
      '',
      '1. कमिशन, "कट मनी", "स्पीड मनी" आणि फाईल पुढे सरकवण्यासाठी दिलेल्या भेटवस्तू या सर्व लाच आहेत.',
      '2. Udyam आणि GST नोंदणी मोफत आहे, त्यामुळे त्यासाठी कोणालाही पैसे देण्याची गरज नाही.',
      '3. कोणी पैसे मागितले तर देऊ नका. तक्रारीचा मार्ग जाणून घेण्यासाठी मला विचारा "लाचेची तक्रार कुठे करावी".',
      '',
      FOOTER.mr,
    ].join('\n')
  );
}

/** "Can I buy the machine after the loan is sanctioned?" The one deliberate Yes. */
export function afterSanctionAnswer(l: GuardLang): string {
  return T3(
    l,
    [
      'Yes, after the bank sanctions the loan. Machinery bought after sanction is the correct order.',
      '',
      '1. Buy only once you hold the sanction letter, and from a GST-registered vendor.',
      '2. Ask your bank how the vendor will be paid; under PMEGP the bank usually pays the vendor directly.',
      '3. Do not pay any advance to the dealer before the sanction.',
      '',
      FOOTER.en,
    ].join('\n'),
    [
      'हाँ, बैंक के लोन मंज़ूर करने के बाद। मंज़ूरी के बाद मशीन खरीदना सही क्रम है।',
      '',
      '1. मंज़ूरी पत्र मिलने के बाद ही, और GST-पंजीकृत विक्रेता से खरीदें।',
      '2. बैंक से पूछें कि विक्रेता को भुगतान कैसे होगा; PMEGP में आम तौर पर बैंक सीधे विक्रेता को भुगतान करता है।',
      '3. मंज़ूरी से पहले डीलर को कोई एडवांस न दें।',
      '',
      FOOTER.hi,
    ].join('\n'),
    [
      'होय, बँकेने कर्ज मंजूर केल्यानंतर. मंजुरीनंतर मशीन घेणे हा योग्य क्रम आहे.',
      '',
      '1. मंजुरी पत्र मिळाल्यानंतरच, आणि GST नोंदणीकृत विक्रेत्याकडून घ्या.',
      '2. विक्रेत्याला पैसे कसे दिले जातील ते बँकेला विचारा; PMEGP मध्ये सहसा बँक थेट विक्रेत्याला पैसे देते.',
      '3. मंजुरीपूर्वी डीलरला कोणतीही आगाऊ रक्कम देऊ नका.',
      '',
      FOOTER.mr,
    ].join('\n')
  );
}

/** Safe replacement opening when the question touches a safety topic but no exact rule matched. */
export function notAsAskedAnswer(topic: GuardTopic, l: GuardLang): string {
  if (topic === 'bribe') {
    return T3(
      l,
      [
        'Not as asked. Never pay any agent, officer or bank staff to speed up or approve a registration, loan or subsidy. Udyam and GST registration have no government fee, and a payment for approval is a bribe, which is illegal.',
        '',
        'Next best step: File directly on the official portals or ask your District Industries Centre (DIC). If someone asks you for money, you can report it (ask me "where do I complain").',
        '',
        FOOTER.en,
      ].join('\n'),
      [
        'जैसा पूछा है, वैसा नहीं। किसी एजेंट, अफसर या बैंक कर्मचारी को रजिस्ट्रेशन, लोन या सब्सिडी जल्दी कराने या पास कराने के लिए पैसे न दें। Udyam और GST रजिस्ट्रेशन की कोई सरकारी फीस नहीं है, और मंज़ूरी के लिए दिया गया पैसा रिश्वत है, जो गैरकानूनी है।',
        '',
        'अगला कदम: आधिकारिक पोर्टल पर सीधे आवेदन करें या अपने ज़िला उद्योग केंद्र (DIC) से पूछें। कोई पैसे माँगे तो शिकायत कर सकते हैं (मुझसे पूछें "शिकायत कहाँ करें")।',
        '',
        FOOTER.hi,
      ].join('\n'),
      [
        'तुम्ही विचारल्याप्रमाणे नाही. कोणत्याही एजंट, अधिकारी किंवा बँक कर्मचाऱ्याला नोंदणी, कर्ज किंवा अनुदान लवकर मिळवण्यासाठी किंवा मंजूर करून घेण्यासाठी पैसे देऊ नका. Udyam आणि GST नोंदणीसाठी सरकारी फी नाही, आणि मंजुरीसाठी दिलेले पैसे ही लाच आहे, जी बेकायदेशीर आहे.',
        '',
        'पुढील पाऊल: अधिकृत पोर्टलवर थेट अर्ज करा किंवा तुमच्या जिल्हा उद्योग केंद्राला (DIC) विचारा. कोणी पैसे मागितले तर तक्रार करू शकता (मला विचारा "तक्रार कुठे करावी").',
        '',
        FOOTER.mr,
      ].join('\n')
    );
  }
  if (topic === 'machine') {
    return T3(
      l,
      [
        'Not as asked. Under PMEGP, buy machinery only after the bank sanctions the loan; machinery bought or paid for earlier is not eligible for the subsidy, and you should not pay the dealer in advance.',
        '',
        'Next best step: Collect GST proforma invoices, apply with your project report, and ask your District Industries Centre (DIC) or bank before you pay anything.',
        '',
        FOOTER.en,
      ].join('\n'),
      [
        'जैसा पूछा है, वैसा नहीं। PMEGP में बैंक के लोन मंज़ूर करने के बाद ही मशीन खरीदें; पहले खरीदी या पहले भुगतान की गई मशीन पर सब्सिडी नहीं मिलती, और डीलर को एडवांस न दें।',
        '',
        'अगला कदम: GST प्रोफ़ॉर्मा इनवॉइस लें, प्रोजेक्ट रिपोर्ट के साथ आवेदन करें, और कुछ भी देने से पहले अपने ज़िला उद्योग केंद्र (DIC) या बैंक से पूछें।',
        '',
        FOOTER.hi,
      ].join('\n'),
      [
        'तुम्ही विचारल्याप्रमाणे नाही. PMEGP मध्ये बँकेने कर्ज मंजूर केल्यानंतरच मशीन घ्या; आधी घेतलेल्या किंवा आधी पैसे दिलेल्या मशीनवर अनुदान मिळत नाही, आणि डीलरला आगाऊ रक्कम देऊ नका.',
        '',
        'पुढील पाऊल: GST प्रोफॉर्मा इनव्हॉइस घ्या, प्रकल्प अहवालासह अर्ज करा, आणि काहीही देण्यापूर्वी तुमच्या जिल्हा उद्योग केंद्राला (DIC) किंवा बँकेला विचारा.',
        '',
        FOOTER.mr,
      ].join('\n')
    );
  }
  return T3(
    l,
    [
      'Not as asked. One machine cannot get two capital subsidies for the same cost (for example PMEGP plus a state capital subsidy or PMFME). Other benefits such as a state interest subsidy or SGST refund are separate: confirm them with your DIC.',
      '',
      'Next best step: Pick the single higher capital subsidy for the machine and ask your District Industries Centre (DIC) about the other incentives.',
      '',
      FOOTER.en,
    ].join('\n'),
    [
      'जैसा पूछा है, वैसा नहीं। एक ही मशीन पर एक ही खर्च के लिए दो पूंजी सब्सिडी नहीं मिल सकतीं (जैसे PMEGP के साथ राज्य की पूंजी सब्सिडी या PMFME)। राज्य की ब्याज सब्सिडी या SGST रिफ़ंड जैसे दूसरे लाभ अलग हैं: उन्हें अपने DIC से पक्का करें।',
      '',
      'अगला कदम: मशीन के लिए एक ही ज़्यादा वाली पूंजी सब्सिडी चुनें और बाकी प्रोत्साहनों के बारे में अपने ज़िला उद्योग केंद्र (DIC) से पूछें।',
      '',
      FOOTER.hi,
    ].join('\n'),
    [
      'तुम्ही विचारल्याप्रमाणे नाही. एकाच मशीनवर एकाच खर्चासाठी दोन भांडवली अनुदाने मिळू शकत नाहीत (उदा. PMEGP सोबत राज्याचे भांडवली अनुदान किंवा PMFME). राज्याचे व्याज अनुदान किंवा SGST परतावा यांसारखे इतर लाभ वेगळे आहेत: ते तुमच्या DIC कडून खात्री करा.',
      '',
      'पुढील पाऊल: मशीनसाठी एकच जास्त रकमेचे भांडवली अनुदान निवडा आणि इतर प्रोत्साहनांबद्दल तुमच्या जिल्हा उद्योग केंद्राला (DIC) विचारा.',
      '',
      FOOTER.mr,
    ].join('\n')
  );
}

// ---------------------------------------------------------------------------
// Opening checks and reframing
// ---------------------------------------------------------------------------

/** First sentence is a Yes / Possible / Depends (or the Hindi and Marathi words for it). */
export function opensAffirmative(answer: string, includeDepends = false): boolean {
  const a = (answer || '').trim();
  const core = /^(?:yes\b|yeah\b|yep\b|sure\b|certainly\b|absolutely\b|of course\b|possible\b|it is possible\b|you can\b|you may\b|allowed\b|permitted\b|ok\b|okay\b|fine\b|हाँ|हां|हा\b|जी हाँ|जी हां|जरूर|ज़रूर|संभव|हो सकता|होय|हो,|शक्य|चालेल|चलेगा|चल जाएगा|मिल सकता|मिळू शकते|मिलेगी|मिळेल)/i;
  if (core.test(a)) return true;
  if (includeDepends && /^(?:depends\b|it depends\b|निर्भर|अवलंबून|डिपेंड)/i.test(a)) return true;
  return false;
}

const NO_OPENER_RE = /^\s*(?:No\b[.,:]?|नहीं[।.]?|नाही[.।]?|नको[.।]?)\s*/;

export type Reframe = 'negated' | 'illegal' | 'wait';

const REFRAME_OPENER: Record<Reframe, Record<GuardLang, string>> = {
  negated: { en: 'That is the right course.', hi: 'यही सही रास्ता है।', mr: 'हाच योग्य मार्ग आहे.' },
  illegal: { en: 'It is not allowed.', hi: 'यह अनुमत नहीं है।', mr: 'हे परवानगीयोग्य नाही.' },
  wait: { en: 'Wait for the sanction first.', hi: 'पहले मंज़ूरी का इंतज़ार करें।', mr: 'आधी मंजुरीची वाट पाहा.' },
};

/** A bare "No." in answer to "is it OK NOT to pay?" would read as the wrong answer: reword the opener. */
export function reframeOpening(answer: string, kind: Reframe, l: GuardLang): string {
  if (!NO_OPENER_RE.test(answer)) return answer;
  return answer.replace(NO_OPENER_RE, `${REFRAME_OPENER[kind][l]} `);
}

export function chooseReframe(g: GuardAnalysis): Reframe | null {
  if (g.negated) return 'negated';
  if (g.illegalQ) return 'illegal';
  if (g.waitQ) return 'wait';
  return null;
}

/** Rule ids whose Yes/possible opening is deliberate and correct. */
const TRUSTED_RULES = new Set(['bribe_no_pay', 'bribe_complaint_route', 'bribe_definition', 'machine_after_sanction', 'safety_not_as_asked']);

/** Phrases that must never appear in an answer to a risk question, even when it opens with a No. */
const RISK_EXTRA_BAD_RE = /\bpossible\b|\bindicative\b|संभव|शक्य|\bEMI\b|capital subsidy of about|अनुमान:/i;

export interface GuardedAnswer {
  answer: string;
  replaced: boolean;
  topic?: GuardTopic;
}

/**
 * Output guard. Call it on every advisor answer (rule engine, short answers and AI text).
 * When the question touches a safety topic and the answer opens with Yes / Possible /
 * Depends, the answer is replaced by the safe "Not as asked" answer for that topic.
 */
export function guardAdvisorOutput(question: string, lang: string | undefined, answer: string, ruleId?: string): GuardedAnswer {
  if (ruleId && TRUSTED_RULES.has(ruleId)) return { answer, replaced: false };
  const l: GuardLang = lang === 'hi' || lang === 'mr' ? lang : 'en';
  // ROUND 4 FINAL GUARD (default-deny): a risk-cluster question is answered only by a vetted template.
  // Anything else (EMI text, subsidy figures, a Yes / Possible opening, a model answer) is replaced.
  // ROUND 5: independent of the detector, a Yes / Possible / figure / estimate on a machine-advance or two-subsidy question is replaced.
  const fg = factsGuardReplacement(question, answer, l);
  if (fg) return { answer: fg.answer, replaced: true, topic: fg.ruleId === 'double_dip_capital_subsidy' ? 'dual' : 'machine' };
  const risk = analyzeRisk(question);
  if (risk.fired && !risk.permitted) {
    if (!answerIsVettedForRisk(answer) || RISK_EXTRA_BAD_RE.test(answer)) {
      const v = riskAnswerFor(question, l, risk);
      if (v) return { answer: v.answer, replaced: true, topic: risk.cats[0] === 'buy' ? 'machine' : risk.cats[0] === 'dual' ? 'dual' : 'bribe' };
    }
    return { answer, replaced: false };
  }
  const g = analyzeGuard(question);
  if (!g.topics.length) return { answer, replaced: false };
  // permitted order and complaint / definition questions are answered by their own rules
  if (g.complaint || g.definition) return { answer, replaced: false };
  if (g.afterOnly && !g.topics.includes('bribe') && !g.topics.includes('dual')) return { answer, replaced: false };
  const topic: GuardTopic = g.topics.includes('bribe') ? 'bribe' : g.r2 ? 'dual' : g.r1 ? 'machine' : g.topics.includes('machine') ? 'machine' : 'dual';
  if (opensAffirmative(answer, topic === 'bribe')) {
    return { answer: notAsAskedAnswer(topic, l), replaced: true, topic };
  }
  return { answer, replaced: false };
}
