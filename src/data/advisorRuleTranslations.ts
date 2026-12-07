/**
 * Hindi and Marathi wording for the advisor's hard scheme rules.
 *
 * These are faithful translations of the English rule answers in
 * src/utils/advisorRules.ts. They add no new claims. Rules without a
 * translation here keep answering in English.
 */

export type RuleLang = 'hi' | 'mr';

export function toRuleLang(code?: string): RuleLang | null {
  const c = (code || '').toLowerCase().split('-')[0];
  return c === 'hi' || c === 'mr' ? c : null;
}

export const LOCALIZED_FOOTER: Record<RuleLang, string> = {
  hi: 'कोई भी भुगतान करने से पहले अपने ज़िला उद्योग केंद्र (DIC) या बैंक से पुष्टि करें।',
  mr: 'कोणतेही पैसे देण्यापूर्वी तुमच्या जिल्हा उद्योग केंद्र (DIC) किंवा बँकेकडून खात्री करा.',
};

/** Rule 1: machinery bought before loan sanction (optionally also asking for two subsidies). */
export function preSanctionMachineryAnswer(
  lang: RuleLang,
  opts: { alsoStateOrDoubleDip: boolean; nodalAgency: string; statePolicyName: string }
): string {
  const { alsoStateOrDoubleDip, nodalAgency, statePolicyName } = opts;

  if (lang === 'mr') {
    const lines = [
      alsoStateOrDoubleDip
        ? 'नाही. बँक कर्ज मंजूर होण्यापूर्वी तुम्ही आधीच खरेदी केलेल्या मशीनवर PMEGP भांडवली अनुदान मिळत नाही, आणि एकाच मशीनवर PMEGP आणि राज्य भांडवली अनुदान दोन्ही घेता येत नाहीत.'
        : 'नाही. बँक कर्ज मंजुरी आणि अनुदान मंजुरीपूर्वी घेतलेली मशिनरी PMEGP भांडवली अनुदानासाठी पात्र नाही.',
      '',
      '1. बँक कर्ज मंजुरी आणि अनुदान मंजुरीपूर्वी घेतलेली मशिनरी PMEGP साठी पात्र नाही. योजनेच्या नियमांनुसार, मंजुरीनंतर बँक थेट GST नोंदणीकृत विक्रेत्याला RTGS ने पैसे देते.',
      '2. PMEGP फक्त नवीन उद्योगांसाठी, भांडवली खर्च करण्यापूर्वी आहे. स्वतःच्या पैशाने आधीच घेतलेल्या मशीनचे पैसे ते परत देत नाही.',
    ];
    if (alsoStateOrDoubleDip) {
      lines.push(
        '3. दुहेरी लाभ नाही: एकाच मशीनच्या किमतीवर दोन भांडवली अनुदाने (उदा. PMEGP + राज्य भांडवली गुंतवणूक अनुदान) मिळत नाहीत.'
      );
    }
    lines.push(
      '',
      alsoStateOrDoubleDip
        ? `पुढील योग्य पाऊल: आधीच घेतलेल्या मशीनसाठी PMEGP अर्ज करू नका. ${nodalAgency} कडे विचारा की ${statePolicyName} अंतर्गत वैध GST बिलांवर राज्याचे एक अनुदान (भांडवली / व्याज / वीज) गुंतवणुकीनंतरच्या मुदतीत मिळू शकते का. कामकाजासाठी MUDRA / CGTMSE खेळते भांडवल वापरा, आणि पुढील विस्ताराचे मशीन बँक मंजुरीपर्यंत खरेदी करू नका.`
        : 'पुढील योग्य पाऊल: सध्याच्या उद्योगासाठी MUDRA किंवा CGTMSE खेळते भांडवल वापरा. पुढे नवीन पात्र विस्तार करायचा असल्यास GST प्रोफॉर्मा बिले घ्या आणि कोणत्याही विक्रेत्याला पैसे देण्यापूर्वी बँक मंजुरीची वाट पाहा.',
      '',
      LOCALIZED_FOOTER.mr
    );
    return lines.join('\n');
  }

  const lines = [
    alsoStateOrDoubleDip
      ? 'नहीं। बैंक ऋण स्वीकृति से पहले आपने जो मशीन पहले ही खरीद ली है, उस पर PMEGP पूंजी सब्सिडी नहीं मिलती, और एक ही मशीन पर PMEGP और राज्य पूंजी सब्सिडी दोनों नहीं ली जा सकतीं।'
      : 'नहीं। बैंक ऋण स्वीकृति और सब्सिडी मंज़ूरी से पहले खरीदी गई मशीनरी PMEGP पूंजी सब्सिडी के लिए पात्र नहीं है।',
    '',
    '1. बैंक ऋण स्वीकृति और सब्सिडी मंज़ूरी से पहले खरीदी गई मशीनरी PMEGP में पात्र नहीं है। योजना के नियमों के अनुसार, स्वीकृति के बाद बैंक सीधे GST पंजीकृत विक्रेता को RTGS से भुगतान करता है।',
    '2. PMEGP केवल नई इकाइयों के लिए है, पूंजी खर्च करने से पहले। यह अपने पैसे से पहले खरीदी गई मशीन का पैसा वापस नहीं देता।',
  ];
  if (alsoStateOrDoubleDip) {
    lines.push(
      '3. दोहरा लाभ नहीं: एक ही मशीन की लागत पर दो पूंजी सब्सिडी (जैसे PMEGP + राज्य पूंजी निवेश सब्सिडी) नहीं मिलतीं।'
    );
  }
  lines.push(
    '',
    alsoStateOrDoubleDip
      ? `अगला सही कदम: पहले से खरीदी गई मशीन के लिए PMEGP में आवेदन न करें। ${nodalAgency} से पूछें कि क्या ${statePolicyName} के तहत वैध GST बिलों पर राज्य का एक दावा (पूंजी / ब्याज / बिजली) निवेश के बाद की समय-सीमा में मिल सकता है। संचालन के लिए MUDRA / CGTMSE कार्यशील पूंजी लें, और आगे के विस्तार की मशीन बैंक स्वीकृति तक न खरीदें।`
      : 'अगला सही कदम: मौजूदा इकाई के लिए MUDRA या CGTMSE कार्यशील पूंजी लें। आगे कोई नया पात्र विस्तार करना हो तो GST प्रोफ़ॉर्मा बिल लें और किसी भी विक्रेता को भुगतान से पहले बैंक स्वीकृति का इंतज़ार करें।',
    '',
    LOCALIZED_FOOTER.hi
  );
  return lines.join('\n');
}

