import { getLanguageInfo, resolveLanguageSupport } from '../data/languages';
import { ActiveModule, CoreUiLanguageCode, LanguageCode } from '../types/msme';

export type ExpertDeskCategory = 'loan_subsidy' | 'udyam_dic' | 'licenses_noc' | 'dpr_ca';
export type ExpertRequestType = 'chat' | 'callback';
export type ExpertTicketStatus = 'queued' | 'connected' | 'scheduled' | 'resolved';

export interface ExpertTicketRecord {
  id: string;
  ownerId: string;
  requesterName: string;
  phone: string;
  requestType: ExpertRequestType;
  deskCategory: ExpertDeskCategory;
  topic: string;
  preferredSlot: string;
  preferredLanguage: string;
  stateCode: string;
  district: string;
  sector: string;
  notes: string;
  status: ExpertTicketStatus;
  assignedExpertName: string;
  assignedExpertEmail: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ExpertChatMessage {
  id: string;
  ticketId: string;
  ticketOwnerId: string;
  senderUid: string;
  senderName: string;
  senderRole: 'founder' | 'expert';
  body: string;
  createdAtMs: number;
}

export interface ExpertDeskDefinition {
  id: ExpertDeskCategory;
  titleEn: string;
  titleHi: string;
  subtitleEn: string;
  subtitleHi: string;
  slaHintEn: string;
  slaHintHi: string;
}

export interface LocalizedDeskItem {
  title: string;
  subtitle: string;
  slaHint: string;
}

export const EXPERT_DESKS: ExpertDeskDefinition[] = [
  {
    id: 'loan_subsidy',
    titleEn: 'Loan & Subsidy Desk',
    titleHi: 'लोन व सब्सिडी विशेषज्ञ',
    subtitleEn: 'PMEGP, MUDRA, CGTMSE ₹10L waiver & State CIS',
    subtitleHi: 'PMEGP, MUDRA, बिना गारंटी लोन व राज्य सब्सिडी',
    slaHintEn: 'DIC / Banking Advisors',
    slaHintHi: 'DIC व बैंकिंग सलाहकार',
  },
  {
    id: 'udyam_dic',
    titleEn: 'Free Udyam & DIC Desk',
    titleHi: 'मुफ़्त Udyam व DIC डेस्क',
    subtitleEn: 'New setup order, CSC filing & NIC selection',
    subtitleHi: 'नया व्यवसाय क्रम, CSC फॉर्म व DIC मदद',
    slaHintEn: 'District MSME Counselors',
    slaHintHi: 'जिला MSME परामर्शदाता',
  },
  {
    id: 'licenses_noc',
    titleEn: 'Licenses & NOC Desk',
    titleHi: 'लाइसेंस व NOC विशेषज्ञ',
    subtitleEn: 'FSSAI, SPCB Pollution CTE, Shop Act & GSTIN',
    subtitleHi: 'FSSAI, प्रदूषण NOC, शॉप एक्ट व GSTIN',
    slaHintEn: 'Compliance Specialists',
    slaHintHi: 'लाइसेंस व अनुपालन विशेषज्ञ',
  },
  {
    id: 'dpr_ca',
    titleEn: 'CA & DPR Appraisal Desk',
    titleHi: 'CA व प्रोजेक्ट रिपोर्ट (DPR) डेस्क',
    subtitleEn: 'DSCR, Nayak Working Capital & Proforma Audit',
    subtitleHi: 'प्रोजेक्ट रिपोर्ट, DSCR व बैंक फाइल जांच',
    slaHintEn: 'Chartered Accountants / Analysts',
    slaHintHi: 'CA व प्रोजेक्ट रिपोर्ट विशेषज्ञ',
  },
];

export const CALLBACK_SLOTS = [
  { id: 'Immediate Callback (Today)', labelEn: 'As soon as possible (Today)', labelHi: 'आज जल्द से जल्द कॉल करें' },
  { id: 'Morning (10 AM - 1 PM)', labelEn: 'Morning (10:00 AM – 1:00 PM)', labelHi: 'सुबह (10:00 AM – 1:00 PM)' },
  { id: 'Afternoon (2 PM - 5 PM)', labelEn: 'Afternoon (2:00 PM – 5:00 PM)', labelHi: 'दोपहर (2:00 PM – 5:00 PM)' },
];

export const OFFICIAL_HUMAN_HELPLINES = [
  {
    name: 'MSME Champions & Udyam Helpdesk',
    phone: '1800-180-6763',
    hours: 'Toll-Free (Govt of India)',
  },
  {
    name: 'PMEGP / KVIC Subsidy Cell',
    phone: '1800-3000-0034',
    hours: 'Toll-Free (KVIC Support)',
  },
  {
    name: 'JanSamarth Loan Portal Desk',
    phone: '1800-571-2255',
    hours: 'Toll-Free (MUDRA / CGTMSE)',
  },
];

interface ExpertModalBundle {
  headerTitle: string;
  headerSubtitle: string;
  tabs: { chat: string; callback: string; desk: string };
  statuses: Record<ExpertTicketStatus, string>;
  desks: Record<ExpertDeskCategory, LocalizedDeskItem>;
  slots: Record<string, string>;
  labels: {
    selectDesk: string;
    startChatBtn: string;
    roomLiveHint: string;
    chatPlaceholder: string;
    sendBtn: string;
    nameLabel: string;
    phoneLabel: string;
    phoneError: string;
    topicLabel: string;
    topicPlaceholder: string;
    callbackTopicPlaceholder: string;
    slotLabel: string;
    preferredLangLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    submitCallBtn: string;
    callbackSuccessTitle: string;
    openChatForReqBtn: string;
    myRequestsTitle: string;
    directHelplineTitle: string;
    cloudSyncHint: string;
    expertWaitingBanner: string;
    switchToAdvisorQueue: string;
    backToFounderView: string;
    joinRoomBtn: string;
    liveServerOnline: string;
    connectingLabel: string;
    offlineLabel: string;
    speakBtn: string;
    stopBtn: string;
    dictateBtn: string;
    listeningBtn: string;
    advisorQueueIntro: string;
    noQueueTitle: string;
    noQueueDesc: string;
    joinChatAsExpertBtn: string;
    markScheduledBtn: string;
    markResolvedBtn: string;
  };
}

const MODAL_TRANSLATIONS: Record<CoreUiLanguageCode, ExpertModalBundle> = {
  en: {
    headerTitle: 'MSME Human Expert Desk',
    headerSubtitle: 'Real-time live chat or scheduled callback with human MSME advisors & CA mentors',
    tabs: { chat: 'Live Expert Chat', callback: 'Request a Call', desk: 'Advisor Queue' },
    statuses: { queued: 'Queued', connected: 'Connected', scheduled: 'Call Scheduled', resolved: 'Resolved' },
    desks: {
      loan_subsidy: { title: 'Loan & Subsidy Desk', subtitle: 'PMEGP, MUDRA, CGTMSE ₹10L waiver & State CIS', slaHint: 'DIC / Banking Advisors' },
      udyam_dic: { title: 'Free Udyam & DIC Desk', subtitle: 'New setup order, CSC filing & NIC selection', slaHint: 'District MSME Counselors' },
      licenses_noc: { title: 'Licenses & NOC Desk', subtitle: 'FSSAI, SPCB Pollution CTE, Shop Act & GSTIN', slaHint: 'Compliance Specialists' },
      dpr_ca: { title: 'CA & DPR Appraisal Desk', subtitle: 'DSCR, Nayak Working Capital & Proforma Audit', slaHint: 'Chartered Accountants / Analysts' },
    },
    slots: {
      'Immediate Callback (Today)': 'As soon as possible (Today)',
      'Morning (10 AM - 1 PM)': 'Morning (10:00 AM – 1:00 PM)',
      'Afternoon (2 PM - 5 PM)': 'Afternoon (2:00 PM – 5:00 PM)',
    },
    labels: {
      selectDesk: 'Choose Specialist Desk',
      startChatBtn: 'Start Live Consultation Room',
      roomLiveHint: 'Connected via real-time WebSocket. Any connected MSME advisor or CSC operator can join and reply live.',
      chatPlaceholder: 'Type your question or tap Speak to dictate...',
      sendBtn: 'Send',
      nameLabel: 'Your Name',
      phoneLabel: 'Mobile / WhatsApp Number (10 digits)',
      phoneError: 'Please enter a valid 10-digit Indian mobile number starting with 6–9.',
      topicLabel: 'What help do you need?',
      topicPlaceholder: 'e.g., Bank asking collateral below ₹10L / PMEGP & State CIS doubt',
      callbackTopicPlaceholder: 'e.g., Bank collateral objection on ₹15L PMEGP loan',
      slotLabel: 'Preferred Callback Slot',
      preferredLangLabel: 'Preferred Language',
      notesLabel: 'Details for the MSME Expert (Optional)',
      notesPlaceholder: 'Explain your business goal or bank/license blocker...',
      submitCallBtn: 'Submit Callback Request',
      callbackSuccessTitle: 'Callback request registered in the MSME Expert queue!',
      openChatForReqBtn: 'Open Live Chat Room for This Request',
      myRequestsTitle: 'Your Active Tickets & Callback Requests',
      directHelplineTitle: 'Or Dial Official Free Human Helplines Directly',
      cloudSyncHint: 'Sign in with Google in Cloud Dossiers anytime to sync tickets across devices.',
      expertWaitingBanner: 'Live room active — real replies from connected MSME advisors appear here immediately.',
      switchToAdvisorQueue: 'Open Advisor Reply Desk',
      backToFounderView: 'Back to Founder View',
      joinRoomBtn: 'Join Room',
      liveServerOnline: 'Live Server Connected',
      connectingLabel: 'Connecting...',
      offlineLabel: 'Offline',
      speakBtn: 'Speak',
      stopBtn: 'Stop',
      dictateBtn: 'Dictate by Voice',
      listeningBtn: 'Listening...',
      advisorQueueIntro: 'Live MSME Advisor Queue — Incoming founder chats and callback requests appear here in real time.',
      noQueueTitle: 'No active requests in queue right now',
      noQueueDesc: 'When a founder opens a live chat or submits a callback request, it streams here immediately.',
      joinChatAsExpertBtn: 'Join Chat & Reply as Expert',
      markScheduledBtn: 'Mark Call Scheduled',
      markResolvedBtn: 'Mark Resolved',
    },
  },
  hi: {
    headerTitle: 'MSME मानव विशेषज्ञ सहायता केंद्र',
    headerSubtitle: 'AI से आगे रियल-टाइम विशेषज्ञ चैट या फोन कॉल बैक बुक करें',
    tabs: { chat: 'लाइव चैट', callback: 'कॉल बैक बुक करें', desk: 'विशेषज्ञ कतार (Desk)' },
    statuses: { queued: 'कतार में', connected: 'लाइव जुड़े', scheduled: 'कॉल तय', resolved: 'सुलझाया गया' },
    desks: {
      loan_subsidy: { title: 'लोन व सब्सिडी विशेषज्ञ', subtitle: 'PMEGP, MUDRA, बिना गारंटी लोन व राज्य सब्सिडी', slaHint: 'DIC व बैंकिंग सलाहकार' },
      udyam_dic: { title: 'मुफ़्त Udyam व DIC डेस्क', subtitle: 'नया व्यवसाय क्रम, CSC फॉर्म व DIC मदद', slaHint: 'जिला MSME परामर्शदाता' },
      licenses_noc: { title: 'लाइसेंस व NOC विशेषज्ञ', subtitle: 'FSSAI, प्रदूषण NOC, शॉप एक्ट व GSTIN', slaHint: 'लाइसेंस व अनुपालन विशेषज्ञ' },
      dpr_ca: { title: 'CA व प्रोजेक्ट रिपोर्ट (DPR) डेस्क', subtitle: 'प्रोजेक्ट रिपोर्ट, DSCR व बैंक फाइल जांच', slaHint: 'CA व प्रोजेक्ट रिपोर्ट विशेषज्ञ' },
    },
    slots: {
      'Immediate Callback (Today)': 'आज जल्द से जल्द कॉल करें',
      'Morning (10 AM - 1 PM)': 'सुबह (10:00 AM – 1:00 PM)',
      'Afternoon (2 PM - 5 PM)': 'दोपहर (2:00 PM – 5:00 PM)',
    },
    labels: {
      selectDesk: 'विषय डेस्क चुनें',
      startChatBtn: 'लाइव सहायता टिकट शुरू करें',
      roomLiveHint: 'यह कमरा रियल-टाइम WebSocket से जुड़ा है। जुड़ा हुआ MSME विशेषज्ञ यहाँ सीधे जवाब दे सकता है।',
      chatPlaceholder: 'यहाँ अपनी समस्या लिखें या माइक दबाकर बोलें...',
      sendBtn: 'भेजें',
      nameLabel: 'आपका नाम',
      phoneLabel: 'मोबाइल / WhatsApp नंबर (10 अंक)',
      phoneError: 'कृपया सही 10 अंकों का भारतीय मोबाइल नंबर डालें (6–9 से शुरू)।',
      topicLabel: 'किस विषय में मदद चाहिए?',
      topicPlaceholder: 'उदा. बैंक ₹10L लोन पर ज़मीन गारंटी मांग रहा है / SPCB मदद',
      callbackTopicPlaceholder: 'उदा. ₹15L डेयरी प्लांट के लिए PMEGP सब्सिडी व बैंक लोन मदद',
      slotLabel: 'कॉल करने का सही समय',
      preferredLangLabel: 'पसंदीदा भाषा',
      notesLabel: 'पूरी बात या समस्या (वैकल्पिक)',
      notesPlaceholder: 'अपने प्रोजेक्ट या समस्या के बारे में थोड़ा लिखें या माइक से बोलें...',
      submitCallBtn: 'मुफ़्त कॉल बैक अनुरोध भेजें',
      callbackSuccessTitle: 'आपका कॉल बैक अनुरोध दर्ज हो गया है!',
      openChatForReqBtn: 'इस अनुरोध के लिए लाइव चैट रूम खोलें',
      myRequestsTitle: 'आपके सक्रिय अनुरोध व चैट',
      directHelplineTitle: 'तुरंत सरकारी मुफ़्त हेल्पलाइन पर कॉल करें',
      cloudSyncHint: 'Google साइन-इन करने पर टिकट सभी डिवाइस पर सुरक्षित रहते हैं।',
      expertWaitingBanner: 'लाइव कतार सक्रिय — विशेषज्ञ के जुड़ने पर जवाब यहीं दिखेगा।',
      switchToAdvisorQueue: 'विशेषज्ञ / CSC डेस्क खोलें',
      backToFounderView: 'उद्यमी दृश्य पर लौटें',
      joinRoomBtn: 'रूम खोलें',
      liveServerOnline: 'लाइव सर्वर जुड़ा है',
      connectingLabel: 'जुड़ रहा है...',
      offlineLabel: 'ऑफ़लाइन',
      speakBtn: 'बोलें',
      stopBtn: 'रोकें',
      dictateBtn: 'बोलकर लिखें',
      listeningBtn: 'सुन रहा हूँ...',
      advisorQueueIntro: 'लाइव MSME सलाहकार कतार — उद्यमियों के चैट और कॉल अनुरोध यहाँ तुरंत दिखते हैं।',
      noQueueTitle: 'कतार में अभी कोई सक्रिय अनुरोध नहीं है',
      noQueueDesc: 'जैसे ही कोई उद्यमी लाइव चैट या कॉल बैक अनुरोध भेजेगा, यहाँ तुरंत दिखेगा।',
      joinChatAsExpertBtn: 'चैट में जुड़ें और उत्तर दें',
      markScheduledBtn: 'कॉल तय करें',
      markResolvedBtn: 'सुलझा हुआ चिह्नित करें',
    },
  },
  bn: {
    headerTitle: 'MSME বিশেষজ্ঞ সহায়তা কেন্দ্র',
    headerSubtitle: 'মানব MSME উপদেষ্টা ও CA-দের সাথে রিয়েল-টাইম চ্যাট বা কল ব্যাক বুক করুন',
    tabs: { chat: 'লাইভ চ্যাট', callback: 'কল ব্যাক চান', desk: 'উপদেষ্টা সারি' },
    statuses: { queued: 'অপেক্ষমাণ', connected: 'যুক্ত হয়েছে', scheduled: 'কল নির্ধারিত', resolved: 'সমাধান হয়েছে' },
    desks: {
      loan_subsidy: { title: 'ঋণ ও ভর্তুকি ডেস্ক', subtitle: 'PMEGP, MUDRA, ₹10L জামানত-মুক্ত ঋণ ও রাজ্য CIS', slaHint: 'DIC ও ব্যাংকিং উপদেষ্টা' },
      udyam_dic: { title: 'বিনামূল্যে উদ্যম ও DIC ডেস্ক', subtitle: 'ব্যবসা শুরুর ধাপ, CSC ফর্ম ও NIC কোড', slaHint: 'জেলা MSME পরামর্শদাতা' },
      licenses_noc: { title: 'লাইসেন্স ও NOC ডেস্ক', subtitle: 'FSSAI, দূষণ NOC, শপ অ্যাক্ট ও GSTIN', slaHint: 'কমপ্লায়েন্স বিশেষজ্ঞ' },
      dpr_ca: { title: 'CA ও প্রজেক্ট রিপোর্ট (DPR) ডেস্ক', subtitle: 'DSCR, নায়ক কার্যকরী মূলধন ও অডিট', slaHint: 'চার্টার্ড অ্যাকাউন্ট্যান্ট' },
    },
    slots: {
      'Immediate Callback (Today)': 'যত দ্রুত সম্ভব (আজই)',
      'Morning (10 AM - 1 PM)': 'সকাল (১০:০০ AM – ১:০০ PM)',
      'Afternoon (2 PM - 5 PM)': 'দুপুর/বিকেল (২:০০ PM – ৫:০০ PM)',
    },
    labels: {
      selectDesk: 'বিশেষজ্ঞ বিভাগ বেছে নিন',
      startChatBtn: 'লাইভ সহায়তা চ্যাট শুরু করুন',
      roomLiveHint: 'রিয়েল-টাইম WebSocket দ্বারা যুক্ত। সংযুক্ত MSME উপদেষ্টা সরাসরি এখানে উত্তর দেবেন।',
      chatPlaceholder: 'আপনার প্রশ্ন লিখুন বা মাইক বোতাম চেপে বলুন...',
      sendBtn: 'পাঠান',
      nameLabel: 'আপনার নাম',
      phoneLabel: 'মোবাইল / WhatsApp নম্বর (১০ সংখ্যা)',
      phoneError: 'অনুগ্রহ করে ৬–৯ দিয়ে শুরু হওয়া সঠিক ১০ সংখ্যার ভারতীয় মোবাইল নম্বর দিন।',
      topicLabel: 'কোন বিষয়ে সাহায্য চাই?',
      topicPlaceholder: 'যেমন: ব্যাংক ₹10L ঋণে জমি জামানত চাইছে / PMEGP প্রশ্ন',
      callbackTopicPlaceholder: 'যেমন: ₹15L ডেয়ারি প্ল্যান্টে PMEGP ভর্তুকি ও ঋণ সহায়তা',
      slotLabel: 'কলের সুবিধাজনক সময়',
      preferredLangLabel: 'পছন্দের ভাষা',
      notesLabel: 'বিস্তারিত তথ্য (ঐচ্ছিক)',
      notesPlaceholder: 'আপনার ব্যবসা বা ব্যাংক/লাইসেন্স সমস্যা লিখুন বা বলুন...',
      submitCallBtn: 'বিনামূল্যে কল ব্যাক অনুরোধ পাঠান',
      callbackSuccessTitle: 'আপনার কল ব্যাক অনুরোধ নথিভুক্ত হয়েছে!',
      openChatForReqBtn: 'এই অনুরোধের লাইভ চ্যাট রুম খুলুন',
      myRequestsTitle: 'আপনার সক্রিয় অনুরোধ ও চ্যাট',
      directHelplineTitle: 'অথবা সরাসরি সরকারি ফ্রি হেল্পলাইনে কল করুন',
      cloudSyncHint: 'সব ডিভাইসে টিকিট সংরক্ষণ করতে ক্লাউড ডসিয়ারে Google সাইন-ইন করুন।',
      expertWaitingBanner: 'লাইভ রুম সক্রিয় — MSME উপদেষ্টা যুক্ত হলেই উত্তর এখানে দেখাবে।',
      switchToAdvisorQueue: 'উপদেষ্টা / CSC ডেস্ক খুলুন',
      backToFounderView: 'উদ্যোক্তা দৃশ্যে ফিরুন',
      joinRoomBtn: 'রুমে যোগ দিন',
      liveServerOnline: 'লাইভ সার্ভার যুক্ত',
      connectingLabel: 'সংযোগ হচ্ছে...',
      offlineLabel: 'অফলাইন',
      speakBtn: 'বলুন',
      stopBtn: 'থামুন',
      dictateBtn: 'বলে লিখুন',
      listeningBtn: 'শুনছি...',
      advisorQueueIntro: 'লাইভ MSME উপদেষ্টা সারি — উদ্যোক্তাদের চ্যাট ও কল অনুরোধ এখানে দেখা যাবে।',
      noQueueTitle: 'এখনো কোনো সক্রিয় অনুরোধ নেই',
      noQueueDesc: 'উদ্যোক্তা চ্যাট বা কল অনুরোধ পাঠালে সাথে সাথে এখানে আসবে।',
      joinChatAsExpertBtn: 'চ্যাটে যোগ দিয়ে উত্তর দিন',
      markScheduledBtn: 'কল নির্ধারিত চিহ্নিত করুন',
      markResolvedBtn: 'সমাধান হয়েছে চিহ্নিত করুন',
    },
  },
  mr: {
    headerTitle: 'MSME मानवी तज्ञ मदत केंद्र',
    headerSubtitle: 'MSME सल्लागार व CA मार्गदर्शकांसोबत थेट चॅट किंवा कॉल बॅक बुक करा',
    tabs: { chat: 'थेट चॅट', callback: 'कॉल बॅक मागवा', desk: 'तज्ञ रांग (Desk)' },
    statuses: { queued: 'प्रतीक्षेत', connected: 'जोडले गेले', scheduled: 'कॉल ठरला', resolved: 'सोडवले' },
    desks: {
      loan_subsidy: { title: 'कर्ज व अनुदान विभाग', subtitle: 'PMEGP, MUDRA, ₹10L विना-तारण कर्ज व राज्य CIS', slaHint: 'DIC व बँकिंग सल्लागार' },
      udyam_dic: { title: 'मोफत उद्यम व DIC मदत', subtitle: 'नवीन उद्योग क्रम, CSC अर्ज व NIC कोड', slaHint: 'जिल्हा MSME समुपदेशक' },
      licenses_noc: { title: 'परवाने व NOC विभाग', subtitle: 'FSSAI, प्रदूषण NOC, शॉप अ‍ॅक्ट व GSTIN', slaHint: 'अनुपालन तज्ञ' },
      dpr_ca: { title: 'CA व प्रकल्प अहवाल (DPR)', subtitle: 'DSCR, नायक खेळते भांडवल व ऑडिट', slaHint: 'चार्टर्ड अकाउंटंट' },
    },
    slots: {
      'Immediate Callback (Today)': 'शक्य तितक्या लवकर (आज)',
      'Morning (10 AM - 1 PM)': 'सकाळ (१०:०० AM – १:०० PM)',
      'Afternoon (2 PM - 5 PM)': 'दुपार (२:०० PM – ५:०० PM)',
    },
    labels: {
      selectDesk: 'तज्ञ विभाग निवडा',
      startChatBtn: 'थेट सल्ला चॅट सुरू करा',
      roomLiveHint: 'रिअल-टाइम WebSocket द्वारे जोडलेले. जोडलेले MSME सल्लागार येथे थेट उत्तर देतील.',
      chatPlaceholder: 'तुमचा प्रश्न लिहा किंवा माइक दाबून बोला...',
      sendBtn: 'पाठवा',
      nameLabel: 'तुमचे नाव',
      phoneLabel: 'मोबाईल / WhatsApp नंबर (१० अंकी)',
      phoneError: 'कृपया ६–९ ने सुरू होणारा अचूक १० अंकी भारतीय मोबाईल नंबर टाका.',
      topicLabel: 'कोणत्या विषयावर मदत हवी?',
      topicPlaceholder: 'उदा. बँक ₹10L कर्जावर जमीन गहाण मागत आहे / PMEGP शंका',
      callbackTopicPlaceholder: 'उदा. ₹15L डेअरी प्रकल्पासाठी PMEGP अनुदान व कर्ज मदत',
      slotLabel: 'कॉलची सोयीची वेळ',
      preferredLangLabel: 'आवडती भाषा',
      notesLabel: 'तपशील / अडचण (ऐच्छिक)',
      notesPlaceholder: 'तुमचा व्यवसाय किंवा बँक/परवाना अडचण लिहा किंवा बोला...',
      submitCallBtn: 'मोफत कॉल बॅक विनंती पाठवा',
      callbackSuccessTitle: 'तुमची कॉल बॅक विनंती नोंदवली गेली आहे!',
      openChatForReqBtn: 'या विनंतीसाठी थेट चॅट रूम उघडा',
      myRequestsTitle: 'तुमच्या सक्रिय विनंत्या व चॅट',
      directHelplineTitle: 'किंवा थेट मोफत सरकारी हेल्पलाइनवर कॉल करा',
      cloudSyncHint: 'सर्व डिव्हाइसवर तिकिटे जतन करण्यासाठी Google साइन-इन करा.',
      expertWaitingBanner: 'थेट रूम सुरू — सल्लागार जोडताच येथे उत्तर दिसेल.',
      switchToAdvisorQueue: 'तज्ञ / CSC रांग उघडा',
      backToFounderView: 'उद्योजक दृश्याकडे परत जा',
      joinRoomBtn: 'रूम उघडा',
      liveServerOnline: 'थेट सर्व्हर जोडला आहे',
      connectingLabel: 'जोडत आहे...',
      offlineLabel: 'ऑफलाइन',
      speakBtn: 'बोला',
      stopBtn: 'थांबा',
      dictateBtn: 'बोलून लिहा',
      listeningBtn: 'ऐकत आहे...',
      advisorQueueIntro: 'थेट MSME सल्लागार रांग — उद्योजकांचे चॅट व कॉल विनंत्या येथे रिअल-टाइम दिसतात.',
      noQueueTitle: 'सध्या रांगेत कोणतीही सक्रिय विनंती नाही',
      noQueueDesc: 'उद्योजकाने चॅट किंवा कॉल विनंती पाठवल्यास ती तात्काळ येथे दिसेल.',
      joinChatAsExpertBtn: 'चॅटमध्ये सहभागी होऊन उत्तर द्या',
      markScheduledBtn: 'कॉल ठरवला चिन्हांकित करा',
      markResolvedBtn: 'सोडवले चिन्हांकित करा',
    },
  },
  te: {
    headerTitle: 'MSME నిపుణుల సహాయ కేంద్రం',
    headerSubtitle: 'MSME సలహాదారులు & CA మెంటార్లతో రియల్-టైమ్ చాట్ లేదా కాల్‌బ్యాక్ బుక్ చేయండి',
    tabs: { chat: 'లైవ్ చాట్', callback: 'కాల్ అభ్యర్థించండి', desk: 'సలహాదారుల క్యూ' },
    statuses: { queued: 'క్యూలో ఉంది', connected: 'కనెక్ట్ అయింది', scheduled: 'కాల్ ఖరారైంది', resolved: 'పరిష్కరించబడింది' },
    desks: {
      loan_subsidy: { title: 'రుణం & సబ్సిడీ డెస్క్', subtitle: 'PMEGP, MUDRA, ₹10L పూచీకత్తు లేని రుణం & రాష్ట్ర CIS', slaHint: 'DIC & బ్యాంకింగ్ సలహాదారులు' },
      udyam_dic: { title: 'ఉచిత ఉద్యమ్ & DIC డెస్క్', subtitle: 'కొత్త సెటప్ క్రమం, CSC ఫారమ్ & NIC ఎంపిక', slaHint: 'జిల్లా MSME కౌన్సిలర్లు' },
      licenses_noc: { title: 'లైసెన్స్‌లు & NOC డెస్క్', subtitle: 'FSSAI, కాలుష్య NOC, షాప్ యాక్ట్ & GSTIN', slaHint: 'కంప్లయన్స్ నిపుణులు' },
      dpr_ca: { title: 'CA & DPR అప్రైజల్ డెస్క్', subtitle: 'DSCR, నాయక్ వర్కింగ్ క్యాపిటల్ & ఆడిట్', slaHint: 'చార్టర్డ్ అకౌంటెంట్లు' },
    },
    slots: {
      'Immediate Callback (Today)': 'వీలైనంత త్వరగా (ఈరోజే)',
      'Morning (10 AM - 1 PM)': 'ఉదయం (10:00 AM – 1:00 PM)',
      'Afternoon (2 PM - 5 PM)': 'మధ్యాహ్నం (2:00 PM – 5:00 PM)',
    },
    labels: {
      selectDesk: 'నిపుణుల విభాగాన్ని ఎంచుకోండి',
      startChatBtn: 'లైవ్ సహాయ చాట్ ప్రారంభించండి',
      roomLiveHint: 'రియల్-టైమ్ WebSocket ద్వారా కనెక్ట్ అయింది. MSME సలహాదారు ఇక్కడే ప్రత్యక్ష సమాధానం ఇస్తారు.',
      chatPlaceholder: 'మీ ప్రశ్నను టైప్ చేయండి లేదా మాట్లాడటానికి మైక్ నొక్కండి...',
      sendBtn: 'పంపండి',
      nameLabel: 'మీ పేరు',
      phoneLabel: 'మొబైల్ / WhatsApp నంబర్ (10 అంకెలు)',
      phoneError: 'దయచేసి 6–9 తో మొదలయ్యే 10 అంకెల భారతీయ మొబైల్ నంబర్ నమోదు చేయండి.',
      topicLabel: 'మీకు ఏ సహాయం కావాలి?',
      topicPlaceholder: 'ఉదా. ₹10L లోపు లోన్‌కు బ్యాంక్ భూమి హామీ అడుగుతోంది / PMEGP సందేహం',
      callbackTopicPlaceholder: 'ఉదా. ₹15L డెయిరీ యూనిట్‌కు PMEGP సబ్సిడీ & రుణ సహాయం',
      slotLabel: 'కాల్ చేయడానికి అనువైన సమయం',
      preferredLangLabel: 'ప్రాధాన్య భాష',
      notesLabel: 'పూర్తి వివరాలు (ఐచ్ఛికం)',
      notesPlaceholder: 'మీ వ్యాపార లక్ష్యం లేదా బ్యాంక్/లైసెన్స్ సమస్యను వివరించండి...',
      submitCallBtn: 'ఉచిత కాల్ బ్యాక్ అభ్యర్థన పంపండి',
      callbackSuccessTitle: 'మీ కాల్ బ్యాక్ అభ్యర్థన క్యూలో నమోదైంది!',
      openChatForReqBtn: 'ఈ అభ్యర్థన కోసం లైవ్ చాట్ రూమ్ తెరవండి',
      myRequestsTitle: 'మీ క్రియాశీల అభ్యర్థనలు & చాట్‌లు',
      directHelplineTitle: 'లేదా నేరుగా ఉచిత ప్రభుత్వ హెల్ప్‌లైన్‌లకు కాల్ చేయండి',
      cloudSyncHint: 'అన్ని పరికరాల్లో సేవ్ చేయడానికి Google తో సైన్-ఇన్ చేయండి.',
      expertWaitingBanner: 'లైవ్ రూమ్ సిద్ధం — MSME సలహాదారు చేరిన వెంటనే సమాధానం ఇక్కడ కనిపిస్తుంది.',
      switchToAdvisorQueue: 'సలహాదారు / CSC డెస్క్ తెరవండి',
      backToFounderView: 'వ్యాపారి వీక్షణకు తిరిగి వెళ్ళండి',
      joinRoomBtn: 'రూమ్‌లో చేరండి',
      liveServerOnline: 'లైవ్ సర్వర్ కనెక్ట్ అయింది',
      connectingLabel: 'కనెక్ట్ అవుతోంది...',
      offlineLabel: 'ఆఫ్‌లైన్',
      speakBtn: 'మాట్లాడండి',
      stopBtn: 'ఆపండి',
      dictateBtn: 'మాట్లాడి రాయండి',
      listeningBtn: 'వింటోంది...',
      advisorQueueIntro: 'లైవ్ MSME సలహాదారుల క్యూ — చాట్ మరియు కాల్ అభ్యర్థనలు వెంటనే ఇక్కడ కనిపిస్తాయి.',
      noQueueTitle: 'ప్రస్తుతం క్యూలో అభ్యర్థనలు లేవు',
      noQueueDesc: 'వ్యాపారి చాట్ లేదా కాల్ అభ్యర్థన పంపగానే ఇక్కడ తక్షణమే కనిపిస్తుంది.',
      joinChatAsExpertBtn: 'చాట్‌లో చేరి సమాధానం ఇవ్వండి',
      markScheduledBtn: 'కాల్ షెడ్యూల్ అయినట్లు గుర్తించండి',
      markResolvedBtn: 'పరిష్కరించబడింది',
    },
  },
  ta: {
    headerTitle: 'MSME நிபுணர் உதவி மையம்',
    headerSubtitle: 'MSME ஆலோசகர்கள் மற்றும் CA வழிகாட்டிகளுடன் நேரடி அரட்டை அல்லது அழைப்பு முன்பதிவு',
    tabs: { chat: 'நேரடி அரட்டை', callback: 'அழைப்பு கேட்கவும்', desk: 'ஆலோசகர் வரிசை' },
    statuses: { queued: 'வரிசையில்', connected: 'இணைக்கப்பட்டது', scheduled: 'அழைப்பு நேரம் குறிக்கப்பட்டது', resolved: 'தீர்க்கப்பட்டது' },
    desks: {
      loan_subsidy: { title: 'கடன் & மானியப் பிரிவு', subtitle: 'PMEGP, MUDRA, ₹10L பிணையில்லா கடன் & மாநில CIS', slaHint: 'DIC & வங்கி ஆலோசகர்கள்' },
      udyam_dic: { title: 'இலவச உதயம் & DIC பிரிவு', subtitle: 'தொழில் தொடங்கும் வரிசை, CSC படிவம் & NIC குறியீடு', slaHint: 'மாவட்ட MSME ஆலோசகர்கள்' },
      licenses_noc: { title: 'உரிமம் & NOC பிரிவு', subtitle: 'FSSAI, மாசுக் கட்டுப்பாட்டு NOC, கடை சட்டம் & GSTIN', slaHint: 'சட்ட இணக்க நிபுணர்கள்' },
      dpr_ca: { title: 'CA & திட்ட அறிக்கை (DPR)', subtitle: 'DSCR, நாயக் பணி மூலதனம் & தணிக்கை', slaHint: 'பட்டயக் கணக்காளர்கள் (CA)' },
    },
    slots: {
      'Immediate Callback (Today)': 'விரைவில் (இன்றே அழைக்கவும்)',
      'Morning (10 AM - 1 PM)': 'காலை (10:00 AM – 1:00 PM)',
      'Afternoon (2 PM - 5 PM)': 'மதியம் (2:00 PM – 5:00 PM)',
    },
    labels: {
      selectDesk: 'நிபுணர் பிரிவைத் தேர்ந்தெடுக்கவும்',
      startChatBtn: 'நேரடி உதவி அரட்டையைத் தொடங்குக',
      roomLiveHint: 'நிகழ்நேர WebSocket மூலம் இணைக்கப்பட்டுள்ளது. MSME ஆலோசகர் இங்கே உடனடியாக பதிலளிப்பார்.',
      chatPlaceholder: 'உங்கள் கேள்வியை தட்டச்சு செய்யவும் அல்லது பேச மைக்கை அழுத்தவும்...',
      sendBtn: 'அனுப்பு',
      nameLabel: 'உங்கள் பெயர்',
      phoneLabel: 'மொபைல் / WhatsApp எண் (10 இலக்கம்)',
      phoneError: '6–9 இல் தொடங்கும் சரியான 10 இலக்க இந்திய மொபைல் எண்ணை உள்ளிடவும்.',
      topicLabel: 'எந்த விஷயத்தில் உதவி தேவை?',
      topicPlaceholder: 'எ.கா: ₹10L கடனுக்கு வங்கி சொத்து பிணை கேட்கிறது / PMEGP சந்தேகம்',
      callbackTopicPlaceholder: 'எ.கா: ₹15L பால் பண்ணை திட்டத்திற்கு PMEGP மானியம் & வங்கி கடன்',
      slotLabel: 'அழைப்புக்கு ஏற்ற நேரம்',
      preferredLangLabel: 'விருப்ப மொழி',
      notesLabel: 'கூடுதல் விவரங்கள் (விருப்பம்)',
      notesPlaceholder: 'உங்கள் தொழில் இலக்கு அல்லது வங்கி/உரிமச் சிக்கலைக் கூறவும்...',
      submitCallBtn: 'இலவச அழைப்பு கோரிக்கை அனுப்புக',
      callbackSuccessTitle: 'உங்கள் அழைப்பு கோரிக்கை நிபுணர் வரிசையில் சேர்க்கப்பட்டது!',
      openChatForReqBtn: 'இந்த கோரிக்கைக்கான நேரடி அரட்டையைத் திறக்கவும்',
      myRequestsTitle: 'உங்கள் செயலில் உள்ள கோரிக்கைகள்',
      directHelplineTitle: 'அல்லது நேரடியாக இலவச அரசு உதவி எண்களை அழைக்கவும்',
      cloudSyncHint: 'எல்லா சாதனங்களிலும் சேமிக்க Google உள்நுழைவு செய்யவும்.',
      expertWaitingBanner: 'நேரடி அறை தயார் — MSME ஆலோசகர் இணைந்தவுடன் பதில் இங்கே தோன்றும்.',
      switchToAdvisorQueue: 'ஆலோசகர் / CSC பிரிவைத் திற',
      backToFounderView: 'தொழில்முனைவோர் பக்கத்திற்கு திரும்பு',
      joinRoomBtn: 'அறையில் சேர்',
      liveServerOnline: 'நேரடி சேவையகம் இணைந்தது',
      connectingLabel: 'இணைக்கிறது...',
      offlineLabel: 'ஆஃப்லைன்',
      speakBtn: 'பேசுக',
      stopBtn: 'நிறுத்து',
      dictateBtn: 'பேசிக் கூறுங்கள்',
      listeningBtn: 'கேட்கிறது...',
      advisorQueueIntro: 'நேரடி MSME ஆலோசகர் வரிசை — புதிய அரட்டை & அழைப்பு கோரிக்கைகள் உடனே தோன்றும்.',
      noQueueTitle: 'தற்போது வரிசையில் கோரிக்கைகள் இல்லை',
      noQueueDesc: 'தொழில்முனைவோர் அரட்டை அல்லது அழைப்பு கோரிக்கை அனுப்பும்போது இங்கே உடனே தெரியும்.',
      joinChatAsExpertBtn: 'அரட்டையில் இணைந்து பதிலளிக்கவும்',
      markScheduledBtn: 'அழைப்பு குறிக்கப்பட்டது',
      markResolvedBtn: 'தீர்க்கப்பட்டது எனக் குறி',
    },
  },
  gu: {
    headerTitle: 'MSME નિષ્ણાત સહાય કેન્દ્ર',
    headerSubtitle: 'MSME સલાહકારો અને CA માર્ગદર્શકો સાથે લાઇવ ચેટ અથવા કોલ બેક બુક કરો',
    tabs: { chat: 'લાઇવ ચેટ', callback: 'કોલ બેક માંગો', desk: 'નિષ્ણાત કતાર' },
    statuses: { queued: 'કતારમાં', connected: 'જોડાયેલ', scheduled: 'કોલ નક્કી', resolved: 'ઉકેલાયું' },
    desks: {
      loan_subsidy: { title: 'લોન અને સબસિડી ડેસ્ક', subtitle: 'PMEGP, MUDRA, ₹10L ગેરંટી-મુક્ત લોન અને રાજ્ય CIS', slaHint: 'DIC / બેંકિંગ સલાહકારો' },
      udyam_dic: { title: 'મફત ઉદ્યમ અને DIC ડેસ્ક', subtitle: 'નવો વ્યવસાય ક્રમ, CSC ફોર્મ અને NIC કોડ', slaHint: 'જિલ્લા MSME સલાહકાર' },
      licenses_noc: { title: 'લાઇસન્સ અને NOC ડેસ્ક', subtitle: 'FSSAI, પ્રદૂષણ NOC, શોપ એક્ટ અને GSTIN', slaHint: 'નિયમનકારી નિષ્ણાતો' },
      dpr_ca: { title: 'CA અને DPR મૂલ્યાંકન ડેસ્ક', subtitle: 'DSCR, નાયક વર્કિંગ કેપિટલ અને ઓડિટ', slaHint: 'ચાર્ટર્ડ એકાઉન્ટન્ટ્સ' },
    },
    slots: {
      'Immediate Callback (Today)': 'શક્ય તેટલી વહેલી તકે (આજે જ)',
      'Morning (10 AM - 1 PM)': 'સવાર (10:00 AM – 1:00 PM)',
      'Afternoon (2 PM - 5 PM)': 'બપોર (2:00 PM – 5:00 PM)',
    },
    labels: {
      selectDesk: 'નિષ્ણાત વિભાગ પસંદ કરો',
      startChatBtn: 'લાઇવ સહાય ચેટ શરૂ કરો',
      roomLiveHint: 'રીઅલ-ટાઇમ WebSocket સાથે જોડાયેલ. જોડાયેલ MSME સલાહકાર અહીં સીધો જવાબ આપશે.',
      chatPlaceholder: 'તમારો પ્રશ્ન લખો અથવા બોલવા માટે માઇક દબાવો...',
      sendBtn: 'મોકલો',
      nameLabel: 'તમારું નામ',
      phoneLabel: 'મોબાઇલ / WhatsApp નંબર (૧૦ અંક)',
      phoneError: 'કૃપા કરીને ૬–૯ થી શરૂ થતો સાચો ૧૦ અંકનો ભારતીય મોબાઇલ નંબર દાખલ કરો.',
      topicLabel: 'કઈ બાબતમાં મદદ જોઈએ છે?',
      topicPlaceholder: 'દા.ત., બેંક ₹10L લોન પર જમીન ગેરંટી માંગે છે / PMEGP પ્રશ્ન',
      callbackTopicPlaceholder: 'દા.ત., ₹15L ડેરી પ્લાન્ટ માટે PMEGP સબસિડી અને લોન મદદ',
      slotLabel: 'કોલ માટે યોગ્ય સમય',
      preferredLangLabel: 'પસંદગીની ભાષા',
      notesLabel: 'વધુ વિગતો (વૈકલ્પિક)',
      notesPlaceholder: 'તમારો વ્યવસાય અથવા બેંક/લાઇસન્સ મુશ્કેલી સમજાવો...',
      submitCallBtn: 'મફત કોલ બેક વિનંતી મોકલો',
      callbackSuccessTitle: 'તમારી કોલ બેક વિનંતી નોંધાઈ ગઈ છે!',
      openChatForReqBtn: 'આ વિનંતી માટે લાઇવ ચેટ રૂમ ખોલો',
      myRequestsTitle: 'તમારી સક્રિય વિનંતીઓ અને ચેટ',
      directHelplineTitle: 'અથવા સીધી સરકારી ટોલ-ફ્રી હેલ્પલાઇન પર કોલ કરો',
      cloudSyncHint: 'બધા ઉપકરણોમાં સેવ કરવા Google સાઇન-ઇન કરો.',
      expertWaitingBanner: 'લાઇવ રૂમ ચાલુ — નિષ્ણાત જોડાતા જ અહીં જવાબ દેખાશે.',
      switchToAdvisorQueue: 'સલાહકાર / CSC ડેસ્ક ખોલો',
      backToFounderView: 'ઉદ્યોગસાહસિક દૃશ્ય પર પાછા જાઓ',
      joinRoomBtn: 'રૂમમાં જોડાઓ',
      liveServerOnline: 'લાઇવ સર્વર જોડાયેલ',
      connectingLabel: 'જોડાઈ રહ્યું છે...',
      offlineLabel: 'ઓફલાઇન',
      speakBtn: 'બોલો',
      stopBtn: 'રોકો',
      dictateBtn: 'બોલીને લખો',
      listeningBtn: 'સાંભળી રહ્યું છે...',
      advisorQueueIntro: 'લાઇવ MSME સલાહકાર કતાર — આવતી ચેટ અને કોલ વિનંતીઓ અહીં તરત દેખાશે.',
      noQueueTitle: 'હાલમાં કતારમાં કોઈ સક્રિય વિનંતી નથી',
      noQueueDesc: 'જ્યારે ઉદ્યમી ચેટ અથવા કોલ વિનંતી મોકલશે ત્યારે અહીં તરત દેખાશે.',
      joinChatAsExpertBtn: 'ચેટમાં જોડાઓ અને જવાબ આપો',
      markScheduledBtn: 'કોલ નક્કી ચિહ્નિત કરો',
      markResolvedBtn: 'ઉકેલાયું ચિહ્નિત કરો',
    },
  },
  kn: {
    headerTitle: 'MSME ತಜ್ಞರ ಸಹಾಯ ಕೇಂದ್ರ',
    headerSubtitle: 'MSME ಸಲಹೆಗಾರರು ಮತ್ತು CA ಮಾರ್ಗದರ್ಶಕರೊಂದಿಗೆ ಲೈವ್ ಚಾಟ್ ಅಥವಾ ಕಾಲ್‌ಬ್ಯಾಕ್ ಬುಕ್ ಮಾಡಿ',
    tabs: { chat: 'ಲೈವ್ ಚಾಟ್', callback: 'ಕಾಲ್ ವಿನಂತಿ', desk: 'ತಜ್ಞರ ಸರದಿ' },
    statuses: { queued: 'ಸರದಿಯಲ್ಲಿದೆ', connected: 'ಸಂಪರ್ಕಿತ', scheduled: 'ಕರೆ ನಿಗದಿ', resolved: 'ಪರಿಹಾರವಾಗಿದೆ' },
    desks: {
      loan_subsidy: { title: 'ಸಾಲ ಮತ್ತು ಸಬ್ಸಿಡಿ ವಿಭಾಗ', subtitle: 'PMEGP, MUDRA, ₹10L ಆಧಾರರಹಿತ ಸಾಲ & ರಾಜ್ಯ CIS', slaHint: 'DIC / ಬ್ಯಾಂಕಿಂಗ್ ಸಲಹೆಗಾರರು' },
      udyam_dic: { title: 'ಉಚಿತ ಉದ್ಯಮ್ & DIC ವಿಭಾಗ', subtitle: 'ಹೊಸ ಉದ್ಯಮ ಕ್ರಮ, CSC ಫಾರ್ಮ್ & NIC ಆಯ್ಕೆ', slaHint: 'ಜಿಲ್ಲಾ MSME ಆಪ್ತಸಲಹೆಗಾರರು' },
      licenses_noc: { title: 'ಪರವಾನಗಿ & NOC ವಿಭಾಗ', subtitle: 'FSSAI, ಮಾಲಿನ್ಯ NOC, ಶಾಪ್ ಆಕ್ಟ್ & GSTIN', slaHint: 'ಅನುಸರಣೆ ತಜ್ಞರು' },
      dpr_ca: { title: 'CA & DPR ಮೌಲ್ಯಮಾಪನ', subtitle: 'DSCR, ನಾಯಕ್ ವರ್ಕಿಂಗ್ ಕ್ಯಾಪಿಟಲ್ & ಆಡಿಟ್', slaHint: 'ಚಾರ್ಟರ್ಡ್ ಅಕೌಂಟೆಂಟ್‌ಗಳು' },
    },
    slots: {
      'Immediate Callback (Today)': 'ಸಾಧ್ಯವಾದಷ್ಟು ಬೇಗ (ಇಂದೇ)',
      'Morning (10 AM - 1 PM)': 'ಬೆಳಿಗ್ಗೆ (10:00 AM – 1:00 PM)',
      'Afternoon (2 PM - 5 PM)': 'ಮಧ್ಯಾಹ್ನ (2:00 PM – 5:00 PM)',
    },
    labels: {
      selectDesk: 'ತಜ್ಞರ ವಿಭಾಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
      startChatBtn: 'ಲೈವ್ ಸಹಾಯ ಚಾಟ್ ಪ್ರಾರಂಭಿಸಿ',
      roomLiveHint: 'ನೈಜ-ಸಮಯದ WebSocket ಮೂಲಕ ಸಂಪರ್ಕಿತವಾಗಿದೆ. MSME ಸಲಹೆಗಾರರು ಇಲ್ಲಿ ನೇರವಾಗಿ ಉತ್ತರಿಸುತ್ತಾರೆ.',
      chatPlaceholder: 'ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮಾತನಾಡಲು ಮೈಕ್ ಒತ್ತಿ...',
      sendBtn: 'ಕಳುಹಿಸಿ',
      nameLabel: 'ನಿಮ್ಮ ಹೆಸರು',
      phoneLabel: 'ಮೊಬೈಲ್ / WhatsApp ಸಂಖ್ಯೆ (10 ಅಂಕಿ)',
      phoneError: 'ದಯವಿಟ್ಟು 6–9 ರಿಂದ ಪ್ರಾರಂಭವಾಗುವ ಸರಿಯಾದ 10 ಅಂಕಿಯ ಭಾರತೀಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.',
      topicLabel: 'ಯಾವ ವಿಷಯದಲ್ಲಿ ಸಹಾಯ ಬೇಕು?',
      topicPlaceholder: 'ಉದಾ: ₹10L ಒಳಗಿನ ಸಾಲಕ್ಕೆ ಬ್ಯಾಂಕ್ ಭೂಮಿ ಜಾಮೀನು ಕೇಳುತ್ತಿದೆ / PMEGP ಸಂದೇಹ',
      callbackTopicPlaceholder: 'ಉದಾ: ₹15L ಡೈರಿ ಘಟಕಕ್ಕೆ PMEGP ಸಬ್ಸಿಡಿ ಮತ್ತು ಸಾಲದ ನೆರವು',
      slotLabel: 'ಕರೆ ಮಾಡಲು ಅನುಕೂಲಕರ ಸಮಯ',
      preferredLangLabel: 'ಆದ್ಯತೆಯ ಭಾಷೆ',
      notesLabel: 'ವಿವರಗಳು (ಐಚ್ಛಿಕ)',
      notesPlaceholder: 'ನಿಮ್ಮ ಉದ್ಯಮ ಅಥವಾ ಬ್ಯಾಂಕ್/ಪರವಾನಗಿ ಸಮಸ್ಯೆಯನ್ನು ವಿವರಿಸಿ...',
      submitCallBtn: 'ಉಚಿತ ಕಾಲ್‌ಬ್ಯಾಕ್ ವಿನಂತಿ ಕಳುಹಿಸಿ',
      callbackSuccessTitle: 'ನಿಮ್ಮ ಕಾಲ್‌ಬ್ಯಾಕ್ ವಿನಂತಿ ಸರದಿಯಲ್ಲಿ ದಾಖಲಾಗಿದೆ!',
      openChatForReqBtn: 'ಈ ವಿನಂತಿಗಾಗಿ ಲೈವ್ ಚಾಟ್ ರೂಮ್ ತೆರೆಯಿರಿ',
      myRequestsTitle: 'ನಿಮ್ಮ ಸಕ್ರಿಯ ವಿನಂತಿಗಳು & ಚಾಟ್‌ಗಳು',
      directHelplineTitle: 'ಅಥವಾ ನೇರವಾಗಿ ಉಚಿತ ಸರ್ಕಾರಿ ಸಹಾಯವಾಣಿಗೆ ಕರೆ ಮಾಡಿ',
      cloudSyncHint: 'ಎಲ್ಲಾ ಸಾಧನಗಳಲ್ಲಿ ಉಳಿಸಲು Google ನಲ್ಲಿ ಸೈನ್-ಇನ್ ಮಾಡಿ.',
      expertWaitingBanner: 'ಲೈವ್ ರೂಮ್ ಸಕ್ರಿಯವಾಗಿದೆ — ತಜ್ಞರು ಸೇರಿದ ತಕ್ಷಣ ಉತ್ತರ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.',
      switchToAdvisorQueue: 'ಸಲಹೆಗಾರ / CSC ಡೆಸ್ಕ್ ತೆರೆಯಿರಿ',
      backToFounderView: 'ಉದ್ಯಮಿ ನೋಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
      joinRoomBtn: 'ರೂಮ್ ಸೇರಿ',
      liveServerOnline: 'ಲೈವ್ ಸರ್ವರ್ ಸಂಪರ್ಕಿತ',
      connectingLabel: 'ಸಂಪರ್ಕಿಸುತ್ತಿದೆ...',
      offlineLabel: 'ಆಫ್‌ಲೈನ್',
      speakBtn: 'ಮಾತನಾಡಿ',
      stopBtn: 'ನಿಲ್ಲಿಸಿ',
      dictateBtn: 'ಮಾತನಾಡಿ ಬರೆಯಿರಿ',
      listeningBtn: 'ಕೇಳುತ್ತಿದೆ...',
      advisorQueueIntro: 'ಲೈವ್ MSME ಸಲಹೆಗಾರರ ಸರದಿ — ಉದ್ಯಮಿಗಳ ಚಾಟ್ ಮತ್ತು ಕರೆ ವಿನಂತಿಗಳು ಇಲ್ಲಿ ತಕ್ಷಣ ಕಾಣಿಸುತ್ತವೆ.',
      noQueueTitle: 'ಸದ್ಯಕ್ಕೆ ಸರದಿಯಲ್ಲಿ ಯಾವುದೇ ವಿನಂತಿಗಳಿಲ್ಲ',
      noQueueDesc: 'ಉದ್ಯಮಿಗಳು ಲೈವ್ ಚಾಟ್ ಅಥವಾ ಕರೆ ವಿನಂತಿ ಕಳುಹಿಸಿದಾಗ ತಕ್ಷಣ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.',
      joinChatAsExpertBtn: 'ಚಾಟ್‌ಗೆ ಸೇರಿ ಉತ್ತರಿಸಿ',
      markScheduledBtn: 'ಕರೆ ನಿಗದಿಯಾಗಿದೆ ಗುರುತಿಸಿ',
      markResolvedBtn: 'ಪರಿಹಾರವಾಗಿದೆ ಗುರುತಿಸಿ',
    },
  },
  ml: {
    headerTitle: 'MSME വിദഗ്ധ സഹായ കേന്ദ്രം',
    headerSubtitle: 'MSME ഉപദേശകരുമായും CA മെന്റർമാരുമായും ലൈവ് ചാറ്റ് അല്ലെങ്കിൽ കോൾ ബാക്ക് ബുക്ക് ചെയ്യുക',
    tabs: { chat: 'ലൈവ് ചാറ്റ്', callback: 'കോൾ ആവശ്യപ്പെടുക', desk: 'വിദഗ്ധ ക്യൂ' },
    statuses: { queued: 'ക്യൂവിൽ', connected: 'ബന്ധപ്പെട്ടു', scheduled: 'കോൾ നിശ്ചയിച്ചു', resolved: 'പരിഹരിച്ചു' },
    desks: {
      loan_subsidy: { title: 'വായ്പ & സബ്സിഡി ഡെസ്ക്', subtitle: 'PMEGP, MUDRA, ₹10L ഈടില്ലാത്ത വായ്പ & സംസ്ഥാന CIS', slaHint: 'DIC / ബാങ്കിംഗ് ഉപദേശകർ' },
      udyam_dic: { title: 'സൗജന്യ ഉദ്യം & DIC ഡെസ്ക്', subtitle: 'തുടക്ക ക്രമം, CSC ഫോം & NIC തിരഞ്ഞെടുക്കൽ', slaHint: 'ജില്ലാ MSME കൗൺസിലർമാർ' },
      licenses_noc: { title: 'ലൈസൻസ് & NOC ഡെസ്ക്', subtitle: 'FSSAI, മലിനീകരണ NOC, ഷോപ്പ് ആക്ട് & GSTIN', slaHint: 'കംപ്ലയൻസ് വിദഗ്ധർ' },
      dpr_ca: { title: 'CA & DPR വിലയിരുത്തൽ ഡെസ്ക്', subtitle: 'DSCR, നായക് വർക്കിംഗ് ക്യാപിറ്റൽ & ഓഡിറ്റ്', slaHint: 'ചാർട്ടേഡ് അക്കൗണ്ടന്റുമാർ' },
    },
    slots: {
      'Immediate Callback (Today)': 'എത്രയും വേഗം (ഇന്നുതന്നെ)',
      'Morning (10 AM - 1 PM)': 'രാവിലെ (10:00 AM – 1:00 PM)',
      'Afternoon (2 PM - 5 PM)': 'ഉച്ചയ്ക്ക് (2:00 PM – 5:00 PM)',
    },
    labels: {
      selectDesk: 'വിദഗ്ധ വിഭാഗം തിരഞ്ഞെടുക്കുക',
      startChatBtn: 'ലൈവ് സഹായ ചാറ്റ് ആരംഭിക്കുക',
      roomLiveHint: 'റിയൽ-ടൈം WebSocket വഴി ബന്ധിപ്പിച്ചിരിക്കുന്നു. MSME ഉപദേശകൻ ഇവിടെ നേരിട്ട് മറുപടി നൽകും.',
      chatPlaceholder: 'നിങ്ങളുടെ ചോദ്യം ടൈപ്പ് ചെയ്യുക അല്ലെങ്കിൽ സംസാരിക്കാൻ മൈക്ക് അമർത്തുക...',
      sendBtn: 'അയയ്ക്കുക',
      nameLabel: 'നിങ്ങളുടെ പേര്',
      phoneLabel: 'മൊബൈൽ / WhatsApp നമ്പർ (10 അക്കം)',
      phoneError: '6–9 ൽ തുടങ്ങുന്ന ശരിയായ 10 അക്ക ഇന്ത്യൻ മൊബൈൽ നമ്പർ നൽകുക.',
      topicLabel: 'എന്ത് സഹായമാണ് വേണ്ടത്?',
      topicPlaceholder: 'ഉദാ. ₹10L താഴെയുള്ള വായ്പയ്ക്ക് ബാങ്ക് ജാമ്യം ചോദിക്കുന്നു / PMEGP സംശയം',
      callbackTopicPlaceholder: 'ഉദാ. ₹15L ഡയറി യൂണിറ്റിന് PMEGP സബ്സിഡിയും വായ്പയും',
      slotLabel: 'വിളിക്കാൻ അനുയോജ്യമായ സമയം',
      preferredLangLabel: 'ഇഷ്ട ഭാഷ',
      notesLabel: 'കൂടുതൽ വിവരങ്ങൾ (ഐച്ഛികം)',
      notesPlaceholder: 'നിങ്ങളുടെ സംരംഭമോ ബാങ്ക്/ലൈസൻസ് തടസ്സമോ വിശദീകരിക്കുക...',
      submitCallBtn: 'സൗജന്യ കോൾ ബാക്ക് അഭ്യർത്ഥന അയയ്ക്കുക',
      callbackSuccessTitle: 'നിങ്ങളുടെ കോൾ ബാക്ക് അഭ്യർത്ഥന രേഖപ്പെടുത്തി!',
      openChatForReqBtn: 'ഈ അഭ്യർത്ഥനയുടെ ലൈവ് ചാറ്റ് റൂം തുറക്കുക',
      myRequestsTitle: 'നിങ്ങളുടെ സജീവ അഭ്യർത്ഥനകളും ചാറ്റുകളും',
      directHelplineTitle: 'അല്ലെങ്കിൽ സൗജന്യ സർക്കാർ ഹെൽപ്പ്‌ലൈനുകളിൽ നേരിട്ട് വിളിക്കുക',
      cloudSyncHint: 'എല്ലാ ഉപകരണങ്ങളിലും സേവ് ചെയ്യാൻ Google സൈൻ-ഇൻ ചെയ്യുക.',
      expertWaitingBanner: 'ലൈവ് റൂം സജീവമാണ് — ഉപദേശകൻ ചേരുമ്പോൾ മറുപടി ഇവിടെ കാണാം.',
      switchToAdvisorQueue: 'ഉപദേശക / CSC ഡെസ്ക് തുറക്കുക',
      backToFounderView: 'സംരംഭക കാഴ്ചയിലേക്ക് മടങ്ങുക',
      joinRoomBtn: 'റൂമിൽ ചേരുക',
      liveServerOnline: 'ലൈവ് സെർവർ ബന്ധിപ്പിച്ചു',
      connectingLabel: 'ബന്ധിപ്പിക്കുന്നു...',
      offlineLabel: 'ഓഫ്‌ലൈൻ',
      speakBtn: 'സംസാരിക്കുക',
      stopBtn: 'നിർത്തുക',
      dictateBtn: 'പറഞ്ഞ് എഴുതുക',
      listeningBtn: 'കേൾക്കുന്നു...',
      advisorQueueIntro: 'ലൈവ് MSME ഉപദേശക ക്യൂ — പുതിയ ചാറ്റുകളും കോൾ അഭ്യർത്ഥനകളും ഇവിടെ ഉടൻ കാണാം.',
      noQueueTitle: 'ക്യൂവിൽ ഇപ്പോൾ അഭ്യർത്ഥനകളൊന്നുമില്ല',
      noQueueDesc: 'ഒരു സംരംഭകൻ ചാറ്റോ കോൾ അഭ്യർത്ഥനയോ അയക്കുമ്പോൾ ഉടൻ ഇവിടെ കാണാം.',
      joinChatAsExpertBtn: 'ചാറ്റിൽ ചേർന്ന് മറുപടി നൽകുക',
      markScheduledBtn: 'കോൾ നിശ്ചയിച്ചതായി അടയാളപ്പെടുത്തുക',
      markResolvedBtn: 'പരിഹരിച്ചതായി രേഖപ്പെടുത്തുക',
    },
  },
  pa: {
    headerTitle: 'MSME ਮਾਹਿਰ ਸਹਾਇਤਾ ਕੇਂਦਰ',
    headerSubtitle: 'MSME ਸਲਾਹਕਾਰਾਂ ਅਤੇ CA ਮਾਹਿਰਾਂ ਨਾਲ ਲਾਈਵ ਚੈਟ ਜਾਂ ਕਾਲ ਬੈਕ ਬੁੱਕ ਕਰੋ',
    tabs: { chat: 'ਲਾਈਵ ਚੈਟ', callback: 'ਕਾਲ ਬੈਕ ਬੁੱਕ ਕਰੋ', desk: 'ਮਾਹਿਰ ਕਤਾਰ' },
    statuses: { queued: 'ਕਤਾਰ ਵਿੱਚ', connected: 'ਜੁੜ ਗਿਆ', scheduled: 'ਕਾਲ ਤੈਅ', resolved: 'ਹੱਲ ਹੋਇਆ' },
    desks: {
      loan_subsidy: { title: 'ਕਰਜ਼ਾ ਤੇ ਸਬਸਿਡੀ ਡੈਸਕ', subtitle: 'PMEGP, MUDRA, ₹10L ਬਿਨਾਂ ਗਾਰੰਟੀ ਕਰਜ਼ਾ ਤੇ ਰਾਜ CIS', slaHint: 'DIC / ਬੈਂਕਿੰਗ ਸਲਾਹਕਾਰ' },
      udyam_dic: { title: 'ਮੁਫ਼ਤ ਉਦਯਮ ਤੇ DIC ਡੈਸਕ', subtitle: 'ਨਵਾਂ ਸੈੱਟਅੱਪ ਕ੍ਰਮ, CSC ਫਾਰਮ ਤੇ NIC ਚੋਣ', slaHint: 'ਜ਼ਿਲ੍ਹਾ MSME ਸਲਾਹਕਾਰ' },
      licenses_noc: { title: 'ਲਾਈਸੈਂਸ ਤੇ NOC ਡੈਸਕ', subtitle: 'FSSAI, ਪ੍ਰਦੂਸ਼ਣ NOC, ਸ਼ਾਪ ਐਕਟ ਤੇ GSTIN', slaHint: 'ਕਾਨੂੰਨੀ ਮਾਹਿਰ' },
      dpr_ca: { title: 'CA ਤੇ DPR ਪ੍ਰੋਜੈਕਟ ਰਿਪੋਰਟ', subtitle: 'DSCR, ਨਾਇਕ ਵਰਕਿੰਗ ਕੈਪੀਟਲ ਤੇ ਆਡਿਟ', slaHint: 'ਚਾਰਟਰਡ ਅਕਾਊਂਟੈਂਟ' },
    },
    slots: {
      'Immediate Callback (Today)': 'ਜਿੰਨੀ ਜਲਦੀ ਹੋ ਸਕੇ (ਅੱਜ ਹੀ)',
      'Morning (10 AM - 1 PM)': 'ਸਵੇਰੇ (10:00 AM – 1:00 PM)',
      'Afternoon (2 PM - 5 PM)': 'ਦੁਪਹਿਰ (2:00 PM – 5:00 PM)',
    },
    labels: {
      selectDesk: 'ਮਾਹਿਰ ਵਿਭਾਗ ਚੁਣੋ',
      startChatBtn: 'ਲਾਈਵ ਸਹਾਇਤਾ ਚੈਟ ਸ਼ੁਰੂ ਕਰੋ',
      roomLiveHint: 'ਰੀਅਲ-ਟਾਈਮ WebSocket ਰਾਹੀਂ ਜੁੜਿਆ। ਜੁੜਿਆ MSME ਮਾਹਿਰ ਇੱਥੇ ਸਿੱਧਾ ਜਵਾਬ ਦੇਵੇਗਾ।',
      chatPlaceholder: 'ਆਪਣਾ ਸਵਾਲ ਲਿਖੋ ਜਾਂ ਬੋਲਣ ਲਈ ਮਾਈਕ ਦਬਾਓ...',
      sendBtn: 'ਭੇਜੋ',
      nameLabel: 'ਤੁਹਾਡਾ ਨਾਮ',
      phoneLabel: 'ਮੋਬਾਈਲ / WhatsApp ਨੰਬਰ (10 ਅੰਕ)',
      phoneError: 'ਕਿਰਪਾ ਕਰਕੇ 6–9 ਤੋਂ ਸ਼ੁਰੂ ਹੋਣ ਵਾਲਾ ਸਹੀ 10 ਅੰਕਾਂ ਦਾ ਭਾਰਤੀ ਮੋਬਾਈਲ ਨੰਬਰ ਦਰਜ ਕਰੋ।',
      topicLabel: 'ਕਿਸ ਵਿਸ਼ੇ ਵਿੱਚ ਮਦਦ ਚਾਹੀਦੀ ਹੈ?',
      topicPlaceholder: 'ਜਿਵੇਂ: ਬੈਂਕ ₹10L ਕਰਜ਼ੇ ਤੇ ਜ਼ਮੀਨ ਗਾਰੰਟੀ ਮੰਗ ਰਿਹਾ ਹੈ / PMEGP ਸਵਾਲ',
      callbackTopicPlaceholder: 'ਜਿਵੇਂ: ₹15L ਡੇਅਰੀ ਯੂਨਿਟ ਲਈ PMEGP ਸਬਸਿਡੀ ਅਤੇ ਕਰਜ਼ਾ ਮਦਦ',
      slotLabel: 'ਕਾਲ ਕਰਨ ਦਾ ਸਹੀ ਸਮਾਂ',
      preferredLangLabel: 'ਪਸੰਦੀਦਾ ਭਾਸ਼ਾ',
      notesLabel: 'ਵੇਰਵੇ (ਵਿਕਲਪਿਕ)',
      notesPlaceholder: 'ਆਪਣੇ ਕਾਰੋਬਾਰ ਜਾਂ ਬੈਂਕ/ਲਾਈਸੈਂਸ ਦੀ ਮੁਸ਼ਕਲ ਦੱਸੋ...',
      submitCallBtn: 'ਮੁਫ਼ਤ ਕਾਲ ਬੈਕ ਬੇਨਤੀ ਭੇਜੋ',
      callbackSuccessTitle: 'ਤੁਹਾਡੀ ਕਾਲ ਬੈਕ ਬੇਨਤੀ ਦਰਜ ਹੋ ਗਈ ਹੈ!',
      openChatForReqBtn: 'ਇਸ ਬੇਨਤੀ ਲਈ ਲਾਈਵ ਚੈਟ ਰੂਮ ਖੋਲ੍ਹੋ',
      myRequestsTitle: 'ਤੁਹਾਡੀਆਂ ਸਰਗਰਮ ਬੇਨਤੀਆਂ ਅਤੇ ਚੈਟ',
      directHelplineTitle: 'ਜਾਂ ਸਿੱਧੇ ਮੁਫ਼ਤ ਸਰਕਾਰੀ ਹੈਲਪਲਾਈਨ ਤੇ ਕਾਲ ਕਰੋ',
      cloudSyncHint: 'ਸਾਰੇ ਡਿਵਾਈਸਾਂ ਤੇ ਸੇਵ ਕਰਨ ਲਈ Google ਸਾਈਨ-ਇਨ ਕਰੋ।',
      expertWaitingBanner: 'ਲਾਈਵ ਰੂਮ ਚਾਲੂ ਹੈ — ਮਾਹਿਰ ਦੇ ਜੁੜਦੇ ਹੀ ਜਵਾਬ ਇੱਥੇ ਦਿਖੇਗਾ।',
      switchToAdvisorQueue: 'ਮਾਹਿਰ / CSC ਡੈਸਕ ਖੋਲ੍ਹੋ',
      backToFounderView: 'ਉੱਦਮੀ ਦ੍ਰਿਸ਼ ਤੇ ਵਾਪਸ ਜਾਓ',
      joinRoomBtn: 'ਰੂਮ ਵਿੱਚ ਸ਼ਾਮਲ ਹੋਵੋ',
      liveServerOnline: 'ਲਾਈਵ ਸਰਵਰ ਜੁੜਿਆ',
      connectingLabel: 'ਜੁੜ ਰਿਹਾ ਹੈ...',
      offlineLabel: 'ਆਫ਼ਲਾਈਨ',
      speakBtn: 'ਬੋਲੋ',
      stopBtn: 'ਰੋਕੋ',
      dictateBtn: 'ਬੋਲ ਕੇ ਲਿਖੋ',
      listeningBtn: 'ਸੁਣ ਰਿਹਾ ਹਾਂ...',
      advisorQueueIntro: 'ਲਾਈਵ MSME ਸਲਾਹਕਾਰ ਕਤਾਰ — ਚੈਟ ਅਤੇ ਕਾਲ ਬੇਨਤੀਆਂ ਇੱਥੇ ਤੁਰੰਤ ਦਿਖਦੀਆਂ ਹਨ।',
      noQueueTitle: 'ਇਸ ਵੇਲੇ ਕਤਾਰ ਵਿੱਚ ਕੋਈ ਬੇਨਤੀ ਨਹੀਂ',
      noQueueDesc: 'ਜਦੋਂ ਕੋਈ ਉੱਦਮੀ ਚੈਟ ਜਾਂ ਕਾਲ ਬੇਨਤੀ ਭੇਜੇਗਾ ਤਾਂ ਇੱਥੇ ਤੁਰੰਤ ਦਿਖੇਗਾ।',
      joinChatAsExpertBtn: 'ਚੈਟ ਵਿੱਚ ਸ਼ਾਮਲ ਹੋ ਕੇ ਜਵਾਬ ਦਿਓ',
      markScheduledBtn: 'ਕਾਲ ਤੈਅ ਵਜੋਂ ਚਿੰਨ੍ਹਿਤ ਕਰੋ',
      markResolvedBtn: 'ਹੱਲ ਹੋਇਆ',
    },
  },
  or: {
    headerTitle: 'MSME ବିଶେଷଜ୍ଞ ସହାୟତା କେନ୍ଦ୍ର',
    headerSubtitle: 'MSME ପରାମର୍ଶଦାତା ଓ CA-ଙ୍କ ସହ ଲାଇଭ୍ ଚାଟ୍ କିମ୍ବା କଲ୍ ବ୍ୟାକ୍ ବୁକ୍ করুন',
    tabs: { chat: 'ଲାଇଭ୍ ଚାଟ୍', callback: 'କଲ୍ ଅନୁରୋଧ', desk: 'ବିଶେଷଜ୍ଞ ଧାଡ଼ି' },
    statuses: { queued: 'ଧାଡ଼ିରେ ଅଛି', connected: 'ସଂଯୁକ୍ତ', scheduled: 'କଲ୍ ସ୍ଥିର', resolved: 'ସମାଧାନ ହୋଇଛି' },
    desks: {
      loan_subsidy: { title: 'ଋଣ ଓ ସବସିଡି ଡେସ୍କ', subtitle: 'PMEGP, MUDRA, ₹10L ବିନା ବନ୍ଧକ ଋଣ ଓ ରାଜ୍ୟ CIS', slaHint: 'DIC / ବ୍ୟାଙ୍କିଂ ପରାମର୍ଶଦାତା' },
      udyam_dic: { title: 'ମାଗଣା ଉଦ୍ୟମ ଓ DIC ଡେସ୍କ', subtitle: 'ନୂଆ ବ୍ୟବସାୟ କ୍ରମ, CSC ଫର୍ମ ଓ NIC ଚୟନ', slaHint: 'ଜିଲ୍ଲା MSME ପରାମର୍ଶଦାତା' },
      licenses_noc: { title: 'ଲାଇସେନ୍ସ ଓ NOC ଡେସ୍କ', subtitle: 'FSSAI, ପ୍ରଦୂଷଣ NOC, ସପ୍ ଆକ୍ଟ ଓ GSTIN', slaHint: 'ଅନୁପାଳନ ବିଶେଷଜ୍ଞ' },
      dpr_ca: { title: 'CA ଓ ପ୍ରକଳ୍ପ ରିପୋର୍ଟ (DPR)', subtitle: 'DSCR, ନାୟକ କାର୍ଯ୍ୟଶୀଳ ପୁଞ୍ଜି ଓ ଅଡିଟ୍', slaHint: 'ଚାର୍ଟାର୍ଡ ଆକାଉଣ୍ଟାଣ୍ଟ' },
    },
    slots: {
      'Immediate Callback (Today)': 'ଯଥାଶୀଘ୍ର (ଆଜି ହିଁ)',
      'Morning (10 AM - 1 PM)': 'ସକାଳ (10:00 AM – 1:00 PM)',
      'Afternoon (2 PM - 5 PM)': 'ଅପରାହ୍ଣ (2:00 PM – 5:00 PM)',
    },
    labels: {
      selectDesk: 'ବିଶେଷଜ୍ଞ ବିଭାଗ ବାଛନ୍ତୁ',
      startChatBtn: 'ଲାଇଭ୍ ସହାୟତା ଚାଟ୍ ଆରମ୍ଭ କରନ୍ତୁ',
      roomLiveHint: 'ରିଅଲ୍-ଟାଇମ୍ WebSocket ଦ୍ୱାରା ସଂଯୁକ୍ତ। MSME ବିଶେଷଜ୍ଞ ଏଠାରେ ସିଧାସଳଖ ଉତ୍ତର ଦେବେ।',
      chatPlaceholder: 'ଆପଣଙ୍କ ପ୍ରଶ୍ନ ଲେଖନ୍ତୁ କିମ୍ବା କହିବା ପାଇଁ ମାଇକ୍ ଦବାନ୍ତୁ...',
      sendBtn: 'ପଠାନ୍ତୁ',
      nameLabel: 'ଆପଣଙ୍କ ନାମ',
      phoneLabel: 'ମୋବାଇଲ୍ / WhatsApp ନମ୍ବର (୧୦ ଅଙ୍କ)',
      phoneError: 'ଦୟାକରି ୬–୯ ରୁ ଆରମ୍ଭ ହେଉଥିବା ସଠିକ୍ ୧୦ ଅଙ୍କ ଭାରତୀୟ ମୋବାଇଲ୍ ନମ୍ବର ଦିଅନ୍ତୁ।',
      topicLabel: 'କେଉଁ ବିଷୟରେ ସହାୟତା ଦରକାର?',
      topicPlaceholder: 'ଯଥା: ₹10L ତଳେ ଋଣ ପାଇଁ ବ୍ୟାଙ୍କ ଜମି ବନ୍ଧକ ମାଗୁଛି / PMEGP ପ୍ରଶ୍ନ',
      callbackTopicPlaceholder: 'ଯଥା: ₹15L ଡେୟରୀ ୟୁନିଟ୍ ପାଇଁ PMEGP ସବସିଡି ଓ ଋଣ ସହାୟତା',
      slotLabel: 'କଲ୍ କରିବାର ଉପଯୁକ୍ତ ସମୟ',
      preferredLangLabel: 'ପସନ୍ଦର ଭାଷା',
      notesLabel: 'ସବିଶେଷ ତଥ୍ୟ (ଇଚ୍ଛାଧୀନ)',
      notesPlaceholder: 'ଆପଣଙ୍କ ବ୍ୟବସାୟ କିମ୍ବା ବ୍ୟାଙ୍କ/ଲାଇସେନ୍ସ ଅସୁବିଧା ଲେଖନ୍ତୁ...',
      submitCallBtn: 'ମାଗଣା କଲ୍ ବ୍ୟାକ୍ ଅନୁରୋଧ ପଠାନ୍ତୁ',
      callbackSuccessTitle: 'ଆପଣଙ୍କ କଲ୍ ବ୍ୟାକ୍ ଅନୁରୋଧ ପଞ୍ଜୀକୃତ ହୋଇଛି!',
      openChatForReqBtn: 'ଏହି ଅନୁରୋଧ ପାଇଁ ଲାଇଭ୍ ଚାଟ୍ ରୁମ୍ ଖୋଲନ୍ତୁ',
      myRequestsTitle: 'ଆପଣଙ୍କ ସକ୍ରିୟ ଅନୁରୋଧ ଓ ଚାଟ୍',
      directHelplineTitle: 'କିମ୍ବା ସିଧାସଳଖ ମାଗଣା ସରକାରୀ ହେଲ୍ପଲାଇନ୍‌କୁ କଲ୍ କରନ୍ତୁ',
      cloudSyncHint: 'ସମସ୍ତ ଡିଭାଇସ୍‌ରେ ସେଭ୍ କରିବାକୁ Google ସାଇନ୍-ଇନ୍ କରନ୍ତୁ।',
      expertWaitingBanner: 'ଲାଇଭ୍ ରୁମ୍ ସକ୍ରିୟ — ବିଶେଷଜ୍ଞ ଯୋଗ ଦେଲେ ଉତ୍ତର ଏଠାରେ ଦେଖାଯିବ।',
      switchToAdvisorQueue: 'ବିଶେଷଜ୍ଞ / CSC ଡେସ୍କ ଖୋଲନ୍ତୁ',
      backToFounderView: 'ଉଦ୍ୟୋଗୀ ଦୃଶ୍ୟକୁ ଫେରନ୍ତୁ',
      joinRoomBtn: 'ରୁମ୍‌ରେ ଯୋଗ ଦିଅନ୍ତୁ',
      liveServerOnline: 'ଲାଇଭ୍ ସର୍ଭର ସଂଯୁକ୍ତ',
      connectingLabel: 'ସଂଯୁକ୍ତ ହେଉଛି...',
      offlineLabel: 'ଅଫ୍‌ଲାଇନ୍',
      speakBtn: 'କୁହନ୍ତୁ',
      stopBtn: 'ବନ୍ଦ କରନ୍ତୁ',
      dictateBtn: 'କହି ଲେଖନ୍ତୁ',
      listeningBtn: 'ଶୁଣୁଛି...',
      advisorQueueIntro: 'ଲାଇଭ୍ MSME ପରାମର୍ଶଦାତା ଧାଡ଼ି — ଉଦ୍ୟୋଗୀଙ୍କ ଚାଟ୍ ଓ କଲ୍ ଅନୁରୋଧ ତୁରନ୍ତ ଦେଖାଯିବ।',
      noQueueTitle: 'ଧାଡ଼ିରେ ବର୍ତ୍ତମାନ କୌଣସି ଅନୁରୋଧ ନାହିଁ',
      noQueueDesc: 'ଉଦ୍ୟୋଗୀ ଚାଟ୍ କିମ୍ବା କଲ୍ ଅନୁରୋଧ ପଠାଇଲେ ତୁରନ୍ତ ଏଠାରେ ଦେଖାଯିବ।',
      joinChatAsExpertBtn: 'ଚାଟ୍‌ରେ ଯୋଗ ଦେଇ ଉତ୍ତର ଦିଅନ୍ତୁ',
      markScheduledBtn: 'କଲ୍ ସ୍ଥିର ଚିହ୍ନିତ କରନ୍ତୁ',
      markResolvedBtn: 'ସମାଧାନ ହୋଇଛି',
    },
  },
};

export function recommendDeskForModule(mod: ActiveModule): ExpertDeskCategory {
  switch (mod) {
    case 'dpr':
      return 'dpr_ca';
    case 'compliance':
      return 'licenses_noc';
    case 'stacker':
    case 'legal':
    case 'radar':
      return 'loan_subsidy';
    case 'idea':
    default:
      return 'udyam_dic';
  }
}

export function normalizeIndianPhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function isValidIndianPhone(raw: string): boolean {
  const normalized = normalizeIndianPhone(raw);
  return /^[6-9]\d{9}$/.test(normalized);
}

export function getHeaderExpertLabel(language: LanguageCode): string {
  const { effective } = resolveLanguageSupport(language);
  switch (effective.code) {
    case 'hi':
      return 'विशेषज्ञ मदद';
    case 'bn':
      return 'বিশেষজ্ঞ সহায়তা';
    case 'mr':
      return 'तज्ञ मदत';
    case 'te':
      return 'నిపుణుల సహాయం';
    case 'ta':
      return 'நிபுணர் உதவி';
    case 'gu':
      return 'નિષ્ણાત મદદ';
    case 'kn':
      return 'ತಜ್ಞರ ಸಹಾಯ';
    case 'ml':
      return 'വിദഗ്ധ സഹായം';
    case 'pa':
      return 'ਮਾਹਰ ਮਦਦ';
    case 'or':
      return 'ବିଶେଷଜ୍ଞ ସହାୟତା';
    default:
      return 'Ask Expert';
  }
}

export function getExpertModalCopy(language: LanguageCode) {
  const { effective } = resolveLanguageSupport(language);
  const langInfo = getLanguageInfo(language);
  const code = (effective.code in MODAL_TRANSLATIONS ? effective.code : 'en') as CoreUiLanguageCode;
  const bundle = MODAL_TRANSLATIONS[code];

  return {
    langCode: code,
    isHi: code === 'hi',
    nativeLangName: langInfo.nativeName,
    headerTitle: bundle.headerTitle,
    headerSubtitle: bundle.headerSubtitle,
    tabs: bundle.tabs,
    statuses: bundle.statuses,
    desks: bundle.desks,
    slots: bundle.slots,
    labels: bundle.labels,
  };
}
