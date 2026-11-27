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
      '१. बँक कर्ज मंजुरी आणि अनुदान मंजुरीपूर्वी घेतलेली मशिनरी PMEGP साठी पात्र नाही. योजनेच्या नियमांनुसार, मंजुरीनंतर बँक थेट GST नोंदणीकृत विक्रेत्याला RTGS ने पैसे देते.',
      '२. PMEGP फक्त नवीन उद्योगांसाठी, भांडवली खर्च करण्यापूर्वी आहे. स्वतःच्या पैशाने आधीच घेतलेल्या मशीनचे पैसे ते परत देत नाही.',
    ];
    if (alsoStateOrDoubleDip) {
      lines.push(
        '३. दुहेरी लाभ नाही: एकाच मशीनच्या किमतीवर दोन भांडवली अनुदाने (उदा. PMEGP + राज्य भांडवली गुंतवणूक अनुदान) मिळत नाहीत.'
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
      '१. अधिकृत Udyam नोंदणी फक्त udyamregistration.gov.in वर पूर्णपणे मोफत आहे (₹1,500–₹5,000 घेणाऱ्या .org/.com/.co सारख्या बनावट साइट्सपासून सावध राहा).',
      '२. अधिकृत GST नोंदणी (फॉर्म REG-01) gst.gov.in वर Aadhaar OTP ने पूर्णपणे मोफत आहे.',
      '३. PMEGP आणि JanSamarth पोर्टलवर अर्ज करण्यासाठीही सरकारी फी नाही — कोणत्याही दलालाला तुमच्या अनुदानाचा हिस्सा देण्याचे वचन देऊ नका.',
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