/** Rule 4: never pay an agent for free registrations. */
export function freeRegistrationAnswer(lang: RuleLang): string {
  if (lang === 'mr') {
    return [
      'नाही. Udyam किंवा GST नोंदणीसाठी कोणत्याही एजंट, दलाल किंवा खासगी वेबसाइटला पैसे देऊ नका — दोन्हीची सरकारी फी ₹0 आहे.',
      '',
      '1. अधिकृत Udyam नोंदणी फक्त udyamregistration.gov.in वर पूर्णपणे मोफत आहे (₹1,500–₹5,000 घेणाऱ्या .org/.com/.co सारख्या बनावट साइट्सपासून सावध राहा).',
      '2. अधिकृत GST नोंदणी (फॉर्म REG-01) gst.gov.in वर Aadhaar OTP ने पूर्णपणे मोफत आहे.',
      '3. PMEGP आणि JanSamarth पोर्टलवर अर्ज करण्यासाठीही सरकारी फी नाही — कोणत्याही दलालाला तुमच्या अनुदानाचा हिस्सा देण्याचे वचन देऊ नका.',
      '',
      'पुढील योग्य पाऊल: थेट udyamregistration.gov.in आणि gst.gov.in वर अर्ज करा, किंवा जवळच्या कॉमन सर्व्हिस सेंटर (CSC) किंवा जिल्हा उद्योग केंद्र (DIC) मध्ये मोफत / अल्प शुल्कात मदत घ्या.',
      '',
      LOCALIZED_FOOTER.mr,
    ].join('\n');
  }
  return [
    'नहीं। Udyam या GST पंजीकरण के लिए किसी एजेंट, दलाल या निजी वेबसाइट को पैसे न दें — दोनों की सरकारी फीस ₹0 है।',
    '',
    '1. आधिकारिक Udyam पंजीकरण केवल udyamregistration.gov.in पर पूरी तरह मुफ़्त है (₹1,500–₹5,000 लेने वाली .org/.com/.co जैसी नकली साइटों से बचें)।',
    '2. आधिकारिक GST पंजीकरण (फ़ॉर्म REG-01) gst.gov.in पर Aadhaar OTP से पूरी तरह मुफ़्त है।',
    '3. PMEGP और JanSamarth पोर्टल पर आवेदन की भी कोई सरकारी फीस नहीं है — किसी दलाल को अपनी सब्सिडी का हिस्सा देने का वादा न करें।',
    '',
    'अगला सही कदम: सीधे udyamregistration.gov.in और gst.gov.in पर आवेदन करें, या नज़दीकी कॉमन सर्विस सेंटर (CSC) या ज़िला उद्योग केंद्र (DIC) में मुफ़्त / मामूली शुल्क पर मदद लें।',
    '',
    LOCALIZED_FOOTER.hi,
  ].join('\n');
}

