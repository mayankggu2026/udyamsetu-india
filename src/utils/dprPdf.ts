import { resolveLanguageSupport } from '../data/languages';
import {
  AiAuditResponse,
  CoreUiLanguageCode,
  DprFinancialSummary,
  EnterpriseProfile,
  LanguageCode,
  StackingResult,
  StatePolicyRecord,
} from '../types/msme';
import {
  escapeHtml,
  PrintableDocumentPayload,
  printA4HtmlDocument,
} from './printablePdf';

export interface DprEmiSnapshot {
  nominalEmiInr: number;
  effectiveEmiInr: number;
  effectiveRatePct: number;
  totalInterestLakhs: number;
  totalPayableLakhs: number;
}

interface DprPrintLabels {
  bannerTitle: string;
  sec1Title: string;
  sec2Title: string;
  sec3Title: string;
  sec4DefaultTitle: string;
  declarationTitle: string;
  declarationNotePrefix: string;
  signatoryLabel: string;
  dateLabel: string;
  metricCol: string;
  yearPrefix: string;
  strengthsHeading: string;
  riskFlagsHeading: string;
  remediationHeading: string;
}

const DPR_LABELS: Record<CoreUiLanguageCode, DprPrintLabels> = {
  en: {
    bannerTitle: 'DETAILED PROJECT REPORT (DPR) — BANKABLE CREDIT APPRAISAL',
    sec1Title: '1. Project Cost & Means of Finance (₹ Lakhs)',
    sec2Title: '2. Repayment, EMI & Nayak Committee WC',
    sec3Title: '3. 5-Year Projected P&L, Loan Amortization & DSCR Schedule (₹ Lakhs)',
    sec4DefaultTitle: '4. Credit Underwriting & Subsidy Stacking Summary',
    declarationTitle: 'PROMOTER DECLARATION',
    declarationNotePrefix: 'I/We hereby declare that project projections are prepared in good faith for credit appraisal for',
    signatoryLabel: 'Authorized Signatory',
    dateLabel: 'Date',
    metricCol: 'Financial Metric',
    yearPrefix: 'Year',
    strengthsHeading: 'Credit Strengths',
    riskFlagsHeading: 'Underwriting Risk Flags',
    remediationHeading: 'Pre-Submission Remediation Plan',
  },
  hi: {
    bannerTitle: 'विस्तृत परियोजना रिपोर्ट (DPR) — बैंकेबल क्रेडिट मूल्यांकन',
    sec1Title: '1. परियोजना लागत व वित्त स्रोत (₹ लाख)',
    sec2Title: '2. ऋण पुनर्भुगतान, EMI व नायक समिति कार्यशील पूंजी',
    sec3Title: '3. 5-वर्षीय अनुमानित लाभ-हानि, लोन व DSCR तालिका (₹ लाख)',
    sec4DefaultTitle: '4. क्रेडिट अंडरराइटिंग व सब्सिडी सारांश',
    declarationTitle: 'प्रमोटर घोषणा-पत्र',
    declarationNotePrefix: 'मैं/हम प्रमाणित करते हैं कि यह परियोजना अनुमान बैंक ऋण मूल्यांकन हेतु सही जानकारी पर आधारित हैं:',
    signatoryLabel: 'अधिकृत हस्ताक्षरकर्ता',
    dateLabel: 'दिनांक',
    metricCol: 'वित्तीय मद',
    yearPrefix: 'वर्ष',
    strengthsHeading: 'क्रेडिट मजबूती (Strengths)',
    riskFlagsHeading: 'जोखिम संकेत (Risk Flags)',
    remediationHeading: 'सुधार कार्य-योजना',
  },
  bn: {
    bannerTitle: 'বিস্তারিত প্রকল্প প্রতিবেদন (DPR) — ব্যাংকযোগ্য ঋণ মূল্যায়ন',
    sec1Title: '১. প্রকল্প ব্যয় ও অর্থের উৎস (₹ লক্ষ)',
    sec2Title: '২. পরিশোধ, EMI ও নায়ক কমিটি চলতি মূলধন',
    sec3Title: '৩. ৫-বছরের আয়-ব্যয়, ঋণ ও DSCR বিবরণী (₹ লক্ষ)',
    sec4DefaultTitle: '৪. ঋণ মূল্যায়ন ও ভর্তুকি সারাংশ',
    declarationTitle: 'উদ্যোক্তার ঘোষণাপত্র',
    declarationNotePrefix: 'আমি/আমরা ঘোষণা করছি যে ব্যাংক ঋণ মূল্যায়নের জন্য নিম্নলিখিত প্রকল্প হিসাব সঠিক:',
    signatoryLabel: 'অনুমোদিত স্বাক্ষরকারী',
    dateLabel: 'তারিখ',
    metricCol: 'আর্থিক হিসাব',
    yearPrefix: 'বছর',
    strengthsHeading: 'ঋণের শক্তিশালী দিক',
    riskFlagsHeading: 'সতর্কতা সংকেত',
    remediationHeading: 'জমার আগে করণীয়',
  },
  mr: {
    bannerTitle: 'सविस्तर प्रकल्प अहवाल (DPR) — बँकयोग्य कर्ज मूल्यांकन',
    sec1Title: '१. प्रकल्प खर्च व भांडवल स्रोत (₹ लाख)',
    sec2Title: '२. कर्ज परतफेड, EMI व नायक समिती खेळते भांडवल',
    sec3Title: '३. ५-वर्षीय नफा-तोटा, कर्ज आणि DSCR तक्ता (₹ लाख)',
    sec4DefaultTitle: '४. कर्ज मूल्यांकन व अनुदान सारांश',
    declarationTitle: 'प्रमोटर घोषणापत्र',
    declarationNotePrefix: 'मी/आम्ही प्रमाणित करतो की बँक कर्ज मूल्यांकनासाठीचे हे प्रकल्प अंदाज अचूक आहेत:',
    signatoryLabel: 'अधिकृत स्वाक्षरीकर्ता',
    dateLabel: 'दिनांक',
    metricCol: 'आर्थिक तपशील',
    yearPrefix: 'वर्ष',
    strengthsHeading: 'मजबूत बाजू',
    riskFlagsHeading: 'धोकादायक मुद्दे',
    remediationHeading: 'सुधारणा योजना',
  },
  te: {
    bannerTitle: 'వివరణాత్మక ప్రాజెక్ట్ రిపోర్ట్ (DPR) — బ్యాంక్ క్రెడిట్ అప్రైజల్',
    sec1Title: '1. ప్రాజెక్ట్ వ్యయం & ఆర్థిక వనరులు (₹ లక్షలు)',
    sec2Title: '2. రుణ చెల్లింపు, EMI & నాయక్ కమిటీ WC',
    sec3Title: '3. 5-సంవత్సరాల P&L, లోన్ & DSCR పట్టిక (₹ లక్షలు)',
    sec4DefaultTitle: '4. క్రెడిట్ అండర్‌రైటింగ్ & సబ్సిడీ సారాంశం',
    declarationTitle: 'ప్రమోటర్ డిక్లరేషన్',
    declarationNotePrefix: 'బ్యాంక్ రుణ మదింపు కోసం ఈ ప్రాజెక్ట్ వివరాలు సక్రమంగా సిద్ధం చేయబడ్డాయని ధృవీకరిస్తున్నాము:',
    signatoryLabel: 'అధికారిక సంతకం',
    dateLabel: 'తేదీ',
    metricCol: 'ఆర్థిక అంశం',
    yearPrefix: 'సంవత్సరం',
    strengthsHeading: 'బలాలు',
    riskFlagsHeading: 'జాగ్రత్తలు',
    remediationHeading: 'చర్యల ప్రణాళిక',
  },
  ta: {
    bannerTitle: 'விரிவான திட்ட அறிக்கை (DPR) — வங்கி கடன் மதிப்பீடு',
    sec1Title: '1. திட்டச் செலவு & நிதி ஆதாரங்கள் (₹ லட்சம்)',
    sec2Title: '2. கடன் திருப்பிச் செலுத்தல், EMI & நாயக் கமிட்டி WC',
    sec3Title: '3. 5-ஆண்டு P&L, கடன் & DSCR அட்டவணை (₹ லட்சம்)',
    sec4DefaultTitle: '4. கடன் மதிப்பீடு & மானியச் சுருக்கம்',
    declarationTitle: 'தொழில்முனைவோர் உறுதிமொழி',
    declarationNotePrefix: 'வங்கி கடன் மதிப்பீட்டிற்காக இந்த திட்ட விவரங்கள் சரியான முறையில் தயாரிக்கப்பட்டுள்ளன:',
    signatoryLabel: 'அங்கீகரிக்கப்பட்ட கையொப்பம்',
    dateLabel: 'தேதி',
    metricCol: 'நிதி விவரம்',
    yearPrefix: 'ஆண்டு',
    strengthsHeading: 'சாதக அம்சங்கள்',
    riskFlagsHeading: 'எச்சரிக்கை அம்சங்கள்',
    remediationHeading: 'சரிசெய்ய வேண்டியவை',
  },
  gu: {
    bannerTitle: 'વિગતવાર પ્રોજેક્ટ રિપોર્ટ (DPR) — બેંક લોન મૂલ્યાંકન',
    sec1Title: '૧. પ્રોજેક્ટ ખર્ચ અને નાણાકીય સ્ત્રોત (₹ લાખ)',
    sec2Title: '૨. લોન પરત ચૂકવણી, EMI અને નાયક કમિટી WC',
    sec3Title: '૩. ૫-વર્ષનું P&L, લોન અને DSCR પત્રક (₹ લાખ)',
    sec4DefaultTitle: '૪. ક્રેડિટ મૂલ્યાંકન અને સબસિડી સારાંશ',
    declarationTitle: 'પ્રમોટર ઘોષણાપત્ર',
    declarationNotePrefix: 'હું/અમે પ્રમાણિત કરીએ છીએ કે બેંક લોન મૂલ્યાંકન માટે આ અંદાજો સાચા છે:',
    signatoryLabel: 'અધિકૃત સહી',
    dateLabel: 'તારીખ',
    metricCol: 'નાણાકીય વિગત',
    yearPrefix: 'વર્ષ',
    strengthsHeading: 'મજબૂત પાસાં',
    riskFlagsHeading: 'જોખમ મુદ્દા',
    remediationHeading: 'સુધારા યોજના',
  },
  kn: {
    bannerTitle: 'ವಿವರವಾದ ಯೋಜನಾ ವರದಿ (DPR) — ಬ್ಯಾಂಕ್ ಸಾಲ ಮೌಲ್ಯಮಾಪನ',
    sec1Title: '1. ಯೋಜನಾ ವೆಚ್ಚ ಮತ್ತು ಹಣಕಾಸು ಮೂಲಗಳು (₹ ಲಕ್ಷ)',
    sec2Title: '2. ಮರುಪಾವತಿ, EMI ಮತ್ತು ನಾಯಕ್ ಸಮಿತಿ WC',
    sec3Title: '3. 5-ವರ್ಷದ ಲಾಭ-ನಷ್ಟ, ಸಾಲ ಮತ್ತು DSCR ಪಟ್ಟಿ (₹ ಲಕ್ಷ)',
    sec4DefaultTitle: '4. ಸಾಲ ಮೌಲ್ಯಮಾಪನ ಮತ್ತು ಸಬ್ಸಿಡಿ ಸಾರಾಂಶ',
    declarationTitle: 'ಪ್ರವರ್ತಕರ ಘೋಷಣೆ',
    declarationNotePrefix: 'ಬ್ಯಾಂಕ್ ಸಾಲ ಪರಿಶೀಲನೆಗಾಗಿ ಈ ಯೋಜನಾ ಅಂದಾಜುಗಳನ್ನು ಪ್ರಾಮಾಣಿಕವಾಗಿ ಸಿದ್ಧಪಡಿಸಲಾಗಿದೆ:',
    signatoryLabel: 'ಅಧಿಕೃತ ಸಹಿ',
    dateLabel: 'ದಿನಾಂಕ',
    metricCol: 'ಹಣಕಾಸು ವಿವರ',
    yearPrefix: 'ವರ್ಷ',
    strengthsHeading: 'ಪ್ರಮುಖ ಬಲಗಳು',
    riskFlagsHeading: 'ಅಪಾಯ ಸೂಚನೆಗಳು',
    remediationHeading: 'ಪರಿಹಾರ ಯೋಜನೆ',
  },
  ml: {
    bannerTitle: 'വിശദമായ പ്രോജക്ട് റിപ്പോർട്ട് (DPR) — ബാങ്ക് വായ്പാ മൂല്യനിർണ്ണയം',
    sec1Title: '1. പ്രോജക്ട് ചെലവും ധനസഹായ സ്രോതസ്സുകളും (₹ ലക്ഷം)',
    sec2Title: '2. തിരിച്ചടവ്, EMI & നായക് കമ്മിറ്റി WC',
    sec3Title: '3. 5-വർഷത്തെ P&L, വായ്പ & DSCR പട്ടിക (₹ ലക്ഷം)',
    sec4DefaultTitle: '4. ക്രെഡിറ്റ് മൂല്യനിർണ്ണയവും സബ്സിഡി സംഗ്രഹവും',
    declarationTitle: 'സംരംഭകന്റെ സത്യവാങ്മൂലം',
    declarationNotePrefix: 'ബാങ്ക് വായ്പാ പരിശോധനയ്ക്കായി ഈ പ്രോജക്ട് വിവരങ്ങൾ കൃത്യമായി തയ്യാറാക്കിയതാണെന്ന് സാക്ഷ്യപ്പെടുത്തുന്നു:',
    signatoryLabel: 'അംഗീകൃത ഒപ്പ്',
    dateLabel: 'തീയതി',
    metricCol: 'സാമ്പത്തിക വിവരം',
    yearPrefix: 'വർഷം',
    strengthsHeading: 'അനുകൂല ഘടകങ്ങൾ',
    riskFlagsHeading: 'ശ്രദ്ധിക്കേണ്ടവ',
    remediationHeading: 'പരിഹാര മാർഗ്ഗങ്ങൾ',
  },
  pa: {
    bannerTitle: 'ਵਿਸਤ੍ਰਿਤ ਪ੍ਰੋਜੈਕਟ ਰਿਪੋਰਟ (DPR) — ਬੈਂਕ ਕਰਜ਼ਾ ਮੁਲਾਂਕਣ',
    sec1Title: '1. ਪ੍ਰੋਜੈਕਟ ਲਾਗਤ ਅਤੇ ਵਿੱਤ ਸਰੋਤ (₹ ਲੱਖ)',
    sec2Title: '2. ਕਰਜ਼ਾ ਵਾਪਸੀ, EMI ਅਤੇ ਨਾਇਕ ਕਮੇਟੀ WC',
    sec3Title: '3. 5-ਸਾਲਾ ਲਾਭ-ਹਾਨੀ, ਕਰਜ਼ਾ ਅਤੇ DSCR ਸੂਚੀ (₹ ਲੱਖ)',
    sec4DefaultTitle: '4. ਕ੍ਰੈਡਿਟ ਮੁਲਾਂਕਣ ਅਤੇ ਸਬਸਿਡੀ ਸਾਰ',
    declarationTitle: 'ਉੱਦਮੀ ਘੋਸ਼ਣਾ ਪੱਤਰ',
    declarationNotePrefix: 'ਮੈਂ/ਅਸੀਂ ਪ੍ਰਮਾਣਿਤ ਕਰਦੇ ਹਾਂ ਕਿ ਬੈਂਕ ਕਰਜ਼ੇ ਲਈ ਇਹ ਅਨੁਮਾਨ ਸਹੀ ਹਨ:',
    signatoryLabel: 'ਅਧਿਕਾਰਤ ਦਸਤਖਤ',
    dateLabel: 'ਮਿਤੀ',
    metricCol: 'ਵਿੱਤੀ ਵੇਰਵਾ',
    yearPrefix: 'ਸਾਲ',
    strengthsHeading: 'ਮਜ਼ਬੂਤ ਪੱਖ',
    riskFlagsHeading: 'ਜੋਖਮ ਨੁਕਤੇ',
    remediationHeading: 'ਸੁਧਾਰ ਯੋਜਨਾ',
  },
  or: {
    bannerTitle: 'ବିସ୍ତୃତ ପ୍ରକଳ୍ପ ରିପୋର୍ଟ (DPR) — ବ୍ୟାଙ୍କ ଋଣ ମୂଲ୍ୟାଙ୍କନ',
    sec1Title: '୧. ପ୍ରକଳ୍ପ ଖର୍ଚ୍ଚ ଓ ଅର୍ଥ ଉତ୍ସ (₹ ଲକ୍ଷ)',
    sec2Title: '୨. ପରିଶୋଧ, EMI ଓ ନାୟକ କମିଟି WC',
    sec3Title: '୩. ୫-ବର୍ଷର ଲାଭ-କ୍ଷତି, ଋଣ ଓ DSCR ତାଲିକା (₹ ଲକ୍ଷ)',
    sec4DefaultTitle: '୪. ଋଣ ମୂଲ୍ୟାଙ୍କନ ଓ ସବସିଡି ସାରାଂଶ',
    declarationTitle: 'ଉଦ୍ୟୋଗୀ ଘୋଷଣାନାମା',
    declarationNotePrefix: 'ବ୍ୟାଙ୍କ ଋଣ ମୂଲ୍ୟାଙ୍କନ ପାଇଁ ଏହି ପ୍ରକଳ୍ପ ତଥ୍ୟ ସଠିକ୍ ଭାବରେ ପ୍ରସ୍ତୁତ କରାଯାଇଛି:',
    signatoryLabel: 'ଅଧିକୃତ ସ୍ୱାକ୍ଷର',
    dateLabel: 'ତାରିଖ',
    metricCol: 'ଆର୍ଥିକ ବିବରଣୀ',
    yearPrefix: 'ବର୍ଷ',
    strengthsHeading: 'ସୁଦୃଢ଼ ଦିଗ',
    riskFlagsHeading: 'ସତର୍କତା',
    remediationHeading: 'ସମାଧାନ ଯୋଜନା',
  },
};

