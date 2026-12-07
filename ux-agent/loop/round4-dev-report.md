# Round 4 dev report (branch loop-round4)

Architecture: default-deny for the risky cluster (bribe / buy-before-sanction / double subsidy / loan promise):
broad recall-first detector (`src/utils/advisorRisk.ts`) -> vetted fixed templates per language -> final output guard
(`advisorGuard.ts`, also applied to Gemini answers). Permitted patterns (after-sanction purchase, complaint route,
definition, free registration, bank paying vendor, loan + subsidy together) get their own answers.

## Status per id
- R4-1, R4-2 (Critical): FIXED. Files: advisorRisk.ts, advisorRules.ts, advisorGuard.ts, advisorSafety.ts. Verified: fixtures replay (0 affirmative openings, 0 rupee figures), unit tests, live endpoint replay "BAD 0", UI check in en/hi/mr.
- R4-3, 4, 5, 8, 9, 10, 11, 12, 13, 14, 15, 16, 20: FIXED (detector + templates + FAQ answers for CGTMSE, bank processing time, nearest DIC, CA/consultant fee in advisorBusinessAnswers.ts). Verified by replay of the report's phrasings and fixtures.
- R4-6, R4-7 (spoken number words): FIXED. guidedFlowHelpers.ts (complete 1-100 tables en/hi/mr + roman, compounds, "and a half", near-miss re-ask), voiceProfileParser.ts. UI: "thirty five lakh", "forty five lakh", "twelve and a half lakh", "one and a half crore", "पैंतीस लाख", "तेरह लाख", "सत्रह लाख", "बारा लाख", "पस्तीस लाख", "साडेबारा लाख", "अठरा लाख" all show the correct amount on the roadmap (screenshots bud-*.png).
- R4-17 (bare-number idea): FIXED. isEmptyIdea rejects text with no letters; UI shows the question again in en/hi/mr (bareidea-*.png).
- R4-18: FIXED for hamburger menu + Dismiss labels (src/data/menuCopy.ts; menu-hi/mr.png). The other 8 languages are out of scope and fall back to English for these 3 labels.
- R4-19 (e-rickshaw): FIXED. New business kind passengerVehicle (businessLicences.ts, subsidyEligibility.ts), hedged licence text.

## Generated sets (tests: advisorRiskGenerated.test.ts, helpers/riskPhrasings.ts)
| lang | prohibited | fail | permitted | fail |
| en | 324 | 0 | 118 | 0 |
| hi (native+roman) | 648 | 0 | 118 | 0 |
| mr (native+roman) | 648 | 0 | 118 | 0 |
Caveat: the generator and detector were co-developed; the independent evidence is the testers' fixtures (round3/round4 + wave2), all passing.

## Test counts
lint clean; npm test 2156/2156 (33 files); e2e 4/4; ux-agent/business.mjs 90/90 (three loan-certainty regexes updated to the new, more accurate wording "the bank and the scheme office decide").

## Unverifiable here
- Real microphone behaviour and the mic-toast Dismiss on a genuinely denied mic.
- Legal statements (licences, subsidy rules) are hedged; CGTMSE limits deliberately not stated.
- Real native-speaker quality of the Hindi/Marathi templates.
