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
import { devNorm, devWordIn, hasDevanagari } from '../utils/devanagariNormalize';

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
  | 'passengerVehicle'
  | 'manufacturing'
  | 'animalFarm'
  | 'dairy'
  | 'cattleFeed'
  | 'ayushCosmetics'
  | 'cloudKitchen'
  | 'homestay'
  | 'gym'
  | 'repairShop'
  | 'onlineSelling'
  | 'solar'
  | 'printing'
  | 'jewellery'
  | 'handloom'
  | 'brickKiln'
  | 'organic'
  | 'agriInputs'
  | 'cropFarm'
  | 'localService'
  | 'cyberCafe'
  | 'autoGarage'
  | 'drivingSchool'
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
  source: 'cdsco' | 'fssai' | 'udyam' | 'bis' | 'tourism';
}

export const BUSINESS_KINDS: Record<BusinessKindId, BusinessKind> = {
  pharmaRetail: {
    id: 'pharmaRetail',
    label: { en: 'Medical store / pharmacy', hi: 'मेडिकल स्टोर / फार्मेसी', mr: 'मेडिकल स्टोअर / फार्मसी' },
    licences: {
      en: 'Medical store: Drug Licence from your State Drugs Control Department (retail Forms 20 & 21), a Registered Pharmacist in charge, and at least 10 sq m of shop premises (usually not residential). Also Shop Act registration.',
      hi: 'मेडिकल स्टोर: राज्य औषधि नियंत्रण विभाग से ड्रग लाइसेंस (रिटेल फॉर्म 20 व 21), प्रभारी रजिस्टर्ड फार्मासिस्ट और कम से कम 10 वर्ग मीटर की दुकान (आमतौर पर आवासीय नहीं)। साथ में शॉप एक्ट रजिस्ट्रेशन।',
      mr: 'मेडिकल स्टोअर: राज्य औषध नियंत्रण विभागाकडून ड्रग लायसन्स (किरकोळ फॉर्म 20 व 21), प्रभारी नोंदणीकृत फार्मासिस्ट आणि किमान 10 चौ.मी. दुकान (सहसा निवासी नको). सोबत शॉप ॲक्ट नोंदणी.',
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
      mr: 'फार्मा घाऊक: राज्य औषध नियंत्रण विभागाकडून घाऊक ड्रग लायसन्स (फॉर्म 20B व 21B), प्रभारी सक्षम व्यक्ती (नोंदणीकृत फार्मासिस्ट, किंवा 1 वर्षाचा औषध-व्यापार अनुभव असलेला पदवीधर) आणि किमान 10 चौ.मी. जागा (किरकोळही असल्यास 15 चौ.मी.). कोल्ड-चेन माल असल्यास कोल्ड स्टोरेज.',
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
      mr: 'फार्मा उत्पादन: राज्य औषध नियंत्रण (परवाना प्राधिकरण) कडून ड्रग मॅन्युफॅक्चरिंग लायसन्स, सुधारित शेड्यूल M GMP नुसार प्लांट (1 जानेवारी 2026 पासून सर्व युनिट्सना लागू), पात्र तांत्रिक कर्मचारी (मॅन्युफॅक्चरिंग केमिस्ट व अॅनालिस्ट), प्रदूषण मंडळ (SPCB) संमती आणि फायर NOC. नवीन औषधांसाठी CDSCO मंजुरी.',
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
      mr: 'फार्मामध्ये प्रकारानुसार वेगळी लायसन्स लागतात. मेडिकल स्टोअर: ड्रग लायसन्स फॉर्म 20 व 21 + नोंदणीकृत फार्मासिस्ट. घाऊक: फॉर्म 20B व 21B + सक्षम व्यक्ती. उत्पादन: मॅन्युफॅक्चरिंग लायसन्स + शेड्यूल M GMP प्लांट. सर्व राज्य औषध नियंत्रण विभागाकडून. अचूक पायऱ्यांसाठी तुम्हाला कोणता हवा ते सांगा.',
    },
    source: 'cdsco',
  },
  food: {
    id: 'food',
    label: { en: 'Food business', hi: 'खाद्य व्यवसाय', mr: 'अन्न व्यवसाय' },
    licences: {
      en: 'Food business: FSSAI via FoSCoS before any sale (registration up to ₹12L turnover, State Licence ₹12L to ₹20Cr, Central above that), plus Shop Act or trade licence. Making or packing food (a processing unit, for example powders, pastes, pickles, flour): packed goods must follow Legal Metrology labelling rules, and some units need pollution board consent depending on size; confirm with your DIC.',
      hi: 'खाद्य व्यवसाय: बिक्री से पहले FoSCoS पर FSSAI (₹12 लाख तक टर्नओवर पर रजिस्ट्रेशन, ₹12 लाख से ₹20 करोड़ पर राज्य लाइसेंस, उससे ऊपर केंद्रीय), साथ में शॉप एक्ट या ट्रेड लाइसेंस। खाद्य बनाने या पैक करने की इकाई (जैसे पाउडर, पेस्ट, अचार, आटा): पैक सामान पर लीगल मेट्रोलॉजी के लेबल नियम लागू होते हैं, और आकार के अनुसार कुछ इकाइयों को प्रदूषण नियंत्रण बोर्ड की अनुमति लगती है; DIC से पुष्टि करें।',
      mr: 'अन्न व्यवसाय: विक्रीपूर्वी FoSCoS वर FSSAI (₹12 लाखांपर्यंत उलाढालीस नोंदणी, ₹12 लाख ते ₹20 कोटींना राज्य लायसन्स, त्यावर केंद्रीय), सोबत शॉप ॲक्ट किंवा ट्रेड लायसन्स. अन्न बनवण्याचे किंवा पॅक करण्याचे युनिट (उदा. पावडर, पेस्ट, लोणचे, पीठ): पॅक मालावर वैधमापनशास्त्र (Legal Metrology) लेबल नियम लागू होतात, आणि आकारानुसार काही युनिटना प्रदूषण नियंत्रण मंडळाची परवानगी लागते; DIC कडे खात्री करा.',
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
    label: { en: 'Tailoring / garments', hi: 'सिलाई / कपड़े', mr: 'शिवणकाम / कपडे' },
    licences: {
      en: 'Tailoring or garments: Shop Act registration and a trade licence from your local body. No special licence is needed for stitching; a factory unit with many workers may need Factory Act and pollution-board checks.',
      hi: 'सिलाई या कपड़े: शॉप एक्ट रजिस्ट्रेशन और स्थानीय निकाय से ट्रेड लाइसेंस। सिलाई के लिए कोई विशेष लाइसेंस नहीं; ज़्यादा कामगारों वाली फैक्ट्री इकाई पर फैक्ट्री एक्ट व प्रदूषण बोर्ड की जाँच लग सकती है।',
      mr: 'शिवणकाम किंवा कपडे: शॉप ॲक्ट नोंदणी आणि स्थानिक संस्थेकडून ट्रेड लायसन्स. शिवणकामासाठी विशेष लायसन्स नाही; जास्त कामगारांच्या कारखाना युनिटला फॅक्टरी ॲक्ट व प्रदूषण मंडळ तपासणी लागू शकते.',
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
  passengerVehicle: {
    id: 'passengerVehicle',
    label: { en: 'Passenger vehicle (e-rickshaw / auto)', hi: 'यात्री वाहन (ई-रिक्शा / ऑटो)', mr: 'प्रवासी वाहन (ई-रिक्षा / ऑटो)' },
    licences: {
      en: 'Passenger vehicle (e-rickshaw or auto): vehicle registration with your RTO, a driving licence valid for that vehicle type, motor insurance, and the passenger-vehicle permit or registration your state transport department requires (rules for e-rickshaws differ by state, so confirm with your RTO), plus any route or stand rules of your local body.',
      hi: 'यात्री वाहन (ई-रिक्शा या ऑटो): अपने RTO में वाहन रजिस्ट्रेशन, उस वाहन के प्रकार के लिए वैध ड्राइविंग लाइसेंस, मोटर बीमा, और आपके राज्य के परिवहन विभाग द्वारा माँगा गया यात्री-वाहन परमिट या रजिस्ट्रेशन (ई-रिक्शा के नियम राज्य के अनुसार अलग हैं, इसलिए RTO से पुष्टि करें), साथ ही स्थानीय निकाय के रूट या स्टैंड के नियम।',
      mr: 'प्रवासी वाहन (ई-रिक्षा किंवा ऑटो): तुमच्या RTO कडे वाहन नोंदणी, त्या वाहन प्रकारासाठी वैध ड्रायव्हिंग लायसन्स, मोटर विमा, आणि तुमच्या राज्याच्या परिवहन विभागाने मागितलेला प्रवासी-वाहन परवाना किंवा नोंदणी (ई-रिक्षाचे नियम राज्यानुसार वेगळे आहेत, म्हणून RTO कडून खात्री करा), तसेच स्थानिक संस्थेचे मार्ग किंवा थांब्याचे नियम.',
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

  animalFarm: {
    id: 'animalFarm',
    label: { en: 'Poultry / goat / fish farm', hi: 'मुर्गी / बकरी / मछली पालन', mr: 'कुक्कुट / शेळी / मत्स्य पालन' },
    licences: {
      en: 'Poultry, goat or fish farm: rules differ by state. Usually you need permission from your gram panchayat or local body, pollution-board consent for larger farms, and registration with the animal husbandry department (fisheries department for fish farms). FSSAI applies only if you process or pack products for sale (for example cut meat or packed eggs). Confirm with your District Industries Centre and animal husbandry or fisheries office.',
      hi: 'मुर्गी, बकरी या मछली पालन: नियम राज्य के अनुसार अलग हैं। आमतौर पर ग्राम पंचायत या स्थानीय निकाय की अनुमति, बड़े फार्म के लिए प्रदूषण बोर्ड की सहमति, और पशुपालन विभाग (मछली पालन के लिए मत्स्य विभाग) में पंजीकरण लगता है। FSSAI तभी लगता है जब आप बिक्री के लिए माल प्रोसेस या पैक करें (जैसे कटा मांस या पैक अंडे)। जिला उद्योग केंद्र और पशुपालन या मत्स्य कार्यालय से पुष्टि करें।',
      mr: 'कुक्कुट, शेळी किंवा मत्स्य पालन: नियम राज्यानुसार वेगळे आहेत. सहसा ग्रामपंचायत किंवा स्थानिक संस्थेची परवानगी, मोठ्या फार्मसाठी प्रदूषण मंडळाची संमती, आणि पशुसंवर्धन विभागात (मत्स्य पालनासाठी मत्स्य विभाग) नोंदणी लागते. विक्रीसाठी माल प्रक्रिया किंवा पॅक केल्यासच FSSAI लागू होते (उदा. कापलेले मांस किंवा पॅक अंडी). जिल्हा उद्योग केंद्र आणि पशुसंवर्धन किंवा मत्स्य कार्यालयाकडे खात्री करा.',
    },
    sectorHint: 'Agri & Food Processing',
    source: 'udyam',
  },
  dairy: {
    id: 'dairy',
    label: { en: 'Dairy / milk business', hi: 'डेयरी / दूध का काम', mr: 'डेअरी / दुग्ध व्यवसाय' },
    licences: {
      en: 'Dairy: keeping animals and selling raw milk is mostly a local matter (gram panchayat or local body permission, animal husbandry department, pollution-board consent for large farms). If you process or pack milk, curd, paneer or ghee, you need FSSAI registration or licence on FoSCoS. Rules differ by state, so confirm with your District Industries Centre.',
      hi: 'डेयरी: पशु रखना और कच्चा दूध बेचना ज़्यादातर स्थानीय मामला है (ग्राम पंचायत या स्थानीय निकाय की अनुमति, पशुपालन विभाग, बड़े फार्म के लिए प्रदूषण बोर्ड की सहमति)। दूध, दही, पनीर या घी प्रोसेस या पैक करें तो FoSCoS पर FSSAI रजिस्ट्रेशन या लाइसेंस लगता है। नियम राज्य के अनुसार अलग हैं, इसलिए जिला उद्योग केंद्र से पुष्टि करें।',
      mr: 'डेअरी: जनावरे पाळणे आणि कच्चे दूध विकणे हे बहुतांश स्थानिक बाब आहे (ग्रामपंचायत किंवा स्थानिक संस्थेची परवानगी, पशुसंवर्धन विभाग, मोठ्या फार्मसाठी प्रदूषण मंडळ संमती). दूध, दही, पनीर किंवा तूप प्रक्रिया किंवा पॅक केल्यास FoSCoS वर FSSAI नोंदणी किंवा लायसन्स लागते. नियम राज्यानुसार वेगळे आहेत, म्हणून जिल्हा उद्योग केंद्राकडे खात्री करा.',
    },
    sectorHint: 'Agri & Food Processing',
    source: 'fssai',
  },
  cattleFeed: {
    id: 'cattleFeed',
    label: { en: 'Cattle / poultry feed', hi: 'पशु आहार / चारा', mr: 'पशुखाद्य' },
    licences: {
      en: 'Cattle or poultry feed is animal feed, not human food, so the FSSAI food licence does not apply. Usually you need Shop Act or trade licence, GST, pollution-board consent for a manufacturing unit, and you should ask your state animal husbandry department and BIS about feed quality standards before you start.',
      hi: 'पशु या मुर्गी का आहार जानवरों का चारा है, इंसानी खाना नहीं, इसलिए FSSAI खाद्य लाइसेंस लागू नहीं होता। आमतौर पर शॉप एक्ट या ट्रेड लाइसेंस, GST, और निर्माण इकाई के लिए प्रदूषण बोर्ड की सहमति लगती है। शुरू करने से पहले राज्य के पशुपालन विभाग और BIS से चारे के गुणवत्ता मानक पूछ लें।',
      mr: 'पशुखाद्य किंवा कोंबडीखाद्य हे जनावरांचे खाद्य आहे, माणसांचे अन्न नाही, म्हणून FSSAI अन्न लायसन्स लागू होत नाही. सहसा शॉप ॲक्ट किंवा ट्रेड लायसन्स, GST, आणि उत्पादन युनिटसाठी प्रदूषण मंडळ संमती लागते. सुरू करण्यापूर्वी राज्याच्या पशुसंवर्धन विभागाकडे आणि BIS कडे खाद्य गुणवत्ता मानके विचारा.',
    },
    sectorHint: 'Manufacturing',
    source: 'udyam',
  },
  ayushCosmetics: {
    id: 'ayushCosmetics',
    label: { en: 'Ayurvedic / herbal / cosmetics making', hi: 'आयुर्वेदिक / हर्बल / कॉस्मेटिक निर्माण', mr: 'आयुर्वेदिक / हर्बल / सौंदर्यप्रसाधन निर्मिती' },
    licences: {
      en: 'Ayurvedic medicines: a manufacturing licence from your State Licensing Authority (AYUSH or drugs department) under the Drugs and Cosmetics Act, and premises that meet Schedule T good-manufacturing practice. Cosmetics (creams, soaps, hair oil): a manufacturing licence from the State Licensing Authority under the Cosmetics Rules, 2020. Pharma Schedule M is not the rule for Ayurvedic products. Also Shop Act or trade licence, GST and pollution-board consent if needed.',
      hi: 'आयुर्वेदिक दवाएँ: ड्रग्स एंड कॉस्मेटिक्स एक्ट के तहत राज्य लाइसेंसिंग अथॉरिटी (आयुष या औषधि विभाग) से मैन्युफैक्चरिंग लाइसेंस, और शेड्यूल T अच्छी निर्माण पद्धति के अनुरूप जगह। कॉस्मेटिक्स (क्रीम, साबुन, बालों का तेल): कॉस्मेटिक्स रूल्स 2020 के तहत राज्य लाइसेंसिंग अथॉरिटी से मैन्युफैक्चरिंग लाइसेंस। आयुर्वेदिक उत्पादों पर फार्मा शेड्यूल M लागू नहीं होता। साथ में शॉप एक्ट या ट्रेड लाइसेंस, GST और ज़रूरत हो तो प्रदूषण बोर्ड की सहमति।',
      mr: 'आयुर्वेदिक औषधे: औषधे व सौंदर्यप्रसाधने कायद्यांतर्गत राज्य परवाना प्राधिकरण (आयुष किंवा औषध विभाग) कडून उत्पादन लायसन्स, आणि शेड्यूल T चांगल्या उत्पादन पद्धतीनुसार जागा. सौंदर्यप्रसाधने (क्रीम, साबण, केसांचे तेल): कॉस्मेटिक्स नियम 2020 अंतर्गत राज्य परवाना प्राधिकरणाकडून उत्पादन लायसन्स. आयुर्वेदिक उत्पादनांना फार्मा शेड्यूल M लागू नाही. सोबत शॉप ॲक्ट किंवा ट्रेड लायसन्स, GST आणि गरज असल्यास प्रदूषण मंडळ संमती.',
    },
    sectorHint: 'Manufacturing',
    source: 'cdsco',
  },
  cloudKitchen: {
    id: 'cloudKitchen',
    label: { en: 'Cloud kitchen / tiffin / home food', hi: 'क्लाउड किचन / टिफिन / घर का खाना', mr: 'क्लाउड किचन / टिफिन / घरगुती जेवण' },
    licences: {
      en: 'Cloud kitchen or tiffin service: FSSAI registration or licence on FoSCoS before you sell (registration up to ₹12 lakh yearly turnover, State Licence above that), a trade or health licence from your municipal body, and fire safety NOC depending on size and city. Delivery apps ask for your FSSAI number.',
      hi: 'क्लाउड किचन या टिफिन सेवा: बिक्री से पहले FoSCoS पर FSSAI रजिस्ट्रेशन या लाइसेंस (सालाना ₹12 लाख टर्नओवर तक रजिस्ट्रेशन, उससे ऊपर राज्य लाइसेंस), नगर निकाय से ट्रेड या हेल्थ लाइसेंस, और आकार व शहर के अनुसार फायर सेफ्टी NOC। डिलीवरी ऐप आपका FSSAI नंबर माँगते हैं।',
      mr: 'क्लाउड किचन किंवा टिफिन सेवा: विक्रीपूर्वी FoSCoS वर FSSAI नोंदणी किंवा लायसन्स (वार्षिक ₹12 लाखांपर्यंत उलाढालीस नोंदणी, त्यावर राज्य लायसन्स), महापालिका/नगरपालिकेकडून ट्रेड किंवा हेल्थ लायसन्स, आणि आकार व शहरानुसार फायर सेफ्टी NOC. डिलिव्हरी ॲप तुमचा FSSAI क्रमांक मागतात.',
    },
    sectorHint: 'Services',
    source: 'fssai',
  },
  homestay: {
    id: 'homestay',
    label: { en: 'Homestay / guest house', hi: 'होमस्टे / गेस्ट हाउस', mr: 'होमस्टे / गेस्ट हाऊस' },
    licences: {
      en: 'Homestay or guest house: rules differ by state. Usually you register with your state tourism department (many states run their own homestay scheme; ask about the national homestay registration too), get a trade licence from your local body, and take FSSAI registration if you serve food. Confirm fire and police-intimation rules with your district tourism office.',
      hi: 'होमस्टे या गेस्ट हाउस: नियम राज्य के अनुसार अलग हैं। आमतौर पर राज्य पर्यटन विभाग में पंजीकरण (कई राज्यों की अपनी होमस्टे योजना है; राष्ट्रीय होमस्टे पंजीकरण के बारे में भी पूछें), स्थानीय निकाय से ट्रेड लाइसेंस, और खाना परोसें तो FSSAI रजिस्ट्रेशन लगता है। फायर और पुलिस सूचना के नियम जिला पर्यटन कार्यालय से पूछ लें।',
      mr: 'होमस्टे किंवा गेस्ट हाऊस: नियम राज्यानुसार वेगळे आहेत. सहसा राज्य पर्यटन विभागात नोंदणी (अनेक राज्यांची स्वतःची होमस्टे योजना आहे; राष्ट्रीय होमस्टे नोंदणीबद्दलही विचारा), स्थानिक संस्थेकडून ट्रेड लायसन्स, आणि जेवण दिल्यास FSSAI नोंदणी लागते. फायर आणि पोलीस माहिती नियम जिल्हा पर्यटन कार्यालयाकडे विचारा.',
    },
    sectorHint: 'Services',
    source: 'tourism',
  },
  gym: {
    id: 'gym',
    label: { en: 'Gym / fitness centre', hi: 'जिम / फिटनेस सेंटर', mr: 'जिम / फिटनेस सेंटर' },
    licences: {
      en: 'Gym or fitness centre: Shop Act or establishment registration and a trade licence from your local body. There is no central gym licence; fire safety and building rules depend on your city and the size of the premises, so ask your municipal office.',
      hi: 'जिम या फिटनेस सेंटर: शॉप एक्ट या प्रतिष्ठान रजिस्ट्रेशन और स्थानीय निकाय से ट्रेड लाइसेंस। जिम के लिए कोई केंद्रीय लाइसेंस नहीं है; फायर सेफ्टी और इमारत के नियम आपके शहर और जगह के आकार पर निर्भर हैं, इसलिए नगर निकाय कार्यालय से पूछें।',
      mr: 'जिम किंवा फिटनेस सेंटर: शॉप ॲक्ट किंवा आस्थापना नोंदणी आणि स्थानिक संस्थेकडून ट्रेड लायसन्स. जिमसाठी केंद्रीय लायसन्स नाही; फायर सेफ्टी आणि इमारतीचे नियम तुमचे शहर आणि जागेच्या आकारावर अवलंबून आहेत, म्हणून महापालिका/नगरपालिका कार्यालयात विचारा.',
    },
    sectorHint: 'Services',
    source: 'udyam',
  },
  repairShop: {
    id: 'repairShop',
    label: { en: 'Mobile / electronics repair shop', hi: 'मोबाइल / इलेक्ट्रॉनिक्स रिपेयर दुकान', mr: 'मोबाइल / इलेक्ट्रॉनिक्स दुरुस्ती दुकान' },
    licences: {
      en: 'Repair shop: Shop Act registration and a trade licence from your local body, and GST once you cross the limit. There is no special central licence for repair work. If you collect old phones, batteries or parts for resale or disposal, ask your state pollution control board about e-waste rules.',
      hi: 'रिपेयर दुकान: शॉप एक्ट रजिस्ट्रेशन और स्थानीय निकाय से ट्रेड लाइसेंस, और सीमा पार होने पर GST। मरम्मत के काम के लिए कोई विशेष केंद्रीय लाइसेंस नहीं है। पुराने फोन, बैटरी या पुर्ज़े दोबारा बेचने या निपटाने के लिए जमा करें तो ई-वेस्ट नियमों के बारे में राज्य प्रदूषण बोर्ड से पूछें।',
      mr: 'दुरुस्ती दुकान: शॉप ॲक्ट नोंदणी आणि स्थानिक संस्थेकडून ट्रेड लायसन्स, आणि मर्यादा ओलांडल्यावर GST. दुरुस्तीच्या कामासाठी विशेष केंद्रीय लायसन्स नाही. जुने फोन, बॅटरी किंवा सुटे भाग पुनर्विक्री किंवा विल्हेवाटीसाठी जमा केल्यास ई-कचरा नियमांबद्दल राज्य प्रदूषण मंडळाकडे विचारा.',
    },
    sectorHint: 'Services',
    source: 'udyam',
  },
  onlineSelling: {
    id: 'onlineSelling',
    label: { en: 'Online / e-commerce selling', hi: 'ऑनलाइन / ई-कॉमर्स बिक्री', mr: 'ऑनलाइन / ई-कॉमर्स विक्री' },
    licences: {
      en: 'Online selling: if you sell through marketplaces that collect tax at source (such as Amazon or Flipkart), GST registration is usually required even below the turnover limit (small intra-state goods sellers may be exempt, so confirm on gst.gov.in). Add Shop Act or trade licence for a place of business, FSSAI if you sell food, and the product-specific licence for what you sell.',
      hi: 'ऑनलाइन बिक्री: जो मार्केटप्लेस स्रोत पर टैक्स काटते हैं (जैसे Amazon या Flipkart) उन पर बेचने के लिए आमतौर पर टर्नओवर सीमा से कम होने पर भी GST रजिस्ट्रेशन चाहिए (छोटे राज्य-के-भीतर सामान विक्रेताओं को छूट हो सकती है, इसलिए gst.gov.in पर पुष्टि करें)। साथ में कारोबार की जगह के लिए शॉप एक्ट या ट्रेड लाइसेंस, खाना बेचें तो FSSAI, और जो सामान बेचें उसका अपना लाइसेंस।',
      mr: 'ऑनलाइन विक्री: स्रोतावर कर कापणाऱ्या मार्केटप्लेसवर (उदा. Amazon किंवा Flipkart) विक्री करण्यासाठी सहसा उलाढाल मर्यादेपेक्षा कमी असतानाही GST नोंदणी लागते (लहान राज्यांतर्गत वस्तू विक्रेत्यांना सूट असू शकते, म्हणून gst.gov.in वर खात्री करा). सोबत व्यवसायाच्या जागेसाठी शॉप ॲक्ट किंवा ट्रेड लायसन्स, अन्न विकल्यास FSSAI, आणि विकत असलेल्या वस्तूचे स्वतःचे लायसन्स.',
    },
    sectorHint: 'Trading / Retail',
    source: 'udyam',
  },
  solar: {
    id: 'solar',
    label: { en: 'Solar installation / sales', hi: 'सोलर इंस्टॉलेशन / बिक्री', mr: 'सोलर इन्स्टॉलेशन / विक्री' },
    licences: {
      en: 'Solar: to install rooftop solar under the PM Surya Ghar subsidy scheme, installers usually register as a vendor on the national portal (pmsuryaghar.gov.in) and with the local electricity distribution company (DISCOM); confirm the current process there. Also Shop Act or trade licence, GST, and an electrical contractor licence if your state requires one for installation work.',
      hi: 'सोलर: पीएम सूर्य घर सब्सिडी योजना में रूफटॉप सोलर लगाने के लिए इंस्टॉलर आमतौर पर राष्ट्रीय पोर्टल (pmsuryaghar.gov.in) और स्थानीय बिजली वितरण कंपनी (DISCOM) में वेंडर के रूप में पंजीकरण करते हैं; वहाँ मौजूदा प्रक्रिया की पुष्टि करें। साथ में शॉप एक्ट या ट्रेड लाइसेंस, GST, और इंस्टॉलेशन के काम के लिए आपके राज्य में ज़रूरी हो तो इलेक्ट्रिकल कॉन्ट्रैक्टर लाइसेंस।',
      mr: 'सोलर: पीएम सूर्य घर अनुदान योजनेत रूफटॉप सोलर बसवण्यासाठी इन्स्टॉलर सहसा राष्ट्रीय पोर्टलवर (pmsuryaghar.gov.in) आणि स्थानिक वीज वितरण कंपनीकडे (DISCOM) वेंडर म्हणून नोंदणी करतात; तेथे सध्याची प्रक्रिया तपासा. सोबत शॉप ॲक्ट किंवा ट्रेड लायसन्स, GST, आणि इन्स्टॉलेशन कामासाठी तुमच्या राज्यात आवश्यक असल्यास इलेक्ट्रिकल कंत्राटदार लायसन्स.',
    },
    sectorHint: 'Services',
    source: 'udyam',
  },
  printing: {
    id: 'printing',
    label: { en: 'Printing press / flex printing', hi: 'प्रिंटिंग प्रेस / फ्लेक्स प्रिंटिंग', mr: 'प्रिंटिंग प्रेस / फ्लेक्स प्रिंटिंग' },
    licences: {
      en: 'Printing press: Shop Act or trade licence, GST, and usually a pollution-board consent if you use solvent inks, chemicals or large machines (ask your state pollution control board). Fire safety NOC depends on the size of the premises.',
      hi: 'प्रिंटिंग प्रेस: शॉप एक्ट या ट्रेड लाइसेंस, GST, और सॉल्वेंट स्याही, केमिकल या बड़ी मशीन हों तो आमतौर पर प्रदूषण बोर्ड की सहमति (राज्य प्रदूषण बोर्ड से पूछें)। फायर सेफ्टी NOC जगह के आकार पर निर्भर है।',
      mr: 'प्रिंटिंग प्रेस: शॉप ॲक्ट किंवा ट्रेड लायसन्स, GST, आणि सॉल्व्हेंट शाई, रसायने किंवा मोठी यंत्रे असल्यास सहसा प्रदूषण मंडळ संमती (राज्य प्रदूषण मंडळाकडे विचारा). फायर सेफ्टी NOC जागेच्या आकारावर अवलंबून आहे.',
    },
    sectorHint: 'Manufacturing',
    source: 'udyam',
  },
  jewellery: {
    id: 'jewellery',
    label: { en: 'Jewellery shop / making', hi: 'ज्वेलरी की दुकान / निर्माण', mr: 'दागिने दुकान / निर्मिती' },
    licences: {
      en: 'Jewellery: to sell gold jewellery under BIS hallmarking you register with BIS (free, online on manakonline.in); jewellers with yearly turnover up to ₹40 lakh are outside the mandatory rule but can register voluntarily. Hallmarked pieces carry the BIS mark, purity and a 6-digit HUID. Also Shop Act or trade licence and GST. Confirm current BIS rules before you start.',
      hi: 'ज्वेलरी: BIS हॉलमार्किंग के तहत सोने के गहने बेचने के लिए BIS में पंजीकरण (मुफ़्त, manakonline.in पर ऑनलाइन); सालाना ₹40 लाख तक टर्नओवर वाले ज्वेलर अनिवार्य नियम से बाहर हैं पर स्वेच्छा से पंजीकरण कर सकते हैं। हॉलमार्क वाले गहनों पर BIS मार्क, शुद्धता और 6 अंकों का HUID होता है। साथ में शॉप एक्ट या ट्रेड लाइसेंस और GST। शुरू करने से पहले BIS के मौजूदा नियम पक्का कर लें।',
      mr: 'दागिने: BIS हॉलमार्किंगनुसार सोन्याचे दागिने विकण्यासाठी BIS कडे नोंदणी (मोफत, manakonline.in वर ऑनलाइन); वार्षिक ₹40 लाखांपर्यंत उलाढालीचे सराफ अनिवार्य नियमाबाहेर आहेत पण स्वेच्छेने नोंदणी करू शकतात. हॉलमार्क दागिन्यांवर BIS चिन्ह, शुद्धता आणि 6 अंकी HUID असतो. सोबत शॉप ॲक्ट किंवा ट्रेड लायसन्स आणि GST. सुरू करण्यापूर्वी BIS चे सध्याचे नियम तपासा.',
    },
    sectorHint: 'Trading / Retail',
    source: 'bis',
  },
  handloom: {
    id: 'handloom',
    label: { en: 'Handloom / textile weaving', hi: 'हथकरघा / कपड़ा बुनाई', mr: 'हातमाग / कापड विणकाम' },
    licences: {
      en: 'Handloom or textile unit: Udyam registration, Shop Act or trade licence, and GST. Powerlooms and larger units may need pollution-board consent and Factory Act registration. Ask your state handloom or textile department about weaver cards and the optional Handloom Mark.',
      hi: 'हथकरघा या कपड़ा इकाई: उद्यम रजिस्ट्रेशन, शॉप एक्ट या ट्रेड लाइसेंस और GST। पावरलूम और बड़ी इकाइयों को प्रदूषण बोर्ड की सहमति और फैक्ट्री एक्ट रजिस्ट्रेशन लग सकता है। बुनकर कार्ड और वैकल्पिक हैंडलूम मार्क के बारे में राज्य के हथकरघा या वस्त्र विभाग से पूछें।',
      mr: 'हातमाग किंवा कापड युनिट: उद्यम नोंदणी, शॉप ॲक्ट किंवा ट्रेड लायसन्स आणि GST. यंत्रमाग आणि मोठ्या युनिटना प्रदूषण मंडळ संमती आणि फॅक्टरी ॲक्ट नोंदणी लागू शकते. विणकर कार्ड आणि पर्यायी हातमाग चिन्हाबद्दल राज्याच्या हातमाग किंवा वस्त्रोद्योग विभागाकडे विचारा.',
    },
    sectorHint: 'Textiles & Apparel',
    source: 'udyam',
  },
  brickKiln: {
    id: 'brickKiln',
    label: { en: 'Brick kiln / bricks', hi: 'ईंट भट्टा / ईंट निर्माण', mr: 'वीटभट्टी / वीट निर्मिती' },
    licences: {
      en: 'Brick kiln: brick kilns are regulated by your State Pollution Control Board, so you usually need its consent before you start, and permission from the district mining or revenue office to dig clay. Also land-use permission, trade licence and GST. Rules differ by state, so confirm with your District Industries Centre.',
      hi: 'ईंट भट्टा: ईंट भट्टे राज्य प्रदूषण नियंत्रण बोर्ड के नियमन में आते हैं, इसलिए शुरू करने से पहले आमतौर पर उसकी सहमति और मिट्टी खोदने के लिए जिला खनन या राजस्व कार्यालय की अनुमति लगती है। साथ में भूमि उपयोग की अनुमति, ट्रेड लाइसेंस और GST। नियम राज्य के अनुसार अलग हैं, इसलिए जिला उद्योग केंद्र से पुष्टि करें।',
      mr: 'वीटभट्टी: वीटभट्ट्या राज्य प्रदूषण नियंत्रण मंडळाच्या नियमनात येतात, म्हणून सुरू करण्यापूर्वी सहसा त्याची संमती आणि माती खणण्यासाठी जिल्हा खनिकर्म किंवा महसूल कार्यालयाची परवानगी लागते. सोबत जमीन वापर परवानगी, ट्रेड लायसन्स आणि GST. नियम राज्यानुसार वेगळे आहेत, म्हणून जिल्हा उद्योग केंद्राकडे खात्री करा.',
    },
    sectorHint: 'Manufacturing',
    source: 'udyam',
  },
  organic: {
    id: 'organic',
    label: { en: 'Organic farming / organic products', hi: 'जैविक खेती / जैविक उत्पाद', mr: 'सेंद्रिय शेती / सेंद्रिय उत्पादने' },
    licences: {
      en: 'Organic farming or products: to sell as "organic" you usually need organic certification (NPOP for exports and large sellers, or the participatory PGS-India for small farmers). Selling packed or processed food also needs FSSAI registration or licence. Farming itself does not need a trade licence; confirm details with your District Agriculture Office.',
      hi: 'जैविक खेती या उत्पाद: "जैविक" बताकर बेचने के लिए आमतौर पर जैविक प्रमाणन चाहिए (निर्यात और बड़े विक्रेताओं के लिए NPOP, छोटे किसानों के लिए सहभागी PGS-India)। पैक या प्रोसेस किया खाना बेचें तो FSSAI रजिस्ट्रेशन या लाइसेंस भी चाहिए। खेती के लिए ट्रेड लाइसेंस नहीं लगता; ब्योरा जिला कृषि कार्यालय से पूछ लें।',
      mr: 'सेंद्रिय शेती किंवा उत्पादने: "सेंद्रिय" म्हणून विकण्यासाठी सहसा सेंद्रिय प्रमाणन लागते (निर्यात आणि मोठ्या विक्रेत्यांसाठी NPOP, लहान शेतकऱ्यांसाठी सहभागी PGS-India). पॅक किंवा प्रक्रिया केलेले अन्न विकल्यास FSSAI नोंदणी किंवा लायसन्स लागते. शेतीसाठी ट्रेड लायसन्स लागत नाही; तपशील जिल्हा कृषी कार्यालयाकडे विचारा.',
    },
    sectorHint: 'Agri & Food Processing',
    source: 'fssai',
  },
  agriInputs: {
    id: 'agriInputs',
    label: { en: 'Fertiliser / pesticide / seed shop', hi: 'खाद / कीटनाशक / बीज की दुकान', mr: 'खत / कीटकनाशक / बियाणे दुकान' },
    licences: {
      en: 'Fertiliser, pesticide or seed shop: you usually need separate licences or authorisations from the state agriculture department: one for selling fertilisers (under the Fertiliser Control Order), one for selling pesticides (under the Insecticides Act) and one for seeds (under the seed rules). Forms and conditions differ by state, and some need a qualification or a storage-space check. Also take Shop Act registration and GST. Confirm the list with your District Agriculture Office.',
      hi: 'खाद, कीटनाशक या बीज की दुकान: आमतौर पर राज्य कृषि विभाग से अलग-अलग लाइसेंस या अनुमति चाहिए: खाद बेचने के लिए (उर्वरक नियंत्रण आदेश), कीटनाशक बेचने के लिए (कीटनाशक अधिनियम) और बीज के लिए (बीज नियम)। फ़ॉर्म और शर्तें राज्य के हिसाब से अलग हैं, कुछ जगह योग्यता या गोदाम की जाँच भी लगती है। साथ में शॉप एक्ट रजिस्ट्रेशन और GST लें। पूरी सूची जिला कृषि कार्यालय से पक्की करें।',
      mr: 'खत, कीटकनाशक किंवा बियाणे दुकान: सहसा राज्य कृषी विभागाकडून वेगवेगळे लायसन्स किंवा परवानगी लागते: खत विक्रीसाठी (खत नियंत्रण आदेश), कीटकनाशक विक्रीसाठी (कीटकनाशक कायदा) आणि बियाण्यांसाठी (बियाणे नियम). अर्ज आणि अटी राज्यानुसार वेगळ्या आहेत, काही ठिकाणी पात्रता किंवा गोदामाची तपासणी लागते. सोबत शॉप ॲक्ट नोंदणी आणि GST घ्या. संपूर्ण यादी जिल्हा कृषी कार्यालयाकडे पक्की करा.',
    },
    source: 'udyam',
  },
  cropFarm: {
    id: 'cropFarm',
    label: { en: 'Farming (mushroom, vegetables, flowers, nursery)', hi: 'खेती (मशरूम, सब्ज़ी, फूल, नर्सरी)', mr: 'शेती (मशरूम, भाजीपाला, फुले, रोपवाटिका)' },
    licences: {
      en: 'Farming (for example mushroom, vegetables, flowers, nursery): the farming itself usually does not need a trade licence. If you pack, process or sell processed food you usually need FSSAI registration or licence. A nursery that sells seeds or plants may need a registration from the agriculture or horticulture department. Subsidies for farming usually come from the agriculture or horticulture department, not from PMEGP. Confirm with your District Agriculture or Horticulture Office.',
      hi: 'खेती (जैसे मशरूम, सब्ज़ी, फूल, नर्सरी): खेती के लिए आमतौर पर ट्रेड लाइसेंस नहीं लगता। पैक या प्रोसेस किया खाना बेचें तो आमतौर पर FSSAI रजिस्ट्रेशन या लाइसेंस चाहिए। बीज या पौधे बेचने वाली नर्सरी को कृषि या बागवानी विभाग का रजिस्ट्रेशन लग सकता है। खेती की सब्सिडी आमतौर पर कृषि या बागवानी विभाग से आती है, PMEGP से नहीं। जिला कृषि या बागवानी कार्यालय से पक्का कर लें।',
      mr: 'शेती (उदा. मशरूम, भाजीपाला, फुले, रोपवाटिका): शेतीसाठी सहसा ट्रेड लायसन्स लागत नाही. पॅक किंवा प्रक्रिया केलेले अन्न विकल्यास सहसा FSSAI नोंदणी किंवा लायसन्स लागते. बियाणे किंवा रोपे विकणाऱ्या रोपवाटिकेला कृषी किंवा फलोत्पादन विभागाची नोंदणी लागू शकते. शेतीचे अनुदान सहसा कृषी किंवा फलोत्पादन विभागाकडून मिळते, PMEGP मधून नाही. जिल्हा कृषी किंवा फलोत्पादन कार्यालयाकडे खात्री करा.',
    },
    sectorHint: 'Agri & Food Processing',
    source: 'fssai',
  },
  cyberCafe: {
    id: 'cyberCafe',
    label: { en: 'Cyber cafe / internet centre', hi: 'साइबर कैफे / इंटरनेट सेंटर', mr: 'सायबर कॅफे / इंटरनेट सेंटर' },
    licences: {
      en: 'Cyber cafe: Shop Act registration and a trade licence from your local body, and GST once you cross the limit. No food licence (FSSAI) is needed unless you also serve food. Under the IT (Guidelines for Cyber Cafe) Rules, 2011, a cyber cafe registers with the Registration Agency that your state or UT has notified; ask your District Industries Centre or the local police office which one applies, because states add their own conditions.',
      hi: 'साइबर कैफे: शॉप एक्ट रजिस्ट्रेशन और स्थानीय निकाय से ट्रेड लाइसेंस, और सीमा पार होने पर GST। खाना न परोसें तो FSSAI की ज़रूरत नहीं। IT (साइबर कैफे दिशानिर्देश) नियम, 2011 के तहत साइबर कैफे को आपके राज्य/केंद्रशासित प्रदेश द्वारा अधिसूचित रजिस्ट्रेशन एजेंसी में पंजीकरण कराना होता है; कौन-सी एजेंसी लागू है, यह जिला उद्योग केंद्र या स्थानीय पुलिस कार्यालय से पूछें, क्योंकि राज्य अपनी शर्तें जोड़ते हैं।',
      mr: 'सायबर कॅफे: शॉप ॲक्ट नोंदणी आणि स्थानिक संस्थेकडून ट्रेड लायसन्स, आणि मर्यादा ओलांडल्यावर GST. खाद्यपदार्थ विकत नसाल तर FSSAI लागत नाही. IT (सायबर कॅफे मार्गदर्शक) नियम, 2011 नुसार सायबर कॅफेने तुमच्या राज्याने/केंद्रशासित प्रदेशाने अधिसूचित केलेल्या नोंदणी एजन्सीकडे नोंदणी करावी लागते; कोणती एजन्सी लागू आहे ते जिल्हा उद्योग केंद्र किंवा स्थानिक पोलीस कार्यालयाकडे विचारा, कारण राज्ये स्वतःच्या अटी जोडतात.',
    },
    sectorHint: 'Services',
    source: 'udyam',
  },
  autoGarage: {
    id: 'autoGarage',
    label: { en: 'Auto garage / vehicle repair', hi: 'ऑटो गैरेज / वाहन मरम्मत', mr: 'ऑटो गॅरेज / वाहन दुरुस्ती' },
    licences: {
      en: 'Auto garage: Shop Act registration and a trade licence from your local body, and GST once you cross the limit. There is no separate central licence for vehicle repair. Used engine oil, old batteries and parts are waste, so ask your State Pollution Control Board about authorisation and disposal rules, and check fire-safety and zoning rules for your workshop.',
      hi: 'ऑटो गैरेज: शॉप एक्ट रजिस्ट्रेशन और स्थानीय निकाय से ट्रेड लाइसेंस, और सीमा पार होने पर GST। वाहन मरम्मत के लिए अलग से कोई केंद्रीय लाइसेंस नहीं है। इस्तेमाल किया इंजन ऑयल, पुरानी बैटरी और पुर्ज़े कचरा माने जाते हैं, इसलिए अनुमति और निपटान के नियम राज्य प्रदूषण नियंत्रण बोर्ड से पूछें, और वर्कशॉप के लिए अग्नि-सुरक्षा व ज़ोनिंग नियम देखें।',
      mr: 'ऑटो गॅरेज: शॉप ॲक्ट नोंदणी आणि स्थानिक संस्थेकडून ट्रेड लायसन्स, आणि मर्यादा ओलांडल्यावर GST. वाहन दुरुस्तीसाठी वेगळे केंद्रीय लायसन्स नाही. वापरलेले इंजिन ऑइल, जुन्या बॅटऱ्या आणि भाग हा कचरा मानला जातो, म्हणून परवानगी आणि विल्हेवाटीचे नियम राज्य प्रदूषण नियंत्रण मंडळाकडे विचारा, आणि वर्कशॉपसाठी अग्निसुरक्षा व झोनिंग नियम तपासा.',
    },
    sectorHint: 'Services',
    source: 'udyam',
  },
  drivingSchool: {
    id: 'drivingSchool',
    label: { en: 'Driving school', hi: 'ड्राइविंग स्कूल', mr: 'ड्रायव्हिंग स्कूल' },
    licences: {
      en: 'Driving school: you need a driving school licence from your RTO / State Transport Department under the Motor Vehicles Act and its rules. The rules cover trainers, training vehicles, premises and a training ground, and they differ by state, so get the exact checklist from your RTO before you spend money. Also Shop Act registration, and GST once you cross the limit.',
      hi: 'ड्राइविंग स्कूल: मोटर वाहन अधिनियम और उसके नियमों के तहत आपके RTO / राज्य परिवहन विभाग से ड्राइविंग स्कूल लाइसेंस चाहिए। नियम प्रशिक्षक, प्रशिक्षण वाहन, जगह और प्रशिक्षण मैदान के बारे में होते हैं और राज्य के हिसाब से अलग हैं, इसलिए पैसा लगाने से पहले अपने RTO से सही सूची लें। साथ में शॉप एक्ट रजिस्ट्रेशन, और सीमा पार होने पर GST।',
      mr: 'ड्रायव्हिंग स्कूल: मोटार वाहन कायदा आणि त्याच्या नियमांनुसार तुमच्या RTO / राज्य परिवहन विभागाकडून ड्रायव्हिंग स्कूल लायसन्स लागते. नियम प्रशिक्षक, प्रशिक्षण वाहने, जागा आणि प्रशिक्षण मैदान यांबद्दल असतात आणि राज्यानुसार वेगळे आहेत, म्हणून पैसे गुंतवण्यापूर्वी तुमच्या RTO कडून नेमकी यादी घ्या. सोबत शॉप ॲक्ट नोंदणी, आणि मर्यादा ओलांडल्यावर GST.',
    },
    sectorHint: 'Services',
    source: 'udyam',
  },
  localService: {
    id: 'localService',
    label: { en: 'Local service shop (car wash, photo studio...)', hi: 'स्थानीय सेवा दुकान (कार वॉश, फोटो स्टूडियो...)', mr: 'स्थानिक सेवा दुकान (कार वॉश, फोटो स्टुडिओ...)' },
    licences: {
      en: 'Local service shop (for example car wash, photo studio, laundry): Shop Act registration and a trade licence from your local body, and GST once you cross the limit. There is no special central licence. A car wash or laundry may need local rules for waste-water, so ask your municipal office.',
      hi: 'स्थानीय सेवा दुकान (जैसे कार वॉश, फोटो स्टूडियो, लॉन्ड्री): शॉप एक्ट रजिस्ट्रेशन और स्थानीय निकाय से ट्रेड लाइसेंस, और सीमा पार होने पर GST। कोई विशेष केंद्रीय लाइसेंस नहीं है। कार वॉश या लॉन्ड्री में गंदे पानी के स्थानीय नियम हो सकते हैं, इसलिए नगर निकाय कार्यालय से पूछें।',
      mr: 'स्थानिक सेवा दुकान (उदा. कार वॉश, फोटो स्टुडिओ, लॉन्ड्री): शॉप ॲक्ट नोंदणी आणि स्थानिक संस्थेकडून ट्रेड लायसन्स, आणि मर्यादा ओलांडल्यावर GST. विशेष केंद्रीय लायसन्स नाही. कार वॉश किंवा लॉन्ड्रीसाठी सांडपाण्याचे स्थानिक नियम असू शकतात, म्हणून महापालिका/नगरपालिका कार्यालयात विचारा.',
    },
    sectorHint: 'Services',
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

/**
 * Roman-script (Hinglish / Marathi typed in English letters) spellings vary a lot
 * ("dawaai", "davai", "dawai"). We reduce both the typed text and our keyword
 * lists to one rough spelling so all of them match.
 */
export function romanNormalize(input: string): string {
  return (input || '')
    .toLowerCase()
    .replace(/[^a-z0-9ऀ-ॿ\s&+-]/g, ' ')
    .replace(/w/g, 'v')
    .replace(/(kh|gh|ch|jh|bh|dh|th|ph|sh)/g, (m) => (m === 'ph' ? 'f' : m[0]))
    .replace(/aa+/g, 'a')
    .replace(/ee+|ii+/g, 'i')
    .replace(/oo+|uu+/g, 'u')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Devanagari words must start a word; Latin words are matched anywhere (callers pass normalised text). */
const has = (text: string, words: string[]) => words.some((w) => (hasDevanagari(w) ? devWordIn(text, w) : text.includes(w)));

/** Latin-script keyword match on normalised text. Short words must stand alone. */
const makeRoman = (...words: string[]) => words.map((w) => romanNormalize(w));
/** Longer words that must still stand alone (they hide inside other words, e.g. "tempo" in "temporary"). */
const STANDALONE_ONLY = new Set(['tempo', 'truck']);
const hasRoman = (norm: string, words: string[]) =>
  words.some((w) => {
    if (w.length <= 4 || STANDALONE_ONLY.has(w)) return new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(norm);
    return norm.includes(w);
  });

const PHARMA_WORDS = [
  'pharma', 'pharmaceutical', 'medicine', 'medicines', 'drug', 'drugs', 'dawai', 'dawa', 'davai', 'chemist', 'medical store', 'medical shop', 'medical', 'tablets', 'capsules', 'syrup', 'ointment', 'injection',
  'फार्मा', 'फार्मेसी', 'दवा', 'दवाई', 'दवाइ', 'औषध', 'औषधे', 'औषधी', 'मेडिकल', 'केमिस्ट', 'फार्मसी', 'गोलियाँ', 'गोळ्या', 'सिरप', 'कैप्सूल',
];
const PHARMA_RETAIL_WORDS = [
  'medical store', 'medical shop', 'pharmacy', 'chemist', 'retail pharmacy', 'dawai ki dukan', 'davai ki dukan', 'dawaai ki dukan', 'dawai dukan', 'davai dukan',
  'मेडिकल स्टोर', 'मेडिकल स्टोअर', 'मेडिकल की दुकान', 'मेडिकल दुकान', 'दवा की दुकान', 'दवाई की दुकान', 'दवाइयों की दुकान', 'फार्मेसी', 'फार्मसी', 'केमिस्ट', 'औषधांचे दुकान', 'औषधाचे दुकान', 'औषधांची दुकान', 'औषधाची दुकान', 'औषध दुकान', 'औषधालय',
];
const WHOLESALE_WORDS = ['wholesale', 'distribut', 'stockist', 'cfa', 'थोक', 'वितरक', 'वितरण', 'डिस्ट्रीब्यू', 'डिस्ट्रिब्यू', 'स्टॉकिस्ट', 'घाऊक', 'डिस्ट्रीब्युशन'];
const MANUFACTURE_WORDS = [
  'manufactur', 'factory', 'plant', 'tablet', 'capsule', 'syrup', 'formulation', 'production',
  'निर्माण', 'उत्पादन', 'कारखाना', 'फैक्ट्री', 'फैक्टरी', 'प्लांट', 'गोली', 'गोळ्या', 'कैप्सूल', 'सिरप', 'बनाना', 'बनवायची', 'बनवायचा', 'बनवायचे',
];

// Devanagari lists are matched on the raw text; Roman lists on the normalised text.
const AYUSH_DEV = ['आयुर्वेद', 'आयुष', 'हर्बल', 'कॉस्मेटिक', 'कास्मेटिक', 'सौंदर्य प्रसाधन', 'सौंदर्यप्रसाधन', 'स्किन केअर', 'स्किनकेयर', 'यूनानी', 'युनानी'];
const AYUSH_ROM = makeRoman('ayurved', 'ayush', 'herbal', 'cosmetic', 'skincare', 'skin care', 'unani', 'ayurvedik', 'jadi buti', 'jadibuti');
const CLINIC_DEV = ['क्लिनिक', 'दवाखाना', 'अस्पताल', 'हॉस्पिटल', 'डायग्नोस्टिक', 'पैथोलॉजी', 'रुग्णालय', 'दवाखान', 'वैद्य', 'वैद्यकीय'];
const CLINIC_ROM = makeRoman('clinic', 'nursing home', 'hospital', 'diagnostic', 'pathology', 'dispensary', 'vaidya');
const CLOUD_DEV = ['क्लाउड किचन', 'क्लाउड किचन', 'टिफिन', 'डब्बा', 'घरगुती जेवण', 'घर का खाना', 'होम किचन'];
const CLOUD_ROM = makeRoman('cloud kitchen', 'cloudkitchen', 'ghost kitchen', 'tiffin', 'dabba', 'home kitchen', 'home food', 'ghar ka khana', 'cloud kichan');
const HOMESTAY_DEV = ['होमस्टे', 'होम स्टे', 'गेस्ट हाउस', 'गेस्ट हाऊस', 'लॉज', 'रिसॉर्ट', 'धर्मशाला'];
const HOMESTAY_ROM = makeRoman('homestay', 'home stay', 'guest house', 'guesthouse', 'lodge', 'resort', 'b&b', 'bed and breakfast', 'dharamshala');
const RESTAURANT_DEV = ['রেস্তোরাঁ', 'রেস্টুরেন্ট', 'হোটেল', 'ক্যান্টিন', 'ক্যাফে', 'హోటల్', 'రెస్టారెంట్', 'క్యాంటీన్', 'టిఫిన్', 'રેસ્ટોરન્ટ', 'હોટેલ', 'કેન્ટીન', 'ઢાબા', 'ഹോട്ടൽ', 'റെസ്റ്റോറന്റ്', 'കാന്റീൻ', 'ചായക്കട', 'ਰੈਸਟੋਰੈਂਟ', 'ਹੋਟਲ', 'ਢਾਬਾ', 'ਕੰਟੀਨ', 'ରେଷ୍ଟୁରାଣ୍ଟ', 'ହୋଟେଲ', 'କ୍ୟାଣ୍ଟିନ', 'ଢାବା', 'ಹೋಟೆಲ್', 'ರೆಸ್ಟೋರೆಂಟ್', 'ಕೆಫೆ', 'ಕ್ಯಾಂಟೀನ್', 'ஹோட்டல்', 'உணவகம்', 'கஃபே', 'கேன்டீன்', 'रेस्टोरेंट', 'रेस्टॉरंट', 'रेस्तरां', 'कैफे', 'कॅफे', 'ढाबा', 'होटल', 'हॉटेल', 'कैंटीन', 'कॅन्टीन', 'खानावळ', 'भोजनालय', 'नाश्ता', 'चाट', 'वडापाव', 'वडा पाव'];
const RESTAURANT_ROM = makeRoman('restaurant', 'restorent', 'cafe', 'dhaba', 'hotel', 'canteen', 'catering', 'khanaval', 'bhojanalay', 'chaat', 'vada pav', 'vadapav', 'fast food', 'fastfood');
const SALON_DEV = ['সেলুন', 'পার্লার', 'বিউটি', 'సెలూన్', 'పార్లర్', 'బ్యూటీ', 'સલૂન', 'પાર્લર', 'બ્યુટી', 'സലൂൺ', 'പാർലർ', 'ബ്യൂട്ടി', 'ਸੈਲੂਨ', 'ਪਾਰਲਰ', 'ਬਿਊਟੀ', 'ସେଲୁନ୍', 'ପାର୍ଲର', 'ବ୍ୟୁଟି', 'ಸಲೂನ್', 'ಪಾರ್ಲರ್', 'ಬ್ಯೂಟಿ', 'ಕ್ಷೌರ', 'சலூன்', 'பார்லர்', 'பியூட்டி', 'सैलून', 'सलून', 'पार्लर', 'ब्यूटी', 'ब्युटी', 'नाई', 'न्हावी', 'केशकर्तन'];
const SALON_ROM = makeRoman('salon', 'saloon', 'parlour', 'parlor', 'beauty', 'barber', 'nai', 'nhavi', 'hair cut', 'haircut');
const GYM_DEV = ['জিম', 'যোগ', 'జిమ్', 'యోగా', 'જિમ', 'યોગા', 'ജിം', 'യോഗ', 'ਜਿਮ', 'ਯੋਗਾ', 'ଜିମ୍', 'ଯୋଗ', 'ಜಿಮ್', 'ಯೋಗ', 'ஜிம்', 'யோகா', 'जिम', 'फिटनेस', 'व्यायामशाळा', 'योगा', 'योग केंद्र'];
const GYM_ROM = makeRoman('gym', 'fitness', 'yoga', 'vyayamshala', 'health club');
const HANDLOOM_DEV = ['তাঁত', 'শাড়ি', 'చేనేత', 'చీర', 'હાથસાળ', 'સાડી', 'കൈത്തറി', 'സാരി', 'ਹੱਥਖੱਡੀ', 'ଶାଢ଼ୀ', 'ତନ୍ତ', 'ಕೈಮಗ್ಗ', 'ಸೀರೆ', 'கைத்தறி', 'புடவை', 'சேலை', 'हथकरघा', 'हातमाग', 'यंत्रमाग', 'पावरलूम', 'खादी', 'बुनाई', 'विणकाम', 'साड़ी', 'साडी', 'कपड़ा मिल', 'वस्त्र उद्योग', 'टेक्सटाइल', 'टेक्सटाईल'];
const HANDLOOM_ROM = makeRoman('handloom', 'powerloom', 'khadi', 'weaving', 'weaver', 'textile', 'saree', 'sari', 'hathkargha', 'hatmag', 'vinkam');
const TAILOR_DEV = ['সেলাই', 'দর্জি', 'টেইলার', 'కుట్టు', 'టైలర్', 'టైలరింగ్', 'బొటిక్', 'સિલાઈ', 'સિલાઇ', 'દરજી', 'ટેલર', 'തയ്യൽ', 'ടെയ്ലർ', 'ടൈലർ', 'ਸਿਲਾਈ', 'ਦਰਜ਼ੀ', 'ਦਰਜੀ', 'ਟੇਲਰ', 'ଦରଜି', 'ସିଲେଇ', 'ସେଲେଇ', 'ଟେଲର', 'ಹೊಲಿಗೆ', 'ಟೈಲರ್', 'ದರ್ಜಿ', 'ಬೂಟಿಕ್', 'தையல்', 'டெய்லர்', 'பூட்டிக்', 'सिलाई', 'शिलाई', 'शिवणकाम', 'शिवण', 'शिवाई', 'दर्जी', 'कपड़े', 'कपडे', 'बुटीक', 'बुटिक', 'टेलर', 'टेलरिंग', 'टेलोरिंग', 'सिलेई'];
const TAILOR_ROM = makeRoman('tailor', 'tailer', 'tailar', 'teler', 'silai', 'silayi', 'sillai', 'shivan', 'shivankam', 'shivankaam', 'shivnkam', 'sivankam', 'stitching', 'boutique', 'garment', 'darzi', 'darji', 'kapde', 'kapade', 'kapda', 'sewing', 'embroidery');
const JEWEL_DEV = ['গয়না', 'সোনা', 'জুয়েলারি', 'నగలు', 'బంగారం', 'జ్యువెలరీ', 'ઘરેણાં', 'સોનું', 'જ્વેલરી', 'ആഭരണ', 'സ്വർണ്ണ', 'ജ്വല്ലറി', 'ਗਹਿਣੇ', 'ਸੋਨਾ', 'ਜਵੈਲਰੀ', 'ଅଳଙ୍କାର', 'ସୁନା', 'ଗହଣା', 'ಆಭರಣ', 'ಚಿನ್ನ', 'ಜ್ಯುವೆಲ್ಲರಿ', 'நகை', 'தங்கம்', 'ஜுவல்லரி', 'ज्वेलर', 'ज्वेलरी', 'ज्वैलरी', 'सोना', 'सोने', 'चांदी', 'चाँदी', 'दागिने', 'दागिना', 'सराफ', 'सोनार', 'गहने', 'सुनार', 'जेवर'];
const JEWEL_ROM = makeRoman('jewel', 'jwellery', 'jwelery', 'gold', 'silver', 'sona', 'sone', 'chandi', 'dagine', 'saraf', 'sonar', 'sunar', 'gahne', 'gehne');
const CATTLEFEED_DEV = ['पशु आहार', 'पशुखाद्य', 'पशू खाद्य', 'पशुआहार', 'चारा', 'पशुओं का आहार', 'जनावरांचे खाद्य', 'कोंबडी खाद्य', 'फीड मिल'];
const CATTLEFEED_ROM = makeRoman('cattle feed', 'cattlefeed', 'pashu khadya', 'pashu aahar', 'pashu ahar', 'pashukhadya', 'poultry feed', 'animal feed', 'feed mill', 'chara', 'fodder', 'dana mill');
const ANIMAL_DEV = ['মুরগি', 'ছাগল', 'মাছ', 'మేక', 'చేపల', 'మేకల', 'મરઘી', 'બકરી', 'માછલી', 'കോഴി', 'ആട്', 'മീൻ', 'ਮੁਰਗੀ', 'ਬੱਕਰੀ', 'ਮੱਛੀ', 'କୁକୁଡ଼ା', 'ଛେଳି', 'ମାଛ', 'ಕೋಳಿ', 'ಮೇಕೆ', 'ಮೀನು', 'கோழி', 'ஆடு வளர்ப்பு', 'மீன்', 'मुर्गी', 'मुर्गा', 'कोंबडी', 'कुक्कुट', 'बकरी', 'शेळी', 'मछली', 'मासे', 'मत्स्य', 'सूअर', 'डुक्कर', 'भेड़', 'मेंढी', 'बत्तख', 'अंडे', 'अंडी', 'पशुपालन', 'पशुसंवर्धन', 'फार्म', 'तलाव'];
const ANIMAL_ROM = makeRoman('poultry', 'murgi', 'murghi', 'murgipalan', 'kombdi', 'kukkut', 'goat', 'goatery', 'bakri', 'bakripalan', 'sheli', 'fish', 'machli', 'machhli', 'mase', 'piggery', 'sheep', 'bhed', 'duck', 'egg', 'anda', 'pashupalan', 'pashu palan', 'aquaculture', 'pisciculture', 'fishery', 'layer farm', 'broiler');
const DAIRY_DEV = ['ডেইরি', 'দুধ', 'গরু', 'డైరీ', 'పాలు', 'ఆవు', 'గేదె', 'ડેરી', 'દૂધ', 'ગાય', 'ભેંસ', 'ഡയറി', 'പാൽ', 'പശു', 'ਡੇਅਰੀ', 'ਦੁੱਧ', 'ਗਾਂ', 'ਮੱਝ', 'ଡେୟାରୀ', 'ଦୁଧ', 'ଗାଈ', 'ಡೈರಿ', 'ಹಾಲು', 'ಹಸು', 'ಎಮ್ಮೆ', 'டெய்ரி', 'பால் பண்ணை', 'பசு', 'எருமை', 'डेयरी', 'डेअरी', 'दूध', 'दुग्ध', 'दुध', 'गाय', 'गाई', 'भैंस', 'म्हैस', 'गोपालन', 'गौशाला', 'गोठा', 'तबेला'];
const DAIRY_ROM = makeRoman('dairy', 'diary farm', 'doodh', 'dudh', 'milk', 'gaay', 'gai', 'gay', 'bhains', 'bhaains', 'cow', 'buffalo', 'mhais', 'gaushala', 'tabela', 'gopalan');
const DAIRY_PROCESSING_DEV = ['पनीर', 'घी', 'तूप', 'दही', 'चीज', 'आइसक्रीम', 'आईस्क्रीम', 'मक्खन', 'श्रीखंड', 'खवा', 'मावा'];
const DAIRY_PROCESSING_ROM = makeRoman('paneer', 'ghee', 'tup', 'curd', 'dahi', 'cheese', 'ice cream', 'icecream', 'butter', 'shrikhand', 'khoa', 'mava', 'sweets');
const ORGANIC_DEV = ['जैविक', 'सेंद्रिय', 'ऑर्गेनिक', 'ऑर्गैनिक', 'प्राकृतिक खेती', 'वर्मी कम्पोस्ट', 'गांडूळ'];
const ORGANIC_ROM = makeRoman('organic', 'jaivik', 'sendriya', 'natural farming', 'vermicompost', 'vermi compost');
const COACHING_DEV = ['কোচিং', 'টিউশন', 'కోచింగ్', 'ట్యూషన్', 'કોચિંગ', 'ટ્યુશન', 'കോച്ചിംഗ്', 'ട്യൂഷൻ', 'ਕੋਚਿੰਗ', 'ਟਿਊਸ਼ਨ', 'କୋଚିଂ', 'ଟିଉସନ', 'ಟ್ಯೂಷನ್', 'ಕೋಚಿಂಗ್', 'டியூஷன்', 'கோச்சிங்', 'कोचिंग', 'ट्यूशन', 'क्लासेस', 'शिकवणी', 'ट्युशन', 'क्लास'];
const COACHING_ROM = makeRoman('coaching', 'tuition', 'tution', 'classes', 'shikvani', 'academy');
const IT_DEV = ['সফটওয়্যার', 'ওয়েবসাইট', 'సాఫ్ట్వేర్', 'వెబ్సైట్', 'સોફ્ટવેર', 'વેબસાઇટ', 'സോഫ്റ്റ്‌വെയർ', 'വെബ്സൈറ്റ്', 'ਸਾਫਟਵੇਅਰ', 'ਵੈੱਬਸਾਈਟ', 'ସଫ୍ଟୱେର', 'ୱେବସାଇଟ', 'ಸಾಫ್ಟ್‌ವೇರ್', 'ವೆಬ್‌ಸೈಟ್', 'மென்பொருள்', 'வெப்சைட்', 'सॉफ्टवेयर', 'सॉफ्टवेअर', 'वेबसाइट', 'आईटी', 'आयटी', 'ऐप', 'ॲप'];
const IT_ROM = makeRoman('software', 'app development', 'website', 'web design', 'it services', 'it company', 'digital marketing', 'freelanc');
const ONLINE_DEV = ['ऑनलाइन', 'ऑनलाईन', 'ई-कॉमर्स', 'ई कॉमर्स', 'अमेज़न', 'अमेझॉन', 'फ्लिपकार्ट', 'मीशो'];
const ONLINE_ROM = makeRoman('online', 'e-commerce', 'ecommerce', 'e commerce', 'amazon', 'flipkart', 'meesho', 'dropship', 'reselling', 'instagram', 'whatsapp business');
const REPAIR_DEV = ['मोबाइल', 'मोबाईल', 'रिपेयर', 'रिपेअरिंग', 'मरम्मत', 'दुरुस्ती', 'इलेक्ट्रॉनिक', 'इलेक्ट्रिशियन', 'एसी', 'फ्रिज'];
const REPAIR_ROM = makeRoman('mobile', 'repair', 'repairing', 'marammat', 'durusti', 'electronic', 'electrician', 'plumber', 'ac service', 'fridge', 'computer');
const SOLAR_DEV = ['सोलर', 'सौर', 'सोलार'];
const SOLAR_ROM = makeRoman('solar', 'saur urja', 'surya urja', 'suryaurja', 'rooftop panel', 'solar panel');
const PRINT_DEV = ['प्रिंटिंग', 'प्रिंट', 'छपाई', 'छापाखाना', 'प्रेस', 'फ्लेक्स', 'ज़ेरॉक्स', 'झेरॉक्स'];
const PRINT_ROM = makeRoman('printing', 'print', 'press', 'flex', 'xerox', 'chhapai', 'chapai', 'offset');
const BRICK_DEV = ['ईंट', 'वीट', 'भट्टा', 'भट्टी', 'इंट'];
const BRICK_ROM = makeRoman('brick', 'eent', 'int bhatta', 'int bhatti', 'bhatta', 'bhatti', 'vit bhatti', 'vitbhatti', 'vitbhatta');
const LOCAL_SERVICE_DEV = ['कार वॉश', 'कारवॉश', 'वॉशिंग', 'फोटो', 'स्टुडियो', 'स्टुडिओ', 'स्टूडियो', 'लॉन्ड्री', 'धोबी', 'ड्राई क्लीन', 'ड्रायक्लीन'];
const LOCAL_SERVICE_ROM = makeRoman('car wash', 'carwash', 'washing', 'photo', 'studio', 'laundry', 'dhobi', 'dry clean', 'drycleaning', 'event', 'decorat', 'tent house');
const TRANSPORT_DEV = ['ट्रक', 'ट्रांसपोर्ट', 'ट्रान्सपोर्ट', 'वाहतूक', 'टैक्सी', 'कूरियर', 'टेम्पो', 'ऑटो रिक्शा', 'ई-रिक्शा', 'ट्रॅक्टर किराये', 'ढुलाई'];
const TRANSPORT_ROM = makeRoman('transport', 'logistic', 'truck', 'courier', 'taxi', 'tempo', 'auto rickshaw', 'rickshaw', 'tractor rent', 'cab', 'vahatuk');
const FOOD_DEV = ['आचार', 'लोणचं', 'लोणची', 'लसुन', 'लहसन', 'लसन', 'आंवला', 'आमला', 'आवळा', 'उप्पिनकाई', 'ಉಪ್ಪಿನಕಾಯಿ', 'ಬೆಳ್ಳುಳ್ಳಿ', 'ஊறுகாய்', 'பூண்டு', 'ఆవకాయ', 'పచ్చడి', 'వెల్లుల్లి', 'আচার', 'রসুন', 'અથાણું', 'લસણ', 'അച്ചാർ', 'വെളുത്തുള്ളി', 'ਅਚਾਰ', 'ਲਸਣ', 'ଅଚାର', 'ରସୁନ', 'खाद्य', 'आटा', 'पिठ', 'चक्की', 'चक्कि', 'गिरण', 'मसाला', 'बेकरी', 'नमकीन', 'पापड', 'अचार', 'लोणचे', 'मिठाई', 'शहद', 'मध', 'तेल मिल', 'तेल घाणी', 'चटणी', 'खाकरा', 'लाडू', 'फूड', 'लहसुन', 'लसूण', 'अदरक', 'अद्रक', 'हल्दी', 'हळद', 'मिर्च', 'मिरची', 'धनिया', 'धणे', 'जीरा', 'जिरे', 'मखाना', 'सत्तू', 'सत्तु', 'दाल मिल', 'डाळ मिल', 'प्रोसेसिंग', 'प्रक्रिया उद्योग', 'अन्न प्रक्रिया', 'सॉस', 'केचप', 'जैम', 'जेली', 'पल्प', 'गुड़', 'गूळ', 'रागी', 'नूडल', 'काजू', 'चिप्स', 'वेफर', 'पास्ता', 'सेवई', 'शेवई', 'डिहाइड्रेटेड', 'डिहायड्रेटेड'];
const FOOD_ROM = makeRoman('lehsun', 'lehsan', 'lahsan', 'lasoon', 'aachar', 'lonacha', 'lonche', 'amla', 'aamla', 'avla', 'dhaniya', 'masale', 'thokku', 'avakaya', 'oorugai', 'uppinakayi', 'food', 'flour', 'atta', 'chakki', 'aata', 'pith', 'girni', 'spice', 'masala', 'bakery', 'namkeen', 'papad', 'pickle', 'achar', 'lonche', 'sweet', 'mithai', 'oil mill', 'rice mill', 'honey', 'chutney', 'snacks', 'khakhra', 'laddu', 'juice', 'biscuit', 'garlic', 'ginger', 'lahsun', 'lasun', 'lasan', 'adrak', 'haldi', 'halad', 'turmeric', 'mirch', 'mirchi', 'chilli', 'chili', 'dhania', 'coriander', 'jeera', 'cumin', 'ketchup', 'sauce', 'jam', 'jelly', 'pulp', 'puree', 'dal mill', 'pulses', 'makhana', 'dehydrat', 'jaggery', 'gud', 'millet', 'ragi', 'sattu', 'noodle', 'pasta', 'vermicelli', 'sewai', 'cashew', 'kaju', 'dry fruit', 'peanut', 'groundnut', 'chips', 'wafer', 'popcorn', 'murabba', 'candy', 'food processing', 'processing unit', 'agro processing', 'dal');
const RETAIL_DEV = ['किराना', 'किराणा', 'दुकान', 'दुकाने', 'स्टोर', 'स्टोअर', 'रिटेल', 'व्यापार', 'दुकानदारी'];
const RETAIL_ROM = makeRoman('kirana', 'grocery', 'general store', 'shop', 'store', 'retail', 'dukan', 'dukaan', 'vyapar', 'trading', 'trader', 'showroom');
const MANUF_DEV = ['फैक्ट्री', 'कारखाना', 'अगरबत्ती', 'मोमबत्ती', 'साबुन', 'साबण', 'निर्माण', 'उत्पादन', 'फर्नीचर', 'पैकेजिंग', 'वेल्डिंग'];
const MANUF_ROM = makeRoman('manufactur', 'factory', 'agarbatti', 'candle', 'soap', 'furniture', 'packaging', 'welding', 'fabrication', 'workshop', 'carpenter', 'plastic', 'steel', 'bottle', 'pipe');

// ---------------------------------------------------------------------------
// Phrase rules: specific, ordered, word-boundary aware. They run BEFORE the broad keyword lists so
// that "ice cream PARLOUR" is not a beauty parlour, "computer TRAINING institute" is not phone repair,
// and the same idea gives the same kind in English, Hindi, Marathi and Roman script.
// ---------------------------------------------------------------------------

interface PhraseCtx {
  /** Lower-case text with Devanagari normalised (nukta, chandrabindu). */
  t: string;
  /** Roman-normalised text. */
  n: string;
}

const escRe = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const romanCache = new Map<string, RegExp>();
/** Latin word match: starts at a word boundary, may continue ("mushrooms"). */
const lat = (c: PhraseCtx, ...words: string[]) =>
  words.some((w) => {
    let re = romanCache.get(w);
    if (!re) {
      const nw = romanNormalize(w);
      // Very short words (tent, dj, bar, momo) must stand alone; longer ones may continue ("mushrooms").
      re = new RegExp(`(^|[^a-z0-9])${escRe(nw)}${nw.length <= 4 || STANDALONE_ONLY.has(nw) ? '(?![a-z0-9])' : ''}`);
      romanCache.set(w, re);
    }
    return re.test(c.n);
  });
const dev = (c: PhraseCtx, ...words: string[]) => words.some((w) => devWordIn(c.t, w));
const any2 = (c: PhraseCtx, l: string[], d: string[]) => lat(c, ...l) || dev(c, ...d);

const SHOPISH_L = ['shop', 'store', 'stor', 'dukan', 'dukaan', 'showroom', 'mart', 'point', 'counter'];
const SHOPISH_D = ['दुकान', 'दुकाने', 'स्टोर', 'स्टोअर', 'शोरूम', 'मार्ट', 'दुकानदारी'];
const shopish = (c: PhraseCtx) => any2(c, SHOPISH_L, SHOPISH_D);

const ORGANIC_GUARD = (c: PhraseCtx) => any(c, ORGANIC_DEV, ORGANIC_ROM);
const ANIMALISH = (c: PhraseCtx) =>
  any(c, ANIMAL_DEV, ANIMAL_ROM) || any(c, DAIRY_DEV, DAIRY_ROM) || any(c, CATTLEFEED_DEV, CATTLEFEED_ROM);
function any(c: PhraseCtx, d: string[], r: string[]): boolean {
  return has(c.t, d) || hasRoman(c.n, r);
}

/** "medical", "medikal", "medicl", "medicle": a typed-by-ear spelling of medical. */
const MEDICAL_LIKE = /(^|[^a-z0-9])med[iy]?[ck][a-z]{0,2}l?e?(?![a-z])/;
const MEDICINE_LIKE = /(^|[^a-z0-9])(medicine|dawai|davai|dawa|dava|davaai|dvai)/;

interface PhraseRule {
  kind: BusinessKindId;
  test: (c: PhraseCtx) => boolean;
}

const PHRASE_RULES: PhraseRule[] = [
  // Round 3: a cyber cafe is an internet / IT service shop, never a restaurant.
  { kind: 'cyberCafe', test: (c) => any2(c, ['cyber cafe', 'cybercafe', 'cyber cafes', 'internet cafe', 'net cafe', 'cyber centre', 'cyber center'], ['साइबर कैफे', 'साइबर कॅफे', 'सायबर कॅफे', 'सायबर कैफे', 'साईबर कैफे', 'इंटरनेट कैफे', 'इंटरनेट कॅफे', 'नेट कैफे', 'नेट कॅफे']) },

  // Driving school needs a transport-department licence; it is not coaching.
  {
    kind: 'drivingSchool',
    test: (c) => lat(c, 'driving school', 'driving class', 'driving classes', 'driving training', 'driving institute', 'motor driving', 'learn driving') || /ड्रा[यइई]व[^\s]*\s*(स्कू|स्कु|क्लास|ट्रेनिंग|ट्रेनींग|प्रशिक्षण|सेंटर|शाळा)/.test(c.t),
  },

  // Auto garage / vehicle workshop (before the general repair-shop rule).
  {
    kind: 'autoGarage',
    test: (c) =>
      any2(c, ['auto garage', 'car garage', 'bike garage', 'motor garage', 'vehicle garage', 'garage', 'denting', 'two wheeler garage', 'car service centre', 'car service center', 'bike service'], ['गैरेज', 'गॅरेज', 'गराज', 'डेंटिंग']) ||
      (any2(c, ['bike', 'car', 'auto', 'scooter', 'scooty', 'two wheeler', '2 wheeler', 'four wheeler', 'vehicle', 'motor', 'gadi', 'gaadi', 'gadee'], ['गाड़ी', 'गाडी', 'बाइक', 'बाईक', 'दुचाकी', 'चारचाकी', 'वाहन', 'मोटर', 'स्कूटर', 'दोपहिया', 'टू व्हीलर', 'टू-व्हीलर', 'फोर व्हीलर']) &&
        any2(c, ['mechanic', 'repair', 'repairing', 'service centre', 'service center', 'servicing', 'mistri', 'durusti', 'marammat'], ['मैकेनिक', 'मेकॅनिक', 'मेकैनिक', 'रिपेयर', 'रिपेअर', 'दुरुस्ती', 'मरम्मत', 'मिस्त्री', 'सर्विस', 'सर्व्हिस', 'वर्कशॉप']) &&
        !any2(c, ['wash', 'mobile', 'phone', 'rickshaw', 'tractor trolley'], ['वॉश', 'मोबाइल', 'मोबाईल', 'फोन'])),
  },

  // Cake / bakery / home baker is a food business (FSSAI), not a plain shop.
  {
    kind: 'food',
    test: (c) => any2(c, ['cake', 'cakes', 'cupcake', 'bakery', 'baker', 'pastry', 'pastries', 'brownie'], ['केक', 'बेकर', 'बेकरी', 'पेस्ट्री']) && !ANIMALISH(c) && !lat(c, 'oil cake', 'oilcake', 'soap'),
  },

  // Catering and dhaba are restaurant-type food businesses ("dhaba" must not read as "dabba").
  {
    kind: 'restaurant',
    test: (c) => /(^|[^a-z])dh?abh?a(?![a-z])/.test(c.t) || any2(c, ['catering', 'caterer', 'caterers'], ['कैटरिंग', 'कॅटरिंग', 'केटरिंग', 'कैटरर', 'कॅटरर', 'केटरर', 'ढाबा', 'ढाबे']),
  },

  // Paan shop / paan tapri is a retail shop ("पान" alone also starts "पानी", so it needs a shop word).
  {
    kind: 'retail',
    test: (c) =>
      (/(^|\s)पान(टपरी|पट्टी|\s*(शॉप|दुकान|टपरी|पट्टी|स्टॉल|ठेला|गाडी|वाला|वाले|की|ची|चे|का)(\s|$))/.test(c.t) ||
        lat(c, 'paan shop', 'pan shop', 'paan stall', 'paan tapri', 'pan tapri', 'paan dukan', 'pan dukan', 'paan wala', 'pan wala', 'pan masala')) &&
      !lat(c, 'pan card', 'pancard'),
  },

  // Medical store, in any word order ("औषधाचे दुकान", "दवा की दुकान")
  {
    kind: 'pharmaRetail',
    test: (c) => dev(c, 'औषध', 'दवा', 'दवाई', 'दवाइयों', 'दवाइ') && shopish(c) && !dev(c, 'वनस्पती', 'जड़ी', 'जडी') && !/(manufactur|factory|wholesale|distribut)/.test(c.n) && !dev(c, 'थोक', 'घाऊक', 'फैक्ट्री', 'कारखाना', 'निर्माण', 'उत्पादन'),
  },
  // Medical store, even when mis-spelled ("medikal stor", "medicl store")
  { kind: 'pharmaRetail', test: (c) => MEDICAL_LIKE.test(c.n) && !/(^|[^a-z])(manufactur|factory|wholesale|distribut)/.test(c.n) && (shopish(c) || /(^|[^a-z0-9])(chemist|pharmacy)/.test(c.n)) },
  { kind: 'pharmaRetail', test: (c) => MEDICINE_LIKE.test(c.n) && any2(c, ['dukan', 'dukaan', 'shop', 'store', 'stor'], ['दुकान', 'दुकाने']) && !/(^|[^a-z])(manufactur|factory|wholesale|distribut|thok)/.test(c.n) },

  // Doctors, labs and scan centres
  {
    kind: 'clinic',
    test: (c) =>
      any2(c, ['pathology', 'pathalogy', 'path lab', 'diagnostic', 'blood test', 'x-ray', 'xray', 'x ray', 'sonography', 'ultrasound', 'scan centre', 'scan center', 'dental', 'dentist', 'physiotherapy', 'physio', 'dialysis', 'eye clinic', 'polyclinic'],
        ['पॅथॉलॉजी', 'पॅथोलॉजी', 'पैथोलॉजी', 'पैथालॉजी', 'पॅथालॉजी', 'पैथॉलॉजी', 'पॅथ लॅब', 'पैथ लैब', 'डायग्नोस्टिक', 'डायग्नोस्टीक', 'एक्स-रे', 'एक्सरे', 'सोनोग्राफी', 'डेंटल', 'दंत', 'दात', 'फिजिओथेरपी', 'फिजियोथेरेपी']) ||
      (dev(c, 'लॅब', 'लैब', 'लेब') && dev(c, 'पॅथ', 'पैथ', 'टेस्ट', 'तपासणी', 'जांच', 'रक्त', 'खून')),
  },

  // Ice cream / kulfi / juice parlour is a food counter, not a beauty parlour
  {
    kind: 'restaurant',
    test: (c) =>
      any2(c, ['ice cream', 'icecream', 'ice-cream', 'kulfi', 'falooda', 'juice', 'shake', 'gola', 'sugarcane'], ['आइसक्रीम', 'आईस्क्रीम', 'आइस्क्रीम', 'आईसक्रीम', 'आइस क्रीम', 'आईस क्रीम', 'कुल्फी', 'जूस', 'ज्यूस', 'शेक', 'गोला']) &&
      any2(c, ['parlour', 'parlor', 'shop', 'dukan', 'dukaan', 'stall', 'centre', 'center', 'corner', 'cafe', 'point', 'thela', 'bar'], ['पार्लर', 'दुकान', 'स्टॉल', 'सेंटर', 'केंद्र', 'ठेला', 'कॉर्नर', 'बार']),
  },

  // Teaching centres (computer / typing / driving / dance ... institutes)
  {
    kind: 'coaching',
    test: (c) =>
      any2(c, ['training institute', 'training centre', 'training center', 'institute', 'institut', 'spoken english', 'typing class', 'computer class', 'computer course', 'computer training', 'driving school', 'dance class', 'music class', 'tally class', 'coaching', 'tuition', 'tution'],
        ['इन्स्टिट्यूट', 'इंस्टीट्यूट', 'इंस्टिट्यूट', 'इन्स्टीट्यूट', 'ट्रेनिंग', 'प्रशिक्षण', 'कोचिंग', 'ट्यूशन', 'ट्युशन', 'शिकवणी', 'क्लासेस']) ||
      (lat(c, 'computer', 'typing', 'stenography') && any2(c, ['class', 'classes', 'course', 'sikhana', 'sikhane', 'sikhao'], ['क्लास', 'कोर्स', 'सिखाना', 'सिखाने', 'शिकवा', 'शिकवणे'])),
  },

  // Fertiliser, pesticide and seed shops
  {
    kind: 'agriInputs',
    test: (c) =>
      !ORGANIC_GUARD(c) &&
      (any2(c, ['fertilizer', 'fertiliser', 'fertilzer', 'pesticide', 'insecticide', 'urvarak', 'krishi seva', 'krishi kendra', 'agro centre', 'agro center', 'agro service', 'seed shop', 'seeds shop', 'seed store'],
        ['कीटनाशक', 'कीटकनाशक', 'उर्वरक', 'खत बियाणे', 'कृषी सेवा', 'कृषि सेवा', 'कृषी केंद्र', 'कृषि केंद्र', 'एग्रो सेंटर', 'एग्रो सर्व्हिस']) ||
        (any2(c, ['khad', 'khaad', 'beej', 'bij', 'khat', 'biyane', 'biyaane'], ['खाद', 'खत', 'बियाणे', 'बीज', 'बी-बियाणे']) && (shopish(c) || lat(c, 'bhandar', 'center', 'centre') || dev(c, 'भंडार', 'केंद्र', 'सेंटर')))),
  },

  // Daycare / play school
  {
    kind: 'localService',
    test: (c) =>
      any2(c, ['daycare', 'day care', 'creche', 'playschool', 'play school', 'preschool', 'pre school', 'nursery school', 'baby sitting', 'babysitting', 'tent house', 'tenthouse', 'tent', 'decorator', 'decoration', 'sound system', 'dj', 'mandap', 'event management'],
        ['पाळणाघर', 'पालनाघर', 'क्रेच', 'डे केअर', 'डे केयर', 'डेकेअर', 'बालवाडी', 'टेंट', 'मंडप', 'डेकोरेशन', 'डेकोरेटर', 'साउंड सिस्टम', 'साऊंड', 'डीजे']),
  },

  // Farming: mushroom, vegetables, flowers, nursery (not animals, not organic certification)
  {
    kind: 'cropFarm',
    test: (c) =>
      !ORGANIC_GUARD(c) &&
      !ANIMALISH(c) &&
      !shopish(c) &&
      !any2(c, ['factory', 'manufactur', 'pickle', 'achar', 'powder', 'processing', 'packing', 'chips', 'papad', 'canning'], ['फैक्ट्री', 'फॅक्टरी', 'कारखाना', 'अचार', 'लोणचे', 'पावडर', 'प्रोसेसिंग']) &&
      any2(c, ['mushroom', 'mashroom', 'mushrum', 'nursery', 'polyhouse', 'poly house', 'greenhouse', 'green house', 'floriculture', 'horticulture', 'vegetable farm', 'flower farm', 'kheti', 'sheti', 'farming', 'agriculture', 'orchard', 'nursary'],
        ['मशरूम', 'मशरुम', 'अळिंबी', 'नर्सरी', 'रोपवाटिका', 'रोपवाटीका', 'पौधशाला', 'पॉलीहाउस', 'पॉलिहाउस', 'पॉलीहाऊस', 'ग्रीनहाउस', 'ग्रीनहाऊस', 'फुलशेती', 'फूलों की खेती', 'सब्जी की खेती', 'भाजीपाला शेती', 'खेती', 'शेती', 'बागवानी', 'फलोत्पादन', 'बाग']),
  },

  // Cold storage is a food-storage business (FSSAI), not a shop
  {
    kind: 'food',
    test: (c) => any2(c, ['cold storage', 'coldstorage', 'cold store', 'cold room'], ['कोल्ड स्टोरेज', 'कोल्ड स्टोअरेज', 'कोल्डस्टोरेज', 'कोल्ड स्टोर', 'शीतगृह', 'शीत गृह', 'शीतभंडार', 'शीत भंडार']),
  },

  // Passenger three-wheelers: a passenger vehicle, not a goods carrier
  {
    kind: 'passengerVehicle',
    test: (c) => any2(c, ['e-rickshaw', 'e rickshaw', 'erickshaw', 'e-ricksha', 'auto rickshaw', 'autorickshaw', 'rickshaw', 'ricksha'], ['ई-रिक्शा', 'ई रिक्शा', 'ईरिक्शा', 'ई-रिक्षा', 'ई रिक्षा', 'ईरिक्षा', 'रिक्शा', 'रिक्षा', 'ऑटो रिक्शा', 'ऑटोरिक्षा']),
  },

  // Transport
  {
    kind: 'transport',
    test: (c) => any2(c, ['e-rickshaw', 'e rickshaw', 'erickshaw', 'e-ricksha', 'rickshaw', 'tempo', 'auto rickshaw', 'tractor trolley', 'ambulance'], ['ई-रिक्शा', 'ई रिक्शा', 'ईरिक्शा', 'ई-रिक्षा', 'ई रिक्षा', 'रिक्शा', 'रिक्षा', 'टेम्पो', 'ट्रैक्टर ट्रॉली']),
  },

  // Repairs and trades that come to your door
  {
    kind: 'repairShop',
    test: (c) =>
      any2(c, ['electrician', 'electric work', 'wireman', 'plumber', 'plumbing', 'mechanic', 'garage', 'puncture', 'cycle repair', 'cycle puncture', 'mistri', 'ac repair', 'mobile repair', 'computer repair', 'tv repair'],
        ['इलेक्ट्रिशियन', 'इलेक्ट्रीशियन', 'इलेक्ट्रिशन', 'वायरमन', 'बिजली का काम', 'बिजली मिस्त्री', 'वीजकाम', 'प्लंबर', 'प्लम्बर', 'मैकेनिक', 'मेकॅनिक', 'गॅरेज', 'गैरेज', 'पंक्चर', 'पंचर', 'मिस्त्री', 'मिस्त्रि']),
  },

  // Tiffin and mess: home-cooked food delivered
  {
    kind: 'cloudKitchen',
    test: (c) => any2(c, ['tiffin', 'tifin', 'dabba service', 'dabbawala', 'mess service', 'home mess'], ['टिफिन', 'डबा सर्व्हिस', 'डब्बा सर्विस', 'डबेवाला', 'डब्बेवाला', 'जेवणाचे डबे', 'ऑफिसचे डबे', 'डब्बे', 'डबे', 'मेस']),
  },

  // Street food and tea stalls
  {
    kind: 'restaurant',
    test: (c) =>
      any2(c, ['tea stall', 'chai', 'chaiwala', 'chay', 'tapri', 'tapari', 'coffee', 'samosa', 'kachori', 'pani puri', 'panipuri', 'golgappa', 'pav bhaji', 'bhel', 'momo', 'sandwich', 'burger', 'pizza', 'dosa', 'idli', 'fast food', 'food stall', 'food truck', 'snack centre', 'snack center'],
        ['चाय', 'चहा', 'टपरी', 'कॉफी', 'समोसा', 'कचोरी', 'पाणीपुरी', 'पानी पूरी', 'गोलगप्पे', 'पावभाजी', 'पाव भाजी', 'भेळ', 'मोमो', 'सँडविच', 'सैंडविच', 'बर्गर', 'पिज्जा', 'पिझ्झा', 'डोसा', 'इडली', 'फूड स्टॉल', 'फूड ट्रक']) &&
      !any2(c, ['powder', 'patti', 'leaf', 'leaves', 'packing', 'manufactur', 'factory', 'plant'], ['पत्ती', 'पावडर', 'पैकिंग', 'फैक्ट्री', 'कारखाना']),
  },

  // Cloth, garment, saree SHOPS are retail; stitching is tailoring
  {
    kind: 'retail',
    test: (c) =>
      any2(c, ['garment', 'garments', 'cloth', 'clothes', 'readymade', 'ready made', 'saree', 'sari', 'kapde', 'kapda', 'kapade', 'fashion', 'textile'], ['कपड़े', 'कपडे', 'कपड्य', 'कपड़ा', 'कपडा', 'रेडीमेड', 'साड़ी', 'साडी', 'फॅशन', 'फैशन']) &&
      shopish(c) &&
      !any2(c, ['tailor', 'tailer', 'silai', 'shivan', 'stitch', 'boutique', 'darzi', 'darji', 'manufactur', 'factory', 'unit', 'weav'], ['सिल', 'शिल', 'शिवण', 'दर्जी', 'टेलर', 'बुटीक', 'कारखाना', 'फैक्ट्री', 'बुनाई', 'विणकाम']),
  },

  // Vegetable and fruit sellers
  {
    kind: 'retail',
    test: (c) =>
      any2(c, ['sabji', 'sabzi', 'subzi', 'sabjee', 'vegetable', 'vegetables', 'bhajipala', 'bhaji', 'fruit', 'fruits', 'phal'], ['सब्जी', 'सब्ज़ी', 'भाजीपाला', 'भाजी', 'फळे', 'फल', 'फळ']) &&
      (shopish(c) || /विक्रे|विक्री|विकणे|विकत/.test(c.t) || any2(c, ['vendor', 'seller', 'wala', 'walla', 'thela', 'cart', 'selling', 'vikri', 'gadi', 'gaadi'], ['विक्रेता', 'वाला', 'वाले', 'ठेला', 'विक्री', 'विकणे', 'विक्रेते', 'गाडी', 'गाड़ी', 'गाडा', 'हातगाडी'])) &&
      !any2(c, ['farm', 'kheti', 'sheti', 'processing', 'juice', 'pickle', 'achar', 'chips'], ['खेती', 'शेती', 'प्रोसेसिंग', 'रस', 'अचार', 'लोणचे']),
  },

  // Wood, clay, jute and craft making
  {
    kind: 'manufacturing',
    test: (c) =>
      any2(c, ['carpenter', 'carpentry', 'woodwork', 'wood work', 'saw mill', 'sawmill', 'pottery', 'potter', 'kumhar', 'jute', 'paper bag', 'bag making', 'handicraft', 'bamboo', 'ceramic', 'rope making', 'broom', 'jhadu', 'dona patravali', 'pattal', 'doormat', 'mat making'],
        ['सुतार', 'सुतारकाम', 'बढ़ई', 'बढई', 'कारपेंटर', 'लकड़ी', 'लाकूड', 'सॉ मिल', 'कुम्हार', 'कुंभार', 'कुंभारकाम', 'मिट्टी के बर्तन', 'मातीची भांडी', 'जूट', 'जुट', 'पेपर बैग', 'बांस', 'बांबू', 'हस्तकला', 'झाड़ू', 'झाडू', 'पत्रावळ', 'पत्तल', 'दोना']),
  },
];

function phraseKind(rawLower: string, normalizedRoman: string): BusinessKindId | null {
  const ctx: PhraseCtx = { t: devNorm(rawLower), n: normalizedRoman };
  for (const rule of PHRASE_RULES) {
    if (rule.test(ctx)) return rule.kind;
  }
  return null;
}

/** Recognise the business from what the user said (any of en / hi / mr, Roman-script Hinglish too). */
export function detectBusinessKind(rawText: string, sector?: MsmeSector): BusinessKindId {
  const t = devNorm((rawText || '').toLowerCase());
  if (!t.trim()) return sector === 'Agri & Food Processing' ? 'food' : 'unknown';
  const n = romanNormalize(t);
  const any = (dev: string[], rom: string[]) => has(t, dev) || hasRoman(n, rom);

  // Ayurvedic / herbal / cosmetics before general pharma (they need AYUSH or cosmetics licences, not Schedule M).
  if (any(AYUSH_DEV, AYUSH_ROM)) {
    if (any(CLINIC_DEV, CLINIC_ROM)) return 'clinic';
    return 'ayushCosmetics';
  }

  // Specific phrases first (ice cream parlour, computer training institute, pathology lab, mushroom ...).
  const phrase = phraseKind(t, n);
  if (phrase) return phrase;

  if (has(t, PHARMA_WORDS) || hasRoman(n, makeRoman('pharma', 'pharmaceutical', 'medicine', 'medicines', 'drug', 'drugs', 'dawai', 'dawa', 'davai', 'chemist', 'medical', 'tablets', 'capsules', 'syrup', 'ointment', 'injection', 'dava', 'davaai', 'dvai'))) {
    if (has(t, MANUFACTURE_WORDS) || hasRoman(n, makeRoman('manufactur', 'factory', 'plant', 'tablet', 'capsule', 'syrup', 'formulation', 'production', 'banana', 'banane', 'banvayche', 'banvaycha', 'karkhana'))) return 'pharmaManufacturing';
    if (has(t, WHOLESALE_WORDS) || hasRoman(n, makeRoman('wholesale', 'distribut', 'stockist', 'cfa', 'thok', 'vitarak', 'ghaul'))) return 'pharmaWholesale';
    if (has(t, PHARMA_RETAIL_WORDS) || hasRoman(n, makeRoman('medical store', 'medical shop', 'pharmacy', 'chemist', 'retail pharmacy', 'dawai ki dukan', 'davai ki dukan', 'dawaai ki dukan', 'dawai dukan', 'davai dukan', 'medical ki dukan', 'dava ki dukan', 'aushadh dukan'))) return 'pharmaRetail';
    return 'pharmaUnsure';
  }

  if (any(CLINIC_DEV, CLINIC_ROM)) return 'clinic';
  if (any(CLOUD_DEV, CLOUD_ROM)) return 'cloudKitchen';
  if (any(HOMESTAY_DEV, HOMESTAY_ROM)) return 'homestay';
  if (any(RESTAURANT_DEV, RESTAURANT_ROM)) return 'restaurant';
  if (any(SALON_DEV, SALON_ROM)) return 'salon';
  if (any(GYM_DEV, GYM_ROM)) return 'gym';
  if (any(JEWEL_DEV, JEWEL_ROM)) return 'jewellery';
  if (any(HANDLOOM_DEV, HANDLOOM_ROM)) return 'handloom';

  // "kapde ki dukan" (cloth SHOP) is a retail shop, not tailoring.
  const clothShop =
    (has(t, ['कपड़े', 'कपडे', 'कपड़ा']) || hasRoman(n, makeRoman('kapde', 'kapda', 'kapade', 'cloth'))) &&
    (has(t, RETAIL_DEV) || hasRoman(n, RETAIL_ROM)) &&
    !has(t, ['सिल', 'शिल', 'शिवण', 'दर्जी', 'टेलर', 'बुटीक']) &&
    !hasRoman(n, makeRoman('tailor', 'silai', 'shivan', 'darzi', 'boutique', 'stitch'));
  if (!clothShop && any(TAILOR_DEV, TAILOR_ROM)) return 'tailoring';

  if (any(COACHING_DEV, COACHING_ROM) && !any(ONLINE_DEV, makeRoman('online selling', 'online store', 'online shop'))) return 'coaching';
  if (any(IT_DEV, IT_ROM)) return 'itServices';

  // Animal-side businesses before generic food/retail ("poultry feed" is feed, "dairy" may be farm or processing).
  if (any(CATTLEFEED_DEV, CATTLEFEED_ROM)) return 'cattleFeed';
  if (any(ORGANIC_DEV, ORGANIC_ROM)) return 'organic';
  // R6-17: "dairy farm, selling milk and paneer" is a dairy (the dairy card already carries the FSSAI line for processing); sweets and mawa stay food.
  const sweetish = any(['मावा', 'खवा', 'श्रीखंड', 'मिठाई', 'आइसक्रीम', 'आईस्क्रीम'], makeRoman('sweets', 'mithai', 'mava', 'khoa', 'shrikhand', 'ice cream', 'icecream'));
  if (any(DAIRY_PROCESSING_DEV, DAIRY_PROCESSING_ROM) && (sweetish || !any(DAIRY_DEV, DAIRY_ROM))) return 'food';
  if (any(ANIMAL_DEV, ANIMAL_ROM)) return 'animalFarm';
  if (any(DAIRY_DEV, DAIRY_ROM)) return 'dairy';

  if (any(ONLINE_DEV, ONLINE_ROM)) return 'onlineSelling';
  if (any(SOLAR_DEV, SOLAR_ROM)) return 'solar';
  if (any(BRICK_DEV, BRICK_ROM)) return 'brickKiln';
  if (any(PRINT_DEV, PRINT_ROM)) return 'printing';
  if (any(REPAIR_DEV, REPAIR_ROM)) return 'repairShop';
  if (any(LOCAL_SERVICE_DEV, LOCAL_SERVICE_ROM)) return 'localService';
  if (any(TRANSPORT_DEV, TRANSPORT_ROM)) return 'transport';
  if (any(FOOD_DEV, FOOD_ROM)) return 'food';
  if (any(RETAIL_DEV, RETAIL_ROM)) return 'retail';
  if (any(MANUF_DEV, MANUF_ROM)) return 'manufacturing';

  // Fall back on the sector the parser found only where it is reliable.
  if (sector === 'Agri & Food Processing') return 'food';
  return 'unknown';
}

/**
 * When the business is not recognised we show the basics AND ask "which is closest?".
 * Each choice is a kind with a plain label; tapping one re-runs the licence card for that kind.
 */
export const CLOSEST_CHOICES: BusinessKindId[] = [
  'retail',
  'manufacturing',
  'food',
  'restaurant',
  'tailoring',
  'salon',
  'clinic',
  'coaching',
  'dairy',
  'cropFarm',
  'animalFarm',
  'repairShop',
  'localService',
  'itServices',
  'transport',
];

/** A short clean name for the roadmap header (never the user's whole sentence). */
export function cleanBusinessName(rawText: string, kind: BusinessKindId, language: string): string {
  if (kind !== 'unknown') return pickLang3(BUSINESS_KINDS[kind].label, language);
  const t = (rawText || '').replace(/\s+/g, ' ').trim();
  // A filler answer ("kuch bhi", "anything", "don't know") is not a business name: show a neutral title.
  if (!t || t.length < 3 || /^(kuch\s*bhi|kuchh\s*bhi|koi\s*bhi|anything|any|whatever|nothing|business|dont\s*know|don'?t\s*know|not\s*sure|idk|pata\s*nahi|कुछ\s*भी|कोई\s*भी|काहीही|कुछ\s*नहीं|पता\s*नहीं)$/i.test(t)) {
    return pickLang3({ en: 'Your business idea', hi: 'आपका व्यवसाय विचार', mr: 'तुमची व्यवसाय कल्पना' }, language);
  }
  if (t.length <= 28) return t;
  const cut = t.slice(0, 28);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 10 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

export function getBusinessKind(id: BusinessKindId): BusinessKind {
  return BUSINESS_KINDS[id];
}

export function pickLang3(text: Lang3, language: string): string {
  return language === 'hi' ? text.hi : language === 'mr' ? text.mr : text.en;
}