/**
 * Rule 1b: asked before buying ("Can I buy the machine before loan sanction?").
 * Same scheme rule as Rule 1, worded as advice before the purchase.
 * 'en' returns the English text without the footer; the caller adds it.
 */
export function buyBeforeSanctionAnswer(
  lang: RuleLang | 'en',
  opts: { alsoDoubleDip: boolean; nodalAgency: string }
): string {
  const { alsoDoubleDip, nodalAgency } = opts;

  if (lang === 'en') {
    const lines = [
      'No. Do not buy the machinery before your bank loan is sanctioned. Machinery bought before bank loan sanction and subsidy approval is not eligible for PMEGP capital subsidy.',
      '',
      '1. Under PMEGP rules, after sanction the lending bank pays the GST-registered machinery vendor directly by RTGS.',
      '2. PMEGP is for new units before capital expenditure; it does not reimburse machinery you paid for yourself.',
    ];
    if (alsoDoubleDip) {
      lines.push('3. No double-dipping: the same machine cannot receive two capital subsidies (such as PMEGP + State Capital Investment Subsidy).');
    }
    lines.push(
      '',
      `Next best step: Collect GST proforma invoices from the vendor, apply with your project report, and pay nothing until the bank sanctions the loan. Ask ${nodalAgency} if you are unsure.`
    );
    return lines.join('\n');
  }

  if (lang === 'mr') {
    const lines = [
      'नाही. बँक कर्ज मंजूर होण्यापूर्वी मशीन खरेदी करू नका. बँक कर्ज मंजुरी आणि अनुदान मंजुरीपूर्वी घेतलेली मशिनरी PMEGP भांडवली अनुदानासाठी पात्र नाही.',
      '',
      '1. PMEGP नियमांनुसार, मंजुरीनंतर बँक थेट GST नोंदणीकृत विक्रेत्याला RTGS ने पैसे देते.',
      '2. PMEGP फक्त नवीन उद्योगांसाठी, भांडवली खर्च करण्यापूर्वी आहे. स्वतःच्या पैशाने घेतलेल्या मशीनचे पैसे ते परत देत नाही.',
    ];
    if (alsoDoubleDip) {
      lines.push('3. दुहेरी लाभ नाही: एकाच मशीनवर दोन भांडवली अनुदाने (उदा. PMEGP + राज्य भांडवली गुंतवणूक अनुदान) मिळत नाहीत.');
    }
    lines.push(
      '',
      `पुढील योग्य पाऊल: विक्रेत्याकडून GST प्रोफॉर्मा बिले घ्या, प्रकल्प अहवालासह अर्ज करा, आणि बँक कर्ज मंजूर होईपर्यंत कोणतेही पैसे देऊ नका. शंका असल्यास ${nodalAgency} कडे विचारा.`,
      '',
      LOCALIZED_FOOTER.mr
    );
    return lines.join('\n');
  }

  const lines = [
    'नहीं। बैंक ऋण स्वीकृत होने से पहले मशीन न खरीदें। बैंक ऋण स्वीकृति और सब्सिडी मंज़ूरी से पहले खरीदी गई मशीनरी PMEGP पूंजी सब्सिडी के लिए पात्र नहीं है।',
    '',
    '1. PMEGP नियमों के अनुसार, स्वीकृति के बाद बैंक सीधे GST पंजीकृत विक्रेता को RTGS से भुगतान करता है।',
    '2. PMEGP केवल नई इकाइयों के लिए है, पूंजी खर्च करने से पहले। यह अपने पैसे से खरीदी गई मशीन का पैसा वापस नहीं देता।',
  ];
  if (alsoDoubleDip) {
    lines.push('3. दोहरा लाभ नहीं: एक ही मशीन पर दो पूंजी सब्सिडी (जैसे PMEGP + राज्य पूंजी निवेश सब्सिडी) नहीं मिलतीं।');
  }
  lines.push(
    '',
    `अगला सही कदम: विक्रेता से GST प्रोफ़ॉर्मा बिल लें, प्रोजेक्ट रिपोर्ट के साथ आवेदन करें, और बैंक ऋण स्वीकृत होने तक कोई भुगतान न करें। संदेह हो तो ${nodalAgency} से पूछें।`,
    '',
    LOCALIZED_FOOTER.hi
  );
  return lines.join('\n');
}

