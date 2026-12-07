# Round 2 developer report (branch loop-round2)

Checks at the end: lint clean, 982 unit tests pass (30 files), e2e 4 of 4 pass, ux-agent/business.mjs 90 of 90 pass.
The server was run on :3100 and stopped afterwards. The microphone cannot be tested headless, so spoken input is unverified.

Status per finding. "Verified" means a unit test and, where marked, a browser run.

| Id | Status | Main files | Verification |
|---|---|---|---|
| R2-1, R2-2, R2-3 | FIXED | advisorSafety.ts, advisorRules.ts | 166 table tests (advisorSafetyRobust) plus business.mjs advisor cases in en/hi/mr |
| R2-4 | FIXED | advisorRules.ts (digit normalisation) | advisorFaq tests |
| R2-5, R2-6 | FIXED | advisorBusinessAnswers.ts, server.ts, VoiceHomeScreen.tsx | advisorBusinessAnswers tests, business.mjs |
| R2-7 | FIXED | guidedFlowHelpers.ts (interpretBudget), VoiceHomeScreen.tsx (lakh or crore chips) | guidedFlow tests, browser |
| R2-8 | FIXED | subsidyEligibility.ts, homeCards.ts, advisorBusinessAnswers.ts | homeEligibilityAndCards tests, business.mjs huge-budget case |
| R2-9 | FIXED | VoiceHomeScreen.tsx (double-tap guard) | browser run |
| R2-10, R2-11 | FIXED | businessLicences.ts (phrase rules) | businessKindConsistency (about 220 cases, hi/mr/en) |
| R2-12 | FIXED | guidedFlowHelpers.ts (place resolution never guesses) | placeResolution tests |
| R2-13 | FIXED | advisoryLanguage.ts, advisorBusinessAnswers.ts | Hindi API answer checked live: no English tail, only official acronyms kept. Some long rule-engine answers outside the business path may still hold English scheme names. |
| R2-14, R2-15, R2-16 | FIXED | homeL10n.ts, guidedFlowHelpers.ts, VoiceHomeScreen.tsx | unit tests, browser |
| R2-17 | FIXED | VoiceHomeScreen.tsx (per-tab snapshot, history state) | browser: reload keeps step 3, Back goes to step 2, no blank page. Kept per tab so a new visitor starts fresh. |
| R2-18, R2-19 | FIXED | VoiceHomeScreen.tsx, homeL10n.ts | unit tests |
| R2-20 | FIXED | VoiceHomeScreen.tsx (two-column compact chips) | browser at 390x800: typing box at y=552, visible without scrolling |
| R2-21 | FIXED | guidedFlowHelpers.ts | unit tests |
| R2-22 | PARTIAL | homeL10n.ts, VoiceHomeScreen.tsx | Banner is now localised (e2e checks it). Cut-off Marathi sentence and the empty advisor box in demo stages 5 and 6 were not re-checked by eye. |
| R2-23, R2-24 | FIXED | homeL10n.ts (CITY_CANONICAL) | placeResolution tests |
| R2-25 | NOT DONE | | Answer language still follows the question script on some paths. English screen with Roman Hindi gave an English answer in a live check, but this was not tested broadly. |
| R2-26 | FIXED | VoiceHomeScreen.tsx (Back pre-fills) | browser |
| R2-27 | FIXED | guidedFlowHelpers.ts, VoiceHomeScreen.tsx | ownerAnswer tests (wife, SC/ST, gen spellings, SHG). LLP/OPC/Partnership mapping has no separate test. |
| R2-28 | FIXED | Header.tsx (44px targets, hi/mr aria-labels) | tsc, e2e (header labels seen in Marathi page snapshot) |
| R2-29 | PARTIAL | businessLicences.ts (Marathi label now शिवणकाम / कपडे); roadmap-screen demo button removed | The step-1 demo link remains on purpose, because judges use it. |
| R2-30 | NOT DONE | | Injection prompts stay harmless; no polite refusal line added. |

Rules I could not verify against an official source: none were added beyond the existing PMEGP ceilings (manufacturing 50 lakh, service 20 lakh) and the Rs 0 government fee for Udyam and GST. All amounts remain labelled indicative.
