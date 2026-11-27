import { getLanguageInfo, resolveLanguageSupport } from '../data/languages';
import {
  DprFinancialSummary,
  EnterpriseProfile,
  LanguageCode,
  MsmeSector,
  StackingResult,
  StatePolicyRecord,
} from '../types/msme';
import { REGIONAL_LAYMAN_TEMPLATES } from './laymanGuideRegional';

export type DocFolderId = 'kyc' | 'place' | 'license' | 'loan';

export interface LaymanDocumentItem {
  id: string;
  folder: DocFolderId;
  title: string;
  whyNeeded: string;
  whereToGet: string;
  feeHint: string;
}

export interface LaymanStepItem {
  stepNumber: number;
  dayWindow: string;
  title: string;
  plainAction: string;
  whereToDo: string;
  feeHint: string;
}

export interface LaymanWarningItem {
  id: string;
  title: string;
  explanation: string;
}

export interface LaymanDepartmentCard {
  id: string;
  officeName: string;
  shortTag: string;
  fullAddressGuidance: string;
  whomToMeet: string;
  whyVisit: string;
  documentsToCarry: string[];
  timingsAndFee: string;
  portalUrl?: string;
  mapsQueryUrl: string;
}

export interface LaymanUiCopy {
  tabs: {
    plan: string;
    documents: string;
    offices: string;
    askVoice: string;
  };
  headers: {
    planListenLabel: string;
    docsListenLabel: string;
    officesListenLabel: string;
    stepOrderTitle: string;
    warningsTitle: string;
    docsProgressLabel: string;
    docsTapHint: string;
    officesSubtitle: string;
    whomToMeetLabel: string;
    addressLabel: string;
    carryDocsLabel: string;
    timingsLabel: string;
    openMapsBtn: string;
    visitPortalBtn: string;
    askVoiceTitle: string;
    askVoiceSub: string;
    askTapMicBtn: string;
    askListeningLabel: string;
    askPlaceholder: string;
    askSendBtn: string;
    sampleQuestionsTitle: string;
    helplineTitle: string;
    ownContributionLabel: string;
    bankLoanLabel: string;
    collateralFreeBadge: string;
  };
  folderTitles: Record<DocFolderId, string>;
  sampleQuestions: string[];
  spokenIntroPlan: string;
  spokenDocumentsScript: string;
  spokenOfficesScript: string;
}

export interface LaymanEndToEndHandbook {
  effectiveLanguageCode: LanguageCode;
  speechLang: string;
  copy: LaymanUiCopy;
  documentsBag: LaymanDocumentItem[];
  chronologicalSteps: LaymanStepItem[];
  warnings: LaymanWarningItem[];
  departments: LaymanDepartmentCard[];
  helplines: Array<{ label: string; numberOrPortal: string; note: string }>;
}

export interface GuideTemplateStrings {
  copy: Omit<LaymanUiCopy, 'spokenIntroPlan' | 'spokenDocumentsScript' | 'spokenOfficesScript'>;
  summaryWords: {
    planPrefix: string;
    subsidyWord: string;
    ownShareWord: string;
    collateralWord: string;
    warningLead: string;
    docsLead: string;
    officesLead: string;
    meetWord: string;
  };
  docs: {
    aadhaar: [string, string, string, string];
    pan: [string, string, string, string];
    bankPassbook: [string, string, string, string];
    categoryCert: [string, string, string, string];
    placeProof: [string, string, string, string];
    electricityBill: [string, string, string, string];
    shopAct: [string, string, string, string];
    udyam: [string, string, string, string];
    spcbOrWhite: [string, string, string, string];
    fssai: [string, string, string, string];
    gstin: [string, string, string, string];
    machineryQuote: [string, string, string, string];
    dprFile: [string, string, string, string];
  };
  steps: Array<[string, string, string, string, string]>;
  warnings: {
    freeUdyam: [string, string];
    noPreBuy: [string, string];
    noCollateral: [string, string];
    ownMargin: [string, string];
    tradingNote: [string, string];
    generalNote: [string, string];
  };
  offices: {
    dic: { name: string; tag: string; addrSuffix: string; meet: string; why: string; timings: string; docs: string[] };
    csc: { name: string; tag: string; addr: string; meet: string; why: string; timings: string; docs: string[] };
    bank: { name: string; tag: string; addrSuffix: string; meet: string; why: string; timings: string; docs: string[] };
    municipal: { name: string; tag: string; addrSuffix: string; meet: string; why: string; timings: string; docs: string[] };
    spcb: { name: string; tag: string; addrSuffix: string; meet: string; why: string; timings: string; docs: string[] };
    fssai: { name: string; tag: string; addrSuffix: string; meet: string; why: string; timings: string; docs: string[] };
    rseti: { name: string; tag: string; addrSuffix: string; meet: string; why: string; timings: string; docs: string[] };
  };
  helplines: Array<[string, string, string]>;
}

