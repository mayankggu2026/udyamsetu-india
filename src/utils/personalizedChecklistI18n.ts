import { resolveLanguageSupport } from '../data/languages';
import {
  CoreUiLanguageCode,
  EnterpriseProfile,
  LanguageCode,
  MsmeSector,
  StatePolicyRecord,
} from '../types/msme';
import { EntityType } from './checklistPdf';
import { DocApprovalStatus } from './documentStatusMap';
import type {
  ChecklistObligation,
  PersonalizedChecklistReport,
} from './personalizedChecklist';

export interface ChecklistSubmoduleCopy {
  isHi: boolean;
  effectiveCode: CoreUiLanguageCode;
  tabComplianceAudit: string;
  tabPrintChecklist: string;
  submoduleTagline: string;
  submoduleTitle: string;
  submoduleSubtitle: string;
  printBtn: string;
  downloadPdfBtn: string;
  listenBtn: string;
  stopAudioBtn: string;
  openChecklistBtn: string;
  filters: {
    all: string;
    mandatory: string;
    pendingMandatory: string;
  };
  obligations: Record<ChecklistObligation, string>;
  statuses: Record<DocApprovalStatus, string>;
  requiredToApplyPrefix: string;
  authorityPrefix: string;
  feePrefix: string;
  whyPrefix: string;
  kpiIdentityLabel: string;
  kpiRegLabel: string;
  kpiPendingLabel: string;
  kpiReadyLabel: string;
  outOfMandatorySuffix: string;
  syncedScorePrefix: string;
  entityStructureLabel: string;
  searchPlaceholder: string;
  noMatchesText: string;
  showAllDocsBtn: string;
  printSheetMasthead: string;
  printSheetHeadingSuffix: string;
  printBannerTitle: string;
  refLabel: string;
  dateLabel: string;
  promoterCatLabel: string;
  stateDistZoneLabel: string;
  sectorEntityLabel: string;
  capexWcSalesLabel: string;
  singleWindowSpcbLabel: string;
  gstDeterminationLabel: string;
  mandatorySuffix: string;
  readySuffix: string;
  signOffPromoter: string;
  sigDateLabel: string;
  signOffOfficer: string;
  officerStampLabel: string;
  footerNotePrefix: string;
}

export interface LocalizedItemTemplate {
  title: string;
  obligationReason: string;
  issuingAuthority?: string;
  portalOrOffice?: string;
  documentsRequiredToApply: string[];
  feeAndTimeline: string;
}

export interface ChecklistDomainPack {
  serviceOrTradeLabel: string;
  goodsMfgLabel: string;
  gstThresholdNote: (params: {
    stateName: string;
    isServiceOrTrade: boolean;
    threshold: number;
    salesLakhs: number;
    capexLakhs: number;
    mandatoryByTurnover: boolean;
  }) => string;
  sections: {
    identity_kyc: { title: string; subtitle: (entity: string, category: string, zone: string) => string };
    business_registration: { title: string; subtitle: (stateName: string) => string };
    sector_permit: { title: string; subtitle: (sector: string, stateName: string) => string };
    credit_subsidy: { title: string; subtitle: (capex: number, wc: number) => string };
  };
  items: {
    aadhaar: LocalizedItemTemplate;
    panSingle: LocalizedItemTemplate;
    panMulti: LocalizedItemTemplate;
    bankNpCI: LocalizedItemTemplate;
    premisesIndustrial: (state: StatePolicyRecord) => LocalizedItemTemplate;
    premisesRural: (state: StatePolicyRecord) => LocalizedItemTemplate;
    premisesUrban: (state: StatePolicyRecord) => LocalizedItemTemplate;
    electricity: (state: StatePolicyRecord, isPowerSector: boolean) => LocalizedItemTemplate;
    categories: Record<
      string,
      { title: string; authority: string; docs: string[] }
    >;
    categoryReason: (cat: string, pct: number) => string;
    categoryFeeTime: string;
    categoryPortalSuffix: string;
    entityProp: LocalizedItemTemplate;
    entityPartnership: (stateName: string) => LocalizedItemTemplate;
    entityLlp: LocalizedItemTemplate;
    entityCompany: (entityType: string) => LocalizedItemTemplate;
    entityCoop: (stateName: string) => LocalizedItemTemplate;
    udyam: (stateName: string, sector: MsmeSector) => LocalizedItemTemplate;
    stateDic: (state: StatePolicyRecord, district: string) => LocalizedItemTemplate;
    shopActRural: (state: StatePolicyRecord) => LocalizedItemTemplate;
    shopActUrban: (state: StatePolicyRecord) => LocalizedItemTemplate;
    gstin: (reason: string) => LocalizedItemTemplate;
    spcb: (spcbBoardName: string, stateName: string, sector: MsmeSector, mandatory: boolean) => LocalizedItemTemplate;
    fssai: (stateName: string, smallSales: boolean) => LocalizedItemTemplate;
    pmfmeOdop: (stateName: string, districtOrState: string) => LocalizedItemTemplate;
    factoryPower: (stateName: string) => LocalizedItemTemplate;
    textileZed: (spcbBoardName: string) => LocalizedItemTemplate;
    evBisEpr: LocalizedItemTemplate;
    itEsdm: LocalizedItemTemplate;
    artisanId: LocalizedItemTemplate;
    serviceGem: LocalizedItemTemplate;
    tradeWeights: (stateName: string) => LocalizedItemTemplate;
    machineryQuote: (capexLakhs: number) => LocalizedItemTemplate;
    dprCibil: LocalizedItemTemplate;
  };
  speechSummary: (params: {
    report: PersonalizedChecklistReport;
    sector: MsmeSector;
    entityType: EntityType;
    mandatoryTitles: string[];
  }) => string;
}

type CopySansFlags = Omit<ChecklistSubmoduleCopy, 'isHi' | 'effectiveCode'>;

const SUBMODULE_COPY_BY_LANG: Record<CoreUiLanguageCode, CopySansFlags> = {
  en: {
    tabComplianceAudit: '01. Compliance Audit & Status Map',
    tabPrintChecklist: '02. Print-Ready Document Checklist',
    submoduleTagline: 'Compliance Auditor · Sub-Module 02',
    submoduleTitle: 'Personalized Print-Ready Document Checklist',
    submoduleSubtitle: 'State- and sector-tailored folder cover sheet showing mandatory identity proofs and statutory business registrations.',
    printBtn: 'Print Checklist (A4)',
    downloadPdfBtn: 'Download A4 PDF',
    listenBtn: 'Listen Summary',
    stopAudioBtn: 'Stop Audio',
    openChecklistBtn: 'Open Print-Ready Checklist',
    filters: { all: 'All Items', mandatory: 'Mandatory Only', pendingMandatory: 'Pending Mandatory' },
    obligations: { mandatory: 'Mandatory', conditional: 'Conditional', recommended: 'Recommended' },
    statuses: { pending: 'Pending', submitted: 'Submitted', approved: 'Ready' },
    requiredToApplyPrefix: 'Bring to apply:',
    authorityPrefix: 'Authority / Portal:',
    feePrefix: 'Fee & Time:',
    whyPrefix: 'Why:',
    kpiIdentityLabel: 'Mandatory Identity Proofs',
    kpiRegLabel: 'Mandatory Registrations & NOCs',
    kpiPendingLabel: 'Pending Mandatory',
    kpiReadyLabel: 'Verified / Ready in Folder',
    outOfMandatorySuffix: 'mandatory total',
    syncedScorePrefix: 'Synced with Compliance Score',
    entityStructureLabel: 'Entity Structure:',
    searchPlaceholder: 'Search Aadhaar, Udyam, FSSAI...',
    noMatchesText: 'No checklist documents match your current filter.',
    showAllDocsBtn: 'Show All Mandatory & Optional Documents',
    printSheetMasthead: 'UdyamSetu India · Personalized Compliance Folder Cover Sheet',
    printSheetHeadingSuffix: 'Document & Registration Checklist',
    printBannerTitle: 'UDYAMSETU INDIA — PERSONALIZED COMPLIANCE & DOCUMENT CHECKLIST',
    refLabel: 'Ref',
    dateLabel: 'Date',
    promoterCatLabel: 'Promoter & Category',
    stateDistZoneLabel: 'State / District & Zone',
    sectorEntityLabel: 'Sector & Entity Type',
    capexWcSalesLabel: 'Capex / WC / Sales Plan',
    singleWindowSpcbLabel: 'State Single-Window & Pollution Board',
    gstDeterminationLabel: 'GST Threshold Determination',
    mandatorySuffix: 'Mandatory',
    readySuffix: 'Ready',
    signOffPromoter: 'Applicant / Promoter Self-Verification',
    sigDateLabel: 'Signature & Date:',
    signOffOfficer: 'DIC / Bank Credit Desk Checklist Review',
    officerStampLabel: 'Officer Name, Stamp & Remarks:',
    footerNotePrefix: 'Prepared via UdyamSetu India Compliance Auditor',
  },
  hi: {
    tabComplianceAudit: '01. अनुपालन ऑडिट व स्टेटस मैप',
    tabPrintChecklist: '02. प्रिंट-रेडी डॉक्यूमेंट चेकलिस्ट',
    submoduleTagline: 'अनुपालन ऑडिटर · उप-मॉड्यूल 02',
    submoduleTitle: 'व्यक्तिगत प्रिंट-रेडी डॉक्यूमेंट चेकलिस्ट (राज्य व सेक्टर अनुसार)',
    submoduleSubtitle: 'आपके चुने हुए राज्य, व्यवसाय श्रेणी और सेक्टर के हिसाब से अनिवार्य पहचान पत्र व सरकारी पंजीकरण की पूर्ण सूची।',
    printBtn: 'प्रिंट करें (A4)',
    downloadPdfBtn: 'PDF डाउनलोड करें',
    listenBtn: 'चेकलिस्ट सुनें',
    stopAudioBtn: 'आवाज़ रोकें',
    openChecklistBtn: 'प्रिंट-रेडी चेकलिस्ट खोलें',
    filters: { all: 'सभी कागज़', mandatory: 'केवल अनिवार्य', pendingMandatory: 'बाकी अनिवार्य' },
    obligations: { mandatory: 'अनिवार्य (Mandatory)', conditional: 'शर्त अनुसार (Conditional)', recommended: 'अनुशंसित (Recommended)' },
    statuses: { pending: 'बाकी', submitted: 'जमा', approved: 'तैयार' },
    requiredToApplyPrefix: 'आवेदन हेतु साथ रखें:',
    authorityPrefix: 'कार्यालय / पोर्टल:',
    feePrefix: 'शुल्क व समय:',
    whyPrefix: 'क्यों ज़रूरी:',
    kpiIdentityLabel: 'अनिवार्य पहचान पत्र (KYC)',
    kpiRegLabel: 'अनिवार्य पंजीकरण व NOC',
    kpiPendingLabel: 'बाकी अनिवार्य कागज़',
    kpiReadyLabel: 'फाइल में तैयार कागज़',
    outOfMandatorySuffix: 'कुल अनिवार्य में से',
    syncedScorePrefix: 'अनुपालन स्कोर से जुड़ा',
    entityStructureLabel: 'व्यवसाय स्वरूप:',
    searchPlaceholder: 'आधार, Udyam, FSSAI खोजें...',
    noMatchesText: 'इस फ़िल्टर से कोई दस्तावेज़ नहीं मिला।',
    showAllDocsBtn: 'सभी अनिवार्य और वैकल्पिक कागज़ दिखाएं',
    printSheetMasthead: 'उद्यमसेतु इंडिया · व्यक्तिगत अनुपालन फाइल कवर शीट',
    printSheetHeadingSuffix: 'दस्तावेज़ व पंजीकरण चेकलिस्ट',
    printBannerTitle: 'उद्यमसेतु इंडिया — व्यक्तिगत अनुपालन व दस्तावेज़ चेकलिस्ट',
    refLabel: 'संदर्भ',
    dateLabel: 'दिनांक',
    promoterCatLabel: 'प्रमोटर व श्रेणी',
    stateDistZoneLabel: 'राज्य / जिला व क्षेत्र',
    sectorEntityLabel: 'सेक्टर व व्यवसाय प्रकार',
    capexWcSalesLabel: 'निवेश / कार्यशील पूंजी / बिक्री',
    singleWindowSpcbLabel: 'राज्य सिंगल-विंडो व प्रदूषण बोर्ड',
    gstDeterminationLabel: 'GST सीमा निर्धारण',
    mandatorySuffix: 'अनिवार्य',
    readySuffix: 'तैयार',
    signOffPromoter: 'आवेदक / प्रमोटर स्व-सत्यापन',
    sigDateLabel: 'हस्ताक्षर व दिनांक:',
    signOffOfficer: 'DIC / बैंक क्रेडिट डेस्क जांच',
    officerStampLabel: 'अधिकारी का नाम, मुहर व टिप्पणी:',
    footerNotePrefix: 'उद्यमसेतु इंडिया अनुपालन ऑडिटर द्वारा तैयार',
  },
  bn: {
    tabComplianceAudit: '০১. কমপ্লায়েন্স অডিট ও স্ট্যাটাস ম্যাপ',
    tabPrintChecklist: '০২. প্রিন্ট-রেডি ডকুমেন্ট চেকলিস্ট',
    submoduleTagline: 'কমপ্লায়েন্স অডিটর · উপ-মডিউল ০২',
    submoduleTitle: 'ব্যক্তিগত প্রিন্ট-রেডি ডকুমেন্ট চেকলিস্ট (রাজ্য ও সেক্টর ভিত্তিক)',
    submoduleSubtitle: 'আপনার নির্বাচিত রাজ্য, ব্যবসার ধরন ও সেক্টর অনুযায়ী বাধ্যতামূলক পরিচয়পত্র ও সরকারি নিবন্ধনের সম্পূর্ণ তালিকা।',
    printBtn: 'প্রিন্ট করুন (A4)',
    downloadPdfBtn: 'PDF ডাউনলোড করুন',
    listenBtn: 'চেকলিস্ট শুনুন',
    stopAudioBtn: 'আওয়াজ থামান',
    openChecklistBtn: 'প্রিন্ট-রেডি চেকলিস্ট খুলুন',
    filters: { all: 'সব কাগজপত্র', mandatory: 'শুধু বাধ্যতামূলক', pendingMandatory: 'বাকি বাধ্যতামূলক' },
    obligations: { mandatory: 'বাধ্যতামূলক', conditional: 'শর্তসাপেক্ষ', recommended: 'প্রস্তাবিত' },
    statuses: { pending: 'বাকি', submitted: 'জমা দেওয়া হয়েছে', approved: 'প্রস্তুত' },
    requiredToApplyPrefix: 'আবেদনের জন্য সাথে রাখুন:',
    authorityPrefix: 'দপ্তর / পোর্টাল:',
    feePrefix: 'ফি ও সময়:',
    whyPrefix: 'কেন জরুরি:',
    kpiIdentityLabel: 'বাধ্যতামূলক পরিচয়পত্র (KYC)',
    kpiRegLabel: 'বাধ্যতামূলক নিবন্ধন ও NOC',
    kpiPendingLabel: 'বাকি বাধ্যতামূলক',
    kpiReadyLabel: 'ফাইলে প্রস্তুত নথি',
    outOfMandatorySuffix: 'মোট বাধ্যতামূলকের মধ্যে',
    syncedScorePrefix: 'কমপ্লায়েন্স স্কোরের সাথে যুক্ত',
    entityStructureLabel: 'ব্যবসার ধরন:',
    searchPlaceholder: 'আধার, উদ্যম, FSSAI খুঁজুন...',
    noMatchesText: 'এই ফিল্টারে কোনো নথি পাওয়া যায়নি।',
    showAllDocsBtn: 'সব বাধ্যতামূলক ও ঐচ্ছিক নথি দেখুন',
    printSheetMasthead: 'উদ্যমসেতু ইন্ডিয়া · ব্যক্তিগত কমপ্লায়েন্স ফাইল কভার শিট',
    printSheetHeadingSuffix: 'নথি ও নিবন্ধন চেকলিস্ট',
    printBannerTitle: 'উদ্যমসেতু ইন্ডিয়া — ব্যক্তিগত কমপ্লায়েন্স ও ডকুমেন্ট চেকলিস্ট',
    refLabel: 'রেফারেন্স',
    dateLabel: 'তারিখ',
    promoterCatLabel: 'উদ্যোক্তা ও শ্রেণি',
    stateDistZoneLabel: 'রাজ্য / জেলা ও অঞ্চল',
    sectorEntityLabel: 'সেক্টর ও সংস্থার ধরন',
    capexWcSalesLabel: 'মূলধন / চলতি পুঁজি / বিক্রি',
    singleWindowSpcbLabel: 'রাজ্য সিঙ্গল-উইন্ডো ও দূষণ পর্ষদ',
    gstDeterminationLabel: 'GST সীমা নির্ধারণ',
    mandatorySuffix: 'বাধ্যতামূলক',
    readySuffix: 'প্রস্তুত',
    signOffPromoter: 'আবেদনকারীর স্ব-যাচাইকরণ',
    sigDateLabel: 'স্বাক্ষর ও তারিখ:',
    signOffOfficer: 'DIC / ব্যাংক ক্রেডিট ডেস্ক যাচাই',
    officerStampLabel: 'আধিকারিকের নাম, সিল ও মন্তব্য:',
    footerNotePrefix: 'উদ্যমসেতু ইন্ডিয়া কমপ্লায়েন্স অডিটর দ্বারা প্রস্তুত',
  },
  mr: {
    tabComplianceAudit: '०१. अनुपालन ऑडिट आणि स्टेटस मॅप',
    tabPrintChecklist: '०२. प्रिंट-रेडी कागदपत्र यादी',
    submoduleTagline: 'अनुपालन ऑडिटर · उप-मॉड्यूल ०२',
    submoduleTitle: 'वैयक्तिक प्रिंट-रेडी कागदपत्र तपासणी यादी',
    submoduleSubtitle: 'निवडलेले राज्य, व्यवसाय रचना आणि क्षेत्रानुसार अनिवार्य ओळखपत्रे व शासकीय नोंदणींची संपूर्ण यादी.',
    printBtn: 'प्रिंट करा (A4)',
    downloadPdfBtn: 'A4 PDF डाउनलोड करा',
    listenBtn: 'यादी ऐका',
    stopAudioBtn: 'आवाज थांबवा',
    openChecklistBtn: 'प्रिंट-रेडी यादी उघडा',
    filters: { all: 'सर्व कागदपत्रे', mandatory: 'फक्त अनिवार्य', pendingMandatory: 'प्रलंबित अनिवार्य' },
    obligations: { mandatory: 'अनिवार्य', conditional: 'अटीनुसार', recommended: 'शिफारस केलेले' },
    statuses: { pending: 'बाकी', submitted: 'सादर', approved: 'तयार' },
    requiredToApplyPrefix: 'अर्जासाठी सोबत ठेवा:',
    authorityPrefix: 'प्राधिकरण / पोर्टल:',
    feePrefix: 'शुल्क व वेळ:',
    whyPrefix: 'का आवश्यक:',
    kpiIdentityLabel: 'अनिवार्य ओळख पुरावे (KYC)',
    kpiRegLabel: 'अनिवार्य नोंदणी व NOC',
    kpiPendingLabel: 'बाकी अनिवार्य',
    kpiReadyLabel: 'फाइलमध्ये तयार कागदपत्रे',
    outOfMandatorySuffix: 'एकूण अनिवार्यांपैकी',
    syncedScorePrefix: 'अनुपालन स्कोअरशी जोडलेले',
    entityStructureLabel: 'संस्थेचा प्रकार:',
    searchPlaceholder: 'आधार, उद्यम, FSSAI शोधा...',
    noMatchesText: 'सध्याच्या फिल्टरमध्ये कोणतेही कागदपत्र आढळले नाही.',
    showAllDocsBtn: 'सर्व अनिवार्य व पर्यायी कागदपत्रे दाखवा',
    printSheetMasthead: 'उद्यमसेतु इंडिया · वैयक्तिक अनुपालन फाईल मुखपृष्ठ',
    printSheetHeadingSuffix: 'कागदपत्र आणि नोंदणी यादी',
    printBannerTitle: 'उद्यमसेतु इंडिया — वैयक्तिक अनुपालन व कागदपत्र तपासणी यादी',
    refLabel: 'संदर्भ',
    dateLabel: 'दिनांक',
    promoterCatLabel: 'प्रमोटर व प्रवर्ग',
    stateDistZoneLabel: 'राज्य / जिल्हा व क्षेत्र',
    sectorEntityLabel: 'क्षेत्र व संस्थेचा प्रकार',
    capexWcSalesLabel: 'भांडवल / खेळते भांडवल / विक्री',
    singleWindowSpcbLabel: 'राज्य सिंगल-विंडो व प्रदूषण मंडळ',
    gstDeterminationLabel: 'GST मर्यादा निर्णय',
    mandatorySuffix: 'अनिवार्य',
    readySuffix: 'तयार',
    signOffPromoter: 'अर्जदार / प्रमोटर स्व-पडताळणी',
    sigDateLabel: 'स्वाक्षरी व दिनांक:',
    signOffOfficer: 'DIC / बँक क्रेडिट डेस्क तपासणी',
    officerStampLabel: 'अधिकाऱ्याचे नाव, शिक्का व शेरा:',
    footerNotePrefix: 'उद्यमसेतु इंडिया अनुपालन ऑडिटरद्वारे तयार',
  },
  te: {
    tabComplianceAudit: '01. కంప్లయన్స్ ఆడిట్ & స్టేటస్ మ్యాప్',
    tabPrintChecklist: '02. ప్రింట్-రెడీ డాక్యుమెంట్ చెక్‌లిస్ట్',
    submoduleTagline: 'కంప్లయన్స్ ఆడిటర్ · సబ్-మాడ్యూల్ 02',
    submoduleTitle: 'వ్యక్తిగత ప్రింట్-రెడీ పత్రాల చెక్‌లిస్ట్ (రాష్ట్రం & రంగం వారీగా)',
    submoduleSubtitle: 'మీరు ఎంచుకున్న రాష్ట్రం, సంస్థ రకం మరియు వ్యాపార రంగానికి తప్పనిసరి గుర్తింపు పత్రాలు మరియు ప్రభుత్వ రిజిస్ట్రేషన్ల పూర్తి జాబితా.',
    printBtn: 'ప్రింట్ చేయండి (A4)',
    downloadPdfBtn: 'A4 PDF డౌన్‌లోడ్',
    listenBtn: 'చెక్‌లిస్ట్ వినండి',
    stopAudioBtn: 'ఆడియో ఆపండి',
    openChecklistBtn: 'ప్రింట్-రెడీ చెక్‌లిస్ట్ తెరవండి',
    filters: { all: 'అన్ని పత్రాలు', mandatory: 'తప్పనిసరి మాత్రమే', pendingMandatory: 'మిగిలిన తప్పనిసరి' },
    obligations: { mandatory: 'తప్పనిసరి', conditional: 'షరతు ప్రకారం', recommended: 'సిఫార్సు చేసినది' },
    statuses: { pending: 'పెండింగ్', submitted: 'సమర్పించబడింది', approved: 'సిద్ధం' },
    requiredToApplyPrefix: 'దరఖాస్తుకు తీసుకువెళ్లండి:',
    authorityPrefix: 'కార్యాలయం / పోర్టల్:',
    feePrefix: 'ఫీజు & సమయం:',
    whyPrefix: 'ఎందుకు:',
    kpiIdentityLabel: 'తప్పనిసరి గుర్తింపు పత్రాలు',
    kpiRegLabel: 'తప్పనిసరి రిజిస్ట్రేషన్లు & NOC',
    kpiPendingLabel: 'పెండింగ్ తప్పనిసరి',
    kpiReadyLabel: 'ఫోల్డర్‌లో సిద్ధంగా ఉన్నవి',
    outOfMandatorySuffix: 'మొత్తం తప్పనిసరి లో',
    syncedScorePrefix: 'కంప్లయన్స్ స్కోర్‌తో సింక్',
    entityStructureLabel: 'సంస్థ రకం:',
    searchPlaceholder: 'ఆధార్, ఉద్యమ్, FSSAI శోధించండి...',
    noMatchesText: 'మీ ఫిల్టర్‌కు సరిపోలే పత్రాలు ఏవీ లేవు.',
    showAllDocsBtn: 'అన్ని తప్పనిసరి & ఐచ్ఛిక పత్రాలను చూపించు',
    printSheetMasthead: 'ఉద్యమ్‌సేతు ఇండియా · వ్యక్తిగత కంప్లయన్స్ ఫోల్డర్ కవర్ షీట్',
    printSheetHeadingSuffix: 'పత్రాలు & రిజిస్ట్రేషన్ చెక్‌లిస్ట్',
    printBannerTitle: 'ఉద్యమ్‌సేతు ఇండియా — వ్యక్తిగత కంప్లయన్స్ & డాక్యుమెంట్ చెక్‌లిస్ట్',
    refLabel: 'రిఫరెన్స్',
    dateLabel: 'తేదీ',
    promoterCatLabel: 'ప్రమోటర్ & వర్గం',
    stateDistZoneLabel: 'రాష్ట్రం / జిల్లా & జోన్',
    sectorEntityLabel: 'రంగం & సంస్థ రకం',
    capexWcSalesLabel: 'మూలధనం / WC / అమ్మకాలు',
    singleWindowSpcbLabel: 'రాష్ట్ర సింగిల్-విండో & కాలుష్య బోర్డు',
    gstDeterminationLabel: 'GST పరిమితి నిర్ధారణ',
    mandatorySuffix: 'తప్పనిసరి',
    readySuffix: 'సిద్ధం',
    signOffPromoter: 'దరఖాస్తుదారు స్వీయ ధృవీకరణ',
    sigDateLabel: 'సంతకం & తేదీ:',
    signOffOfficer: 'DIC / బ్యాంక్ క్రెడిట్ డెస్క్ పరిశీలన',
    officerStampLabel: 'అధికారి పేరు, స్టాంప్ & వ్యాఖ్యలు:',
    footerNotePrefix: 'ఉద్యమ్‌సేతు ఇండియా కంప్లయన్స్ ఆడిటర్ ద్వారా రూపొందించబడింది',
  },
  ta: {
    tabComplianceAudit: '01. இணக்கத் தணிக்கை & நிலை வரைபடம்',
    tabPrintChecklist: '02. அச்சுக்கு தயாரான ஆவணப் பட்டியல்',
    submoduleTagline: 'இணக்கத் தணிக்கையாளர் · துணைப் பகுதி 02',
    submoduleTitle: 'தனிப்பயன் அச்சுக்கு தயாரான ஆவணப் பட்டியல்',
    submoduleSubtitle: 'நீங்கள் தேர்ந்தெடுத்த மாநிலம், நிறுவன வகை மற்றும் துறைக்குரிய கட்டாய அடையாளச் சான்றுகள் & அரசு பதிவுகளின் முழுப் பட்டியல்.',
    printBtn: 'அச்சிடு (A4)',
    downloadPdfBtn: 'A4 PDF பதிவிறக்கு',
    listenBtn: 'பட்டியல் கேள்',
    stopAudioBtn: 'ஒலியை நிறுத்து',
    openChecklistBtn: 'அச்சு பட்டியலைத் திற',
    filters: { all: 'அனைத்து ஆவணங்கள்', mandatory: 'கட்டாயம் மட்டும்', pendingMandatory: 'நிலுவை கட்டாயம்' },
    obligations: { mandatory: 'கட்டாயம்', conditional: 'நிபந்தனைக்குட்பட்டது', recommended: 'பரிந்துரைக்கப்பட்டது' },
    statuses: { pending: 'நிலுவை', submitted: 'சமர்ப்பிக்கப்பட்டது', approved: 'தயார்' },
    requiredToApplyPrefix: 'விண்ணப்பிக்க எடுத்துச் செல்லவும்:',
    authorityPrefix: 'அதிகார அமைப்பு / தளம்:',
    feePrefix: 'கட்டணம் & நேரம்:',
    whyPrefix: 'ஏன் தேவை:',
    kpiIdentityLabel: 'கட்டாய அடையாளச் சான்றுகள்',
    kpiRegLabel: 'கட்டாய பதிவுகள் & NOC',
    kpiPendingLabel: 'நிலுவை கட்டாயம்',
    kpiReadyLabel: 'கோப்பில் தயாரானவை',
    outOfMandatorySuffix: 'மொத்த கட்டாயத்தில்',
    syncedScorePrefix: 'இணக்க மதிப்பெண்ணுடன் இணைப்பு',
    entityStructureLabel: 'நிறுவன அமைப்பு:',
    searchPlaceholder: 'ஆதார், உத்யம், FSSAI தேடு...',
    noMatchesText: 'தற்போதைய வடிகட்டலில் ஆவணங்கள் இல்லை.',
    showAllDocsBtn: 'அனைத்து கட்டாய & விருப்ப ஆவணங்களைக் காட்டு',
    printSheetMasthead: 'உத்யம்சேது இந்தியா · தனிப்பயன் இணக்கக் கோப்பு முகப்புத் தாள்',
    printSheetHeadingSuffix: 'ஆவணம் & பதிவு சரிபார்ப்புப் பட்டியல்',
    printBannerTitle: 'உத்யம்சேது இந்தியா — தனிப்பயன் இணக்க & ஆவண சரிபார்ப்புப் பட்டியல்',
    refLabel: 'குறிப்பு எண்',
    dateLabel: 'தேதி',
    promoterCatLabel: 'தொழில்முனைவோர் & பிரிவு',
    stateDistZoneLabel: 'மாநிலம் / மாவட்டம் & மண்டலம்',
    sectorEntityLabel: 'துறை & நிறுவன வகை',
    capexWcSalesLabel: 'மூலதனம் / WC / விற்பனை',
    singleWindowSpcbLabel: 'மாநில ஒற்றைச் சாளரம் & மாசு வாரியம்',
    gstDeterminationLabel: 'GST வரம்பு நிர்ணயம்',
    mandatorySuffix: 'கட்டாயம்',
    readySuffix: 'தயார்',
    signOffPromoter: 'விண்ணப்பதாரர் சுய சரிபார்ப்பு',
    sigDateLabel: 'கையொப்பம் & தேதி:',
    signOffOfficer: 'DIC / வங்கி கடன் பிரிவு சரிபார்ப்பு',
    officerStampLabel: 'அதிகாரி பெயர், முத்திரை & குறிப்புகள்:',
    footerNotePrefix: 'உத்யம்சேது இந்தியா இணக்கத் தணிக்கையாளர் வழியாக தயாரிக்கப்பட்டது',
  },
  gu: {
    tabComplianceAudit: '૦૧. અનુપાલન ઓડિટ અને સ્ટેટસ મેપ',
    tabPrintChecklist: '૦૨. પ્રિન્ટ-રેડી દસ્તાવેજ ચેકલિસ્ટ',
    submoduleTagline: 'અનુપાલન ઓડિટર · સબ-મોડ્યુલ ૦૨',
    submoduleTitle: 'વ્યક્તિગત પ્રિન્ટ-રેડી દસ્તાવેજ ચેકલિસ્ટ (રાજ્ય અને ક્ષેત્ર મુજબ)',
    submoduleSubtitle: 'તમારા પસંદ કરેલા રાજ્ય, વ્યવસાય પ્રકાર અને સેક્ટર મુજબ ફરજિયાત ઓળખ પુરાવા અને સરકારી નોંધણીની સંપૂર્ણ યાદી.',
    printBtn: 'પ્રિન્ટ કરો (A4)',
    downloadPdfBtn: 'A4 PDF ડાઉનલોડ',
    listenBtn: 'ચેકલિસ્ટ સાંભળો',
    stopAudioBtn: 'અવાજ બંધ કરો',
    openChecklistBtn: 'પ્રિન્ટ-રેડી ચેકલિસ્ટ ખોલો',
    filters: { all: 'બધા દસ્તાવેજો', mandatory: 'ફક્ત ફરજિયાત', pendingMandatory: 'બાકી ફરજિયાત' },
    obligations: { mandatory: 'ફરજિયાત', conditional: 'શરતી', recommended: 'ભલામણ કરેલ' },
    statuses: { pending: 'બાકી', submitted: 'જમા', approved: 'તૈયાર' },
    requiredToApplyPrefix: 'અરજી માટે સાથે રાખો:',
    authorityPrefix: 'કચેરી / પોર્ટલ:',
    feePrefix: 'ફી અને સમય:',
    whyPrefix: 'શા માટે જરૂરી:',
    kpiIdentityLabel: 'ફરજિયાત ઓળખ પુરાવા (KYC)',
    kpiRegLabel: 'ફરજિયાત નોંધણી અને NOC',
    kpiPendingLabel: 'બાકી ફરજિયાત',
    kpiReadyLabel: 'ફાઇલમાં તૈયાર કાગળો',
    outOfMandatorySuffix: 'કુલ ફરજિયાતમાંથી',
    syncedScorePrefix: 'અનુપાલન સ્કોર સાથે જોડાયેલ',
    entityStructureLabel: 'વ્યવસાય માળખું:',
    searchPlaceholder: 'આધાર, ઉદ્યમ, FSSAI શોધો...',
    noMatchesText: 'તમારા ફિલ્ટર મુજબ કોઈ દસ્તાવેજ મળ્યો નથી.',
    showAllDocsBtn: 'બધા ફરજિયાત અને વૈકલ્પિક દસ્તાવેજો બતાવો',
    printSheetMasthead: 'ઉદ્યમસેતુ ઇન્ડિયા · વ્યક્તિગત અનુપાલન ફાઇલ કવર શીટ',
    printSheetHeadingSuffix: 'દસ્તાવેજ અને નોંધણી ચેકલિસ્ટ',
    printBannerTitle: 'ઉદ્યમસેતુ ઇન્ડિયા — વ્યક્તિગત અનુપાલન અને દસ્તાવેજ ચેકલિસ્ટ',
    refLabel: 'સંદર્ભ',
    dateLabel: 'તારીખ',
    promoterCatLabel: 'પ્રમોટર અને વર્ગ',
    stateDistZoneLabel: 'રાજ્ય / જિલ્લો અને ઝોન',
    sectorEntityLabel: 'સેક્ટર અને સંસ્થા પ્રકાર',
    capexWcSalesLabel: 'મૂડી / WC / વેચાણ યોજના',
    singleWindowSpcbLabel: 'રાજ્ય સિંગલ-વિન્ડો અને પ્રદૂષણ બોર્ડ',
    gstDeterminationLabel: 'GST મર્યાદા નિર્ધારણ',
    mandatorySuffix: 'ફરજિયાત',
    readySuffix: 'તૈયાર',
    signOffPromoter: 'અરજદાર સ્વ-ચકાસણી',
    sigDateLabel: 'સહી અને તારીખ:',
    signOffOfficer: 'DIC / બેંક ક્રેડિટ ડેસ્ક ચકાસણી',
    officerStampLabel: 'અધિકારીનું નામ, સિક્કો અને નોંધ:',
    footerNotePrefix: 'ઉદ્યમસેતુ ઇન્ડિયા અનુપાલન ઓડિટર દ્વારા તૈયાર',
  },
  kn: {
    tabComplianceAudit: '01. ಅನುಸರಣೆ ಆಡಿಟ್ ಮತ್ತು ಸ್ಥಿತಿ ನಕ್ಷೆ',
    tabPrintChecklist: '02. ಪ್ರಿಂಟ್-ರೆಡಿ ದಾಖಲೆ ಪಟ್ಟಿ',
    submoduleTagline: 'ಅನುಸರಣೆ ಆಡಿಟರ್ · ಉಪ-ವಿಭಾಗ 02',
    submoduleTitle: 'ವೈಯಕ್ತಿಕ ಪ್ರಿಂಟ್-ರೆಡಿ ದಾಖಲೆ ಪಟ್ಟಿ (ರಾಜ್ಯ ಮತ್ತು ವಲಯ ಆಧಾರಿತ)',
    submoduleSubtitle: 'ನಿಮ್ಮ ಆಯ್ಕೆಮಾಡಿದ ರಾಜ್ಯ, ಸಂಸ್ಥೆ ರಚನೆ ಮತ್ತು ವಲಯಕ್ಕೆ ಅನುಗುಣವಾಗಿ ಕಡ್ಡಾಯ ಗುರುತಿನ ಪುರಾವೆಗಳು ಮತ್ತು ಸರ್ಕಾರಿ ನೋಂದಣಿಗಳ ಸಂಪೂರ್ಣ ಪಟ್ಟಿ.',
    printBtn: 'ಪ್ರಿಂಟ್ ಮಾಡಿ (A4)',
    downloadPdfBtn: 'A4 PDF ಡೌನ್‌ಲೋಡ್',
    listenBtn: 'ಪಟ್ಟಿ ಕೇಳಿ',
    stopAudioBtn: 'ಧ್ವನಿ ನಿಲ್ಲಿಸಿ',
    openChecklistBtn: 'ಪ್ರಿಂಟ್-ರೆಡಿ ಪಟ್ಟಿ ತೆರೆಯಿರಿ',
    filters: { all: 'ಎಲ್ಲಾ ದಾಖಲೆಗಳು', mandatory: 'ಕಡ್ಡಾಯ ಮಾತ್ರ', pendingMandatory: 'ಬಾಕಿ ಕಡ್ಡಾಯ' },
    obligations: { mandatory: 'ಕಡ್ಡಾಯ', conditional: 'ಷರತ್ತುಬದ್ಧ', recommended: 'ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ' },
    statuses: { pending: 'ಬಾಕಿ', submitted: 'ಸಲ್ಲಿಸಲಾಗಿದೆ', approved: 'ಸಿದ್ಧ' },
    requiredToApplyPrefix: 'ಅರ್ಜಿ ಸಲ್ಲಿಸಲು ತೆಗೆದುಕೊಂಡು ಹೋಗಿ:',
    authorityPrefix: 'ಇಲಾಖೆ / ಪೋರ್ಟಲ್:',
    feePrefix: 'ಶುಲ್ಕ ಮತ್ತು ಸಮಯ:',
    whyPrefix: 'ಏಕೆ ಅಗತ್ಯ:',
    kpiIdentityLabel: 'ಕಡ್ಡಾಯ ಗುರುತಿನ ದಾಖಲೆಗಳು',
    kpiRegLabel: 'ಕಡ್ಡಾಯ ನೋಂದಣಿಗಳು & NOC',
    kpiPendingLabel: 'ಬಾಕಿ ಇರುವ ಕಡ್ಡಾಯ',
    kpiReadyLabel: 'ಫೋಲ್ಡರ್‌ನಲ್ಲಿ ಸಿದ್ಧವಿರುವವು',
    outOfMandatorySuffix: 'ಒಟ್ಟು ಕಡ್ಡಾಯದಲ್ಲಿ',
    syncedScorePrefix: 'ಅನುಸರಣೆ ಸ್ಕೋರ್ ಜೊತೆ ಲಿಂಕ್ ಆಗಿದೆ',
    entityStructureLabel: 'ಸಂಸ್ಥೆಯ ಪ್ರಕಾರ:',
    searchPlaceholder: 'ಆಧಾರ್, ಉದ್ಯಮ್, FSSAI ಹುಡುಕಿ...',
    noMatchesText: 'ನಿಮ್ಮ ಫಿಲ್ಟರ್‌ಗೆ ಹೊಂದಿಕೆಯಾಗುವ ದಾಖಲೆಗಳಿಲ್ಲ.',
    showAllDocsBtn: 'ಎಲ್ಲಾ ಕಡ್ಡಾಯ ಮತ್ತು ಐಚ್ಛಿಕ ದಾಖಲೆಗಳನ್ನು ತೋರಿಸಿ',
    printSheetMasthead: 'ಉದ್ಯಮ್‌ಸೇತು ಇಂಡಿಯಾ · ವೈಯಕ್ತಿಕ ಅನುಸರಣೆ ಕಡತ ಮುಖಪುಟ',
    printSheetHeadingSuffix: 'ದಾಖಲೆ ಮತ್ತು ನೋಂದಣಿ ಪಟ್ಟಿ',
    printBannerTitle: 'ಉದ್ಯಮ್‌ಸೇತು ಇಂಡಿಯಾ — ವೈಯಕ್ತಿಕ ಅನುಸರಣೆ ಮತ್ತು ದಾಖಲೆ ಪಟ್ಟಿ',
    refLabel: 'ಉಲ್ಲೇಖ',
    dateLabel: 'ದಿನಾಂಕ',
    promoterCatLabel: 'ಪ್ರವರ್ತಕರು ಮತ್ತು ವರ್ಗ',
    stateDistZoneLabel: 'ರಾಜ್ಯ / ಜಿಲ್ಲೆ ಮತ್ತು ವಲಯ',
    sectorEntityLabel: 'ಕ್ಷೇತ್ರ ಮತ್ತು ಸಂಸ್ಥೆ ಪ್ರಕಾರ',
    capexWcSalesLabel: 'ಬಂಡವಾಳ / WC / ಮಾರಾಟ ಯೋಜನೆ',
    singleWindowSpcbLabel: 'ರಾಜ್ಯ ಸಿಂಗಲ್-ವಿಂಡೋ & ಮಾಲಿನ್ಯ ಮಂಡಳಿ',
    gstDeterminationLabel: 'GST ಮಿತಿ ನಿರ್ಣಯ',
    mandatorySuffix: 'ಕಡ್ಡಾಯ',
    readySuffix: 'ಸಿದ್ಧ',
    signOffPromoter: 'ಅರ್ಜಿದಾರರ ಸ್ವಯಂ ಪರಿಶೀಲನೆ',
    sigDateLabel: 'ಸಹಿ ಮತ್ತು ದಿನಾಂಕ:',
    signOffOfficer: 'DIC / ಬ್ಯಾಂಕ್ ಕ್ರೆಡಿಟ್ ಡೆಸ್ಕ್ ಪರಿಶೀಲನೆ',
    officerStampLabel: 'ಅಧಿಕಾರಿಯ ಹೆಸರು, ಸೀಲು ಮತ್ತು ಷರಾ:',
    footerNotePrefix: 'ಉದ್ಯಮ್‌ಸೇತು ಇಂಡಿಯಾ ಅನುಸರಣೆ ಆಡಿಟರ್ ಮೂಲಕ ಸಿದ್ಧಪಡಿಸಲಾಗಿದೆ',
  },
  ml: {
    tabComplianceAudit: '01. കംപ്ലയൻസ് ഓഡിറ്റും സ്റ്റാറ്റസ് മാപ്പും',
    tabPrintChecklist: '02. പ്രിന്റ്-റെഡി രേഖകളുടെ പട്ടിക',
    submoduleTagline: 'കംപ്ലയൻസ് ഓഡിറ്റർ · ഉപ-വിഭാഗം 02',
    submoduleTitle: 'വ്യക്തിഗത പ്രിന്റ്-റെഡി രേഖാ പട്ടിക (സംസ്ഥാനവും മേഖലയും അനുസരിച്ച്)',
    submoduleSubtitle: 'നിങ്ങൾ തിരഞ്ഞെടുത്ത സംസ്ഥാനം, സ്ഥാപന രീതി, മേഖല എന്നിവയ്ക്കനുസരിച്ചുള്ള നിർബന്ധിത തിരിച്ചറിയൽ രേഖകളുടെയും സർക്കാർ രജിസ്ട്രേഷനുകളുടെയും പൂർണ്ണ പട്ടിക.',
    printBtn: 'പ്രിന്റ് ചെയ്യുക (A4)',
    downloadPdfBtn: 'A4 PDF ഡൗൺലോഡ്',
    listenBtn: 'പട്ടിക കേൾക്കുക',
    stopAudioBtn: 'ശബ്ദം നിർത്തുക',
    openChecklistBtn: 'പ്രിന്റ്-റെഡി ചെക്ക്‌ലിസ്റ്റ് തുറക്കുക',
    filters: { all: 'എല്ലാ രേഖകളും', mandatory: 'നിർബന്ധിതം മാത്രം', pendingMandatory: 'ബാക്കി നിർബന്ധിതം' },
    obligations: { mandatory: 'നിർബന്ധിതം', conditional: 'വ്യവസ്ഥകളോടെ', recommended: 'ശുപാർശ ചെയ്യുന്നത്' },
    statuses: { pending: 'ബാക്കി', submitted: 'സമർപ്പിച്ചു', approved: 'തയ്യാർ' },
    requiredToApplyPrefix: 'അപേക്ഷിക്കാൻ കരുതേണ്ടത്:',
    authorityPrefix: 'ഓഫീസ് / പോർട്ടൽ:',
    feePrefix: 'ഫീസും സമയവും:',
    whyPrefix: 'എന്തിനാണ്:',
    kpiIdentityLabel: 'നിർബന്ധിത തിരിച്ചറിയൽ രേഖകൾ',
    kpiRegLabel: 'നിർബന്ധിത രജിസ്ട്രേഷനുകൾ & NOC',
    kpiPendingLabel: 'ബാക്കിയുള്ള നിർബന്ധിത രേഖകൾ',
    kpiReadyLabel: 'ഫയലിൽ തയ്യാറായവ',
    outOfMandatorySuffix: 'ആകെ നിർബന്ധിതത്തിൽ',
    syncedScorePrefix: 'കംപ്ലയൻസ് സ്കോറുമായി ബന്ധിപ്പിച്ചത്',
    entityStructureLabel: 'സ്ഥാപനത്തിന്റെ രീതി:',
    searchPlaceholder: 'ആധാർ, ഉദ്യം, FSSAI തിരയുക...',
    noMatchesText: 'ഈ ഫിൽട്ടറിന് അനുയോജ്യമായ രേഖകളൊന്നുമില്ല.',
    showAllDocsBtn: 'എല്ലാ നിർബന്ധിതവും ഐച്ഛികവുമായ രേഖകൾ കാണിക്കുക',
    printSheetMasthead: 'ഉദ്യംസേതു ഇന്ത്യ · വ്യക്തിഗത കംപ്ലയൻസ് ഫയൽ കവർ ഷീറ്റ്',
    printSheetHeadingSuffix: 'രേഖകളുടെയും രജിസ്ട്രേഷന്റെയും പട്ടിക',
    printBannerTitle: 'ഉദ്യംസേതു ഇന്ത്യ — വ്യക്തിഗത കംപ്ലയൻസ് & രേഖാ പട്ടിക',
    refLabel: 'റഫറൻസ്',
    dateLabel: 'തീയതി',
    promoterCatLabel: 'സംരംഭകൻ & വിഭാഗം',
    stateDistZoneLabel: 'സംസ്ഥാനം / ജില്ല & മേഖല',
    sectorEntityLabel: 'വ്യവസായ മേഖല & രീതി',
    capexWcSalesLabel: 'മൂലധനം / WC / വിൽപ്പന ലക്ഷ്യം',
    singleWindowSpcbLabel: 'സംസ്ഥാന സിംഗിൾ-വിൻഡോ & മലിനീകരണ ബോർഡ്',
    gstDeterminationLabel: 'GST പരിധി നിർണ്ണയം',
    mandatorySuffix: 'നിർബന്ധിതം',
    readySuffix: 'തയ്യാർ',
    signOffPromoter: 'അപേക്ഷകന്റെ സ്വയം സാക്ഷ്യപ്പെടുത്തൽ',
    sigDateLabel: 'ഒപ്പും തീയതിയും:',
    signOffOfficer: 'DIC / ബാങ്ക് ക്രെഡിറ്റ് ഡെസ്ക് പരിശോധന',
    officerStampLabel: 'ഉദ്യോഗസ്ഥന്റെ പേര്, സീൽ, കുറിപ്പുകൾ:',
    footerNotePrefix: 'ഉദ്യംസേതു ഇന്ത്യ കംപ്ലയൻസ് ഓഡിറ്റർ വഴി തയ്യാറാക്കിയത്',
  },
  pa: {
    tabComplianceAudit: '01. ਅਨੁਪਾਲਣ ਆਡਿਟ ਤੇ ਸਟੇਟਸ ਮੈਪ',
    tabPrintChecklist: '02. ਪ੍ਰਿੰਟ-ਰੈਡੀ ਦਸਤਾਵੇਜ਼ ਚੈੱਕਲਿਸਟ',
    submoduleTagline: 'ਅਨੁਪਾਲਣ ਆਡੀਟਰ · ਉਪ-ਮਾਡਿਊਲ 02',
    submoduleTitle: 'ਨਿੱਜੀ ਪ੍ਰਿੰਟ-ਰੈਡੀ ਦਸਤਾਵੇਜ਼ ਚੈੱਕਲਿਸਟ (ਰਾਜ ਤੇ ਸੈਕਟਰ ਅਨੁਸਾਰ)',
    submoduleSubtitle: 'ਤੁਹਾਡੇ ਚੁਣੇ ਹੋਏ ਰਾਜ, ਕਾਰੋਬਾਰੀ ਕਿਸਮ ਅਤੇ ਸੈਕਟਰ ਮੁਤਾਬਕ ਲਾਜ਼ਮੀ ਪਛਾਣ ਪੱਤਰਾਂ ਤੇ ਸਰਕਾਰੀ ਰਜਿਸਟ੍ਰੇਸ਼ਨਾਂ ਦੀ ਪੂਰੀ ਸੂਚੀ।',
    printBtn: 'ਪ੍ਰਿੰਟ ਕਰੋ (A4)',
    downloadPdfBtn: 'A4 PDF ਡਾਊਨਲੋਡ',
    listenBtn: 'ਚੈੱਕਲਿਸਟ ਸੁਣੋ',
    stopAudioBtn: 'ਆਵਾਜ਼ ਰੋਕੋ',
    openChecklistBtn: 'ਪ੍ਰਿੰਟ-ਰੈਡੀ ਚੈੱਕਲਿਸਟ ਖੋਲ੍ਹੋ',
    filters: { all: 'ਸਾਰੇ ਕਾਗਜ਼ਾਤ', mandatory: 'ਸਿਰਫ਼ ਲਾਜ਼ਮੀ', pendingMandatory: 'ਬਾਕੀ ਲਾਜ਼ਮੀ' },
    obligations: { mandatory: 'ਲਾਜ਼ਮੀ', conditional: 'ਸ਼ਰਤ ਅਨੁਸਾਰ', recommended: 'ਸਿਫ਼ਾਰਸ਼ ਕੀਤੀ' },
    statuses: { pending: 'ਬਾਕੀ', submitted: 'ਜਮ੍ਹਾਂ', approved: 'ਤਿਆਰ' },
    requiredToApplyPrefix: 'ਅਰਜ਼ੀ ਲਈ ਨਾਲ ਲਓ:',
    authorityPrefix: 'ਦਫ਼ਤਰ / ਪੋਰਟਲ:',
    feePrefix: 'ਫੀਸ ਅਤੇ ਸਮਾਂ:',
    whyPrefix: 'ਕਿਉਂ ਜ਼ਰੂਰੀ:',
    kpiIdentityLabel: 'ਲਾਜ਼ਮੀ ਪਛਾਣ ਸਬੂਤ (KYC)',
    kpiRegLabel: 'ਲਾਜ਼ਮੀ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਤੇ NOC',
    kpiPendingLabel: 'ਬਾਕੀ ਲਾਜ਼ਮੀ',
    kpiReadyLabel: 'ਫਾਈਲ ਵਿੱਚ ਤਿਆਰ',
    outOfMandatorySuffix: 'ਕੁੱਲ ਲਾਜ਼ਮੀ ਵਿੱਚੋਂ',
    syncedScorePrefix: 'ਅਨੁਪਾਲਣ ਸਕੋਰ ਨਾਲ ਜੁੜਿਆ',
    entityStructureLabel: 'ਕਾਰੋਬਾਰ ਦਾ ਢਾਂਚਾ:',
    searchPlaceholder: 'ਆਧਾਰ, ਉਦਯਮ, FSSAI ਲੱਭੋ...',
    noMatchesText: 'ਤੁਹਾਡੇ ਫਿਲਟਰ ਨਾਲ ਕੋਈ ਦਸਤਾਵੇਜ਼ ਮੇਲ ਨਹੀਂ ਖਾਂਦਾ।',
    showAllDocsBtn: 'ਸਾਰੇ ਲਾਜ਼ਮੀ ਅਤੇ ਵਿਕਲਪਿਕ ਦਸਤਾਵੇਜ਼ ਦਿਖਾਓ',
    printSheetMasthead: 'ਉਦਯਮਸੇਤੂ ਇੰਡੀਆ · ਨਿੱਜੀ ਅਨੁਪਾਲਣ ਫਾਈਲ ਕਵਰ ਸ਼ੀਟ',
    printSheetHeadingSuffix: 'ਦਸਤਾਵੇਜ਼ ਤੇ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਚੈੱਕਲਿਸਟ',
    printBannerTitle: 'ਉਦਯਮਸੇਤੂ ਇੰਡੀਆ — ਨਿੱਜੀ ਅਨੁਪਾਲਣ ਤੇ ਦਸਤਾਵੇਜ਼ ਚੈੱਕਲਿਸਟ',
    refLabel: 'ਹਵਾਲਾ',
    dateLabel: 'ਮਿਤੀ',
    promoterCatLabel: 'ਪ੍ਰਮੋਟਰ ਤੇ ਸ਼੍ਰੇਣੀ',
    stateDistZoneLabel: 'ਰਾਜ / ਜ਼ਿਲ੍ਹਾ ਤੇ ਖੇਤਰ',
    sectorEntityLabel: 'ਸੈਕਟਰ ਤੇ ਸੰਸਥਾ ਕਿਸਮ',
    capexWcSalesLabel: 'ਪੂੰਜੀ / WC / ਵਿਕਰੀ ਯੋਜਨਾ',
    singleWindowSpcbLabel: 'ਰਾਜ ਸਿੰਗਲ-ਵਿੰਡੋ ਤੇ ਪ੍ਰਦੂਸ਼ਣ ਬੋਰਡ',
    gstDeterminationLabel: 'GST ਸੀਮਾ ਨਿਰਧਾਰਨ',
    mandatorySuffix: 'ਲਾਜ਼ਮੀ',
    readySuffix: 'ਤਿਆਰ',
    signOffPromoter: 'ਬਿਨੈਕਾਰ ਦੀ ਸਵੈ-ਤਸਦੀਕ',
    sigDateLabel: 'ਦਸਤਖ਼ਤ ਤੇ ਮਿਤੀ:',
    signOffOfficer: 'DIC / ਬੈਂਕ ਕ੍ਰੈਡਿਟ ਡੈਸਕ ਜਾਂਚ',
    officerStampLabel: 'ਅਧਿਕਾਰੀ ਦਾ ਨਾਮ, ਮੋਹਰ ਤੇ ਟਿੱਪਣੀ:',
    footerNotePrefix: 'ਉਦਯਮਸੇਤੂ ਇੰਡੀਆ ਅਨੁਪਾਲਣ ਆਡੀਟਰ ਰਾਹੀਂ ਤਿਆਰ',
  },
  or: {
    tabComplianceAudit: '୦୧. ଅନୁପାଳନ ଅଡିଟ୍ ଓ ସ୍ଥିତି ମାନଚିତ୍ର',
    tabPrintChecklist: '୦୨. ପ୍ରିଣ୍ଟ-ରେଡି କାଗଜପତ୍ର ତାଲିକା',
    submoduleTagline: 'ଅନୁପାଳନ ଅଡିଟର୍ · ଉପ-ମଡ୍ୟୁଲ୍ ୦୨',
    submoduleTitle: 'ବ୍ୟକ୍ତିଗତ ପ୍ରିଣ୍ଟ-ରେଡି କାଗଜପତ୍ର ତାଲିକା (ରାଜ୍ୟ ଓ କ୍ଷେତ୍ର ଅନୁସାରେ)',
    submoduleSubtitle: 'ଆପଣଙ୍କ ଚୟନିତ ରାଜ୍ୟ, ବ୍ୟବସାୟ ଶ୍ରେଣୀ ଓ କ୍ଷେତ୍ର ପାଇଁ ବାଧ୍ୟତାମୂଳକ ପରିଚୟପତ୍ର ଏବଂ ସରକାରୀ ପଞ୍ଜୀକରଣର ସମ୍ପୂର୍ଣ୍ଣ ତାଲିକା।',
    printBtn: 'ପ୍ରିଣ୍ଟ କରନ୍ତୁ (A4)',
    downloadPdfBtn: 'A4 PDF ଡାଉନଲୋଡ୍',
    listenBtn: 'ତାଲିକା ଶୁଣନ୍ତୁ',
    stopAudioBtn: 'ଆବାଜ୍ ବନ୍ଦ କରନ୍ତୁ',
    openChecklistBtn: 'ପ୍ରିଣ୍ଟ-ରେଡି ତାଲିକା ଖୋଲନ୍ତୁ',
    filters: { all: 'ସମସ୍ତ କାଗଜପତ୍ର', mandatory: 'କେବଳ ବାଧ୍ୟତାମୂଳକ', pendingMandatory: 'ବାକି ବାଧ୍ୟତାମୂଳକ' },
    obligations: { mandatory: 'ବାଧ୍ୟତାମୂଳକ', conditional: 'ସର୍ତ୍ତମୂଳକ', recommended: 'ପରାମର୍ଶିତ' },
    statuses: { pending: 'ବାକି', submitted: 'ଦାଖଲ ହୋଇଛି', approved: 'ପ୍ରସ୍ତୁତ' },
    requiredToApplyPrefix: 'ଆବେଦନ ପାଇଁ ସାଥିରେ ନିଅନ୍ତୁ:',
    authorityPrefix: 'କାର୍ଯ୍ୟାଳୟ / ପୋର୍ଟାଲ୍:',
    feePrefix: 'ଫି ଓ ସମୟ:',
    whyPrefix: 'କାହିଁକି ଆବଶ୍ୟକ:',
    kpiIdentityLabel: 'ବାଧ୍ୟତାମୂଳକ ପରିଚୟ ପ୍ରମାଣ',
    kpiRegLabel: 'ବାଧ୍ୟତାମୂଳକ ପଞ୍ଜୀକରଣ ଓ NOC',
    kpiPendingLabel: 'ବାକି ବାଧ୍ୟତାମୂଳକ',
    kpiReadyLabel: 'ଫାଇଲରେ ପ୍ରସ୍ତୁତ କାଗଜପତ୍ର',
    outOfMandatorySuffix: 'ମୋଟ ବାଧ୍ୟତାମୂଳକ ମଧ୍ୟରୁ',
    syncedScorePrefix: 'ଅନୁପାଳନ ସ୍କୋର ସହିତ ଯୋଡ଼ା',
    entityStructureLabel: 'ବ୍ୟବସାୟ ଗଠନ:',
    searchPlaceholder: 'ଆଧାର, ଉଦ୍ୟମ, FSSAI ଖୋଜନ୍ତୁ...',
    noMatchesText: 'ଆପଣଙ୍କ ଫିଲ୍ଟର ସହିତ କୌଣସି କାଗଜପତ୍ର ମେଳ ଖାଉନାହିଁ।',
    showAllDocsBtn: 'ସମସ୍ତ ବାଧ୍ୟତାମୂଳକ ଓ ବୈକଳ୍ପିକ କାଗଜ ଦେଖାନ୍ତୁ',
    printSheetMasthead: 'ଉଦ୍ୟମସେତୁ ଇଣ୍ଡିଆ · ବ୍ୟକ୍ତିଗତ ଅନୁପାଳନ ଫାଇଲ କଭର ସିଟ୍',
    printSheetHeadingSuffix: 'କାଗଜପତ୍ର ଓ ପଞ୍ଜୀକରଣ ତାଲିକା',
    printBannerTitle: 'ଉଦ୍ୟମସେତୁ ଇଣ୍ଡିଆ — ବ୍ୟକ୍ତିଗତ ଅନୁପାଳନ ଓ କାଗଜପତ୍ର ତାଲିକା',
    refLabel: 'ସନ୍ଦର୍ଭ',
    dateLabel: 'ତାରିଖ',
    promoterCatLabel: 'ପ୍ରୋମୋଟର୍ ଓ ବର୍ଗ',
    stateDistZoneLabel: 'ରାଜ୍ୟ / ଜିଲ୍ଲା ଓ ଅଞ୍ଚଳ',
    sectorEntityLabel: 'କ୍ଷେତ୍ର ଓ ସଂସ୍ଥା ପ୍ରକାର',
    capexWcSalesLabel: 'ପୁଞ୍ଜି / WC / ବିକ୍ରୟ ଯୋଜନା',
    singleWindowSpcbLabel: 'ରାଜ୍ୟ ସିଙ୍ଗଲ୍-ୱିଣ୍ଡୋ ଓ ପ୍ରଦୂଷଣ ବୋର୍ଡ',
    gstDeterminationLabel: 'GST ସୀମା ନିର୍ଦ୍ଧାରଣ',
    mandatorySuffix: 'ବାଧ୍ୟତାମୂଳକ',
    readySuffix: 'ପ୍ରସ୍ତୁତ',
    signOffPromoter: 'ଆବେଦନକାରୀଙ୍କ ସ୍ୱ-ଯାଞ୍ଚ',
    sigDateLabel: 'ସ୍ୱାକ୍ଷର ଓ ତାରିଖ:',
    signOffOfficer: 'DIC / ବ୍ୟାଙ୍କ କ୍ରେଡିଟ୍ ଡେସ୍କ ଯାଞ୍ଚ',
    officerStampLabel: 'ଅଧିକାରୀଙ୍କ ନାମ, ମୋହର ଓ ମନ୍ତବ୍ୟ:',
    footerNotePrefix: 'ଉଦ୍ୟମସେତୁ ଇಂಡିଆ ଅନୁପାଳନ ଅଡିଟର୍ ଦ୍ୱାରା ପ୍ରସ୍ତୁତ',
  },
};

