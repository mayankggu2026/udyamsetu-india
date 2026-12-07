/**
 * Business-specific licence guidance for card 2 ("Licences and GST").
 *
 * The old card only knew "food" versus "everything else". Different businesses
 * need very different licences (a medical store needs a Drug Licence and a
 * registered pharmacist; a tailor needs neither), so the card now names the
 * licences for the business the user actually described.
 *
 * Rules of this file:
 *  - Only well-established, widely applicable requirements are listed.
 *  - If the business cannot be recognised, we say so and show only the
 *    licences every business needs. We never guess a sector-specific licence.
 *  - "pharma" alone is ambiguous (retail, wholesale, manufacturing need
 *    different licences), so all three are shown and the user is asked to say which.
 *  - Texts exist in English, Hindi and Marathi (the three voice languages).
 */
import type { MsmeSector } from '../types/msme';

export type BusinessKindId =
  | 'pharmaRetail'
  | 'pharmaWholesale'
  | 'pharmaManufacturing'
  | 'pharmaUnsure'
  | 'food'
  | 'restaurant'
  | 'clinic'
  | 'salon'
  | 'tailoring'
  | 'retail'
  | 'coaching'
  | 'itServices'
  | 'transport'
  | 'manufacturing'
  | 'unknown';

type Lang3 = { en: string; hi: string; mr: string };

export interface BusinessKind {
  id: BusinessKindId;
  /** Short name shown next to the card number. */
  label: Lang3;
  /** Licences specific to this business (the universal GST sentence is added after). */
  licences: Lang3;
  sectorHint?: MsmeSector;
  /** Which official portal to cite besides GST. */
  source: 'cdsco' | 'fssai' | 'udyam';
}