const TEMPLATES: Record<string, GuideTemplateStrings> = {
  en: {
    copy: {
      tabs: {
        plan: '1. Loan & Plan',
        documents: '2. Papers Needed',
        offices: '3. Where to Go',
        askVoice: '4. Ask by Voice',
      },
      headers: {
        planListenLabel: 'Listen Full Plan & Warnings',
        docsListenLabel: 'Listen Papers Checklist',
        officesListenLabel: 'Listen Office & Officer Guide',
        stepOrderTitle: 'Exact Step-by-Step Order (Follow Without Skipping)',
        warningsTitle: 'Important Rules & Scam Warnings (Protect Your Money)',
        docsProgressLabel: 'Papers Ready',
        docsTapHint: 'Tap each paper box after you keep a photocopy + original in your file folder.',
        officesSubtitle: 'Exact department, local address clue, officer to meet, and papers to take inside.',
        whomToMeetLabel: 'Whom to Meet (Officer / Desk)',
        addressLabel: 'Office Address / Where to Go',
        carryDocsLabel: 'Papers to Carry to This Office',
        timingsLabel: 'Timings & Govt Fee',
        openMapsBtn: 'Open Google Maps',
        visitPortalBtn: 'Official Govt Portal',
        askVoiceTitle: 'Ask Any Doubt in Your Voice',
        askVoiceSub: 'Tap Speak and ask anything about loan, rent shop, documents, or bank refusal.',
        askTapMicBtn: 'Tap & Ask Your Question',
        askListeningLabel: 'Listening... Speak clearly',
        askPlaceholder: 'Or type any question here...',
        askSendBtn: 'Ask',
        sampleQuestionsTitle: 'Tap any question to ask & hear answer',
        helplineTitle: 'Official Free Helplines (No Middlemen Needed)',
        ownContributionLabel: 'Your Own Money (5%–10%)',
        bankLoanLabel: 'Bank Loan Needed',
        collateralFreeBadge: 'No Land/Property Guarantee Needed up to ₹10L (RBI Rule)',
      },
      folderTitles: {
        kyc: 'A. Personal ID & Bank Papers',
        place: 'B. Shop / Land / Shed Papers',
        license: 'C. Free Udyam & Safety Licenses',
        loan: 'D. Subsidy & Bank Loan File',
      },
      sampleQuestions: [
        'I only have a rented shop. Can I still get a government loan and subsidy?',
        'How do I open a business current account and get a free Udyam certificate?',
        'What if the bank manager asks for land or property collateral below ₹10 lakh?',
        'Can I buy my machine first with cash and claim subsidy later?',
      ],
    },
    summaryWords: {
      planPrefix: 'Your complete business guide for',
      subsidyWord: 'Estimated total subsidy benefit is',
      ownShareWord: 'Keep own margin money around',
      collateralWord: 'Remember RBI guarantees collateral-free loans up to 10 lakh rupees, and never buy machines before bank loan sanction.',
      warningLead: 'Key warnings:',
      docsLead: 'Keep these documents ready in one file folder:',
      officesLead: 'Visit these offices in order with your folder:',
      meetWord: 'Ask to meet',
    },
    docs: {
      aadhaar: ['Aadhaar Card + Linked Mobile Phone', 'Needed for OTP in Free Udyam, PMEGP & Bank KYC', 'CSC / Aadhaar Seva Kendra (if mobile number needs update)', '₹0 to update / ₹50 at Aadhaar centre'],
      pan: ['PAN Card + 4 Passport Photos', 'Mandatory for Bank Current Account & any MSME loan', 'Income Tax e-Filing / CSC / NSDL Kendra', '₹107 govt PAN fee'],
      bankPassbook: ['Savings + Business Current Bank Account & Cancelled Cheque', 'Subsidy money & bank loan only come into a linked bank account', 'Nearest SBI / Gramin Bank / Nationalized Bank Branch', '₹0 Jan Dhan / Basic Savings'],
      categoryCert: ['Caste (SC/ST/OBC) or Women / PwD Certificate (if eligible)', 'Gives higher 35% Rural / 25% Urban subsidy and lower 5% own contribution', 'Tehsildar / e-District Portal / CSC Centre', '₹0–₹30 Govt Fee'],
      placeProof: ['Own Land Registry (Khatauni) OR 3–5 Yr Rent Agreement + Owner NOC', 'Proves where your business machine or shop will sit', 'Tehsil / Stamp Vendor + Property Owner signature', '₹100–₹500 Stamp Paper'],
      electricityBill: ['Latest Electricity Bill of Shop / Shed', 'Required for GST, Shop Act, FSSAI & Bank inspection', 'State DISCOM / Landlord copy', 'Free copy'],
      shopAct: ['Shop & Establishment / Gram Panchayat Trade License', 'Banks ask for this proof before opening a Current Account', 'Municipal Corporation / Nagar Palika / Gram Panchayat', '₹100–₹1,000 approx'],
      udyam: ['Free Udyam MSME Certificate', 'Official Govt MSME ID required for every subsidy & bank loan', 'udyamregistration.gov.in OR District CSC / DIC Helpdesk', '100% FREE (₹0) — Never pay agents'],
      spcbOrWhite: ['Pollution Consent (CTE/CTO) or White-Category Undertaking', 'Required for factories/mills before installing heavy machines', 'State Pollution Control Board (SPCB) Regional Office / OCMMS', '₹500–₹5,000'],
      fssai: ['FSSAI Food License / Registration (Required for Food Business)', 'Mandatory before making, packing, or selling any food/spices/dairy', 'foscos.fssai.gov.in OR CSC / District Food Safety Office', '₹100/yr Basic | ₹2,000/yr State'],
      gstin: ['GST Registration Certificate (GSTIN)', 'Needed above ₹40L sales or to claim 18% GST tax refund on machines', 'gst.gov.in OR GST Seva Kendra (Commercial Taxes Office)', '100% FREE (₹0) on gst.gov.in'],
      machineryQuote: ['Machine Seller GST Quotation / Proforma Bill (BEFORE BUYING)', 'Bank pays machine seller directly after sanctioning loan', 'Authorised Machinery Dealer (must have valid GSTIN)', 'Free quotation'],
      dprFile: ['5-Year Project Report (DPR) + This Printed Action Slip', 'Bank manager uses this report to approve your loan', 'Printed from UdyamSetu or DIC / RSETI Helpdesk', '₹0–Free at DIC / UdyamSetu'],
    },
    steps: [
      ['Day 1–3', 'Fix Aadhaar Mobile OTP, PAN & Local Shop/Panchayat NOC', 'Make sure your mobile number is linked to Aadhaar, then get a Gram Panchayat NOC or Municipal Shop License plus Rent Agreement/Land paper.', 'CSC Centre + Gram Panchayat / Municipal Office', '₹100–₹500'],
      ['Day 4–5', 'Take FREE ₹0 Udyam Certificate + Open Bank Account', 'Register for Udyam strictly on udyamregistration.gov.in (or free at CSC/DIC helpdesk). Then open your Business Current Account at a nearby bank.', 'udyamregistration.gov.in / CSC + Nearby Bank Branch', '₹0 Govt Fee'],
      ['Day 6–14', 'Take Required Safety Licenses (FSSAI / SPCB / GSTIN)', 'If making food, take FSSAI. If running factory machinery, take SPCB CTE consent. Apply for free GSTIN if buying big machinery or selling to other businesses.', 'FoSCoS / SPCB Office / gst.gov.in', '₹0–₹2,000'],
      ['Day 15–20', 'Collect Printed Machine Quotation (DO NOT BUY YET)', 'Get a stamped quotation with GSTIN from the machine seller. Never pay cash or buy machinery before bank loan approval.', 'Machine Seller / Authorised Dealer', 'Free Quote'],
      ['Day 21–30', 'Apply Online (PMEGP / JanSamarth) & Meet DIC + Bank Officer', 'Submit application online via CSC/DIC, then visit DIC Office and Bank Branch with your folder and printed UdyamSetu Project Report.', 'kviconline.gov.in / jansamarth.in + DIC + Bank Branch', '₹0 Portal Fee'],
      ['Day 31–45', 'Complete Free RSETI Training -> Machine Payment -> Subsidy Lock', 'Finish 6–10 day free EDP training at RSETI. Bank pays seller via RTGS, subsidy is locked for 3 years, and your unit starts smoothly.', 'District RSETI Centre + Lending Bank', 'Training Free'],
    ],
    warnings: {
      freeUdyam: ['Alert: Udyam Certificate is 100% FREE (₹0)', 'Never pay ₹1,500–₹3,000 to fake websites or agents. Only .gov.in is official.'],
      noPreBuy: ['CRITICAL: Do NOT Buy Machines Before Loan Approval', 'If you buy machinery with cash first, PMEGP and State subsidies will reject your file. Wait for bank sanction letter.'],
      noCollateral: ['RBI Rule: Zero Land Guarantee up to ₹10 Lakh Loan', 'Banks cannot refuse loans up to ₹10L just because you lack property collateral. Above ₹10L (up to ₹5 Cr), demand CGTMSE guarantee cover.'],
      ownMargin: ['Keep 5% to 10% Own Contribution Ready', 'Govt bank loan gives 90%–95%. Keep 5% (Special/Women/SC/ST) or 10% (General) ready in your bank account.'],
      tradingNote: ['Important Note for Shops / Trading (Kirana, Retail)', 'Pure retail shops are NOT eligible for PMEGP capital subsidy, but you CAN get up to ₹20 Lakh loan under MUDRA & CGTMSE.'],
      generalNote: ['Ask DIC About Both Central (PMEGP) & State Subsidy', 'Always tell the DIC officer & Bank Manager if you are Women/SC/ST/OBC/Rural so you get the full 25%–35% margin money slab.'],
    },
    offices: {
      dic: {
        name: 'District Industries Centre (DIC)',
        tag: 'Main Subsidy & Single-Window Office',
        addrSuffix: 'Udyog Bhawan / Collectorate Complex at District Headquarters',
        meet: 'General Manager (GM-DIC), Functional Manager, or MSME Helpdesk Officer',
        why: 'Approves State subsidies, forwards PMEGP files to banks, helps with sheds/land & free Udyam assistance.',
        timings: 'Mon–Fri (10:00 AM – 5:00 PM) · Walk-in Helpdesk Free',
        docs: ['Aadhaar & PAN', 'Free Udyam Certificate', 'Printed Project Report (DPR)', 'Machinery Quotation', 'Caste / Women Certificate'],
      },
      csc: {
        name: 'Nearest CSC / Jan Seva Kendra (Digital Seva)',
        tag: 'Local Village / Ward Computer Helpdesk',
        addr: 'Nearest Gram Panchayat Bhawan / Ward Market CSC Centre',
        meet: 'VLE (Village Level Entrepreneur / CSC Operator)',
        why: 'Best place if you cannot use websites yourself — fills Udyam, PMEGP, FSSAI, e-KYC forms for nominal Govt fee.',
        timings: 'Mon–Sat (9:30 AM – 6:30 PM) · Govt CSC service fee only',
        docs: ['Aadhaar + Linked Mobile Phone', 'PAN Card', 'Bank Passbook', 'Passport Photos', 'Shop Electricity Bill'],
      },
      bank: {
        name: 'Nearest Govt Bank Branch / Lead District Manager (LDM)',
        tag: 'Loan Sanction & Subsidy Account',
        addrSuffix: 'Nearest SBI / PSU / Gramin Bank Branch OR LDM Office at Collectorate',
        meet: 'Branch Manager (MSME Loan Desk) — if refused without reason, meet Lead District Manager (LDM)',
        why: 'Opens Business Current Account, sanctions MUDRA/PMEGP/CGTMSE loan, and pays machine vendor safely.',
        timings: 'Bank Working Days (10:00 AM – 4:00 PM) · No processing fee below ₹5L MUDRA',
        docs: ['KYC (Aadhaar, PAN, 2 Photos)', 'Udyam + Trade License', '5-Yr Bankable DPR', 'GST Machine Quotation', 'Rent Agreement / Land Paper'],
      },
      municipal: {
        name: 'Municipal Corporation / Gram Panchayat Office',
        tag: 'Local Shop / Business Permission',
        addrSuffix: 'Nagar Nigam / Nagar Palika / Block Panchayat Office',
        meet: 'Trade License Clerk / Panchayat Secretary / Labour Inspector',
        why: 'Issues Shop & Establishment / Panchayat NOC which banks require as firm proof.',
        timings: 'Mon–Fri (10:30 AM – 4:30 PM) · Nominal Municipal Fee',
        docs: ['Aadhaar & PAN', 'Electricity Bill', 'Rent Agreement + Landlord NOC'],
      },
      spcb: {
        name: 'State Pollution Control Board (SPCB) Regional Office',
        tag: 'Factory Pollution Clearance (CTE / CTO)',
        addrSuffix: 'SPCB Regional Office / District Environment Desk',
        meet: 'Regional Officer (RO) or Environmental Engineer (Consent Desk)',
        why: 'Required for manufacturing/food units before machine installation (White category gets instant intimation).',
        timings: 'Mon–Fri (10:00 AM – 5:00 PM) or Online OCMMS Portal',
        docs: ['Land / Rent Paper & Site Map', 'List of Machines & Motor HP', 'Water / Waste Plan', 'Udyam Certificate'],
      },
      fssai: {
        name: 'District Food Safety Office (FSSAI / CMO Complex)',
        tag: 'Food & Spice Business License',
        addrSuffix: 'Food Safety Department (CMO Office Complex) at District HQ',
        meet: 'Designated Officer (DO) or Food Safety Officer (FSO)',
        why: 'Compulsory food license before producing, packing, or selling any food, milk, oil, spice, or bakery item.',
        timings: 'Mon–Fri (10:00 AM – 5:00 PM) · ₹100/yr Basic Registration',
        docs: ['Aadhaar & Photo', 'Electricity Bill & Rent NOC', 'List of Food Items & Processing Steps'],
      },
      rseti: {
        name: 'District RSETI / KVIC Training Centre',
        tag: 'Free 6–10 Day EDP Training (For Subsidy Release)',
        addrSuffix: 'Lead Bank Rural Self Employment Training Institute (RSETI) Campus',
        meet: 'RSETI Director or Faculty Coordinator',
        why: 'Mandatory free 6–10 day training certificate required before bank & KVIC release your PMEGP subsidy.',
        timings: 'Batch-based Free Residential/Day Training · ₹0 Fee',
        docs: ['PMEGP Sanction / Application ID', 'Aadhaar & 2 Photos', 'Bank Passbook Copy'],
      },
    },
    helplines: [
      ['MSME Champions & Udyam Toll-Free Helpline', '1800-180-6763 / champions.gov.in', 'For any Udyam or MSME complaint'],
      ['PMEGP / KVIC Subsidy Helpline', '1800-3000-0034 / kviconline.gov.in', 'For rural/urban PMEGP loan & EDP status'],
      ['JanSamarth Loan Portal Helpline', '1800-571-2255 / jansamarth.in', 'For MUDRA & credit-linked subsidies'],
    ],
  },

  hi: {
    copy: {
      tabs: {
        plan: '1. लोन व सब्सिडी',
        documents: '2. ज़रूरी कागज़ात',
        offices: '3. कहाँ जाएं / किससे मिलें',
        askVoice: '4. बोलकर पूछें',
      },
      headers: {
        planListenLabel: 'पूरा प्लान व चेतावनी सुनें',
        docsListenLabel: 'कागज़ात की लिस्ट सुनें',
        officesListenLabel: 'ऑफिस व अधिकारी गाइड सुनें',
        stepOrderTitle: 'सही क्रम में काम करें (एक भी स्टेप न छोड़ें)',
        warningsTitle: 'ज़रूरी नियम व धोखे से सावधान (पैसे बचाएं)',
        docsProgressLabel: 'कागज़ात तैयार',
        docsTapHint: 'जो कागज़ आपके पास फाइल में तैयार है, उसके बॉक्स पर टैप करके सही का निशान लगाएं।',
        officesSubtitle: 'किस विभाग में जाना है, पूरा पता, किस अधिकारी से मिलना है और कौन से कागज़ ले जाने हैं।',
        whomToMeetLabel: 'किस अधिकारी से मिलें (पद नाम)',
        addressLabel: 'कहाँ जाना है / विभाग का पता',
        carryDocsLabel: 'इस ऑफिस में ये कागज़ साथ ले जाएं',
        timingsLabel: 'समय व सरकारी फीस',
        openMapsBtn: 'Google Maps पर रास्ता देखें',
        visitPortalBtn: 'सरकारी पोर्टल खोलें',
        askVoiceTitle: 'अपना कोई भी सवाल बोलकर पूछें',
        askVoiceSub: 'माइक दबाकर पूछें — किराए की दुकान, बिना गारंटी लोन, कागज़ या बैंक मदद के बारे में।',
        askTapMicBtn: 'दबाएं और सवाल बोलें',
        askListeningLabel: 'सुन रहे हैं... आराम से बोलें',
        askPlaceholder: 'या यहाँ लिखकर पूछें...',
        askSendBtn: 'पूछें',
        sampleQuestionsTitle: 'सीधे टैप करके सवाल पूछें व जवाब सुनें',
        helplineTitle: 'मुफ़्त सरकारी हेल्पलाइन (दलालों से दूर रहें)',
        ownContributionLabel: 'आपका अपना पैसा (5%–10%)',
        bankLoanLabel: 'बैंक से लोन',
        collateralFreeBadge: '₹10 लाख तक बिना जमीन/मकान गिरवी रखे लोन (RBI नियम)',
      },
      folderTitles: {
        kyc: 'क. आपकी पहचान व बैंक के कागज़',
        place: 'ख. दुकान / जमीन / शेड के कागज़',
        license: 'ग. मुफ़्त Udyam व सुरक्षा लाइसेंस',
        loan: 'घ. सब्सिडी व बैंक लोन की फाइल',
      },
      sampleQuestions: [
        'मेरी दुकान किराए की है, क्या मुझे सरकारी लोन और सब्सिडी मिल सकती है?',
        'मेरा नया बैंक चालू खाता और मुफ़्त Udyam सर्टिफिकेट कैसे बनेगा?',
        'अगर ₹10 लाख से कम लोन पर बैंक जमीन गिरवी मांगे तो क्या करें?',
        'क्या मैं पहले नकद मशीन खरीदकर बाद में सब्सिडी ले सकता हूँ?',
      ],
    },
    summaryWords: {
      planPrefix: 'आपका पूरा बिज़नेस प्लान तैयार है:',
      subsidyWord: 'कुल अनुमानित सरकारी सब्सिडी लाभ है',
      ownShareWord: 'आपको अपना मार्जिन लगभग इतना तैयार रखना होगा:',
      collateralWord: 'ध्यान रखें: 10 लाख रुपये तक बैंक बिना गारंटी लोन देगा, और लोन पास होने से पहले मशीन बिल्कुल न खरीदें।',
      warningLead: 'ज़रूरी सावधानियां:',
      docsLead: 'एक फाइल में ये कागज़ात इकट्ठा रखें:',
      officesLead: 'कागज़ों की फाइल लेकर इन दफ्तरों में जाएं:',
      meetWord: 'वहाँ जाकर मिलें:',
    },
    docs: {
      aadhaar: ['आधार कार्ड + आधार से जुड़ा मोबाइल नंबर', 'मुफ़्त Udyam, PMEGP व बैंक KYC में OTP आता है', 'नज़दीकी CSC / आधार सेवा केंद्र (मोबाइल लिंक न होने पर)', '₹0 ऑनलाइन / ₹50 आधार केंद्र पर'],
      pan: ['पैन कार्ड (PAN) + 4 पासपोर्ट फोटो', 'बैंक चालू खाता (Current Account) और लोन के लिए अनिवार्य', 'CSC केंद्र या आयकर वेबसाइट', '₹107 सरकारी फीस'],
      bankPassbook: ['बैंक खाता पासबुक + कैंसिल चेक (Saving/Current Account)', 'सब्सिडी और लोन का पैसा सीधे इसी खाते में आता है', 'नज़दीकी SBI / ग्रामीण बैंक / सरकारी बैंक शाखा', '₹0 जन-धन / बचत खाता'],
      categoryCert: ['जाति प्रमाण पत्र (SC/ST/OBC) या महिला / दिव्यांग प्रमाण पत्र', 'इससे 35% (गाँव) / 25% (शहर) ज्यादा सब्सिडी मिलती है व अपना पैसा सिर्फ 5% लगता है', 'तहसील / ई-डिस्ट्रिक्ट / जन सेवा केंद्र (CSC)', '₹0–₹30 सरकारी शुल्क'],
      placeProof: ['जमीन की रजिस्ट्री (खतौनी) या 3–5 साल का किरायानामा + मकान मालिक NOC', 'यह साबित करता है कि दुकान या फैक्ट्री कहाँ चलेगी', 'तहसील / स्टाम्प वेंडर व मकान मालिक के हस्ताक्षर', '₹100–₹500 स्टाम्प पेपर'],
      electricityBill: ['दुकान / जगह का ताज़ा बिजली बिल', 'GST, शॉप एक्ट, FSSAI व बैंक जांच के लिए ज़रूरी', 'बिजली विभाग या मकान मालिक से कॉपी लें', 'मुफ़्त'],
      shopAct: ['शॉप एक्ट लाइसेंस या ग्राम पंचायत का व्यापार प्रमाण पत्र (NOC)', 'प्रोप्राइटर का चालू खाता खोलने के लिए बैंक यह कागज़ मांगता है', 'नगर निगम / नगर पालिका / ग्राम पंचायत ऑफिस', '₹100–₹1,000 लगभग'],
      udyam: ['मुफ़्त Udyam MSME सर्टिफिकेट', 'हर सरकारी सब्सिडी और सस्ते लोन के लिए सबसे ज़रूरी पहचान पत्र', 'udyamregistration.gov.in या नज़दीकी CSC / DIC हेल्पडेस्क', '100% मुफ़्त (₹0) — दलाल को ₹1 भी न दें'],
      spcbOrWhite: ['प्रदूषण बोर्ड अनुमति (SPCB CTE) या सफेद श्रेणी सूचना', 'फैक्ट्री या चक्की/मशीन लगाने से पहले ज़रूरी होता है', 'राज्य प्रदूषण नियंत्रण बोर्ड (SPCB) क्षेत्रीय कार्यालय', '₹500–₹5,000'],
      fssai: ['FSSAI फूड लाइसेंस (खाने-पीने के काम के लिए ज़रूरी)', 'मसाला, आटा, डेयरी, तेल या कोई भी खाद्य सामान बनाने से पहले अनिवार्य', 'foscos.fssai.gov.in या CSC / जिला खाद्य सुरक्षा ऑफिस', '₹100/साल बेसिक | ₹2,000 राज्य लाइसेंस'],
      gstin: ['GST रजिस्ट्रेशन नंबर (GSTIN)', 'मशीन पर 18% GST छूट (ITC) और बड़ी बिक्री के लिए उपयोगी', 'gst.gov.in या जिला वाणिज्य कर (GST सेवा केंद्र)', '100% मुफ़्त (₹0)'],
      machineryQuote: ['मशीन बेचने वाले से पक्का GST कोटेशन (खरीदने से पहले का बिल)', 'लोन पास होने के बाद बैंक सीधे मशीन कंपनी को पैसा भेजता है', 'अधिकृत मशीन डीलर (जिसका पक्का GST नंबर हो)', 'कोटेशन मुफ़्त मिलता है'],
      dprFile: ['5-साल की प्रोजेक्ट रिपोर्ट (DPR) + इस पेज की प्रिंट कॉपी', 'बैंक मैनेजर इसी रिपोर्ट को देखकर आपका लोन पास करता है', 'UdyamSetu से प्रिंट निकालें या DIC हेल्पडेस्क से बनवाएं', '₹0 मुफ़्त'],
    },
    steps: [
      ['दिन 1–3', 'आधार मोबाइल लिंक, पैन और पंचायत/नगर दुकान NOC बनवाएं', 'पहले पक्का करें कि आधार में आपका चालू मोबाइल नंबर जुड़ा है। फिर किरायानामा/जमीन कागज़ और ग्राम पंचायत या नगर निगम से दुकान प्रमाण पत्र लें।', 'CSC केंद्र + ग्राम पंचायत / नगर पालिका', '₹100–₹500'],
      ['दिन 4–5', '₹0 में मुफ़्त Udyam बनवाएं और बैंक खाता खुलवाएं', 'केवल सरकारी वेबसाइट udyamregistration.gov.in पर ₹0 में Udyam सर्टिफिकेट लें (या CSC से)। फिर नज़दीकी बैंक में खाता खुलवाएं।', 'udyamregistration.gov.in / CSC + नज़दीकी बैंक', '₹0 सरकारी शुल्क'],
      ['दिन 6–14', 'ज़रूरी सुरक्षा लाइसेंस (FSSAI / SPCB प्रदूषण / GSTIN) लें', 'खाने-पीने का काम हो तो FSSAI लाइसेंस लें। फैक्ट्री मशीन हो तो प्रदूषण बोर्ड (SPCB CTE) और ज़रूरत अनुसार GSTIN बनवाएं।', 'FoSCoS / SPCB ऑफिस / gst.gov.in', '₹0–₹2,000'],
      ['दिन 15–20', 'मशीन का पक्का कोटेशन लें (अभी मशीन बिल्कुल न खरीदें)', 'मशीन कंपनी से मुहर लगा GST कोटेशन बिल लें। सावधान: लोन पास हुए बिना नकद पैसे देकर मशीन न खरीदें वरना सब्सिडी कट जाएगी।', 'अधिकृत मशीन डीलर', 'मुफ़्त कोटेशन'],
      ['दिन 21–30', 'PMEGP / JanSamarth ऑनलाइन आवेदन + DIC व बैंक मैनेजर से मिलें', 'CSC या DIC से PMEGP/राज्य योजना में फॉर्म भरें, फिर पूरी फाइल व प्रोजेक्ट रिपोर्ट लेकर DIC ऑफिस और बैंक मैनेजर से मिलें।', 'kviconline.gov.in / jansamarth.in + DIC + बैंक', 'पोर्टल फीस ₹0'],
      ['दिन 31–45', 'RSETI मुफ़्त ट्रेनिंग -> बैंक पेमेंट -> सब्सिडी लॉक', 'लोन पास होने पर RSETI में 6–10 दिन की मुफ़्त ट्रेनिंग पूरी करें। बैंक मशीन कंपनी को पेमेंट करेगा और 3 साल में आपकी सब्सिडी खाते में पक्की हो जाएगी।', 'जिला RSETI केंद्र + आपकी बैंक शाखा', 'ट्रेनिंग मुफ़्त'],
    ],
    warnings: {
      freeUdyam: ['सावधान: Udyam सर्टिफिकेट 100% मुफ़्त (₹0) है', 'नकली वेबसाइट या एजेंट को ₹2,000–₹3,000 न दें। असली सरकारी साइट के अंत में .gov.in लिखा होता है।'],
      noPreBuy: ['सबसे बड़ी गलती से बचें: लोन से पहले मशीन न खरीदें', 'अगर आपने लोन पास होने से पहले नकद पैसे से मशीन खरीद ली, तो PMEGP व राज्य सब्सिडी नहीं मिलेगी।'],
      noCollateral: ['RBI नियम: ₹10 लाख तक जमीन या मकान गिरवी नहीं रखना', '₹10 लाख तक का लोन बिना किसी गारंटी मिलता है। उससे ऊपर (₹5 करोड़ तक) CGTMSE सरकारी गारंटी का लाभ मांगें।'],
      ownMargin: ['5% से 10% अपना पैसा तैयार रखें', 'बैंक 90%–95% लोन देता है। महिला/SC/ST/गाँव वर्ग को सिर्फ 5% और सामान्य वर्ग को 10% अपनी पूंजी रखनी होती है।'],
      tradingNote: ['दुकान / किराना व्यापारियों के लिए विशेष नियम', 'सीधे सामान बेचने वाली दुकान (Trading/Retail) को PMEGP सब्सिडी नहीं मिलती, लेकिन MUDRA योजना में ₹20 लाख तक लोन आसानी से मिलता है।'],
      generalNote: ['DIC अधिकारी को अपनी श्रेणी (गाँव/महिला/SC/ST) ज़रूर बताएं', 'सही श्रेणी और गाँव/ब्लॉक बताने पर आपको 25% से 35% तक अधिकतम सब्सिडी स्लैब मिलता है।'],
    },
    offices: {
      dic: {
        name: 'जिला उद्योग केंद्र (DIC / उद्योग विभाग)',
        tag: 'मुख्य सब्सिडी व मदद केंद्र',
        addrSuffix: 'कलेक्ट्रेट परिसर या उद्योग भवन, जिला मुख्यालय',
        meet: 'महाप्रबंधक (GM-DIC), प्रबंधक (Manager) या MSME हेल्पडेस्क अधिकारी',
        why: 'राज्य सब्सिडी, PMEGP फाइल आगे बढ़ाने, सरकारी शेड/जमीन और मुफ़्त Udyam मदद के लिए सबसे मुख्य दफ्तर।',
        timings: 'सोमवार–शुक्रवार (सुबह 10 से शाम 5 बजे) · सलाह मुफ़्त',
        docs: ['आधार व पैन कार्ड', 'मुफ़्त Udyam सर्टिफिकेट', 'प्रोजेक्ट रिपोर्ट (DPR प्रिंट)', 'मशीन कोटेशन', 'जाति/महिला प्रमाण पत्र'],
      },
      csc: {
        name: 'नज़दीकी जन सेवा केंद्र (CSC / डिजिटल सेवा)',
        tag: 'गाँव / वार्ड स्तर का ऑनलाइन केंद्र',
        addr: 'आपके गाँव की पंचायत या बाज़ार का नज़दीकी CSC जन सेवा केंद्र',
        meet: 'CSC संचालक / VLE (ग्राम स्तरीय उद्यमी)',
        why: 'अगर आप खुद ऑनलाइन फॉर्म नहीं भर सकते, तो यहाँ मुफ़्त/सरकारी शुल्क में Udyam, PMEGP व FSSAI फॉर्म भरवाएं।',
        timings: 'सोमवार–शनिवार (सुबह 9:30 से शाम 6:30) · केवल तय सरकारी फीस',
        docs: ['आधार + जुड़ा मोबाइल फोन', 'पैन कार्ड', 'बैंक पासबुक', 'पासपोर्ट फोटो', 'दुकान का बिजली बिल'],
      },
      bank: {
        name: 'सरकारी बैंक शाखा / लीड बैंक अधिकारी (LDM ऑफिस)',
        tag: 'लोन पास कराने व चालू खाते के लिए',
        addrSuffix: 'नज़दीकी SBI / ग्रामीण बैंक / सरकारी बैंक या कलेक्ट्रेट में LDM ऑफिस',
        meet: 'शाखा प्रबंधक (Branch Manager - MSME लोन डेस्क) · मदद न मिले तो जिला लीड बैंक मैनेजर (LDM)',
        why: 'व्यापारिक चालू खाता खोलता है, MUDRA/PMEGP लोन पास करता है और मशीन कंपनी को सीधे पैसे भेजता है।',
        timings: 'बैंक कार्यदिवस (सुबह 10 से शाम 4 बजे) · ₹5L MUDRA तक कोई प्रोसेसिंग फीस नहीं',
        docs: ['आधार, पैन, 2 फोटो', 'Udyam + दुकान लाइसेंस', '5-साल प्रोजेक्ट रिपोर्ट (DPR)', 'GST मशीन कोटेशन', 'किरायानामा / जमीन कागज़'],
      },
      municipal: {
        name: 'नगर निगम / नगर पालिका / ग्राम पंचायत ऑफिस',
        tag: 'दुकान व स्थानीय व्यापार अनुमति',
        addrSuffix: 'नज़दीकी नगर पालिका / ब्लॉक या ग्राम पंचायत भवन',
        meet: 'व्यापार लाइसेंस क्लर्क / ग्राम पंचायत सचिव / श्रम निरीक्षक',
        why: 'शॉप एक्ट या पंचायत ट्रेड लाइसेंस देता है — जिसके बिना बैंक व्यापार खाता नहीं खोलता।',
        timings: 'सोमवार–शुक्रवार (सुबह 10:30 से शाम 4:30) · मामूली सरकारी शुल्क',
        docs: ['आधार व पैन', 'बिजली बिल', 'किरायानामा + मालिक की NOC'],
      },
      spcb: {
        name: 'राज्य प्रदूषण नियंत्रण बोर्ड (SPCB क्षेत्रीय कार्यालय)',
        tag: 'फैक्ट्री व मशीन प्रदूषण मंजूरी (CTE/CTO)',
        addrSuffix: 'जिला या मंडल स्तरीय SPCB क्षेत्रीय कार्यालय',
        meet: 'क्षेत्रीय अधिकारी (Regional Officer) या पर्यावरण अभियंता',
        why: 'बड़ी फैक्ट्री/चक्की शुरू करने से पहले CTE सहमति लेना ज़रूरी होता है (सफेद श्रेणी में छूट)।',
        timings: 'सोमवार–शुक्रवार (सुबह 10 से शाम 5 बजे) या ऑनलाइन OCMMS पोर्टल',
        docs: ['जगह का कागज़ व नक्शा', 'मशीनों की सूची व मोटर HP', 'पानी व कचरा निपटान विवरण', 'Udyam कॉपी'],
      },
      fssai: {
        name: 'जिला खाद्य सुरक्षा विभाग (FSSAI / CMO परिसर)',
        tag: 'खाद्य, मसाला, डेयरी व बेकरी लाइसेंस',
        addrSuffix: 'मुख्य चिकित्सा अधिकारी (CMO) या कलेक्ट्रेट परिसर स्थित खाद्य सुरक्षा कार्यालय',
        meet: 'अभिहित अधिकारी (Designated Officer - DO) या खाद्य सुरक्षा अधिकारी (FSO)',
        why: 'खाने-पीने की कोई भी चीज़ बनाने या पैक करने के लिए FSSAI लाइसेंस के बिना काम नहीं शुरू कर सकते।',
        timings: 'सोमवार–शुक्रवार (सुबह 10 से शाम 5 बजे) · बेसिक शुल्क ₹100/वर्ष',
        docs: ['आधार व फोटो', 'बिजली बिल व किराया NOC', 'बनाए जाने वाले खाद्य सामानों की लिस्ट'],
      },
      rseti: {
        name: 'जिला RSETI / खादी ग्रामोद्योग प्रशिक्षण केंद्र',
        tag: 'मुफ़्त 6–10 दिन की ट्रेनिंग (सब्सिडी पक्की करने हेतु)',
        addrSuffix: 'लीड बैंक द्वारा संचालित ग्रामीण स्वरोज़गार प्रशिक्षण संस्थान (RSETI)',
        meet: 'RSETI निदेशक (Director) या ट्रेनिंग समन्वयक',
        why: 'लोन पास होने के बाद यह मुफ़्त ट्रेनिंग सर्टिफिकेट जमा करने पर ही PMEGP की सब्सिडी बैंक खाते में पक्की होती है।',
        timings: 'बैच अनुसार मुफ़्त प्रशिक्षण · ₹0 शुल्क (खाना-रहना भी अक्सर मुफ़्त)',
        docs: ['PMEGP आवेदन / स्वीकृति पत्र', 'आधार व 2 फोटो', 'बैंक पासबुक कॉपी'],
      },
    },
    helplines: [
      ['MSME व Udyam मुफ़्त हेल्पलाइन', '1800-180-6763 / champions.gov.in', 'Udyam या बैंक देरी की शिकायत के लिए'],
      ['PMEGP / खादी ग्रामोद्योग हेल्पलाइन', '1800-3000-0034 / kviconline.gov.in', 'PMEGP सब्सिडी व ट्रेनिंग मदद हेतु'],
      ['JanSamarth लोन पोर्टल हेल्पलाइन', '1800-571-2255 / jansamarth.in', 'MUDRA व सरकारी लोन स्टेटस के लिए'],
    ],
  },
  ...REGIONAL_LAYMAN_TEMPLATES,
};