export function buildDprPrintablePayload(
  profile: EnterpriseProfile,
  statePolicy: StatePolicyRecord,
  stacking: StackingResult,
  dpr: DprFinancialSummary,
  emi: DprEmiSnapshot,
  auditResult: AiAuditResponse | null,
  language: LanguageCode = 'en'
): PrintableDocumentPayload {
  const { effective } = resolveLanguageSupport(language);
  const L = DPR_LABELS[effective.code as CoreUiLanguageCode] ?? DPR_LABELS.en;

  const todayStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const docRef = `UDYAMSETU/DPR/${statePolicy.code}/${profile.tier.toUpperCase()}`;
  const isStrong = dpr.bankabilityGrade === 'Strong Bankable';

  const leftRows = [
    { label: 'Fixed Capex (Plant, Machinery & Shed)', value: `₹${profile.fixedCapexLakhs.toFixed(2)}L` },
    { label: 'Working Capital Requirement', value: `₹${profile.workingCapitalLakhs.toFixed(2)}L` },
    { label: 'Total Project Outlay', value: `₹${stacking.totalProjectCostLakhs.toFixed(2)}L`, bold: true },
    {
      label: `Promoter Own Contribution (${stacking.promoterContributionPercent}%)`,
      value: `₹${stacking.ownEquityLakhs.toFixed(2)}L`,
    },
    {
      label: `Eligible Capital Subsidy (${stacking.capitalSubsidySchemeName})`,
      value: `₹${stacking.effectiveCapitalSubsidyLakhs.toFixed(2)}L`,
      highlight: true,
    },
    {
      label: `Net Bank Term Loan (₹${stacking.netTermLoanLakhs.toFixed(2)}L) + WC (₹${stacking.workingCapitalLoanLakhs.toFixed(2)}L)`,
      value: `₹${stacking.totalBankExposureLakhs.toFixed(2)}L`,
      bold: true,
    },
  ];

  const rightRows = [
    { label: 'Projected Year-1 Gross Turnover', value: `₹${profile.projectedYear1SalesLakhs.toFixed(2)}L` },
    {
      label: 'Bank CC Limit (20%) / Margin (5%)',
      value: `₹${dpr.nayakBankLimitLakhs.toFixed(1)}L / ₹${dpr.nayakPromoterMarginLakhs.toFixed(1)}L`,
    },
    {
      label: `Monthly Term EMI (${profile.loanTenureYears}y @ ${profile.interestRatePercent}%)`,
      value: `₹${emi.nominalEmiInr.toLocaleString('en-IN')}/mo`,
      bold: true,
    },
    {
      label: `Effective EMI (Post ${statePolicy.code} Subsidy)`,
      value: `₹${emi.effectiveEmiInr.toLocaleString('en-IN')}/mo (~${emi.effectiveRatePct}%)`,
      highlight: true,
    },
    {
      label: '5-Yr State Interest / SGST / Power Cushion',
      value: `₹${stacking.totalFiveYearRevenueBenefitLakhs.toFixed(2)}L`,
      highlight: true,
    },
    {
      label: 'Collateral Security Norm (Indicative)',
      value:
        stacking.cgtmseCoveragePercent > 0
          ? `CGTMSE (${stacking.cgtmseCoveragePercent}%) / RBI ₹10L`
          : 'Standard Bank Appraisal',
    },
  ];

  const renderKVTable = (
    title: string,
    rows: Array<{ label: string; value: string; bold?: boolean; highlight?: boolean }>
  ) => `
    <div>
      <div class="sec-bar">${escapeHtml(title)}</div>
      <table class="data-table">
        <tbody>
          ${rows
            .map(
              (r, idx) => `
            <tr class="${r.bold ? 'bold' : idx % 2 === 1 ? 'zebra' : ''}">
              <td>${escapeHtml(r.label)}</td>
              <td class="num ${r.highlight ? 'text-green' : ''}">${escapeHtml(r.value)}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;

  const pnlRows: Array<{
    label: string;
    vals: string[];
    bold?: boolean;
    dscrRow?: boolean;
    patRow?: boolean;
  }> = [
    {
      label: 'Gross Sales / Revenue',
      vals: dpr.years.map((r) => r.revenueLakhs.toFixed(2)),
      bold: true,
    },
    {
      label: 'Raw Material / Direct Cost',
      vals: dpr.years.map((r) => r.cogsLakhs.toFixed(2)),
    },
    {
      label: 'Operating Expenses (Power / Staff / Admin)',
      vals: dpr.years.map((r) => r.operatingExpensesLakhs.toFixed(2)),
    },
    {
      label: 'EBITDA (Operating Cash Profit)',
      vals: dpr.years.map((r) => r.ebitdaLakhs.toFixed(2)),
      bold: true,
    },
    {
      label: 'Depreciation (WDV 13%)',
      vals: dpr.years.map((r) => r.depreciationLakhs.toFixed(2)),
    },
    {
      label: 'Total Interest (Term Loan + WC)',
      vals: dpr.years.map((r) => (r.interestOnTermLoanLakhs + r.interestOnWcLakhs).toFixed(2)),
    },
    {
      label: 'Estimated Income Tax',
      vals: dpr.years.map((r) => r.taxLakhs.toFixed(2)),
    },
    {
      label: 'Net Profit After Tax (PAT)',
      vals: dpr.years.map((r) => r.patLakhs.toFixed(2)),
      bold: true,
      patRow: true,
    },
    {
      label: 'Term Loan Principal Repaid',
      vals: dpr.years.map((r) => r.principalRepaymentLakhs.toFixed(2)),
    },
    {
      label: 'Closing Term Loan Balance',
      vals: dpr.years.map((r) => r.closingTermLoanLakhs.toFixed(2)),
    },
    {
      label: 'DSCR (Debt Service Coverage Ratio)',
      vals: dpr.years.map((r) => `${r.dscr.toFixed(2)}x`),
      bold: true,
      dscrRow: true,
    },
  ];

  const auditTitle = auditResult
    ? `4. Pre-Underwriting AI Bankability Audit (${
        auditResult.source === 'gemini' ? 'Gemini Credit Engine' : 'Rule-Based Underwriter'
      } | Score: ${auditResult.bankabilityScore}/100)`
    : L.sec4DefaultTitle;

  const auditHtml = auditResult
    ? `
      <div class="audit-panel">
        <p style="margin:0 0 6px 0;font-weight:700;color:#0F2A4A;">${escapeHtml(auditResult.verdict)}</p>
        ${
          auditResult.strengths.length
            ? `<div class="text-green">${escapeHtml(L.strengthsHeading)}</div><ul>${auditResult.strengths
                .map((s) => `<li>${escapeHtml(s)}</li>`)
                .join('')}</ul>`
            : ''
        }
        ${
          auditResult.riskFlags.length
            ? `<div class="text-amber">${escapeHtml(L.riskFlagsHeading)}</div><ul>${auditResult.riskFlags
                .map((s) => `<li>${escapeHtml(s)}</li>`)
                .join('')}</ul>`
            : ''
        }
        ${
          auditResult.remediationPlan.length
            ? `<div class="text-navy">${escapeHtml(L.remediationHeading)}</div><ul>${auditResult.remediationPlan
                .map((s) => `<li>${escapeHtml(s)}</li>`)
                .join('')}</ul>`
            : ''
        }
        ${
          auditResult.recommendedSchemePath
            ? `<div style="margin-top:6px;font-weight:700;color:#0F2A4A;">${escapeHtml(
                auditResult.recommendedSchemePath
              )}</div>`
            : ''
        }
      </div>`
    : `
      <div class="audit-panel">
        <ul>
          <li>Total Stacked Subsidy Support: ₹${stacking.totalCombinedBenefitLakhs.toFixed(2)}L (Capital Grant ₹${stacking.effectiveCapitalSubsidyLakhs.toFixed(2)}L + 5-Yr Revenue Savings ₹${stacking.totalFiveYearRevenueBenefitLakhs.toFixed(2)}L).</li>
          <li>Collateral &amp; Guarantee Coverage: ${escapeHtml(
            profile.tier === 'Medium'
              ? 'Standard RBI / Bank Credit Appraisal'
              : `CGTMSE ${stacking.cgtmseCoveragePercent}% Guarantee Cover`
          )} alongside RBI mandatory zero-collateral norm up to ₹10 Lakh.</li>
          <li>Repayment Coverage: 5-Year Average DSCR ${dpr.averageDscr.toFixed(2)}x (Min ${dpr.minimumDscr.toFixed(2)}x), Break-Even ${dpr.breakEvenPercent}%, Payback ${dpr.paybackPeriodYears} yrs.</li>
        </ul>
      </div>`;

  const bodyHtml = `
    <section class="meta-card">
      <div class="meta-header">
        <div class="meta-name">${escapeHtml(profile.enterpriseName || 'Proposed MSME Unit')}</div>
        <div class="meta-grade ${isStrong ? '' : 'warn'}">${escapeHtml(dpr.bankabilityGrade)}</div>
      </div>
      <div class="meta-grid">
        <div><strong>Promoter &amp; Structure:</strong> ${escapeHtml(profile.promoterName || 'Applicant')} (${escapeHtml(profile.category)} · ${escapeHtml(profile.ownership || 'Proprietorship')})</div>
        <div><strong>Location:</strong> ${escapeHtml(profile.district || 'District DIC')}, ${escapeHtml(statePolicy.name)} (${escapeHtml(profile.zone)})</div>
        <div><strong>Udyam / GSTIN:</strong> ${escapeHtml(profile.existingUdyamNumber || 'Pending')} · ${escapeHtml(profile.existingGstin || 'To Apply')}</div>
        <div><strong>Loan Terms:</strong> ${profile.loanTenureYears} yrs @ ${profile.interestRatePercent}% p.a.</div>
        <div class="full-span"><strong>State Policy:</strong> ${escapeHtml(statePolicy.policyName)} (${escapeHtml(statePolicy.nodalAgency)}) · <em>${escapeHtml(stacking.indicativeNotice)}</em></div>
      </div>
    </section>

    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Average DSCR</div>
        <div class="kpi-val ${dpr.averageDscr < 1.25 ? 'bad' : ''}">${dpr.averageDscr.toFixed(2)}x</div>
        <div class="kpi-sub">Norm ≥ 1.25x</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Minimum DSCR</div>
        <div class="kpi-val ${dpr.minimumDscr < 1.25 ? 'bad' : ''}">${dpr.minimumDscr.toFixed(2)}x</div>
        <div class="kpi-sub">Yr-1 Cushion</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Break-Even (BEP)</div>
        <div class="kpi-val">${dpr.breakEvenPercent}%</div>
        <div class="kpi-sub">₹${dpr.breakEvenSalesLakhs.toFixed(1)}L Sales</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Debt-Equity Ratio</div>
        <div class="kpi-val ${dpr.debtEquityRatio > 3 ? 'bad' : ''}">${dpr.debtEquityRatio.toFixed(2)}:1</div>
        <div class="kpi-sub">Norm ≤ 3.00:1</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Payback Period</div>
        <div class="kpi-val">${dpr.paybackPeriodYears} yrs</div>
        <div class="kpi-sub">Post-Tax Flow</div>
      </div>
    </section>

    <section class="two-col">
      ${renderKVTable(L.sec1Title, leftRows)}
      ${renderKVTable(L.sec2Title, rightRows)}
    </section>

    <section class="section-box">
      <div class="sec-bar">${escapeHtml(L.sec3Title)}</div>
      <table class="data-table">
        <thead>
          <tr>
            <th>${escapeHtml(L.metricCol)}</th>
            ${dpr.years.map((yr) => `<th class="num">${escapeHtml(L.yearPrefix)} ${yr.year}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${pnlRows
            .map(
              (row, rIdx) => `
            <tr class="${row.dscrRow ? 'dscr' : row.bold ? 'bold' : rIdx % 2 === 1 ? 'zebra' : ''}">
              <td>${escapeHtml(row.label)}</td>
              ${row.vals
                .map((v, cIdx) => {
                  const dscrNum = dpr.years[cIdx]?.dscr ?? 0;
                  const cls = row.dscrRow
                    ? dscrNum >= 1.25
                      ? 'text-green'
                      : 'text-red'
                    : row.patRow
                    ? 'text-green'
                    : '';
                  return `<td class="num ${cls}">${escapeHtml(v)}</td>`;
                })
                .join('')}
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </section>

    <section class="section-box">
      <div class="sec-bar">${escapeHtml(auditTitle)}</div>
      ${auditHtml}
    </section>

    <section class="section-box">
      <div class="sec-bar">5. Assumptions Used &amp; Formulas (${escapeHtml(stacking.indicativeNotice)})</div>
      <table class="data-table">
        <thead>
          <tr>
            <th>Parameter</th>
            <th>Value</th>
            <th>Source &amp; Formula</th>
          </tr>
        </thead>
        <tbody>
          ${stacking.assumptions
            .map(
              (a, idx) => `
            <tr class="${idx % 2 === 1 ? 'zebra' : ''}">
              <td>${escapeHtml(a.label)}</td>
              <td class="num">${escapeHtml(a.value)}</td>
              <td>${escapeHtml(a.source)}${a.formula ? ` — ${escapeHtml(a.formula)}` : ''}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </section>

    <section class="signoff-box">
      <div style="font-weight:700;color:#0F2A4A;margin-bottom:4px;">${escapeHtml(L.declarationTitle)}</div>
      <div style="color:#475569;">${escapeHtml(L.declarationNotePrefix)} ${escapeHtml(
        profile.enterpriseName || 'the proposed MSME unit'
      )}. ${escapeHtml(stacking.indicativeNotice)}.</div>
      <div class="signoff-sigs">
        <div class="sig-line">${escapeHtml(L.signatoryLabel)}: ${escapeHtml(profile.promoterName || 'Promoter')}</div>
        <div class="sig-line">${escapeHtml(L.dateLabel)}: ${escapeHtml(todayStr)}</div>
      </div>
    </section>
  `;

  return {
    documentTitle: `UdyamSetu-DPR-${(profile.enterpriseName || 'MSME').slice(0, 32)}-${statePolicy.code}`,
    langAttr: effective.code,
    bannerTitle: L.bannerTitle,
    bannerSubtitle: `${profile.enterpriseName || 'Proposed MSME Enterprise'} · ${statePolicy.name} (${profile.tier} · ${profile.sector})`,
    bannerMeta: `Ref: ${docRef} | Date: ${todayStr} | Appraisal Status: ${dpr.bankabilityGrade}`,
    bodyHtml,
    footerLeft: `UdyamSetu India | Bankable DPR (${statePolicy.code} / ${profile.sector}) | Ref ${docRef}`,
    footerRight: todayStr,
  };
}

export function downloadProfessionalDprPdf(
  profile: EnterpriseProfile,
  statePolicy: StatePolicyRecord,
  stacking: StackingResult,
  dpr: DprFinancialSummary,
  emi: DprEmiSnapshot,
  auditResult: AiAuditResponse | null,
  language: LanguageCode = 'en'
): void {
  const payload = buildDprPrintablePayload(
    profile,
    statePolicy,
    stacking,
    dpr,
    emi,
    auditResult,
    language
  );
  printA4HtmlDocument(payload);
}