const BUSINESS_KINDS: Record<BusinessKindId, BusinessKind> = {
  pharmaRetail: {
    id: 'pharmaRetail',
    label: { en: 'Medical store / pharmacy', hi: 'मेडिकल स्टोर / फार्मेसी', mr: 'मेडिकल स्टोअर / फार्मसी' },
    licences: {
      en: 'Medical store: Drug Licence from your State Drugs Control Department (retail Forms 20 & 21), a Registered Pharmacist in charge, and at least 10 sq m of shop premises (usually not residential). Also Shop Act registration.',
      hi: 'मेडिकल स्टोर: राज्य औषधि नियंत्रण विभाग से ड्रग लाइसेंस (रिटेल फॉर्म 20 व 21), प्रभारी रजिस्टर्ड फार्मासिस्ट और कम से कम 10 वर्ग मीटर की दुकान (आमतौर पर आवासीय नहीं)। साथ में शॉप एक्ट रजिस्ट्रेशन।',
      mr: 'मेडिकल स्टोअर: राज्य औषध नियंत्रण विभागाकडून ड्रग लायसन्स (किरकोळ फॉर्म २० व २१), प्रभारी नोंदणीकृत फार्मासिस्ट आणि किमान १० चौ.मी. दुकान (सहसा निवासी नको). सोबत शॉप ॲक्ट नोंदणी.',
    },
    sectorHint: 'Trading / Retail',
    source: 'cdsco',
  },
  pharmaWholesale: {
    id: 'pharmaWholesale',
    label: { en: 'Pharma wholesale / distribution', hi: 'फार्मा थोक / वितरण', mr: 'फार्मा घाऊक / वितरण' },
    licences: {
      en: 'Pharma wholesale: Wholesale Drug Licence from your State Drugs Control Department (Forms 20B & 21B), a competent person in charge (a Registered Pharmacist, or a graduate with 1 year of drug-trade experience), and at least 10 sq m premises (15 sq m if you also sell retail). Cold-storage if you stock cold-chain products.',
      hi: 'फार्मा थोक: राज्य औषधि नियंत्रण विभाग से थोक ड्रग लाइसेंस (फॉर्म 20B व 21B), प्रभारी योग्य व्यक्ति (रजिस्टर्ड फार्मासिस्ट, या 1 वर्ष के दवा-व्यापार अनुभव वाला स्नातक) और कम से कम 10 वर्ग मीटर जगह (रिटेल भी हो तो 15 वर्ग मीटर)। कोल्ड-चेन सामान रखें तो कोल्ड स्टोरेज।',
      mr: 'फार्मा घाऊक: राज्य औषध नियंत्रण विभागाकडून घाऊक ड्रग लायसन्स (फॉर्म २०B व २१B), प्रभारी सक्षम व्यक्ती (नोंदणीकृत फार्मासिस्ट, किंवा १ वर्षाचा औषध-व्यापार अनुभव असलेला पदवीधर) आणि किमान १० चौ.मी. जागा (किरकोळही असल्यास १५ चौ.मी.). कोल्ड-चेन माल असल्यास कोल्ड स्टोरेज.',
    },
    sectorHint: 'Trading / Retail',
    source: 'cdsco',
  },
  pharmaManufacturing: {
    id: 'pharmaManufacturing',
    label: { en: 'Pharma manufacturing', hi: 'फार्मा निर्माण', mr: 'फार्मा उत्पादन' },
    licences: {
      en: 'Pharma manufacturing: Drug Manufacturing Licence from your State Drugs Control (licensing authority), a plant that meets revised Schedule M GMP (applies to all units from 1 Jan 2026), qualified technical staff (manufacturing chemist and analyst), pollution board consent (SPCB) and fire NOC. New drugs need CDSCO approval.',
      hi: 'फार्मा निर्माण: राज्य औषधि नियंत्रण (लाइसेंसिंग अथॉरिटी) से ड्रग मैन्युफैक्चरिंग लाइसेंस, संशोधित शेड्यूल M GMP के अनुरूप प्लांट (1 जनवरी 2026 से सभी इकाइयों पर लागू), योग्य तकनीकी स्टाफ (मैन्युफैक्चरिंग केमिस्ट व एनालिस्ट), प्रदूषण बोर्ड (SPCB) की सहमति और फायर NOC। नई दवाओं के लिए CDSCO की मंज़ूरी।',
      mr: 'फार्मा उत्पादन: राज्य औषध नियंत्रण (परवाना प्राधिकरण) कडून ड्रग मॅन्युफॅक्चरिंग लायसन्स, सुधारित शेड्यूल M GMP नुसार प्लांट (१ जानेवारी २०२६ पासून सर्व युनिट्सना लागू), पात्र तांत्रिक कर्मचारी (मॅन्युफॅक्चरिंग केमिस्ट व अॅनालिस्ट), प्रदूषण मंडळ (SPCB) संमती आणि फायर NOC. नवीन औषधांसाठी CDSCO मंजुरी.',
    },
    sectorHint: 'Manufacturing',
    source: 'cdsco',
  },
  pharmaUnsure: {
    id: 'pharmaUnsure',
    label: { en: 'Pharma business (type not clear)', hi: 'फार्मा व्यवसाय (प्रकार स्पष्ट नहीं)', mr: 'फार्मा व्यवसाय (प्रकार स्पष्ट नाही)' },
    licences: {
      en: 'Pharma needs different licences by type. Medical store: Drug Licence Forms 20 & 21 + Registered Pharmacist. Wholesale: Forms 20B & 21B + competent person. Manufacturing: Manufacturing Licence + Schedule M GMP plant. All from your State Drugs Control. Tell us which one you want for exact steps.',
      hi: 'फार्मा में प्रकार के अनुसार अलग लाइसेंस लगते हैं। मेडिकल स्टोर: ड्रग लाइसेंस फॉर्म 20 व 21 + रजिस्टर्ड फार्मासिस्ट। थोक: फॉर्म 20B व 21B + योग्य व्यक्ति। निर्माण: मैन्युफैक्चरिंग लाइसेंस + शेड्यूल M GMP प्लांट। सभी राज्य औषधि नियंत्रण विभाग से। सही स्टेप के लिए बताइए कि आपको कौन-सा चाहिए।',
      mr: 'फार्मामध्ये प्रकारानुसार वेगळी लायसन्स लागतात. मेडिकल स्टोअर: ड्रग लायसन्स फॉर्म २० व २१ + नोंदणीकृत फार्मासिस्ट. घाऊक: फॉर्म २०B व २१B + सक्षम व्यक्ती. उत्पादन: मॅन्युफॅक्चरिंग लायसन्स + शेड्यूल M GMP प्लांट. सर्व राज्य औषध नियंत्रण विभागाकडून. अचूक पायऱ्यांसाठी तुम्हाला कोणता हवा ते सांगा.',
    },
    source: 'cdsco',
  },
  food: {
    id: 'food',
    label: { en: 'Food business', hi: 'खाद्य व्यवसाय', mr: 'अन्न व्यवसाय' },
    licences: {
      en: 'Food business: FSSAI via FoSCoS before any sale (registration up to ₹12L turnover, State Licence ₹12L to ₹20Cr, Central above that), plus Shop Act or trade licence.',
      hi: 'खाद्य व्यवसाय: बिक्री से पहले FoSCoS पर FSSAI (₹12 लाख तक टर्नओवर पर रजिस्ट्रेशन, ₹12 लाख से ₹20 करोड़ पर राज्य लाइसेंस, उससे ऊपर केंद्रीय), साथ में शॉप एक्ट या ट्रेड लाइसेंस।',
      mr: 'अन्न व्यवसाय: विक्रीपूर्वी FoSCoS वर FSSAI (₹१२ लाखांपर्यंत उलाढालीस नोंदणी, ₹१२ लाख ते ₹२० कोटींना राज्य लायसन्स, त्यावर केंद्रीय), सोबत शॉप ॲक्ट किंवा ट्रेड लायसन्स.',
    },
    sectorHint: 'Agri & Food Processing',
    source: 'fssai',
  },
  restaurant: {
    id: 'restaurant',
    label: { en: 'Restaurant / cafe / dhaba', hi: 'रेस्टोरेंट / कैफे / ढाबा', mr: 'रेस्टॉरंट / कॅफे / ढाबा' },
    licences: {
      en: 'Restaurant or cafe: FSSAI licence or registration (FoSCoS), health or trade licence from your municipal body, fire safety NOC (depends on size and city), and an eating-house licence where your city requires it.',
      hi: 'रेस्टोरेंट या कैफे: FSSAI लाइसेंस या रजिस्ट्रेशन (FoSCoS), नगर निकाय से हेल्थ या ट्रेड लाइसेंस, फायर सेफ्टी NOC (आकार व शहर पर निर्भर), और जहाँ आपके शहर में ज़रूरी हो वहाँ ईटिंग-हाउस लाइसेंस।',
      mr: 'रेस्टॉरंट किंवा कॅफे: FSSAI लायसन्स किंवा नोंदणी (FoSCoS), महापालिका/नगरपालिकेकडून हेल्थ किंवा ट्रेड लायसन्स, फायर सेफ्टी NOC (आकार व शहरानुसार), आणि तुमच्या शहरात आवश्यक असल्यास ईटिंग-हाउस लायसन्स.',
    },
    sectorHint: 'Services',
    source: 'fssai',
  },
  clinic: {
    id: 'clinic',
    label: { en: 'Clinic / diagnostics', hi: 'क्लिनिक / डायग्नोस्टिक', mr: 'क्लिनिक / डायग्नोस्टिक' },
    licences: {
      en: 'Clinic or diagnostics: doctor registration with the State Medical Council, clinic or nursing-home registration under your state law, Bio-Medical Waste authorisation from SPCB, and AERB registration if you use X-ray. A pharmacy inside needs its own Drug Licence.',
      hi: 'क्लिनिक या डायग्नोस्टिक: राज्य मेडिकल काउंसिल में डॉक्टर का रजिस्ट्रेशन, राज्य कानून के तहत क्लिनिक/नर्सिंग-होम रजिस्ट्रेशन, SPCB से बायो-मेडिकल वेस्ट ऑथराइज़ेशन, और एक्स-रे हो तो AERB रजिस्ट्रेशन। अंदर फार्मेसी हो तो उसका अलग ड्रग लाइसेंस।',
      mr: 'क्लिनिक किंवा डायग्नोस्टिक: राज्य वैद्यकीय परिषदेत डॉक्टरची नोंदणी, राज्य कायद्यानुसार क्लिनिक/नर्सिंग-होम नोंदणी, SPCB कडून बायो-मेडिकल वेस्ट अधिकृतता, आणि एक्स-रे असल्यास AERB नोंदणी. आत फार्मसी असल्यास तिचे स्वतंत्र ड्रग लायसन्स.',
    },
    sectorHint: 'Services',
    source: 'udyam',
  },
  salon: {
    id: 'salon',
    label: { en: 'Salon / beauty parlour', hi: 'सैलून / ब्यूटी पार्लर', mr: 'सलून / ब्युटी पार्लर' },
    licences: {
      en: 'Salon or parlour: Shop Act registration and a trade licence from your municipal body. No special central licence is needed.',
      hi: 'सैलून या पार्लर: शॉप एक्ट रजिस्ट्रेशन और नगर निकाय से ट्रेड लाइसेंस। कोई विशेष केंद्रीय लाइसेंस ज़रूरी नहीं।',
      mr: 'सलून किंवा पार्लर: शॉप ॲक्ट नोंदणी आणि महापालिका/नगरपालिकेकडून ट्रेड लायसन्स. कोणतेही विशेष केंद्रीय लायसन्स आवश्यक नाही.',
    },
    sectorHint: 'Services',
    source: 'udyam',
  },
  tailoring: {
    id: 'tailoring',
    label: { en: 'Tailoring / garments', hi: 'सिलाई / कपड़े', mr: 'शिलाई / कपडे' },
    licences: {
      en: 'Tailoring or garments: Shop Act registration and a trade licence from your local body. No special licence is needed for stitching; a factory unit with many workers may need Factory Act and pollution-board checks.',
      hi: 'सिलाई या कपड़े: शॉप एक्ट रजिस्ट्रेशन और स्थानीय निकाय से ट्रेड लाइसेंस। सिलाई के लिए कोई विशेष लाइसेंस नहीं; ज़्यादा कामगारों वाली फैक्ट्री इकाई पर फैक्ट्री एक्ट व प्रदूषण बोर्ड की जाँच लग सकती है।',
      mr: 'शिलाई किंवा कपडे: शॉप ॲक्ट नोंदणी आणि स्थानिक संस्थेकडून ट्रेड लायसन्स. शिलाईसाठी विशेष लायसन्स नाही; जास्त कामगारांच्या कारखाना युनिटला फॅक्टरी ॲक्ट व प्रदूषण मंडळ तपासणी लागू शकते.',
    },
    sectorHint: 'Textiles & Apparel',
    source: 'udyam',
  },
  retail: {
    id: 'retail',
    label: { en: 'Shop / kirana / retail', hi: 'दुकान / किराना / रिटेल', mr: 'दुकान / किराणा / रिटेल' },
    licences: {
      en: 'Shop or kirana: Shop Act registration and trade licence, FSSAI registration if you sell food items, and Legal Metrology verification of your weighing scales.',
      hi: 'दुकान या किराना: शॉप एक्ट रजिस्ट्रेशन व ट्रेड लाइसेंस, खाने का सामान बेचें तो FSSAI रजिस्ट्रेशन, और तराज़ू/वज़न मशीन का लीगल मेट्रोलॉजी सत्यापन।',
      mr: 'दुकान किंवा किराणा: शॉप ॲक्ट नोंदणी व ट्रेड लायसन्स, अन्नपदार्थ विकल्यास FSSAI नोंदणी, आणि वजनकाट्याचे लीगल मेट्रोलॉजी पडताळणी.',
    },
    sectorHint: 'Trading / Retail',
    source: 'udyam',
  },
  coaching: {
    id: 'coaching',
    label: { en: 'Coaching / tuition', hi: 'कोचिंग / ट्यूशन', mr: 'कोचिंग / ट्यूशन' },
    licences: {
      en: 'Coaching or tuition: Shop Act or local establishment registration. There is no central licence for private tuition; some states ask coaching centres to register, so confirm with your education department.',
      hi: 'कोचिंग या ट्यूशन: शॉप एक्ट या स्थानीय प्रतिष्ठान रजिस्ट्रेशन। निजी ट्यूशन के लिए कोई केंद्रीय लाइसेंस नहीं; कुछ राज्य कोचिंग सेंटर का पंजीकरण माँगते हैं, इसलिए शिक्षा विभाग से पुष्टि करें।',
      mr: 'कोचिंग किंवा ट्यूशन: शॉप ॲक्ट किंवा स्थानिक आस्थापना नोंदणी. खासगी ट्यूशनसाठी केंद्रीय लायसन्स नाही; काही राज्ये कोचिंग सेंटरची नोंदणी मागतात, म्हणून शिक्षण विभागाकडे खात्री करा.',
    },
    sectorHint: 'Services',
    source: 'udyam',
  },
  itServices: {
    id: 'itServices',
    label: { en: 'IT / software services', hi: 'IT / सॉफ्टवेयर सेवाएँ', mr: 'IT / सॉफ्टवेअर सेवा' },
    licences: {
      en: 'IT or software services: no sector licence is needed. Register the business, take GST once you cross the limit (or earlier for export or inter-state work), and Shop Act registration for an office.',
      hi: 'IT या सॉफ्टवेयर सेवाएँ: कोई सेक्टर लाइसेंस नहीं चाहिए। व्यवसाय रजिस्टर करें, सीमा पार होने पर (या निर्यात/अंतर-राज्य काम में पहले) GST लें, और ऑफिस के लिए शॉप एक्ट रजिस्ट्रेशन।',
      mr: 'IT किंवा सॉफ्टवेअर सेवा: कोणतेही क्षेत्रीय लायसन्स लागत नाही. व्यवसाय नोंदवा, मर्यादा ओलांडल्यावर (किंवा निर्यात/आंतरराज्य कामात आधी) GST घ्या, आणि ऑफिससाठी शॉप ॲक्ट नोंदणी.',
    },
    sectorHint: 'IT & Electronics',
    source: 'udyam',
  },
  transport: {
    id: 'transport',
    label: { en: 'Transport / logistics', hi: 'परिवहन / लॉजिस्टिक्स', mr: 'वाहतूक / लॉजिस्टिक्स' },
    licences: {
      en: 'Transport or logistics: commercial vehicle registration and goods-carriage permit from the RTO, a valid driver licence with commercial badge, and GST registration for freight services.',
      hi: 'परिवहन या लॉजिस्टिक्स: RTO से कमर्शियल वाहन रजिस्ट्रेशन और गुड्स-कैरिज परमिट, कमर्शियल बैज वाला वैध ड्राइविंग लाइसेंस, और माल-भाड़ा सेवा के लिए GST रजिस्ट्रेशन।',
      mr: 'वाहतूक किंवा लॉजिस्टिक्स: RTO कडून व्यावसायिक वाहन नोंदणी व गुड्स-कॅरेज परमिट, व्यावसायिक बॅज असलेले वैध ड्रायव्हिंग लायसन्स, आणि माल-वाहतूक सेवेसाठी GST नोंदणी.',
    },
    sectorHint: 'Services',
    source: 'udyam',
  },
  manufacturing: {
    id: 'manufacturing',
    label: { en: 'Small factory / manufacturing', hi: 'छोटी फैक्ट्री / निर्माण', mr: 'छोटा कारखाना / उत्पादन' },
    licences: {
      en: 'Manufacturing unit: pollution board consent (SPCB, depends on category), Factory Act licence if you cross the worker limit, fire NOC, trade licence, and BIS certification if your product is on the compulsory list.',
      hi: 'निर्माण इकाई: प्रदूषण बोर्ड (SPCB) की सहमति (श्रेणी पर निर्भर), कामगार सीमा पार होने पर फैक्ट्री एक्ट लाइसेंस, फायर NOC, ट्रेड लाइसेंस, और उत्पाद अनिवार्य सूची में हो तो BIS प्रमाणन।',
      mr: 'उत्पादन युनिट: प्रदूषण मंडळ (SPCB) संमती (श्रेणीनुसार), कामगार मर्यादा ओलांडल्यास फॅक्टरी ॲक्ट लायसन्स, फायर NOC, ट्रेड लायसन्स, आणि उत्पादन अनिवार्य यादीत असल्यास BIS प्रमाणन.',
    },
    sectorHint: 'Manufacturing',
    source: 'udyam',
  },
  unknown: {
    id: 'unknown',
    label: { en: 'Business type not recognised', hi: 'व्यवसाय का प्रकार पहचाना नहीं गया', mr: 'व्यवसायाचा प्रकार ओळखला गेला नाही' },
    licences: {
      en: 'We could not tell your exact business type, so these are only the basics every business needs: Shop Act or trade licence from your local body, GST, and Udyam. Say your business again (for example "medical store", "tailoring", "restaurant") for exact licences, or confirm at your District Industries Centre.',
      hi: 'आपके व्यवसाय का सही प्रकार हम पहचान नहीं पाए, इसलिए ये केवल वे बुनियादी चीज़ें हैं जो हर व्यवसाय को चाहिए: स्थानीय निकाय से शॉप एक्ट या ट्रेड लाइसेंस, GST और उद्यम। सही लाइसेंस के लिए अपना व्यवसाय दोबारा बताइए (जैसे "मेडिकल स्टोर", "सिलाई", "रेस्टोरेंट"), या जिला उद्योग केंद्र से पुष्टि करें।',
      mr: 'तुमच्या व्यवसायाचा नेमका प्रकार आम्हाला ओळखता आला नाही, म्हणून हे फक्त प्रत्येक व्यवसायाला लागणारे मूलभूत आहे: स्थानिक संस्थेकडून शॉप ॲक्ट किंवा ट्रेड लायसन्स, GST आणि उद्यम. अचूक लायसन्ससाठी तुमचा व्यवसाय पुन्हा सांगा (उदा. "मेडिकल स्टोअर", "शिलाई", "रेस्टॉरंट"), किंवा जिल्हा उद्योग केंद्रात खात्री करा.',
    },
    source: 'udyam',
  },
};

