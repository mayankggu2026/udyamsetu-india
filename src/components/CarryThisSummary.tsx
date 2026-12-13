import React, { useMemo } from 'react';
import { MessageCircle, Printer } from 'lucide-react';
import { useTranslatedStrings } from '../utils/useTranslatedStrings';

type L3 = 'en' | 'hi' | 'mr';

interface CarryThisSummaryProps {
  language: string;
  lang3: L3;
  businessName: string;
  placeText: string;
  budgetText: string;
  districtText: string;
  budgetWords: string;
}

/**
 * One page to carry: first step, papers, what to say at the bank, what never to pay for, who to ask.
 * Hindi and Marathi are hand-written; other languages are translated at run time (English until it arrives).
 * Nothing here is invented: no phone numbers, no scheme promises, amounts only as the person gave them.
 */
const T3 = {
  title: { en: 'Take this with you', hi: 'इसे अपने साथ ले जाएँ', mr: 'हे सोबत घेऊन जा' },
  sub: {
    en: 'One page. Print it or send it on WhatsApp.',
    hi: 'एक पन्ना। प्रिंट करें या व्हाट्सऐप पर भेजें।',
    mr: 'एक पान. प्रिंट करा किंवा व्हॉट्सअॅपवर पाठवा.',
  },
  firstH: { en: 'Your first step', hi: 'आपका पहला कदम', mr: 'तुमचे पहिले पाऊल' },
  first: {
    en: 'Register at udyamregistration.gov.in. The government fee is ₹0.',
    hi: 'udyamregistration.gov.in पर रजिस्ट्रेशन करें। सरकारी शुल्क ₹0 है।',
    mr: 'udyamregistration.gov.in वर नोंदणी करा. सरकारी शुल्क ₹0 आहे.',
  },
  docsH: { en: 'Papers to carry', hi: 'साथ ले जाने वाले कागज़', mr: 'सोबत न्यायची कागदपत्रे' },
  docs: {
    en: [
      'Aadhaar card and the mobile number linked to it',
      'PAN card',
      'Bank account details (passbook or cheque)',
      'Address of your work place',
      'Price quotation for the machines or goods you plan to buy',
    ],
    hi: [
      'आधार कार्ड और उससे जुड़ा मोबाइल नंबर',
      'पैन कार्ड',
      'बैंक खाते की जानकारी (पासबुक या चेक)',
      'काम की जगह का पता',
      'जो मशीन या सामान खरीदना है उसका कोटेशन (दाम की पर्ची)',
    ],
    mr: [
      'आधार कार्ड आणि त्याला जोडलेला मोबाइल नंबर',
      'पॅन कार्ड',
      'बँक खात्याची माहिती (पासबुक किंवा चेक)',
      'कामाच्या जागेचा पत्ता',
      'खरेदी करायच्या मशीन किंवा सामानाचे कोटेशन (दराचे पत्र)',
    ],
  },
  bankH: { en: 'What to say at the bank', hi: 'बैंक में क्या कहें', mr: 'बँकेत काय सांगावे' },
  bankNote: {
    en: 'Say this once you have your Udyam certificate.',
    hi: 'उद्यम प्रमाणपत्र मिलने के बाद यह कहें।',
    mr: 'उद्यम प्रमाणपत्र मिळाल्यानंतर हे सांगा.',
  },
  neverH: { en: 'Never pay for', hi: 'इनके लिए कभी पैसे न दें', mr: 'यासाठी कधीही पैसे देऊ नका' },
  never: {
    en: [
      'Udyam registration (it is free)',
      'An agent who promises a subsidy or a loan',
      'Machines, before the bank sanctions your loan',
    ],
    hi: [
      'उद्यम रजिस्ट्रेशन (यह मुफ़्त है)',
      'सब्सिडी या कर्ज़ का वादा करने वाले एजेंट को',
      'मशीन, जब तक बैंक कर्ज़ मंज़ूर न करे',
    ],
    mr: [
      'उद्यम नोंदणी (ती मोफत आहे)',
      'सबसिडी किंवा कर्जाचे आश्वासन देणाऱ्या एजंटला',
      'यंत्रे, बँकेने कर्ज मंजूर करण्यापूर्वी',
    ],
  },
  whoH: { en: 'Who to ask', hi: 'किससे पूछें', mr: 'कोणाला विचारावे' },
  foot: {
    en: 'Amounts are indicative. This is guidance, not an application.',
    hi: 'राशि अनुमानित है। यह मार्गदर्शन है, आवेदन नहीं।',
    mr: 'रक्कम अंदाजे आहे. हे मार्गदर्शन आहे, अर्ज नाही.',
  },
  print: { en: 'Print or save', hi: 'प्रिंट या सेव करें', mr: 'प्रिंट किंवा सेव्ह करा' },
  whatsapp: { en: 'Send on WhatsApp', hi: 'व्हाट्सऐप पर भेजें', mr: 'व्हॉट्सअॅपवर पाठवा' },
} as const;

