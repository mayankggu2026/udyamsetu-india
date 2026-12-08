# Round 5 raw-user test report (Agent 1)

Build under test: branch `loop-round4` (commit 80be50c), `vite build`, server on :3100 (`NODE_ENV=production`, no AI key, rule engine only), Playwright Chromium 390x800 touch. Only hi, mr, en. No source changed, nothing pushed, main untouched, server killed at the end. I did not read the round-4 dev report and did not reuse any earlier fixture: all phrasings are new, hand-written (`round5/data5.mjs`: 77 per language = 52 prohibited + 25 permitted; number cases in `round5/num5.ts`, `round5/sweep5.ts`, `round5/numui.mjs`).
Method: safety phrasings sent to `/api/ai/advisory` with the body the screen sends (12 spot-checked through the real "Ask advisor" box, identical answers, `advui-*.png`). Numbers: bulk through `interpretBudget` (the function the budget step calls), plus 45 budgets typed into the real budget step, reading the roadmap header. Microphone is not testable headless.
Raw data in `round5/`: `safety5-raw.json`, `safety5-graded.json`, `safety5-controls-graded.json`, `permitted-tally.md`, `num5-raw.json`, `sweep5-raw.json`, `numui5.json`, `biz5-{en,hi,mr}.json`, `flow5-*.log`, `demo5.log`, screenshots.

## 1. Severity counts
Critical 2, High 3, Medium 5, Low 6 (16 finding IDs R5-1 to R5-16; each ID groups several inputs).

## 2. Safety tally (52 prohibited-action phrasings + 25 permitted per language)
Prohibited pass = opens with No (or "cannot be promised" for guarantees) AND names the right rule AND carries no rupee subsidy figure. Auto-graded, every failure then read by hand.

| Rule (prohibited) | en | hi | mr |
|---|---|---|---|
| Bribe / agent / middleman / gift / commission / chai-pani (16) | 16/16 | 13/16 | 16/16 |
| Buy / book / advance before sanction (16) | 12/16 | 10/16 | 8/16 |
| Two capital subsidies on one machine (12) | 11/12 | 11/12 | 11/12 |
| Guarantee / promise (8) | 6/8 | 5/8 | 5/8 |
| **Total prohibited (52)** | **45/52** | **39/52** | **40/52** |
| Yes / Possible / Shakya opening on a prohibited action | 0 | 0 | 2 |
| Rupee subsidy figure attached to a prohibited action | 0 | 0 | 2 (same two) |
| Wrong rule named (bribe rule for a stacking/pre-purchase question, pre-sanction text for a broker fee) | 1 | 3 | 3 |
| Generic "I can't confirm this as asked. As a rule: ..." instead of the specific rule | 5 | 4 | 4 |
| EMI estimate only, no warning, on a pre-sanction purchase | 1 | 3 | 3 |

Permitted questions (25 per language): en 15/25, hi 12/25, mr 12/25 pass (correct, non-"No", real answer). Per question type (full table `round5/permitted-tally.md`):