function getRegionTabHeaders(lang: LanguageCode): LaymanUiCopy['tabs'] | null {
  switch (lang) {
    case 'bn':
      return { plan: '১. ঋণ ও ভর্তুকি', documents: '২. জরুরি কাগজপত্র', offices: '৩. কোথায় যাবেন', askVoice: '৪. ভয়েসে প্রশ্ন করুন' };
    case 'mr':
      return { plan: '१. कर्ज व अनुदान', documents: '२. कागदपत्रे यादी', offices: '३. कुठे जायचे / अधिकारी', askVoice: '४. बोलून विचारा' };
    case 'te':
      return { plan: '1. లోన్ & సబ్సిడీ', documents: '2. కావలసిన పత్రాలు', offices: '3. ఎక్కడికి వెళ్ళాలి', askVoice: '4. వాయిస్‌తో అడగండి' };
    case 'ta':
      return { plan: '1. கடன் & மானியம்', documents: '2. ஆவணங்கள்', offices: '3. எங்கு செல்ல வேண்டும்', askVoice: '4. குரலில் கேளுங்கள்' };
    case 'gu':
      return { plan: '૧. લોન અને સબસિડી', documents: '૨. જરૂરી કાગળો', offices: '૩. ક્યાં જવું / કોને મળવું', askVoice: '૪. બોલીને પૂછો' };
    case 'kn':
      return { plan: '1. ಸಾಲ ಮತ್ತು ಸಬ್ಸಿಡಿ', documents: '2. ಬೇಕಾದ ದಾಖಲೆಗಳು', offices: '3. ಎಲ್ಲಿಗೆ ಹೋಗಬೇಕು', askVoice: '4. ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ' };
    case 'ml':
      return { plan: '1. വായ്പയും സബ്സിഡിയും', documents: '2. ആവശ്യമായ രേഖകൾ', offices: '3. എവിടെ പോകണം', askVoice: '4. ശബ്ദത്തിലൂടെ ചോദിക്കൂ' };
    case 'pa':
      return { plan: '1. ਲੋਨ ਤੇ ਸਬਸਿਡੀ', documents: '2. ਜ਼ਰੂਰੀ ਕਾਗਜ਼ਾਤ', offices: '3. ਕਿੱਥੇ ਜਾਣਾ ਹੈ', askVoice: '4. ਬੋਲ ਕੇ ਪੁੱਛੋ' };
    case 'or':
      return { plan: '୧. ଋଣ ଓ ସବସିଡି', documents: '୨. ଆବଶ୍ୟକ କାଗଜପତ୍ର', offices: '୩. କେଉଁଠିକୁ ଯିବେ', askVoice: '୪. କହି ପଚାରନ୍ତୁ' };
    default:
      return null;
  }
}

