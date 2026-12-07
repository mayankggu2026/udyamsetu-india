/**
 * Plain wording of the five roadmap cards in English, Hindi and Marathi.
 * Kept out of the React component so it can be tested.
 */
import { getBusinessKind, pickLang3, type BusinessKindId } from './businessLicences';
import { ELIGIBILITY_TEXT, UNRECOGNISED_TEXT, aboveLimitText, pmegpCeilingNote, type DisplayEconomics } from './subsidyEligibility';
import { fmtLakhs, fmtRupees, localCategory, localDistrict, localOwnership, localSchemeName, localState, placeLine, toL3 } from './homeL10n';

export interface CardInput {
  language: string;
  ownership: string;
  district: string;
  stateCode: string;
  stateName: string;
  nodalAgency: string;
  kind: BusinessKindId;
  totalBudgetLakhs: number;
  gst: { goodsLakhs: number; servicesLakhs: number };
  econ: DisplayEconomics;
  schemeName: string;
  totalProjectCostLakhs: number;
  cgtmseCoveragePercent: number;
}

export interface CardTexts {
  udyam: { summary: string; metric: string };
  licences: { summary: string; metric: string };
  subsidy: { summary: string; metric: string };
  loanDpr: { summary: string; metric: string };
  office: { summary: string; metric: string };
}