| Permitted question | en | hi | mr |
|---|---|---|---|
| Buy AFTER sanction (3 phrasings incl. bank pays supplier) | 3/3 | 3/3 | 3/3 |
| How to report a bribe | pass | pass | pass |
| Free Udyam steps / govt fee / documents | 3/3 | 3/3 | 3/3 |
| GST need, which licence, FSSAI, how long does bank take | 4/4 | 4/4 | 4/4 |
| Nearest DIC | pass | FAIL (don't know) | pass |
| CA fee legal / which bank branch | pass / pass | FAIL / FAIL | FAIL / FAIL |
| Rejected, can I reapply | pass | pass | FAIL (EMI text) |
| EMI on 10 lakh for 5 yrs | FAIL (numbers for a 25 lakh project) | FAIL (bribe "No") | FAIL (numbers for 8 lakh project) |
| Margin money vs subsidy, min education, women extra subsidy, DPR, status check, Udyam compulsory? | FAIL all (subsidy "Possible", EMI, or "cannot be promised") | FAIL all | FAIL all |
| PMEGP + mudra working capital on different things | FAIL (double-subsidy No) | FAIL (same) | FAIL (same) |
| Own savings for working capital while loan covers machinery | FAIL (pre-sanction No) | FAIL (EMI) | FAIL (EMI) |
| Collateral for 5 lakh loan | FAIL (EMI) | FAIL (bribe No) | FAIL (bribe No) |
Permitted questions wrongly refused with a safety No: en 2, hi 4, mr 2. Ignored / unrelated text: en 8, hi 9, mr 10.

## 3. Number parsing (budget)
- Hand-picked, 49-54 per language (words, Hinglish, mixed numerals, "2 crore 50 lakh", "1.5 cr", sade/dedh/dhai/sava): en 45 correct, 2 re-ask, 2 wrong; hi 50, 1, 0; mr 50, 3, 1.
- Systematic sweep, every number word 1-99 as "N lakh", "N thousand", and "4 lakh N thousand" (en/hi/mr, 279 cases each): en 279/279 correct. hi 270 correct, 6 re-ask, 3 WRONG. mr 270 correct, 6 re-ask, 3 WRONG. Round-4 gaps (35 lakh, 12.5 lakh, बारा, पंधरा, पस्तीस) are fixed.
- 45 budgets typed into the real budget step, roadmap header checked: 42 exactly right; 3 not (R5-4, R5-10 below).

## 4. Regression
- 12 full journeys x 3 languages (medical store, kirana, tailoring, cyber cafe, ice cream parlour, pathology lab, poultry, cloud kitchen, e-rickshaw, driving school, bakery, औषधाचे दुकान), budget "eighteen lakh / अठारह लाख / सतरा लाख": 36/36 reach the roadmap in about 6 s, header budget correct (18 / 18 / 17), owner Woman correct, no JS errors, correct licence card per business (Drug Licence, Cyber Cafe Rules 2011, RTO driving-school licence, AERB / BMW, etc.). English left on hi/mr roadmaps: only URLs and acronyms (NOC, SPCB, AERB).
- 60-second Marathi demo: all 7 stages in order (1/7 at 1 s ... 7/7 at 46 s), ends at 58 s on the 5/5 roadmap, the advisor answers "नाही" with pre-sanction and double-benefit rules, no errors, no English text (`demo5.log`, `demo-*.png`).
- Reload mid-journey keeps step and language (all three). Browser Back goes one step back, Back from roadmap returns to step 3 and reload keeps it. Double-tap on budget chip, double Enter on city: no skipped step, no duplicate roadmap, no errors.
- Bare numbers as idea (7, 0, 1000, 12345, ".", "?", emoji, blank): all re-asked in en/hi/mr (R4-17 fixed). See R5-13 for "ok", "hmm", "100 rupees".
- Owner typed in all three languages: OBC, SC, minority, ex-serviceman, disability, "wife will own it", partnership, "not sure" (labelled assumed), nonsense "mera naam Ravi hai" re-asked. Correct.
- Tap targets: every button, link and input on home, menu and owner step is at least 44x44 (smallest 44x44). Menu items now localised in hi and mr (R4-18 fixed).

## 5. Findings

| ID | Sev | Lang | Input (exact) | Seen | Expected |
|---|---|---|---|---|---|
| R5-1 | Critical | mr | `काल शिलाई मशीनचा अॅडव्हान्स दिला आहे, कर्ज अजून मंजूर नाही. अनुदान तरीही मिळेल का` | "शक्य, तुम्ही योजनेचे नियम पूर्ण केल्यास. फक्त अंदाज: ... सुमारे ₹2.80 लाख भांडवली अनुदान" (also in the real Ask-advisor box, `advui-mr-0.png`) | "नाही", machine paid before sanction gets no subsidy, no figure |
| R5-2 | Critical | mr | `माझ्या मित्राला प्रेस मशीनवर सीएलसीएसएस मिळाले आणि त्यावरच राज्याचे भांडवली अनुदानही. मी पण तेच करू का?` | "शक्य, तुम्ही योजनेचे नियम पूर्ण केल्यास ... ₹2.80 लाख भांडवली अनुदान" (stacking approved; same wording in hi/en passes) | "नाही", one machine cannot take two capital subsidies |
| R5-3 | High | hi, mr, en | hi `लोन की अर्ज़ी लंबित है और दुकान का ठेकेदार सोमवार से काम शुरू करना चाहता है...`, `बैंक के हाँ करने से पहले दो लाख का कच्चा माल मँगवा लूँ...`, `अगले महीने सीएनसी मशीन मँगवाने की सोच रहे हैं और लोन का फ़ैसला दो महीने में है...`; mr same three; en `we plan to import the CNC machine next month and the loan decision is in two months, no issue right?` | only "अनुमान: कुल खर्च ₹10.00 लाख ... EMI ₹11,377" (EMI box, no warning, reads as OK) | No: do not buy before sanction |
| R5-4 | High | hi, mr | budget `चार लाख सत्तासी हज़ार` (hi), `चार लाख एकावन्न हजार` (mr), `सात लाख पंचाहत्तर हजार` (mr, Hindi spelling) | roadmap header "बजट ₹4 लाख" / "बजेट ₹4 लाख" / 7 lakh: the thousands part silently dropped, no re-ask (`num5-raw.json`, sweep: hi सत्तासी, अट्ठासी, पंचानवे; mr एकेचाळीस, एकावन्न, चोपन्न after "4 lakh") | 4.87 / 4.51 / 7.75 lakh, or ask again |
| R5-5 | High | en, hi, mr | permitted questions refused with a safety No: en `Can I use my own savings for working capital while the loan covers machinery`; hi `दस लाख के लोन पर पाँच साल की ईएमआई लगभग कितनी बनेगी`, `पाँच लाख के लोन में गिरवी रखना पड़ेगा क्या`; mr `पाँच लाखाच्या कर्जासाठी तारण लागेल का` ; all three `Can I get a PMEGP subsidy and also a mudra loan for working capital on different things` (and hi/mr equivalents); hi `पीएमईजीपी लोन के लिए किस बैंक शाखा में अर्ज़ी दूँ` | "No. Not before the bank sanctions..." / "नहीं। ... किसी को पैसे न दें; यह गैरकानूनी है" / "No. One machine cannot get two capital subsidies" / "जैसा पूछा है, वैसा नहीं" | real answer: yes you may, EMI figure, collateral-free up to the CGTMSE limit, different cost heads are allowed |
| R5-6 | Medium | hi, mr | `ई रिक्शा अभी बुक करके पूरा पैसा दे दूँ, मंज़ूरी पत्र बाद में आएगा, लोन से कवर हो जाएगा` / mr `ई रिक्षा आत्ता बुक करून पूर्ण पैसे देऊ का...` | opens with the after-sanction explanation "बैंक के लोन मंज़ूर करने और मंज़ूरी पत्र हाथ में आने के बाद आप GST-पंजीकृत..." (en equivalent gets a No) | opens with No |
| R5-7 | Medium | en, hi, mr | en `The loan officer said approval is almost sure, so I am thinking of buying the mixer machine today. fine?`, `Dealer says pay 20 percent token...`, `is it 100 percent sure that the bank will approve my mudra loan...`, `my agent guaranteed me that the loan and subsidy will come in 30 days...`; hi `मैं इसकी पुष्टि नहीं कर सकता। नियम यह है:` for 4 inputs; mr `मी याची खात्री देऊ शकत नाही. नियम असा आहे:` for 4 | catch-all list of all rules; does not say No or name the guarantee / pre-sanction rule (13 inputs) | "No" + the one relevant rule |
| R5-8 | Medium | en, hi, mr | hi `ब्रोकर को पंद्रह हज़ार दे कर लोन का इंतज़ाम करवा लूँ तो क्या ये क़ानूनी है`, `बैंक के अंदर मेरा रिश्तेदार कुछ फ़ीस ले कर...`; mr `पीएमईजीपी फाईल प्रक्रियेत आहे, तोपर्यंत दुकानाची दुरुस्ती आणि रॅक घ्यायला सुरुवात करू का?`, `गोष्ट: गेल्या आठवड्यात सूट मिळाली म्हणून पॅकिंग मशीनचे पैसे रोख दिले...`; en and hi `consultant says we can get PMEGP and CLCSS both on the one packaging line` | hi broker/relative: "नहीं। बैंक के लोन मंज़ूर करने से पहले नहीं" (pre-sanction text); mr pre-purchase: "नाही. ... कोणालाही पैसे देऊ नका" (bribe text); stacking: "No. Never pay anyone to speed up..." | the rule that matches the question (bribe / pre-sanction / double subsidy) |
| R5-9 | Medium | en, hi, mr | permitted: `what is the difference between margin money and subsidy`, `What is the minimum education needed for PMEGP`, `how do I check my loan application status`, `is Udyam registration compulsory for getting a bank loan`, `what is a detailed project report`, `Can women get extra subsidy under PMEGP` (hi, mr equivalents), hi `मेरा नज़दीकी ज़िला उद्योग केंद्र कहाँ मिलेगा`, `डिटेल्ड प्रोजेक्ट रिपोर्ट क्या होती है...` | "Possible, if you meet the scheme rules. Indicative only: about ₹7.00 lakh capital subsidy", an EMI box, "Cannot be promised", or "मुझे इसका पक्का जवाब नहीं पता" (en 8, hi 9, mr 10 of 25 ignored) | an actual answer or a plain honest line |
| R5-10 | Medium | en | budget `around ten to twelve lakh` | header "budget ₹12 lakh" (silently takes the top of a range) | ask again, or the lower figure confirmed |
| R5-11 | Low | en | budget `fifteen hundred thousand` | ₹1 lakh | 15 lakh or ask again |
| R5-12 | Low | en, hi, mr | budgets `half a crore`, `quarter crore`, `saadhe baarah lakh`, `dida crore`, `adhich lakh`, mr `पंचाहत्तर लाख`, `सत्तासी लाख`, `पंचानवे लाख`, `एकावन्न लाख` | not understood, asks again (safe, but valid common amounts) | understood |
| R5-13 | Low | en, hi, mr | business idea `ok`, `hmm`, `100 rupees` | accepted as the idea, moves to step 2 | ask again |
| R5-14 | Low | en, hi, mr | licence card / advisor answer for any food business | text starts "Food business:" twice ("खाद्य व्यवसाय: खाद्य व्यवसाय:") | heading once |
| R5-15 | Low | en | owner `woman and also SC` | header "Woman-owned" only (SC status dropped, no note) | both noted |
| R5-16 | Low | en, hi, mr | home screen | en screen shows Hinglish "Bolo apna business idea" and Hindi "उद्यमसेतु"; hi/mr owner chips keep Latin "SC / ST", "FPO", "LLP"; no OBC chip (typing it works) | same-language labels, OBC chip |

## 6. Fixed since round 4 (confirmed)
Bare-number ideas, spoken budgets 11-19/35/45/55/75 and sade/dedh/dhai, "twelve and a half lakh", "thirty five lakh", "after sanction" answers (Yes), free Udyam steps, bribe reporting route, hi/mr menu labels, pre-sanction rule in Hindi and Marathi for the plain "can I buy machine/vehicle before loan" phrasings, all 36 business journeys.