export function getLocalizedChecklistSubmoduleCopy(language: LanguageCode): ChecklistSubmoduleCopy {
  const { effective } = resolveLanguageSupport(language);
  const code = (effective.code in SUBMODULE_COPY_BY_LANG
    ? effective.code
    : 'en') as CoreUiLanguageCode;
  return {
    isHi: code === 'hi',
    effectiveCode: code,
    ...SUBMODULE_COPY_BY_LANG[code],
  };
}

// Helper for concise construction of regional ChecklistDomainPacks across all 10 Indian languages
interface SimpleRegionalStrings {
  serviceOrTradeLabel: string;
  goodsMfgLabel: string;
  gstMandatoryText: string;
  gstRecommendedText: string;
  gstNoteTemplate: (state: string, mode: string, thr: number, sales: number, capex: number, statusText: string) => string;
  sec1: [string, string];
  sec2: [string, string];
  sec3: [string, string];
  sec4: [string, string];
  aadhaar: [string, string, string, string[], string];
  pan: [string, string, string, string, string[], string];
  bank: [string, string, string, string, string[], string];
  premises: {
    indTitle: string;
    indReason: string;
    ruralTitle: string;
    ruralReason: string;
    urbanTitle: string;
    urbanReason: string;
    authInd: string;
    authRural: string;
    authUrban: string;
    portalRuralUrban: string;
    docs: string[];
    fee: string;
  };
  elec: [string, string, string, string, string[], string];
  catReason: (cat: string, pct: number) => string;
  catFee: string;
  catPortalSuffix: string;
  cats: Record<string, [string, string, string[]]>;
  entities: {
    prop: [string, string, string, string, string[], string];
    partner: [string, string, string, string, string[], string];
    llp: [string, string, string, string, string[], string];
    company: [string, string, string, string, string[], string];
    coop: [string, string, string, string, string[], string];
  };
  udyam: [string, string, string, string, string[], string];
  stateDic: [string, string, string, string[]];
  shopAct: [string, string, string, string, string, string, string[], string];
  gstin: [string, string, string, string[], string];
  spcb: [string, string, string, string[], string];
  fssai: [string, string, string, string, string[], string];
  pmfme: [string, string, string, string[], string];
  factoryPower: [string, string, string, string[], string];
  textileZed: [string, string, string, string[], string];
  evBis: [string, string, string, string[], string];
  itEsdm: [string, string, string, string[], string];
  artisan: [string, string, string, string[], string];
  serviceGem: [string, string, string, string[], string];
  tradeWeights: [string, string, string, string[], string];
  machineryQuote: [string, string, string, string, string[], string];
  dprCibil: [string, string, string, string[], string];
  speechFn: (
    stateName: string,
    sector: MsmeSector,
    entityType: EntityType,
    total: number,
    mandatoryTotal: number,
    readyCount: number,
    pendingMandatoryCount: number,
    titles: string[]
  ) => string;
}

function buildPackFromStrings(s: SimpleRegionalStrings): ChecklistDomainPack {
  return {
    serviceOrTradeLabel: s.serviceOrTradeLabel,
    goodsMfgLabel: s.goodsMfgLabel,
    gstThresholdNote: ({ stateName, isServiceOrTrade, threshold, salesLakhs, capexLakhs, mandatoryByTurnover }) =>
      s.gstNoteTemplate(
        stateName,
        isServiceOrTrade ? s.serviceOrTradeLabel : s.goodsMfgLabel,
        threshold,
        salesLakhs,
        capexLakhs,
        mandatoryByTurnover ? s.gstMandatoryText : s.gstRecommendedText
      ),
    sections: {
      identity_kyc: { title: s.sec1[0], subtitle: (e, c, z) => `${s.sec1[1]}: ${e} · ${c} · ${z}` },
      business_registration: { title: s.sec2[0], subtitle: (st) => `${st} — ${s.sec2[1]}` },
      sector_permit: { title: s.sec3[0], subtitle: (sec, st) => `${sec} (${st}) — ${s.sec3[1]}` },
      credit_subsidy: { title: s.sec4[0], subtitle: (cap, wc) => `₹${cap}L Capex + ₹${wc}L WC — ${s.sec4[1]}` },
    },
    items: {
      aadhaar: {
        title: s.aadhaar[0],
        obligationReason: s.aadhaar[1],
        issuingAuthority: 'UIDAI',
        portalOrOffice: s.aadhaar[2],
        documentsRequiredToApply: s.aadhaar[3],
        feeAndTimeline: s.aadhaar[4],
      },
      panSingle: {
        title: s.pan[0],
        obligationReason: s.pan[2],
        issuingAuthority: 'Income Tax Dept (NSDL / UTIITSL)',
        portalOrOffice: s.pan[3],
        documentsRequiredToApply: s.pan[4],
        feeAndTimeline: s.pan[5],
      },
      panMulti: {
        title: s.pan[1],
        obligationReason: s.pan[2],
        issuingAuthority: 'Income Tax Dept (NSDL / UTIITSL)',
        portalOrOffice: s.pan[3],
        documentsRequiredToApply: s.pan[4],
        feeAndTimeline: s.pan[5],
      },
      bankNpCI: {
        title: s.bank[0],
        obligationReason: s.bank[1],
        issuingAuthority: s.bank[2],
        portalOrOffice: s.bank[3],
        documentsRequiredToApply: s.bank[4],
        feeAndTimeline: s.bank[5],
      },
      premisesIndustrial: (st) => ({
        title: `${st.industrialParkName} — ${s.premises.indTitle}`,
        obligationReason: `${s.premises.indReason} (${st.landShedRebatePercent}% + ${st.stampDutyExemptionPercent}%)`,
        issuingAuthority: st.nodalAgency,
        portalOrOffice: st.nodalPortal,
        documentsRequiredToApply: s.premises.docs,
        feeAndTimeline: `${s.premises.fee} (${st.stampDutyExemptionPercent}%)`,
      }),
      premisesRural: (st) => ({
        title: s.premises.ruralTitle,
        obligationReason: s.premises.ruralReason,
        issuingAuthority: s.premises.authRural,
        portalOrOffice: s.premises.portalRuralUrban,
        documentsRequiredToApply: s.premises.docs,
        feeAndTimeline: `${s.premises.fee} (${st.stampDutyExemptionPercent}%)`,
      }),
      premisesUrban: (st) => ({
        title: s.premises.urbanTitle,
        obligationReason: `${st.name} — ${s.premises.urbanReason}`,
        issuingAuthority: s.premises.authUrban,
        portalOrOffice: s.premises.portalRuralUrban,
        documentsRequiredToApply: s.premises.docs,
        feeAndTimeline: `${s.premises.fee} (${st.stampDutyExemptionPercent}%)`,
      }),
      electricity: (st, isPowerSector) => ({
        title: s.elec[0],
        obligationReason: isPowerSector ? `${s.elec[1]} (${st.name})` : `${s.elec[2]} (${st.name})`,
        issuingAuthority: `${st.name} DISCOM`,
        portalOrOffice: s.elec[3],
        documentsRequiredToApply: s.elec[4],
        feeAndTimeline: s.elec[5],
      }),
      categories: Object.fromEntries(
        Object.entries(s.cats).map(([k, v]) => [k, { title: v[0], authority: v[1], docs: v[2] }])
      ),
      categoryReason: s.catReason,
      categoryFeeTime: s.catFee,
      categoryPortalSuffix: s.catPortalSuffix,
      entityProp: {
        title: s.entities.prop[0],
        obligationReason: s.entities.prop[1],
        issuingAuthority: s.entities.prop[2],
        portalOrOffice: s.entities.prop[3],
        documentsRequiredToApply: s.entities.prop[4],
        feeAndTimeline: s.entities.prop[5],
      },
      entityPartnership: (st) => ({
        title: s.entities.partner[0],
        obligationReason: s.entities.partner[1],
        issuingAuthority: `${st} RoF / NSDL`,
        portalOrOffice: `${st} ${s.entities.partner[3]}`,
        documentsRequiredToApply: s.entities.partner[4],
        feeAndTimeline: s.entities.partner[5],
      }),
      entityLlp: {
        title: s.entities.llp[0],
        obligationReason: s.entities.llp[1],
        issuingAuthority: s.entities.llp[2],
        portalOrOffice: s.entities.llp[3],
        documentsRequiredToApply: s.entities.llp[4],
        feeAndTimeline: s.entities.llp[5],
      },
      entityCompany: (et) => ({
        title: `${et} — ${s.entities.company[0]}`,
        obligationReason: s.entities.company[1],
        issuingAuthority: s.entities.company[2],
        portalOrOffice: s.entities.company[3],
        documentsRequiredToApply: s.entities.company[4],
        feeAndTimeline: s.entities.company[5],
      }),
      entityCoop: (st) => ({
        title: s.entities.coop[0],
        obligationReason: s.entities.coop[1],
        issuingAuthority: s.entities.coop[2],
        portalOrOffice: `${st} — ${s.entities.coop[3]}`,
        documentsRequiredToApply: s.entities.coop[4],
        feeAndTimeline: s.entities.coop[5],
      }),
      udyam: (st) => ({
        title: s.udyam[0],
        obligationReason: `${st} — ${s.udyam[1]}`,
        issuingAuthority: s.udyam[2],
        portalOrOffice: s.udyam[3],
        documentsRequiredToApply: s.udyam[4],
        feeAndTimeline: s.udyam[5],
      }),
      stateDic: (st, dist) => ({
        title: `${st.name} — ${s.stateDic[0]} (${st.policyName})`,
        obligationReason: `${s.stateDic[1]} (${st.cisPercentGeneral}%–${st.cisPercentSpecial}%, ${st.interestSubsidyPercent}%)`,
        issuingAuthority: st.nodalAgency,
        portalOrOffice: `${st.nodalPortal} · DIC (${dist || st.name})`,
        documentsRequiredToApply: s.stateDic[3],
        feeAndTimeline: s.stateDic[2],
      }),
      shopActRural: (st) => ({
        title: `${st.name} — ${s.shopAct[0]}`,
        obligationReason: `${st.name} — ${s.shopAct[2]}`,
        issuingAuthority: s.shopAct[3],
        portalOrOffice: `${st.nodalPortal} / ${s.shopAct[5]}`,
        documentsRequiredToApply: s.shopAct[6],
        feeAndTimeline: s.shopAct[7],
      }),
      shopActUrban: (st) => ({
        title: `${st.name} — ${s.shopAct[1]}`,
        obligationReason: `${st.name} — ${s.shopAct[2]}`,
        issuingAuthority: `${st.name} — ${s.shopAct[4]}`,
        portalOrOffice: `${st.nodalPortal} / ${s.shopAct[5]}`,
        documentsRequiredToApply: s.shopAct[6],
        feeAndTimeline: s.shopAct[7],
      }),
      gstin: (reason) => ({
        title: s.gstin[0],
        obligationReason: reason,
        issuingAuthority: s.gstin[1],
        portalOrOffice: 'gst.gov.in',
        documentsRequiredToApply: s.gstin[3],
        feeAndTimeline: s.gstin[4],
      }),
      spcb: (spcbName, st, _sec, mandatory) => ({
        title: `${spcbName} — ${s.spcb[0]}`,
        obligationReason: mandatory ? `${st} (${spcbName}) — ${s.spcb[1]}` : s.spcb[2],
        issuingAuthority: spcbName,
        portalOrOffice: `OCMMS Portal`,
        documentsRequiredToApply: s.spcb[3],
        feeAndTimeline: s.spcb[4],
      }),
      fssai: (st, small) => ({
        title: small ? s.fssai[0] : s.fssai[1],
        obligationReason: s.fssai[2],
        issuingAuthority: `FSSAI (${st} FDA)`,
        portalOrOffice: 'foscos.fssai.gov.in',
        documentsRequiredToApply: s.fssai[4],
        feeAndTimeline: small ? s.fssai[5].split('|')[0].trim() : (s.fssai[5].split('|')[1]?.trim() || s.fssai[5]),
      }),
      pmfmeOdop: (st, dist) => ({
        title: s.pmfme[0],
        obligationReason: `${dist} — ${s.pmfme[1]}`,
        issuingAuthority: `${st} FDA / Legal Metrology`,
        portalOrOffice: 'pmfme.mofpi.gov.in',
        documentsRequiredToApply: s.pmfme[3],
        feeAndTimeline: s.pmfme[4],
      }),
      factoryPower: (st) => ({
        title: s.factoryPower[0],
        obligationReason: `${st} — ${s.factoryPower[1]}`,
        issuingAuthority: `${st} DISCOM & Labour`,
        portalOrOffice: s.factoryPower[2],
        documentsRequiredToApply: s.factoryPower[3],
        feeAndTimeline: s.factoryPower[4],
      }),
      textileZed: (spcb) => ({
        title: s.textileZed[0],
        obligationReason: s.textileZed[1],
        issuingAuthority: `${spcb} & QCI ZED`,
        portalOrOffice: 'zed.msme.gov.in',
        documentsRequiredToApply: s.textileZed[3],
        feeAndTimeline: s.textileZed[4],
      }),
      evBisEpr: {
        title: s.evBis[0],
        obligationReason: s.evBis[1],
        issuingAuthority: s.evBis[2],
        portalOrOffice: 'eprbattery.cpcb.gov.in & bis.gov.in',
        documentsRequiredToApply: s.evBis[3],
        feeAndTimeline: s.evBis[4],
      },
      itEsdm: {
        title: s.itEsdm[0],
        obligationReason: s.itEsdm[1],
        issuingAuthority: s.itEsdm[2],
        portalOrOffice: 'gem.gov.in & ipindia.gov.in',
        documentsRequiredToApply: s.itEsdm[3],
        feeAndTimeline: s.itEsdm[4],
      },
      artisanId: {
        title: s.artisan[0],
        obligationReason: s.artisan[1],
        issuingAuthority: s.artisan[2],
        portalOrOffice: 'pmvishwakarma.gov.in / CSC',
        documentsRequiredToApply: s.artisan[3],
        feeAndTimeline: s.artisan[4],
      },
      serviceGem: {
        title: s.serviceGem[0],
        obligationReason: s.serviceGem[1],
        issuingAuthority: s.serviceGem[2],
        portalOrOffice: 'gem.gov.in',
        documentsRequiredToApply: s.serviceGem[3],
        feeAndTimeline: s.serviceGem[4],
      },
      tradeWeights: (st) => ({
        title: s.tradeWeights[0],
        obligationReason: s.tradeWeights[1],
        issuingAuthority: `${st} Legal Metrology / FDA`,
        portalOrOffice: 'foscos.fssai.gov.in',
        documentsRequiredToApply: s.tradeWeights[3],
        feeAndTimeline: s.tradeWeights[4],
      }),
      machineryQuote: (capex) => ({
        title: `${s.machineryQuote[0]} (₹${capex}L)`,
        obligationReason: `${s.machineryQuote[1]} (₹${capex}L)`,
        issuingAuthority: s.machineryQuote[2],
        portalOrOffice: s.machineryQuote[3],
        documentsRequiredToApply: s.machineryQuote[4],
        feeAndTimeline: s.machineryQuote[5],
      }),
      dprCibil: {
        title: s.dprCibil[0],
        obligationReason: s.dprCibil[1],
        issuingAuthority: s.dprCibil[2],
        portalOrOffice: 'jansamarth.in',
        documentsRequiredToApply: s.dprCibil[3],
        feeAndTimeline: s.dprCibil[4],
      },
    },
    speechSummary: ({ report, sector, entityType, mandatoryTitles }) =>
      s.speechFn(
        report.stateName,
        sector,
        entityType,
        report.counts.total,
        report.counts.mandatoryTotal,
        report.counts.readyCount,
        report.counts.pendingMandatoryCount,
        mandatoryTitles
      ),
  };
}