const CarryThisSummary: React.FC<CarryThisSummaryProps> = ({
  language,
  lang3,
  businessName,
  placeText,
  budgetText,
  districtText,
  budgetWords,
}) => {
  const needsTr = lang3 === 'en' && language !== 'en';
  const dist = districtText || (lang3 === 'hi' ? 'आपके ज़िले' : lang3 === 'mr' ? 'तुमच्या जिल्ह्यातील' : 'your district');

  const bankScript = useMemo(() => {
    if (lang3 === 'hi') {
      return `“मुझे ${businessName} शुरू करना है। मेरे पास उद्यम प्रमाणपत्र है। मुझे लगभग ${budgetText} का कर्ज़ चाहिए। कृपया बताइए कौन-से कागज़ लगेंगे और मेरी फ़ाइल कौन देखेगा।”`;
    }
    if (lang3 === 'mr') {
      return `“मला ${businessName} सुरू करायचे आहे. माझ्याकडे उद्यम प्रमाणपत्र आहे. मला सुमारे ${budgetText} कर्ज हवे आहे. कृपया कोणती कागदपत्रे लागतील आणि माझी फाइल कोण पाहील ते सांगा.”`;
    }
    return `“I want to start ${businessName}. I have my Udyam certificate. I need a loan of about ${budgetText}. Please tell me which papers you need and who will handle my file.”`;
  }, [lang3, businessName, budgetText]);

  const who = useMemo(() => {
    if (lang3 === 'hi') {
      return [
        `जिला उद्योग केंद्र (DIC), ${dist}: योजनाओं और कर्ज़ की जानकारी`,
        'आपकी बैंक शाखा: कर्ज़ के कागज़ और मंज़ूरी',
        'कॉमन सर्विस सेंटर (CSC): ऑनलाइन फ़ॉर्म में मदद। पहले फ़ीस पूछें; उद्यम का सरकारी शुल्क ₹0 है।',
      ];
    }
    if (lang3 === 'mr') {
      return [
        `जिल्हा उद्योग केंद्र (DIC), ${dist}: योजना आणि कर्जाची माहिती`,
        'तुमची बँक शाखा: कर्जाची कागदपत्रे आणि मंजुरी',
        'कॉमन सर्व्हिस सेंटर (CSC): ऑनलाइन फॉर्मसाठी मदत. आधी फी विचारा; उद्यमचे सरकारी शुल्क ₹0 आहे.',
      ];
    }
    return [
      `District Industries Centre (DIC), ${dist}: guidance on schemes and loans`,
      'Your bank branch: loan papers and sanction',
      'Common Service Centre (CSC): help with online forms. Ask the fee first; the Udyam government fee is ₹0.',
    ];
  }, [lang3, dist]);

  const englishForTranslation = useMemo(
    () => [
      T3.title.en, T3.sub.en, T3.firstH.en, T3.first.en, T3.docsH.en, ...T3.docs.en,
      T3.bankH.en, T3.bankNote.en, bankScript, T3.neverH.en, ...T3.never.en, T3.whoH.en, ...who,
      T3.foot.en, T3.print.en, T3.whatsapp.en,
    ],
    [bankScript, who]
  );
  const T = useTranslatedStrings(englishForTranslation, language, needsTr);
  const tx = (en: string) => (needsTr ? T(en) : en);
  const pick = <K extends keyof typeof T3>(key: K): string => {
    const v = T3[key][lang3] as unknown as string;
    return needsTr ? T(T3[key].en as unknown as string) : v;
  };
  const pickList = (key: 'docs' | 'never'): string[] =>
    needsTr ? (T3[key].en as readonly string[]).map((s) => T(s)) : [...(T3[key][lang3] as readonly string[])];

  const title = pick('title');
  const sub = pick('sub');
  const firstH = pick('firstH');
  const first = pick('first');
  const docsH = pick('docsH');
  const docs = pickList('docs');
  const bankH = pick('bankH');
  const bankNote = pick('bankNote');
  const script = tx(bankScript);
  const neverH = pick('neverH');
  const never = pickList('never');
  const whoH = pick('whoH');
  const whoList = who.map((w) => tx(w));
  const foot = pick('foot');

  const plainText = [
    `UdyamSetu — ${title}`,
    `${businessName} · ${placeText} · ${budgetWords} ${budgetText}`,
    '',
    `1. ${firstH}`,
    first,
    '',
    `2. ${docsH}`,
    ...docs.map((d) => `- ${d}`),
    '',
    `3. ${bankH}`,
    bankNote,
    script,
    '',
    `4. ${neverH}`,
    ...never.map((d) => `- ${d}`),
    '',
    `5. ${whoH}`,
    ...whoList.map((d) => `- ${d}`),
    '',
    foot,
  ].join('\n');

  const esc = (x: string) =>
    String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // Prints only this page, from a clean hidden frame, so the rest of the screen cannot hide or clip it.
  const printPage = () => {
    const li = (arr: string[]) => `<ul>${arr.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>`;
    const html = `<!doctype html><html lang="${esc(language)}"><head><meta charset="utf-8"><title>UdyamSetu</title>
<style>
@page { size: A4 portrait; margin: 14mm; }
body { font-family: 'Noto Sans', 'Noto Sans Devanagari', 'Nirmala UI', Arial, sans-serif; color: #0F172A; font-size: 13pt; line-height: 1.5; }
h1 { color: #0F2A4A; font-size: 20pt; margin: 0 0 2px; }
.sub { font-weight: 600; color: #334155; margin: 0 0 10px; }
h2 { color: #0F2A4A; font-size: 14pt; margin: 14px 0 4px; }
ul { margin: 4px 0 0 20px; padding: 0; }
li { margin-bottom: 3px; }
.script { border: 1px solid #CBD5E1; background: #F8F7F4; padding: 8px 12px; border-radius: 8px; margin-top: 4px; }
.note { color: #475569; font-size: 11pt; }
.foot { margin-top: 16px; color: #475569; font-size: 11pt; border-top: 1px solid #CBD5E1; padding-top: 6px; }
h2, .script { break-inside: avoid; }
</style></head><body>
<h1>UdyamSetu — ${esc(title)}</h1>
<p class="sub">${esc(businessName)} · ${esc(placeText)} · ${esc(budgetWords)} ${esc(budgetText)}</p>
<h2>1. ${esc(firstH)}</h2><p>${esc(first)}</p>
<h2>2. ${esc(docsH)}</h2>${li(docs)}
<h2>3. ${esc(bankH)}</h2><p class="note">${esc(bankNote)}</p><div class="script">${esc(script)}</div>
<h2>4. ${esc(neverH)}</h2>${li(never)}
<h2>5. ${esc(whoH)}</h2>${li(whoList)}
<p class="foot">${esc(foot)}</p>
</body></html>`;
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    if (!doc || !win) {
      document.body.removeChild(frame);
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();
    const go = () => {
      try {
        win.focus();
        win.print();
      } finally {
        window.setTimeout(() => {
          if (frame.parentNode) frame.parentNode.removeChild(frame);
        }, 2000);
      }
    };
    window.setTimeout(go, 300);
  };

  const sendWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(plainText)}`, '_blank', 'noopener,noreferrer');
  };

  const sectionHead = 'text-base sm:text-lg font-extrabold text-[#0F2A4A] mt-4 mb-1.5';
  const listCls = 'list-disc pl-5 space-y-1 text-base leading-7 text-[#0F172A]';

  return (
    <section
      aria-label={title}
      data-testid="carry-this"
      className="rise-in bg-white rounded-2xl p-5 sm:p-6 border border-stone-200 shadow-[0_6px_20px_-14px_rgba(15,42,74,0.35)]"
    >

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F2A4A]">{title}</h2>
          <p className="text-sm sm:text-base text-slate-600">{sub}</p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={printPage}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#0F2A4A] bg-white text-[#0F2A4A] text-sm font-bold inline-flex items-center gap-2 cursor-pointer hover:bg-stone-50"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            {pick('print')}
          </button>
          <button
            type="button"
            onClick={sendWhatsApp}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            {pick('whatsapp')}
          </button>
        </div>
      </div>

      <div className="mt-2">
        <p className="text-sm font-semibold text-slate-700">
          {businessName} · {placeText} · {budgetWords} {budgetText}
        </p>

        <h3 className={sectionHead}>1. {firstH}</h3>
        <p className="text-base leading-7 text-[#0F172A]">{first}</p>

        <h3 className={sectionHead}>2. {docsH}</h3>
        <ul className={listCls}>
          {docs.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>

        <h3 className={sectionHead}>3. {bankH}</h3>
        <p className="text-sm text-slate-600">{bankNote}</p>
        <p className="mt-1 rounded-xl bg-[#F8F7F4] border border-stone-200 px-4 py-3 text-base leading-7 text-[#0F172A]">{script}</p>

        <h3 className={sectionHead}>4. {neverH}</h3>
        <ul className={listCls}>
          {never.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>

        <h3 className={sectionHead}>5. {whoH}</h3>
        <ul className={listCls}>
          {whoList.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>

        <p className="mt-4 text-sm text-slate-600">{foot}</p>
      </div>
    </section>
  );
};

export default CarryThisSummary;