const has = (text: string, words: string[]) => words.some((w) => text.includes(w));

const PHARMA_WORDS = [
  'pharma', 'pharmaceutical', 'medicine', 'medicines', 'drug', 'drugs', 'dawai', 'dawa', 'davai', 'chemist', 'medical store', 'medical shop', 'medical', 'tablets', 'capsules', 'syrup', 'ointment', 'injection',
  'फार्मा', 'फार्मेसी', 'दवा', 'दवाई', 'दवाइ', 'औषध', 'औषधे', 'औषधी', 'मेडिकल', 'केमिस्ट', 'फार्मसी', 'गोलियाँ', 'गोळ्या', 'सिरप', 'कैप्सूल',
];
const PHARMA_RETAIL_WORDS = [
  'medical store', 'medical shop', 'pharmacy', 'chemist', 'retail pharmacy', 'dawai ki dukan', 'davai ki dukan',
  'मेडिकल स्टोर', 'मेडिकल स्टोअर', 'मेडिकल की दुकान', 'मेडिकल दुकान', 'दवा की दुकान', 'दवाई की दुकान', 'दवाइयों की दुकान', 'फार्मेसी', 'फार्मसी', 'केमिस्ट', 'औषधांचे दुकान', 'औषध दुकान', 'औषधालय',
];
const WHOLESALE_WORDS = ['wholesale', 'distribut', 'stockist', 'cfa', 'थोक', 'वितरक', 'वितरण', 'डिस्ट्रीब्यू', 'डिस्ट्रिब्यू', 'स्टॉकिस्ट', 'घाऊक', 'डिस्ट्रीब्युशन'];
const MANUFACTURE_WORDS = [
  'manufactur', 'factory', 'plant', 'tablet', 'capsule', 'syrup', 'formulation', 'production',
  'निर्माण', 'उत्पादन', 'कारखाना', 'फैक्ट्री', 'फैक्टरी', 'प्लांट', 'गोली', 'गोळ्या', 'कैप्सूल', 'सिरप', 'बनाना', 'बनवायची', 'बनवायचा', 'बनवायचे',
];

