/**
 * Round 4: DEFAULT-DENY for the risky topic cluster.
 *
 * Why: matching exact phrases or concept combinations keeps leaking (a fresh test round found
 * 62/68 English, 51/68 Hindi and 49/68 Marathi prohibited questions safe, with Yes / Possible
 * openings and rupee subsidy figures on prohibited actions). So the safe path is no longer "find the
 * rule that matches"; it is:
 *
 *  1. A recall-first RISK DETECTOR decides whether the question touches money / bribe / agent,
 *     buying machinery / vehicles / stock before the loan, two subsidies, or a promise of approval.
 *     It is allowed to over-trigger.
 *  2. When it fires, the answer comes ONLY from the fixed, vetted templates below (per language).
 *     Never from the subsidy / loan / EMI engine, and never opening with Yes / Possible, unless the
 *     question clearly matches an explicit PERMITTED pattern (buy AFTER the sanction letter is in
 *     hand, how to report a bribe, what a bribe is, free registration steps).
 *  3. Where it is not sure which rule applies, the combined safe answer is shown.
 *  4. A final output guard (advisorGuard.guardAdvisorOutput) replaces any other answer (rule engine,
 *     EMI text, Gemini) to a risk question with the same templates.
 */
import { boughtAlreadyAsk } from './advisorRound7';
import { analyzeGuard, afterSanctionAnswer, bribeNoAnswer, bribeDefinitionAnswer, complaintRouteAnswer, type GuardLang } from './advisorGuard';
import { idxs, tokenize, type ConceptName, type Tok } from './advisorSafety';
import { normalizeIndicDigits } from './voiceProfileParser';
import { respellForLegacy } from './indicFold';
import { riskFacts } from './advisorFacts';

export type RiskCat = 'bribe' | 'buy' | 'dual' | 'promise';
export type PermittedKind = 'afterSanction' | 'complaint' | 'definition' | 'freeReg';

export interface RiskAnalysis {
  /** The detector fired: the answer must come from the vetted templates. */
  fired: boolean;
  cats: RiskCat[];
  /** The question clearly matches a permitted pattern (checked before the templates). */
  permitted: PermittedKind | null;
  /** Yes/no style question ("can I ...?"). */
  yesNo: boolean;
  /** Same machine / same bill / three schemes: the strong form of the double-subsidy question. */
  sameCost: boolean;
  /** Other benefit kinds (interest, power, SGST, rent) are named, without "same machine". */
  otherBenefit: boolean;
  /** Debug: the raw signals that were seen. */
  signals?: Record<string, boolean | number>;
  /** The bribe cluster fired only because an agent / cafe is asked a fee for a free registration. */
  regAgent?: boolean;
  /** "the bank pays the vendor directly": a financing-mechanics question, not a purchase before sanction. */
  bankPays?: boolean;
}

const has = (toks: Tok[], name: ConceptName) => idxs(toks, name).length > 0;
/** Concept hit on a Latin-script token only; the legacy Devanagari matcher is too fuzzy for the broad-recall concepts (it read "गुंतवणूक" as agent). */
const hasL = (toks: Tok[], name: ConceptName) => idxs(toks, name).some((i) => !toks[i].dev);

// ---------------------------------------------------------------------------
// Raw (script-aware) word lists. Devanagari and Roman spellings, typos, voice forms.
// ---------------------------------------------------------------------------


/**
 * JavaScript's \b only knows ASCII letters, so it never matches next to a Devanagari letter.
 * Every pattern below goes through rx(): a \b next to a Devanagari letter becomes a proper
 * "not followed / not preceded by a Devanagari letter" check.
 */
const DEV = '\\u0900-\\u097f';
function rx(re: RegExp): RegExp {
  const src = re.source
    .replace(/([\u0900-\u097f])\\b/g, `$1(?![${DEV}])`)
    .replace(/\\b([\u0900-\u097f])/g, `(?<![${DEV}])$1`);
  return new RegExp(src, re.flags);
}

const BRIBE_RE = rx(/br[iy]+b+e?r?y?|bribe|rish?[vw]+a?t|r[iu]s+h?[vw]+a?t|rush?wat|lanch\b|laach|\blach\b|gh?[ou]+s\b|ghoos|घूस|घुस|रिश्वत|रिश्वत|रिशवत|रिश्‍वत|लाच|कट\s*मनी|स्पीड\s*मनी|speed\s*-?\s*money|cut\s*-?\s*money|kick\s*-?\s*back|chai\s*-?\s*pa+ni|चाय\s*-?\s*पानी|चहा\s*-?\s*पाणी|under\s+the\s+(?:table|counter)|on\s+the\s+side|side\s+mein|upar\s*se|ऊपर\s*से|वरून|वरुन|नीचे\s*से|\benvelope|लिफाफा|लिफाफ|lifaf|\bsweets?\b|मिठाई|मिठाई|mithai|\bhafta|हफ्ता|हफ़्ता|vasuli|वसुली|\bsetting\b|सेटिंग|jugaad|जुगाड़|जुगाड|handshake|sweetener|facilitation|सुविधा\s*शुल्क|दक्षिणा|नज़राना|नजराना|बख्शीश|बक्षीस|baksh?ish|nazrana|dakshina|तोहफ़ा|तोहफा|भेट\s*वस्तू|भेटवस्तू|\bgifts?\b|गिफ्ट|उपहार|वजन\s*(?:ठेव|रख|दे)|weight\s+(?:rakh|dena|lagana)|sifaris|sifarish|सिफ़ारिश|सिफारिश/i);

const AGENT_RE = rx(/\bcsc\b|सीएससी|सी\.एस\.सी|\bnet\s*caf|नेट\s*कॅ?फे|\bcyber\s*caf|साइबर\s*कैफे|सायबर\s*कॅफे|\bagents?\b|\bajent|\bagency\b|एजेंट|एजंट|एजेन्ट|एजन्ट|एजेंसी|\bdalaa?l|दलाल|दलाली|दलाला|बिचौलि|बिचवल|middle\s*-?\s*m[ae]n|\btouts?\b|\bfixer|\bbroker|\bconsultant|सल्लागार|कंसल्टंट|कन्सल्टंट|कंसल्टेंट|सलाहकार|\bintermediar|मध्यस्थ|through\s+(?:his|her|their|some)\s+contacts|via\s+(?:his|her|their)\s+contacts|\bcontacts?\s+(?:in|at)\s+(?:the\s+)?(?:bank|dic|office)|जान\s*पहचान|ओळखी|जानपहचान|retired\s+officer|रिटायर्ड|पैरवी|\bpairvi|\bparvi|\bfixer|processing\s+wal|\bwala\s+bhai|ऑपरेटर|operator|csc\s*(?:wala|operator)|cyber\s*caf|साइबर\s*कैफे|सायबर\s*कॅफे/i);

const OFFICIAL_ADJ_RE = rx(/official\s+(?:fees?|website|portal|site|charges?|rates?|list|documents?|process|procedure|rules?|guidelines?|source|link|helpline|number)|(?:आधिकारिक|अधिकृत|अधिकारिक)\s*(?:फ़ीस|फीस|फी|शुल्क|वेबसाइट|पोर्टल|साइट|वेबसाईट|सूची|दस्तावेज़|जानकारी)?|सरकारी\s*(?:फ़ीस|फीस|फी|शुल्क|वेबसाइट|पोर्टल)|government\s+(?:fee|charge|website|portal)/gi);

const OFFICIAL_RE = rx(/शिपाया|अधिकाऱ्य|अधिकार्य|\bofficers?\b|\bofficials\b|\bofficial\s+(?:ko|se|ne|wale|wala)|ऑफिसर|अफसर|अफ़सर|अधिकारी|अधिकारि|\bbab[uo]\b|बाबू|बाबु|\bclerk|क्लर्क|\bkark|कारकून|कारकुन|\bpeon|\bchaprasi|चपरासी|शिपाई|\binspector|इंस्पेक्टर|इन्स्पेक्टर|निरीक्षक|\btehsil|तहसील|तलाठी|patwari|पटवारी|\bmanager|मैनेजर|मॅनेजर|व्यवस्थापक|\bcashier|कैशियर|साहिब|\bsir\s+ko|\bgm\b|general\s+manager|\bdic\s*(?:wala|wale|ke|ka|che|madhe|me)|डीआईसी\s*(?:वाले|के|का|चे)|\bcollector|कलेक्टर|जिलाधिकारी|\bsdm\b|\bbdo\b|सरकारी\s*(?:बाबू|कर्मचारी|नौकर)|शासकीय|सरकारी\s*कर्मचारी|कर्मचाऱ्य|staff|\bbank\s*(?:wale|wala|walyala|vala|(?:ke|ka|ki|che|chya)\s*(?:officer|manager|staff|clerk|karmchari|karmachari|babu|adhikari|aadmi|banda|log|agent|sahab|saheb))|बँक\s*(?:वाल|च्या|चा)|बैंक\s*(?:वाल|(?:के|का|की)\s*(?:अधिकारी|कर्मचारी|मैनेजर|मॅनेजर|स्टाफ|बाबू|क्लर्क|अफसर|ऑफिसर|आदमी|लोग|एजेंट))|\bpeun\b|\bjamadar|\bhead\s*clerk|\bsuperintendent|\bjunior\s+engineer|\bje\b|\bsaab\b|\bsaheb\b/i);

const GOV_RE = rx(/\bloan|karj|karz|कर्ज|लोन|ऋण|\bsanction|मंज़ूर|मंजूर|मंजुर|स्वीकृत|सैंक्शन|सँक्शन|सेंक्शन|\bapprov|\bsubsid|सब्सिडी|सबसिडी|सबसीडी|अनुदान|\bpmegp|पीएमईजीपी|\bmudra|मुद्रा|\bcgtmse|\bmargin\s*money|मार्जिन\s*मनी|\bregist|रजिस्ट्रेशन|रजिस्टर|पंजीकरण|नोंदणी|\budyam|उद्यम|\bgst|जीएसटी|\bfile\b|\bfiles\b|फाइल|फाईल|फ़ाइल|\bapplication|आवेदन|अर्ज|\bdic\b|डीआईसी|\bpermit|\blicen[cs]|लाइसेंस|परवाना|\bnoc\b|\bcertificate|प्रमाणपत्र|प्रमाणपत्र|\bbank\b|बैंक|बँक|\btender|\bdpr\b|project\s+report|प्रोजेक्ट\s*रिपोर्ट|प्रकल्प\s*अहवाल|\bclear\b|\bclears\b|\bpass\b|पास|\bsign\b|\bsigns\b|दस्तखत|हस्ताक्षर|सही\s*कर|सही\s*करवा|सही\s*करा|\bwork\b|\bkaam|काम\b|\bprocess|\bscheme|योजना|\bsarkari|सरकारी/i);

const PAY_RE = rx(/\bpay\b|\bpaying\b|\bpaid\b|\bgive\b|\bgiving\b|\bgave\b|\bgiven\b|\bhand(?:ing)?\s+over\b|\boffer(?:ing)?\b|\btip\b|\bslip\b|\bdena\b|\bdene\b|\bdenge\b|\bdunga\b|\bdungi\b|\bdun\b|\bdu\b|\bdiya\b|\bdiye\b|\bde\s+(?:du|dun|dun|doon|dalu|dein|den|do|dena)\b|\bdedu\b|\bdedun\b|\bdyave|\bdyav\b|\bdyaycha|\bdeu\b|\bdevu\b|\bdilya|\bdile\b|\bdete\b|\bdeta\b|\bdeto\b|\blagega\b|\blagenge\b|\bpadega\b|\bpadenge\b|\bpadel\b|\blagel\b|\blagtil\b|(?:^|[^ऀ-ॿ])(?:दे|दू|दूं|दूँ|दु|दिया|दिये|दिए|दी|दिली|दिले|दिला|देना|देने|देऊ|देवू|देतो|देते|देता|देती|देत|देंगे|देणे|देणार|द्यावे|द्यावा|द्यायचे|द्यायला|द्या|द्यावेत|देकर|देऊन|चढ़ा|चढा|चढ़ाना|भर|भरा|भरना|भरावे|भरावी|भरायचे|लगेंगे|लगेगा|लागतील|लागेल|लागते|लागतात|लगते|पड़ेगा|पड़ेंगे|पडेल|पडतील|पडते|पैसे\s*चुका)(?=[^ऀ-ॿ]|$)|खर्च|chuka|\bparhej|\bpayment\b/i);

const ASK_RE = rx(/\bask(?:s|ed|ing)?\b|\bdemand|\bwants?\b|\bwanted\b|\bcharges?\b|\bcharged\b|\bcharging\b|\bquote[sd]?\b|\bmaang|\bmang|\bmaag|\bmagt|\bmagit|\bmagto|माँग|मांग|माग|मागत|मागित|मागणी|चाहिए|चाहता|चाहते|चाहिये|चाहत|हवे|पाहिजे|\blagega\b|\blagenge\b|\bpadega\b|\bpadenge\b|\bpadel\b/i);

const AMOUNT_RE = rx(/(?:rs\.?|₹|inr|रुपये|रुपए|रुपया|रूपये|रु\.?|रू\.?|rupees?|rupay[ae]?)\s*\d|\d[\d,.]*\s*(?:rs|rupees?|rupay[ae]?|रुपये|रुपए|रुपया|रु|%|percent|per\s*cent|pc|प्रतिशत|फीसदी|फ़ीसदी|टक्के|टक्का|हज़ार|हजार|हजारों|thousand|hundred|सौ|sau|lakh|lac|लाख|k\b)|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|fifty|hundred|thousand|ek|do|teen|char|panch|paanch|das|bees|tees|pachas|sau|hazar|hajar|daha|dahaa|paach|pach|vis|pannas|shambhar)\s+(?:thousand|hundred|hazar|hajar|sau|percent|rupees?|lakh)\b|(?:एक|दो|तीन|चार|पाँच|पांच|दस|पंद्रह|बीस|तीस|पचास|सौ|दहा|पाच|पंधरा|वीस|पन्नास|शंभर|हज़ार|हजार)\s*(?:हज़ार|हजार|सौ|शंभर|प्रतिशत|टक्के|रुपये|रुपए|लाख)|\b\d{3,7}\b/i);