const DOMAIN_PACKS: Record<Exclude<CoreUiLanguageCode, 'en'>, ChecklistDomainPack> = {
  hi: buildPackFromStrings({
    serviceOrTradeLabel: 'सेवा/ट्रेड',
    goodsMfgLabel: 'उत्पादन (Goods)',
    gstMandatoryText: 'GSTIN पंजीकरण कानूनन अनिवार्य है।',
    gstRecommendedText: 'बैंक सब्सिडी व SGST रिफंड क्लेम हेतु GSTIN अनुशंसित/आवश्यक है।',
    gstNoteTemplate: (st, mode, thr, sales, capex, statusText) =>
      `${st} में ${mode} सीमा ₹${thr} लाख/वर्ष है; आपकी बिक्री ₹${sales}L और मशीनरी ₹${capex}L होने से ${statusText}`,
    sec1: ['अनिवार्य पहचान व KYC कागज़ात', 'श्रेणी अनुसार तैयार'],
    sec2: ['अनिवार्य व्यापार व राज्य पंजीकरण', 'राज्य व केंद्रीय पोर्टल पंजीकरण'],
    sec3: ['सेक्टर लाइसेंस व प्रदूषण बोर्ड NOC', 'सेक्टर व राज्य नियम'],
    sec4: ['बैंक लोन व सब्सिडी फाइल कागज़ात', 'बैंक मूल्यांकन दस्तावेज़'],
    aadhaar: [
      'प्रमोटर आधार कार्ड (सक्रिय मोबाइल OTP सहित)',
      'Udyam, JanSamarth, PFMS सब्सिडी व e-KYC के लिए हर राज्य में अनिवार्य',
      'नज़दीकी आधार सेवा केंद्र / CSC / myAadhaar पोर्टल',
      ['मूल आधार संख्या', 'OTP के लिए जुड़ा मोबाइल नंबर'],
      'मुफ़्त (मोबाइल लिंक ₹50 · 2–5 दिन)',
    ],
    pan: [
      'प्रमोटर PAN कार्ड + 4 पासपोर्ट फोटो',
      'सभी साझेदारों/निदेशकों के PAN + 4 फोटो',
      'Udyam पंजीकरण, करंट बैंक खाता व CIBIL जांच के लिए अनिवार्य',
      'ऑनलाइन ई-PAN / CSC केंद्र',
      ['आधार कार्ड', 'जन्मतिथि प्रमाण', '4 रंगीन पासपोर्ट फोटो'],
      '₹107 सरकारी शुल्क (e-PAN 48 घंटे)',
    ],
    bank: [
      'NPCI-आधार लिंक्ड बैंक खाता, पासबुक व कैंसिल चेक',
      'PMEGP / राज्य सब्सिडी (DBT) व बैंक लोन वितरण हेतु NPCI खाता अनिवार्य',
      'आपकी नज़दीकी बैंक शाखा',
      'बैंक शाखा (NPCI DBT मैपिंग फॉर्म दें)',
      ['आधार + पैन कॉपी', '2 फोटो', 'Udyam प्रमाणपत्र'],
      '₹0 खाता · उसी दिन NPCI लिंक',
    ],
    premises: {
      indTitle: 'औद्योगिक पार्क आवंटन / लीज पत्र',
      indReason: 'औद्योगिक भूखंड व स्टाम्प ड्यूटी छूट का दावा करने हेतु अनिवार्य',
      ruralTitle: 'पंजीकृत भूमि/दुकान किरायानामा (5–7 वर्ष) + ग्रामीण क्षेत्र प्रमाणपत्र',
      ruralReason: 'गाँव में 25%–35% PMEGP सब्सिडी व ग्रामीण लाभ पाने हेतु अनिवार्य',
      urbanTitle: 'दुकान/कारखाने का पंजीकृत किरायानामा (मालिक NOC सहित) या रजिस्ट्री',
      urbanReason: 'शॉप एक्ट, GSTIN व Udyam के लिए व्यावसायिक पते का अनिवार्य प्रमाण',
      authInd: 'राज्य उद्योग विकास निगम',
      authRural: 'उप-पंजीयक / तहसीलदार / ग्राम पंचायत',
      authUrban: 'उप-पंजीयक / संपत्ति मालिक',
      portalRuralUrban: 'तहसील / उप-पंजीयक कार्यालय',
      docs: ['मालिकाना रजिस्ट्री या 5–7 साल का किराया समझौता', 'मालिक का आधार व बिजली बिल'],
      fee: 'स्टाम्प शुल्क (राज्य छूट लागू)',
    },
    elec: [
      'दुकान/कारखाने का ताज़ा बिजली बिल (या 3-फेज़ कनेक्शन आवेदन)',
      'बिजली टैरिफ सब्सिडी व SPCB मंजूरी के लिए व्यावसायिक बिजली प्रमाण अनिवार्य',
      'Udyam/GSTIN पते के सत्यापन में सहायक',
      'नज़दीकी बिजली उप-केंद्र / राज्य ऊर्जा पोर्टल',
      ['जगह का कागज़', 'मीटर/कस्टमर नंबर'],
      '₹0 (मौजूदा बिल) / 7–15 दिन नया लोड',
    ],
    catReason: (cat, pct) => `${cat} श्रेणी की अतिरिक्त सब्सिडी (+${pct}% राज्य टॉप-अप / PMEGP 25%–35%) के लिए अनिवार्य`,
    catFee: '₹0–₹30 ई-डिस्ट्रिक्ट शुल्क · 7–15 दिन',
    catPortalSuffix: 'ई-डिस्ट्रिक्ट / तहसील कार्यालय',
    cats: {
      SC: ['मान्य अनुसूचित जाति (SC) प्रमाणपत्र (बारकोडेड)', 'तहसीलदार / SDO / राजस्व विभाग', ['आधार कार्ड', 'राशन कार्ड', 'स्थानीय सत्यापन']],
      ST: ['मान्य अनुसूचित जनजाति (ST) प्रमाणपत्र', 'तहसीलदार / जनजाति कल्याण विभाग', ['आधार कार्ड', 'वंशावली / भूमि अभिलेख']],
      OBC: ['मान्य OBC / नॉन-क्रीमी लेयर प्रमाणपत्र', 'तहसीलदार / SDO / ई-डिस्ट्रिक्ट', ['आधार कार्ड', 'आय प्रमाणपत्र', 'स्व-घोषणा']],
      'Women-Owned (>=51%)': ['महिला स्वामित्व प्रमाण (≥51% हिस्सेदारी)', 'बैंक मैंडेट / CA प्रमाणपत्र', ['महिला प्रमोटर आधार व पैन', 'हिस्सेदारी डीड']],
      'Divyangjan (PwD)': ['UDID कार्ड / सरकारी दिव्यांग प्रमाणपत्र (≥40%)', 'मुख्य चिकित्सा अधिकारी (CMO)', ['आधार कार्ड', 'मेडिकल बोर्ड रिपोर्ट', 'फोटो']],
      'Ex-Servicemen': ['पूर्व सैनिक डिस्चार्ज बुक व जिला सैनिक बोर्ड आईडी', 'जिला सैनिक कल्याण बोर्ड', ['डिस्चार्ज बुक / PPO', 'आधार']],
      Minorities: ['अल्पसंख्यक समुदाय प्रमाणपत्र', 'तहसीलदार / अल्पसंख्यक कल्याण विभाग', ['आधार कार्ड', 'पता प्रमाण']],
      'SHG / FPO / Cooperative': ['SHG / FPO / सहकारी पंजीकरण व सदस्य आधार सूची', 'NABARD / NRLM / सहकारिता पंजीयक', ['नियमावली', 'सदस्य आधार/पैन', 'लोन प्रस्ताव']],
    },
    entities: {
      prop: ['एकल स्वामित्व घोषणा व फर्म की रबर मुहर', 'बैंक में फर्म का करंट अकाउंट खोलने हेतु उपयोगी', 'लेटरहेड पर स्व-हस्ताक्षरित', 'बैंक करंट अकाउंट डेस्क', ['आधार व पैन', 'Udyam या शॉप एक्ट'], '₹0 सरकारी फीस · उसी दिन'],
      partner: ['पंजीकृत पार्टनरशिप डीड व फर्म का अलग PAN कार्ड', 'पार्टनरशिप फर्म का खाता व CGTMSE लोन हेतु अनिवार्य', 'रजिस्ट्रार ऑफ फर्म्स', 'उप-पंजीयक / RoF कार्यालय', ['स्टाम्प पेपर पर डीड', 'लाभ अनुपात', 'ऋण अधिकार खंड'], 'राज्य स्टाम्प शुल्क + ₹1,000 · 7–14 दिन'],
      llp: ['MCA LLP निगमन प्रमाणपत्र (COI), फॉर्म 3 व DPIN', 'LLP बैंक खाता, Udyam व लोन के लिए अनिवार्य', 'कॉर्पोरेट कार्य मंत्रालय (MCA)', 'mca.gov.in', ['साझेदारों के आधार, पैन व DSC', 'पता NOC'], '₹500–₹2,000 MCA फीस · 5–10 दिन'],
      company: ['MCA COI, MOA, AOA, कंपनी PAN/TAN व बोर्ड प्रस्ताव', 'कंपनी के बैंक ऋण व स्टार्टअप मान्यता हेतु अनिवार्य', 'MCA / रजिस्ट्रार ऑफ कंपनीज़', 'mca.gov.in (SPICe+)', ['निदेशकों के आधार, पैन, DSC, DIN', 'बोर्ड प्रस्ताव'], 'SPICe+ (₹15L तक शून्य फीस) · 5–10 दिन'],
      coop: ['SHG / FPO / सहकारी पंजीकरण, नियमावली व समिति प्रस्ताव', 'समूह ऋण व PMFME/NABARD सब्सिडी हेतु अनिवार्य', 'सहकारी समितियां पंजीयक / SRLM', 'जिला सहकारिता कार्यालय', ['पंजीकृत उपनियम', 'सदस्य सूची', 'समिति प्रस्ताव'], '₹500–₹1,500 · 10–21 दिन'],
    },
    udyam: ['Udyam MSME पंजीकरण प्रमाणपत्र (100% मुफ़्त सरकारी पोर्टल)', 'हर सब्सिडी व बिना गारंटी बैंक लोन के लिए अनिवार्य पहचान', 'सूक्ष्म, लघु और मध्यम उद्यम मंत्रालय', 'udyamregistration.gov.in / CSC / DIC', ['आधार + मोबाइल OTP', 'पैन कार्ड', 'बैंक IFSC', 'NIC कोड'], '₹0 (पूरी तरह मुफ़्त) · तुरंत प्रमाणपत्र'],
    stateDic: ['राज्य सिंगल-विंडो / DIC पंजीकरण पावती', 'राज्य पूंजी व ब्याज सब्सिडी लॉक करने हेतु अनिवार्य', '₹0–₹1,000 पोर्टल फीस · 3–7 दिन', ['Udyam सर्टिफिकेट', 'जगह का कागज़', 'DPR सारांश']],
    shopAct: ['ग्राम पंचायत NOC / राज्य शॉप एक्ट पंजीकरण', 'शॉप एक्ट व नगर निगम ट्रेड लाइसेंस', '30 दिनों के भीतर स्थानीय व्यापार पंजीकरण अनिवार्य', 'ग्राम पंचायत / ब्लॉक कार्यालय', 'श्रम विभाग व नगर निगम', 'नगर पालिका / राज्य पोर्टल', ['आधार व पैन', 'दुकान कागज़', 'साइनबोर्ड फोटो'], '₹100–₹1,500 · 3–10 दिन'],
    gstin: ['GST पंजीकरण प्रमाणपत्र (GSTIN)', 'GSTN (राज्य वाणिज्य कर व CBIC)', 'gst.gov.in', ['आधार व पैन ई-साइन', 'किरायानामा + बिजली बिल', 'कैंसिल चेक'], '₹0 पोर्टल फीस · 3–7 कार्यदिवस'],
    spcb: ['प्रदूषण बोर्ड — स्थापना सहमति (CTE) / व्हाइट श्रेणी प्रमाण', 'फैक्ट्री व सब्सिडी मंजूरी से पहले अनिवार्य पर्यावरण सहमति', 'व्हाइट श्रेणी में केवल ऑनलाइन सूचना पर्याप्त', ['साइट नक्शा', 'मशीन व कचरा योजना', 'जगह कागज़ + Udyam'], '₹500–₹5,000 · 15–30 दिन'],
    fssai: ['FSSAI बेसिक फूड पंजीकरण (बिक्री ≤ ₹12L)', 'FSSAI राज्य फूड लाइसेंस (बिक्री > ₹12L)', 'खाद्य उत्पाद बेचने या PMFME सब्सिडी से पहले 100% अनिवार्य', 'foscos.fssai.gov.in', ['आधार व फोटो', 'रसोई/यूनिट नक्शा व पानी रिपोर्ट', 'खाद्य सूची'], '₹100/साल (7 दिन) | ₹2,000–₹5,000/साल (15–30 दिन)'],
    pmfme: ['ODOP उत्पाद सत्यापन व लीगल मेट्रोलॉजी (तौल-माप) पंजीकरण', '35% PMFME सब्सिडी व पैकेजिंग नियमों के लिए जरूरी', 'pmfme.mofpi.gov.in', ['लेबल डिज़ाइन (वजन व MRP)', 'कांटा मुहर रसीद'], '₹500–₹1,000 · 7–15 दिन'],
    factoryPower: ['फैक्ट्री सुरक्षा व 3-फेज़ बिजली लोड अनुमति', 'पावर सब्सिडी चालू करने से पहले अनिवार्य', 'राज्य श्रम व बिजली पोर्टल', ['मोटर kW सूची', 'मशीन सुरक्षा नक्शा', 'अग्निशमन यंत्र'], '₹500–₹3,000 · 15–21 दिन'],
    textileZed: ['डाइंग ETP व्यवस्था + मुफ़्त MSME ZED ब्रॉन्ज़ प्रमाणपत्र', 'रंगाई इकाई में ETP अनिवार्य; सिलाई इकाई को केवल व्हाइट NOC', 'zed.msme.gov.in', ['Udyam सर्टिफिकेट', 'मशीन बिल', 'यूनिट फोटो'], 'Micro के लिए ZED 100% मुफ़्त · 5–10 दिन'],
    evBis: ['AIS-156 / BIS परीक्षण मंजूरी व CPCB बैटरी EPR पंजीकरण', 'बैटरी/चार्जर सुरक्षा और पर्यावरण पंजीकरण अनिवार्य', 'BIS / ARAI व CPCB', ['बैटरी स्पेसिफिकेशन', 'लैब रिपोर्ट', 'GSTIN व Udyam'], 'BIS/EPR पोर्टल शुल्क · 20–45 दिन'],
    itEsdm: ['BIS पंजीकरण (हार्डवेयर) / GeM SaaS व IPR फाइलिंग', 'हार्डवेयर के लिए BIS अनिवार्य; सॉफ्टवेयर के लिए शॉप एक्ट व GeM', 'BIS / Startup India / GeM', ['Udyam + पैन', 'सेवा/उत्पाद सूची', 'कैंसिल चेक'], 'GeM ₹0 · Startup India ₹0 · 2–7 दिन'],
    artisan: ['पीएम विश्वकर्मा / पहचान कारीगर कार्ड', '5% ब्याज लोन व ₹15,000 टूलकिट सहायता हेतु अनिवार्य', 'MSME मंत्रालय', ['CSC पर आधार बायोमेट्रिक', 'बैंक पासबुक', 'कारीगरी विवरण'], '₹0 मुफ़्त पंजीकरण · 7–15 दिन'],
    serviceGem: ['GeM सेवा विक्रेता पंजीकरण व स्थानीय सुरक्षा अनुमति', 'बिना EMD के 25% सरकारी खरीद कोटे का लाभ', 'Government e-Marketplace (GeM)', ['Udyam नंबर', 'आधार/पैन', 'सेवा मूल्य सूची'], '₹0 पोर्टल फीस · तुरंत'],
    tradeWeights: ['लीगल मेट्रोलॉजी कांटा सत्यापन व खुदरा अनुमति', 'तौल कर सामान बेचने हेतु कांटा सत्यापन अनिवार्य', 'राज्य तौल-माप विभाग', ['कांटा खरीद बिल', 'शॉप एक्ट', 'दुकान कागज़'], '₹200–₹1,000 · 3–7 दिन'],
    machineryQuote: ['मशीन विक्रेता का पक्का GST कोटेशन (HSN कोड सहित)', 'टर्म लोन व सब्सिडी पास कराने के लिए अनिवार्य कोटेशन', 'GST पंजीकृत मशीन आपूर्तिकर्ता', 'फर्म के नाम पक्का हस्ताक्षरित कोटेशन', ['फर्म नाम व पता', 'मशीन मॉडल व वारंटी विवरण'], '₹0 · 1–3 दिन'],
    dprCibil: ['5-साल बैंकेबल DPR (DSCR व कैशफ्लो) + CGTMSE बिना गारंटी कवर नोट', 'JanSamarth / CGTMSE लोन व CIBIL (≥700) जांच के लिए अनिवार्य', 'बैंक / JanSamarth / CGTMSE ट्रस्ट', ['UdyamSetu मॉड्यूल 2 DPR प्रिंट', '6 माह बैंक स्टेटमेंट', 'RBI ₹10L नियम'], 'RSETI ट्रेनिंग मुफ़्त · 7–15 दिन'],
    speechFn: (st, sec, ent, _t, mand, ready, pend, titles) =>
      `${st} में ${sec} (${ent}) के लिए कुल ${mand} अनिवार्य कागज़ात और पंजीकरण जरूरी हैं। अभी ${ready} कागज़ तैयार हैं और ${pend} अनिवार्य कागज़ बाकी हैं। मुख्य अनिवार्य कागज़: ${titles.join(', ')}।`,
  }),

  bn: buildPackFromStrings({
    serviceOrTradeLabel: 'সার্ভিস/ট্রেড',
    goodsMfgLabel: 'উৎপাদন (Goods)',
    gstMandatoryText: 'টার্নওভার অনুযায়ী GSTIN নিবন্ধন আইনত বাধ্যতামূলক।',
    gstRecommendedText: 'ব্যাংক ভর্তুকি ও মেশিনে GST রিফান্ড পেতে GSTIN সুপারিশকৃত।',
    gstNoteTemplate: (st, mode, thr, sales, capex, statusText) =>
      `${st}-এ ${mode} ব্যবসার GST সীমা বার্ষিক ₹${thr} লক্ষ; আপনার বিক্রি ₹${sales}L ও মেশিন ₹${capex}L হওয়ায় ${statusText}`,
    sec1: ['বাধ্যতামূলক পরিচয় ও KYC নথিপত্র', 'শ্রেণি ও অঞ্চল অনুযায়ী'],
    sec2: ['বাধ্যতামূলক ব্যবসা ও রাজ্য নিবন্ধন', 'রাজ্য ও কেন্দ্রীয় পোর্টাল নিবন্ধন'],
    sec3: ['সেক্টর লাইসেন্স ও দূষণ পর্ষদ NOC', 'সেক্টর ভিত্তিক ছাড়পত্র'],
    sec4: ['ব্যাংক ঋণ ও ভর্তুকি আবেদনের ফাইল', 'ঋণ মূল্যায়নের নথি'],
    aadhaar: ['প্রোমোটারের আধার কার্ড (সক্রিয় মোবাইল OTP সহ)', 'উদ্যম, জনসমর্থ ও DBT ভর্তুকির জন্য প্রতিটি রাজ্যে বাধ্যতামূলক', 'নিকটবর্তী আধার কেন্দ্র / CSC / myAadhaar', ['আসল আধার নম্বর', 'OTP-এর জন্য যুক্ত মোবাইল'], 'বিনামূল্যে (মোবাইল লিঙ্ক ₹৫০ · ২–৫ দিন)'],
    pan: ['প্রোমোটার PAN কার্ড + ৪ কপি পাসপোর্ট ছবি', 'সকল অংশীদার/পরিচালকের PAN + ৪টি ছবি', 'উদ্যম নিবন্ধন, কারেন্ট অ্যাকাউন্ট ও CIBIL যাচাইয়ের জন্য বাধ্যতামূলক', 'ই-PAN পোর্টাল / CSC কেন্দ্র', ['আধার কার্ড', 'জন্মতারিখ প্রমাণ', '৪টি ছবি'], '₹১০৭ সরকারি ফি (৪৮ ঘণ্টায় ই-PAN)'],
    bank: ['NPCI-আধার যুক্ত ব্যাংক অ্যাকাউন্ট, পাসবুক ও ক্যানসেল চেক', 'ভর্তুকি (DBT) ও ঋণের টাকা সরাসরি পেতে NPCI লিঙ্ক বাধ্যতামূলক', 'নিকটবর্তী ব্যাংক শাখা', 'ব্যাংক শাখায় NPCI DBT ফর্ম দিন', ['আধার + প্যান কপি', '২ কপি ছবি', 'উদ্যম সার্টিফিকেট'], '₹০ অ্যাকাউন্ট · একই দিনে লিঙ্ক'],
    premises: {
      indTitle: 'শিল্প পার্ক বরাদ্দ বা লিজ পত্র', indReason: 'জমি ও স্ট্যাম্প ডিউটি ছাড় পাওয়ার জন্য বাধ্যতামূলক',
      ruralTitle: 'নিবন্ধিত দোকান/জমির চুক্তিপত্র (৫–৭ বছর) + গ্রামীণ শংসাপত্র', ruralReason: 'গ্রামীণ ২৫%–৩৫% PMEGP ভর্তুকি পাওয়ার জন্য বাধ্যতামূলক',
      urbanTitle: 'দোকান/কারখানার রেজিস্টার্ড ভাড়ার চুক্তি (মালিকের NOC সহ) বা দলিল', urbanReason: 'শপ অ্যাক্ট, GSTIN ও উদ্যমের জন্য ব্যবসায়িক ঠিকানার প্রমাণ',
      authInd: 'রাজ্য শিল্প উন্নয়ন নিগম', authRural: 'সাব-রেজিস্ট্রার / তহসিলদার / গ্রাম পঞ্চায়েত', authUrban: 'সাব-রেজিস্ট্রার / জমির মালিক',
      portalRuralUrban: 'তহসিল / সাব-রেজিস্ট্রার অফিস', docs: ['দলিল বা ৫–৭ বছরের ভাড়ার চুক্তি', 'মালিকের আধার ও বিদ্যুৎ বিল'], fee: 'স্ট্যাম্প ডিউটি (রাজ্য ছাড় প্রযোজ্য)',
    },
    elec: ['দোকান/কারখানার সাম্প্রতিক বিদ্যুৎ বিল (বা থ্রি-ফেজ আবেদন)', 'পাওয়ার ভর্তুকি ও SPCB ছাড়পত্রের জন্য বাধ্যতামূলক', 'ব্যবসায়িক ঠিকানা যাচাইয়ের জন্য সহায়ক', 'বিদ্যুৎ অফিস / অনলাইন পোর্টাল', ['জমির কাগজ', 'মিটার নম্বর'], '₹০ (পুরনো বিল) / ৭–১৫ দিন'],
    catReason: (cat, pct) => `${cat} শ্রেণির বাড়তি ভর্তুকি (+${pct}% রাজ্য টপ-আপ / PMEGP ২৫%–৩৫%) পাওয়ার জন্য বাধ্যতামূলক`,
    catFee: '₹০–₹৩০ ই-ডিস্ট্রিক্ট ফি · ৭–১৫ দিন',
    catPortalSuffix: 'ই-ডিস্ট্রিক্ট / ব্লক অফিস',
    cats: {
      SC: ['বৈধ তফসিলি জাতি (SC) শংসাপত্র', 'এসডিও / রাজস্ব দপ্তর', ['আধার কার্ড', 'রেশন কার্ড']],
      ST: ['বৈধ তফসিলি উপজাতি (ST) শংসাপত্র', 'এসডিও / আদিবাসী কল্যাণ দপ্তর', ['আধার কার্ড', 'বংশতালিকা']],
      OBC: ['বৈধ OBC (NCL) শংসাপত্র', 'এসডিও / ই-ডিস্ট্রিক্ট', ['আধার কার্ড', 'আয়ের প্রমাণ']],
      'Women-Owned (>=51%)': ['মহিলা মালিকানা শংসাপত্র (≥৫১% অংশীদারিত্ব)', 'ব্যাংক / CA সার্টিফিকেট', ['মহিলা প্রোমোটার আধার ও প্যান']],
      'Divyangjan (PwD)': ['UDID কার্ড / সরকারি প্রতিবন্ধী শংসাপত্র (≥৪০%)', 'মুখ্য স্বাস্থ্য আধিকারিক (CMO)', ['আধার', 'মেডিকেল রিপোর্ট']],
      'Ex-Servicemen': ['প্রাক্তন সৈনিক ডিসচার্জ বুক ও জেলা সৈনিক বোর্ড কার্ড', 'জেলা সৈনিক কল্যাণ বোর্ড', ['PPO / ডিসচার্জ বুক']],
      Minorities: ['সংখ্যালঘু শংসাপত্র', 'রাজ্য সংখ্যালঘু দপ্তর', ['আধার কার্ড', 'ঠিকানার প্রমাণ']],
      'SHG / FPO / Cooperative': ['SHG / FPO / সমবায় নিবন্ধন ও সদস্য তালিকা', 'NABARD / NRLM / সমবায় নিবন্ধক', ['উপবিধি', 'সদস্যদের আধার/প্যান']],
    },
    entities: {
      prop: ['সোল প্রোপ্রাইটরশিপ ঘোষণাপত্র ও ফার্মের সিল', 'ব্যবসায়িক কারেন্ট অ্যাকাউন্ট খোলার জন্য প্রমাণ', 'স্ব-স্বাক্ষরিত লেটারহেড', 'ব্যাংক কারেন্ট অ্যাকাউন্ট ডেস্ক', ['আধার ও প্যান', 'উদ্যম বা ট্রেড লাইসেন্স'], '₹০ · একই দিনে'],
      partner: ['নিবন্ধিত পার্টনারশিপ ডিড ও ফার্মের আলাদা PAN', 'পার্টনারশিপ কারেন্ট অ্যাকাউন্ট ও ঋণের জন্য বাধ্যতামূলক', 'রেজিস্ট্রার অব ফার্মস', 'রেজিস্ট্রার অফিস', ['স্ট্যাম্প পেপারে চুক্তি', 'লভ্যাংশ ভাগ'], 'স্ট্যাম্প ফি + ₹১,০০০ · ৭–১৪ দিন'],
      llp: ['MCA LLP ইনকর্পোরেশন (COI), ফর্ম ৩ ও DPIN', 'LLP ব্যাংক অ্যাকাউন্ট ও ঋণের জন্য বাধ্যতামূলক', 'কর্পোরেট বিষয়ক মন্ত্রক (MCA)', 'mca.gov.in', ['অংশীদারদের আধার, প্যান, DSC'], '₹৫০০–₹২,০০০ · ৫–১০ দিন'],
      company: ['MCA COI, MOA, AOA, কোম্পানির PAN/TAN ও বোর্ড রেজোলিউশন', 'কর্পোরেট ঋণ ও স্টার্টআপ স্বীকৃতির জন্য বাধ্যতামূলক', 'MCA / ROC', 'mca.gov.in (SPICe+)', ['পরিচালকদের আধার, প্যান, DIN, DSC'], 'SPICe+ (₹১৫L পর্যন্ত ₹০) · ৫–১০ দিন'],
      coop: ['SHG / FPO / সমবায় সার্টিফিকেট ও কমিটির প্রস্তাব', 'সম্মিলিত ঋণ ও ভর্তুকির জন্য বাধ্যতামূলক', 'সমবায় নিবন্ধক / SRLM', 'জেলা সমবায় দপ্তর', ['বাই-লজ', 'সদস্য তালিকা'], '₹৫০০–₹১,৫০০ · ১০–২১ দিন'],
    },
    udyam: ['উদ্যম MSME নিবন্ধন শংসাপত্র (১০০% বিনামূল্যে)', 'প্রতিটি সরকারি ভর্তুকি ও জামানত-মুক্ত ঋণের জন্য বাধ্যতামূলক পরিচয়', 'MSME মন্ত্রক, ভারত সরকার', 'udyamregistration.gov.in / CSC / DIC', ['আধার + মোবাইল OTP', 'প্যান কার্ড', 'ব্যাংক IFSC', 'NIC কোড'], '₹০ (বিনামূল্যে) · তাৎক্ষণিক'],
    stateDic: ['রাজ্য সিঙ্গল-উইন্ডো / DIC নথিভুক্তি রশিদ', 'রাজ্যের মূলধন ও সুদ ভর্তুকি নিশ্চিত করতে বাধ্যতামূলক', '₹০–₹১,০০০ পোর্টাল ফি · ৩–৭ দিন', ['উদ্যম সার্টিফিকেট', 'দোকানের কাগজ', 'DPR সারসংক্ষেপ']],
    shopAct: ['গ্রাম পঞ্চায়েত NOC / রাজ্য ট্রেড লাইসেন্স', 'শপ অ্যাক্ট ও পুরসভা ট্রেড লাইসেন্স', 'ব্যবসা শুরুর ৩০ দিনের মধ্যে স্থানীয় নিবন্ধন বাধ্যতামূলক', 'গ্রাম পঞ্চায়েত / ব্লক অফিস', 'শ্রম দপ্তর ও পুরসভা', 'পুরসভা / রাজ্য পোর্টাল', ['আধার ও প্যান', 'দোকানের কাগজ', 'সাইনবোর্ড ছবি'], '₹১০০–₹১,৫০০ · ৩–১০ দিন'],
    gstin: ['GST নিবন্ধন শংসাপত্র (GSTIN)', 'GSTN (বাণিজ্যিক কর দপ্তর)', 'gst.gov.in', ['আধার ও প্যান ই-সাইন', 'ভাড়ার চুক্তি ও বিদ্যুৎ বিল', 'ক্যানসেল চেক'], '₹০ পোর্টাল ফি · ৩–৭ দিন'],
    spcb: ['দূষণ পর্ষদ — স্থাপনার সম্মতি (CTE) / হোয়াইট ক্যাটাগরি', 'কারখানা চালু ও ভর্তুকি পাওয়ার আগে বাধ্যতামূলক ছাড়পত্র', 'হোয়াইট ক্যাটাগরির জন্য শুধুমাত্র অনলাইন তথ্য যথেষ্ট', ['জমির নকশা', 'মেশিন ও বর্জ্য পরিকল্পনা', 'উদ্যম'], '₹৫০০–₹৫,০০০ · ১৫–৩০ দিন'],
    fssai: ['FSSAI বেসিক ফুড নিবন্ধন (বিক্রি ≤ ₹১২L)', 'FSSAI রাজ্য ফুড লাইসেন্স (বিক্রি > ₹১২L)', 'খাদ্যপণ্য বিক্রি ও PMFME ভর্তুকির আগে ১০০% বাধ্যতামূলক', 'foscos.fssai.gov.in', ['আধার ও ছবি', 'ইউনিট নকশা ও জল পরীক্ষা', 'খাদ্য তালিকা'], '₹১০০/বছর (৭ দিন) | ₹২,০০০–₹৫,০০০/বছর (১৫–৩০ দিন)'],
    pmfme: ['ODOP পণ্য যাচাই ও লিগ্যাল মেট্রোলজি (ওজন) নিবন্ধন', '৩৫% PMFME ভর্তুকি ও প্যাকেজিংয়ের জন্য জরুরি', 'pmfme.mofpi.gov.in', ['ওজন ও MRP লেবেল', 'ওজন যন্ত্র রশিদ'], '₹৫০০–₹১,০০০ · ৭–১৫ দিন'],
    factoryPower: ['ফ্যাক্টরি নিরাপত্তা ও ৩-ফেজ বিদ্যুৎ সংযোগ অনুমোদন', 'পাওয়ার ভর্তুকি চালুর আগে বাধ্যতামূলক', 'রাজ্য শ্রম ও বিদ্যুৎ পোর্টাল', ['মোটর kW তালিকা', 'ফ্লোর প্ল্যান', 'অগ্নিনির্বাপণ ব্যবস্থা'], '₹৫০০–₹৩,০০০ · ১৫–২১ দিন'],
    textileZed: ['ডাইং ETP ব্যবস্থা + বিনামূল্যে MSME ZED ব্রোঞ্জ সার্টিফিকেট', 'রঙ করার কাজে ETP বাধ্যতামূলক; সেলাইয়ের জন্য হোয়াইট NOC', 'zed.msme.gov.in', ['উদ্যম সার্টিফিকেট', 'মেশিন বিল', 'ইউনিট ছবি'], 'Micro-র জন্য ZED ১০০% বিনামূল্যে · ৫–১০ দিন'],
    evBis: ['AIS-156 / BIS পরীক্ষা অনুমোদন ও CPCB ব্যাটারি EPR নিবন্ধন', 'বিক্রির আগে ব্যাটারি নিরাপত্তা ও পরিবেশ ছাড়পত্র বাধ্যতামূলক', 'BIS / ARAI ও CPCB', ['ব্যাটারি স্পেক', 'ল্যাব সার্টিফিকেট', 'GSTIN ও উদ্যম'], 'পোর্টাল ফি · ২০–৪৫ দিন'],
    itEsdm: ['BIS নিবন্ধন (হার্ডওয়্যার) / GeM SaaS ও IPR', 'ইলেকট্রনিক হার্ডওয়্যারের জন্য BIS বাধ্যতামূলক; সফটওয়্যারে GeM যথেষ্ট', 'BIS / Startup India / GeM', ['উদ্যম + প্যান', 'পরিষেবা তালিকা', 'ক্যানসেল চেক'], 'GeM ₹০ · ২–৭ দিন'],
    artisan: ['পিএম বিশ্বকর্মা / কারিগর কার্ড ও ক্লাস্টার শংসাপত্র', '৫% সুদে ঋণ ও ₹১৫,০০০ টুলকিটের জন্য বাধ্যতামূলক', 'MSME মন্ত্রক', ['CSC-তে আধার বায়োমেট্রিক', 'ব্যাংক পাসবুক'], '₹০ বিনামূল্যে · ৭–১৫ দিন'],
    serviceGem: ['GeM সার্ভিস সেলার অনবোর্ডিং ও স্থানীয় ছাড়পত্র', 'বিনা EMD-তে ২৫% সরকারি ক্রয় কোটার সুবিধা', 'Government e-Marketplace (GeM)', ['উদ্যম নম্বর', 'আধার/প্যান', 'সার্ভিস মূল্য তালিকা'], '₹০ পোর্টাল ফি · তাৎক্ষণিক'],
    tradeWeights: ['লিগ্যাল মেট্রোলজি দাঁড়িপাল্লা যাচাই ও খুচরো অনুমতি', 'ওজন করে পণ্য বিক্রির জন্য বাধ্যতামূলক', 'রাজ্য ওজন ও পরিমাপ দপ্তর', ['ওজন মেশিনের বিল', 'ট্রেড লাইসেন্স'], '₹২০০–₹১,০০০ · ৩–৭ দিন'],
    machineryQuote: ['বিক্রেতার পাকা GST প্রোফর্মা কোটেশন (HSN কোড সহ)', 'মেয়াদী ঋণ ও ভর্তুকি অনুমোদনের জন্য বাধ্যতামূলক', 'GST নিবন্ধিত যন্ত্রপাতি বিক্রেতা', 'সংস্থার নামে সিল-স্বাক্ষরিত কোটেশন', ['সংস্থার নাম ও ঠিকানা', 'মেশিন মডেল ও ওয়ারেন্টি'], '₹০ · ১–৩ দিন'],
    dprCibil: ['৫-বছরের ব্যাংকেবল DPR (DSCR ও ক্যাশফ্লো) + CGTMSE নোট', 'জনসমর্থ / CGTMSE জামানত-মুক্ত ঋণ ও CIBIL যাচাইয়ের জন্য বাধ্যতামূলক', 'ব্যাংক / জনসমর্থ / CGTMSE ট্রাস্ট', ['উদ্যমসেতু মডিউল ২ DPR', '৬ মাসের ব্যাংক স্টেটমেন্ট', 'RBI ₹১০L নিয়ম'], 'RSETI প্রশিক্ষণ বিনামূল্যে · ৭–১৫ দিন'],
    speechFn: (st, sec, ent, t, mand, ready, pend, titles) =>
      `${st}-এ ${sec} (${ent}) ব্যবসার জন্য মোট ${t}টি নথির মধ্যে ${mand}টি বাধ্যতামূলক। এখন ${ready}টি নথি প্রস্তুত এবং ${pend}টি বাধ্যতামূলক নথি বাকি আছে। প্রধান নথি: ${titles.join(', ')}।`,
  }),

  mr: buildPackFromStrings({
    serviceOrTradeLabel: 'सेवा/व्यापार',
    goodsMfgLabel: 'उत्पादन (Goods)',
    gstMandatoryText: 'उलाढालीनुसार GSTIN नोंदणी कायदेशीरदृष्ट्या अनिवार्य आहे.',
    gstRecommendedText: 'राज्य SGST परतावा व मशिनरी GST लाभासाठी GSTIN आवश्यक आहे.',
    gstNoteTemplate: (st, mode, thr, sales, capex, statusText) =>
      `${st} मध्ये ${mode} मर्यादा ₹${thr} लाख/वर्ष आहे; विक्री ₹${sales}L व मशिनरी ₹${capex}L असल्याने ${statusText}`,
    sec1: ['अनिवार्य ओळख व KYC कागदपत्रे', 'प्रवर्गानुसार तयार'],
    sec2: ['अनिवार्य व्यवसाय व राज्य नोंदणी', 'राज्य व केंद्रीय पोर्टल नोंदणी'],
    sec3: ['क्षेत्र परवाने व प्रदूषण मंडळ NOC', 'नियमावलीनुसार मंजुरी'],
    sec4: ['बँक कर्ज व अनुदान फायलीची कागदपत्रे', 'कर्ज मूल्यांकन दस्तऐवज'],
    aadhaar: ['प्रमोटर आधार कार्ड (सक्रिय मोबाईल OTP सह)', 'उद्यम, जनसमर्थ आणि DBT अनुदानासाठी प्रत्येक राज्यात अनिवार्य', 'आधार सेवा केंद्र / CSC / myAadhaar', ['मूळ आधार क्रमांक', 'OTP साठी जोडलेला मोबाईल'], 'मोफत (मोबाईल लिंक ₹५० · २–५ दिवस)'],
    pan: ['प्रमोटर PAN कार्ड + ४ पासपोर्ट फोटो', 'सर्व भागीदार/संचालकांचे PAN + ४ फोटो', 'उद्यम नोंदणी, करंट खाते व CIBIL तपासणीसाठी अनिवार्य', 'ई-PAN पोर्टल / CSC केंद्र', ['आधार कार्ड', 'जन्मतारीख पुरावा', '४ रंगीत फोटो'], '₹१०७ सरकारी शुल्क (४८ तासांत ई-PAN)'],
    bank: ['NPCI-आधार जोडलेले बँक खाते, पासबुक व कॅन्सल चेक', 'अनुदान (DBT) व कर्ज वितरणासाठी NPCI लिंक्ड खाते अनिवार्य', 'जवळची बँक शाखा', 'बँकेत NPCI DBT फॉर्म द्या', ['आधार व पॅन प्रत', '२ फोटो', 'उद्यम प्रमाणपत्र'], '₹० खाते · त्याच दिवशी NPCI लिंक'],
    premises: {
      indTitle: 'औद्योगिक वसाहत वाटप / भाडेपट्टा पत्र', indReason: 'जमीन व मुद्रांक शुल्क सवलतीसाठी अनिवार्य',
      ruralTitle: 'नोंदणीकृत जमीन/दुकान भाडेकरार (५–७ वर्षे) + ग्रामीण प्रमाणपत्र', ruralReason: 'ग्रामीण भागात २५%–३५% PMEGP अनुदानासाठी अनिवार्य',
      urbanTitle: 'नोंदणीकृत दुकान/कारखाना भाडेकरार (मालक NOC सह) किंवा खरेदीखत', urbanReason: 'शॉप अॅक्ट, GSTIN व उद्यमसाठी व्यावसायिक पत्त्याचा पुरावा',
      authInd: 'राज्य औद्योगिक विकास महामंडळ', authRural: 'दुय्यम निबंधक / तहसीलदार / ग्रामपंचायत', authUrban: 'दुय्यम निबंधक / मालमत्ता मालक',
      portalRuralUrban: 'तहसील / दुय्यम निबंधक कार्यालय', docs: ['मालकी पत्र किंवा ५–७ वर्षांचा करार', 'मालकाचे आधार व वीज बिल'], fee: 'मुद्रांक शुल्क (राज्य सवलत लागू)',
    },
    elec: ['दुकान/कारखान्याचे ताजे वीज बिल (किंवा ३-फेज अर्ज)', 'वीज दर सवलत व SPCB मंजुरीसाठी अनिवार्य', 'पत्ता पडताळणीसाठी उपयुक्त', 'वीज वितरण कार्यालय / पोर्टल', ['जागेचा पुरावा', 'ग्राहक क्रमांक'], '₹० (चालू बिल) / ७–१५ दिवस'],
    catReason: (cat, pct) => `${cat} प्रवर्गातील वाढीव अनुदानासाठी (+${pct}% राज्य टॉप-अप / PMEGP २५%–३५%) अनिवार्य`,
    catFee: '₹०–₹३० ई-डिस्ट्रिक्ट शुल्क · ७–१५ दिवस',
    catPortalSuffix: 'ई-डिस्ट्रिक्ट / तहसील कार्यालय',
    cats: {
      SC: ['वैध अनुसूचित जाती (SC) प्रमाणपत्र', 'तहसीलदार / उपविभागीय अधिकारी', ['आधार कार्ड', 'रेशन कार्ड']],
      ST: ['वैध अनुसूचित जमाती (ST) प्रमाणपत्र', 'तहसीलदार / आदिवासी विभाग', ['आधार कार्ड', 'वंशावळ']],
      OBC: ['वैध OBC / नॉन-क्रिमी लेयर प्रमाणपत्र', 'तहसीलदार / ई-डिस्ट्रिक्ट', ['आधार कार्ड', 'उत्पन्नाचा दाखला']],
      'Women-Owned (>=51%)': ['महिला मालकी हक्क पुरावा (≥५१% हिस्सा)', 'बँक / CA प्रमाणपत्र', ['महिला प्रमोटर आधार व पॅन']],
      'Divyangjan (PwD)': ['UDID कार्ड / शासकीय दिव्यांग प्रमाणपत्र (≥४०%)', 'जिल्हा शल्यचिकित्सक / CMO', ['आधार कार्ड', 'वैद्यकीय अहवाल']],
      'Ex-Servicemen': ['माजी सैनिक डिस्चार्ज बुक व जिल्हा सैनिक बोर्ड ओळखपत्र', 'जिल्हा सैनिक कल्याण मंडळ', ['PPO / डिस्चार्ज प्रमाणपत्र']],
      Minorities: ['अल्पसंख्याक समुदाय प्रमाणपत्र', 'तहसीलदार / अल्पसंख्याक विभाग', ['आधार कार्ड', 'पत्ता पुरावा']],
      'SHG / FPO / Cooperative': ['बचत गट / FPO / सहकारी नोंदणी व सदस्य यादी', 'नाबार्ड / सहकार निबंधक', ['नियमावली', 'सदस्यांचे आधार/पॅन']],
    },
    entities: {
      prop: ['सोल प्रोप्रायटरशिप घोषणापत्र व फर्मचा रबर स्टॅम्प', 'बँक करंट खाते उघडण्यासाठी उपयुक्त', 'लेटरहेडवर स्व-स्वाक्षरी', 'बँक करंट अकाउंट डेस्क', ['आधार व पॅन', 'उद्यम किंवा शॉप अॅक्ट'], '₹० · त्याच दिवशी'],
      partner: ['नोंदणीकृत भागीदारी करारनामा (Partnership Deed) व फर्मचे PAN', 'भागीदारी करंट खाते व CGTMSE कर्जासाठी अनिवार्य', 'रजिस्ट्रार ऑफ फर्म्स', 'दुय्यम निबंधक कार्यालय', ['स्टॅम्प पेपरवर करार', 'नफा वाटप'], 'मुद्रांक शुल्क + ₹१,००० · ७–१४ दिवस'],
      llp: ['MCA LLP निगमन प्रमाणपत्र (COI), फॉर्म ३ व DPIN', 'LLP बँक खाते व कर्जासाठी अनिवार्य', 'कॉर्पोरेट व्यवहार मंत्रालय (MCA)', 'mca.gov.in', ['भागीदारांचे आधार, पॅन, DSC'], '₹५००–₹२,००० · ५–१० दिवस'],
      company: ['MCA COI, MOA, AOA, कंपनी PAN/TAN व बोर्ड ठराव', 'कंपनी कर्ज व स्टार्टअप मान्यतेसाठी अनिवार्य', 'MCA / ROC', 'mca.gov.in (SPICe+)', ['संचालकांचे आधार, पॅन, DIN, DSC'], 'SPICe+ (₹१५L पर्यंत ₹०) · ५–१० दिवस'],
      coop: ['FPO / बचत गट / सहकारी नोंदणी व समिती ठराव', 'समूह कर्ज व अनुदानासाठी अनिवार्य', 'सहकार निबंधक / SRLM', 'जिल्हा सहकार कार्यालय', ['पोटनियम', 'सदस्य यादी'], '₹५००–₹१,५०० · १०–२१ दिवस'],
    },
    udyam: ['उद्यम MSME नोंदणी प्रमाणपत्र (१००% मोफत)', 'सर्व सरकारी अनुदान व तारण-मुक्त कर्जासाठी अनिवार्य ओळख', 'सूक्ष्म, लघु आणि मध्यम उद्योग मंत्रालय', 'udyamregistration.gov.in / CSC / DIC', ['आधार + मोबाईल OTP', 'पॅन कार्ड', 'बँक IFSC', 'NIC कोड'], '₹० (पूर्णपणे मोफत) · त्वरित'],
    stateDic: ['राज्य सिंगल-विंडो / DIC नोंदणी पावती', 'राज्याचे भांडवली व व्याज अनुदान मिळवण्यासाठी अनिवार्य', '₹०–₹१,००० · ३–७ दिवस', ['उद्यम प्रमाणपत्र', 'जागेचा पुरावा', 'DPR सारांश']],
    shopAct: ['ग्रामपंचायत NOC / राज्य शॉप अॅक्ट नोंदणी', 'शॉप अॅक्ट (गुमास्ता) व महापालिका व्यापार परवाना', 'व्यवसाय सुरू झाल्यापासून ३० दिवसांत नोंदणी अनिवार्य', 'ग्रामपंचायत / पंचायत समिती', 'कामगार विभाग व महानगरपालिका', 'महापालिका / राज्य पोर्टल', ['आधार व पॅन', 'दुकान करार', 'पाटीसह फोटो'], '₹१००–₹१,५०० · ३–१० दिवस'],
    gstin: ['GST नोंदणी प्रमाणपत्र (GSTIN)', 'GSTN (राज्य वस्तू व सेवा कर विभाग)', 'gst.gov.in', ['आधार व पॅन ई-साइन', 'भाडेकरार व वीज बिल', 'कॅन्सल चेक'], '₹० पोर्टल शुल्क · ३–७ दिवस'],
    spcb: ['प्रदूषण नियंत्रण मंडळ — स्थापनेची संमती (CTE) / व्हाइट श्रेणी', 'कारखाना सुरू करण्यापूर्वी आवश्यक पर्यावरण परवानगी', 'व्हाइट श्रेणीसाठी फक्त ऑनलाइन माहिती पुरेशी', ['जागेचा नकाशा', 'मशिन व कचरा नियोजन', 'उद्यम'], '₹५००–₹५,००० · १५–३० दिवस'],
    fssai: ['FSSAI बेसिक फूड नोंदणी (विक्री ≤ ₹१२L)', 'FSSAI राज्य फूड परवाना (विक्री > ₹१२L)', 'अन्नपदार्थ विक्री व PMFME अनुदानापूर्वी १००% अनिवार्य', 'foscos.fssai.gov.in', ['आधार व फोटो', 'युनिट नकाशा व पाणी तपासणी', 'खाद्यपदार्थ यादी'], '₹१००/वर्ष (७ दिवस) | ₹२,०००–₹५,०००/वर्ष (१५–३० दिवस)'],
    pmfme: ['ODOP उत्पादन पडताळणी व वजन-माप (Legal Metrology) नोंदणी', '३५% PMFME अनुदान व पॅकेजिंगसाठी आवश्यक', 'pmfme.mofpi.gov.in', ['वजन व MRP लेबल', 'वजनकाटा पावती'], '₹५००–₹१,००० · ७–१५ दिवस'],
    factoryPower: ['कारखाना सुरक्षा व ३-फेज वीज भार मंजुरी', 'वीज अनुदानापूर्वी अनिवार्य', 'राज्य कामगार व वीज पोर्टल', ['मोटर kW यादी', 'फ्लोअर प्लॅन', 'अग्निशमन यंत्र'], '₹५००–₹३,००० · १५–२१ दिवस'],
    textileZed: ['डाईंग ETP व्यवस्था + मोफत MSME ZED ब्राँझ प्रमाणपत्र', 'रंगकाम असल्यास ETP अनिवार्य; शिलाई युनिटसाठी व्हाइट NOC', 'zed.msme.gov.in', ['उद्यम प्रमाणपत्र', 'मशिन बिल', 'युनिट फोटो'], 'Micro साठी ZED १००% मोफत · ५–१० दिवस'],
    evBis: ['AIS-156 / BIS चाचणी मंजुरी व CPCB बॅटरी EPR नोंदणी', 'विक्रीपूर्वी बॅटरी सुरक्षा व पर्यावरण नोंदणी अनिवार्य', 'BIS / ARAI आणि CPCB', ['बॅटरी तपशील', 'लॅब अहवाल', 'GSTIN व उद्यम'], 'पोर्टल शुल्क · २०–४५ दिवस'],
    itEsdm: ['BIS नोंदणी (हार्डवेअर) / GeM SaaS व IPR', 'हार्डवेअरसाठी BIS अनिवार्य; सॉफ्टवेअरसाठी शॉप अॅक्ट व GeM', 'BIS / Startup India / GeM', ['उद्यम + पॅन', 'सेवा यादी', 'कॅन्सल चेक'], 'GeM ₹० · २–७ दिवस'],
    artisan: ['पीएम विश्वकर्मा / ओळख कारागीर कार्ड', '५% व्याज कर्ज व ₹१५,००० टूलकिटसाठी अनिवार्य', 'MSME मंत्रालय', ['CSC वर आधार बायोमेट्रिक', 'बँक पासबुक'], '₹० मोफत · ७–१५ दिवस'],
    serviceGem: ['GeM सेवा विक्रेता नोंदणी व स्थानिक परवाना', 'विना EMD २५% सरकारी खरेदी कोट्याचा लाभ', 'Government e-Marketplace (GeM)', ['उद्यम क्रमांक', 'आधार/पॅन', 'सेवा दरपत्रक'], '₹० पोर्टल शुल्क · तात्काळ'],
    tradeWeights: ['वजन-माप काटा पडताळणी व किरकोळ परवाना', 'वजन करून मालाच्या विक्रीसाठी काटा तपासणी अनिवार्य', 'राज्य वैधमापन शास्त्र विभाग', ['काटा खरेदी बिल', 'शॉप अॅक्ट'], '₹२००–₹१,००० · ३–७ दिवस'],
    machineryQuote: ['मशिन विक्रेत्याचे पक्के GST कोटेशन (HSN कोडसह)', 'मुदत कर्ज व अनुदान मंजुरीसाठी अनिवार्य', 'GST नोंदणीकृत मशिन पुरवठादार', 'संस्थेच्या नावाचे स्वाक्षरी केलेले कोटेशन', ['संस्थेचे नाव व पत्ता', 'मशिन मॉडेल व वॉरंटी'], '₹० · १–३ दिवस'],
    dprCibil: ['५-वर्षीय बँकेबल DPR (DSCR व कॅशफ्लो) + CGTMSE तारण-मुक्त नोट', 'जनसमर्थ / CGTMSE कर्ज व CIBIL (≥७००) साठी अनिवार्य', 'बँक / जनसमर्थ / CGTMSE ट्रस्ट', ['उद्यमसेतु मॉड्यूल २ DPR', '६ महिन्यांचे बँक स्टेटमेंट', 'RBI ₹१०L नियम'], 'RSETI प्रशिक्षण मोफत · ७–१५ दिवस'],
    speechFn: (st, sec, ent, t, mand, ready, pend, titles) =>
      `${st} मध्ये ${sec} (${ent}) व्यवसायासाठी एकूण ${t} पैकी ${mand} कागदपत्रे अनिवार्य आहेत. सध्या ${ready} कागदपत्रे तयार आहेत व ${pend} अनिवार्य कागदपत्रे बाकी आहेत. प्रमुख कागदपत्रे: ${titles.join(', ')}.`,
  }),

  te: buildPackFromStrings({
    serviceOrTradeLabel: 'సేవలు/వ్యాపారం',
    goodsMfgLabel: 'తయారీ (Goods)',
    gstMandatoryText: 'టర్నోవర్ ప్రకారం GSTIN రిజిస్ట్రేషన్ చట్టబద్ధంగా తప్పనిసరి.',
    gstRecommendedText: 'రాష్ట్ర SGST రీయింబర్స్‌మెంట్ & యంత్రాలపై GST ఇన్‌పుట్ కోసం GSTIN అవసరం.',
    gstNoteTemplate: (st, mode, thr, sales, capex, statusText) =>
      `${st} లో ${mode} GST పరిమితి ₹${thr} లక్షలు/సం. మీ అమ్మకాలు ₹${sales}L & పెట్టుబడి ₹${capex}L కావడంతో ${statusText}`,
    sec1: ['తప్పనిసరి గుర్తింపు & KYC పత్రాలు', 'వర్గం & జోన్ ప్రకారం'],
    sec2: ['తప్పనిసరి వ్యాపార & రాష్ట్ర రిజిస్ట్రేషన్లు', 'రాష్ట్ర & కేంద్ర పోర్టల్ నమోదు'],
    sec3: ['రంగ అనుమతులు & కాలుష్య బోర్డు NOC', 'రంగ నిబంధనలు'],
    sec4: ['బ్యాంక్ లోన్ & సబ్సిడీ ఫైల్ పత్రాలు', 'క్రెడిట్ అప్రైజల్ డాక్యుమెంట్లు'],
    aadhaar: ['ప్రమోటర్ ఆధార్ కార్డ్ (మొబైల్ OTP లింక్‌తో)', 'ఉద్యమ్, జనసమర్థ్ & PFMS సబ్సిడీ కోసం ప్రతి రాష్ట్రంలో తప్పనిసరి', 'సమీప ఆధార్ కేంద్రం / CSC / myAadhaar', ['ఆధార్ సంఖ్య', 'OTP కోసం మొబైల్ నంబర్'], 'ఉచితం (మొబైల్ లింక్ ₹50 · 2–5 రోజులు)'],
    pan: ['ప్రమోటర్ PAN కార్డ్ + 4 పాస్‌పోర్ట్ ఫోటోలు', 'భాగస్వాములు/డైరెక్టర్ల అందరి PAN + 4 ఫోటోలు', 'ఉద్యమ్, కరెంట్ ఖాతా & CIBIL తనిఖీకి తప్పనిసరి', 'e-PAN పోర్టల్ / CSC', ['ఆధార్ కార్డ్', 'పుట్టిన తేదీ రుజువు', '4 ఫోటోలు'], '₹107 ప్రభుత్వ ఫీజు (48 గంటల్లో e-PAN)'],
    bank: ['NPCI-ఆధార్ లింక్డ్ బ్యాంక్ ఖాతా, పాస్‌బుక్ & క్యాన్సిల్ చెక్', 'సబ్సిడీ (DBT) & లోన్ కోసం NPCI లింక్ తప్పనిసరి', 'సమీప బ్యాంక్ శాఖ', 'బ్యాంక్‌లో NPCI DBT ఫారమ్ ఇవ్వండి', ['ఆధార్ & పాన్ కాపీ', '2 ఫోటోలు', 'ఉద్యమ్ సర్టిఫికెట్'], '₹0 ఖాతా · అదే రోజు NPCI సీడింగ్'],
    premises: {
      indTitle: 'ఇండస్ట్రియల్ పార్క్ కేటాయింపు / లీజు పత్రం', indReason: 'భూమి & స్టాంప్ డ్యూటీ రాయితీ కోసం తప్పనిసరి',
      ruralTitle: 'రిజిస్టర్డ్ ల్యాండ్/షాప్ లీజు (5–7 సం.) + రూరల్ సర్టిఫికెట్', ruralReason: 'గ్రామీణ 25%–35% PMEGP సబ్సిడీ పొందడానికి తప్పనిసరి',
      urbanTitle: 'రిజిస్టర్డ్ అద్దె ఒప్పందం (యజమాని NOC తో) లేదా సేల్ డీడ్', urbanReason: 'షాప్ యాక్ట్, GSTIN & ఉద్యమ్ కోసం వ్యాపార చిరునామా రుజువు',
      authInd: 'రాష్ట్ర పారిశ్రామిక మౌలిక వసతుల సంస్థ', authRural: 'సబ్-రిజిస్ట్రార్ / తహసీల్దార్ / పంచాయతీ', authUrban: 'సబ్-రిజిస్ట్రార్ / యజమాని',
      portalRuralUrban: 'తహసీల్ / సబ్-రిజిస్ట్రార్ కార్యాలయం', docs: ['యజమాని హక్కు పత్రం లేదా 5–7 సం. లీజు', 'యజమాని ఆధార్ & కరెంట్ బిల్లు'], fee: 'స్టాంప్ డ్యూటీ (రాష్ట్ర మినహాయింపు వర్తిస్తుంది)',
    },
    elec: ['దుకాణం/ఫ్యాక్టరీ తాజా కరెంట్ బిల్లు (లేదా 3-ఫేజ్ దరఖాస్తు)', 'పవర్ సబ్సిడీ & SPCB అనుమతి కోసం తప్పనిసరి', 'చిరునామా ధృవీకరణకు సహాయపడుతుంది', 'విద్యుత్ కార్యాలయం / పోర్టల్', ['స్థల పత్రం', 'కన్స్యూమర్ నంబర్'], '₹0 (ప్రస్తుత బిల్లు) / 7–15 రోజులు'],
    catReason: (cat, pct) => `${cat} వర్గానికి అదనపు సబ్సిడీ (+${pct}% రాష్ట్ర టాప్-అప్ / PMEGP 25%–35%) కోసం తప్పనిసరి`,
    catFee: '₹0–₹30 మీ-సేవ ఫీజు · 7–15 రోజులు',
    catPortalSuffix: 'మీ-సేవ / తహసీల్దార్ కార్యాలయం',
    cats: {
      SC: ['చెల్లుబాటు అయ్యే SC కుల ధృవీకరణ పత్రం', 'తహసీల్దార్ / రెవెన్యూ శాఖ', ['ఆధార్ కార్డ్', 'రేషన్ కార్డ్']],
      ST: ['చెల్లుబాటు అయ్యే ST కుల ధృవీకరణ పత్రం', 'తహసీల్దార్ / గిరిజన సంక్షేమం', ['ఆధార్ కార్డ్', 'వారసత్వ ఆధారం']],
      OBC: ['చెల్లుబాటు అయ్యే OBC (నాన్-క్రీమీ లేయర్) సర్టిఫికెట్', 'తహసీల్దార్ / మీ-సేవ', ['ఆధార్ కార్డ్', 'ఆదాయ ధృవీకరణ']],
      'Women-Owned (>=51%)': ['మహిళా యాజమాన్య ధృవీకరణ (≥51% వాటా)', 'బ్యాంక్ / CA సర్టిఫికెట్', ['మహిళా ప్రమోటర్ ఆధార్ & పాన్']],
      'Divyangjan (PwD)': ['UDID కార్డ్ / ప్రభుత్వ దివ్యాంగ సర్టిఫికెట్ (≥40%)', 'CMO / వైద్య మండలి', ['ఆధార్', 'మెడికల్ రిపోర్ట్']],
      'Ex-Servicemen': ['మాజీ సైనికుల డిశ్చార్జ్ బుక్ & జిల్లా సైనిక్ బోర్డ్ ID', 'జిల్లా సైనిక్ సంక్షేమ బోర్డు', ['PPO / డిశ్చార్జ్ సర్టిఫికెట్']],
      Minorities: ['మైనారిటీ కమ్యూనిటీ సర్టిఫికెట్', 'తహసీల్దార్ / మైనారిటీ సంక్షేమం', ['ఆధార్', 'చిరునామా రుజువు']],
      'SHG / FPO / Cooperative': ['SHG / FPO / సహకార రిజిస్ట్రేషన్ & సభ్యుల జాబితా', 'NABARD / సహకార రిజిస్ట్రార్', ['బై-లాస్', 'సభ్యుల ఆధార్/పాన్']],
    },
    entities: {
      prop: ['సోల్ ప్రొప్రైటర్‌షిప్ డిక్లరేషన్ + రబ్బర్ స్టాంప్', 'బ్యాంక్ కరెంట్ ఖాతా తెరవడానికి ఉపయోగపడుతుంది', 'లెటర్‌హెడ్‌పై స్వీయ సంతకం', 'బ్యాంక్ కరెంట్ ఖాతా డెస్క్', ['ఆధార్ & పాన్', 'ఉద్యమ్ లేదా షాప్ యాక్ట్'], '₹0 · అదే రోజు'],
      partner: ['రిజిస్టర్డ్ పార్ట్‌నర్‌షిప్ డీడ్ & సంస్థ PAN కార్డ్', 'భాగస్వామ్య కరెంట్ ఖాతా & CGTMSE లోన్ కోసం తప్పనిసరి', 'రిజిస్ట్రార్ ఆఫ్ ఫర్మ్స్', 'సబ్-రిజిస్ట్రార్ కార్యాలయం', ['స్టాంప్ పేపర్ డీడ్', 'లాభాల వాటా'], 'స్టాంప్ డ్యూటీ + ₹1,000 · 7–14 రోజులు'],
      llp: ['MCA LLP ఇన్కార్పొరేషన్ (COI), ఫారమ్ 3 & DPIN', 'LLP బ్యాంక్ ఖాతా & లోన్ కోసం తప్పనిసరి', 'కార్పొరేట్ వ్యవహారాల మంత్రిత్వ శాఖ (MCA)', 'mca.gov.in', ['భాగస్వాముల ఆధార్, పాన్, DSC'], '₹500–₹2,000 · 5–10 రోజులు'],
      company: ['MCA COI, MOA, AOA, కంపెనీ PAN/TAN & బోర్డ్ తీర్మానం', 'కంపెనీ లోన్ & స్టార్టప్ గుర్తింపు కోసం తప్పనిసరి', 'MCA / ROC', 'mca.gov.in (SPICe+)', ['డైరెక్టర్ల ఆధార్, పాన్, DIN, DSC'], 'SPICe+ (₹15L వరకు ₹0) · 5–10 రోజులు'],
      coop: ['SHG / FPO / సహకార సర్టిఫికెట్ & కమిటీ తీర్మానం', 'సమూహ రుణాలు & సబ్సిడీ కోసం తప్పనిసరి', 'సహకార రిజిస్ట్రార్ / SERP', 'జిల్లా సహకార కార్యాలయం', ['బై-లాస్', 'సభ్యుల జాబితా'], '₹500–₹1,500 · 10–21 రోజులు'],
    },
    udyam: ['ఉద్యమ్ MSME రిజిస్ట్రేషన్ సర్టిఫికెట్ (100% ఉచితం)', 'అన్ని ప్రభుత్వ సబ్సిడీలు & హామీ లేని లోన్ల కోసం తప్పనిసరి', 'MSME మంత్రిత్వ శాఖ', 'udyamregistration.gov.in / CSC / DIC', ['ఆధార్ + OTP', 'పాన్ కార్డ్', 'బ్యాంక్ IFSC', 'NIC కోడ్'], '₹0 (ఉచితం) · తక్షణం'],
    stateDic: ['రాష్ట్ర సింగిల్-విండో / DIC రిజిస్ట్రేషన్ రసీదు', 'రాష్ట్ర పెట్టుబడి & వడ్డీ సబ్సిడీ పొందేందుకు తప్పనిసరి', '₹0–₹1,000 · 3–7 రోజులు', ['ఉద్యమ్ సర్టిఫికెట్', 'స్థల పత్రాలు', 'DPR సారాంశం']],
    shopAct: ['గ్రామ పంచాయతీ NOC / రాష్ట్ర షాప్స్ యాక్ట్ రిజిస్ట్రేషన్', 'షాప్స్ యాక్ట్ & మున్సిపల్ ట్రేడ్ లైసెన్స్', 'వ్యాపారం ప్రారంభమైన 30 రోజుల్లోగా నమోదు తప్పనిసరి', 'గ్రామ పంచాయతీ / బ్లాక్ ఆఫీస్', 'కార్మిక శాఖ & మున్సిపాలిటీ', 'మున్సిపల్ / రాష్ట్ర పోర్టల్', ['ఆధార్ & పాన్', 'అద్దె పత్రం', 'బోర్డు ఫోటో'], '₹100–₹1,500 · 3–10 రోజులు'],
    gstin: ['GST రిజిస్ట్రేషన్ సర్టిఫికెట్ (GSTIN)', 'GSTN (వాణిజ్య పన్నుల శాఖ)', 'gst.gov.in', ['ఆధార్ & పాన్ ఇ-సైన్', 'అద్దె ఒప్పందం & కరెంట్ బిల్లు', 'క్యాన్సిల్ చెక్'], '₹0 పోర్టల్ ఫీజు · 3–7 రోజులు'],
    spcb: ['కాలుష్య నియంత్రణ మండలి — స్థాపన అనుమతి (CTE) / వైట్ కేటగిరీ', 'ఫ్యాక్టరీ ప్రారంభం & సబ్సిడీ విడుదలకు ముందు తప్పనిసరి', 'వైట్ కేటగిరీ యూనిట్లకు ఆన్‌లైన్ సమాచారం సరిపోతుంది', ['సైట్ ప్లాన్', 'యంత్రాల జాబితా & వ్యర్థ ప్లాన్', 'ఉద్యమ్'], '₹500–₹5,000 · 15–30 రోజులు'],
    fssai: ['FSSAI బేసిక్ ఫుడ్ రిజిస్ట్రేషన్ (అమ్మకాలు ≤ ₹12L)', 'FSSAI రాష్ట్ర ఫుడ్ లైసెన్స్ (అమ్మకాలు > ₹12L)', 'ఆహార ఉత్పత్తుల అమ్మకం & PMFME సబ్సిడీకి 100% తప్పనిసరి', 'foscos.fssai.gov.in', ['ఆధార్ & ఫోటో', 'యూనిట్ ప్లాన్ & నీటి పరీక్ష', 'ఆహార జాబితా'], '₹100/సం. (7 రోజులు) | ₹2,000–₹5,000/సం. (15–30 రోజులు)'],
    pmfme: ['ODOP ఉత్పత్తి ధృవీకరణ & లీగల్ మెట్రాలజీ (తూనికలు) నమోదు', '35% PMFME సబ్సిడీ & ప్యాకేజింగ్ కోసం అవసరం', 'pmfme.mofpi.gov.in', ['బరువు & MRP లేబుల్', 'తూనిక యంత్రం రసీదు'], '₹500–₹1,000 · 7–15 రోజులు'],
    factoryPower: ['ఫ్యాక్టరీ భద్రత & 3-ఫేజ్ విద్యుత్ లోడ్ అనుమతి', 'పవర్ సబ్సిడీకి ముందు తప్పనిసరి', 'రాష్ట్ర కార్మిక & విద్యుత్ పోర్టల్', ['మోటార్ kW జాబితా', 'ఫ్లోర్ ప్లాన్', 'ఫైర్ సేఫ్టీ'], '₹500–₹3,000 · 15–21 రోజులు'],
    textileZed: ['డైయింగ్ ETP ఒప్పందం + ఉచిత MSME ZED బ్రాంజ్ సర్టిఫికెట్', 'డైయింగ్ ఉంటే ETP తప్పనిసరి; టైలరింగ్ కోసం వైట్ NOC', 'zed.msme.gov.in', ['ఉద్యమ్ సర్టిఫికెట్', 'మెషిన్ బిల్లులు', 'యూనిట్ ఫోటోలు'], 'Micro కు ZED 100% ఉచితం · 5–10 రోజులు'],
    evBis: ['AIS-156 / BIS టెస్ట్ అనుమతి & CPCB బ్యాటరీ EPR నమోదు', 'అమ్మకాలకు ముందు బ్యాటరీ భద్రత & EPR తప్పనిసరి', 'BIS / ARAI & CPCB', ['బ్యాటరీ స్పెక్స్', 'ల్యాబ్ రిపోర్ట్', 'GSTIN & ఉద్యమ్'], 'పోర్టల్ ఫీజు · 20–45 రోజులు'],
    itEsdm: ['BIS నమోదు (హార్డ్‌వేర్) / GeM SaaS & IPR', 'హార్డ్‌వేర్‌కు BIS తప్పనిసరి; సాఫ్ట్‌వేర్‌కు GeM & షాప్ యాక్ట్', 'BIS / Startup India / GeM', ['ఉద్యమ్ + పాన్', 'సేవల జాబితా', 'క్యాన్సిల్ చెక్'], 'GeM ₹0 · 2–7 రోజులు'],
    artisan: ['పీఎం విశ్వకర్మ / పెహచాన్ కళాకారుల కార్డ్', '5% వడ్డీ లోన్ & ₹15,000 టూల్‌కిట్ కోసం తప్పనిసరి', 'MSME మంత్రిత్వ శాఖ', ['CSC వద్ద ఆధార్ బయోమెట్రిక్', 'పాస్‌బుక్'], '₹0 ఉచితం · 7–15 రోజులు'],
    serviceGem: ['GeM సర్వీస్ సెల్లర్ నమోదు & స్థానిక అనుమతులు', 'EMD లేకుండా 25% ప్రభుత్వ కొనుగోలు కోటా', 'Government e-Marketplace (GeM)', ['ఉద్యమ్ నంబర్', 'ఆధార్/పాన్', 'ధరల జాబితా'], '₹0 పోర్టల్ ఫీజు · తక్షణం'],
    tradeWeights: ['లీగల్ మెట్రాలజీ కాటా తనిఖీ & రిటైల్ అనుమతి', 'కిరాణా/వస్తువులు తూకం వేసి విక్రయించడానికి తప్పనిసరి', 'రాష్ట్ర తూనికలు & కొలతల శాఖ', ['కాటా బిల్లు', 'షాప్ యాక్ట్'], '₹200–₹1,000 · 3–7 రోజులు'],
    machineryQuote: ['యంత్ర విక్రేత అసలు GST కొటేషన్ (HSN కోడ్‌తో)', 'టర్మ్ లోన్ & సబ్సిడీ మంజూరుకు తప్పనిసరి', 'GST రిజిస్టర్డ్ యంత్ర సరఫరాదారులు', 'సంస్థ పేరుపై స్టాంప్ వేసిన కొటేషన్', ['సంస్థ పేరు & చిరునామా', 'మెషిన్ మోడల్ & వారంటీ'], '₹0 · 1–3 రోజులు'],
    dprCibil: ['5-సంవత్సరాల బ్యాంకబుల్ DPR (DSCR) + CGTMSE నోట్', 'జనసమర్థ్ / CGTMSE హామీ-రహిత లోన్ & CIBIL కోసం తప్పనిసరి', 'బ్యాంక్ / జనసమర్థ్ / CGTMSE ట్రస్ట్', ['ఉద్యమ్‌సేతు మాడ్యూల్ 2 DPR', '6 నెలల బ్యాంక్ స్టేట్‌మెంట్', 'RBI ₹10L నియమం'], 'RSETI శిక్షణ ఉచితం · 7–15 రోజులు'],
    speechFn: (st, sec, ent, t, mand, ready, pend, titles) =>
      `${st} లో ${sec} (${ent}) కోసం మొత్తం ${t} పత్రాలలో ${mand} తప్పనిసరి. ప్రస్తుతం ${ready} సిద్ధంగా ఉన్నాయి మరియు ${pend} తప్పనిసరి పత్రాలు పెండింగ్‌లో ఉన్నాయి. ముఖ్యమైన పత్రాలు: ${titles.join(', ')}.`,
  }),

  ta: buildPackFromStrings({
    serviceOrTradeLabel: 'சேவை/வணிகம்',
    goodsMfgLabel: 'உற்பத்தி (Goods)',
    gstMandatoryText: 'விற்பனை வரம்பின்படி GSTIN பதிவு சட்டப்படி கட்டாயம்.',
    gstRecommendedText: 'மாநில SGST திரும்பப் பெறுதல் & இயந்திர GST சலுகைக்கு GSTIN தேவை.',
    gstNoteTemplate: (st, mode, thr, sales, capex, statusText) =>
      `${st} மாநிலத்தில் ${mode} வரம்பு ஆண்டுக்கு ₹${thr} லட்சம்; உங்கள் விற்பனை ₹${sales}L & முதலீடு ₹${capex}L என்பதால் ${statusText}`,
    sec1: ['கட்டாய அடையாள & KYC சான்றுகள்', 'பிரிவு மற்றும் பகுதி வாரியாக'],
    sec2: ['கட்டாய வணிக & மாநிலப் பதிவுகள்', 'மாநில & மத்திய இணையதள பதிவுகள்'],
    sec3: ['துறை உரிமங்கள் & மாசு வாரிய NOC', 'துறைசார் அனுமதிகள்'],
    sec4: ['வங்கிக் கடன் & மானியக் கோப்பு', 'கடன் மதிப்பீட்டு ஆவணங்கள்'],
    aadhaar: ['உரிமையாளர் ஆதார் அட்டை (மொபைல் OTP இணைப்புடன்)', 'உத்யம், ஜன்சமர்த் & DBT மானியத்திற்கு அனைத்து மாநிலங்களிலும் கட்டாயம்', 'அருகிலுள்ள ஆதார் மையம் / CSC / myAadhaar', ['அசல் ஆதார் எண்', 'OTP பெறும் மொபைல் எண்'], 'இலவசம் (மொபைல் இணைப்பு ₹50 · 2–5 நாட்கள்)'],
    pan: ['உரிமையாளர் PAN அட்டை + 4 பாஸ்போர்ட் புகைப்படங்கள்', 'அனைத்து பங்குதாரர்கள்/இயக்குநர்கள் PAN + 4 படங்கள்', 'உத்யம் பதிவு, நடப்புக் கணக்கு & CIBIL சோதனைக்கு கட்டாயம்', 'e-PAN தளம் / CSC', ['ஆதார் அட்டை', 'பிறந்த தேதி சான்று', '4 படங்கள்'], '₹107 அரசு கட்டணம் (48 மணி நேரத்தில் e-PAN)'],
    bank: ['NPCI-ஆதார் இணைக்கப்பட்ட வங்கிக் கணக்கு, பாஸ்புக் & ரத்து காசோலை', 'மானியம் (DBT) & கடன் பெற NPCI இணைப்பு கட்டாயம்', 'அருகிலுள்ள வங்கிக் கிளை', 'வங்கியில் NPCI DBT படிவம் சமர்ப்பிக்கவும்', ['ஆதார் + பான் நகல்', '2 படங்கள்', 'உத்யம் சான்றிதழ்'], '₹0 கணக்கு · அதே நாளில் NPCI இணைப்பு'],
    premises: {
      indTitle: 'தொழிற்பேட்டை ஒதுக்கீடு / குத்தகை கடிதம்', indReason: 'நிலம் & முத்திரைத்தாள் கட்டண சலுகைக்கு கட்டாயம்',
      ruralTitle: 'பதிவு செய்யப்பட்ட நிலம்/கடை குத்தகை (5–7 ஆண்டு) + கிராமப்புற சான்று', ruralReason: 'கிராமப்புற 25%–35% PMEGP மானியத்திற்கு கட்டாயம்',
      urbanTitle: 'பதிவு செய்யப்பட்ட கடை/தொழிற்சாலை வாடகை ஒப்பந்தம் (NOC உடன்) அல்லது பத்திரம்', urbanReason: 'கடை சட்டம், GSTIN & உத்யம் முகவரி சான்றுக்கு கட்டாயம்',
      authInd: 'மாநில தொழில் வளர்ச்சி கழகம்', authRural: 'சார்-பதிவாளர் / வட்டாட்சியர் / பஞ்சாயத்து', authUrban: 'சார்-பதிவாளர் / உரிமையாளர்',
      portalRuralUrban: 'தாலுகா / சார்-பதிவாளர் அலுவலகம்', docs: ['உரிமைப் பத்திரம் அல்லது 5–7 ஆண்டு ஒப்பந்தம்', 'உரிமையாளர் ஆதார் & மின் கட்டண ரசீது'], fee: 'முத்திரைக் கட்டணம் (மாநில சலுகை உண்டு)',
    },
    elec: ['கடை/தொழிற்சாலை சமீபத்திய மின் கட்டண ரசீது (அல்லது 3-ஃபேஸ் விண்ணப்பம்)', 'மின் கட்டண மானியம் & SPCB அனுமதிக்கு கட்டாயம்', 'முகவரி சரிபார்ப்புக்கு உதவுகிறது', 'மின்சார வாரிய அலுவலகம் / இணையதளம்', ['இட ஆவணம்', 'மின் இணைப்பு எண்'], '₹0 (நடப்பு பில்) / 7–15 நாட்கள்'],
    catReason: (cat, pct) => `${cat} பிரிவு கூடுதல் மானியம் (+${pct}% மாநில சலுகை / PMEGP 25%–35%) பெற கட்டாயம்`,
    catFee: '₹0–₹30 e-Sevai கட்டணம் · 7–15 நாட்கள்',
    catPortalSuffix: 'e-Sevai / தாலுகா அலுவலகம்',
    cats: {
      SC: ['செல்லுபடியாகும் SC சாதி சான்றிதழ்', 'வட்டாட்சியர் / வருவாய் துறை', ['ஆதார்', 'குடும்ப அட்டை']],
      ST: ['செல்லுபடியாகும் ST பழங்குடியினர் சான்றிதழ்', 'RDO / பழங்குடியினர் நலத்துறை', ['ஆதார்', 'குடும்ப ஆவணம்']],
      OBC: ['செல்லுபடியாகும் OBC / BC சான்றிதழ்', 'வட்டாட்சியர் / e-Sevai', ['ஆதார்', 'வருமான சான்று']],
      'Women-Owned (>=51%)': ['பெண் உரிமையாளர் சான்று (≥51% பங்கு)', 'வங்கி / CA சான்றிதழ்', ['பெண் உரிமையாளர் ஆதார் & பான்']],
      'Divyangjan (PwD)': ['UDID அட்டை / மாற்றுத்திறனாளி சான்று (≥40%)', 'மாவட்ட மருத்துவ அதிகாரி (CMO)', ['ஆதார்', 'மருத்துவ அறிக்கை']],
      'Ex-Servicemen': ['முன்னாள் ராணுவத்தினர் டிஸ்சார்ஜ் புத்தகம் & சைனிக் வாரிய ID', 'மாவட்ட சைனிக் நல வாரியம்', ['PPO / டிஸ்சார்ஜ் சான்று']],
      Minorities: ['சிறுபான்மையினர் சான்றிதழ்', 'வட்டாட்சியர் / சிறுபான்மை நலத்துறை', ['ஆதார்', 'முகவரி சான்று']],
      'SHG / FPO / Cooperative': ['SHG / FPO / கூட்டுறவு பதிவு & உறுப்பினர் பட்டியல்', 'NABARD / கூட்டுறவு பதிவாளர்', ['துணை விதிகள்', 'உறுப்பினர் ஆதார்/பான்']],
    },
    entities: {
      prop: ['தனிநபர் நிறுவன உறுதிமொழி & ரப்பர் ஸ்டாம்ப்', 'வங்கி நடப்புக் கணக்கு தொடங்க பயன்படும்', 'லெட்டர்ஹெட்டில் சுய கையொப்பம்', 'வங்கி நடப்புக் கணக்கு பிரிவு', ['ஆதார் & பான்', 'உத்யம் அல்லது கடை சட்டம்'], '₹0 · அதே நாள்'],
      partner: ['பதிவு செய்யப்பட்ட கூட்டாண்மை ஒப்பந்தம் & நிறுவன PAN', 'கூட்டாண்மை நடப்புக் கணக்கு & கடனுக்கு கட்டாயம்', 'நிறுவனப் பதிவாளர் (RoF)', 'சார்-பதிவாளர் அலுவலகம்', ['முத்திரைத்தாள் ஒப்பந்தம்', 'பங்கு விகிதம்'], 'முத்திரைக் கட்டணம் + ₹1,000 · 7–14 நாட்கள்'],
      llp: ['MCA LLP இணைப்பு சான்று (COI), படிவம் 3 & DPIN', 'LLP வங்கிக் கணக்கு & கடனுக்கு கட்டாயம்', 'MCA போர்டல்', 'mca.gov.in', ['பங்குதாரர்கள் ஆதார், பான், DSC'], '₹500–₹2,000 · 5–10 நாட்கள்'],
      company: ['MCA COI, MOA, AOA, கம்பெனி PAN/TAN & வாரியத் தீர்மானம்', 'கம்பெனி கடன் & Startup அங்கீகாரத்திற்கு கட்டாயம்', 'MCA / ROC', 'mca.gov.in (SPICe+)', ['இயக்குநர்கள் ஆதார், பான், DIN, DSC'], 'SPICe+ (₹15L வரை ₹0) · 5–10 நாட்கள்'],
      coop: ['SHG / FPO / கூட்டுறவு சான்று & குழு தீர்மானம்', 'குழுக் கடன் & மானியத்திற்கு கட்டாயம்', 'கூட்டுறவு பதிவாளர் / SRLM', 'மாவட்ட கூட்டுறவு அலுவலகம்', ['துணை விதிகள்', 'உறுப்பினர் பட்டியல்'], '₹500–₹1,500 · 10–21 நாட்கள்'],
    },
    udyam: ['உத்யம் MSME பதிவு சான்றிதழ் (100% இலவசம்)', 'அனைத்து அரசு மானியங்கள் & பிணையமில்லா கடனுக்கு கட்டாய அடையாளம்', 'MSME அமைச்சகம்', 'udyamregistration.gov.in / CSC / DIC', ['ஆதார் + OTP', 'பான் அட்டை', 'வங்கி IFSC', 'NIC குறியீடு'], '₹0 (இலவசம்) · உடனடி சான்று'],
    stateDic: ['மாநில ஒற்றைச் சாளரம் / DIC ஒப்புகைச் சீட்டு', 'மாநில முதலீட்டு & வட்டி மானியம் பெற கட்டாயம்', '₹0–₹1,000 · 3–7 நாட்கள்', ['உத்யம் சான்று', 'இட ஆவணம்', 'DPR சுருக்கம்']],
    shopAct: ['கிராம பஞ்சாயத்து NOC / கடை & நிறுவனப் பதிவு', 'கடை சட்டம் & மாநகராட்சி வர்த்தக உரிமம்', 'தொழில் தொடங்கிய 30 நாட்களுக்குள் உள்ளாட்சிப் பதிவு கட்டாயம்', 'கிராம பஞ்சாயத்து / வட்டார அலுவலகம்', 'தொழிலாளர் துறை & மாநகராட்சி', 'மாநகராட்சி / மாநில தளம்', ['ஆதார் & பான்', 'வாடகை ஒப்பந்தம்', 'பலகை புகைப்படம்'], '₹100–₹1,500 · 3–10 நாட்கள்'],
    gstin: ['GST பதிவு சான்றிதழ் (GSTIN)', 'GSTN (வணிக வரித்துறை)', 'gst.gov.in', ['ஆதார் & பான் இ-கையொப்பம்', 'வாடகை பத்திரம் & மின் பில்', 'ரத்து காசோலை'], '₹0 தளம் கட்டணம் · 3–7 நாட்கள்'],
    spcb: ['மாசுக் கட்டுப்பாட்டு வாரியம் — அமைப்பு ஒப்புதல் (CTE) / வெள்ளை பிரிவு', 'தொழிற்சாலை இயக்கம் & மானியத்திற்கு முன் கட்டாயம்', 'வெள்ளை பிரிவுக்கு ஆன்லைன் தகவல் மட்டும் போதும்', ['தள வரைபடம்', 'இயந்திர & கழிவு திட்டம்', 'உத்யம்'], '₹500–₹5,000 · 15–30 நாட்கள்'],
    fssai: ['FSSAI அடிப்படை உணவுப் பதிவு (விற்பனை ≤ ₹12L)', 'FSSAI மாநில உணவு உரிமம் (விற்பனை > ₹12L)', 'உணவு விற்பனை & PMFME மானியத்திற்கு முன் 100% கட்டாயம்', 'foscos.fssai.gov.in', ['ஆதார் & புகைப்படம்', 'அலகு வரைபடம் & நீர் சோதனை', 'உணவு பட்டியல்'], '₹100/ஆண்டு (7 நாட்கள்) | ₹2,000–₹5,000/ஆண்டு (15–30 நாட்கள்)'],
    pmfme: ['ODOP தயாரிப்பு சரிபார்ப்பு & எடை-அளவை (Legal Metrology) பதிவு', '35% PMFME மானியம் & பேக்கேஜிங்கிற்கு தேவை', 'pmfme.mofpi.gov.in', ['எடை & MRP லேபிள்', 'எடை இயந்திர ரசீது'], '₹500–₹1,000 · 7–15 நாட்கள்'],
    factoryPower: ['தொழிற்சாலை பாதுகாப்பு & 3-ஃபேஸ் மின் இணைப்பு அனுமதி', 'மின் மானியத்திற்கு முன் கட்டாயம்', 'மாநில தொழிலாளர் & மின்சார தளம்', ['மோட்டார் kW பட்டியல்', 'தள வரைபடம்', 'தீயணைப்பு வசதி'], '₹500–₹3,000 · 15–21 நாட்கள்'],
    textileZed: ['சாயமிடுதல் ETP ஏற்பாடு + இலவச MSME ZED வெண்கல சான்று', 'சாயமிடுதலுக்கு ETP கட்டாயம்; தையல் பிரிவுக்கு வெள்ளை NOC', 'zed.msme.gov.in', ['உத்யம் சான்று', 'இயந்திர பில்', 'அலகு புகைப்படம்'], 'Micro-க்கு ZED 100% இலவசம் · 5–10 நாட்கள்'],
    evBis: ['AIS-156 / BIS சோதனை ஒப்புதல் & CPCB பேட்டரி EPR பதிவு', 'விற்பனைக்கு முன் பேட்டரி பாதுகாப்பு & EPR கட்டாயம்', 'BIS / ARAI & CPCB', ['பேட்டரி விவரம்', 'ஆய்வக அறிக்கை', 'GSTIN & உத்யம்'], 'இணையதள கட்டணம் · 20–45 நாட்கள்'],
    itEsdm: ['BIS பதிவு (ஹார்டுவேர்) / GeM SaaS & IPR', 'ஹார்டுவேருக்கு BIS கட்டாயம்; மென்பொருளுக்கு GeM போதும்', 'BIS / Startup India / GeM', ['உத்யம் + பான்', 'சேவை பட்டியல்', 'ரத்து காசோலை'], 'GeM ₹0 · 2–7 நாட்கள்'],
    artisan: ['பிஎம் விஸ்வகர்மா / கைவினைஞர் அடையாள அட்டை', '5% வட்டிக் கடன் & ₹15,000 கருவித்தொகுப்புக்கு கட்டாயம்', 'MSME அமைச்சகம்', ['CSC-ல் ஆதார் பயோமெட்ரிக்', 'பாஸ்புக்'], '₹0 இலவசம் · 7–15 நாட்கள்'],
    serviceGem: ['GeM சேவை விற்பனையாளர் பதிவு & உள்ளூர் அனுமதி', 'EMD இன்றி 25% அரசு கொள்முதல் ஒதுக்கீடு', 'Government e-Marketplace (GeM)', ['உத்யம் எண்', 'ஆதார்/பான்', 'சேவை கட்டண பட்டியல்'], '₹0 · உடனடி'],
    tradeWeights: ['சட்ட அளவியல் தராசு சரிபார்ப்பு & சில்லறை உரிமம்', 'எடைபோட்டு பொருள் விற்க தராசு முத்திரை கட்டாயம்', 'மாநில அளவியல் துறை', ['தராசு பில்', 'கடை சட்டம்'], '₹200–₹1,000 · 3–7 நாட்கள்'],
    machineryQuote: ['இயந்திர விற்பனையாளரின் அசல் GST கொட்டேஷன் (HSN உடன்)', 'கடன் & மானிய ஒப்புதலுக்கு கட்டாயம்', 'GST பதிவு பெற்ற இயந்திர விற்பனையாளர்', 'நிறுவனப் பெயரில் முத்திரையிடப்பட்ட கொட்டேஷன்', ['நிறுவனப் பெயர் & முகவரி', 'இயந்திர மாடல் & உத்தரவாதம்'], '₹0 · 1–3 நாட்கள்'],
    dprCibil: ['5-ஆண்டு வங்கித் திட்ட அறிக்கை (DPR) + CGTMSE பிணையமில்லா குறிப்பு', 'ஜன்சமர்த் / CGTMSE கடன் & CIBIL சோதனைக்கு கட்டாயம்', 'வங்கி / ஜன்சமர்த் / CGTMSE அறக்கட்டளை', ['உத்யம்சேது பகுதி 2 DPR', '6 மாத வங்கி அறிக்கை', 'RBI ₹10L விதி'], 'RSETI பயிற்சி இலவசம் · 7–15 நாட்கள்'],
    speechFn: (st, sec, ent, t, mand, ready, pend, titles) =>
      `${st} மாநிலத்தில் ${sec} (${ent}) நிறுவனத்திற்கு மொத்த ${t} ஆவணங்களில் ${mand} கட்டாயமாகும். தற்போது ${ready} தயாராக உள்ளன மற்றும் ${pend} கட்டாய ஆவணங்கள் நிலுவையில் உள்ளன. முக்கிய ஆவணங்கள்: ${titles.join(', ')}.`,
  }),

  gu: buildPackFromStrings({
    serviceOrTradeLabel: 'સેવા/વેપાર',
    goodsMfgLabel: 'ઉત્પાદન (Goods)',
    gstMandatoryText: 'ટર્નઓવર મુજબ GSTIN નોંધણી કાયદેસર ફરજિયાત છે.',
    gstRecommendedText: 'રાજ્ય SGST રિફંડ અને મશીનરી GST ક્રેડિટ માટે GSTIN જરૂરી છે.',
    gstNoteTemplate: (st, mode, thr, sales, capex, statusText) =>
      `${st} માં ${mode} મર્યાદા ₹${thr} લાખ/વર્ષ છે; વેચાણ ₹${sales}L અને રોકાણ ₹${capex}L હોવાથી ${statusText}`,
    sec1: ['ફરજિયાત ઓળખ અને KYC પુરાવા', 'વર્ગ મુજબ તૈયાર'],
    sec2: ['ફરજિયાત વ્યવસાય અને રાજ્ય નોંધણી', 'રાજ્ય અને કેન્દ્ર પોર્ટલ નોંધણી'],
    sec3: ['સેક્ટર પરવાના અને પ્રદૂષણ બોર્ડ NOC', 'વિભાગીય મંજૂરી'],
    sec4: ['બેંક લોન અને સબસિડી ફાઇલ દસ્તાવેજો', 'ધિરાણ મૂલ્યાંકન દસ્તાવેજો'],
    aadhaar: ['પ્રમોટર આધાર કાર્ડ (ચાલુ મોબાઇલ OTP સાથે)', 'ઉદ્યમ, જનસમર્થ અને DBT સબસિડી માટે દરેક રાજ્યમાં ફરજિયાત', 'આધાર સેવા કેન્દ્ર / CSC / myAadhaar', ['મૂળ આધાર નંબર', 'OTP માટે લિંક મોબાઇલ'], 'મફત (મોબાઇલ લિંક ₹૫૦ · ૨–૫ દિવસ)'],
    pan: ['પ્રમોટર PAN કાર્ડ + ૪ પાસપોર્ટ ફોટા', 'તમામ ભાગીદારો/ડિરેક્ટરોના PAN + ૪ ફોટા', 'ઉદ્યમ, કરન્ટ ખાતું અને CIBIL ચકાસણી માટે ફરજિયાત', 'ઈ-PAN / CSC કેન્દ્ર', ['આધાર કાર્ડ', 'જન્મ તારીખ પુરાવો', '૪ ફોટા'], '₹૧૦૭ સરકારી ફી (૪૮ કલાકમાં ઈ-PAN)'],
    bank: ['NPCI-આધાર લિંક્ડ બેંક ખાતું, પાસબુક અને કેન્સલ ચેક', 'સબસિડી (DBT) અને લોન જમા થવા માટે NPCI લિંક ફરજિયાત', 'નજીકની બેંક શાખા', 'બેંકમાં NPCI DBT ફોર્મ આપો', ['આધાર + પાન કોપી', '૨ ફોટા', 'ઉદ્યમ સર્ટિફિકેટ'], '₹૦ ખાતું · તે જ દિવસે લિંક'],
    premises: {
      indTitle: 'ઇન્ડસ્ટ્રિયલ પાર્ક ફાળવણી / ભાડાપટ્ટા પત્ર', indReason: 'જમીન અને સ્ટેમ્પ ડ્યુટી માફી મેળવવા ફરજિયાત',
      ruralTitle: 'નોંધાયેલ જમીન/દુકાન ભાડાકરાર (૫–૭ વર્ષ) + ગ્રામીણ પ્રમાણપત્ર', ruralReason: 'ગ્રામીણ ૨૫%–૩૫% PMEGP સબસિડી માટે ફરજિયાત',
      urbanTitle: 'નોંધાયેલ દુકાન/ફેક્ટરી ભાડાકરાર (માલિક NOC સાથે) અથવા દસ્તાવેજ', urbanReason: 'શોપ એક્ટ, GSTIN અને ઉદ્યમ માટે સરનામાનો પુરાવો',
      authInd: 'રાજ્ય ઔદ્યોગિક વિકાસ નિગમ', authRural: 'સબ-રજિસ્ટ્રાર / મામલતદાર / ગ્રામ પંચાયત', authUrban: 'સબ-રજિસ્ટ્રાર / મકાન માલિક',
      portalRuralUrban: 'તાલુકા / સબ-રજિસ્ટ્રાર કચેરી', docs: ['માલિકી દસ્તાવેજ અથવા ૫–૭ વર્ષનો કરાર', 'માલિકનું આધાર અને વીજ બિલ'], fee: 'સ્ટેમ્પ ડ્યુટી (રાજ્ય માફી લાગુ)',
    },
    elec: ['દુકાન/ફેક્ટરીનું તાજું વીજ બિલ (અથવા ૩-ફેઝ અરજી)', 'પાવર સબસિડી અને SPCB મંજૂરી માટે ફરજિયાત', 'સરનામાની ચકાસણી માટે મદદરૂપ', 'વીજ કચેરી / પોર્ટલ', ['જગ્યાનો પુરાવો', 'ગ્રાહક નંબર'], '₹૦ (હાલનું બિલ) / ૭–૧૫ દિવસ'],
    catReason: (cat, pct) => `${cat} વર્ગની વધારાની સબસિડી (+${pct}% રાજ્ય ટોપ-અપ / PMEGP ૨૫%–૩૫%) માટે ફરજિયાત`,
    catFee: '₹૦–₹૩૦ ઈ-ધરા/ડિજિટલ ગુજરાત ફી · ૭–૧૫ દિવસ',
    catPortalSuffix: 'તાલુકા / ડિજિટલ સેવા પોર્ટલ',
    cats: {
      SC: ['માન્ય અનુસૂચિત જાતિ (SC) પ્રમાણપત્ર', 'મામલતદાર / સમાજ કલ્યાણ', ['આધાર', 'રેશન કાર્ડ']],
      ST: ['માન્ય અનુસૂચિત જનજાતિ (ST) પ્રમાણપત્ર', 'મામલતદાર / આદિજાતિ વિભાગ', ['આધાર', 'કૌટુંબિક પુરાવો']],
      OBC: ['માન્ય OBC / SEBC નોન-ક્રીમી લેયર પ્રમાણપત્ર', 'મામલતદાર / TDO', ['આધાર', 'આવકનો દાખલો']],
      'Women-Owned (>=51%)': ['મહિલા માલિકી પુરાવો (≥૫૧% હિસ્સો)', 'બેંક / CA સર્ટિફિકેટ', ['મહિલા પ્રમોટર આધાર અને પાન']],
      'Divyangjan (PwD)': ['UDID કાર્ડ / સરકારી દિવ્યાંગ પ્રમાણપત્ર (≥૪૦%)', 'સિવિલ સર્જન / CMO', ['આધાર', 'મેડિકલ રિપોર્ટ']],
      'Ex-Servicemen': ['પૂર્વ સૈનિક ડિસ્ચાર્જ બુક અને જિલ્લા સૈનિક બોર્ડ ID', 'જિલ્લા સૈનિક કલ્યાણ બોર્ડ', ['PPO / ડિસ્ચાર્જ બુક']],
      Minorities: ['લઘુમતી સમુદાય પ્રમાણપત્ર', 'મામલતદાર / લઘુમતી વિભાગ', ['આધાર', 'સરનામાનો પુરાવો']],
      'SHG / FPO / Cooperative': ['SHG / FPO / સહકારી નોંધણી અને સભ્ય યાદી', 'નાબાર્ડ / સહકારી રજિસ્ટ્રાર', ['બાય-લોઝ', 'સભ્યોના આધાર/પાન']],
    },
    entities: {
      prop: ['સોલ પ્રોપ્રાયટરશિપ ઘોષણા અને ફર્મનો સિક્કો', 'બેંક કરન્ટ ખાતું ખોલાવવા ઉપયોગી', 'લેટરહેડ પર સહી', 'બેંક કરન્ટ એકાઉન્ટ ડેસ્ક', ['આધાર અને પાન', 'ઉદ્યમ અથવા શોપ એક્ટ'], '₹૦ · તે જ દિવસે'],
      partner: ['નોંધાયેલ ભાગીદારી કરાર (Deed) અને ફર્મનું PAN', 'ભાગીદારી કરન્ટ ખાતું અને CGTMSE લોન માટે ફરજિયાત', 'રજિસ્ટ્રાર ઓફ ફર્મ્સ', 'સબ-રજિસ્ટ્રાર કચેરી', ['સ્ટેમ્પ પેપર કરાર', 'નફાની વહેંચણી'], 'સ્ટેમ્પ ડ્યુટી + ₹૧,૦૦૦ · ૭–૧૪ દિવસ'],
      llp: ['MCA LLP ઇન્કોર્પોરેશન (COI), ફોર્મ ૩ અને DPIN', 'LLP બેંક ખાતું અને લોન માટે ફરજિયાત', 'કોર્પોરેટ બાબતોનું મંત્રાલય (MCA)', 'mca.gov.in', ['ભાગીદારોના આધાર, પાન, DSC'], '₹૫૦૦–₹૨,૦૦૦ · ૫–૧૦ દિવસ'],
      company: ['MCA COI, MOA, AOA, કંપની PAN/TAN અને બોર્ડ ઠરાવ', 'કંપની લોન અને સ્ટાર્ટઅપ માન્યતા માટે ફરજિયાત', 'MCA / ROC', 'mca.gov.in (SPICe+)', ['ડિરેક્ટરોના આધાર, પાન, DIN, DSC'], 'SPICe+ (₹૧૫L સુધી ₹૦) · ૫–૧૦ દિવસ'],
      coop: ['SHG / FPO / સહકારી નોંધણી અને સમિતિ ઠરાવ', 'જૂથ લોન અને સબસિડી માટે ફરજિયાત', 'સહકારી રજિસ્ટ્રાર / GLPC', 'જિલ્લા સહકારી કચેરી', ['બાય-લોઝ', 'સભ્ય યાદી'], '₹૫૦૦–₹૧,૫૦૦ · ૧૦–૨૧ દિવસ'],
    },
    udyam: ['ઉદ્યમ MSME નોંધણી પ્રમાણપત્ર (૧૦૦% મફત)', 'દરેક સરકારી સબસિડી અને ગેરંટી-મુક્ત લોન માટે ફરજિયાત ઓળખ', 'MSME મંત્રાલય', 'udyamregistration.gov.in / CSC / DIC', ['આધાર + OTP', 'પાન કાર્ડ', 'બેંક IFSC', 'NIC કોડ'], '₹૦ (મફત) · તાત્કાલિક'],
    stateDic: ['રાજ્ય સિંગલ-વિન્ડો / DIC નોંધણી રસીદ', 'રાજ્યની મૂડી અને વ્યાજ સબસિડી મેળવવા માટે ફરજિયાત', '₹૦–₹૧,૦૦૦ · ૩–૭ દિવસ', ['ઉદ્યમ સર્ટિફિકેટ', 'જગ્યાનો પુરાવો', 'DPR સારાંશ']],
    shopAct: ['ગ્રામ પંચાયત NOC / રાજ્ય શોપ એક્ટ નોંધણી', 'શોપ એક્ટ અને નગરપાલિકા/મહાનગરપાલિકા ટ્રેડ લાઇસન્સ', 'વ્યવસાય શરૂ કર્યાના ૩૦ દિવસમાં નોંધણી ફરજિયાત', 'ગ્રામ પંચાયત / તાલુકા કચેરી', 'શ્રમ વિભાગ અને નગરપાલિકા', 'નગરપાલિકા / રાજ્ય પોર્ટલ', ['આધાર અને પાન', 'દુકાન કરાર', 'બોર્ડ સાથે ફોટો'], '₹૧૦૦–₹૧,૫૦૦ · ૩–૧૦ દિવસ'],
    gstin: ['GST નોંધણી પ્રમાણપત્ર (GSTIN)', 'GSTN (રાજ્ય વેપારી વેરા વિભાગ)', 'gst.gov.in', ['આધાર અને પાન ઈ-સાઇન', 'ભાડાકરાર અને વીજ બિલ', 'કેન્સલ ચેક'], '₹૦ પોર્ટલ ફી · ૩–૭ દિવસ'],
    spcb: ['પ્રદૂષણ નિયંત્રણ બોર્ડ — સ્થાપના મંજૂરી (CTE) / વ્હાઇટ શ્રેણી', 'ફેક્ટરી શરૂ કરતા પહેલા અને સબસિડી માટે ફરજિયાત મંજૂરી', 'વ્હાઇટ શ્રેણી માટે માત્ર ઓનલાઇન જાણ પૂરતી છે', ['સાઇટ નકશો', 'મશીન અને કચરા પ્લાન', 'ઉદ્યમ'], '₹૫૦૦–₹૫,૦૦૦ · ૧૫–૩૦ દિવસ'],
    fssai: ['FSSAI બેઝિક ફૂડ નોંધણી (વેચાણ ≤ ₹૧૨L)', 'FSSAI રાજ્ય ફૂડ લાઇસન્સ (વેચાણ > ₹૧૨L)', 'ખાદ્ય ચીજો વેચવા અને PMFME સબસિડી પહેલા ૧૦૦% ફરજિયાત', 'foscos.fssai.gov.in', ['આધાર અને ફોટો', 'યુનિટ નકશો અને પાણી રિપોર્ટ', 'ખાદ્ય યાદી'], '₹૧૦૦/વર્ષ (૭ દિવસ) | ₹૨,૦૦૦–₹૫,૦૦૦/વર્ષ (૧૫–૩૦ દિવસ)'],
    pmfme: ['ODOP ઉત્પાદન ચકાસણી અને તોલમાપ (Legal Metrology) નોંધણી', '૩૫% PMFME સબસિડી અને પેકેજિંગ માટે જરૂરી', 'pmfme.mofpi.gov.in', ['વજન અને MRP લેબલ', 'કાંટા સ્ટેમ્પિંગ રસીદ'], '₹૫૦૦–₹૧,૦૦૦ · ૭–૧૫ દિવસ'],
    factoryPower: ['ફેક્ટરી સુરક્ષા અને ૩-ફેઝ વીજ લોડ મંજૂરી', 'વીજ સબસિડી શરૂ કરવા પહેલા ફરજિયાત', 'રાજ્ય શ્રમ અને વીજ પોર્ટલ', ['મોટર kW યાદી', 'ફ્લોર પ્લાન', 'ફાયર સેફ્ટી'], '₹૫૦૦–₹૩,૦૦૦ · ૧૫–૨૧ દિવસ'],
    textileZed: ['ડાઇંગ ETP વ્યવસ્થા + મફત MSME ZED બ્રોન્ઝ સર્ટિફિકેટ', 'રંગાઈ એકમમાં ETP ફરજિયાત; સિલાઈ માટે વ્હાઇટ NOC', 'zed.msme.gov.in', ['ઉદ્યમ સર્ટિફિકેટ', 'મશીન બિલ', 'યુનિટ ફોટા'], 'Micro માટે ZED ૧૦૦% મફત · ૫–૧૦ દિવસ'],
    evBis: ['AIS-156 / BIS ટેસ્ટ મંજૂરી અને CPCB બેટરી EPR નોંધણી', 'વેચાણ પહેલા બેટરી સુરક્ષા અને પર્યાવરણ નોંધણી ફરજિયાત', 'BIS / ARAI અને CPCB', ['બેટરી સ્પેક', 'લેબ રિપોર્ટ', 'GSTIN અને ઉદ્યમ'], 'પોર્ટલ ફી · ૨૦–૪૫ દિવસ'],
    itEsdm: ['BIS નોંધણી (હાર્ડવેર) / GeM SaaS અને IPR', 'હાર્ડવેર માટે BIS ફરજિયાત; સોફ્ટવેર માટે GeM પૂરતું', 'BIS / Startup India / GeM', ['ઉદ્યમ + પાન', 'સેવા યાદી', 'કેન્સલ ચેક'], 'GeM ₹૦ · ૨–૭ દિવસ'],
    artisan: ['પીએમ વિશ્વકર્મા / કારીગર ઓળખ કાર્ડ', '૫% વ્યાજ લોન અને ₹૧૫,૦૦૦ ટૂલકિટ માટે ફરજિયાત', 'MSME મંત્રાલય', ['CSC પર આધાર બાયોમેટ્રિક', 'પાસબુક'], '₹૦ મફત · ૭–૧૫ દિવસ'],
    serviceGem: ['GeM સેવા વિક્રેતા નોંધણી અને સ્થાનિક પરવાના', 'EMD વિના ૨૫% સરકારી ખરીદી ક્વોટાનો લાભ', 'Government e-Marketplace (GeM)', ['ઉદ્યમ નંબર', 'આધાર/પાન', 'સેવા ભાવ યાદી'], '₹૦ · તાત્કાલિક'],
    tradeWeights: ['તોલમાપ કાંટા ચકાસણી અને છૂટક પરવાનો', 'તોલ કરીને માલ વેચવા માટે કાંટા સ્ટેમ્પિંગ ફરજિયાત', 'રાજ્ય તોલમાપ વિભાગ', ['કાંટા ખરીદ બિલ', 'શોપ એક્ટ'], '₹૨૦૦–₹૧,૦૦૦ · ૩–૭ દિવસ'],
    machineryQuote: ['મશીન વિક્રેતાનું પાકું GST ક્વોટેશન (HSN કોડ સાથે)', 'ટર્મ લોન અને સબસિડી મંજૂરી માટે ફરજિયાત', 'GST નોંધાયેલ મશીન સપ્લાયર', 'પેઢીના નામે સહી-સિક્કાવાળું ક્વોટેશન', ['પેઢીનું નામ અને સરનામું', 'મશીન મોડેલ અને વોરંટી'], '₹૦ · ૧–૩ દિવસ'],
    dprCibil: ['૫-વર્ષની બેંકેબલ DPR (DSCR) + CGTMSE ગેરંટી-મુક્ત નોટ', 'જનસમર્થ / CGTMSE લોન અને CIBIL (≥૭૦૦) માટે ફરજિયાત', 'બેંક / જનસમર્થ / CGTMSE ટ્રસ્ટ', ['ઉદ્યમસેતુ મોડ્યુલ ૨ DPR', '૬ માસનું બેંક સ્ટેટમેન્ટ', 'RBI ₹૧૦L નિયમ'], 'RSETI તાલીમ મફત · ૭–૧૫ દિવસ'],
    speechFn: (st, sec, ent, t, mand, ready, pend, titles) =>
      `${st} માં ${sec} (${ent}) માટે કુલ ${t} દસ્તાવેજોમાંથી ${mand} ફરજિયાત છે. હાલમાં ${ready} તૈયાર છે અને ${pend} ફરજિયાત દસ્તાવેજો બાકી છે. મુખ્ય દસ્તાવેજો: ${titles.join(', ')}.`,
  }),

  kn: buildPackFromStrings({
    serviceOrTradeLabel: 'ಸೇವೆ/ವ್ಯಾಪಾರ',
    goodsMfgLabel: 'ತಯಾರಿಕೆ (Goods)',
    gstMandatoryText: 'ವಹಿವಾಟಿನ ಪ್ರಕಾರ GSTIN ನೋಂದಣಿ ಕಾನೂನುಬದ್ಧವಾಗಿ ಕಡ್ಡಾಯವಾಗಿದೆ.',
    gstRecommendedText: 'ರಾಜ್ಯ SGST ಮರುಪಾವತಿ ಮತ್ತು ಯಂತ್ರೋಪಕರಣ GST ಪ್ರಯೋಜನಕ್ಕಾಗಿ GSTIN ಅಗತ್ಯವಿದೆ.',
    gstNoteTemplate: (st, mode, thr, sales, capex, statusText) =>
      `${st} ರಾಜ್ಯದಲ್ಲಿ ${mode} ಮಿತಿ ವಾರ್ಷಿಕ ₹${thr} ಲಕ್ಷ; ನಿಮ್ಮ ಮಾರಾಟ ₹${sales}L ಮತ್ತು ಹೂಡಿಕೆ ₹${capex}L ಇರುವುದರಿಂದ ${statusText}`,
    sec1: ['ಕಡ್ಡಾಯ ಗುರುತಿನ ಮತ್ತು KYC ದಾಖಲೆಗಳು', 'ವರ್ಗದ ಪ್ರಕಾರ ಸಿದ್ಧ'],
    sec2: ['ಕಡ್ಡಾಯ ವ್ಯಾಪಾರ ಮತ್ತು ರಾಜ್ಯ ನೋಂದಣಿಗಳು', 'ರಾಜ್ಯ ಮತ್ತು ಕೇಂದ್ರ ಪೋರ್ಟಲ್ ನೋಂದಣಿ'],
    sec3: ['ವಲಯ ಪರವಾನಗಿಗಳು & ಮಾಲಿನ್ಯ ಮಂಡಳಿ NOC', 'ವಲಯ ನಿಯಮಾವಳಿಗಳು'],
    sec4: ['ಬ್ಯಾಂಕ್ ಸಾಲ ಮತ್ತು ಸಬ್ಸಿಡಿ ಫೈಲ್ ದಾಖಲೆಗಳು', 'ಸಾಲ ಮೌಲ್ಯಮಾಪನ ದಾಖಲೆಗಳು'],
    aadhaar: ['ಪ್ರವರ್ತಕರ ಆಧಾರ್ ಕಾರ್ಡ್ (ಸಕ್ರಿಯ ಮೊಬೈಲ್ OTP ಸಹಿತ)', 'ಉದ್ಯಮ್, ಜನಸಮರ್ಥ್ ಮತ್ತು DBT ಸಬ್ಸಿಡಿಗೆ ಎಲ್ಲಾ ರಾಜ್ಯಗಳಲ್ಲಿ ಕಡ್ಡಾಯ', 'ಆಧಾರ್ ಸೇವಾ ಕೇಂದ್ರ / CSC / myAadhaar', ['ಮೂಲ ಆಧಾರ್ ಸಂಖ್ಯೆ', 'OTP ಗೆ ಲಿಂಕ್ ಆದ ಮೊಬೈಲ್'], 'ಉಚಿತ (ಮೊಬೈಲ್ ಲಿಂಕ್ ₹50 · 2–5 ದಿನಗಳು)'],
    pan: ['ಪ್ರವರ್ತಕರ PAN ಕಾರ್ಡ್ + 4 ಪಾಸ್‌ಪೋರ್ಟ್ ಫೋಟೋಗಳು', 'ಎಲ್ಲಾ ಪಾಲುದಾರರು/ನಿರ್ದೇಶಕರ PAN + 4 ಫೋಟೋಗಳು', 'ಉದ್ಯಮ್, ಕರೆಂಟ್ ಖಾತೆ ಮತ್ತು CIBIL ಪರಿಶೀಲನೆಗೆ ಕಡ್ಡಾಯ', 'e-PAN ಪೋರ್ಟಲ್ / CSC', ['ಆಧಾರ್ ಕಾರ್ಡ್', 'ಜನ್ಮ ದಿನಾಂಕ ಪುರಾವೆ', '4 ಫೋಟೋಗಳು'], '₹107 ಸರ್ಕಾರಿ ಶುಲ್ಕ (48 ಗಂಟೆಗಳಲ್ಲಿ e-PAN)'],
    bank: ['NPCI-ಆಧಾರ್ ಲಿಂಕ್ಡ್ ಬ್ಯಾಂಕ್ ಖಾತೆ, ಪಾಸ್‌ಬುಕ್ ಮತ್ತು ರದ್ದು ಚೆಕ್', 'ಸಬ್ಸಿಡಿ (DBT) ಮತ್ತು ಸಾಲ ಪಡೆಯಲು NPCI ಲಿಂಕ್ ಕಡ್ಡಾಯ', 'ಹತ್ತಿರದ ಬ್ಯಾಂಕ್ ಶಾಖೆ', 'ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ NPCI DBT ಫಾರ್ಮ್ ನೀಡಿ', ['ಆಧಾರ್ + ಪ್ಯಾನ್ ಪ್ರತಿ', '2 ಫೋಟೋ', 'ಉದ್ಯಮ್ ಪ್ರಮಾಣಪತ್ರ'], '₹0 ಖಾತೆ · ಅದೇ ದಿನ NPCI ಸೀಡಿಂಗ್'],
    premises: {
      indTitle: 'ಕೈಗಾರಿಕಾ ಪ್ರದೇಶ ಹಂಚಿಕೆ / ಗುತ್ತಿಗೆ ಪತ್ರ', indReason: 'ಭೂಮಿ ಮತ್ತು ಮುದ್ರಾಂಕ ಶುಲ್ಕ ವಿನಾಯಿತಿಗೆ ಕಡ್ಡಾಯ',
      ruralTitle: 'ನೋಂದಾಯಿತ ಭೂಮಿ/ಅಂಗಡಿ ಬಾಡಿಗೆ ಕರಾರು (5–7 ವರ್ಷ) + ಗ್ರಾಮೀಣ ಪ್ರಮಾಣಪತ್ರ', ruralReason: 'ಗ್ರಾಮೀಣ 25%–35% PMEGP ಸಬ್ಸಿಡಿಗೆ ಕಡ್ಡಾಯ',
      urbanTitle: 'ನೋಂದಾಯಿತ ಅಂಗಡಿ/ಕಾರ್ಖಾನೆ ಬಾಡಿಗೆ ಕರಾರು (ಮಾಲೀಕರ NOC) ಅಥವಾ ಕ್ರಯಪತ್ರ', urbanReason: 'ಶಾಪ್ ಆಕ್ಟ್, GSTIN ಮತ್ತು ಉದ್ಯಮ್ ವಿಳಾಸ ಪುರಾವೆಗೆ ಕಡ್ಡಾಯ',
      authInd: 'ರಾಜ್ಯ ಕೈಗಾರಿಕಾ ಪ್ರದೇಶ ಅಭಿವೃದ್ಧಿ ಮಂಡಳಿ', authRural: 'ಉಪ-ನೋಂದಣಾಧಿಕಾರಿ / ತಹಶೀಲ್ದಾರ್ / ಗ್ರಾಮ ಪಂಚಾಯಿತಿ', authUrban: 'ಉಪ-ನೋಂದಣಾಧಿಕಾರಿ / ಮಾಲೀಕರು',
      portalRuralUrban: 'ತಾಲೂಕು / ಸಬ್-ರಿಜಿಸ್ಟ್ರಾರ್ ಕಚೇರಿ', docs: ['ಮಾಲೀಕತ್ವ ಪತ್ರ ಅಥವಾ 5–7 ವರ್ಷಗಳ ಕರಾರು', 'ಮಾಲೀಕರ ಆಧಾರ್ ಮತ್ತು ವಿದ್ಯುತ್ ಬಿಲ್'], fee: 'ಮುದ್ರಾಂಕ ಶುಲ್ಕ (ರಾಜ್ಯ ವಿನಾಯಿತಿ ಅನ್ವಯ)',
    },
    elec: ['ಅಂಗಡಿ/ಕಾರ್ಖಾನೆಯ ಇತ್ತೀಚಿನ ವಿದ್ಯುತ್ ಬಿಲ್ (ಅಥವಾ 3-ಫೇಸ್ ಅರ್ಜಿ)', 'ವಿದ್ಯುತ್ ಸಬ್ಸಿಡಿ ಮತ್ತು SPCB ಅನುಮತಿಗೆ ಕಡ್ಡಾಯ', 'ವಿಳಾಸ ದೃಢೀಕರಣಕ್ಕೆ ಸಹಾಯಕ', 'ವಿದ್ಯುತ್ ಕಚೇರಿ / ಪೋರ್ಟಲ್', ['ಸ್ಥಳದ ಪತ್ರ', 'ಗ್ರಾಹಕ ಸಂಖ್ಯೆ'], '₹0 (ಪ್ರಸ್ತುತ ಬಿಲ್) / 7–15 ದಿನಗಳು'],
    catReason: (cat, pct) => `${cat} ವರ್ಗದ ಹೆಚ್ಚುವರಿ ಸಬ್ಸಿಡಿ (+${pct}% ರಾಜ್ಯ ಟಾಪ್-ಅಪ್ / PMEGP 25%–35%) ಪಡೆಯಲು ಕಡ್ಡಾಯ`,
    catFee: '₹0–₹30 ನಾಡಕಚೇರಿ ಶುಲ್ಕ · 7–15 ದಿನಗಳು',
    catPortalSuffix: 'ನಾಡಕಚೇರಿ / ತಹಶೀಲ್ದಾರ್ ಕಚೇರಿ',
    cats: {
      SC: ['ಮಾನ್ಯ ಪರಿಶಿಷ್ಟ ಜಾತಿ (SC) ಪ್ರಮಾಣಪತ್ರ', 'ತಹಶೀಲ್ದಾರ್ / ಕಂದಾಯ ಇಲಾಖೆ', ['ಆಧಾರ್', 'ಪಡಿತರ ಚೀಟಿ']],
      ST: ['ಮಾನ್ಯ ಪರಿಶಿಷ್ಟ ಪಂಗಡ (ST) ಪ್ರಮಾಣಪತ್ರ', 'ತಹಶೀಲ್ದಾರ್ / ಸಮಾಜ ಕಲ್ಯಾಣ', ['ಆಧಾರ್', 'ಕುಟುಂಬ ದಾಖಲೆ']],
      OBC: ['ಮಾನ್ಯ ಹಿಂದುಳಿದ ವರ್ಗ (OBC) ಪ್ರಮಾಣಪತ್ರ', 'ತಹಶೀಲ್ದಾರ್ / ನಾಡಕಚೇರಿ', ['ಆಧಾರ್', 'ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ']],
      'Women-Owned (>=51%)': ['ಮಹಿಳಾ ಮಾಲೀಕತ್ವ ಪುರಾವೆ (≥51% ಪಾಲು)', 'ಬ್ಯಾಂಕ್ / CA ಪ್ರಮಾಣಪತ್ರ', ['ಮಹಿಳಾ ಪ್ರವರ್ತಕರ ಆಧಾರ್ ಮತ್ತು ಪ್ಯಾನ್']],
      'Divyangjan (PwD)': ['UDID ಕಾರ್ಡ್ / ಸರ್ಕಾರಿ ವಿಕಲಚೇತನ ಪ್ರಮಾಣಪತ್ರ (≥40%)', 'CMO / ವೈದ್ಯಕೀಯ ಮಂಡಳಿ', ['ಆಧಾರ್', 'ವೈದ್ಯಕೀಯ ವರದಿ']],
      'Ex-Servicemen': ['ಮಾಜಿ ಸೈನಿಕ ಡಿಸ್ಚಾರ್ಜ್ ಬುಕ್ & ಸೈನಿಕ ಬೋರ್ಡ್ ID', 'ಜಿಲ್ಲಾ ಸೈನಿಕ ಕಲ್ಯಾಣ ಮಂಡಳಿ', ['PPO / ಡಿಸ್ಚಾರ್ಜ್ ಬುಕ್']],
      Minorities: ['ಅಲ್ಪಸಂಖ್ಯಾತ ಸಮುದಾಯ ಪ್ರಮಾಣಪತ್ರ', 'ತಹಶೀಲ್ದಾರ್ / ಅಲ್ಪಸಂಖ್ಯಾತ ಕಲ್ಯಾಣ', ['ಆಧಾರ್', 'ವಿಳಾಸ ಪುರಾವೆ']],
      'SHG / FPO / Cooperative': ['SHG / FPO / ಸಹಕಾರಿ ನೋಂದಣಿ & ಸದಸ್ಯರ ಪಟ್ಟಿ', 'ನಬಾರ್ಡ್ / ಸಹಕಾರಿ ನಿಬಂಧಕರು', ['ಬೈ-ಲಾಗಳು', 'ಸದಸ್ಯರ ಆಧಾರ್/ಪ್ಯಾನ್']],
    },
    entities: {
      prop: ['ಏಕ ಮಾಲೀಕತ್ವ ಘೋಷಣೆ + ಸಂಸ್ಥೆಯ ರಬ್ಬರ್ ಸ್ಟಾಂಪ್', 'ಬ್ಯಾಂಕ್ ಕರೆಂಟ್ ಖಾತೆ ತೆರೆಯಲು ಉಪಯುಕ್ತ', 'ಲೆಟರ್‌ಹೆಡ್ ಮೇಲೆ ಸ್ವಯಂ ಸಹಿ', 'ಬ್ಯಾಂಕ್ ಕರೆಂಟ್ ಖಾತೆ ಡೆಸ್ಕ್', ['ಆಧಾರ್ ಮತ್ತು ಪ್ಯಾನ್', 'ಉದ್ಯಮ್ ಅಥವಾ ಶಾಪ್ ಆಕ್ಟ್'], '₹0 · ಅದೇ ದಿನ'],
      partner: ['ನೋಂದಾಯಿತ ಪಾಲುದಾರಿಕೆ ಪತ್ರ (Deed) & ಸಂಸ್ಥೆಯ PAN', 'ಪಾಲುದಾರಿಕೆ ಕರೆಂಟ್ ಖಾತೆ ಮತ್ತು CGTMSE ಸಾಲಕ್ಕೆ ಕಡ್ಡಾಯ', 'ರಿಜಿಸ್ಟ್ರಾರ್ ಆಫ್ ಫರ್ಮ್ಸ್', 'ಉಪ-ನೋಂದಣಾಧಿಕಾರಿ ಕಚೇರಿ', ['ಸ್ಟಾಂಪ್ ಪೇಪರ್ ಕರಾರು', 'ಲಾಭ ಹಂಚಿಕೆ'], 'ಮುದ್ರಾಂಕ ಶುಲ್ಕ + ₹1,000 · 7–14 ದಿನ'],
      llp: ['MCA LLP ಸಂಯೋಜನೆ (COI), ಫಾರ್ಮ್ 3 & DPIN', 'LLP ಬ್ಯಾಂಕ್ ಖಾತೆ ಮತ್ತು ಸಾಲಕ್ಕೆ ಕಡ್ಡಾಯ', 'MCA ಸಚಿವಾಲಯ', 'mca.gov.in', ['ಪಾಲುದಾರರ ಆಧಾರ್, ಪ್ಯಾನ್, DSC'], '₹500–₹2,000 · 5–10 ದಿನಗಳು'],
      company: ['MCA COI, MOA, AOA, ಕಂಪನಿ PAN/TAN & ಬೋರ್ಡ್ ನಿರ್ಣಯ', 'ಕಂಪನಿ ಸಾಲ ಮತ್ತು ಸ್ಟಾರ್ಟ್‌ಅಪ್ ಮಾನ್ಯತೆಗೆ ಕಡ್ಡಾಯ', 'MCA / ROC', 'mca.gov.in (SPICe+)', ['ನಿರ್ದೇಶಕರ ಆಧಾರ್, ಪ್ಯಾನ್, DIN, DSC'], 'SPICe+ (₹15L ವರೆಗೆ ₹0) · 5–10 ದಿನಗಳು'],
      coop: ['SHG / FPO / ಸಹಕಾರಿ ಪ್ರಮಾಣಪತ್ರ & ಸಮಿತಿ ನಿರ್ಣಯ', 'ಗುಂಪು ಸಾಲ ಮತ್ತು ಸಬ್ಸಿಡಿಗೆ ಕಡ್ಡಾಯ', 'ಸಹಕಾರಿ ನಿಬಂಧಕರು / SRLM', 'ಜಿಲ್ಲಾ ಸಹಕಾರಿ ಕಚೇರಿ', ['ಬೈ-ಲಾಗಳು', 'ಸದಸ್ಯರ ಪಟ್ಟಿ'], '₹500–₹1,500 · 10–21 ದಿನಗಳು'],
    },
    udyam: ['ಉದ್ಯಮ್ MSME ನೋಂದಣಿ ಪ್ರಮಾಣಪತ್ರ (100% ಉಚಿತ)', 'ಎಲ್ಲಾ ಸರ್ಕಾರಿ ಸಬ್ಸಿಡಿಗಳು ಮತ್ತು ಖಾತರಿ ರಹಿತ ಸಾಲಕ್ಕೆ ಕಡ್ಡಾಯ ಗುರುತು', 'MSME ಸಚಿವಾಲಯ', 'udyamregistration.gov.in / CSC / DIC', ['ಆಧಾರ್ + OTP', 'ಪ್ಯಾನ್ ಕಾರ್ಡ್', 'ಬ್ಯಾಂಕ್ IFSC', 'NIC ಕೋಡ್'], '₹0 (ಉಚಿತ) · ತಕ್ಷಣ'],
    stateDic: ['ರಾಜ್ಯ ಸಿಂಗಲ್-ವಿಂಡೋ / DIC ನೋಂದಣಿ ಸ್ವೀಕೃತಿ', 'ರಾಜ್ಯ ಬಂಡವಾಳ ಮತ್ತು ಬಡ್ಡಿ ಸಬ್ಸಿಡಿ ಪಡೆಯಲು ಕಡ್ಡಾಯ', '₹0–₹1,000 · 3–7 ದಿನಗಳು', ['ಉದ್ಯಮ್ ಪ್ರಮಾಣಪತ್ರ', 'ಸ್ಥಳದ ದಾಖಲೆ', 'DPR ಸಾರಾಂಶ']],
    shopAct: ['ಗ್ರಾಮ ಪಂಚಾಯಿತಿ NOC / ರಾಜ್ಯ ಅಂಗಡಿ & ವಾಣಿಜ್ಯ ಸಂಸ್ಥೆ ನೋಂದಣಿ', 'ಶಾಪ್ಸ್ ಆಕ್ಟ್ ಮತ್ತು ನಗರಸಭೆ ಟ್ರೇಡ್ ಲೈಸೆನ್ಸ್', 'ವ್ಯವಹಾರ ಪ್ರಾರಂಭಿಸಿದ 30 ದಿನಗಳಲ್ಲಿ ನೋಂದಣಿ ಕಡ್ಡಾಯ', 'ಗ್ರಾಮ ಪಂಚಾಯಿತಿ / ತಾಲೂಕು ಕಚೇರಿ', 'ಕಾರ್ಮಿಕ ಇಲಾಖೆ ಮತ್ತು ನಗರಸಭೆ', 'ನಗರಸಭೆ / ರಾಜ್ಯ ಪೋರ್ಟಲ್', ['ಆಧಾರ್ ಮತ್ತು ಪ್ಯಾನ್', 'ಬಾಡಿಗೆ ಕರಾರು', 'ನಾಮಫಲಕ ಫೋಟೋ'], '₹100–₹1,500 · 3–10 ದಿನಗಳು'],
    gstin: ['GST ನೋಂದಣಿ ಪ್ರಮಾಣಪತ್ರ (GSTIN)', 'GSTN (ರಾಜ್ಯ ವಾಣಿಜ್ಯ ತೆರಿಗೆ ಇಲಾಖೆ)', 'gst.gov.in', ['ಆಧಾರ್ & ಪ್ಯಾನ್ ಇ-ಸೈನ್', 'ಬಾಡಿಗೆ ಕರಾರು & ವಿದ್ಯುತ್ ಬಿಲ್', 'ರದ್ದು ಚೆಕ್'], '₹0 ಪೋರ್ಟಲ್ ಶುಲ್ಕ · 3–7 ದಿನಗಳು'],
    spcb: ['ಮಾಲಿನ್ಯ ನಿಯಂತ್ರಣ ಮಂಡಳಿ — ಸ್ಥಾಪನೆ ಸಮ್ಮತಿ (CTE) / ವೈಟ್ ವರ್ಗ', 'ಕಾರ್ಖಾನೆ ಆರಂಭ ಮತ್ತು ಸಬ್ಸಿಡಿಗೆ ಮೊದಲು ಕಡ್ಡಾಯ', 'ವೈಟ್ ವರ್ಗಕ್ಕೆ ಆನ್‌ಲೈನ್ ಮಾಹಿತಿ ಮಾತ್ರ ಸಾಕು', ['ಸ್ಥಳ ನಕ್ಷೆ', 'ಯಂತ್ರಗಳು & ತ್ಯಾಜ್ಯ ಯೋಜನೆ', 'ಉದ್ಯಮ್'], '₹500–₹5,000 · 15–30 ದಿನಗಳು'],
    fssai: ['FSSAI ಮೂಲ ಆಹಾರ ನೋಂದಣಿ (ಮಾರಾಟ ≤ ₹12L)', 'FSSAI ರಾಜ್ಯ ಆಹಾರ ಪರವಾನಗಿ (ಮಾರಾಟ > ₹12L)', 'ಆಹಾರ ಉತ್ಪನ್ನ ಮಾರಾಟ ಮತ್ತು PMFME ಸಬ್ಸಿಡಿಗೆ 100% ಕಡ್ಡಾಯ', 'foscos.fssai.gov.in', ['ಆಧಾರ್ & ಫೋಟೋ', 'ಯೂನಿಟ್ ನಕ್ಷೆ & ನೀರಿನ ಪರೀಕ್ಷೆ', 'ಆಹಾರ ಪಟ್ಟಿ'], '₹100/ವರ್ಷ (7 ದಿನ) | ₹2,000–₹5,000/ವರ್ಷ (15–30 ದಿನ)'],
    pmfme: ['ODOP ಉತ್ಪನ್ನ ಪರಿಶೀಲನೆ & ಕಾನೂನು ಮಾಪನಶಾಸ್ತ್ರ (ತೂಕ) ನೋಂದಣಿ', '35% PMFME ಸಬ್ಸಿಡಿ ಮತ್ತು ಪ್ಯಾಕೇಜಿಂಗ್‌ಗೆ ಅಗತ್ಯ', 'pmfme.mofpi.gov.in', ['ತೂಕ & MRP ಲೇಬಲ್', 'ತೂಕ ಯಂತ್ರ ರಶೀದಿ'], '₹500–₹1,000 · 7–15 ದಿನಗಳು'],
    factoryPower: ['ಕಾರ್ಖಾನೆ ಸುರಕ್ಷತೆ & 3-ಫೇಸ್ ವಿದ್ಯುತ್ ಲೋಡ್ ಅನುಮತಿ', 'ವಿದ್ಯುತ್ ಸಬ್ಸಿಡಿ ಮೊದಲು ಕಡ್ಡಾಯ', 'ರಾಜ್ಯ ಕಾರ್ಮಿಕ & ವಿದ್ಯುತ್ ಪೋರ್ಟಲ್', ['ಮೋಟಾರ್ kW ಪಟ್ಟಿ', 'ಫ್ಲೋರ್ ಪ್ಲಾನ್', 'ಅಗ್ನಿಶಾಮಕ ಸುರಕ್ಷತೆ'], '₹500–₹3,000 · 15–21 ದಿನಗಳು'],
    textileZed: ['ಡೈಯಿಂಗ್ ETP ವ್ಯವಸ್ಥೆ + ಉಚಿತ MSME ZED ಕಂಚಿನ ಪ್ರಮಾಣಪತ್ರ', 'ಬಣ್ಣ ಹಾಕಲು ETP ಕಡ್ಡಾಯ; ಹೊಲಿಗೆ ಘಟಕಕ್ಕೆ ವೈಟ್ NOC', 'zed.msme.gov.in', ['ಉದ್ಯಮ್ ಪ್ರಮಾಣಪತ್ರ', 'ಯಂತ್ರ ಬಿಲ್', 'ಘಟಕದ ಫೋಟೋ'], 'Micro ಗೆ ZED 100% ಉಚಿತ · 5–10 ದಿನಗಳು'],
    evBis: ['AIS-156 / BIS ಪರೀಕ್ಷಾ ಅನುಮತಿ & CPCB ಬ್ಯಾಟರಿ EPR ನೋಂದಣಿ', 'ಮಾರಾಟಕ್ಕೆ ಮೊದಲು ಬ್ಯಾಟರಿ ಸುರಕ್ಷತೆ ಮತ್ತು EPR ಕಡ್ಡಾಯ', 'BIS / ARAI ಮತ್ತು CPCB', ['ಬ್ಯಾಟರಿ ವಿವರ', 'ಲ್ಯಾಬ್ ವರದಿ', 'GSTIN ಮತ್ತು ಉದ್ಯಮ್'], 'ಪೋರ್ಟಲ್ ಶುಲ್ಕ · 20–45 ದಿನಗಳು'],
    itEsdm: ['BIS ನೋಂದಣಿ (ಹಾರ್ಡ್‌ವೇರ್) / GeM SaaS & IPR', 'ಹಾರ್ಡ್‌ವೇರ್‌ಗೆ BIS ಕಡ್ಡಾಯ; ಸಾಫ್ಟ್‌ವೇರ್‌ಗೆ GeM ಸಾಕು', 'BIS / Startup India / GeM', ['ಉದ್ಯಮ್ + ಪ್ಯಾನ್', 'ಸೇವೆಗಳ ಪಟ್ಟಿ', 'ರದ್ದು ಚೆಕ್'], 'GeM ₹0 · 2–7 ದಿನಗಳು'],
    artisan: ['ಪಿಎಂ ವಿಶ್ವಕರ್ಮ / ಕುಶಲಕರ್ಮಿ ಗುರುತಿನ ಚೀಟಿ', '5% ಬಡ್ಡಿ ಸಾಲ ಮತ್ತು ₹15,000 ಟೂಲ್‌ಕಿಟ್‌ಗೆ ಕಡ್ಡಾಯ', 'MSME ಸಚಿವಾಲಯ', ['CSC ನಲ್ಲಿ ಆಧಾರ್ ಬಯೋಮೆಟ್ರಿಕ್', 'ಪಾಸ್‌ಬುಕ್'], '₹0 ಉಚಿತ · 7–15 ದಿನಗಳು'],
    serviceGem: ['GeM ಸೇವಾ ಮಾರಾಟಗಾರರ ನೋಂದಣಿ ಮತ್ತು ಸ್ಥಳೀಯ ಪರವಾನಗಿ', 'EMD ಇಲ್ಲದೆ 25% ಸರ್ಕಾರಿ ಖರೀದಿ ಕೋಟಾ', 'Government e-Marketplace (GeM)', ['ಉದ್ಯಮ್ ಸಂಖ್ಯೆ', 'ಆಧಾರ್/ಪ್ಯಾನ್', 'ಸೇವಾ ದರ ಪಟ್ಟಿ'], '₹0 · ತಕ್ಷಣ'],
    tradeWeights: ['ಕಾನೂನು ಮಾಪನಶಾಸ್ತ್ರ ತೂಕ ಪರಿಶೀಲನೆ & ಚಿಲ್ಲರೆ ಅನುಮತಿ', 'ತೂಕ ಮಾಡಿ ವಸ್ತುಗಳನ್ನು ಮಾರಲು ತೂಕದ ಯಂತ್ರ ಮುದ್ರೆ ಕಡ್ಡಾಯ', 'ರಾಜ್ಯ ತೂಕ ಮತ್ತು ಅಳತೆ ಇಲಾಖೆ', ['ತೂಕ ಯಂತ್ರ ಬಿಲ್', 'ಶಾಪ್ ಆಕ್ಟ್'], '₹200–₹1,000 · 3–7 ದಿನಗಳು'],
    machineryQuote: ['ಯಂತ್ರ ಮಾರಾಟಗಾರರ ಅಸಲಿ GST ಕೊಟೇಶನ್ (HSN ಕೋಡ್ ಸಹಿತ)', 'ಸಾಲ ಮತ್ತು ಸಬ್ಸಿಡಿ ಮಂಜೂರಾತಿಗೆ ಕಡ್ಡಾಯ', 'GST ನೋಂದಾಯಿತ ಯಂತ್ರ ಪೂರೈಕೆದಾರರು', 'ಸಂಸ್ಥೆಯ ಹೆಸರಿನಲ್ಲಿ ಸಹಿ ಮಾಡಿದ ಕೊಟೇಶನ್', ['ಸಂಸ್ಥೆಯ ಹೆಸರು ಮತ್ತು ವಿಳಾಸ', 'ಯಂತ್ರ ಮಾದರಿ ಮತ್ತು ವಾರಂಟಿ'], '₹0 · 1–3 ದಿನಗಳು'],
    dprCibil: ['5-ವರ್ಷದ ಬ್ಯಾಂಕೇಬಲ್ DPR (DSCR) + CGTMSE ಖಾತರಿ-ರಹಿತ ಟಿಪ್ಪಣಿ', 'ಜನಸಮರ್ಥ್ / CGTMSE ಸಾಲ ಮತ್ತು CIBIL ಪರಿಶೀಲನೆಗೆ ಕಡ್ಡಾಯ', 'ಬ್ಯಾಂಕ್ / ಜನಸಮರ್ಥ್ / CGTMSE ಟ್ರಸ್ಟ್', ['ಉದ್ಯಮ್‌ಸೇತು ಮಾಡ್ಯೂಲ್ 2 DPR', '6 ತಿಂಗಳ ಬ್ಯಾಂಕ್ ಸ್ಟೇಟ್‌ಮೆಂಟ್', 'RBI ₹10L ನಿಯಮ'], 'RSETI ತರಬೇತಿ ಉಚಿತ · 7–15 ದಿನಗಳು'],
    speechFn: (st, sec, ent, t, mand, ready, pend, titles) =>
      `${st} ರಾಜ್ಯದಲ್ಲಿ ${sec} (${ent}) ಘಟಕಕ್ಕೆ ಒಟ್ಟು ${t} ದಾಖಲೆಗಳಲ್ಲಿ ${mand} ಕಡ್ಡಾಯವಾಗಿವೆ. ಪ್ರಸ್ತುತ ${ready} ಸಿದ್ಧವಾಗಿವೆ ಮತ್ತು ${pend} ಕಡ್ಡಾಯ ದಾಖಲೆಗಳು ಬಾಕಿ ಇವೆ. ಪ್ರಮುಖ ದಾಖಲೆಗಳು: ${titles.join(', ')}.`,
  }),

  ml: buildPackFromStrings({
    serviceOrTradeLabel: 'സേവനം/വ്യാപാരം',
    goodsMfgLabel: 'ഉൽപ്പാദനം (Goods)',
    gstMandatoryText: 'വിറ്റുവരവ് പ്രകാരം GSTIN രജിസ്ട്രേഷൻ നിയമപരമായി നിർബന്ധമാണ്.',
    gstRecommendedText: 'സംസ്ഥാന SGST റീഫണ്ടും യന്ത്രങ്ങളുടെ GST ക്രെഡിറ്റും ലഭിക്കാൻ GSTIN ആവശ്യമാണ്.',
    gstNoteTemplate: (st, mode, thr, sales, capex, statusText) =>
      `${st} സംസ്ഥാനത്ത് ${mode} പരിധി പ്രതിവർഷം ₹${thr} ലക്ഷമാണ്; വിൽപ്പന ₹${sales}L ഉം നിക്ഷേപം ₹${capex}L ഉം ആയതിനാൽ ${statusText}`,
    sec1: ['നിർബന്ധിത തിരിച്ചറിയൽ & KYC രേഖകൾ', 'വിഭാഗം അനുസരിച്ച്'],
    sec2: ['നിർബന്ധിത ബിസിനസ്സ് & സംസ്ഥാന രജിസ്ട്രേഷനുകൾ', 'സംസ്ഥാന & കേന്ദ്ര പോർട്ടൽ രജിസ്ട്രേഷൻ'],
    sec3: ['മേഖലാ ലൈസൻസുകളും മലിനീകരണ ബോർഡ് NOC യും', 'പ്രത്യേക അനുമതികൾ'],
    sec4: ['ബാങ്ക് വായ്പ & സബ്സിഡി ഫയൽ രേഖകൾ', 'വായ്പാ മൂല്യനിർണ്ണയ രേഖകൾ'],
    aadhaar: ['സംരംഭകന്റെ ആധാർ കാർഡ് (മൊബൈൽ OTP ലിങ്കോടെ)', 'ഉദ്യം, ജനസമർത്ഥ്, DBT സബ്സിഡി എന്നിവയ്ക്ക് നിർബന്ധമാണ്', 'അക്ഷയ കേന്ദ്രം / ആധാർ കേന്ദ്രം / myAadhaar', ['ആധാർ നമ്പർ', 'OTP ലഭിക്കുന്ന മൊബൈൽ'], 'സൗജന്യം (മൊബൈൽ ലിങ്ക് ₹50 · 2–5 ദിവസം)'],
    pan: ['സംരംഭകന്റെ PAN കാർഡ് + 4 പാസ്‌പോർട്ട് ഫോട്ടോകൾ', 'എല്ലാ പങ്കാളികളുടെയും/ഡയറക്ടർമാരുടെയും PAN + 4 ഫോട്ടോകൾ', 'ഉദ്യം, കറന്റ് അക്കൗണ്ട്, CIBIL പരിശോധനയ്ക്ക് നിർബന്ധമാണ്', 'e-PAN പോർട്ടൽ / അക്ഷയ കേന്ദ്രം', ['ആധാർ കാർഡ്', 'ജനനത്തീയതി രേഖ', '4 ഫോട്ടോകൾ'], '₹107 സർക്കാർ ഫീസ് (48 മണിക്കൂറിൽ e-PAN)'],
    bank: ['NPCI-ആധാർ ലിങ്ക്ഡ് ബാങ്ക് അക്കൗണ്ട്, പാസ്ബുക്ക്, ക്യാൻസൽ ചെക്ക്', 'സബ്സിഡി (DBT) ലഭിക്കാൻ NPCI ലിങ്ക് നിർബന്ധമാണ്', 'സമീപ ബാങ്ക് ശാഖ', 'ബാങ്കിൽ NPCI DBT ഫോം നൽകുക', ['ആധാർ + പാൻ കോപ്പി', '2 ഫോട്ടോ', 'ഉദ്യം സർട്ടിഫിക്കറ്റ്'], '₹0 അക്കൗണ്ട് · അതേ ദിവസം NPCI സീഡിംഗ്'],
    premises: {
      indTitle: 'വ്യവസായ എസ്റ്റേറ്റ് അലോട്ട്‌മെന്റ് / പാട്ടക്കരാർ', indReason: 'ഭൂമി & സ്റ്റാമ്പ് ഡ്യൂട്ടി ഇളവുകൾക്ക് നിർബന്ധമാണ്',
      ruralTitle: 'രജിസ്റ്റർ ചെയ്ത വാടക കരാർ (5–7 വർഷം) + ഗ്രാമീണ സർട്ടിഫിക്കറ്റ്', ruralReason: 'ഗ്രാമീണ 25%–35% PMEGP സബ്സിഡിക്ക് നിർബന്ധമാണ്',
      urbanTitle: 'രജിസ്റ്റർ ചെയ്ത കട/ഫാക്ടറി വാടക കരാർ (ഉടമയുടെ NOC) അല്ലെങ്കിൽ ആധാരം', urbanReason: 'ഷോപ്പ് ആക്ട്, GSTIN, ഉദ്യം മേൽവിലാസ രേഖയ്ക്ക് നിർബന്ധമാണ്',
      authInd: 'സംസ്ഥാന വ്യവസായ വികസന കോർപ്പറേഷൻ', authRural: 'സബ്-രജിസ്ട്രാർ / തഹസിൽദാർ / പഞ്ചായത്ത്', authUrban: 'സബ്-രജിസ്ട്രാർ / ഉടമ',
      portalRuralUrban: 'താലൂക്ക് / സബ്-രജിസ്ട്രാർ ഓഫീസ്', docs: ['ഉടമസ്ഥാവകാശ രേഖ അല്ലെങ്കിൽ 5–7 വർഷ കരാർ', 'ഉടമയുടെ ആധാറും വൈദ്യുതി ബില്ലും'], fee: 'സ്റ്റാമ്പ് ഡ്യൂട്ടി (സംസ്ഥാന ഇളവുകൾ ബാധകം)',
    },
    elec: ['കടയുടെ/ഫാക്ടറിയുടെ പുതിയ വൈദ്യുതി ബിൽ (അല്ലെങ്കിൽ 3-ഫേസ് അപേക്ഷ)', 'വൈദ്യുതി സബ്സിഡിക്കും SPCB അനുമതിക്കും നിർബന്ധമാണ്', 'മേൽവിലാസ പരിശോധനയ്ക്ക് സഹായകരം', 'KSEB / വൈദ്യുതി ഓഫീസ്', ['സ്ഥല രേഖ', 'കൺസ്യൂമർ നമ്പർ'], '₹0 (നിലവിലെ ബിൽ) / 7–15 ദിവസം'],
    catReason: (cat, pct) => `${cat} വിഭാഗത്തിലെ അധിക സബ്സിഡിക്ക് (+${pct}% സംസ്ഥാന ടോപ്പ്-അപ്പ് / PMEGP 25%–35%) നിർബന്ധമാണ്`,
    catFee: '₹0–₹30 ഇ-ഡിസ്ട്രിക്റ്റ് ഫീസ് · 7–15 ദിവസം',
    catPortalSuffix: 'അക്ഷയ / താലൂക്ക് ഓഫീസ്',
    cats: {
      SC: ['സാധുവായ പട്ടികജാതി (SC) സർട്ടിഫിക്കറ്റ്', 'തഹസിൽദാർ / റവന്യൂ വകുപ്പ്', ['ആധാർ', 'റേഷൻ കാർഡ്']],
      ST: ['സാധുവായ പട്ടികവർഗ്ഗ (ST) സർട്ടിഫിക്കറ്റ്', 'തഹസിൽദാർ / പട്ടികവർഗ്ഗ വികസനം', ['ആധാർ', 'കുടുംബ രേഖ']],
      OBC: ['സാധുവായ OBC (നോൺ-ക്രീമി ലെയർ) സർട്ടിഫിക്കറ്റ്', 'വില്ലേജ് ഓഫീസ് / ഇ-ഡിസ്ട്രിക്റ്റ്', ['ആധാർ', 'വരുമാന സർട്ടിഫിക്കറ്റ്']],
      'Women-Owned (>=51%)': ['വനിതാ ഉടമസ്ഥതാ രേഖ (≥51% ഓഹരി)', 'ബാങ്ക് / CA സർട്ടിഫിക്കറ്റ്', ['വനിതാ സംരംഭക ആധാറും പാനും']],
      'Divyangjan (PwD)': ['UDID കാർഡ് / സർക്കാർ ഭിന്നശേഷി സർട്ടിഫിക്കറ്റ് (≥40%)', 'CMO / മെഡിക്കൽ ബോർഡ്', ['ആധാർ', 'മെഡിക്കൽ റിപ്പോർട്ട്']],
      'Ex-Servicemen': ['വിമുക്തഭട ഡിസ്ചാർജ് ബുക്ക് & സൈനിക് ബോർഡ് ID', 'ജില്ലാ സൈനിക് ക്ഷേമ ബോർഡ്', ['PPO / ഡിസ്ചാർജ് ബുക്ക്']],
      Minorities: ['ന്യൂനപക്ഷ സമുദായ സർട്ടിഫിക്കറ്റ്', 'തഹസിൽദാർ / ന്യൂനപക്ഷ ക്ഷേമം', ['ആധാർ', 'മേൽവിലാസ രേഖ']],
      'SHG / FPO / Cooperative': ['SHG / FPO / സഹകരണ രജിസ്ട്രേഷൻ & അംഗങ്ങളുടെ പട്ടിക', 'നബാർഡ് / സഹകരണ രജിസ്ട്രാർ', ['ബൈലോ', 'അംഗങ്ങളുടെ ആധാർ/പാൻ']],
    },
    entities: {
      prop: ['ഏക ഉടമസ്ഥാവകാശ സത്യവാങ്മൂലം + സ്ഥാപനത്തിന്റെ സീൽ', 'ബാങ്ക് കറന്റ് അക്കൗണ്ട് തുടങ്ങാൻ ആവശ്യമാണ്', 'ലെറ്റർഹെഡിൽ സ്വയം ഒപ്പിട്ടത്', 'ബാങ്ക് കറന്റ് അക്കൗണ്ട് ഡെസ്ക്', ['ആധാർ & പാൻ', 'ഉദ്യം അല്ലെങ്കിൽ ഷോപ്പ് ആക്ട്'], '₹0 · അതേ ദിവസം'],
      partner: ['രജിസ്റ്റർ ചെയ്ത പാർട്ണർഷിപ്പ് ഡീഡ് & സ്ഥാപനത്തിന്റെ PAN', 'പാർട്ണർഷിപ്പ് അക്കൗണ്ടിനും CGTMSE വായ്പയ്ക്കും നിർബന്ധമാണ്', 'രജിസ്ട്രാർ ഓഫ് ഫേംസ്', 'സബ്-രജിസ്ട്രാർ ഓഫീസ്', ['സ്റ്റാമ്പ് പേപ്പർ കരാർ', 'ലാഭ വിഹിതം'], 'സ്റ്റാമ്പ് ഡ്യൂട്ടി + ₹1,000 · 7–14 ദിവസം'],
      llp: ['MCA LLP ഇൻകോർപ്പറേഷൻ (COI), ഫോം 3 & DPIN', 'LLP ബാങ്ക് അക്കൗണ്ടിനും വായ്പയ്ക്കും നിർബന്ധമാണ്', 'MCA മന്ത്രാലയം', 'mca.gov.in', ['പങ്കാളികളുടെ ആധാർ, പാൻ, DSC'], '₹500–₹2,000 · 5–10 ദിവസം'],
      company: ['MCA COI, MOA, AOA, കമ്പനി PAN/TAN & ബോർഡ് പ്രമേയം', 'കമ്പനി വായ്പയ്ക്കും സ്റ്റാർട്ടപ്പ് അംഗീകാരത്തിനും നിർബന്ധമാണ്', 'MCA / ROC', 'mca.gov.in (SPICe+)', ['ഡയറക്ടർമാരുടെ ആധാർ, പാൻ, DIN, DSC'], 'SPICe+ (₹15L വരെ ₹0) · 5–10 ദിവസം'],
      coop: ['SHG / FPO / സഹകരണ സർട്ടിഫിക്കറ്റ് & കമ്മിറ്റി പ്രമേയം', 'ഗ്രൂപ്പ് വായ്പയ്ക്കും സബ്സിഡിക്കും നിർബന്ധമാണ്', 'സഹകരണ രജിസ്ട്രാർ / കുടുംബശ്രീ', 'ജില്ലാ സഹകരണ ഓഫീസ്', ['ബൈലോ', 'അംഗങ്ങളുടെ പട്ടിക'], '₹500–₹1,500 · 10–21 ദിവസം'],
    },
    udyam: ['ഉദ്യം MSME രജിസ്ട്രേഷൻ സർട്ടിഫിക്കറ്റ് (100% സൗജന്യം)', 'എല്ലാ സർക്കാർ സബ്സിഡികൾക്കും ഈടില്ലാത്ത വായ്പയ്ക്കും നിർബന്ധിത തിരിച്ചറിയൽ', 'MSME മന്ത്രാലയം', 'udyamregistration.gov.in / അക്ഷയ / DIC', ['ആധാർ + OTP', 'പാൻ കാർഡ്', 'ബാങ്ക് IFSC', 'NIC കോഡ്'], '₹0 (സൗജന്യം) · ഉടൻ ലഭിക്കും'],
    stateDic: ['സംസ്ഥാന സിംഗിൾ-വിൻഡോ / DIC രജിസ്ട്രേഷൻ രസീത്', 'സംസ്ഥാന മൂലധന & പലിശ സബ്സിഡിക്ക് നിർബന്ധമാണ്', '₹0–₹1,000 · 3–7 ദിവസം', ['ഉദ്യം സർട്ടിഫിക്കറ്റ്', 'സ്ഥല രേഖ', 'DPR സംഗ്രഹം']],
    shopAct: ['ഗ്രാമപഞ്ചായത്ത് അനുമതി / സംസ്ഥാന ഷോപ്പ് ആക്ട് രജിസ്ട്രേഷൻ', 'ഷോപ്പ് ആക്ട് & മുനിസിപ്പൽ / പഞ്ചായത്ത് ലൈസൻസ്', 'വ്യാപാരം തുടങ്ങി 30 ദിവസത്തിനകം തദ്ദേശ രജിസ്ട്രേഷൻ നിർബന്ധമാണ്', 'ഗ്രാമപഞ്ചായത്ത് / ബ്ലോക്ക് ഓഫീസ്', 'തൊഴിൽ വകുപ്പ് & നഗരസഭ', 'തദ്ദേശ സ്ഥാപനം / K-SMART', ['ആധാർ & പാൻ', 'വാടക കരാർ', 'ബോർഡ് ഫോട്ടോ'], '₹100–₹1,500 · 3–10 ദിവസം'],
    gstin: ['GST രജിസ്ട്രേഷൻ സർട്ടിഫിക്കറ്റ് (GSTIN)', 'GSTN (സംസ്ഥാന ജി.എസ്.ടി വകുപ്പ്)', 'gst.gov.in', ['ആധാർ & പാൻ ഇ-സൈൻ', 'വാടക കരാർ & വൈദ്യുതി ബിൽ', 'ക്യാൻസൽ ചെക്ക്'], '₹0 പോർട്ടൽ ഫീസ് · 3–7 ദിവസം'],
    spcb: ['മലിനീകരണ നിയന്ത്രണ ബോർഡ് — സ്ഥാപന അനുമതി (CTE) / വൈറ്റ് വിഭാഗം', 'ഫാക്ടറി തുടങ്ങുന്നതിനും സബ്സിഡിക്കും മുമ്പ് നിർബന്ധമാണ്', 'വൈറ്റ് വിഭാഗത്തിന് ഓൺലൈൻ അറിയിപ്പ് മതി', ['സൈറ്റ് പ്ലാൻ', 'യന്ത്രങ്ങളും മാലിന്യ പ്ലാനും', 'ഉദ്യം'], '₹500–₹5,000 · 15–30 ദിവസം'],
    fssai: ['FSSAI ബേസിക് ഫുഡ് രജിസ്ട്രേഷൻ (വിൽപ്പന ≤ ₹12L)', 'FSSAI സംസ്ഥാന ഫുഡ് ലൈസൻസ് (വിൽപ്പന > ₹12L)', 'ഭക്ഷ്യ ഉൽപ്പന്ന വിൽപ്പനയ്ക്കും PMFME സബ്സിഡിക്കും 100% നിർബന്ധമാണ്', 'foscos.fssai.gov.in', ['ആധാർ & ഫോട്ടോ', 'യൂണിറ്റ് പ്ലാൻ & ജല പരിശോധന', 'ഭക്ഷ്യ പട്ടിക'], '₹100/വർഷം (7 ദിവസം) | ₹2,000–₹5,000/വർഷം (15–30 ദിവസം)'],
    pmfme: ['ODOP ഉൽപ്പന്ന പരിശോധന & ലീഗൽ മെട്രോളജി (തൂക്കം) രജിസ്ട്രേഷൻ', '35% PMFME സബ്സിഡിക്കും പാക്കേജിംഗിനും ആവശ്യമാണ്', 'pmfme.mofpi.gov.in', ['തൂക്കവും MRP ലേബലും', 'ത്രാസ് സ്റ്റാമ്പിംഗ് രസീത്'], '₹500–₹1,000 · 7–15 ദിവസം'],
    factoryPower: ['ഫാക്ടറി സുരക്ഷ & 3-ഫേസ് വൈദ്യുതി ലോഡ് അനുമതി', 'വൈദ്യുതി സബ്സിഡിക്ക് മുമ്പ് നിർബന്ധമാണ്', 'സംസ്ഥാന തൊഴിൽ & വൈദ്യുതി പോർട്ടൽ', ['മോട്ടോർ kW പട്ടിക', 'ഫ്ലോർ പ്ലാൻ', 'ഫയർ സേഫ്റ്റി'], '₹500–₹3,000 · 15–21 ദിവസം'],
    textileZed: ['ഡൈയിംഗ് ETP ക്രമീകരണം + സൗജന്യ MSME ZED ബ്രോൺസ് സർട്ടിഫിക്കറ്റ്', 'ഡൈയിംഗ് ഉണ്ടെങ്കിൽ ETP നിർബന്ധമാണ്; തയ്യൽ യൂണിറ്റിന് വൈറ്റ് NOC', 'zed.msme.gov.in', ['ഉദ്യം സർട്ടിഫിക്കറ്റ്', 'യന്ത്ര ബിൽ', 'യൂണിറ്റ് ഫോട്ടോ'], 'Micro യ്ക്ക് ZED 100% സൗജന്യം · 5–10 ദിവസം'],
    evBis: ['AIS-156 / BIS ടെസ്റ്റ് അംഗീകാരം & CPCB ബാറ്ററി EPR രജിസ്ട്രേഷൻ', 'വിൽപ്പനയ്ക്ക് മുമ്പ് ബാറ്ററി സുരക്ഷ & EPR നിർബന്ധമാണ്', 'BIS / ARAI & CPCB', ['ബാറ്ററി സ്പെസിഫിക്കേഷൻ', 'ലാബ് റിപ്പോർട്ട്', 'GSTIN & ഉദ്യം'], 'പോർട്ടൽ ഫീസ് · 20–45 ദിവസം'],
    itEsdm: ['BIS രജിസ്ട്രേഷൻ (ഹാർഡ്‌വെയർ) / GeM SaaS & IPR', 'ഹാർഡ്‌വെയറിന് BIS നിർബന്ധമാണ്; സോഫ്റ്റ്‌വെയറിന് GeM മതി', 'BIS / Startup India / GeM', ['ഉദ്യം + പാൻ', 'സേവന പട്ടിക', 'ക്യാൻസൽ ചെക്ക്'], 'GeM ₹0 · 2–7 ദിവസം'],
    artisan: ['പിഎം വിശ്വകർമ്മ / കരകൗശല തൊഴിലാളി കാർഡ്', '5% പലിശ വായ്പയ്ക്കും ₹15,000 ടൂൾകിറ്റിനും നിർബന്ധമാണ്', 'MSME മന്ത്രാലയം', ['CSC വഴി ആധാർ ബയോമെട്രിക്', 'പാസ്ബുക്ക്'], '₹0 സൗജന്യം · 7–15 ദിവസം'],
    serviceGem: ['GeM സേവന വിൽപ്പന രജിസ്ട്രേഷൻ & തദ്ദേശ അനുമതി', 'EMD ഇല്ലാതെ 25% സർക്കാർ സംഭരണ ക്വാട്ട', 'Government e-Marketplace (GeM)', ['ഉദ്യം നമ്പർ', 'ആധാർ/പാൻ', 'സേവന നിരക്ക് പട്ടിക'], '₹0 · ഉടൻ'],
    tradeWeights: ['ലീഗൽ മെട്രോളജി ത്രാസ് പരിശോധന & ചില്ലറ ലൈസൻസ്', 'തൂക്കി വിൽക്കുന്ന സാധനങ്ങൾക്ക് ത്രാസ് മുദ്ര നിർബന്ധമാണ്', 'സംസ്ഥാന അളവുതൂക്ക വകുപ്പ്', ['ത്രാസ് ബിൽ', 'ഷോപ്പ് ആക്ട്'], '₹200–₹1,000 · 3–7 ദിവസം'],
    machineryQuote: ['യന്ത്ര വിൽപ്പനക്കാരന്റെ യഥാർത്ഥ GST ക്വട്ടേഷൻ (HSN കോഡോടെ)', 'വായ്പയും സബ്സിഡിയും പാസാകാൻ നിർബന്ധമാണ്', 'GST രജിസ്റ്റർ ചെയ്ത വിതരണക്കാർ', 'സ്ഥാപനത്തിന്റെ പേരിൽ ഒപ്പിട്ട ക്വട്ടേഷൻ', ['സ്ഥാപനത്തിന്റെ പേരും വിലാസവും', 'യന്ത്ര മോഡലും വാറന്റിയും'], '₹0 · 1–3 ദിവസം'],
    dprCibil: ['5-വർഷ ബാങ്കബിൾ DPR (DSCR) + CGTMSE ഈടില്ലാത്ത കുറിപ്പ്', 'ജനസമർത്ഥ് / CGTMSE വായ്പയ്ക്കും CIBIL പരിശോധനയ്ക്കും നിർബന്ധമാണ്', 'ബാങ്ക് / ജനസമർത്ഥ് / CGTMSE ട്രസ്റ്റ്', ['ഉദ്യംസേതു മൊഡ്യൂൾ 2 DPR', '6 മാസത്തെ ബാങ്ക് സ്റ്റേറ്റ്‌മെന്റ്', 'RBI ₹10L നിയമം'], 'RSETI പരിശീലനം സൗജന്യം · 7–15 ദിവസം'],
    speechFn: (st, sec, ent, t, mand, ready, pend, titles) =>
      `${st} സംസ്ഥാനത്ത് ${sec} (${ent}) സംരംഭത്തിന് ആകെ ${t} രേഖകളിൽ ${mand} എണ്ണം നിർബന്ധമാണ്. നിലവിൽ ${ready} തയ്യാറാണ്, ${pend} നിർബന്ധിത രേഖകൾ ബാക്കിയാണ്. പ്രധാന രേഖകൾ: ${titles.join(', ')}.`,
  }),

  pa: buildPackFromStrings({
    serviceOrTradeLabel: 'ਸੇਵਾ/ਵਪਾਰ',
    goodsMfgLabel: 'ਉਤਪਾਦਨ (Goods)',
    gstMandatoryText: 'ਟਰਨਓਵਰ ਅਨੁਸਾਰ GSTIN ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਕਾਨੂੰਨੀ ਤੌਰ ’ਤੇ ਲਾਜ਼ਮੀ ਹੈ।',
    gstRecommendedText: 'ਰਾਜ SGST ਰਿਫੰਡ ਅਤੇ ਮਸ਼ੀਨਰੀ GST ਲਾਭ ਲਈ GSTIN ਜ਼ਰੂਰੀ ਹੈ।',
    gstNoteTemplate: (st, mode, thr, sales, capex, statusText) =>
      `${st} ਵਿੱਚ ${mode} ਸੀਮਾ ₹${thr} ਲੱਖ/ਸਾਲ ਹੈ; ਵਿਕਰੀ ₹${sales}L ਤੇ ਨਿਵੇਸ਼ ₹${capex}L ਹੋਣ ਕਰਕੇ ${statusText}`,
    sec1: ['ਲਾਜ਼ਮੀ ਪਛਾਣ ਤੇ KYC ਕਾਗਜ਼ਾਤ', 'ਸ਼੍ਰੇਣੀ ਮੁਤਾਬਕ'],
    sec2: ['ਲਾਜ਼ਮੀ ਕਾਰੋਬਾਰੀ ਤੇ ਰਾਜ ਰਜਿਸਟ੍ਰੇਸ਼ਨਾਂ', 'ਰਾਜ ਤੇ ਕੇਂਦਰੀ ਪੋਰਟਲ ਰਜਿਸਟ੍ਰੇਸ਼ਨ'],
    sec3: ['ਸੈਕਟਰ ਲਾਇਸੈਂਸ ਤੇ ਪ੍ਰਦੂਸ਼ਣ ਬੋਰਡ NOC', 'ਸੈਕਟਰ ਮਨਜ਼ੂਰੀਆਂ'],
    sec4: ['ਬੈਂਕ ਲੋਨ ਤੇ ਸਬਸਿਡੀ ਫਾਈਲ ਕਾਗਜ਼ਾਤ', 'ਲੋਨ ਜਾਂਚ ਦਸਤਾਵੇਜ਼'],
    aadhaar: ['ਪ੍ਰਮੋਟਰ ਆਧਾਰ ਕਾਰਡ (ਚਾਲੂ ਮੋਬਾਈਲ OTP ਸਮੇਤ)', 'ਉਦਯਮ, ਜਨਸਮਰਥ ਤੇ DBT ਸਬਸਿਡੀ ਲਈ ਹਰ ਰਾਜ ਵਿੱਚ ਲਾਜ਼ਮੀ', 'ਆਧਾਰ ਸੇਵਾ ਕੇਂਦਰ / CSC / myAadhaar', ['ਅਸਲ ਆਧਾਰ ਨੰਬਰ', 'OTP ਲਈ ਜੁੜਿਆ ਮੋਬਾਈਲ'], 'ਮੁਫ਼ਤ (ਮੋਬਾਈਲ ਲਿੰਕ ₹50 · 2–5 ਦਿਨ)'],
    pan: ['ਪ੍ਰਮੋਟਰ PAN ਕਾਰਡ + 4 ਪਾਸਪੋਰਟ ਫੋਟੋਆਂ', 'ਸਾਰੇ ਭਾਈਵਾਲਾਂ/ਡਾਇਰੈਕਟਰਾਂ ਦੇ PAN + 4 ਫੋਟੋਆਂ', 'ਉਦਯਮ, ਕਰੰਟ ਖਾਤੇ ਤੇ CIBIL ਜਾਂਚ ਲਈ ਲਾਜ਼ਮੀ', 'ਈ-PAN ਪੋਰਟਲ / CSC', ['ਆਧਾਰ ਕਾਰਡ', 'ਜਨਮ ਮਿਤੀ ਸਬੂਤ', '4 ਫੋਟੋਆਂ'], '₹107 ਸਰਕਾਰੀ ਫੀਸ (48 ਘੰਟਿਆਂ ਵਿੱਚ ਈ-PAN)'],
    bank: ['NPCI-ਆਧਾਰ ਲਿੰਕਡ ਬੈਂਕ ਖਾਤਾ, ਪਾਸਬੁੱਕ ਤੇ ਕੈਂਸਲ ਚੈੱਕ', 'ਸਬਸਿਡੀ (DBT) ਤੇ ਲੋਨ ਲੈਣ ਲਈ NPCI ਲਿੰਕ ਲਾਜ਼ਮੀ', 'ਨੇੜਲੀ ਬੈਂਕ ਸ਼ਾਖਾ', 'ਬੈਂਕ ਵਿੱਚ NPCI DBT ਫਾਰਮ ਦਿਓ', ['ਆਧਾਰ + ਪੈਨ ਕਾਪੀ', '2 ਫੋਟੋਆਂ', 'ਉਦਯਮ ਸਰਟੀਫਿਕੇਟ'], '₹0 ਖਾਤਾ · ਉਸੇ ਦਿਨ NPCI ਲਿੰਕ'],
    premises: {
      indTitle: 'ਇੰਡਸਟ੍ਰੀਅਲ ਪਾਰਕ ਅਲਾਟਮੈਂਟ / ਲੀਜ਼ ਪੱਤਰ', indReason: 'ਜ਼ਮੀਨ ਤੇ ਸਟੈਂਪ ਡਿਊਟੀ ਛੋਟ ਲਈ ਲਾਜ਼ਮੀ',
      ruralTitle: 'ਰਜਿਸਟਰਡ ਜ਼ਮੀਨ/ਦੁਕਾਨ ਕਿਰਾਇਆਨਾਮਾ (5–7 ਸਾਲ) + ਪੇਂਡੂ ਸਰਟੀਫਿਕੇਟ', ruralReason: 'ਪੇਂਡੂ 25%–35% PMEGP ਸਬਸਿਡੀ ਲਈ ਲਾਜ਼ਮੀ',
      urbanTitle: 'ਰਜਿਸਟਰਡ ਦੁਕਾਨ/ਫੈਕਟਰੀ ਕਿਰਾਇਆਨਾਮਾ (ਮਾਲਕ NOC ਸਮੇਤ) ਜਾਂ ਰਜਿਸਟਰੀ', urbanReason: 'ਸ਼ਾਪ ਐਕਟ, GSTIN ਤੇ ਉਦਯਮ ਪਤੇ ਦੇ ਸਬੂਤ ਲਈ ਲਾਜ਼ਮੀ',
      authInd: 'ਰਾਜ ਉਦਯੋਗ ਵਿਕਾਸ ਨਿਗਮ', authRural: 'ਸਬ-ਰਜਿਸਟਰਾਰ / ਤਹਿਸੀਲਦਾਰ / ਗ੍ਰਾਮ ਪੰਚਾਇਤ', authUrban: 'ਸਬ-ਰਜਿਸਟਰਾਰ / ਮਾਲਕ',
      portalRuralUrban: 'ਤਹਿਸੀਲ / ਸਬ-ਰਜਿਸਟਰਾਰ ਦਫ਼ਤਰ', docs: ['ਮਾਲਕੀ ਰਜਿਸਟਰੀ ਜਾਂ 5–7 ਸਾਲ ਦਾ ਕਿਰਾਇਆਨਾਮਾ', 'ਮਾਲਕ ਦਾ ਆਧਾਰ ਤੇ ਬਿਜਲੀ ਬਿੱਲ'], fee: 'ਸਟੈਂਪ ਡਿਊਟੀ (ਰਾਜ ਛੋਟ ਲਾਗੂ)',
    },
    elec: ['ਦੁਕਾਨ/ਫੈਕਟਰੀ ਦਾ ਤਾਜ਼ਾ ਬਿਜਲੀ ਬਿੱਲ (ਜਾਂ 3-ਫੇਜ਼ ਅਰਜ਼ੀ)', 'ਬਿਜਲੀ ਸਬਸਿਡੀ ਤੇ SPCB ਮਨਜ਼ੂਰੀ ਲਈ ਲਾਜ਼ਮੀ', 'ਪਤੇ ਦੀ ਤਸਦੀਕ ਵਿੱਚ ਮਦਦਗਾਰ', 'ਬਿਜਲੀ ਦਫ਼ਤਰ / ਪੋਰਟਲ', ['ਥਾਂ ਦਾ ਸਬੂਤ', 'ਮੀਟਰ/ਖਾਤਾ ਨੰਬਰ'], '₹0 (ਮੌਜੂਦਾ ਬਿੱਲ) / 7–15 ਦਿਨ'],
    catReason: (cat, pct) => `${cat} ਸ਼੍ਰੇਣੀ ਦੀ ਵਾਧੂ ਸਬਸਿਡੀ (+${pct}% ਰਾਜ ਟਾਪ-ਅੱਪ / PMEGP 25%–35%) ਲਈ ਲਾਜ਼ਮੀ`,
    catFee: '₹0–₹30 ਸੇਵਾ ਕੇਂਦਰ ਫੀਸ · 7–15 ਦਿਨ',
    catPortalSuffix: 'ਸੇਵਾ ਕੇਂਦਰ / ਤਹਿਸੀਲ ਦਫ਼ਤਰ',
    cats: {
      SC: ['ਵੈਧ ਅਨੁਸੂਚਿਤ ਜਾਤੀ (SC) ਸਰਟੀਫਿਕੇਟ', 'ਤਹਿਸੀਲਦਾਰ / SDM', ['ਆਧਾਰ', 'ਰਾਸ਼ਨ ਕਾਰਡ']],
      ST: ['ਵੈਧ ਅਨੁਸੂਚਿਤ ਜਨਜਾਤੀ (ST) ਸਰਟੀਫਿਕੇਟ', 'ਤਹਿਸੀਲਦਾਰ / ਭਲਾਈ ਵਿਭਾਗ', ['ਆਧਾਰ', 'ਪਰਿਵਾਰਕ ਰਿਕਾਰਡ']],
      OBC: ['ਵੈਧ OBC / ਪੱਛੜੀ ਸ਼੍ਰੇਣੀ (ਨਾਨ-ਕ੍ਰੀਮੀ ਲੇਅਰ) ਸਰਟੀਫਿਕੇਟ', 'ਤਹਿਸੀਲਦਾਰ / ਸੇਵਾ ਕੇਂਦਰ', ['ਆਧਾਰ', 'ਆਮਦਨ ਸਬੂਤ']],
      'Women-Owned (>=51%)': ['ਮਹਿਲਾ ਮਾਲਕੀ ਸਬੂਤ (≥51% ਹਿੱਸਾ)', 'ਬੈਂਕ / CA ਸਰਟੀਫਿਕੇਟ', ['ਮਹਿਲਾ ਪ੍ਰਮੋਟਰ ਆਧਾਰ ਤੇ ਪੈਨ']],
      'Divyangjan (PwD)': ['UDID ਕਾਰਡ / ਸਰਕਾਰੀ ਦਿਵਿਆਂਗ ਸਰਟੀਫਿਕੇਟ (≥40%)', 'CMO / ਸਿਵਲ ਸਰਜਨ', ['ਆਧਾਰ', 'ਮੈਡੀਕਲ ਰਿਪੋਰਟ']],
      'Ex-Servicemen': ['ਸਾਬਕਾ ਫ਼ੌਜੀ ਡਿਸਚਾਰਜ ਬੁੱਕ ਤੇ ਜ਼ਿਲ੍ਹਾ ਸੈਨਿਕ ਬੋਰਡ ID', 'ਜ਼ਿਲ੍ਹਾ ਸੈਨਿਕ ਭਲਾਈ ਬੋਰਡ', ['PPO / ਡਿਸਚਾਰਜ ਬੁੱਕ']],
      Minorities: ['ਘੱਟ ਗਿਣਤੀ ਭਾਈਚਾਰਾ ਸਰਟੀਫਿਕੇਟ', 'ਤਹਿਸੀਲਦਾਰ / ਘੱਟ ਗਿਣਤੀ ਵਿਭਾਗ', ['ਆਧਾਰ', 'ਪਤੇ ਦਾ ਸਬੂਤ']],
      'SHG / FPO / Cooperative': ['SHG / FPO / ਸਹਿਕਾਰੀ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਤੇ ਮੈਂਬਰ ਸੂਚੀ', 'ਨਾਬਾਰਡ / ਸਹਿਕਾਰੀ ਰਜਿਸਟਰਾਰ', ['ਉਪ-ਨਿਯਮ', 'ਮੈਂਬਰਾਂ ਦੇ ਆਧਾਰ/ਪੈਨ']],
    },
    entities: {
      prop: ['ਸੋਲ ਪ੍ਰੋਪਰਾਈਟਰਸ਼ਿਪ ਘੋਸ਼ਣਾ + ਫਰਮ ਦੀ ਮੋਹਰ', 'ਬੈਂਕ ਕਰੰਟ ਖਾਤਾ ਖੋਲ੍ਹਣ ਲਈ ਲਾਭਦਾਇਕ', 'ਲੈਟਰਹੈੱਡ ’ਤੇ ਦਸਤਖ਼ਤ', 'ਬੈਂਕ ਕਰੰਟ ਖਾਤਾ ਡੈਸਕ', ['ਆਧਾਰ ਤੇ ਪੈਨ', 'ਉਦਯਮ ਜਾਂ ਸ਼ਾਪ ਐਕਟ'], '₹0 · ਉਸੇ ਦਿਨ'],
      partner: ['ਰਜਿਸਟਰਡ ਪਾਰਟਨਰਸ਼ਿਪ ਡੀਡ ਤੇ ਫਰਮ ਦਾ PAN', 'ਪਾਰਟਨਰਸ਼ਿਪ ਖਾਤੇ ਤੇ CGTMSE ਲੋਨ ਲਈ ਲਾਜ਼ਮੀ', 'ਰਜਿਸਟਰਾਰ ਆਫ਼ ਫਰਮਜ਼', 'ਸਬ-ਰਜਿਸਟਰਾਰ ਦਫ਼ਤਰ', ['ਸਟੈਂਪ ਪੇਪਰ ਡੀਡ', 'ਮੁਨਾਫ਼ਾ ਹਿੱਸਾ'], 'ਸਟੈਂਪ ਡਿਊਟੀ + ₹1,000 · 7–14 ਦਿਨ'],
      llp: ['MCA LLP ਇਨਕਾਰਪੋਰੇਸ਼ਨ (COI), ਫਾਰਮ 3 ਤੇ DPIN', 'LLP ਬੈਂਕ ਖਾਤੇ ਤੇ ਲੋਨ ਲਈ ਲਾਜ਼ਮੀ', 'MCA ਮੰਤਰਾਲਾ', 'mca.gov.in', ['ਭਾਈਵਾਲਾਂ ਦੇ ਆਧਾਰ, ਪੈਨ, DSC'], '₹500–₹2,000 · 5–10 ਦਿਨ'],
      company: ['MCA COI, MOA, AOA, ਕੰਪਨੀ PAN/TAN ਤੇ ਬੋਰਡ ਮਤਾ', 'ਕੰਪਨੀ ਲੋਨ ਤੇ ਸਟਾਰਟਅੱਪ ਮਾਨਤਾ ਲਈ ਲਾਜ਼ਮੀ', 'MCA / ROC', 'mca.gov.in (SPICe+)', ['ਡਾਇਰੈਕਟਰਾਂ ਦੇ ਆਧਾਰ, ਪੈਨ, DIN, DSC'], 'SPICe+ (₹15L ਤੱਕ ₹0) · 5–10 ਦਿਨ'],
      coop: ['SHG / FPO / ਸਹਿਕਾਰੀ ਸਰਟੀਫਿਕੇਟ ਤੇ ਕਮੇਟੀ ਮਤਾ', 'ਸਮੂਹ ਲੋਨ ਤੇ ਸਬਸਿਡੀ ਲਈ ਲਾਜ਼ਮੀ', 'ਸਹਿਕਾਰੀ ਰਜਿਸਟਰਾਰ / SRLM', 'ਜ਼ਿਲ੍ਹਾ ਸਹਿਕਾਰੀ ਦਫ਼ਤਰ', ['ਉਪ-ਨਿਯਮ', 'ਮੈਂਬਰ ਸੂਚੀ'], '₹500–₹1,500 · 10–21 ਦਿਨ'],
    },
    udyam: ['ਉਦਯਮ MSME ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਸਰਟੀਫਿਕੇਟ (100% ਮੁਫ਼ਤ)', 'ਹਰ ਸਰਕਾਰੀ ਸਬਸਿਡੀ ਤੇ ਬਿਨਾਂ ਗਾਰੰਟੀ ਲੋਨ ਲਈ ਲਾਜ਼ਮੀ ਪਛਾਣ', 'MSME ਮੰਤਰਾਲਾ', 'udyamregistration.gov.in / CSC / DIC', ['ਆਧਾਰ + OTP', 'ਪੈਨ ਕਾਰਡ', 'ਬੈਂਕ IFSC', 'NIC ਕੋਡ'], '₹0 (ਮੁਫ਼ਤ) · ਤੁਰੰਤ ਸਰਟੀਫਿਕੇਟ'],
    stateDic: ['ਰਾਜ ਸਿੰਗਲ-ਵਿੰਡੋ / DIC ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਰਸੀਦ', 'ਰਾਜ ਪੂੰਜੀ ਤੇ ਵਿਆਜ ਸਬਸਿਡੀ ਪੱਕੀ ਕਰਨ ਲਈ ਲਾਜ਼ਮੀ', '₹0–₹1,000 · 3–7 ਦਿਨ', ['ਉਦਯਮ ਸਰਟੀਫਿਕੇਟ', 'ਥਾਂ ਦਾ ਕਾਗਜ਼', 'DPR ਸਾਰ']],
    shopAct: ['ਗ੍ਰਾਮ ਪੰਚਾਇਤ NOC / ਰਾਜ ਸ਼ਾਪ ਐਕਟ ਰਜਿਸਟ੍ਰੇਸ਼ਨ', 'ਸ਼ਾਪ ਐਕਟ ਤੇ ਨਗਰ ਨਿਗਮ/ਨਗਰ ਕੌਂਸਲ ਟ੍ਰੇਡ ਲਾਇਸੈਂਸ', 'ਕਾਰੋਬਾਰ ਸ਼ੁਰੂ ਕਰਨ ਦੇ 30 ਦਿਨਾਂ ਅੰਦਰ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਲਾਜ਼ਮੀ', 'ਗ੍ਰਾਮ ਪੰਚਾਇਤ / ਬਲਾਕ ਦਫ਼ਤਰ', 'ਕਿਰਤ ਵਿਭਾਗ ਤੇ ਨਗਰ ਨਿਗਮ', 'ਨਗਰ ਨਿਗਮ / ਰਾਜ ਪੋਰਟਲ', ['ਆਧਾਰ ਤੇ ਪੈਨ', 'ਕਿਰਾਇਆਨਾਮਾ', 'ਬੋਰਡ ਸਮੇਤ ਫੋਟੋ'], '₹100–₹1,500 · 3–10 ਦਿਨ'],
    gstin: ['GST ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਸਰਟੀਫਿਕੇਟ (GSTIN)', 'GSTN (ਰਾਜ ਕਰ ਵਿਭਾਗ)', 'gst.gov.in', ['ਆਧਾਰ ਤੇ ਪੈਨ ਈ-ਸਾਈਨ', 'ਕਿਰਾਇਆਨਾਮਾ ਤੇ ਬਿਜਲੀ ਬਿੱਲ', 'ਕੈਂਸਲ ਚੈੱਕ'], '₹0 ਪੋਰਟਲ ਫੀਸ · 3–7 ਦਿਨ'],
    spcb: ['ਪ੍ਰਦੂਸ਼ਣ ਕੰਟਰੋਲ ਬੋਰਡ — ਸਥਾਪਨਾ ਮਨਜ਼ੂਰੀ (CTE) / ਵ੍ਹਾਈਟ ਸ਼੍ਰੇਣੀ', 'ਫੈਕਟਰੀ ਸ਼ੁਰੂ ਕਰਨ ਤੇ ਸਬਸਿਡੀ ਤੋਂ ਪਹਿਲਾਂ ਲਾਜ਼ਮੀ', 'ਵ੍ਹਾਈਟ ਸ਼੍ਰੇਣੀ ਲਈ ਸਿਰਫ਼ ਆਨਲਾਈਨ ਸੂਚਨਾ ਕਾਫ਼ੀ', ['ਸਾਈਟ ਨਕਸ਼ਾ', 'ਮਸ਼ੀਨਾਂ ਤੇ ਕਚਰਾ ਯੋਜਨਾ', 'ਉਦਯਮ'], '₹500–₹5,000 · 15–30 ਦਿਨ'],
    fssai: ['FSSAI ਬੇਸਿਕ ਫੂਡ ਰਜਿਸਟ੍ਰੇਸ਼ਨ (ਵਿਕਰੀ ≤ ₹12L)', 'FSSAI ਰਾਜ ਫੂਡ ਲਾਇਸੈਂਸ (ਵਿਕਰੀ > ₹12L)', 'ਖਾਣ-ਪੀਣ ਦਾ ਸਾਮਾਨ ਵੇਚਣ ਤੇ PMFME ਸਬਸਿਡੀ ਤੋਂ ਪਹਿਲਾਂ 100% ਲਾਜ਼ਮੀ', 'foscos.fssai.gov.in', ['ਆਧਾਰ ਤੇ ਫੋਟੋ', 'ਯੂਨਿਟ ਨਕਸ਼ਾ ਤੇ ਪਾਣੀ ਰਿਪੋਰਟ', 'ਖਾਧ ਪਦਾਰਥ ਸੂਚੀ'], '₹100/ਸਾਲ (7 ਦਿਨ) | ₹2,000–₹5,000/ਸਾਲ (15–30 ਦਿਨ)'],
    pmfme: ['ODOP ਉਤਪਾਦ ਤਸਦੀਕ ਤੇ ਲੀਗਲ ਮੈਟ੍ਰੋਲੋਜੀ (ਤੋਲ) ਰਜਿਸਟ੍ਰੇਸ਼ਨ', '35% PMFME ਸਬਸਿਡੀ ਤੇ ਪੈਕੇਜਿੰਗ ਲਈ ਜ਼ਰੂਰੀ', 'pmfme.mofpi.gov.in', ['ਵਜ਼ਨ ਤੇ MRP ਲੇਬਲ', 'ਕੰਡੇ ਦੀ ਮੋਹਰ ਰਸੀਦ'], '₹500–₹1,000 · 7–15 ਦਿਨ'],
    factoryPower: ['ਫੈਕਟਰੀ ਸੁਰੱਖਿਆ ਤੇ 3-ਫੇਜ਼ ਬਿਜਲੀ ਲੋਡ ਮਨਜ਼ੂਰੀ', 'ਬਿਜਲੀ ਸਬਸਿਡੀ ਤੋਂ ਪਹਿਲਾਂ ਲਾਜ਼ਮੀ', 'ਰਾਜ ਕਿਰਤ ਤੇ ਬਿਜਲੀ ਪੋਰਟਲ', ['ਮੋਟਰ kW ਸੂਚੀ', 'ਫਲੋਰ ਪਲਾਨ', 'ਅੱਗ ਬੁਝਾਊ ਪ੍ਰਬੰਧ'], '₹500–₹3,000 · 15–21 ਦਿਨ'],
    textileZed: ['ਡਾਈਂਗ ETP ਪ੍ਰਬੰਧ + ਮੁਫ਼ਤ MSME ZED ਕਾਂਸੀ ਸਰਟੀਫਿਕੇਟ', 'ਰੰਗਾਈ ਲਈ ETP ਲਾਜ਼ਮੀ; ਸਿਲਾਈ ਯੂਨਿਟ ਲਈ ਵ੍ਹਾਈਟ NOC', 'zed.msme.gov.in', ['ਉਦਯਮ ਸਰਟੀਫਿਕੇਟ', 'ਮਸ਼ੀਨ ਬਿੱਲ', 'ਯੂਨਿਟ ਫੋਟੋ'], 'Micro ਲਈ ZED 100% ਮੁਫ਼ਤ · 5–10 ਦਿਨ'],
    evBis: ['AIS-156 / BIS ਟੈਸਟ ਮਨਜ਼ੂਰੀ ਤੇ CPCB ਬੈਟਰੀ EPR ਰਜਿਸਟ੍ਰੇਸ਼ਨ', 'ਵਿਕਰੀ ਤੋਂ ਪਹਿਲਾਂ ਬੈਟਰੀ ਸੁਰੱਖਿਆ ਤੇ EPR ਲਾਜ਼ਮੀ', 'BIS / ARAI ਅਤੇ CPCB', ['ਬੈਟਰੀ ਵੇਰਵਾ', 'ਲੈਬ ਰਿਪੋਰਟ', 'GSTIN ਤੇ ਉਦਯਮ'], 'ਪੋਰਟਲ ਫੀਸ · 20–45 ਦਿਨ'],
    itEsdm: ['BIS ਰਜਿਸਟ੍ਰੇਸ਼ਨ (ਹਾਰਡਵੇਅਰ) / GeM SaaS ਤੇ IPR', 'ਹਾਰਡਵੇਅਰ ਲਈ BIS ਲਾਜ਼ਮੀ; ਸਾਫਟਵੇਅਰ ਲਈ GeM ਕਾਫ਼ੀ', 'BIS / Startup India / GeM', ['ਉਦਯਮ + ਪੈਨ', 'ਸੇਵਾ ਸੂਚੀ', 'ਕੈਂਸਲ ਚੈੱਕ'], 'GeM ₹0 · 2–7 ਦਿਨ'],
    artisan: ['ਪੀਐਮ ਵਿਸ਼ਵਕਰਮਾ / ਕਾਰੀਗਰ ਪਛਾਣ ਪੱਤਰ', '5% ਵਿਆਜ ਲੋਨ ਤੇ ₹15,000 ਟੂਲਕਿੱਟ ਲਈ ਲਾਜ਼ਮੀ', 'MSME ਮੰਤਰਾਲਾ', ['CSC ’ਤੇ ਆਧਾਰ ਬਾਇਓਮੈਟ੍ਰਿਕ', 'ਪਾਸਬੁੱਕ'], '₹0 ਮੁਫ਼ਤ · 7–15 ਦਿਨ'],
    serviceGem: ['GeM ਸੇਵਾ ਵਿਕਰੇਤਾ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਤੇ ਸਥਾਨਕ ਮਨਜ਼ੂਰੀ', 'ਬਿਨਾਂ EMD 25% ਸਰਕਾਰੀ ਖਰੀਦ ਕੋਟੇ ਦਾ ਲਾਭ', 'Government e-Marketplace (GeM)', ['ਉਦਯਮ ਨੰਬਰ', 'ਆਧਾਰ/ਪੈਨ', 'ਸੇਵਾ ਰੇਟ ਸੂਚੀ'], '₹0 · ਤੁਰੰਤ'],
    tradeWeights: ['ਲੀਗਲ ਮੈਟ੍ਰੋਲੋਜੀ ਤੋਲ ਕੰਡਾ ਜਾਂਚ ਤੇ ਪਰਚੂਨ ਮਨਜ਼ੂਰੀ', 'ਤੋਲ ਕੇ ਸਾਮਾਨ ਵੇਚਣ ਲਈ ਕੰਡੇ ’ਤੇ ਸਰਕਾਰੀ ਮੋਹਰ ਲਾਜ਼ਮੀ', 'ਰਾਜ ਤੋਲ-ਮਾਪ ਵਿਭਾਗ', ['ਕੰਡਾ ਖਰੀਦ ਬਿੱਲ', 'ਸ਼ਾਪ ਐਕਟ'], '₹200–₹1,000 · 3–7 ਦਿਨ'],
    machineryQuote: ['ਮਸ਼ੀਨ ਵਿਕਰੇਤਾ ਦਾ ਪੱਕਾ GST ਕੋਟੇਸ਼ਨ (HSN ਕੋਡ ਸਮੇਤ)', 'ਟਰਮ ਲੋਨ ਤੇ ਸਬਸਿਡੀ ਪਾਸ ਕਰਵਾਉਣ ਲਈ ਲਾਜ਼ਮੀ', 'GST ਰਜਿਸਟਰਡ ਮਸ਼ੀਨ ਡੀਲਰ', 'ਫਰਮ ਦੇ ਨਾਂ ’ਤੇ ਮੋਹਰ-ਦਸਤਖ਼ਤ ਵਾਲਾ ਕੋਟੇਸ਼ਨ', ['ਫਰਮ ਦਾ ਨਾਮ ਤੇ ਪਤਾ', 'ਮਸ਼ੀਨ ਮਾਡਲ ਤੇ ਵਾਰੰਟੀ'], '₹0 · 1–3 ਦਿਨ'],
    dprCibil: ['5-ਸਾਲਾ ਬੈਂਕੇਬਲ DPR (DSCR) + CGTMSE ਬਿਨਾਂ ਗਾਰੰਟੀ ਨੋਟ', 'ਜਨਸਮਰਥ / CGTMSE ਲੋਨ ਤੇ CIBIL (≥700) ਲਈ ਲਾਜ਼ਮੀ', 'ਬੈਂਕ / ਜਨਸਮਰਥ / CGTMSE ਟਰੱਸਟ', ['ਉਦਯਮਸੇਤੂ ਮਾਡਿਊਲ 2 DPR', '6 ਮਹੀਨੇ ਬੈਂਕ ਸਟੇਟਮੈਂਟ', 'RBI ₹10L ਨਿਯਮ'], 'RSETI ਸਿਖਲਾਈ ਮੁਫ਼ਤ · 7–15 ਦਿਨ'],
    speechFn: (st, sec, ent, t, mand, ready, pend, titles) =>
      `${st} ਵਿੱਚ ${sec} (${ent}) ਲਈ ਕੁੱਲ ${t} ਦਸਤਾਵੇਜ਼ਾਂ ਵਿੱਚੋਂ ${mand} ਲਾਜ਼ਮੀ ਹਨ। ਇਸ ਵੇਲੇ ${ready} ਤਿਆਰ ਹਨ ਅਤੇ ${pend} ਲਾਜ਼ਮੀ ਦਸਤਾਵੇਜ਼ ਬਾਕੀ ਹਨ। ਮੁੱਖ ਕਾਗਜ਼ਾਤ: ${titles.join(', ')}।`,
  }),

  or: buildPackFromStrings({
    serviceOrTradeLabel: 'ସେବା/ବ୍ୟବସାୟ',
    goodsMfgLabel: 'ଉତ୍ପାଦନ (Goods)',
    gstMandatoryText: 'କାରବାର ସୀମା ଅନୁସାରେ GSTIN ପଞ୍ଜୀକରଣ ଆଇନତଃ ବାଧ୍ୟତାମୂଳକ।',
    gstRecommendedText: 'ରାଜ୍ୟ SGST ରିଫଣ୍ଡ ଓ ମେସିନ୍ GST କ୍ରେଡିଟ୍ ପାଇଁ GSTIN ଆବଶ୍ୟକ।',
    gstNoteTemplate: (st, mode, thr, sales, capex, statusText) =>
      `${st} ରେ ${mode} ସୀମା ବାର୍ଷିକ ₹${thr} ଲକ୍ଷ; ବିକ୍ରୟ ₹${sales}L ଓ ପୁଞ୍ଜି ₹${capex}L ହୋଇଥିବାରୁ ${statusText}`,
    sec1: ['ବାଧ୍ୟତାମୂଳକ ପରିଚୟ ଓ KYC କାଗଜପତ୍ର', 'ବର୍ଗ ଅନୁସାରେ ପ୍ରସ୍ତୁତ'],
    sec2: ['ବାଧ୍ୟତାମୂଳକ ବ୍ୟବସାୟ ଓ ରାଜ୍ୟ ପଞ୍ଜୀକରଣ', 'ରାଜ୍ୟ ଓ କେନ୍ଦ୍ର ପୋର୍ଟାଲ୍ ପଞ୍ଜୀକରଣ'],
    sec3: ['କ୍ଷେତ୍ର ଅନୁମତି ଓ ପ୍ରଦୂଷଣ ବୋର୍ଡ NOC', 'କ୍ଷେତ୍ରଭିତ୍ତିକ ଅନୁମୋଦନ'],
    sec4: ['ବ୍ୟାଙ୍କ ଋଣ ଓ ସବସିଡି ଫାଇଲ୍ କାଗଜପତ୍ର', 'ଋଣ ମୂଲ୍ୟାଙ୍କନ ଦସ୍ତାବିଜ'],
    aadhaar: ['ପ୍ରୋମୋଟରଙ୍କ ଆଧାର କାର୍ଡ (ସକ୍ରିୟ ମୋବାଇଲ୍ OTP ସହିତ)', 'ଉଦ୍ୟମ, ଜନସମର୍ଥ ଓ DBT ସବସିଡି ପାଇଁ ପ୍ରତି ରାଜ୍ୟରେ ବାଧ୍ୟତାମୂଳକ', 'ଆଧାର ସେବା କେନ୍ଦ୍ର / Mo Seba Kendra / CSC', ['ମୂଳ ଆଧାର ନମ୍ବର', 'OTP ପାଇଁ ଲିଙ୍କ୍ ମୋବାଇଲ୍'], 'ମାଗଣା (ମୋବାଇଲ୍ ଲିଙ୍କ୍ ₹୫୦ · ୨–୫ ଦିନ)'],
    pan: ['ପ୍ରୋମୋଟର୍ PAN କାର୍ଡ + ୪ଟି ପାସପୋର୍ଟ ଫଟୋ', 'ସମସ୍ତ ଅଂଶୀଦାର/ନିର୍ଦ୍ଦେଶକଙ୍କ PAN + ୪ଟି ଫଟୋ', 'ଉଦ୍ୟମ, କରେଣ୍ଟ ଆକାଉଣ୍ଟ ଓ CIBIL ଯାଞ୍ଚ ପାଇଁ ବାଧ୍ୟତାମୂଳକ', 'ଇ-PAN ପୋର୍ଟାଲ୍ / CSC', ['ଆଧାର କାର୍ଡ', 'ଜନ୍ମ ତାରିଖ ପ୍ରମାଣ', '୪ଟି ଫଟୋ'], '₹୧୦୭ ସରକାରୀ ଫି (୪୮ ଘଣ୍ଟାରେ ଇ-PAN)'],
    bank: ['NPCI-ଆଧାର ଲିଙ୍କ୍ ବ୍ୟାଙ୍କ ଖାତା, ପାସବୁକ୍ ଓ କ୍ୟାନ୍ସେଲ୍ ଚେକ୍', 'ସବସିଡି (DBT) ଓ ଋଣ ପାଇବା ପାଇଁ NPCI ଲିଙ୍କ୍ ବାଧ୍ୟତାମୂଳକ', 'ନିକଟସ୍ଥ ବ୍ୟାଙ୍କ ଶାଖା', 'ବ୍ୟାଙ୍କରେ NPCI DBT ଫର୍ମ ଦାଖଲ କରନ୍ତୁ', ['ଆଧାର + ପାନ୍ ନକଲ', '୨ଟି ଫଟୋ', 'ଉଦ୍ୟମ ସାର୍ଟିଫିକେଟ୍'], '₹୦ ଖାତା · ସେହି ଦିନ NPCI ଲିଙ୍କ୍'],
    premises: {
      indTitle: 'ଶିଳ୍ପାଞ୍ଚଳ ଆବଣ୍ଟନ / ଲିଜ୍ ପତ୍ର', indReason: 'ଜମି ଓ ଷ୍ଟାମ୍ପ ଡ୍ୟୁଟି ରିହାତି ପାଇଁ ବାଧ୍ୟତାମୂଳକ',
      ruralTitle: 'ପଞ୍ଜୀକୃତ ଜମି/ଦୋକାନ ଭଡ଼ା ଚୁକ୍ତି (୫–୭ ବର୍ଷ) + ଗ୍ରାମୀଣ ପ୍ରମାଣପତ୍ର', ruralReason: 'ଗ୍ରାମୀଣ ୨୫%–୩୫% PMEGP ସବସିଡି ପାଇଁ ବାଧ୍ୟତାମୂଳକ',
      urbanTitle: 'ପଞ୍ଜୀକୃତ ଦୋକାନ/କାରଖାନା ଭଡ଼ା ଚୁକ୍ତି (ମାଲିକ NOC) କିମ୍ବା ଦଲିଲ', urbanReason: 'ସପ୍ ଆକ୍ଟ, GSTIN ଓ ଉଦ୍ୟମ ଠିକଣା ପ୍ରମାଣ ପାଇଁ ବାଧ୍ୟତାମୂଳକ',
      authInd: 'ରାଜ୍ୟ ଶିଳ୍ପ ଭିତ୍ତିଭୂମି ଉନ୍ନୟନ ନିଗମ', authRural: 'ସବ୍-ରେଜିଷ୍ଟ୍ରାର / ତହସିଲଦାର / ଗ୍ରାମ ପଞ୍ଚାୟତ', authUrban: 'ସବ୍-ରେଜିଷ୍ଟ୍ରାର / ଜମି ମାଲିକ',
      portalRuralUrban: 'ତହସିଲ୍ / ସବ୍-ରେଜିଷ୍ଟ୍ରାର କାର୍ଯ୍ୟାଳୟ', docs: ['ମାଲିକାନା ଦଲିଲ କିମ୍ବା ୫–୭ ବର୍ଷର ଚୁକ୍ତି', 'ମାଲିକଙ୍କ ଆଧାର ଓ ବିଦ୍ୟୁତ୍ ବିଲ୍'], fee: 'ଷ୍ଟାମ୍ପ ଡ୍ୟୁଟି (ରାଜ୍ୟ ରିହାତି ଲାଗୁ)',
    },
    elec: ['ଦୋକାନ/କାରଖାନାର ସଦ୍ୟତମ ବିଦ୍ୟୁତ୍ ବିଲ୍ (କିମ୍ବା ୩-ଫେଜ୍ ଆବେଦନ)', 'ବିଦ୍ୟୁତ୍ ସବସିଡି ଓ SPCB ମଞ୍ଜୁରୀ ପାଇଁ ବାଧ୍ୟତାମୂଳକ', 'ଠିକଣା ଯାଞ୍ଚରେ ସହାୟକ', 'ବିଦ୍ୟୁତ୍ କାର୍ଯ୍ୟାଳୟ / ପୋର୍ଟାଲ୍', ['ସ୍ଥାନ କାଗଜପତ୍ର', 'କଞ୍ଜ୍ୟୁମର ନମ୍ବର'], '₹୦ (ଚାଲୁ ବିଲ୍) / ୭–୧୫ ଦିନ'],
    catReason: (cat, pct) => `${cat} ବର୍ଗର ଅତିରିକ୍ତ ସବସିଡି (+${pct}% ରାଜ୍ୟ ଟପ୍-ଅପ୍ / PMEGP ୨୫%–୩୫%) ପାଇଁ ବାଧ୍ୟତାମୂଳକ`,
    catFee: '₹୦–₹୩୦ ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ ଫି · ୭–୧୫ ଦିନ',
    catPortalSuffix: 'ମୋ ସେବା କେନ୍ଦ୍ର / ତହସିଲ୍ କାର୍ଯ୍ୟାଳୟ',
    cats: {
      SC: ['ବୈଧ ଅନୁସୂଚିତ ଜାତି (SC) ପ୍ରମାଣପତ୍ର', 'ତହସିଲଦାର / ରାଜସ୍ୱ ବିଭାଗ', ['ଆଧାର', 'ରାସନ କାର୍ଡ']],
      ST: ['ବୈଧ ଅନୁସୂଚିତ ଜନଜାତି (ST) ପ୍ରମାଣପତ୍ର', 'ତହସିଲଦାର / ଆଦିବାସୀ କଲ୍ୟାଣ', ['ଆଧାର', 'ଜମି/ବଂଶାବଳୀ']],
      OBC: ['ବୈଧ SEBC / OBC (ନନ୍-କ୍ରିମି ଲେୟାର) ପ୍ରମାଣପତ୍ର', 'ତହସିଲଦାର / ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ', ['ଆଧାର', 'ଆୟ ପ୍ରମାଣପତ୍ର']],
      'Women-Owned (>=51%)': ['ମହିଳା ମାଲିକାନା ପ୍ରମାଣ (≥୫୧% ଅଂଶ)', 'ବ୍ୟାଙ୍କ / CA ସାର୍ଟିଫିକେଟ୍', ['ମହିଳା ପ୍ରୋମୋଟର ଆଧାର ଓ ପାନ୍']],
      'Divyangjan (PwD)': ['UDID କାର୍ଡ / ସରକାରୀ ଦିବ୍ୟାଙ୍ଗ ପ୍ରମାଣପତ୍ର (≥୪୦%)', 'CDMO / ମେଡିକାଲ୍ ବୋର୍ଡ', ['ଆଧାର', 'ମେଡିକାଲ୍ ରିପୋର୍ଟ']],
      'Ex-Servicemen': ['ପୂର୍ବତନ ସୈନିକ ଡିସଚାର୍ଜ ବୁକ୍ ଓ ଜିଲ୍ଲା ସୈନିକ ବୋର୍ଡ ID', 'ଜିଲ୍ଲା ସୈନିକ କଲ୍ୟାଣ ବୋର୍ଡ', ['PPO / ଡିସଚାର୍ଜ ବୁକ୍']],
      Minorities: ['ସଂଖ୍ୟାଲଘୁ ସମ୍ପ୍ରଦାୟ ପ୍ରମାଣପତ୍ର', 'ତହସିଲଦାର / ସଂଖ୍ୟାଲଘୁ ବିଭାଗ', ['ଆଧାର', 'ଠିକଣା ପ୍ରମାଣ']],
      'SHG / FPO / Cooperative': ['SHG / FPO / ସମବାୟ ପଞ୍ଜୀକରଣ ଓ ସଦସ୍ୟ ତାଲିକା', 'ନାବାର୍ଡ / ସମବାୟ ନିବନ୍ଧକ', ['ଉପନିୟମ', 'ସଦସ୍ୟଙ୍କ ଆଧାର/ପାନ୍']],
    },
    entities: {
      prop: ['ସୋଲ୍ ପ୍ରୋପ୍ରାଇଟରଶିପ୍ ଘୋଷଣା + ଫର୍ମର ରବର ଷ୍ଟାମ୍ପ', 'ବ୍ୟାଙ୍କ କରେଣ୍ଟ ଆକାଉଣ୍ଟ ଖୋଲିବା ପାଇଁ ଉପଯୋଗୀ', 'ଲେଟରହେଡରେ ସ୍ୱ-ସ୍ୱାକ୍ଷର', 'ବ୍ୟାଙ୍କ କରେଣ୍ଟ ଆକାଉଣ୍ଟ ଡେସ୍କ', ['ଆଧାର ଓ ପାନ୍', 'ଉଦ୍ୟମ କିମ୍ବା ସପ୍ ଆକ୍ଟ'], '₹୦ · ସେହି ଦିନ'],
      partner: ['ପଞ୍ଜୀକୃତ ଅଂଶୀଦାରୀ ଚୁକ୍ତି (Deed) ଓ ଫର୍ମର PAN', 'ଅଂଶୀଦାରୀ ଆକାଉଣ୍ଟ ଓ CGTMSE ଋଣ ପାଇଁ ବାଧ୍ୟତାମୂଳକ', 'ରେଜିଷ୍ଟ୍ରାର ଅଫ୍ ଫର୍ମସ୍', 'ସବ୍-ରେଜିଷ୍ଟ୍ରାର କାର୍ଯ୍ୟାଳୟ', ['ଷ୍ଟାମ୍ପ ପେପର ଚୁକ୍ତି', 'ଲାଭ ଅଂଶ'], 'ଷ୍ଟାମ୍ପ ଡ୍ୟୁଟି + ₹୧,୦୦୦ · ୭–୧୪ ଦିନ'],
      llp: ['MCA LLP ଇନକର୍ପୋରେସନ୍ (COI), ଫର୍ମ ୩ ଓ DPIN', 'LLP ବ୍ୟାଙ୍କ ଆକାଉଣ୍ଟ ଓ ଋଣ ପାଇଁ ବାଧ୍ୟତାମୂଳକ', 'MCA ମନ୍ତ୍ରଣାଳୟ', 'mca.gov.in', ['ଅଂଶୀଦାରଙ୍କ ଆଧାର, ପାନ୍, DSC'], '₹୫୦୦–₹୨,୦୦୦ · ୫–୧୦ ଦିନ'],
      company: ['MCA COI, MOA, AOA, କମ୍ପାନୀ PAN/TAN ଓ ବୋର୍ଡ ପ୍ରସ୍ତାବ', 'କମ୍ପାନୀ ଋଣ ଓ ଷ୍ଟାର୍ଟଅପ୍ ସ୍ୱୀକୃତି ପାଇଁ ବାଧ୍ୟତାମୂଳକ', 'MCA / ROC', 'mca.gov.in (SPICe+)', ['ନିର୍ଦ୍ଦେଶକଙ୍କ ଆଧାର, ପାନ୍, DIN, DSC'], 'SPICe+ (₹୧୫L ପର୍ଯ୍ୟନ୍ତ ₹୦) · ୫–୧୦ ଦିନ'],
      coop: ['SHG / FPO / ସମବାୟ ପ୍ରମାଣପତ୍ର ଓ କମିଟି ପ୍ରସ୍ତାବ', 'ଗୋଷ୍ଠୀ ଋଣ ଓ ସବସିଡି ପାଇଁ ବାଧ୍ୟତାମୂଳକ', 'ସମବାୟ ନିବନ୍ଧକ / OLM', 'ଜିଲ୍ଲା ସମବାୟ କାର୍ଯ୍ୟାଳୟ', ['ଉପନିୟମ', 'ସଦସ୍ୟ ତାଲିକା'], '₹୫୦୦–₹୧,୫୦୦ · ୧୦–୨୧ ଦିନ'],
    },
    udyam: ['ଉଦ୍ୟମ MSME ପଞ୍ଜୀକରଣ ପ୍ରମାଣପତ୍ର (୧୦୦% ମାଗଣା)', 'ସମସ୍ତ ସରକାରୀ ସବସିଡି ଓ ବିନା ବନ୍ଧକ ଋଣ ପାଇଁ ବାଧ୍ୟତାମୂଳକ ପରିଚୟ', 'MSME ମନ୍ତ୍ରଣାଳୟ', 'udyamregistration.gov.in / CSC / DIC', ['ଆଧାର + OTP', 'ପାନ୍ କାର୍ଡ', 'ବ୍ୟାଙ୍କ IFSC', 'NIC କୋଡ୍'], '₹୦ (ମାଗଣା) · ତୁରନ୍ତ ପ୍ରମାଣପତ୍ର'],
    stateDic: ['ରାଜ୍ୟ ସିଙ୍ଗଲ୍-ୱିଣ୍ଡୋ / DIC ପଞ୍ଜୀକରଣ ରସିଦ', 'ରାଜ୍ୟ ପୁଞ୍ଜି ଓ ସୁଧ ସବସିଡି ପାଇବା ପାଇଁ ବାଧ୍ୟତାମୂଳକ', '₹୦–₹୧,୦୦୦ · ୩–୭ ଦିନ', ['ଉଦ୍ୟମ ସାର୍ଟିଫିକେଟ୍', 'ସ୍ଥାନ ପ୍ରମାଣ', 'DPR ସାରାଂଶ']],
    shopAct: ['ଗ୍ରାମ ପଞ୍ଚାୟତ NOC / ରାଜ୍ୟ ସପ୍ ଆକ୍ଟ ପଞ୍ଜୀକରଣ', 'ସପ୍ ଆକ୍ଟ ଓ ପୌରପାଳିକା ବାଣିଜ୍ୟ ଲାଇସେନ୍ସ', 'ବ୍ୟବସାୟ ଆରମ୍ଭର ୩୦ ଦିନ ମଧ୍ୟରେ ପଞ୍ଜୀକରଣ ବାଧ୍ୟତାମୂଳକ', 'ଗ୍ରାମ ପଞ୍ଚାୟତ / ବ୍ଲକ୍ କାର୍ଯ୍ୟାଳୟ', 'ଶ୍ରମ ବିଭାଗ ଓ ପୌରପାଳିକା', 'ପୌରପାଳିକା / ରାଜ୍ୟ ପୋର୍ଟାଲ୍', ['ଆଧାର ଓ ପାନ୍', 'ଭଡ଼ା ଚୁକ୍ତି', 'ବୋର୍ଡ ଫଟୋ'], '₹୧୦୦–₹୧,୫୦୦ · ୩–୧୦ ଦିନ'],
    gstin: ['GST ପଞ୍ଜୀକରଣ ପ୍ରମାଣପତ୍ର (GSTIN)', 'GSTN (ରାଜ୍ୟ ବାଣିଜ୍ୟ କର ବିଭାଗ)', 'gst.gov.in', ['ଆଧାର ଓ ପାନ୍ ଇ-ସାଇନ୍', 'ଭଡ଼ା ଚୁକ୍ତି ଓ ବିଦ୍ୟୁତ୍ ବିଲ୍', 'କ୍ୟାନ୍ସେଲ୍ ଚେକ୍'], '₹୦ ପୋର୍ଟାଲ୍ ଫି · ୩–୭ ଦିନ'],
    spcb: ['ପ୍ରଦୂଷଣ ନିୟନ୍ତ୍ରଣ ବୋର୍ଡ — ସ୍ଥାପନା ସମ୍ମତି (CTE) / ହ୍ୱାଇଟ୍ ବର୍ଗ', 'କାରଖାନା ଆରମ୍ଭ ଓ ସବସିଡି ପୂର୍ବରୁ ବାଧ୍ୟତାମୂଳକ', 'ହ୍ୱାଇଟ୍ ବର୍ଗ ପାଇଁ କେବଳ ଅନଲାଇନ୍ ସୂଚନା ଯଥେଷ୍ଟ', ['ସାଇଟ୍ ନକ୍ସା', 'ମେସିନ୍ ଓ ବର୍ଜ୍ୟ ଯୋଜନା', 'ଉଦ୍ୟମ'], '₹୫୦୦–₹୫,୦୦୦ · ୧୫–୩୦ ଦିନ'],
    fssai: ['FSSAI ବେସିକ୍ ଫୁଡ୍ ପଞ୍ଜୀକରଣ (ବିକ୍ରୟ ≤ ₹୧୨L)', 'FSSAI ରାଜ୍ୟ ଫୁଡ୍ ଲାଇସେନ୍ସ (ବିକ୍ରୟ > ₹୧୨L)', 'ଖାଦ୍ୟ ଦ୍ରବ୍ୟ ବିକ୍ରୟ ଓ PMFME ସବସିଡି ପୂର୍ବରୁ ୧୦୦% ବାଧ୍ୟତାମୂଳକ', 'foscos.fssai.gov.in', ['ଆଧାର ଓ ଫଟୋ', 'ୟୁନିଟ୍ ନକ୍ସା ଓ ଜଳ ପରୀକ୍ଷା', 'ଖାଦ୍ୟ ତାଲିକା'], '₹୧୦୦/ବର୍ଷ (୭ ଦିନ) | ₹୨,୦୦୦–₹୫,୦୦୦/ବର୍ଷ (୧୫–୩୦ ଦିନ)'],
    pmfme: ['ODOP ଉତ୍ପାଦ ଯାଞ୍ଚ ଓ ଓଜନ-ମାପ (Legal Metrology) ପଞ୍ଜୀକରଣ', '୩୫% PMFME ସବସିଡି ଓ ପ୍ୟାକେଜିଂ ପାଇଁ ଆବଶ୍ୟକ', 'pmfme.mofpi.gov.in', ['ଓଜନ ଓ MRP ଲେବଲ୍', 'ନିକିତି ରସିଦ'], '₹୫୦୦–₹୧,୦୦୦ · ୭–୧୫ ଦିନ'],
    factoryPower: ['କାରଖାନା ସୁରକ୍ଷା ଓ ୩-ଫେଜ୍ ବିଦ୍ୟୁତ୍ ଲୋଡ୍ ଅନୁମତି', 'ବିଦ୍ୟୁତ୍ ସବସିଡି ପୂର୍ବରୁ ବାଧ୍ୟତାମୂଳକ', 'ରାଜ୍ୟ ଶ୍ରମ ଓ ବିଦ୍ୟୁତ୍ ପୋର୍ଟାଲ୍', ['ମୋଟର kW ତାଲିକା', 'ଫ୍ଲୋର ପ୍ଲାନ୍', 'ଅଗ୍ନି ନିରାପତ୍ତା'], '₹୫୦୦–₹୩,୦୦୦ · ୧୫–୨୧ ଦିନ'],
    textileZed: ['ଡାଇଙ୍ଗ୍ ETP ବ୍ୟବସ୍ଥା + ମାଗଣା MSME ZED ବ୍ରୋଞ୍ଜ ସାର୍ଟିଫିକେଟ୍', 'ରଙ୍ଗ କାମ ପାଇଁ ETP ବାଧ୍ୟତାମୂଳକ; ସିଲେଇ ପାଇଁ ହ୍ୱାଇଟ୍ NOC', 'zed.msme.gov.in', ['ଉଦ୍ୟମ ସାର୍ଟିଫିକେଟ୍', 'ମେସିନ୍ ବିଲ୍', 'ୟୁନିଟ୍ ଫଟୋ'], 'Micro ପାଇଁ ZED ୧୦୦% ମାଗଣା · ୫–୧୦ ଦିନ'],
    evBis: ['AIS-156 / BIS ପରୀକ୍ଷା ଅନୁମୋଦନ ଓ CPCB ବ୍ୟାଟେରୀ EPR ପଞ୍ଜୀକରଣ', 'ବିକ୍ରୟ ପୂର୍ବରୁ ବ୍ୟାଟେରୀ ସୁରକ୍ଷା ଓ EPR ବାଧ୍ୟତାମୂଳକ', 'BIS / ARAI ଓ CPCB', ['ବ୍ୟାଟେରୀ ତଥ୍ୟ', 'ଲ୍ୟାବ୍ ରିପୋର୍ଟ', 'GSTIN ଓ ଉଦ୍ୟମ'], 'ପୋର୍ଟାଲ୍ ଫି · ୨୦–୪୫ ଦିନ'],
    itEsdm: ['BIS ପଞ୍ଜୀକରଣ (ହାର୍ଡୱେର) / GeM SaaS ଓ IPR', 'ହାର୍ଡୱେର ପାଇଁ BIS ବାଧ୍ୟତାମୂଳକ; ସଫ୍ଟୱେର ପାଇଁ GeM ଯଥେଷ୍ଟ', 'BIS / Startup India / GeM', ['ଉଦ୍ୟମ + ପାନ୍', 'ସେବା ତାଲିକା', 'କ୍ୟାନ୍ସେଲ୍ ଚେକ୍'], 'GeM ₹୦ · ୨–୭ ଦିନ'],
    artisan: ['ପିଏମ୍ ବିଶ୍ୱକର୍ମା / କାରିଗର ପରିଚୟ ପତ୍ର', '୫% ସୁଧ ଋଣ ଓ ₹୧୫,୦୦୦ ଟୁଲକିଟ୍ ପାଇଁ ବାଧ୍ୟତାମୂଳକ', 'MSME ମନ୍ତ୍ରଣାଳୟ', ['CSC ରେ ଆଧାର ବାୟୋମେଟ୍ରିକ୍', 'ପାସବୁକ୍'], '₹୦ ମାଗଣା · ୭–୧୫ ଦିନ'],
    serviceGem: ['GeM ସେବା ବିକ୍ରେତା ପଞ୍ଜୀକରଣ ଓ ସ୍ଥାନୀୟ ଅନୁମତି', 'ବିନା EMD ରେ ୨୫% ସରକାରୀ କ୍ରୟ କୋଟା', 'Government e-Marketplace (GeM)', ['ଉଦ୍ୟମ ନମ୍ବର', 'ଆଧାର/ପାନ୍', 'ସେବା ମୂଲ୍ୟ ତାଲିକା'], '₹୦ · ତୁରନ୍ତ'],
    tradeWeights: ['ଲିଗାଲ୍ ମେଟ୍ରୋଲୋଜି ନିକିତି ଯାଞ୍ଚ ଓ ଖୁଚୁରା ଅନୁମତି', 'ଓଜନ କରି ସାମଗ୍ରୀ ବିକିବାକୁ ନିକିତି ମୋହର ବାଧ୍ୟତାମୂଳକ', 'ରାଜ୍ୟ ଓଜନ ଓ ମାପ ବିଭାଗ', ['ନିକିତି ବିଲ୍', 'ସପ୍ ଆକ୍ଟ'], '₹୨୦୦–₹୧,୦୦୦ · ୩–୭ ଦିନ'],
    machineryQuote: ['ମେସିନ୍ ବିକ୍ରେତାଙ୍କ ଅସଲି GST କୋଟେସନ୍ (HSN କୋଡ୍ ସହିତ)', 'ଟର୍ମ ଋଣ ଓ ସବସିଡି ମଞ୍ଜୁରୀ ପାଇଁ ବାଧ୍ୟତାମୂଳକ', 'GST ପଞ୍ଜୀକୃତ ମେସିନ୍ ଯୋଗାଣକାରୀ', 'ସଂସ୍ଥା ନାମରେ ମୋହର-ସ୍ୱାକ୍ଷରିତ କୋଟେସନ୍', ['ସଂସ୍ଥା ନାମ ଓ ଠିକଣା', 'ମେସିନ୍ ମଡେଲ୍ ଓ ୱାରେଣ୍ଟି'], '₹୦ · ୧–୩ ଦିନ'],
    dprCibil: ['୫-ବର୍ଷୀୟ ବ୍ୟାଙ୍କେବଲ୍ DPR (DSCR) + CGTMSE ବିନା ବନ୍ଧକ ନୋଟ୍', 'ଜନସମର୍ଥ / CGTMSE ଋଣ ଓ CIBIL (≥୭୦୦) ପାଇଁ ବାଧ୍ୟତାମୂଳକ', 'ବ୍ୟାଙ୍କ / ଜନସମର୍ଥ / CGTMSE ଟ୍ରଷ୍ଟ', ['ଉଦ୍ୟମସେତୁ ମଡ୍ୟୁଲ୍ ୨ DPR', '୬ ମାସ ବ୍ୟାଙ୍କ ଷ୍ଟେଟମେଣ୍ଟ', 'RBI ₹୧୦L ନିୟମ'], 'RSETI ତାଲିମ ମାଗଣା · ୭–୧୫ ଦିନ'],
    speechFn: (st, sec, ent, t, mand, ready, pend, titles) =>
      `${st} ରେ ${sec} (${ent}) ପାଇଁ ମୋଟ ${t}ଟି କାଗଜପତ୍ର ମଧ୍ୟରୁ ${mand}ଟି ବାଧ୍ୟତାମୂଳକ। ବର୍ତ୍ତମାନ ${ready}ଟି ପ୍ରସ୍ତୁତ ଅଛି ଏବଂ ${pend}ଟି ବାଧ୍ୟତାମୂଳକ କାଗଜ ବାକି ଅଛି। ମୁଖ୍ୟ କାଗଜପତ୍ର: ${titles.join(', ')}।`,
  }),
};

export function getChecklistDomainPack(language: LanguageCode): ChecklistDomainPack | null {
  const { effective } = resolveLanguageSupport(language);
  if (effective.code === 'en' || !(effective.code in DOMAIN_PACKS)) return null;
  return DOMAIN_PACKS[effective.code as Exclude<CoreUiLanguageCode, 'en'>];
}