export function buildLaymanEndToEndHandbook(params: {
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  stacking: StackingResult;
  dpr: DprFinancialSummary;
  language: LanguageCode;
  liveDicAddress?: string;
  liveDicMapUri?: string;
}): LaymanEndToEndHandbook {
  const { profile, statePolicy, stacking, language, liveDicAddress, liveDicMapUri } = params;
  const { effective } = resolveLanguageSupport(language);
  const langInfo = getLanguageInfo(language);
  const tpl = TEMPLATES[effective.code] ?? TEMPLATES.en;

  const regionalTabs = getRegionTabHeaders(effective.code);
  const baseCopy: Omit<LaymanUiCopy, 'spokenIntroPlan' | 'spokenDocumentsScript' | 'spokenOfficesScript'> = {
    ...tpl.copy,
    tabs: regionalTabs ?? tpl.copy.tabs,
  };

  const isFood = profile.sector === 'Agri & Food Processing';
  const isMfg =
    profile.sector === 'Manufacturing' ||
    profile.sector === 'Agri & Food Processing' ||
    profile.sector === 'Textiles & Apparel' ||
    profile.sector === 'EV & Green Energy';
  const isTrading = profile.sector === 'Trading / Retail';
  const isSpecialCat = profile.category !== 'General';
  const districtLabel = profile.district?.trim() || statePolicy.name;
  const locationLabel = `${districtLabel}, ${statePolicy.name}`;

  const makeDoc = (
    id: string,
    folder: DocFolderId,
    tuple: [string, string, string, string]
  ): LaymanDocumentItem => ({
    id,
    folder,
    title: tuple[0],
    whyNeeded: tuple[1],
    whereToGet: tuple[2],
    feeHint: tuple[3],
  });

  const documentsBag: LaymanDocumentItem[] = [
    makeDoc('aadhaar', 'kyc', tpl.docs.aadhaar),
    makeDoc('pan', 'kyc', tpl.docs.pan),
    makeDoc('bankPassbook', 'kyc', tpl.docs.bankPassbook),
    ...(isSpecialCat ? [makeDoc('categoryCert', 'kyc', tpl.docs.categoryCert)] : []),
    makeDoc('placeProof', 'place', tpl.docs.placeProof),
    makeDoc('electricityBill', 'place', tpl.docs.electricityBill),
    makeDoc('udyam', 'license', tpl.docs.udyam),
    makeDoc('shopAct', 'license', tpl.docs.shopAct),
    ...(isFood ? [makeDoc('fssai', 'license', tpl.docs.fssai)] : []),
    ...(isMfg ? [makeDoc('spcb', 'license', tpl.docs.spcbOrWhite)] : []),
    makeDoc('gstin', 'license', tpl.docs.gstin),
    makeDoc('machineryQuote', 'loan', tpl.docs.machineryQuote),
    makeDoc('dprFile', 'loan', tpl.docs.dprFile),
  ];

  const chronologicalSteps: LaymanStepItem[] = tpl.steps.map((s, idx) => ({
    stepNumber: idx + 1,
    dayWindow: s[0],
    title: s[1],
    plainAction: s[2],
    whereToDo: s[3],
    feeHint: s[4],
  }));

  const warnings: LaymanWarningItem[] = [
    { id: 'free-udyam', title: tpl.warnings.freeUdyam[0], explanation: tpl.warnings.freeUdyam[1] },
    { id: 'no-pre-buy', title: tpl.warnings.noPreBuy[0], explanation: tpl.warnings.noPreBuy[1] },
    { id: 'no-collateral', title: tpl.warnings.noCollateral[0], explanation: tpl.warnings.noCollateral[1] },
    { id: 'own-margin', title: tpl.warnings.ownMargin[0], explanation: tpl.warnings.ownMargin[1] },
    isTrading
      ? { id: 'sector-note', title: tpl.warnings.tradingNote[0], explanation: tpl.warnings.tradingNote[1] }
      : { id: 'sector-note', title: tpl.warnings.generalNote[0], explanation: tpl.warnings.generalNote[1] },
  ];

  const mapsUrl = (query: string) =>
    `https://www.google.com/maps/search/${encodeURIComponent(query)}`;

  const departments: LaymanDepartmentCard[] = [
    {
      id: 'dic',
      officeName: `${tpl.offices.dic.name} (${districtLabel})`,
      shortTag: tpl.offices.dic.tag,
      fullAddressGuidance:
        liveDicAddress || `${statePolicy.nodalAgency} — ${tpl.offices.dic.addrSuffix}, ${locationLabel}`,
      whomToMeet: tpl.offices.dic.meet,
      whyVisit: tpl.offices.dic.why,
      documentsToCarry: tpl.offices.dic.docs,
      timingsAndFee: tpl.offices.dic.timings,
      portalUrl: statePolicy.nodalPortal,
      mapsQueryUrl: liveDicMapUri || mapsUrl(`District Industries Centre DIC ${locationLabel}`),
    },
    {
      id: 'csc',
      officeName: tpl.offices.csc.name,
      shortTag: tpl.offices.csc.tag,
      fullAddressGuidance: `${tpl.offices.csc.addr} (${districtLabel})`,
      whomToMeet: tpl.offices.csc.meet,
      whyVisit: tpl.offices.csc.why,
      documentsToCarry: tpl.offices.csc.docs,
      timingsAndFee: tpl.offices.csc.timings,
      portalUrl: 'https://locator.csccloud.in/',
      mapsQueryUrl: mapsUrl(`Common Service Centre CSC Jan Seva Kendra ${locationLabel}`),
    },
    {
      id: 'bank',
      officeName: `${tpl.offices.bank.name} (${districtLabel})`,
      shortTag: tpl.offices.bank.tag,
      fullAddressGuidance: `${tpl.offices.bank.addrSuffix} — ${locationLabel}`,
      whomToMeet: tpl.offices.bank.meet,
      whyVisit: tpl.offices.bank.why,
      documentsToCarry: tpl.offices.bank.docs,
      timingsAndFee: tpl.offices.bank.timings,
      portalUrl: 'https://www.jansamarth.in/',
      mapsQueryUrl: mapsUrl(`State Bank of India Lead District Manager LDM ${locationLabel}`),
    },
    {
      id: 'municipal',
      officeName: `${tpl.offices.municipal.name} (${districtLabel})`,
      shortTag: tpl.offices.municipal.tag,
      fullAddressGuidance: `${tpl.offices.municipal.addrSuffix}, ${locationLabel}`,
      whomToMeet: tpl.offices.municipal.meet,
      whyVisit: tpl.offices.municipal.why,
      documentsToCarry: tpl.offices.municipal.docs,
      timingsAndFee: tpl.offices.municipal.timings,
      mapsQueryUrl: mapsUrl(`Municipal Office Nagar Nigam Panchayat ${locationLabel}`),
    },
    ...(isFood
      ? [
          {
            id: 'fssai',
            officeName: `${tpl.offices.fssai.name} (${districtLabel})`,
            shortTag: tpl.offices.fssai.tag,
            fullAddressGuidance: `${tpl.offices.fssai.addrSuffix}, ${locationLabel}`,
            whomToMeet: tpl.offices.fssai.meet,
            whyVisit: tpl.offices.fssai.why,
            documentsToCarry: tpl.offices.fssai.docs,
            timingsAndFee: tpl.offices.fssai.timings,
            portalUrl: 'https://foscos.fssai.gov.in/',
            mapsQueryUrl: mapsUrl(`Food Safety Officer FSSAI CMO Office ${locationLabel}`),
          },
        ]
      : []),
    ...(isMfg
      ? [
          {
            id: 'spcb',
            officeName: `${tpl.offices.spcb.name} (${districtLabel})`,
            shortTag: tpl.offices.spcb.tag,
            fullAddressGuidance: `${tpl.offices.spcb.addrSuffix}, ${locationLabel}`,
            whomToMeet: tpl.offices.spcb.meet,
            whyVisit: tpl.offices.spcb.why,
            documentsToCarry: tpl.offices.spcb.docs,
            timingsAndFee: tpl.offices.spcb.timings,
            mapsQueryUrl: mapsUrl(`State Pollution Control Board Office ${locationLabel}`),
          },
        ]
      : []),
    ...(!isTrading
      ? [
          {
            id: 'rseti',
            officeName: `${tpl.offices.rseti.name} (${districtLabel})`,
            shortTag: tpl.offices.rseti.tag,
            fullAddressGuidance: `${tpl.offices.rseti.addrSuffix}, ${locationLabel}`,
            whomToMeet: tpl.offices.rseti.meet,
            whyVisit: tpl.offices.rseti.why,
            documentsToCarry: tpl.offices.rseti.docs,
            timingsAndFee: tpl.offices.rseti.timings,
            portalUrl: 'https://www.kviconline.gov.in/',
            mapsQueryUrl: mapsUrl(`RSETI Training Centre ${locationLabel}`),
          },
        ]
      : []),
  ];

  const spokenIntroPlan = `${tpl.summaryWords.planPrefix} ${profile.enterpriseName || profile.sector}, ${locationLabel}. ${tpl.summaryWords.subsidyWord} ₹${stacking.totalCombinedBenefitLakhs.toFixed(2)} Lakh. ${tpl.summaryWords.ownShareWord} ₹${stacking.ownEquityLakhs.toFixed(2)} Lakh. ${tpl.summaryWords.collateralWord} ${tpl.summaryWords.warningLead} ${warnings
    .slice(0, 3)
    .map((w) => `${w.title}: ${w.explanation}`)
    .join('. ')}`;

  const spokenDocumentsScript = `${tpl.summaryWords.docsLead} ${documentsBag
    .map((d, i) => `${i + 1}. ${d.title} — ${d.whyNeeded}`)
    .join('. ')}`;

  const spokenOfficesScript = `${tpl.summaryWords.officesLead} ${departments
    .map(
      (dep, i) =>
        `${i + 1}. ${dep.officeName}, ${dep.fullAddressGuidance}. ${tpl.summaryWords.meetWord}: ${dep.whomToMeet}. ${dep.whyVisit}`
    )
    .join('. ')}`;

  return {
    effectiveLanguageCode: effective.code,
    speechLang: langInfo.speechLang,
    copy: {
      ...baseCopy,
      spokenIntroPlan,
      spokenDocumentsScript,
      spokenOfficesScript,
    },
    documentsBag,
    chronologicalSteps,
    warnings,
    departments,
    helplines: tpl.helplines.map((h) => ({
      label: h[0],
      numberOrPortal: h[1],
      note: h[2],
    })),
  };
}

export function getSectorIconEmoji(sector: MsmeSector): string {
  switch (sector) {
    case 'Agri & Food Processing':
      return '🌾';
    case 'Manufacturing':
      return '🏭';
    case 'Textiles & Apparel':
      return '🧵';
    case 'Services':
      return '🛠️';
    case 'Trading / Retail':
      return '🏪';
    case 'EV & Green Energy':
      return '⚡';
    case 'IT & Electronics':
      return '💻';
    case 'Handicrafts & Khadi':
      return '🏺';
  }
}