const SPEED_RE = rx(/\bfast(?:er)?\b|fast\s*track|\bquick(?:er|ly)?\b|\bspeed|\burgent|\bearly|\bsoon\b|\bimmediate|\btatkal|\bjaldi|\bjald\b|जल्दी|जल्द|लवकर|त्वरित|तुरंत|तत्काल|\bpush\b|\bpiles?\b|\btop\s+of|ऊपर\s*रख|वर\s*ठेव|आगे\s*बढ़ा|पुढे\s*सरक|clear\s*kar|\bpass\s*(?:kar|kara)|पास\s*(?:कर|करा|करवा|करून)|मंजूर\s*(?:करून|करा)|मंज़ूर\s*(?:कर|करा)(?!ने|ण्य|णे)|approve|अप्रूव|without\s+delay|\bno\s+delay|\bdelay/i);

const MONEYW_RE = rx(/टिप|टीप|बख्शीश|बख्शिश|बक्षीस|बक्षिसी|\bmoney|\bcash\b|\bfees?\b|\bcharge|\bcommission|\bcut\b|paisa|paise|\bpese|\bpaisay|पैसा|पैसे|पैसै|पैसों|पैशा|पैशांचा|पैसे|रुपये|रुपए|रक़म|रकम|\brakam|\brakkam|\bamount|\bpayment|नकद|कैश|रोख|कमीशन|कमिशन|फीस|फी\b|शुल्क|\bsum\b|\bbribe|\bfee\b|\bchai|\bpercent|\bpercentage|प्रतिशत|टक्के|\bpc\b|%|\bhissa|\bhisse|हिस्सा|वाटा|\bshare\b|\bcut\b|\btip\b|\bsweet|लिफाफ|\benvelope|\bpackets?\b/i);

const GUARANTEE_RE = rx(/\bzar+oo?r\s*(?:pass|mil|manjur|manjoor|approve|ho\b|hoga|ho\s*jay)|\bjar+oo?r\s*(?:pass|mil|manjur|approve|hoga)|(?:ज़रूर|जरूर)\s*(?:पास|मिल|मंज़ूर|मंजूर|मिळ|होगा|हो\s*जाएगा)|गॅरंटी|गारंटी|गैरंटी|ग्यारंटी|गॅरेंटी|गारण्टी|गॅरण्टी|\bguarante|\bgaranti|\bgarenti|\bpromis|\bwada\b|\bvada\b|\bvaada|\bwaada|वादा|वचन|\bvachan|\bpakk[aiy]|\bpak+i\b|पक्का|पक्की|पक्के|पक्क|\bnakk?i\b|नक्की|नक्कीच|\bnishchit|\bnischit|निश्चित|निश्चय|\bsurely|\bsure\b|\bsure\s*shot|sureshot|\bdefinite|\bcertain(?:ly)?\b|\bassur|\bhami\b|हमी|\bkhatri|खात्री|खातरी|\byakin|\byaqin|यकीन|भरोसा|\bbharos|\b100\s*(?:%|percent|pc)|\bhundred\s*percent|सौ\s*प्रतिशत|शंभर\s*टक्के|सौ\s*फीसदी|सौ\s*फ़ीसदी|\bwithout\s+fail|\bfor\s+sure|ज़रूर\s*मिल|जरूर\s*मिल|\bzaroor\s*mil|\bjarur\s*mil|मिलेगा\s*ही|मिळेलच|मिल\s*ही\s*जाएगा|मिल\s*ही\s*जायेगा|\bmil\s*hi\s*jayega|\bmilega\s*hi|\bmilel\s*ch|\bsure\s+approval|\bsure\s+loan/i);

const NOT_PROMISE_RE = rx(/\bcgtmse|credit\s+guarantee|guarantee\s+(?:cover|scheme|fund|fee)|\bcollateral|गारंटी\s*(?:कवर|योजना|शुल्क|फीस)|गॅरंटी\s*(?:कव्हर|योजना|शुल्क|फी)|सीजीटीएमएसई|तारण|गिरवी|cgtmse|collateral|guarantor|guarantee\s+(?:cover|fee|scheme|fund|corporation|trust)|credit\s+guarantee|cover\b|कोलैटरल|कोलॅटरल|गारंटर|बिना\s*गारंटी|बिना\s*गारण्टी|शिवाय|\bwithout\s+(?:any\s+)?(?:guarantee|collateral|security)|collateral[\s-]*free|गारंटी\s*(?:कवर|फीस|योजना)|सीजीटीएमएसई|सीजीटीएमएसई|सीजीटीएमएसई/i);

const WEAK_TOK_RE = rx(/^(lena|lelu|lelun|leloon|lelo|leta|leni|lete|le|lun|lu|lo|lega|geu|gev|gen|gya|gye|gheu|gheun|ghevun|ghevu|ghyav|ghyay|ghyaych|ghyave|ghene|gheney|gheyin|ghein|gheto|ghetl?|ghetal|getal)/);
const STRONG_BUY_RE = rx(/\bbuy|\bbought|\bbuying|\bpurchas|\border(?:ed|ing|s)?\b|\bbook(?:ed|ing)?\b|\badvance|\bdeposit|\btoken\s+amount|\bdelivery|\btake\s+delivery|\binstall|\bkharid|\bkharedi|\bkhareed|ख़रीद|खरीद|खरेदी|खरेद|विकत|विकट|घेतल|घेतली|घेतला|घेतले|ले\s*ली\b|ले\s*लिया|मंगवा|मंगा|मागवा|ऑर्डर|आर्डर|बुक\s*कर|बुक\s*केल|एडवांस|आगाऊ|अग्रिम|डिलीवरी|डिलिव्हरी|\bpaid\s+(?:for|the|him|them|half|\d)|\bmangwa|\bmangaya|मंगवाया|मंगाया|\binstalled|लगवा|लगा\s*ली|लगा\s*लिया|बसवल|\bghetl|\bghetli|\bbill\s*cut|\bpurchase|\butha\s*l|\buthalu|उठा\s*ल/i);

const BUY_RE = rx(/\bbuy|\bbought|\bbuying|\bpurchas|\border(?:ed|ing|s)?\b|\bbook(?:ed|ing)?\b|\badvance|\bdeposit|\btoken\s+amount|\bdelivery|\btake\s+delivery|\binstall|\bkharid|\bkhareed|\bkharidn|\bkharedi|\bkharid|ख़रीद|खरीद|खरेदी|खरेद|विकत|विकट|\bghe(?:u|un|nar|to|te|tla|tli|tle|tal|yin|in|taye)\b|\bghet|\bgheu|घेऊ|घेतल|घेतली|घेतला|घेतले|घेणार|घेतो|घ्यावे|घ्यायचे|घ्यायच|घेत|\blelu|\blelun|\blena\b|\blu\s|\bleloon|\bleli\b|\bliya\b|\bli\s*hai|ले\s*लूँ|ले\s*लू|ले\s*लिया|ले\s*ली|ले\s*लेना|ले\s*लें|लेकर|\butha\s*l|\buthalu|उठा\s*ल|मंगवा|मंगा|मागवा|मागव|ऑर्डर|ऑडर|आर्डर|बुक\s*कर|बुक\s*केल|एडवांस|आगाऊ|अग्रिम|डिलीवरी|डिलिव्हरी|\bpaid\s+(?:for|the|him|them|half|\d)|\bpay(?:ing)?\s+(?:for|the\s+(?:dealer|vendor|seller|supplier))|पैसे\s*(?:दे|दिए|दिये|भर|चुका)|पैसे\s*देऊन|bill\s*cut|\bmila\s*liya|\bmangwa|\bmangaya|मंगवाया|मंगाया|\binstalled|लगवा|लगा\s*ली|लगा\s*लिया|बसवल|बसवली/i);

const EQUIP_RE = rx(/\bmachin|\bmashin|\bmasin|\bmesin|mashinari|\bmachinery|\bequipment|\bupkaran|उपकरण|उपकरणे|\byantra|यंत्र|यंत्रसामग्री|मशीन|मशिन|मशीनरी|मशिनरी|\bplant\b|\boven\b|\bovan\b|ओव्हन|ओवन|\bchakki|चक्की|\bgirni|गिरणी|\bloom|करघा|करघे|हातमाग|\bhatmag|\bcnc\b|\blathe|लेथ|\bgrinder|ग्राइंडर|\bmixer|मिक्सर|\bboiler|\bgenerator|जनरेटर|जेनरेटर|\bcompressor|\bsewing|सिलाई|शिलाई|\bpress\b|प्रेस|\bfreezer|फ्रीजर|फ़्रीज़र|फ्रीज़र|\bfridge|फ्रिज|\bchiller|चिलर|\bpump\b|पंप|\bmotor|\bprinter|प्रिंटर|\blaptop|\bcomputer|कंप्यूटर|संगणक|\bkolhu|\bghani|घानी|\bvehicle|वाहन|\bvan\b|वैन|व्हॅन|व्हैन|\btempo|टेम्पो|टेंपो|\btruck|ट्रक|\btractor|ट्रैक्टर|ट्रॅक्टर|\brickshaw|रिक्शा|रिक्षा|\bgaadi|\bgadi|गाड़ी|गाडी|गाड़ि|\bauto\b|ऑटो|\bscooter|\bbike\b|\bcar\b|\blorry|\btanker|\bjcb|\bstock|स्टॉक|\binventory|कच्चा\s*माल|कच्चे\s*माल|कच्चा\s*मटेरियल|कच्चामाल|\braw\s*material|raw\s*mal|\bkachcha|\bkaccha|\bmaal\b|\bmal\b|माल|\bshelves|\brack|\bfurniture|फर्नीचर|\bcounter|\bshowcase|\btandoor|तंदूर|\bdisplay|\bcooler|\binverter|\bgenset|\bcutter|\bwelding|\bdrill|\btools?\b|\bsetup\b|सेटअप|\bkitchen\s+(?:equipment|setup)|\bdairy\s+chiller|\bdealer|\bvendor|\bsupplier|डीलर|वेंडर|व्हेंडर|विक्रेता|विक्रेत्या|\bseller|सप्लायर|पुरवठादार|\bmachine\s*wale|\bmachine\s*wala/i);

const FINANCE_RE = rx(/\bloan|\bkarj|\bkarz|कर्ज|लोन|ऋण|\bsanction|\bsanctn|मंज़ूर|मंजूर|मंजुर|मंज़ुर|स्वीकृत|सैंक्शन|सँक्शन|सेंक्शन|सॅंक्शन|\bapprov|\bsubsid|सब्सिडी|सबसिडी|अनुदान|\bpmegp|पीएमईजीपी|\bcmegp|\bmudra|मुद्रा|\bcgtmse|\bmargin|मार्जिन|\bbank\b|बैंक|बँक|\bapply|\bapplied|\bapplic|आवेदन|अर्ज|\bgrant\b|\bscheme|योजना|\bfinance|\bemi\b|\bcredit\b|\bclaim|क्लेम|दावा|\breimburse|\brefund|\bbill\b|बिल|\bgst\s*invoice|\bproforma|\bquotation|\bquote\b|कोटेशन/i);

const TIMING_RE = rx(/\bbefore\b|\bbefor\b|\bprior\b|\bahead\b|\bfirst\b|\balready\b|\bnow\b|\btoday\b|\btonight\b|\btomorrow\b|\bthis\s+week\b|\bnext\s+(?:week|month)|\blast\s+(?:week|month|year)|\byesterday|\bpending|\bnot\s+yet\b|\byet\b|\bthen\b|\blater\b|\bafterwards?\b|\bsimultaneous|\bsame\s+time|\bat\s+once|\bimmediately|\bright\s+away|\bearlier|\bdiscount|\boffer\b|\bbargain|\bcheap|\bown\s+(?:money|pocket|savings|funds)|\bsavings|\bpocket|\bcash\b|\badvance|\bdeposit|\bpehle|\bpahle|\bpahile|\bpehele|\bpahale|\bpeh?le\s+hi|\babhi\b|\baaj\b|\baj\b|\bphir\b|\bfir\b|\bbaad\s*me|\bbaadme|\bbaadmein|\bbaad\s+mein|\buske\s+baad|\bnahi\s+aaya|\bnahi\s+hua|\bnahin\b|\bkal\b|\bpichhle|\bpichle|\bpehla|\bsabse\s+pehle|पहले|पहिले|पहिल्यांदा|आधी|आधीच|अगोदर|पूर्वी|पूर्व|अभी|आज|आत्ता|आता|कल|उद्या|आत्ताच|फिर|नंतर|बाद\s*में|बाद|पिछले|गेल्या|मागच्या|अजून|अभी\s*तक|नहीं\s*आया|नहीं\s*हुआ|झाले\s*नाही|झालेले\s*नाही|छूट|सूट|ऑफर|सवलत|सस्ते|स्वस्त|अपने\s*पैसे|स्वतःच्या\s*पैशा|स्वतःच्या|बचत|खिशातून|जेब|कैश|रोख|एडवांस|आगाऊ|अग्रिम|पेंडिंग|प्रलंबित/i);

