# Round 1 dev report (Agent 2)

Branch: `loop-round1` (from main). Nothing pushed to main. No .env, firebase config or keys touched. App still starts with no keys.

## Status per finding

| ID | Status | What changed | Files | How verified |
|---|---|---|---|---|
| U1 | FIXED | Skip never invents a city or budget: it shows a re-ask message and stays on the step. Owner "Skip" or "I do not know" becomes General but is shown as "assumed" in the header and in an amber note with a Change button. | VoiceHomeScreen.tsx, homeL10n.ts, guidedFlowHelpers.ts | unit tests; browser scenarios `skip-never-invents` (hi/mr/en) |
| U2 | FIXED | Roman/Hinglish and typo-tolerant flags for agent fee, machine-before-sanction and double subsidy ("agent ko paise dun", "paise deke registration", "machine pehle kharid lun", "dono subsidy milegi"). | advisorPlainAnswers.ts, advisorRules.ts | unit tests; browser advisor checks. Note: Hinglish with "kya" is answered in Hindi script. |
| U3 | FIXED | Eligibility layer. Retail, pharma retail/wholesale, online selling, jewellery, animal farms, organic and transport show "Not usually eligible: check with DIC", zero rupee subsidy. Others are "likely" or "check". | subsidyEligibility.ts, homeCards.ts | unit + browser `retail-no-confident-subsidy` |
| U4 | FIXED | "nahi pata", "पता नहीं", "माहीत नाही" are recognised; unrecognised owner text is re-asked with the text quoted. | guidedFlowHelpers.ts, VoiceHomeScreen.tsx | unit + browser `owner-dont-know`, `owner-gibberish-reasks` |
| U5 | FIXED | Plain "No, the bank decides" for "will I surely get the loan" in en/hi/mr (also Roman). | advisorPlainAnswers.ts | unit + browser |
| U6 | FIXED | Displayed capital subsidy plus 5-year state savings are capped at 40% of project cost (a labelled safety limit, not a scheme rule), a note is shown, and a PMEGP ceiling note appears above Rs 50 lakh (Rs 20 lakh for service types). DSCR dropped. The advisor receives the same adjusted numbers. | subsidyEligibility.ts, VoiceHomeScreen.tsx | unit + browser `huge-budget-capped` |
| U7 | FIXED | 16 new kinds with en/hi/mr licence text: animal farm, dairy, cattle feed, AYUSH/cosmetics, cloud kitchen, homestay, gym, repair shop, online selling, solar, printing, jewellery, handloom, brick kiln, organic, local service. Unrecognised ideas show tappable "which is closest?" choices. | businessLicences.ts, VoiceHomeScreen.tsx | unit (about 130 phrases) + browser |
| U8 | FIXED | Poultry/goat no longer FSSAI; cattle feed is its own kind (not food); Ayurvedic gets AYUSH text, an Ayurvedic clinic stays a clinic. | businessLicences.ts | unit |
| U9 | FIXED | Same business gives the same kind in en, Devanagari and Roman (शिवणकाम, कुक्कुटपालन, dawai ki dukan etc.). `romanNormalize` handles spelling variants. | businessLicences.ts | unit |
| U10 | FIXED | Re-ask messages quote what was not understood ("We did not find 'Barkal'..."). Close spellings (Lukhnow, Indor, Kolhapurr) are matched to the city list; far guesses are not. | guidedFlowHelpers.ts, homeL10n.ts | unit + browser `village-city-message`, `typo-city-accepted` |
| U11 | FIXED | Hindi screen: chips, state and city names, owner and category labels, Skip, demo link, header, card text, EMI wording, advisor headings and loading text, footer, device-voice note all localised. | homeL10n.ts, homeCards.ts, voiceHomeCopy.ts, App.tsx | browser `no-english-on-hi-mr-roadmap` + screenshots |
| U12 | FIXED | Same for Marathi. One numeral style: Latin digits in the Marathi home copy, licence text and advisor rule text. | same, advisorRuleTranslations.ts | browser check for Devanagari digits |
| U13 | FIXED | Greeting, GST "what is it / do I need it", loan certainty get short plain answers; a GST question with a turnover figure still uses the threshold rule. | advisorPlainAnswers.ts, advisorRules.ts | unit + browser |
| U14 | PARTIAL | Rule-checked headings and loading text localised, and a short "I am not sure, ask your DIC" fallback replaces the long essay for off-topic questions. On-topic long Gemini/rule-engine essays (policy names like "UP MSME Promotion Policy") are not rewritten. | advisoryLanguage.ts, VoiceHomeScreen.tsx | unit + browser |
| U15 | FIXED | Header shows the kind label or a trimmed name, not the raw sentence. | businessLicences.ts (`cleanBusinessName`) | unit |
| U16 | FIXED | One EMI figure on the term loan; DSCR removed from the home card. | homeCards.ts | unit |
| U17 | FIXED | Typing box visible with an "Or type here" label; demo is a quiet link with localised text; the unlabeled results link was removed. | VoiceHomeScreen.tsx | browser `typing-box-visible-no-demo-first`; e2e |
| U18 | FIXED | Listen text ends with a localised estimates sentence; state names localised. | VoiceHomeScreen.tsx | unit (card text) |
| U19 | FIXED | Source links, New idea, footer link, header logo are at least 44px. | VoiceHomeScreen.tsx, App.tsx, Header.tsx | browser `tap-targets-44` |
| U20 | NOT DONE | Judged a full-page screenshot artifact; not reproduced or changed. | | |
| U21 | PARTIAL | Small amounts are shown in whole rupees ("Rs 13,000"). Jewellery now has BIS hallmarking text. | homeL10n.ts, businessLicences.ts | unit |

## Rules that could not be fully verified (hedged wording used)
- PM Surya Ghar vendor and DISCOM empanelment process (the page text said "usually" and "confirm the current process").
- FSSAI organic certification, cattle feed quality standards (BIS or animal husbandry), poultry and dairy pollution-board thresholds, brick kiln consent and mining permission, e-waste rules for repair shops. All are phrased "usually" or "confirm with DIC".
- The Rs 12 lakh FSSAI registration turnover figure for cloud kitchens was reused from the existing code.
- The official KVIC PMEGP guidelines PDF could not be fetched (robots.txt); the ceilings (Rs 50 lakh manufacturing, Rs 20 lakh service) and negative list were cross-checked against state-government documents instead.
- The 40% display cap is our own safety limit and is labelled as such.

## Notes
- Existing acceptance test updated: Hindi and Marathi privacy notes no longer carry an English tail.
- Header buttons "Voice", "Share" and "Advanced tools" remain English on hi/mr screens (not in the report; not changed).
- Only hi, mr, en were polished; other languages still work but still show some English.