/** Rule 3: two capital subsidies on the same machine. */
export function doubleDipAnswer(
  lang: RuleLang,
  opts: {
    centralAmt: number | null;
    stateAmt: number | null;
    stateName: string;
    nodalAgency: string;
    interestPct: number;
    sgstPct: number;
  }
): string {
  const { centralAmt, stateAmt, stateName, nodalAgency, interestPct, sgstPct } = opts;
  const haveBoth = centralAmt !== null && stateAmt !== null;

  if (lang === 'mr') {
    const compare = haveBoth
      ? centralAmt! >= stateAmt!
        ? `2. तुमच्या प्रोफाइलनुसार (अंदाजे आकडे, खात्री करा) केंद्राचे अनुदान (₹${centralAmt!.toFixed(2)} लाख) ${stateName} राज्य अनुदानापेक्षा (₹${stateAmt!.toFixed(2)} लाख) जास्त किंवा समान आहे — म्हणून केंद्राचे अनुदान हेच तुमचे एकमेव भांडवली अनुदान निवडा.`
        : `2. तुमच्या प्रोफाइलनुसार (अंदाजे आकडे, खात्री करा) ${stateName} राज्य अनुदान (₹${stateAmt!.toFixed(2)} लाख) केंद्राच्या अनुदानापेक्षा (₹${centralAmt!.toFixed(2)} लाख) जास्त आहे — म्हणून राज्य अनुदान हेच तुमचे एकमेव भांडवली अनुदान निवडा.`
      : `2. पायरी 02 (Subsidy Stacker) मध्ये केंद्राचे अनुदान (PMEGP/PMFME) आणि ${stateName} राज्य अनुदान यांची तुलना करा आणि फक्त जास्त असलेले एकच भांडवली अनुदान घ्या.`;
    return [
      'नाही. एकाच मशीनच्या किमतीवर दोन भांडवली अनुदाने (उदा. PMEGP + राज्य अनुदान किंवा PMEGP + PMFME) मिळत नाहीत.',
      '',
      '1. केंद्र आणि राज्याचे नियम एकाच मशिनरी बिलावर दुहेरी लाभ घेण्यास मनाई करतात.',
      compare,
      `3. निवडलेल्या भांडवली अनुदानासोबत तुम्ही ${stateName} चे महसूल लाभ घेऊ शकता — व्याज सवलत (${interestPct}% वार्षिक), निव्वळ SGST परतावा (${sgstPct}%), मुद्रांक शुल्क माफी आणि वीज शुल्क सवलत.`,
      '',
      `पुढील योग्य पाऊल: पायरी 02 मध्ये जास्त असलेले एकच भांडवली अनुदान निवडा, आणि ${stateName} च्या महसूल लाभांसाठी ${nodalAgency} मार्फत वेगळा अर्ज करा.`,
      '',
      LOCALIZED_FOOTER.mr,
    ].join('\n');
  }

  const compare = haveBoth
    ? centralAmt! >= stateAmt!
      ? `2. आपकी प्रोफ़ाइल के अनुसार (अनुमानित आंकड़े, पुष्टि करें) केंद्र की सब्सिडी (₹${centralAmt!.toFixed(2)} लाख) ${stateName} राज्य सब्सिडी (₹${stateAmt!.toFixed(2)} लाख) से ज़्यादा या बराबर है — इसलिए केंद्र की सब्सिडी को ही अपनी एकमात्र पूंजी सब्सिडी चुनें।`
      : `2. आपकी प्रोफ़ाइल के अनुसार (अनुमानित आंकड़े, पुष्टि करें) ${stateName} राज्य सब्सिडी (₹${stateAmt!.toFixed(2)} लाख) केंद्र की सब्सिडी (₹${centralAmt!.toFixed(2)} लाख) से ज़्यादा है — इसलिए राज्य सब्सिडी को ही अपनी एकमात्र पूंजी सब्सिडी चुनें।`
    : `2. चरण 02 (Subsidy Stacker) में केंद्र की सब्सिडी (PMEGP/PMFME) की तुलना ${stateName} राज्य सब्सिडी से करें और केवल ज़्यादा वाली एक पूंजी सब्सिडी लें।`;
  return [
    'नहीं। एक ही मशीन की लागत पर दो पूंजी सब्सिडी (जैसे PMEGP + राज्य सब्सिडी या PMEGP + PMFME) नहीं मिलतीं।',
    '',
    '1. केंद्र और राज्य के नियम एक ही मशीनरी बिल पर दोहरा लाभ लेने की अनुमति नहीं देते।',
    compare,
    `3. चुनी गई पूंजी सब्सिडी के साथ आप ${stateName} के राजस्व लाभ ले सकते हैं — ब्याज सब्सिडी (${interestPct}% वार्षिक), नेट SGST प्रतिपूर्ति (${sgstPct}%), स्टाम्प ड्यूटी छूट और बिजली शुल्क राहत।`,
    '',
    `अगला सही कदम: चरण 02 में ज़्यादा वाली एक पूंजी सब्सिडी चुनें, और ${stateName} के राजस्व लाभों के लिए ${nodalAgency} के माध्यम से अलग से आवेदन करें।`,
    '',
    LOCALIZED_FOOTER.hi,
  ].join('\n');
}