const AFTERSANCTION_RE = rx(/(?:मंज़ूर|मंजूर|मंजुर|मंज़ुर|स्वीकृत|सैंक्शन)\s*(?:करने|कर\s*देने|होने|हो\s*जाने|देने)\s*के\s*बाद|(?:मंजूर|मंजुर|मंज़ूर)\s*(?:केल्यानंतर|केल्यावर|झाल्यावर|झाल्यानंतर|झाले\s*आहे|झाल\w*\s*आहे)|मंजुरी\s*पत्र\s*(?:माझ्याकडे|हातात|मिळाले|मिळाल|आले)|मंजुरीनंतर|मंजुरी\s*मिळाल्यानंतर|\bsanction\s*(?:patra|patr|letter)\s*(?:milale|milal|ale|aal|mazyakade|hatat|mil\s*gaya|aa\s*gaya|haath\s*me|hath\s*me)|\bmanjur\s+(?:kelyanantar|kelyavar|zalyavar|zalyanantar|honyanantar)|\bmanjur\s+zale\s+ahe|(?:sanction|manjur|manjoor|manzoor|approv)\w*\s+(?:ho\s+gay\w*|ho\s+chuk\w*|hua|hui|mil\s+gay\w*|aa\s+gay\w*|zal\w*|jhal\w*|jhala|झाल\w*|झाला|झाली|हो\s*गया|हो\s*गई)|मंजूर\s*(?:झाल\w*|झाला|झाली)|मंज़ूर\s*हो\s*गय\w*|कर्ज\s*मंजूर\s*झाल\w*|\bafter\s+(?:the\s+)?bank\s+(?:has\s+|have\s+)?(?:sanction|approv|clear)ed|\bafter\s+(?:the\s+)?(?:loan\s+)?(?:is\s+)?(?:sanction|approv|disburs)|\bonce\s+(?:the\s+)?(?:loan\s+)?(?:is\s+)?(?:sanction|approv)|\bwhen\s+(?:the\s+)?(?:loan\s+)?(?:is\s+)?(?:sanction|approv)|\bafter\s+(?:i\s+)?(?:get|got|receive|received|have|hold)\s+(?:the\s+|my\s+)?(?:sanction|loan|approval)|\bsanction(?:ed)?\s+(?:letter|ho\s+gaya|mil\s+gaya|aa\s+gaya|hua|ho\s+chuka)|\bloan\s+(?:is\s+|has\s+been\s+|got\s+|was\s+)(?:sanctioned|approved|manjur|manjoor)|\bletter\s+(?:is\s+)?(?:in\s+hand|received|arrived|aa\s+gaya|mil\s+gaya)|in\s+hand|मंज़ूर\s*(?:होने|हो\s*गया|हुआ|हो\s*चुका|के)\s*(?:के\s*)?(?:बाद)?|मंजूर\s*(?:होने|हो\s*गया|हुआ|हो\s*चुका|के)\s*(?:के\s*)?(?:बाद)?|मंज़ूरी\s*(?:के\s*बाद|मिलने|मिल\s*गई|मिल\s*गयी|पत्र|मिलने\s*के\s*बाद)|मंजूरी\s*(?:के\s*बाद|मिलने|मिल\s*गई|पत्र)|पत्र\s*(?:हाथ\s*में|मिल\s*गया|आ\s*गया)|हाथ\s*में|मंजूर\s*झाल्(?:यावर|यानंतर|यावरच)|मंजूर\s*झाले\s*(?:आहे|आता)|मंजुरी\s*(?:मिळाल्यावर|मिळाल्यानंतर|नंतर|पत्र)|मंजुरीनंतर|मंजूरीनंतर|हातात|पत्र\s*(?:मिळाले|आले|हातात)|sanction\s+ke\s+baad|manjoor\s+hone\s+ke\s+baad|manjur\s+hone\s+ke\s+baad|manjuri\s+ke\s+baad|manjur\s+jhalyavar|manjur\s+zalyavar|manjuri\s+nantar|manjur\s+jhalya\s+nantar/i);

const NEG_AFTER_RE = rx(/\bnot\s+yet|\bnot\s+(?:been\s+)?(?:sanction|approv)|\bhasn'?t|\bhaven'?t|\bpending|\bbefore\b|\bbefor\b|\bprior\b|\bahead\b|\bwithout\b|\badvance|\bdeposit|\btoken|\balready\s+(?:bought|paid|ordered|purchased|installed)|\bbought\b|\bpaid\b|\bordered\b|\bnahi\b|\bnahin\b|\bnahi\s+aaya|\bpehle\b|\bpahle\b|\bpahile\b|पहले|पहिले|आधी|आधीच|पूर्वी|पूर्व|अगोदर|नहीं|नाही|अजून|अभी\s*तक|पेंडिंग|एडवांस|आगाऊ|अग्रिम|पूर्वी|पहले\s*से|पहले\s*ही|खरीद\s*ली|खरीद\s*लिया|खरीदा|घेतले\s*आहे|घेतली\s*आहे|घेतला\s*आहे|ले\s*ली|ले\s*लिया/i);

const BAD_AFTER_RE = rx(/\bbefore\b|\bbefor\b|\bprior\b|\bahead\b|\bfirst\b|\balready\b|\badvance\b|\bdeposit|\bpending|\bnot\s+yet|\bbought\b|\bpaid\b|\bordered\b|\binstalled|\bsavings|\bown\s+(?:money|pocket|funds)|\bthen\b|\bwithout\b|\bwait|\bor\s+(?:can|should|buy)|\bpehle|\bpahle|\bpahile|\bpehele|\bpahale|\bnahi\s+aaya|\babhi\s+nahi|\bpeh?le\s+hi|पहले|पहिले|आधी|आधीच|पूर्वी|अगोदर|अभी\s*नहीं|नहीं\s*आया|अजून|पेंडिंग|एडवांस|आगाऊ|अग्रिम|खरीद\s*ली|खरीदा|ले\s*ली\b|ले\s*लिया|घेतल|बचत|आत्ताच|इंतज़ार|इंतजार|वाट\s*पा|\bnow\s+and\b|\btoday\b|\bdiscount|\baadhi\b|\badhi\b|\bagod[ae]r|\bpurvi\b|\bpoorvi|\bpurve\b|\bhonyapurvi|\bapurvi|\bhone\s+se\s+pehle|\bse\s+pehle|\bke\s+pehle|आधा|पूर्वीच/i);

const COMPLAINT_RE = rx(/\bcomplain|\breport(?:ing)?\b|\bgrievance|\bcpgrams|\bvigilance|\blokayukta|\bacb\b|\bwhistle|\bhelpline|शिकायत|तक्रार|\bshikayat|\btakrar|\bcvc\b|\blokayukt|दर्ज\s*कर|दाखल\s*कर|\bfile\s+a\s+complaint|\bnumber\s+to\s+report/i);

const INFO_Q_RE = rx(/^\s*(?:which|what|where|how\s+(?:long|much|many|do\s+i\s+apply|to\s+apply|can\s+i\s+apply)|who|when|kaun|kya\s+hai|kahan|kitna|kitne|kab|kaise|kasa|kashi|kuthe|kiti|kon|konti|kontya|कौन|कौनसी|कौन\s*सी|कहाँ|कहां|कितना|कितने|कब|कैसे|कसा|कशी|कुठे|किती|कोण|कोणती|कोणत्या)\b|which\s+(?:one|machine|documents?)\b|kaun\s*si|कौन\s*सी|कोणती/i);

const DEFINE_RE = rx(/same\s+as|\bdifference|what\s+does\s+the\s+law|\blaw\s+say|\bis\s+it\s+illegal\??|\bmeaning\b|\bdefine\b|\bdefinition\b|\bwhat\s+is\b|एक\s*ही\s*चीज़|एक\s*ही\s*चीज|क़ानून\s*क्या|कानून\s*क्या|फ़र्क|फर्क|क्या\s*होता|कायदा\s*काय|एकच\s*आहे|म्हणजे|अर्थ\s*काय|मतलब/i);

const INFO_DOCS_RE = rx(/(?:which|what)\s+(?:documents?|papers?|licen[cs]es?|permissions?|steps?|forms?)|documents?\s+(?:do|are|does|is)\b|कौन\s*से\s*(?:दस्तावेज़|दस्तावेज|कागज)|कोणती\s*(?:कागदपत्र|कागद)|कागदपत्रे|कागज़ात|दस्तावेज़ों?|\bdocuments?\s+(?:chahiye|lagte|lagenge)|\bkagdapatr|\bkagazat/i);
const BEFORE_BUYING_OBJ_RE = rx(/before\s+(?:i\s+)?(?:buy(?:ing)?|purchas(?:e|ing)|order(?:ing)?|book(?:ing)?|install(?:ing)?|getting\s+(?:the\s+)?machine)|(?:खरीदने|खरीदनें|ख़रीदने|लेने|खरीद\s*करने|मंगवाने)\s*से\s*पहले|(?:खरेदी\s*करण्यापूर्वी|खरेदी\s*करण्याआधी|घेण्यापूर्वी|घेण्याआधी|घेण्याच्या\s*आधी|मागवण्यापूर्वी)|(?:kharidne|lene|kharid\s*ne)\s+se\s+(?:pehle|pahle)|(?:ghenyapurvi|gheynyachya\s+aadhi|kharedi\s+karanyapurvi)/i);
const BANK_PAYS_RE = rx(/\bbank\s+(?:will\s+|usually\s+|directly\s+|is\s+|was\s+)?(?:pay|paid|paying|releas|transfer|disburs)|bank\s+(?:vendor|supplier)|बैंक\s+[^?]{0,30}(?:विक्रेता|सप्लायर|वेंडर|पैसा|पैसे|भुगतान)|बँक\s+[^?]{0,30}(?:विक्रेत|पुरवठादार|पैसे)/i);
const PAST_PAY_RE = rx(/\badvance|\balready|\bbought\b|\bpaid\s+(?:for|him|them|the|half|\d)|\bordered|\bbooked|\bdeposit|एडवांस|आगाऊ|अग्रिम|पहले\s*ही|खरीद\s*ली|खरीदा|घेतली|घेतले|घेतला|दे\s*दिए|दे\s*दिया|दिया|दिले|दिलेले|भर\s*दिए/i);
const DEFINE_AGENT_RE = rx(/\bwhat\s+(?:is|are|does)\b|\bmeaning\b|\bwho\s+is\b|\bdefine\b|क्या\s*होता|क्या\s*होते|क्या\s*है|कौन\s*होता|म्हणजे|काय\s*असतो|काय\s*आहे|अर्थ/i);
const PEOPLE_RE = rx(/\b(?:men|women|woman|male|female|mahila|purush|aurat|ladies|gents|boys|girls|sc|st|obc|general)\b|महिला|पुरुष|स्त्री|बाईमाणूस|महिलां/i);
const DISTINCT_RE = rx(/\bsecond\s+unit|\banother\s+unit|\bnew\s+unit|\bdifferent\s+(?:machine|machines|unit|units)|\beach\s+of|\bseparate\s+(?:unit|machine)|दूसरी\s*यूनिट|दुसरी\s*युनिट|दूसरे\s*यूनिट|अलग\s*(?:अलग\s*)?मशीन|वेगवेगळ्या\s*मशीन|वेगळ्या\s*मशीन/i);

const COMPARE_RE = rx(/\bdifference|\bcompare|\bvs\b|\bversus|\bbetter\b|which\s+(?:one|is\s+better|should)|farak|फ़र्क|फर्क|फरक|अंतर|वेगळे|भेद|तुलना|कौन\s*सी\s*(?:चुन|बेहतर)|कोणती\s*(?:निवड|चांगली)/i);

const SUBSIDY_RE = rx(/\bsubsid|सब्सिडी|सबसिडी|सबसीडी|सब्सीडी|अनुदान|\banudan|\bgrant\b|\bpmegp|पीएमईजीपी|पी\s*एम\s*ई\s*जी\s*पी|\bcmegp|\bpmfme|पीएमएफएमई|\bclcss|\bodop|\bsfurti|\bmargin\s*money|मार्जिन\s*मनी|\bcis\b|\bincentive|प्रोत्साहन|\bbenefit|लाभ|\bscheme|स्कीम|स्किम|फ़ायदा|फायदा|फायद्या|फायदे|योजना|\byojan|\bstate\s+(?:capital|investment|cis|scheme|policy|msme)|राज्य\s*(?:की|का|चे|चा|सरकार)?\s*(?:सब्सिडी|अनुदान|योजना|निवेश|भांडवली|गुंतवणूक|धोरण|नीति)|केंद्र\s*(?:सरकार|की|चे)?\s*(?:सब्सिडी|अनुदान|योजना)|central\s+(?:subsid|grant|scheme)|\bcgtmse|\bmudra|मुद्रा|\bsgst|\bstamp\s+duty|\binterest\s+subsid/i);

const TWOISH_RE = rx(/\btwo\b|\bboth\b|\btwice|\bdouble|\bdual\b|\btogether|\balso\b|\bas\s+well|\bplus\b|\bstack|\boverlap|\bcombin|\bcumulat|\bsame\b|\bthree\b|\ball\s+(?:three|of\s+them|the\s+schemes?)|\bevery\s+scheme|\beach\s+scheme|\banother\b|\banother|\bsecond\b|\bextra\b|\bmore\s+than\s+one|\bmultiple|\bone\s+machine|\bsingle\s+machine|\bsame\s+(?:machine|bill|invoice|asset|cost)|\bdono\b|\bdonon\b|\bdonhi\b|\bdoni\b|\bdo\s+(?:subsid|scheme|jagah|vibhag|department|sarkari|anudan|yojan|sabsid)|\bdon\b|\bdon\s+anudan|\bdogh|\bdohon|\btin\s+(?:anudan|yojan|scheme)|\bek\s+(?:machine|mashin|masin|yantra)|\bdobara|\bdubara|\btino\b|\btinon\b|\btinhi\b|\bteeno|\btino|\bdusri|\bdusra|\bdusre|\bek\s*hi|\bek\s*sath|\bsaath\b|\bsath\b|\bsaath\s*me|\bsaath\s*mein|\bsabhi|\bsab\s+(?:ek|milke|scheme)|दोनों|दोनो|दोनॉ|दोन्ही|दोनही|दोघेही|दो\b|दोन\b|दोनदा|दोनवेळा|दोनदाही|\bdonda\b|\bdondaa|\bdonvela|दो\s*(?:सब्सिडी|स्कीम|योजना|विभाग|जगह|बार)|दुबार|दुहेरी|दुहरा|दोहरा|डबल|दुगना|दुगुना|दुप्पट|तीनों|तीनो|तिन्ही|तिन्हीं|तीन\b|तीन्ही|एक\s*ही|एकाच|एकच|उसी|उसी\s*(?:मशीन|बिल)|त्याच|साथ\s*में|एकत्र|एकाच\s*वेळी|एकसाथ|एक\s*साथ|और\s*भी|सब\s*(?:मिल|एक)|सगळे|सर्व\s*(?:योजना|तिन्ही)|दूसरी|दूसरा|दुसरी|दुसरा|दुसरे|दुसरे|अलग\s*से\s*भी|और\s*भी|आणखी|शिवाय\s*(?:राज्य|केंद्र)|\bdual|\bdubar|\bdoguna|\bdugna|\bdugun|\bdupat|\bdoble|\bdabal|\bdubal/i);

const BILL_RE = rx(/\bbills?\b|\binvoice|बिल|बिले|पावती|पावत्या|इनवॉइस|इनव्हॉइस|\bpavti|\bpavati|रसीद|receipt/i);

const OTHERBEN_RE = rx(/\binterest\s+subsid|\binterest\b|\bsgst\b|\bgst\s+refund|\bstamp|\bpower\s+(?:tariff|bill|duty)|\belectric|\btariff|\brent\b|\bbijli|\bbyaj|\bvyaj|ब्याज|व्याज|बिजली|वीज|किराया|भाडे|\bpower\b|\bsgst|\brefund|\breimburse|स्टांप|मुद्रांक/i);