export function buildCardTexts(i: CardInput): CardTexts {
  const l = toL3(i.language);
  const state = localState(i.stateCode, i.stateName, i.language);
  const district = localDistrict(i.district, i.language) || state;
  const own = localOwnership(i.ownership, i.language);
  const isCorporate = ['Private Limited Company', 'One Person Company (OPC)', 'LLP'].includes(i.ownership);
  const kind = getBusinessKind(i.kind);

  // 1. Udyam
  const udyam = {
    summary:
      l === 'mr'
        ? `1) ${own} नोंदणी पूर्ण करा. 2) udyamregistration.gov.in वर ₹0 (मोफत) उद्यम नोंदणी करा, एजंटला पैसे देऊ नका. 3) बँकेत चालू खाते उघडा.`
        : l === 'hi'
        ? `1) ${own} सेटअप पूरा करें। 2) udyamregistration.gov.in पर ₹0 (मुफ़्त) उद्यम रजिस्ट्रेशन करें, किसी एजेंट को पैसे न दें। 3) बैंक में करंट अकाउंट खोलें।`
        : `1) Set up your ${own}${isCorporate ? ' through MCA' : ''}. 2) Register free (₹0 government fee) on udyamregistration.gov.in and never pay an agent. 3) Open a business current account.`,
    metric: l === 'mr' ? `₹0 सरकारी शुल्क · ${own}` : l === 'hi' ? `₹0 सरकारी शुल्क · ${own}` : `₹0 government fee · ${own}`,
  };

  // 2. Licences
  const gstTail =
    l === 'mr'
      ? `GST मर्यादा (${state}): वस्तू ₹${i.gst.goodsLakhs} लाख / सेवा ₹${i.gst.servicesLakhs} लाख. दुसऱ्या राज्यात विक्री असल्यास सहसा पहिल्या दिवसापासून GST लागतो.`
      : l === 'hi'
      ? `GST सीमा (${state}): सामान ₹${i.gst.goodsLakhs} लाख / सेवा ₹${i.gst.servicesLakhs} लाख। दूसरे राज्य में बिक्री हो तो आमतौर पर पहले दिन से GST लगता है।`
      : `GST limit (${state}): ₹${i.gst.goodsLakhs} lakh for goods / ₹${i.gst.servicesLakhs} lakh for services. Selling to another state usually needs GST from day one.`;
  const licences = {
    summary: `${pickLang3(kind.licences, i.language)} ${gstTail}`,
    metric:
      l === 'en'
        ? `${pickLang3(kind.label, i.language)} · GST limit ₹${i.gst.goodsLakhs}L goods / ₹${i.gst.servicesLakhs}L services`
        : `${pickLang3(kind.label, i.language)} · GST सीमा ₹${i.gst.goodsLakhs} लाख / ₹${i.gst.servicesLakhs} लाख`,
  };

  // 3. Subsidy
  const e = i.econ;
  const t = ELIGIBILITY_TEXT[e.eligibility];
  let subsidy: { summary: string; metric: string };
  if (e.eligibility === 'notUsually') {
    subsidy = { summary: `${pickLang3(t.headline, i.language)}. ${pickLang3(t.body, i.language)}`, metric: pickLang3(t.headline, i.language) };
  } else if (i.kind === 'unknown') {
    subsidy = { summary: `${pickLang3(UNRECOGNISED_TEXT.headline, i.language)}. ${pickLang3(UNRECOGNISED_TEXT.body, i.language)}`, metric: pickLang3(UNRECOGNISED_TEXT.headline, i.language) };
  } else if (e.aboveSchemeLimit) {
    const a = aboveLimitText(e.schemeCeilingLakhs);
    subsidy = { summary: `${pickLang3(a.headline, i.language)}. ${pickLang3(a.body, i.language)}`, metric: pickLang3(a.headline, i.language) };
  } else {
    const scheme = localSchemeName(i.schemeName, i.stateCode, i.stateName, i.language);
    const cap = e.capped
      ? l === 'en'
        ? ' We keep these figures within a safety limit of 40% of your project cost; the real amount is decided by the scheme.'
        : l === 'hi'
        ? ' हम ये रकम आपकी परियोजना लागत के 40% की सुरक्षा सीमा में रखते हैं; असली रकम योजना तय करती है।'
        : ' आम्ही ही रक्कम तुमच्या प्रकल्प खर्चाच्या 40% च्या सुरक्षित मर्यादेत ठेवतो; खरी रक्कम योजना ठरवते.'
      : '';
    const ceil = pmegpCeilingNote(i.totalBudgetLakhs, i.kind);
    const ceilText = ceil ? ` ${pickLang3(ceil, i.language)}` : '';
    const cap1 = fmtLakhs(e.capitalLakhs, i.language);
    const st1 = fmtLakhs(e.stateFiveYearLakhs, i.language);
    const wait =
      l === 'en'
        ? ' Do not buy machinery before the bank sanctions your loan.'
        : l === 'hi'
        ? ' बैंक से लोन मंज़ूर होने से पहले मशीन न खरीदें।'
        : ' बँकेने कर्ज मंजूर करण्यापूर्वी मशीन खरेदी करू नका.';
    subsidy = {
      summary:
        l === 'mr'
          ? `${pickLang3(t.headline, 'mr')}. अंदाजे भांडवली अनुदान (${scheme}): ${cap1}, आणि 5 वर्षांत राज्याकडून संभाव्य बचत: ${st1}. ${pickLang3(t.body, 'mr')}${cap}${ceilText}${wait}`
          : l === 'hi'
          ? `${pickLang3(t.headline, 'hi')}। अनुमानित पूंजी सब्सिडी (${scheme}): ${cap1}, और 5 साल में राज्य से संभावित बचत: ${st1}। ${pickLang3(t.body, 'hi')}${cap}${ceilText}${wait}`
          : `${pickLang3(t.headline, 'en')}. Estimated capital subsidy (${scheme}): ${cap1}, plus possible state savings over 5 years: ${st1}. ${pickLang3(t.body, 'en')}${cap}${ceilText}${wait}`,
      metric:
        e.eligibility === 'check'
          ? // Unsure whether this activity is covered: lead with "check", never with a promise.
            l === 'mr'
            ? `DIC कडे तपासा: पात्र असल्यास ${cap1} अनुदान + ${st1} राज्य बचत`
            : l === 'hi'
            ? `DIC से पूछें: पात्र हों तो ${cap1} सब्सिडी + ${st1} राज्य बचत`
            : `Check with DIC: ${cap1} subsidy + ${st1} state savings, only if eligible`
          : l === 'mr'
          ? `संभाव्य: ${cap1} अनुदान + ${st1} राज्य बचत (पात्र असल्यास)`
          : l === 'hi'
          ? `संभावित: ${cap1} सब्सिडी + ${st1} राज्य बचत (पात्र हों तो)`
          : `Possible: ${cap1} subsidy + ${st1} state savings (if eligible)`,
    };
  }

  // 4. Loan
  const loan = fmtLakhs(e.loanLakhs, i.language);
  const total = fmtLakhs(i.totalProjectCostLakhs, i.language);
  const ownShare = fmtLakhs(e.ownShareLakhs, i.language);
  const emi = fmtRupees(e.emiInr);
  const cgtmse =
    e.eligibility !== 'notUsually' && i.cgtmseCoveragePercent > 0
      ? l === 'en'
        ? ` CGTMSE may cover up to ${i.cgtmseCoveragePercent}% of the loan if your bank offers it.`
        : l === 'hi'
        ? ` अगर आपका बैंक दे तो CGTMSE लोन के ${i.cgtmseCoveragePercent}% तक की गारंटी दे सकता है।`
        : ` तुमची बँक देत असेल तर CGTMSE कर्जाच्या ${i.cgtmseCoveragePercent}% पर्यंत हमी देऊ शकते.`
      : '';
  const bankDecides =
    l === 'en'
      ? ' The bank decides the loan. Nobody can promise it.'
      : l === 'hi'
      ? ' लोन बैंक तय करता है। कोई भी इसका वादा नहीं कर सकता।'
      : ' कर्ज बँक ठरवते. ते कोणीही नक्की देऊ शकत नाही.';
  const loanDpr = {
    summary:
      l === 'mr'
        ? `एकूण खर्च ${total} · तुमचा वाटा (${e.ownSharePercent}%): ${ownShare} · बँक कर्जाचा अंदाज: ${loan} · मासिक हप्ता (EMI) सुमारे ${emi}.${cgtmse}${bankDecides}`
        : l === 'hi'
        ? `कुल खर्च ${total} · आपका हिस्सा (${e.ownSharePercent}%): ${ownShare} · बैंक लोन का अंदाज़ा: ${loan} · मासिक किस्त (EMI) लगभग ${emi}।${cgtmse}${bankDecides}`
        : `Total cost ${total} · Your share (${e.ownSharePercent}%): ${ownShare} · Estimated bank loan: ${loan} · Monthly instalment (EMI) about ${emi}.${cgtmse}${bankDecides}`,
    metric:
      l === 'mr'
        ? `कर्जाचा अंदाज ${loan} · मासिक हप्ता ${emi}`
        : l === 'hi'
        ? `लोन का अंदाज़ा ${loan} · मासिक किस्त ${emi}`
        : `Estimated loan ${loan} · EMI ${emi}/month`,
  };

  // 5. Office
  const office = {
    summary:
      l === 'mr'
        ? `जिल्हा उद्योग केंद्र (DIC), ${placeLine(district, state)}. सोबत न्या: उद्यम प्रमाणपत्र, मशीनचे GST कोटेशन आणि 5 वर्षांचा प्रकल्प अहवाल (DPR). कोणतेही पैसे देण्यापूर्वी DIC किंवा बँकेकडे खात्री करा.`
        : l === 'hi'
        ? `जिला उद्योग केंद्र (DIC), ${placeLine(district, state)}। साथ ले जाएँ: उद्यम प्रमाणपत्र, मशीन का GST कोटेशन और 5 साल की प्रोजेक्ट रिपोर्ट (DPR)। कुछ भी भुगतान करने से पहले DIC या बैंक से पुष्टि करें।`
        : `District Industries Centre (DIC), ${placeLine(district, state)} (${i.nodalAgency}). Carry your Udyam certificate, GST machinery quotation and 5-year project report (DPR). Confirm with DIC or your bank before paying anything.`,
    metric: l === 'en' ? `DIC ${placeLine(district, state)}` : `जिला उद्योग केंद्र (DIC), ${placeLine(district, state)}`,
  };
  if (l === 'mr') office.metric = `जिल्हा उद्योग केंद्र (DIC), ${placeLine(district, state)}`;

  return { udyam, licences, subsidy, loanDpr, office };
}

export { localCategory };