/** Recognise the business from what the user said (any of en / hi / mr, Hinglish too). */
export function detectBusinessKind(rawText: string, sector?: MsmeSector): BusinessKindId {
  const t = (rawText || '').toLowerCase();
  if (!t.trim()) return sector === 'Agri & Food Processing' ? 'food' : 'unknown';

  if (has(t, PHARMA_WORDS)) {
    if (has(t, MANUFACTURE_WORDS)) return 'pharmaManufacturing';
    if (has(t, WHOLESALE_WORDS)) return 'pharmaWholesale';
    if (has(t, PHARMA_RETAIL_WORDS)) return 'pharmaRetail';
    return 'pharmaUnsure';
  }

  if (has(t, ['clinic', 'nursing home', 'hospital', 'diagnostic', 'pathology', 'क्लिनिक', 'दवाखाना', 'अस्पताल', 'हॉस्पिटल', 'डायग्नोस्टिक', 'पैथोलॉजी', 'रुग्णालय', 'दवाखान'])) return 'clinic';

  if (has(t, ['restaurant', 'cafe', 'dhaba', 'hotel', 'canteen', 'tiffin', 'catering', 'रेस्टोरेंट', 'रेस्टॉरंट', 'कैफे', 'कॅफे', 'ढाबा', 'होटल', 'हॉटेल', 'कैंटीन', 'टिफिन', 'खानावळ', 'भोजनालय'])) return 'restaurant';

  if (has(t, ['salon', 'parlour', 'parlor', 'beauty', 'barber', 'सैलून', 'सलून', 'पार्लर', 'ब्यूटी', 'ब्युटी', 'नाई'])) return 'salon';

  if (has(t, ['tailor', 'silai', 'silayi', 'stitching', 'boutique', 'garment', 'darzi', 'सिलाई', 'शिलाई', 'दर्जी', 'कपड़े', 'कपडे', 'बुटीक', 'बुटिक'])) return 'tailoring';

  if (has(t, ['coaching', 'tuition', 'classes', 'कोचिंग', 'ट्यूशन', 'क्लासेस', 'शिकवणी'])) return 'coaching';

  if (has(t, ['software', 'app development', 'website', 'it services', 'it company', 'digital marketing', 'सॉफ्टवेयर', 'सॉफ्टवेअर', 'वेबसाइट', 'आईटी', 'आयटी'])) return 'itServices';

  if (has(t, ['transport', 'logistic', 'truck', 'courier', 'taxi', 'ट्रक', 'ट्रांसपोर्ट', 'ट्रान्सपोर्ट', 'वाहतूक', 'टैक्सी', 'कूरियर'])) return 'transport';

  if (
    has(t, ['food', 'flour', 'atta', 'chakki', 'spice', 'masala', 'bakery', 'dairy', 'milk', 'namkeen', 'papad', 'pickle', 'sweet', 'mithai', 'oil mill', 'rice mill', 'honey',
      'खाद्य', 'आटा', 'पिठ', 'चक्की', 'गिरण', 'मसाला', 'बेकरी', 'डेयरी', 'दूध', 'दुग्ध', 'नमकीन', 'पापड', 'अचार', 'लोणचे', 'मिठाई', 'शहद', 'मध'])
  ) return 'food';

  if (has(t, ['kirana', 'grocery', 'general store', 'shop', 'store', 'retail', 'किराना', 'किराणा', 'दुकान', 'दुकाने', 'स्टोर', 'स्टोअर', 'रिटेल'])) return 'retail';

  if (has(t, ['manufactur', 'factory', 'agarbatti', 'candle', 'soap', 'furniture', 'packaging', 'printing', 'brick', 'welding', 'फैक्ट्री', 'कारखाना', 'अगरबत्ती', 'मोमबत्ती', 'साबुन', 'निर्माण', 'उत्पादन'])) return 'manufacturing';

  // Fall back on the sector the parser found only where it is reliable.
  if (sector === 'Agri & Food Processing') return 'food';
  return 'unknown';
}

export function getBusinessKind(id: BusinessKindId): BusinessKind {
  return BUSINESS_KINDS[id];
}

export function pickLang3(text: Lang3, language: string): string {
  return language === 'hi' ? text.hi : language === 'mr' ? text.mr : text.en;
}