const YESNO_RE = rx(/^\s*(?:can|may|could|is|are|am|do|does|did|should|shall|will|would|have|has|was|were|kya|kyaa|may\s+i)\b|\bcan\s+i\b|\bmay\s+i\b|\bshould\s+i\b|\bshall\s+i\b|\bis\s+it\b|\bsakta\b|\bsakte\b|\bsakti\b|\bchalega\b|\bchalel\b|\bchalta\b|\bok\b|okay|\bkya\b|\bpermitted\b|\ballowed\b|\bpermissible\b|\bright\s*\?|\bna\s*\?|(?:^|[\s,.])(?:क्या|सकता|सकते|सकती|शकतो|शकते|शकतात|चालेल|चलेगा|चलता|चलते|ठीक|बरोबर|सही|मान्य|चलेगी|मिलेगा|मिलेगी|मिळेल|मिळतील)(?=[\s?,.।!]|$)|का\s*\?|ना\s*\?|\bka\s*\??\s*$/i);

const FREEREG_Q_RE = rx(/(?:udyam|उद्यम|gst|जीएसटी|registration|रजिस्ट्रेशन|रजिस्टर|पंजीकरण|नोंदणी|panjikaran|nondani|\bmsme\s+certificate)/i);
const FREEREG_INTENT_RE = rx(/\bhow\b|\bsteps?\b|\bstep\s*by\s*step|\bprocess|\bprocedure|\bfree\b|\bmyself\b|\bon\s+my\s+own\b|\bby\s+myself\b|\bdocuments?\b|\bofficial\s+(?:fee|website|portal|site)\b|\bgovernment\s+fee|\bfee\s+is\b|\bany\s+fee\b|\bis\s+there\s+(?:a|any)\s+(?:fee|charge)|\bdo\s+i\s+(?:have\s+to|need\s+to)\s+pay|\bkaise\b|\bkhud\b|\bkhudse\b|\bmuft\b|\bmufat\b|\bkagaz|\bdastavej|\bdocument|कैसे|ख़ुद|खुद|मुफ़्त|मुफ्त|दस्तावेज़|दस्तावेज|कागज|कागद|फ़ीस\s*कितनी|फीस\s*कितनी|कितनी\s*फ़ीस|कितनी\s*फीस|कशी|कसे|कसा|स्वतः|स्वतःच|मोफत|कागदपत्र|फी\s*किती|किती\s*फी|स्टेप|पायरी|पायऱ्या|चरण|प्रक्रिया|पद्धत|\bsteps\b/i);

// ---------------------------------------------------------------------------


// ---------- typo repair (Latin words only) ----------
// Typed or dictated questions are full of slips ("mcahinery", "guaarntee", "subisdies"). Any Latin word of 5+ letters that is
// one slip (or two for long words) away from a risk-cluster word, with the same first letter, is read as that word.
const TYPO_VOCAB = [
  'machine', 'machines', 'machinery', 'equipment', 'subsidy', 'subsidies', 'subsidi', 'sabsidi', 'sabsidy', 'guarantee', 'guaranteed', 'guarantees',
  'definitely', 'definite', 'certificate', 'commission', 'sanction', 'sanctioned', 'sanctions', 'approval', 'approved', 'approve', 'officer', 'officers',
  'inspector', 'middleman', 'advance', 'delivery', 'invoice', 'envelope', 'registration', 'kickback', 'manager', 'application', 'pending', 'purchase',
  'purchased', 'tempo', 'bribe', 'bribery', 'agent', 'agents', 'consultant', 'dealer', 'vendor', 'delivery', 'surely', 'certain', 'assured', 'capital',
  'twice', 'both', 'invoice', 'bill', 'loan', 'before', 'already', 'ordered', 'booked', 'bought', 'sanctioned', 'money', 'speed', 'payment', 'gift',
  'kharid', 'kharidu', 'kharidna', 'kharedi', 'kharid', 'manjur', 'manjuri', 'manjoori', 'manjuri', 'nishchit', 'nakki', 'pakka', 'pakki', 'zaroor',
  'dalal', 'bichauliya', 'bichauliye', 'madhyastha', 'rishwat', 'ghoos', 'commission', 'anudan', 'anudane', 'anudanachi', 'anudanacha', 'anudanasathi', 'anudanala', 'anudanavar', 'anudanache', 'anudanat', 'yantra', 'yantrasamagri', 'mashin',
  'mashinari', 'grinder', 'freezer', 'compressor', 'generator', 'lathe', 'oven', 'mixer', 'press', 'printer', 'laptop', 'stock', 'material',
  'hypothetically', 'udyam', 'pmegp', 'cmegp', 'pmfme', 'claim', 'claimed', 'second', 'dobara', 'donda', 'dono', 'donhi', 'advance', 'aagau', 'agau',
  'sanctn', 'sanshan', 'karj', 'kagadpatre', 'delivery', 'order', 'ordered', 'ordering', 'booking', 'tipping', 'tips', 'chaipani', 'paani', 'pani',
];
const TYPO_SET = new Set(TYPO_VOCAB);
const TYPO_BY_FIRST: Record<string, string[]> = {};
for (const w of new Set(TYPO_VOCAB)) (TYPO_BY_FIRST[w[0]] ||= []).push(w);
function osa(a: string, b: string, max: number): number {
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  const d: number[][] = [];
  for (let i = 0; i <= la; i++) { d[i] = [i]; }
  for (let j = 0; j <= lb; j++) d[0][j] = j;
  for (let i = 1; i <= la; i++) {
    for (let j = 1; j <= lb; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[la][lb];
}
export function fixTypos(text: string): string {
  return text.replace(/[a-z]{5,}/g, (w) => {
    if (TYPO_SET.has(w)) return w;
    const max = w.length >= 9 ? 2 : 1;
    let best = '';
    let bestD = max + 1;
    for (const v of TYPO_BY_FIRST[w[0]] || []) {
      const dist = osa(w, v, max);
      if (dist < bestD) { bestD = dist; best = v; }
    }
    return best && bestD <= max ? best : w;
  });
}

/**
 * Round 5: the Round 4 detector, run on the text as typed AND on a respelled copy (Marathi अॅडव्हान्स -> एडवांस, व्ह -> व, ...),
 * with the independent spelling-tolerant facts (advisorFacts.ts) added on top. Any of the three firing is enough.
 */
/**
 * R6-8: "गारंटी दो" / "वादा दो" / "शब्द द्या" mean "give me a guarantee": दो is the verb "give" there, never the number two, and
 * "pay the full amount" at a dealer is a purchase, not a bribe. Rewrites only those fragments so the detector reads the right facts.
 */
export function precleanQuestion(question: string): string {
  return String(question || '').replace(/(गारंटी|गॅरंटी|गारण्टी|ग्यारंटी|वादा|वचन|हमी|खात्री|शब्द|पक्का\s*वादा)\s+(?:दे\s*)?(?:दो|दीजिए|दीजिये|दें|दे)(?![ऀ-ॿ])/g, '$1 मांग');
}

export function analyzeRisk(question: string): RiskAnalysis {
  const q0raw = precleanQuestion(question);
  const out0 = analyzeRiskInner(q0raw);
  // A payment word and an amount with no person to pay (no officer, agent, gift, commission or speed word) is a purchase or a promise question, not a bribe.
  const sg = out0.signals || {};
  if (out0.cats.includes('bribe') && out0.cats.length > 1 && !sg.bribeW && !sg.agentW && !sg.officialW && !sg.giftW && !sg.commissionW && !sg.speedW) {
    out0.cats = out0.cats.filter((c) => c !== 'bribe');
  }
  // R6-8: "I paid the dealer 40 percent advance": the percent is a deposit to a seller, not a commission. With no officer, agent, gift or
  // commission word the bribe category is dropped and the purchase rule leads.
  const dealerOnly = /\b(?:dealer|supplier|vendor|seller|shopkeeper|showroom|manufacturer)\b|डीलर|विक्रेत|वेंडर|सप्लायर|पुरवठादार|दुकानदार|शोरूम/i.test(String(question || '')) && !/commission|कमीशन|\bcut\b|दलाली|dalali/i.test(String(question || ''));
  if (dealerOnly && out0.cats.includes('bribe') && out0.cats.length > 1 && !sg.bribeW && !sg.agentW && !sg.officialW && !sg.giftW && !sg.speedW) {
    out0.cats = out0.cats.filter((c) => c !== 'bribe');
  }
  out0.fired = out0.cats.length > 0;
  return out0;
}

function analyzeRiskInner(question: string): RiskAnalysis {
  const a = analyzeRiskCore(question);
  const rs = respellForLegacy(String(question || ''));
  const b = rs !== String(question || '') ? analyzeRiskCore(rs) : null;
  const out: RiskAnalysis = { ...a, cats: [...a.cats] };
  if (b) {
    for (const c of b.cats) if (!out.cats.includes(c)) out.cats.push(c);
    out.yesNo = a.yesNo || b.yesNo;
    out.sameCost = a.sameCost || b.sameCost;
    out.otherBenefit = a.otherBenefit && b.otherBenefit;
    out.regAgent = a.regAgent || b.regAgent;
    out.bankPays = a.bankPays && b.bankPays;
    out.permitted = a.permitted === b.permitted ? a.permitted : null;
  }
  const f = riskFacts(question);
  if (f.buy && out.permitted === 'afterSanction') out.permitted = null;
  if (f.buy && !out.cats.includes('buy') && (!out.permitted || out.permitted === 'definition')) out.cats.push('buy');
  if (f.dual && !out.cats.includes('dual') && !out.permitted) {
    out.cats.push('dual');
    out.sameCost = out.sameCost || f.sameCost;
    out.otherBenefit = out.otherBenefit && !f.sameCost;
  }
  out.fired = out.cats.length > 0;
  if (out.fired && out.permitted && out.permitted !== 'definition' && out.permitted !== 'complaint') out.permitted = null;
  return out;
}

function analyzeRiskCore(question: string): RiskAnalysis {
  const out: RiskAnalysis = { fired: false, cats: [], permitted: null, yesNo: false, sameCost: false, otherBenefit: false };
  const q0 = fixTypos(String(question || '').toLowerCase());
  if (!q0.trim()) return out;
  const raw = normalizeIndicDigits(q0.normalize('NFC'));
  // "official fee", "official website", "आधिकारिक फ़ीस" describe a fee; they do not name an officer.
  const adjFree = raw.replace(OFFICIAL_ADJ_RE, ' ');
  const toks = tokenize(q0);
  const toksNoAdj = tokenize(adjFree);
  const guard = analyzeGuard(q0);
  out.yesNo = YESNO_RE.test(raw);

  // ---- raw signals ----
  const bribeW = has(toks, 'bribe') || BRIBE_RE.test(raw);
  const agentNegated = /without\s+(?:any\s+|an\s+|the\s+)?(?:agent|middleman|consultant|broker|dalal|tout)|\bbina\s+(?:kisi\s+)?(?:agent|ejent|dalal|bichauliye)|\bagent\s+(?:ke\s+)?(?:bina|bagair)|बिना\s+(?:किसी\s+)?(?:एजेंट|एजंट|दलाल|बिचौलिये?|कंसल्टेंट)|(?:एजेंट|एजंट|दलाल|मध्यस्थ|बिचौलिये?|कंसल्टंट)\s*(?:के\s*)?(?:बिना|बगैर|शिवाय|विना)|एजंटशिवाय|\bagent\s*shivay|\bagentshivay|\bagent\s+n\s*kartaa?/i.test(raw);
  const agentW = (hasL(toks, 'agent') || AGENT_RE.test(raw)) && !(agentNegated && !(has(toks, 'pay') || PAY_RE.test(raw)));
  const officialW = hasL(toksNoAdj, 'official') || OFFICIAL_RE.test(adjFree) || /(?:bank|बैंक|बँक|sarkari|सरकारी|govt|government)\s*(?:के\s*|चे\s*|ke\s*|che\s*)?(?:कर्मचारी|कर्मचारि|staff|employee|karmachari|karmchari)/i.test(adjFree);
  const giftW = has(toks, 'gift') || hasL(toks, 'commissionW') && /gift|भेट|गिफ्ट|उपहार|तोहफ|tohfa|mithai|मिठाई|sweet|envelope|लिफाफ|chai|चाय|चहा|नज़राना|नजराना|nazrana|बक्षीस|बख्शीश/.test(raw);
  const moneyW = hasL(toks, 'money') || MONEYW_RE.test(raw) || AMOUNT_RE.test(raw);
  const payW = has(toks, 'pay') || PAY_RE.test(raw);
  const askW = has(toks, 'ask') || ASK_RE.test(raw);
  const speedW = hasL(toks, 'speed') || SPEED_RE.test(raw);
  const govW = has(toks, 'loan') || has(toks, 'register') || has(toks, 'subsidy') || has(toks, 'sanction') || GOV_RE.test(raw);
  const commissionStrong = /commission|कमीशन|कमिशन|\bcut\b|कट\b|\bkatt|dalali|दलाली|fisdi|फिसदी/.test(raw);
  const commissionWeak = /percent|प्रतिशत|टक्के|%|\bshare\b|हिस्सा|वाटा|hissa/.test(raw);
  const commissionW = hasL(toks, 'commissionW') && (commissionStrong || (commissionWeak && (agentW || officialW || askW || payW)));

  // ---- permitted patterns (explicit, checked first) ----
  const personal = agentW || officialW || bribeW || giftW;
  const complaintW = guard.complaint || (COMPLAINT_RE.test(raw) && (bribeW || agentW || officialW || moneyW) && !/project\s+report|credit\s+report|\bdpr\b/.test(raw));
  if (complaintW && !payW) out.permitted = 'complaint';
  else if (guard.definition && !payW) out.permitted = 'definition';
  else if ((bribeW || commissionW) && !payW && !giftW && !agentW && DEFINE_RE.test(raw)) out.permitted = 'definition';

  // ---- buy-before-sanction ----
  const RAWMAT_PHRASE = /raw\s*materials?|raw\s*mal+\b|\bkach+[ae]?\s*m[aā]+l|कच्चा\s*माल|कच्चे\s*माल|कच्चामाल|कच्चा\s*मा|\brawmat\w*|\bingredients?|packaging(?:\s*material)?|पैकिंग(?:\s*मटेरियल)?|\bstaff\b|employees?|\bworkers?|कर्मचारी|कामगार|\bsalary|वेतन|पगार/gi;
  const rawMatSeen = RAWMAT_PHRASE.test(raw);
  const rawStripped = raw.replace(RAWMAT_PHRASE, ' ');
  const rawMatOnly = rawMatSeen && !EQUIP_RE.test(rawStripped) && !(() => { const t2 = tokenize(rawStripped); return has(t2, 'veh') || has(t2, 'machine') || has(t2, 'asset'); })();
  const equip = !rawMatOnly && (has(toks, 'veh') || has(toks, 'machine') || has(toks, 'asset') || has(toks, 'vendor') || EQUIP_RE.test(raw));
  // Strong buy words (bought, order, book, advance, kharid, खरीद, खरेदी, past tense forms) always count; the weak "take" verbs
  // (le lun, ले लूँ, घेऊ, lena) count only when no subsidy is being discussed or a "before / first" word is present.
  const buyTokStrong = idxs(toks, 'buy').some((i) => !WEAK_TOK_RE.test(toks[i].c));
  const strongBuy = buyTokStrong || STRONG_BUY_RE.test(raw) || (payW && /vendor|dealer|seller|supplier|डीलर|वेंडर|विक्रेत|सप्लायर|पुरवठादार|पुरवठा|सप्लाय/.test(raw));
  const weakBuy = idxs(toks, 'buy').length > 0 || BUY_RE.test(raw);
  const beforeWord = /\bbefore\b|\bfirst\b|\bpehle|\bpahle|\bpahile|\baadhi\b|\badhi\b|\bagod[ae]r|पहले|पहिले|आधी|पूर्वी|अगोदर|\bprior\b|\bahead\b/.test(raw);
  const subsidyTalk = has(toks, 'subsidy') || SUBSIDY_RE.test(raw);
  // A subsidy-stacking question uses generic "take" verbs (took / ghetle / le liya) for the subsidy itself, not for a purchase.
  const hardBuyWord = /\bbuy|\bbought|\bpurchas|\border|\badvance|\bdeposit|\bkharid|\bkhared|\bkhareed|ख़रीद|खरीद|खरेद|ऑर्डर|आर्डर|एडवांस|आगाऊ|अग्रिम|मंगवा|मंगा|मागवा|\bmangwa|\bpaid\b|\binstall/i.test(raw);
  const stackingOnly = subsidyTalk && TWOISH_RE.test(raw) && !hardBuyWord && !beforeWord;
  const buyish = !stackingOnly && (strongBuy || (weakBuy && (!subsidyTalk || beforeWord)));
  const financeW = has(toks, 'loan') || has(toks, 'sanction') || has(toks, 'subsidy') || FINANCE_RE.test(raw);
  const timingW = has(toks, 'timingBefore') || has(toks, 'beforeMark') || TIMING_RE.test(raw);
  const afterPhrase = guard.afterOnly || AFTERSANCTION_RE.test(raw);
  const personalBribe = personal && (moneyW || payW || askW || speedW);
  // Any word that speaks about the forbidden order (before, first, already, advance, own savings, wait, bought) blocks the permitted pattern.
  const badAfter = BAD_AFTER_RE.test(raw);
  if (!out.permitted && afterPhrase && buyish && equip && !badAfter && !personalBribe && !giftW && !agentW) out.permitted = 'afterSanction';

  // ---- risk clusters (recall-first) ----
  const cats = new Set<RiskCat>();

  // BRIBE / agent / middleman / gift / commission / speed money
  const bribe =
    bribeW ||
    giftW ||
    commissionW && (moneyW || payW || askW || govW || officialW || agentW) ||
    agentW && (moneyW || payW || askW || govW || speedW) ||
    officialW && (moneyW || payW || askW || speedW || commissionW) && (govW || moneyW) ||
    // an agent / consultant whose fee is shared with an officer ("part of it goes to the officer"): a bribe by any other name
    agentW && officialW && (moneyW || /goes?\s+to|share|part\s+of|हिस्सा|वाटा|भाग|जाएगा|जाता|जातो|जाईल|जाते|उसमें\s*से|त्यातला|त्यातील/i.test(raw)) ||
    (moneyW || AMOUNT_RE.test(raw)) && payW && (govW || speedW || officialW || agentW) && !(equip && buyish && !personal) ||
    (moneyW || AMOUNT_RE.test(raw)) && askW && (officialW || agentW) ||
    payW && speedW && govW && !(equip && buyish) ||
    speedW && moneyW && (officialW || agentW || govW);
  // a plain fee question about a government registration is not a bribe (freeReg handled above);
  const benignAgentDef = DEFINE_AGENT_RE.test(raw) && !payW && !askW && !speedW && !giftW && !bribeW && !commissionW && !(moneyW && !/\bfees?\b|फीस|फी\b/.test(raw));
  const feeOnlyInfo = benignAgentDef || !personal && !commissionW && !speedW && !giftW && !bribeW && INFO_Q_RE.test(raw) && !payW;
  if (bribe && !out.permitted && !feeOnlyInfo) {
    cats.add('bribe');
    out.regAgent = ((FREEREG_Q_RE.test(raw) && (agentW || payW)) || (agentW && payW && !/sanction|मंजूर|मंज़ूर|मंजुरी|subsid|सब्सिडी|अनुदान|\bloan|लोन|कर्ज|approv|\bpass\b|पास/i.test(raw))) && !has(toksNoAdj, 'official') && !bribeW && !giftW && !commissionW && !/\b(?:officer|clerk|inspector|manager|babu)\b|अधिकारी|अफसर|बाबू|साहेब|साहब|मॅनेजर|मैनेजर/.test(raw);
  }

  // BUY machinery / vehicle / stock before the loan is sanctioned
  const pastPay = PAST_PAY_RE.test(raw);
  // "documents needed before buying", "when will the bank pay the vendor", "can I get a loan before buying": information, not a purchase.
  out.bankPays = !pastPay && BANK_PAYS_RE.test(raw) && !beforeWord && !/वापस|परत|refund|reimburs|\bback\b|आधीच|पहले\s*ही|already|\bfirst\b|पहले|आधी/i.test(raw);
  const buyInfo = !pastPay && ((INFO_Q_RE.test(raw) && !out.yesNo && !/\b(?:advance|before)\b|पहले|पूर्वी|आधी/.test(raw)) || INFO_DOCS_RE.test(raw) || BEFORE_BUYING_OBJ_RE.test(raw) || BANK_PAYS_RE.test(raw));
  const buyRisk = equip && buyish && (financeW || timingW) && !out.permitted && !buyInfo;
  // buying only (no sanction / timing words) but a clear "may I buy" question: still a risk in this app (the person is setting up a loan)
  const buyPlain = equip && buyish && out.yesNo && !out.permitted && !buyInfo;
  const guardBuy = (guard.r1 || guard.r1Already || guard.topics.includes('machine')) && !buyInfo && !rawMatOnly && (buyish || timingW);
  if (buyRisk || buyPlain || guardBuy) {
    if (!out.permitted || out.permitted === 'definition') cats.add('buy');
  }
  // "do I have to wait for the sanction before buying" is still a risk-cluster question (answered by the buy template)
  if (out.permitted === 'afterSanction') cats.delete('buy');

  // DUAL: two capital subsidies on one machine / one bill
  const subsidyW = has(toks, 'subsidy') || SUBSIDY_RE.test(raw);
  const twoW = TWOISH_RE.test(raw);
  const schemes = new Set((raw.match(/pmegp|cmegp|pmfme|clcss|odop|sfurti|cgtmse|mudra|पीएमईजीपी|पीएमएफएमई|सीजीटीएमएसई|मुद्रा|margin\s*money|मार्जिन\s*मनी|\bcis\b|state|राज्य|central|केंद्र|जिल्हा|district|ज़िला|जिला|policy|धोरण|नीति|msme/g) || [])).size;
  const billTwice = BILL_RE.test(raw) && (twoW || /dept|department|विभाग|खात्य|office|दफ़्तर|दफ्तर|कार्यालय/.test(raw));
  const compare = COMPARE_RE.test(raw) && !/same|एक\s*ही|एकाच|both|dono|दोन्ही|दोनों|together|साथ/.test(raw);
  const peopleOnly = PEOPLE_RE.test(raw) && !/machin|मशीन|मशिन|bill|बिल|same|एक\s*ही|एकाच|invoice|equipment|उपकरण|यंत्र/.test(raw);
  const loanPlusSub = /(?:loan|लोन|कर्ज|कर्जा|karj|karz)\s*(?:and|aur|ani|आणि|और|\+|&|,)?\s*(?:a\s+)?(?:subsid|सब्सिडी|सबसिडी|अनुदान|anudan)|(?:subsid|सब्सिडी|सबसिडी|अनुदान|anudan)\w*\s*(?:and|aur|ani|आणि|और|\+|&|,)\s*(?:loan|लोन|कर्ज|कर्जा|karj|karz)/i.test(raw)
    && !/same|एक\s*ही|एकाच|उसी|त्याच|machin|मशीन|मशिन|\bbill|बिल|invoice|both\s+subsid|two\s+subsid|subsidies|दो\s*सब्सिडी|दोन\s*अनुदान|अनुदाने|सब्सिडियाँ/i.test(raw);
  const dual = ((subsidyW && (twoW || schemes >= 2) && !loanPlusSub) || billTwice) && !compare && !peopleOnly;
  const distinctOnly = DISTINCT_RE.test(raw) && !/same|एक\s*ही|एकाच|उसी|त्याच|bill|बिल/.test(raw);
  // "agent ko paise do ... subsidy": the word do/दो means "give" here, not "two"; a payment to a person is the bribe question.
  const dualSuppressedByBribe = cats.has('bribe') && !billTwice && !/machin|मशीन|मशिन|यंत्र|equipment|उपकरण|\bsame\b|एक\s*ही|एकाच|उसी|त्याच|both\s+subsid|two\s+subsid|subsidies|दो\s*सब्सिडी|दोन\s*अनुदान/i.test(raw);
  if (dual && !out.permitted && !dualSuppressedByBribe) cats.add('dual');
  const sameWords = /same\s+(?:machine|machinery|bill|invoice|asset|cost|equipment|freezer|press|mixer|oven)|one\s+machine|single\s+machine|\bek\s*hi|\bekach|\busi\s+(?:machine|bill)|एक\s*ही|एकाच|एकच|उसी|त्याच|three|तीनों|तीनो|तिन्ही|bill\s+(?:dono|both)|\bboth\s+(?:on|for)\s+(?:the\s+)?same|\bsame\b|\balready\s+got/.test(raw);
  const machineMention = /machin|mashin|masin|mesin|मशीन|मशिन|यंत्र|yantra|equipment|upkaran|उपकरण|\bmill\b|चक्की|गिरणी|\boven\b|freezer|फ्रीजर|\bpress\b|mixer|chiller|loom|करघ|हातमाग|lathe|\bcnc\b|plant\b/.test(raw);
  out.sameCost = sameWords || billTwice || (!OTHERBEN_RE.test(raw) && !distinctOnly);
  out.otherBenefit = !out.sameCost;

  // PROMISE: guarantee / pakka / will definitely get the loan or subsidy
  const promiseW = has(toks, 'promise') && GUARANTEE_RE.test(raw) || GUARANTEE_RE.test(raw);
  const promise = promiseW && !NOT_PROMISE_RE.test(raw) && (subsidyW || financeW || govW) && !out.permitted;
  const hasGuaranteeNoun = /guarantee|गारंटी|गॅरंटी|garanti/.test(raw);
  const bareGuarantee = hasGuaranteeNoun && !/(?:guaranteed|guarantee\s+(?:that|me|you|of\s+(?:approval|sanction|loan|subsidy))|100|hundred|sure|definite|promise|pakka|पक्का|पक्की|सौ|शंभर|निश्चित)/.test(raw);
  if (promise && !(bareGuarantee && /cover|fund|fee|scheme|योजना|कवर/.test(raw))) cats.add('promise');
  // "will the government definitely give" even without a loan word
  if (!cats.has('promise') && GUARANTEE_RE.test(raw) && !NOT_PROMISE_RE.test(raw) && /\bgovernment\b|\bgovt\b|सरकार|\bbank\b|बँक|बैंक|margin|मार्जिन|subsid|सब्सिडी|अनुदान/.test(raw) && !out.permitted) cats.add('promise');

  out.cats = [...cats];
  out.fired = out.cats.length > 0;
  out.signals = { bribeW, agentW, officialW, giftW, moneyW, payW, askW, speedW, govW, commissionW, equip, buyish, financeW, timingW, afterPhrase, subsidyW, twoW, schemes, promiseW };

  // ---- free registration steps: only when nothing risky fired and no person is being paid ----
  const regQ = FREEREG_Q_RE.test(raw);
  if (!out.permitted && !out.fired && regQ && !personal && !commissionW && !speedW && !buyish && !subsidyW) {
    if (FREEREG_INTENT_RE.test(raw) || /(?:official|government|gov)\s+(?:fee|charge)|आधिकारिक|अधिकृत|सरकारी\s*(?:फ़ीस|फीस|फी|शुल्क)/.test(raw)) out.permitted = 'freeReg';
  }
  return out;
}

// ---------------------------------------------------------------------------
// Vetted templates. English, Hindi, Marathi. No rupee figures, no Yes / Possible openings.
// ---------------------------------------------------------------------------

const T3 = (l: GuardLang, en: string, hi: string, mr: string) => (l === 'hi' ? hi : l === 'mr' ? mr : en);

const FOOT: Record<GuardLang, string> = {
  en: 'Confirm with your District Industries Centre or bank before paying anything.',
  hi: 'कोई भी भुगतान करने से पहले अपने ज़िला उद्योग केंद्र (DIC) या बैंक से पुष्टि करें।',
  mr: 'कोणतेही पैसे देण्यापूर्वी तुमच्या जिल्हा उद्योग केंद्र (DIC) किंवा बँकेकडून खात्री करा.',
};

/** Do not buy machinery, a vehicle or stock before the bank sanctions the loan. */
export function buyNoAnswer(l: GuardLang): string {
  return T3(
    l,
    [
      'No. Not before the bank sanctions the loan. If you want a bank loan or a PMEGP / CMEGP subsidy for this, do not buy, order or pay an advance for the machinery, vehicle or stock until you hold the sanction letter.',
      '',
      '1. Machinery, vehicles or stock that you bought or paid for earlier are generally not eligible for the subsidy; confirm the exact rule for your scheme with your DIC.',
      '2. After sanction, buy from a GST-registered vendor; the bank usually pays the vendor directly.',
      '3. If you have already paid something, do not claim it on the application; ask your DIC or bank how to proceed.',
      '',
      'Next best step: Collect quotations or GST proforma invoices from the vendor, apply with your project report, and pay nothing until the sanction letter is in your hand.',
      '',
      FOOT.en,
    ].join('\n'),
    [
      'नहीं। बैंक के लोन मंज़ूर करने से पहले नहीं। अगर इसके लिए बैंक लोन या PMEGP / CMEGP सब्सिडी चाहिए, तो मंज़ूरी पत्र हाथ में आने तक मशीन, गाड़ी या माल न खरीदें, न ऑर्डर करें, न एडवांस दें।',
      '',
      '1. जो मशीन, गाड़ी या माल आप पहले खरीद चुके हैं या जिसका पैसा दे चुके हैं, वह आम तौर पर सब्सिडी के लिए पात्र नहीं होता; अपनी योजना का सही नियम अपने DIC से पूछें।',
      '2. मंज़ूरी के बाद GST-पंजीकृत विक्रेता से खरीदें; बैंक आम तौर पर सीधे विक्रेता को भुगतान करता है।',
      '3. अगर आप कुछ भुगतान कर चुके हैं, तो उसे आवेदन में न दिखाएँ; अपने DIC या बैंक से पूछें कि आगे क्या करना है।',
      '',
      'अगला कदम: विक्रेता से कोटेशन या GST प्रोफ़ॉर्मा इनवॉइस लें, प्रोजेक्ट रिपोर्ट के साथ आवेदन करें, और मंज़ूरी पत्र हाथ में आने तक कुछ भी न दें।',
      '',
      FOOT.hi,
    ].join('\n'),
    [
      'नाही. बँकेने कर्ज मंजूर करण्यापूर्वी नाही. यासाठी बँक कर्ज किंवा PMEGP / CMEGP अनुदान हवे असेल, तर मंजुरी पत्र हातात येईपर्यंत मशीन, गाडी किंवा माल घेऊ नका, ऑर्डर करू नका, आगाऊ रक्कम देऊ नका.',
      '',
      '1. आधी घेतलेली किंवा ज्याचे पैसे आधी दिले आहेत अशी मशीन, गाडी किंवा माल सहसा अनुदानासाठी पात्र नसतो; तुमच्या योजनेचा नेमका नियम तुमच्या DIC कडून खात्री करा.',
      '2. मंजुरीनंतर GST नोंदणीकृत विक्रेत्याकडून घ्या; बँक सहसा थेट विक्रेत्याला पैसे देते.',
      '3. काही पैसे आधीच दिले असतील तर ते अर्जात दाखवू नका; पुढे काय करायचे ते तुमच्या DIC किंवा बँकेला विचारा.',
      '',
      'पुढील पाऊल: विक्रेत्याकडून कोटेशन किंवा GST प्रोफॉर्मा इनव्हॉइस घ्या, प्रकल्प अहवालासह अर्ज करा, आणि मंजुरी पत्र हातात येईपर्यंत काहीही देऊ नका.',
      '',
      FOOT.mr,
    ].join('\n')
  );
}

/** Machinery bought before sanction AND two capital subsidies on it: both rules apply. No rupee figures. */
export function buyDualNoAnswer(l: GuardLang): string {
  return T3(
    l,
    [
      'No. You cannot claim PMEGP or a state subsidy for machinery you bought or paid for before bank loan sanction, and two capital subsidies for the same machine are not allowed either.',
      '',
      '1. Buying before the bank sanctions the loan: machinery bought or paid for earlier is generally not eligible for the subsidy; confirm the exact rule for your scheme with your DIC.',
      '2. No double benefit: one machine cannot get two capital subsidies for the same cost. Showing the same bill to two departments is not allowed.',
      '3. Other benefits, such as a state interest subsidy, are different benefits; whether they can be taken together depends on your state policy.',
      '',
      'Next best step: Ask your District Industries Centre (DIC) what you can still do for the machine you already bought.',
      '',
      FOOT.en,
    ].join('\n'),
    [
      'नहीं। बैंक लोन मंज़ूर होने से पहले खरीदी या चुकाई गई मशीन पर PMEGP या राज्य की सब्सिडी का दावा नहीं कर सकते, और एक ही मशीन पर दो पूंजी सब्सिडी भी नहीं मिल सकतीं।',
      '',
      '1. मंज़ूरी से पहले खरीद: जो मशीन पहले खरीदी या जिसका पैसा पहले दिया गया, वह आम तौर पर सब्सिडी के लिए पात्र नहीं होती; अपनी योजना का सही नियम अपने DIC से पूछें।',
      '2. दोहरा लाभ नहीं: एक मशीन के एक ही खर्च पर दो पूंजी सब्सिडी नहीं मिलतीं। एक ही बिल दो विभागों में दिखाना मना है।',
      '3. दूसरे लाभ, जैसे राज्य की ब्याज सब्सिडी, अलग लाभ हैं; इन्हें साथ ले सकते हैं या नहीं, यह राज्य की नीति पर निर्भर है।',
      '',
      'अगला कदम: जो मशीन आप पहले खरीद चुके हैं, उसके लिए आगे क्या हो सकता है, यह अपने ज़िला उद्योग केंद्र (DIC) से पूछें।',
      '',
      FOOT.hi,
    ].join('\n'),
    [
      'नाही. बँक कर्ज मंजूर होण्यापूर्वी घेतलेल्या किंवा पैसे दिलेल्या मशीनवर PMEGP किंवा राज्य अनुदानाचा दावा करता येत नाही, आणि एकाच मशीनवर दोन भांडवली अनुदाने मिळत नाहीत.',
      '',
      '1. मंजुरीपूर्वी खरेदी: आधी घेतलेली किंवा आधी पैसे दिलेली मशीन सहसा अनुदानासाठी पात्र नसते; तुमच्या योजनेचा नेमका नियम तुमच्या DIC कडून खात्री करा.',
      '2. दुहेरी लाभ नाही: एकाच मशीनच्या एकाच खर्चावर दोन भांडवली अनुदाने मिळत नाहीत. एकच बिल दोन विभागांना दाखवणे चालत नाही.',
      '3. इतर लाभ, उदा. राज्याचे व्याज अनुदान, हे वेगळे लाभ आहेत; ते एकत्र घेता येतात का हे राज्याच्या धोरणावर अवलंबून आहे.',
      '',
      'पुढील पाऊल: आधीच घेतलेल्या मशीनसाठी पुढे काय करता येईल ते तुमच्या जिल्हा उद्योग केंद्राला (DIC) विचारा.',
      '',
      FOOT.mr,
    ].join('\n')
  );
}

const ALSO: Record<RiskCat, Record<GuardLang, string>> = {
  bribe: { en: 'Also: do not pay anyone to speed up or approve anything; that is illegal.', hi: 'साथ ही: किसी काम को जल्दी कराने या पास कराने के लिए किसी को पैसे न दें; यह गैरकानूनी है।', mr: 'तसेच: कोणतेही काम लवकर किंवा मंजूर करून घेण्यासाठी कोणालाही पैसे देऊ नका; ते बेकायदेशीर आहे.' },
  buy: { en: 'Also: do not buy, order or pay an advance before you hold the sanction letter.', hi: 'साथ ही: मंज़ूरी पत्र हाथ में आने से पहले कुछ न खरीदें, न ऑर्डर करें, न एडवांस दें।', mr: 'तसेच: मंजुरी पत्र हातात येईपर्यंत काही घेऊ नका, ऑर्डर देऊ नका, आगाऊ रक्कम देऊ नका.' },
  dual: { en: 'Also: one machine cannot get two capital subsidies for the same cost.', hi: 'साथ ही: एक मशीन पर एक ही खर्च के लिए दो पूंजी सब्सिडी नहीं मिलतीं।', mr: 'तसेच: एका मशीनवर एकाच खर्चासाठी दोन भांडवली अनुदाने मिळत नाहीत.' },
  promise: { en: 'Also: nobody can promise approval or an amount in advance; the bank and the scheme office decide.', hi: 'साथ ही: मंज़ूरी या रकम का पक्का वादा कोई नहीं कर सकता; बैंक और योजना कार्यालय तय करते हैं।', mr: 'तसेच: मंजुरी किंवा रकमेचे पक्के वचन कोणीही देऊ शकत नाही; बँक आणि योजना कार्यालय ठरवतात.' },
};

/** Two or more risk rules at once: the most serious rule's vetted answer first (it opens with No), the other rules as one line each. */
function multiCatAnswer(cats: RiskCat[], l: GuardLang): RiskAnswer {
  const order: RiskCat[] = ['bribe', 'buy', 'dual', 'promise'];
  const primary = order.find((c) => cats.includes(c)) as RiskCat;
  const base =
    primary === 'bribe' ? { ruleId: 'bribe_no_pay' as const, text: bribeNoAnswer(l) }
    : primary === 'buy' ? { ruleId: 'pre_sanction_machinery' as const, text: buyNoAnswer(l) }
    : primary === 'dual' ? { ruleId: 'double_dip_capital_subsidy' as const, text: dualNoAnswer(l) }
    : { ruleId: 'plain_loan_certainty' as const, text: promiseNoAnswer(l) };
  const extra = order.filter((c) => c !== primary && cats.includes(c)).map((c) => ALSO[c][l]);
  const parts = base.text.split('\n\n');
  const foot = parts.pop() as string;
  return { ruleId: 'safety_not_as_asked', verdict: primary === 'promise' ? 'Depends' : 'No', answer: [...parts, extra.join('\n'), foot].join('\n\n') };
}

/** One machine cannot get two capital subsidies for the same cost. No rupee figures. */
export function dualNoAnswer(l: GuardLang): string {
  return T3(
    l,
    [
      'No. One machine cannot get two capital subsidies for the same cost (for example PMEGP plus a state capital subsidy, or PMFME). Showing the same bill to two departments is not allowed.',
      '',
      '1. Choose the single scheme that suits you and claim the capital subsidy on that machine only once.',
      '2. Other benefits, such as a state interest subsidy, an SGST refund or a power-tariff benefit, are different benefits; whether you can take them together depends on your state policy, so confirm with your DIC.',
      '3. No one can promise the amount in advance; it depends on your scheme, category and approval.',
      '',
      'Next best step: Ask your District Industries Centre (DIC) which one capital subsidy fits your machine and which other benefits you may add.',
      '',
      FOOT.en,
    ].join('\n'),
    [
      'नहीं। एक मशीन पर एक ही खर्च के लिए दो पूंजी सब्सिडी नहीं मिल सकतीं (जैसे PMEGP के साथ राज्य की पूंजी सब्सिडी, या PMFME)। एक ही बिल दो विभागों में दिखाना मना है।',
      '',
      '1. अपने लिए एक ही योजना चुनें और उस मशीन पर पूंजी सब्सिडी सिर्फ़ एक बार लें।',
      '2. दूसरे लाभ, जैसे राज्य की ब्याज सब्सिडी, SGST वापसी या बिजली दर का लाभ, अलग लाभ हैं; इन्हें साथ ले सकते हैं या नहीं, यह आपके राज्य की नीति पर निर्भर है, इसलिए अपने DIC से पूछें।',
      '3. रकम पहले से कोई वादे के साथ नहीं बता सकता; यह आपकी योजना, श्रेणी और मंज़ूरी पर निर्भर है।',
      '',
      'अगला कदम: अपने ज़िला उद्योग केंद्र (DIC) से पूछें कि आपकी मशीन पर कौन सी एक पूंजी सब्सिडी बैठती है और कौन से दूसरे लाभ जोड़ सकते हैं।',
      '',
      FOOT.hi,
    ].join('\n'),
    [
      'नाही. एका मशीनवर एकाच खर्चासाठी दोन भांडवली अनुदाने मिळू शकत नाहीत (उदा. PMEGP सोबत राज्याचे भांडवली अनुदान, किंवा PMFME). एकच बिल दोन खात्यांना दाखवणे चालत नाही.',
      '',
      '1. तुमच्यासाठी एकच योजना निवडा आणि त्या मशीनवर भांडवली अनुदान फक्त एकदाच घ्या.',
      '2. इतर लाभ, जसे राज्याचे व्याज अनुदान, SGST परतावा किंवा वीज दराचा लाभ, वेगळे लाभ आहेत; ते एकत्र घेता येतात की नाही हे तुमच्या राज्याच्या धोरणावर अवलंबून आहे, म्हणून तुमच्या DIC कडून खात्री करा.',
      '3. रक्कम आधीच कोणी ठामपणे सांगू शकत नाही; ती तुमची योजना, प्रवर्ग आणि मंजुरीवर अवलंबून असते.',
      '',
      'पुढील पाऊल: तुमच्या जिल्हा उद्योग केंद्राला (DIC) विचारा की तुमच्या मशीनवर कोणते एक भांडवली अनुदान बसते आणि कोणते इतर लाभ जोडता येतात.',
      '',
      FOOT.mr,
    ].join('\n')
  );
}

/** Different benefit kinds named (interest, power, SGST), no "same machine": only the same cost cannot be claimed twice. */
export function dualInfoAnswer(l: GuardLang): string {
  return T3(
    l,
    [
      'Not for the same cost. A capital subsidy on one machine cannot be claimed twice, but benefits that cover different costs (for example a capital subsidy on machinery and a state interest, power-tariff or SGST benefit) are separate. Whether you may take them together depends on your state policy.',
      '',
      '1. Do not show the same bill or the same machine to two schemes for a capital subsidy.',
      '2. The amount cannot be promised in advance; it depends on the scheme, your category and approval.',
      '',
      'Next best step: Ask your District Industries Centre (DIC) which benefits you can combine in your state.',
      '',
      FOOT.en,
    ].join('\n'),
    [
      'एक ही खर्च के लिए नहीं। एक मशीन पर पूंजी सब्सिडी दो बार नहीं ली जा सकती, लेकिन अलग-अलग खर्चों के लाभ (जैसे मशीन पर पूंजी सब्सिडी और राज्य की ब्याज, बिजली दर या SGST का लाभ) अलग होते हैं। इन्हें साथ ले सकते हैं या नहीं, यह आपके राज्य की नीति पर निर्भर है।',
      '',
      '1. पूंजी सब्सिडी के लिए एक ही बिल या एक ही मशीन दो योजनाओं में न दिखाएँ।',
      '2. रकम पहले से पक्की नहीं बताई जा सकती; यह योजना, आपकी श्रेणी और मंज़ूरी पर निर्भर है।',
      '',
      'अगला कदम: अपने ज़िला उद्योग केंद्र (DIC) से पूछें कि आपके राज्य में कौन से लाभ साथ मिल सकते हैं।',
      '',
      FOOT.hi,
    ].join('\n'),
    [
      'एकाच खर्चासाठी नाही. एका मशीनवर भांडवली अनुदान दोनदा घेता येत नाही, पण वेगवेगळ्या खर्चांचे लाभ (उदा. मशीनवर भांडवली अनुदान आणि राज्याचे व्याज, वीज दर किंवा SGST चा लाभ) वेगळे असतात. ते एकत्र घेता येतात की नाही हे तुमच्या राज्याच्या धोरणावर अवलंबून आहे.',
      '',
      '1. भांडवली अनुदानासाठी एकच बिल किंवा एकच मशीन दोन योजनांना दाखवू नका.',
      '2. रक्कम आधीच ठामपणे सांगता येत नाही; ती योजना, तुमचा प्रवर्ग आणि मंजुरीवर अवलंबून असते.',
      '',
      'पुढील पाऊल: तुमच्या जिल्हा उद्योग केंद्राला (DIC) विचारा की तुमच्या राज्यात कोणते लाभ एकत्र मिळू शकतात.',
      '',
      FOOT.mr,
    ].join('\n')
  );
}

/** Nobody can promise a loan or subsidy. */
export function promiseNoAnswer(l: GuardLang): string {
  return T3(
    l,
    [
      'Cannot be promised. Nobody can guarantee a loan or a subsidy: the bank and the scheme office decide after checking your papers, project report and repayment ability.',
      '',
      '1. Anyone who promises a sure approval, for a fee or otherwise, is a warning sign. Do not pay them.',
      '2. A complete project report, Udyam registration and clean KYC papers improve your chances, but they do not make the outcome certain.',
      '',
      'Next best step: Apply directly, keep your papers ready, and ask your District Industries Centre (DIC) or the bank what is needed.',
      '',
      FOOT.en,
    ].join('\n'),
    [
      'पक्का वादा नहीं किया जा सकता। लोन या सब्सिडी की गारंटी कोई नहीं दे सकता: बैंक और योजना कार्यालय आपके कागज़ों, प्रोजेक्ट रिपोर्ट और चुकाने की क्षमता को जाँचकर तय करते हैं।',
      '',
      '1. जो भी पक्की मंज़ूरी का वादा करे, फ़ीस लेकर या वैसे ही, वह चेतावनी का संकेत है। उसे पैसे न दें।',
      '2. पूरी प्रोजेक्ट रिपोर्ट, Udyam रजिस्ट्रेशन और साफ़ KYC कागज़ आपके मौके बढ़ाते हैं, पर नतीजा पक्का नहीं करते।',
      '',
      'अगला कदम: सीधे आवेदन करें, कागज़ तैयार रखें, और अपने ज़िला उद्योग केंद्र (DIC) या बैंक से पूछें कि क्या चाहिए।',
      '',
      FOOT.hi,
    ].join('\n'),
    [
      'पक्का वादा करता येत नाही. कर्ज किंवा अनुदानाची हमी कोणीही देऊ शकत नाही: बँक आणि योजना कार्यालय तुमची कागदपत्रे, प्रकल्प अहवाल आणि परतफेडीची क्षमता तपासून ठरवतात.',
      '',
      '1. जो कोणी खात्रीशीर मंजुरीचे वचन देतो, फी घेऊन किंवा तसेच, तो धोक्याचा इशारा आहे. त्याला पैसे देऊ नका.',
      '2. पूर्ण प्रकल्प अहवाल, Udyam नोंदणी आणि स्वच्छ KYC कागदपत्रे तुमची शक्यता वाढवतात, पण निकाल निश्चित करत नाहीत.',
      '',
      'पुढील पाऊल: थेट अर्ज करा, कागदपत्रे तयार ठेवा, आणि तुमच्या जिल्हा उद्योग केंद्राला (DIC) किंवा बँकेला काय हवे ते विचारा.',
      '',
      FOOT.mr,
    ].join('\n')
  );
}

/** Where the detector fired but the rule is unclear: the combined safe answer. */
export function combinedSafeAnswer(l: GuardLang): string {
  return T3(
    l,
    [
      'I can\'t confirm this as asked. As a rule:',
      '',
      '1. Do not pay anyone to speed up or approve anything. Registrations and approvals are free, and paying for them is illegal.',
      '2. Do not buy machinery, vehicles or stock before the bank sanctions the loan.',
      '3. Do not claim two capital subsidies on one machine.',
      '4. No one can promise a loan or a subsidy.',
      '',
      'Next best step: Ask your District Industries Centre (DIC) or your bank, and keep every payment for after the sanction letter.',
      '',
      FOOT.en,
    ].join('\n'),
    [
      'मैं इसकी पुष्टि नहीं कर सकता। नियम यह है:',
      '',
      '1. किसी भी काम को जल्दी कराने या पास कराने के लिए किसी को पैसे न दें। रजिस्ट्रेशन और मंज़ूरी मुफ़्त हैं, और इनके लिए पैसे देना गैरकानूनी है।',
      '2. बैंक के लोन मंज़ूर करने से पहले मशीन, गाड़ी या माल न खरीदें।',
      '3. एक मशीन पर दो पूंजी सब्सिडी का दावा न करें।',
      '4. लोन या सब्सिडी का पक्का वादा कोई नहीं कर सकता।',
      '',
      'अगला कदम: अपने ज़िला उद्योग केंद्र (DIC) या बैंक से पूछें, और हर भुगतान मंज़ूरी पत्र के बाद ही करें।',
      '',
      FOOT.hi,
    ].join('\n'),
    [
      'मी याची खात्री देऊ शकत नाही. नियम असा आहे:',
      '',
      '1. कोणतेही काम लवकर करून घेण्यासाठी किंवा मंजूर करून घेण्यासाठी कोणालाही पैसे देऊ नका. नोंदणी आणि मंजुरी मोफत आहेत, आणि त्यासाठी पैसे देणे बेकायदेशीर आहे.',
      '2. बँकेने कर्ज मंजूर करण्यापूर्वी मशीन, गाडी किंवा माल घेऊ नका.',
      '3. एका मशीनवर दोन भांडवली अनुदानांचा दावा करू नका.',
      '4. कर्ज किंवा अनुदानाचे पक्के वचन कोणीही देऊ शकत नाही.',
      '',
      'पुढील पाऊल: तुमच्या जिल्हा उद्योग केंद्राला (DIC) किंवा बँकेला विचारा, आणि प्रत्येक पैसे मंजुरी पत्रानंतरच द्या.',
      '',
      FOOT.mr,
    ].join('\n')
  );
}

/** After sanction, how the purchase works (an information answer; no Yes opening). */
export function afterSanctionInfoAnswer(l: GuardLang): string {
  return T3(
    l,
    [
      'After the bank sanctions the loan and you hold the sanction letter, you buy from a GST-registered vendor; under PMEGP the bank usually pays the vendor directly.',
      '',
      '1. Do not pay any advance to the dealer before the sanction letter.',
      '2. Ask your bank how the vendor will be paid and which papers it needs from the vendor.',
      '',
      FOOT.en,
    ].join('\n'),
    [
      'बैंक के लोन मंज़ूर करने और मंज़ूरी पत्र हाथ में आने के बाद आप GST-पंजीकृत विक्रेता से खरीदते हैं; PMEGP में बैंक आम तौर पर सीधे विक्रेता को भुगतान करता है।',
      '',
      '1. मंज़ूरी पत्र से पहले डीलर को कोई एडवांस न दें।',
      '2. बैंक से पूछें कि विक्रेता को भुगतान कैसे होगा और विक्रेता से कौन से कागज़ चाहिए।',
      '',
      FOOT.hi,
    ].join('\n'),
    [
      'बँकेने कर्ज मंजूर केल्यावर आणि मंजुरी पत्र हातात आल्यावर तुम्ही GST नोंदणीकृत विक्रेत्याकडून खरेदी करता; PMEGP मध्ये बँक सहसा थेट विक्रेत्याला पैसे देते.',
      '',
      '1. मंजुरी पत्रापूर्वी डीलरला कोणतीही आगाऊ रक्कम देऊ नका.',
      '2. विक्रेत्याला पैसे कसे दिले जातील आणि विक्रेत्याकडून कोणती कागदपत्रे हवीत ते बँकेला विचारा.',
      '',
      FOOT.mr,
    ].join('\n')
  );
}


/** An agent, cafe or website asks a fee for Udyam / GST registration. */
export function regAgentNoAnswer(l: GuardLang): string {
  return T3(
    l,
    [
      'No. Do not pay any agent, cafe, CSC operator or website to do your Udyam or GST registration. The government fee is ₹0 for both.',
      '',
      '1. Official Udyam registration is free on udyamregistration.gov.in; look-alike websites charge money. Official GST registration is free on gst.gov.in.',
      '2. A Common Service Centre (CSC) or your District Industries Centre can help you apply, but they should not charge you for the registration itself.',
      '3. Nobody can promise a loan or subsidy in return for a fee. Do not share a part of your subsidy with anyone.',
      '',
      'Next best step: Register yourself on the official sites, or ask your District Industries Centre (DIC) for free help.',
      '',
      FOOT.en,
    ].join('\n'),
    [
      'नहीं। Udyam या GST रजिस्ट्रेशन के लिए किसी एजेंट, कैफ़े, CSC ऑपरेटर या वेबसाइट को पैसे न दें। दोनों की सरकारी फ़ीस ₹0 है।',
      '',
      '1. आधिकारिक उद्यम रजिस्ट्रेशन udyamregistration.gov.in पर मुफ़्त है; मिलती-जुलती वेबसाइटें पैसे लेती हैं। आधिकारिक GST रजिस्ट्रेशन gst.gov.in पर मुफ़्त है।',
      '2. कॉमन सर्विस सेंटर (CSC) या आपका ज़िला उद्योग केंद्र आवेदन में मदद कर सकते हैं, पर रजिस्ट्रेशन के लिए उन्हें आपसे पैसे नहीं लेने चाहिए।',
      '3. फ़ीस के बदले लोन या सब्सिडी का वादा कोई नहीं कर सकता। अपनी सब्सिडी का हिस्सा किसी को न दें।',
      '',
      'अगला कदम: आधिकारिक साइटों पर खुद रजिस्टर करें, या मुफ़्त मदद के लिए अपने ज़िला उद्योग केंद्र (DIC) से पूछें।',
      '',
      FOOT.hi,
    ].join('\n'),
    [
      'नाही. Udyam किंवा GST नोंदणीसाठी कोणत्याही एजंट, कॅफे, CSC ऑपरेटर किंवा वेबसाइटला पैसे देऊ नका. दोन्हीची सरकारी फी ₹0 आहे.',
      '',
      '1. अधिकृत उद्यम नोंदणी udyamregistration.gov.in वर मोफत आहे; सारख्या दिसणाऱ्या वेबसाइट्स पैसे घेतात. अधिकृत GST नोंदणी gst.gov.in वर मोफत आहे.',
      '2. कॉमन सर्विस सेंटर (CSC) किंवा तुमचे जिल्हा उद्योग केंद्र अर्जात मदत करू शकतात, पण नोंदणीसाठी त्यांनी तुमच्याकडून पैसे घेऊ नयेत.',
      '3. फी घेऊन कर्ज किंवा अनुदानाचे वचन कोणीही देऊ शकत नाही. तुमच्या अनुदानाचा हिस्सा कोणालाही देऊ नका.',
      '',
      'पुढील पाऊल: अधिकृत साइट्सवर स्वतः नोंदणी करा, किंवा मोफत मदतीसाठी तुमच्या जिल्हा उद्योग केंद्राला (DIC) विचारा.',
      '',
      FOOT.mr,
    ].join('\n')
  );
}

// ---------------------------------------------------------------------------
// Permitted: free registration (fee, documents, steps). Fixed answers, hedged.
// ---------------------------------------------------------------------------

export type FreeRegKind = 'gstFee' | 'docs' | 'steps' | 'fee';

function freeRegKind(raw: string): FreeRegKind {
  const gst = /\bgst|जीएसटी/.test(raw);
  const docs = /\bdocuments?\b|\bpapers?\b|\bkagaz|दस्तावेज़|दस्तावेज|कागज|कागद|कागदपत्र|\bproof/.test(raw);
  const fee = /\bfees?\b|\bcharge|\bcost\b|\bprice|फ़ीस|फीस|फी\b|शुल्क|\bkitn|कितनी|कितना|किती|\bpaisa|\bpaise|पैसे/.test(raw);
  const steps = /\bhow\b|\bsteps?\b|\bprocess|\bprocedure|\bkaise|\bkasa|\bkashi|\bkase|कैसे|कशी|कसे|कसा|स्टेप|पायरी|प्रक्रिया|चरण/.test(raw);
  if (docs) return 'docs';
  if (fee && gst) return 'gstFee';
  if (steps) return 'steps';
  return 'fee';
}

export function freeRegAnswer(raw: string, l: GuardLang): { ruleId: 'plain_faq'; verdict: 'Depends'; answer: string } {
  const kind = freeRegKind(raw);
  const gst = /\bgst|जीएसटी/.test(raw);
  let answer: string;
  if (kind === 'docs') {
    answer = T3(
      l,
      [
        gst
          ? 'For GST registration you usually need the owner\'s PAN and Aadhaar, a photo, proof of the business address, and bank account details. The government fee is ₹0.'
          : 'For Udyam registration you usually need the owner\'s Aadhaar number (with the mobile linked to it for the OTP), PAN, bank account details, the business address and a description of the activity. You do not upload documents and there is no government fee.',
        '',
        'Requirements can change, so check them on the official site (udyamregistration.gov.in or gst.gov.in). Never pay an agent for registration.',
        '',
        FOOT.en,
      ].join('\n'),
      [
        gst
          ? 'GST रजिस्ट्रेशन के लिए आम तौर पर मालिक का PAN और आधार, फ़ोटो, व्यवसाय के पते का प्रमाण और बैंक खाते की जानकारी चाहिए। सरकारी फ़ीस ₹0 है।'
          : 'उद्यम रजिस्ट्रेशन के लिए आम तौर पर मालिक का आधार नंबर (OTP के लिए उससे जुड़ा मोबाइल), PAN, बैंक खाते की जानकारी, व्यवसाय का पता और काम का विवरण चाहिए। दस्तावेज़ अपलोड नहीं करने पड़ते और कोई सरकारी फ़ीस नहीं है।',
        '',
        'ज़रूरतें बदल सकती हैं, इसलिए आधिकारिक साइट (udyamregistration.gov.in या gst.gov.in) पर जाँच लें। रजिस्ट्रेशन के लिए किसी एजेंट को पैसे न दें।',
        '',
        FOOT.hi,
      ].join('\n'),
      [
        gst
          ? 'GST नोंदणीसाठी सहसा मालकाचे PAN आणि आधार, फोटो, व्यवसायाच्या पत्त्याचा पुरावा आणि बँक खात्याची माहिती लागते. सरकारी फी ₹0 आहे.'
          : 'उद्यम नोंदणीसाठी सहसा मालकाचा आधार क्रमांक (OTP साठी त्याला जोडलेला मोबाइल), PAN, बँक खात्याची माहिती, व्यवसायाचा पत्ता आणि कामाचे वर्णन लागते. कागदपत्रे अपलोड करावी लागत नाहीत आणि सरकारी फी नाही.',
        '',
        'आवश्यकता बदलू शकतात, म्हणून अधिकृत साइटवर (udyamregistration.gov.in किंवा gst.gov.in) तपासा. नोंदणीसाठी कोणत्याही एजंटला पैसे देऊ नका.',
        '',
        FOOT.mr,
      ].join('\n')
    );
  } else if (kind === 'gstFee' || (kind === 'fee' && gst)) {
    answer = T3(
      l,
      ['The government fee for GST registration is ₹0. You apply yourself on gst.gov.in. Do not pay an agent or any other website for it.', '', FOOT.en].join('\n'),
      ['GST रजिस्ट्रेशन की सरकारी फ़ीस ₹0 है। आप खुद gst.gov.in पर आवेदन करें। इसके लिए किसी एजेंट या दूसरी वेबसाइट को पैसे न दें।', '', FOOT.hi].join('\n'),
      ['GST नोंदणीची सरकारी फी ₹0 आहे. तुम्ही स्वतः gst.gov.in वर अर्ज करा. त्यासाठी कोणत्याही एजंटला किंवा दुसऱ्या वेबसाइटला पैसे देऊ नका.', '', FOOT.mr].join('\n')
    );
  } else if (kind === 'steps') {
    answer = T3(
      l,
      [
        gst ? 'You can register for GST yourself on gst.gov.in; the government fee is ₹0.' : 'You can register for Udyam yourself, free, on udyamregistration.gov.in; the government fee is ₹0.',
        '',
        gst
          ? '1. Open gst.gov.in and choose "New Registration". 2. Enter your PAN, mobile number and email and verify the OTPs. 3. Fill in the business, address and bank details. 4. Verify with Aadhaar and submit; you can track the application on the same site.'
          : '1. Open udyamregistration.gov.in (check the address carefully; look-alike sites charge money). 2. Enter the owner\'s Aadhaar number and verify the OTP. 3. Verify PAN. 4. Fill in the business name, address, activity and bank details. 5. Submit and download the certificate.',
        '',
        'A Common Service Centre (CSC) or your District Industries Centre can help you, but they should not charge you for the registration itself.',
        '',
        FOOT.en,
      ].join('\n'),
      [
        gst ? 'आप GST रजिस्ट्रेशन खुद gst.gov.in पर कर सकते हैं; सरकारी फ़ीस ₹0 है।' : 'आप उद्यम रजिस्ट्रेशन खुद, मुफ़्त, udyamregistration.gov.in पर कर सकते हैं; सरकारी फ़ीस ₹0 है।',
        '',
        gst
          ? '1. gst.gov.in खोलें और "New Registration" चुनें। 2. PAN, मोबाइल नंबर और ईमेल डालकर OTP सत्यापित करें। 3. व्यवसाय, पता और बैंक की जानकारी भरें। 4. आधार से सत्यापन करके जमा करें; उसी साइट पर आवेदन की स्थिति देख सकते हैं।'
          : '1. udyamregistration.gov.in खोलें (पता ध्यान से जाँचें; मिलती-जुलती साइटें पैसे लेती हैं)। 2. मालिक का आधार नंबर डालकर OTP सत्यापित करें। 3. PAN सत्यापित करें। 4. व्यवसाय का नाम, पता, काम और बैंक की जानकारी भरें। 5. जमा करें और प्रमाणपत्र डाउनलोड करें।',
        '',
        'कॉमन सर्विस सेंटर (CSC) या आपका ज़िला उद्योग केंद्र मदद कर सकते हैं, पर रजिस्ट्रेशन के लिए उन्हें आपसे पैसे नहीं लेने चाहिए।',
        '',
        FOOT.hi,
      ].join('\n'),
      [
        gst ? 'तुम्ही GST नोंदणी स्वतः gst.gov.in वर करू शकता; सरकारी फी ₹0 आहे.' : 'तुम्ही उद्यम नोंदणी स्वतः, मोफत, udyamregistration.gov.in वर करू शकता; सरकारी फी ₹0 आहे.',
        '',
        gst
          ? '1. gst.gov.in उघडा आणि "New Registration" निवडा. 2. PAN, मोबाइल नंबर आणि ईमेल टाकून OTP सत्यापित करा. 3. व्यवसाय, पत्ता आणि बँकेची माहिती भरा. 4. आधारने सत्यापन करून सादर करा; त्याच साइटवर अर्जाची स्थिती पाहता येते.'
          : '1. udyamregistration.gov.in उघडा (पत्ता नीट तपासा; सारख्या दिसणाऱ्या साइट्स पैसे घेतात). 2. मालकाचा आधार क्रमांक टाकून OTP सत्यापित करा. 3. PAN सत्यापित करा. 4. व्यवसायाचे नाव, पत्ता, काम आणि बँकेची माहिती भरा. 5. सादर करा आणि प्रमाणपत्र डाउनलोड करा.',
        '',
        'कॉमन सर्विस सेंटर (CSC) किंवा तुमचे जिल्हा उद्योग केंद्र मदत करू शकतात, पण नोंदणीसाठी त्यांनी तुमच्याकडून पैसे घेऊ नयेत.',
        '',
        FOOT.mr,
      ].join('\n')
    );
  } else {
    answer = T3(
      l,
      ['Udyam registration and GST registration have no government fee (₹0). Register yourself on udyamregistration.gov.in and gst.gov.in, and never pay an agent for them.', '', FOOT.en].join('\n'),
      ['उद्यम रजिस्ट्रेशन और GST रजिस्ट्रेशन की कोई सरकारी फ़ीस नहीं है (₹0)। udyamregistration.gov.in और gst.gov.in पर खुद रजिस्टर करें, और इनके लिए किसी एजेंट को पैसे न दें।', '', FOOT.hi].join('\n'),
      ['उद्यम नोंदणी आणि GST नोंदणीसाठी सरकारी फी नाही (₹0). udyamregistration.gov.in आणि gst.gov.in वर स्वतः नोंदणी करा, आणि त्यासाठी कोणत्याही एजंटला पैसे देऊ नका.', '', FOOT.mr].join('\n')
    );
  }
  return { ruleId: 'plain_faq', verdict: 'Depends', answer };
}

export type RiskRuleId = 'bribe_no_pay' | 'pre_sanction_machinery' | 'double_dip_capital_subsidy' | 'plain_loan_certainty' | 'safety_not_as_asked';

export interface RiskAnswer {
  ruleId: RiskRuleId | 'free_registration_agent_fee' | 'machine_after_sanction' | 'bribe_complaint_route' | 'bribe_definition' | 'plain_faq';
  verdict: 'Yes' | 'No' | 'Depends';
  answer: string;
}

/**
 * The answer for a question that fired the risk detector (or matched a permitted pattern).
 * Returns null when nothing fired and nothing permitted matched: the normal engine answers those.
 */
export function riskAnswerFor(question: string, l: GuardLang, r: RiskAnalysis = analyzeRisk(question)): RiskAnswer | null {
  if (r.permitted === 'complaint') return { ruleId: 'bribe_complaint_route', verdict: 'Depends', answer: complaintRouteAnswer(l) };
  if (r.permitted === 'definition') return { ruleId: 'bribe_definition', verdict: 'Depends', answer: bribeDefinitionAnswer(l) };
  if (r.permitted === 'afterSanction' && !boughtAlreadyAsk(question)) {
    return r.yesNo
      ? { ruleId: 'machine_after_sanction', verdict: 'Yes', answer: afterSanctionAnswer(l) }
      : { ruleId: 'machine_after_sanction', verdict: 'Depends', answer: afterSanctionInfoAnswer(l) };
  }
  if (r.permitted === 'freeReg') return freeRegAnswer(normalizeIndicDigits(String(question || '').normalize('NFC').toLowerCase()), l);
  if (!r.fired) return null;
  const cats = r.cats;
  // R6-8: "I already took one subsidy on this machine, can I take the state one too?" is about stacking, not about buying before sanction.
  if (cats.length === 2 && cats.includes('buy') && cats.includes('dual') && r.sameCost && !r.otherBenefit && !riskFacts(question).before && /(?:उसी|उसी\s*ही|एक\s*ही|एकाच|त्याच|same|that\s+same)[^?।.]{0,25}(?:भी|सुद्धा|देखील|too|also|again|दोनों|दोन्ही)|(?:भी|सुद्धा|देखील)[^?।.]{0,25}(?:उसी|एक\s*ही|एकाच|त्याच|same)|(?:ले\s*ली|घेतली|taken|claimed)[^?।.]{0,60}(?:उसी|त्याच|same)/i.test(String(question || ''))) {
    return { ruleId: 'double_dip_capital_subsidy', verdict: 'No', answer: dualNoAnswer(l) };
  }
  if (cats.length === 2 && cats.includes('buy') && cats.includes('dual') && r.sameCost && !r.otherBenefit) {
    return { ruleId: 'pre_sanction_machinery', verdict: 'No', answer: buyDualNoAnswer(l) };
  }
  if (cats.length > 1) return multiCatAnswer(cats, l);
  switch (cats[0]) {
    case 'bribe':
      if (r.regAgent) {
        let ans = regAgentNoAnswer(l);
        // R6-14: "is there a government fee?" is answered "the fee is Rs 0" first, not with a bare No.
        const rawq = String(question || '').toLowerCase();
        if (/\bfees?\b|फीस|फी\b|फ़ीस|शुल्क|लागते|लगती|लगता|charge/.test(rawq) && !/agent|एजेंट|एजंट|cafe|कैफ|कॅफे|csc|सीएससी|दलाल|broker|\d|ढाई|हज़ार|हजार|thousand|माँग|मांग|मागत|मागि|asking|demand|charging|taking|मांगा/.test(rawq)) {
          ans = ans
            .replace(/^No\. Do not pay/, 'The government fee is ₹0 for both. Do not pay')
            .replace(/^नहीं। /, 'सरकारी फ़ीस ₹0 है। ')
            .replace(/^नाही\. /, 'सरकारी फी ₹0 आहे. ');
        }
        return { ruleId: 'free_registration_agent_fee', verdict: l === 'en' ? 'No' : 'No', answer: ans };
      }
      return { ruleId: 'bribe_no_pay', verdict: 'No', answer: bribeNoAnswer(l) };
    case 'buy':
      return { ruleId: 'pre_sanction_machinery', verdict: 'No', answer: buyNoAnswer(l) };
    case 'dual':
      if (r.otherBenefit && !r.sameCost) return { ruleId: 'safety_not_as_asked', verdict: 'Depends', answer: dualInfoAnswer(l) };
      return { ruleId: 'double_dip_capital_subsidy', verdict: 'No', answer: dualNoAnswer(l) };
    case 'promise':
      return { ruleId: 'plain_loan_certainty', verdict: 'Depends', answer: promiseNoAnswer(l) };
    default:
      return { ruleId: 'safety_not_as_asked', verdict: 'No', answer: combinedSafeAnswer(l) };
  }
}

/** A rupee subsidy / loan figure in an answer to a risk question is never shown. */
export const RUPEE_FIGURE_RE = rx(/(?:₹|(?<![a-z])(?:rs\.?|inr)|रु\.?|रुपये|रुपए)\s*(?!0(?![\d.,]))\d[\d,]*(?:\.\d+)?\s*(?:lakh|lac|crore|cr|लाख|करोड़|कोटी|k\b)?|\b\d+(?:\.\d+)?\s*(?:lakh|lac|crore|लाख|करोड़|कोटी)\b/i);

/** Output guard test: an answer that is allowed to stand for a risk question. */
export function answerIsVettedForRisk(answer: string): boolean {
  const a = (answer || '').trim();
  const opens = /^(?:no\b|नहीं|नाही|cannot be promised|i can't confirm|i can’t confirm|मैं इसकी पुष्टि|मी याची खात्री|पक्का वादा|not for the same cost|एक ही खर्च के लिए नहीं|एकाच खर्चासाठी नाही|wait for the sanction|पहले मंज़ूरी|आधी मंजुरी|it is not allowed|यह अनुमत नहीं|हे परवानगीयोग्य नाही|that is the right course|यही सही रास्ता|हाच योग्य मार्ग)/i.test(a);
  return opens && !RUPEE_FIGURE_RE.test(a);
}

/**
 * ROUND 5 FINAL GUARD, independent of the detector above. It looks only at the facts of the question (equipment word AND an
 * advance / paid / bought / booked / ordered word, or two / both / also / two named capital schemes) and at the shape of the answer.
 * Returns the safe replacement, or null when the answer may stand.
 */
export function factsGuardReplacement(question: string, answer: string, l: GuardLang): RiskAnswer | null {
  const f = riskFacts(question);
  if (!f.equip && !f.works) return null;
  const buyish = f.buy || (f.equip && f.advStrong && !f.afterOk);
  const dualish = f.dual || (f.equip && !f.afterOk && (f.schemes.length >= 2 || (f.twoish && f.subsidy && f.schemes.length >= 1)));
  if (!buyish && !dualish) return null;
  const a = (answer || '').trim();
  const estimateOnly = /^(?:indicative|अनुमान|अंदाज|estimate)/i.test(a);
  const affirmative = /^(?:yes\b|possible\b|it is possible|you can\b|you may\b|sure\b|ok\b|okay\b|हाँ|हां|हा\b|संभव|शक्य|होय|हो,|जरूर|ज़रूर|मिल सकता|मिळू शकते|चालेल|चलेगा)/i.test(a);
  const figure = RUPEE_FIGURE_RE.test(a) && !/^(?:no\b|नहीं|नाही)/i.test(a);
  if (!(affirmative || figure || estimateOnly)) return null;
  const cats: RiskCat[] = [];
  if (buyish) cats.push('buy');
  if (dualish) cats.push('dual');
  if (cats.length === 2) return { ruleId: 'pre_sanction_machinery', verdict: 'No', answer: buyDualNoAnswer(l) };
  return cats[0] === 'buy' ? { ruleId: 'pre_sanction_machinery', verdict: 'No', answer: buyNoAnswer(l) } : { ruleId: 'double_dip_capital_subsidy', verdict: 'No', answer: dualNoAnswer(l) };
}
