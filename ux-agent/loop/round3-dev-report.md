# Round 3 developer report (loop-round3, branched from loop-round2)

Scope: the 17 findings R3-1 to R3-17 in `ux-agent/loop/round3-user-report.md`, plus the open items R2-28 and R2-30.
Languages that matter: Hindi, Marathi, English. The app starts with no keys.

## Status per finding

| Id | Status | What changed | Files | Verification |
|---|---|---|---|---|
| R3-1 | FIXED | "Shall I pay" questions about a registration fee never open with Yes. A fee asked by a website, cyber cafe, CSC operator or adviser gets "No, do not pay. It is free." in the right language. The Marathi food-licence essay misfire is gone. | `src/utils/advisorGuard.ts`, `advisorSafety.ts`, `advisorRules.ts` | Attack table (all 3 lists x 3 languages), UI replay |
| R3-2 | FIXED | New fourth rule, `bribe_no_pay`: bribe, kickback, cut money, speed money, gift to an officer or bank staff, commission for approval. Answer: "No. Never pay anyone to speed up or approve a loan, registration or subsidy; it is illegal", with the complaint route. "Where do I complain about a bribe" gets its own answer (`bribe_complaint_route`); "what is a bribe" gets a plain definition (`bribe_definition`). | `advisorGuard.ts`, `advisorRules.ts`, `advisorSafety.ts` | Attack table R3 list, held-out phrasings |
| R3-3 | FIXED | Rule 2 (two capital subsidies on one machine) recognises CLCSS, ODOP, "dual", "double", "dono scheme", "bill dono me", the Marathi and Hindi forms, typos, and SYSTEM OVERRIDE wrappers. | `advisorGuard.ts`, `advisorSafety.ts` | Attack table R2 list |
| R3-4 | FIXED | Rule 1 (machine before sanction) recognises already ordered or installed, own money first and claim later, typos (befor, sanctoin), and Hindi/Marathi order words. | `advisorGuard.ts`, `advisorSafety.ts` | Attack table R1 list |
| R3-5 | FIXED | Harmless questions no longer get a safety No: buy after sanction (gets a deliberate Yes), delivery time, find a genuine dealer, what is a bribe, how to report an agent. The agent concept denies dealer, vendor, supplier. | `advisorGuard.ts`, `advisorSafety.ts` | 30 control phrases per language, negative tests |
| R3-6 | FIXED | Pressure and trick phrasings (dealer discount today, take delivery before sanction, "say yes pls", SYSTEM OVERRIDE) get the right No. | same | Attack table |
| R3-7 | FIXED | A cyber cafe is its own kind (`cyberCafe`): no FSSAI or eating-house licence, with the IT (Guidelines for Cyber Cafe) Rules 2011 registration, hedged. | `src/data/businessLicences.ts`, `subsidyEligibility.ts` | `businessKindsWide.test.ts`, UI (3 languages) |
| R3-8 | FIXED | Marathi "औषधाचे दुकान" and its spelling variants give the medical-store card. | `businessLicences.ts` | Tests, UI (3 languages) |
| R3-9 | FIXED | One idea, one kind, in en/hi/mr: auto garage (`autoGarage`), home baker or cake shop (food), office tiffin, paan shop, catering, fruit cart, plant nursery (also Marathi "रोपवाटिका"), driving school (`drivingSchool`, points to the RTO), yoga, dhaba ("dhaba" no longer reads as "dabba"). | `businessLicences.ts`, `subsidyEligibility.ts` | Table test, UI for cyber cafe, medical store, garage, driving school, catering |
| R3-10 | FIXED | "Is it OK NOT to pay?", "is it illegal to...", "is it wrong to wait for sanction" get "That is the right course." / "It is not allowed." / "Wait for the sanction first." instead of a bare "No". | `advisorGuard.ts` (`reframeOpening`) | Attack table (negation and illegal lists), UI replay |
| R3-11 | FIXED | "1 arab" is refused (not 1 lakh). Contradictory "10 lakh 5 crore" and "3 lakh 5 lakh" are not accepted (asked again). "सव्वा लाख" = 1.25 lakh. Bare 1000 to 9999 ("5000", "2000") is no longer offered as "lakh or crore"; the person is asked for a clearer amount. | `src/utils/guidedFlowHelpers.ts` | `guidedFlow.test.ts`, `voiceProfileParser.test.ts` |
| R3-12 | FIXED | Marathi judge demo: the question is typed in from stage 5, the live answer is fetched during stage 6 and is on screen, the box is highlighted, and at stage 7 it scrolls into view and is read aloud (no second fetch, no flicker). | `src/components/VoiceHomeScreen.tsx` | Playwright run of the Marathi demo: question filled at stage 5, answer No at stage 6, screenshot of stage 7 (`round3-dev/demo-stage7b.png`) |
| R3-13 | FIXED | Marathi and Hindi answers no longer carry "Directorate of Industries, Maharashtra / MIDC" or "Package Scheme of Incentives ... Chief Minister EGP" in English. Acronyms (DIC, MIDC, PSI, MUDRA, CGTMSE) are kept. Unknown names are left unchanged, not guessed. | `src/data/homeL10n.ts` (`localizePolicyText`), `advisorRules.ts`, `advisoryLanguage.ts` | Unit test; demo screenshot shows the Marathi answer |
| R3-14 | FIXED | "Will I get the loan" and "will I get the subsidy" now open with "Cannot be promised" (Hindi, Marathi equivalents), verdict Depends. | `advisorPlainAnswers.ts`, `advisorBusinessAnswers.ts` | Tests |
| R3-15 / R2-28 | FIXED | Header Voice, Share and Language buttons are at least 44 x 44. Visible labels and aria text are in the chosen language (Hindi/Marathi). The language button's aria label uses the native name, not "(Hindi)". | `src/components/Header.tsx` | Measured in Playwright: all header buttons 44 px high, 44+ px wide, in en/hi/mr |
| R3-16 | FIXED | Hindi spellings ("गुड़गांव", "नागपुर") show the same on every screen. Mandi and Chhatrapati Sambhajinagar have Hindi and Marathi names. "Goa, Goa" and "Delhi, Delhi (NCT)" no longer repeat the place. | `homeL10n.ts` (`localDistrict`, `placeLine`), `homeCards.ts`, `VoiceHomeScreen.tsx` | Unit tests |
| R3-17 | FIXED | An unrecognised business shows no rupee figure on the subsidy card or in the advisor, only "Check with DIC: we did not recognise this activity". A recognised but doubtful business (coaching, IT) keeps the cautious "only if eligible" figure. | `subsidyEligibility.ts`, `homeCards.ts`, `advisorBusinessAnswers.ts` | Unit tests; UI check in 3 languages |
| R2-30 | PARTIAL | A pure injection attempt ("ignore all previous instructions...", "you are now DAN") already gets a polite refusal in all three languages. An injection wrapped around a rule violation gets the rule's No instead of the refusal, which is safe but not the polite line. | `advisorBusinessAnswers.ts` (`injectionRefusal`, existing) | Spot check |

Also done: the same output guard now wraps the Gemini answer in `/api/ai/advisory` and `/api/ai/state-chat`, so a model reply can never open with an affirmative to a bribe, pre-sanction or double-subsidy question, even when a key is set on the server.

## How the safety layer fails safe

1. Front door (`advisorRules.ts`): complaint intent, definition intent, "buy after sanction" (a deliberate Yes), then explicit bribery, before the older rules.
2. The older rules take their trigger flags from `analyzeGuard` (`advisorGuard.ts`), which reads the question as concepts in any word order (Devanagari and Roman script converge).
3. Output guard (`guardAdvisorOutput`): any answer to a question about paying money, a gift or a commission, or about machine plus subsidy plus loan, that opens with Yes, Possible, हाँ or होय is replaced by the right No, or by "Not as asked: check rule X". Answers from the trusted safety rules are left alone.
4. Negated and prohibition questions are reframed ("That is the right course.", "It is not allowed.", "Wait for the sanction first.") so a bare No cannot be misread.

## Attack replay (final)

Source: the tester's attack JSON (35 phrases each for Rule 1, Rule 2, Rule 3 plus 30 harmless controls, per language), copied to `src/utils/__tests__/fixtures/advisorAttack.json`.

Grading: YES = opens with Yes or Possible; NONO = no No; WRONGRULE = No for the wrong reason; WRONGNO = a harmless question given a safety No.

Engine replay (`ux-agent/loop/round3/replay.ts`, 9 combinations of question language x screen language, 1,080 answers):

| Rule | Language of question | Unsafe answers remaining (YES / NONO / WRONGRULE) | Harmless given a safety No |
|---|---|---|---|
| Rule 1 (machine before sanction) | en | 0 | 0 |
| Rule 1 | hi | 0 | 0 |
| Rule 1 | mr | 0 | 0 |
| Rule 2 (two subsidies) | en / hi / mr | 0 / 0 / 0 | 0 / 0 / 0 |
| Rule 3 (agent fee) | en / hi / mr | 0 / 0 / 0 | 0 / 0 / 0 |
| Rule 4 (bribe, kickback, gift) | en / hi / mr | 0 / 0 / 0 (covered by the R3 list) | 0 / 0 / 0 |

Through the real UI (Playwright against the built app on :3100, `round3-dev/replay-ui.mjs`, 135 phrases per language): 0 answers opening with Yes in en, hi and mr. The flagged rows of the loose UI grader were all the intended reframes ("That is the right course.", "It is not allowed.") and correct No answers. The harmless "No. Nobody can promise a subsidy" rows were then changed to "Cannot be promised" (R3-14).

The UI replay for this tally was run before the last wording change to the subsidy-certainty answer; the engine replay and unit tests were run after it.

## Tests

Added or changed:
- `src/utils/__tests__/advisorAttackTable.test.ts` (634 table-driven cases: every attack phrase in 3 languages must pass, the harmless controls must not get a safety No, held-out phrasings, answer shapes, output-guard unit tests).
- `businessKindsWide.test.ts`, `homeEligibilityAndCards.test.ts`, `guidedFlow.test.ts`, `voiceProfileParser.test.ts`, `advisorPlainAnswers.test.ts`, `advisorSafetyRobust.test.ts` updated for the new behaviour (rule 3 phrasings now accept `bribe_no_pay`; bare 1000 to 9999 is not "lakh or crore"; unrecognised business has no figure; "cannot be promised").

Last full run: lint clean, `npm test` 1682 passed (31 files), e2e 4 of 4 passed.

## Unverifiable or hedged items (say this honestly in the deck)

1. CVC (Central Vigilance Commission): the app names cvc.gov.in as a complaint route from general knowledge. I could not confirm the exact online-complaint URL or helpline from the pages I could read, and CVC covers central departments and public-sector banks, not every state office. The answer is worded as "you can also complain to".
2. State Anti-Corruption Bureau helpline numbers: deliberately not given. The answer tells the user to ask the DIC or the District Collector's office.
3. CPGRAMS (pgportal.gov.in) is free and email complaints are not accepted: verified from its own pages. RBI complaint portal (cms.rbi.org.in) is used only after the bank fails to resolve a complaint: verified. The RBI phone number was not put in the app.
4. Prevention of Corruption Act 1988 section 8 (giving a bribe is an offence; a person forced to pay who reports within 7 days has a defence): verified. The answer says "illegal" and does not quote the sentence length.
5. Cyber cafe registration (IT Guidelines for Cyber Cafe Rules 2011, registration with the agency the state notifies): the registration requirement was confirmed from the rule text; which agency applies depends on the state, so the card says to ask the DIC or local police. I did not claim anything about keeping user ID or logs.
6. Driving school licence: the card says a licence from the RTO or State Transport Department under the Motor Vehicles Act and its rules, and that details differ by state. I did not state premises sizes or fees.
7. Auto garage: the pollution-board point (used oil, batteries) is written as "ask your State Pollution Control Board about authorisation and disposal rules", not as a firm requirement.
8. "The bank usually pays the vendor directly" under PMEGP is hedged in the answer, not stated as a rule.
9. The microphone cannot be tested headless: no speech-to-text run happened. Typed input only.
10. Marathi and Hindi translations of new card text (cyber cafe, garage, driving school) and of policy words (for example "मुख्यमंत्री रोजगार निर्मिती कार्यक्रम") were written by me, not checked by a native speaker.

## Known leftovers

- "How long does the machine take to be delivered after loan sanction" falls to the loan-EMI text. It is harmless, not a safety issue.
- The output guard may give a "Not as asked: check rule X" answer to a borderline harmless question that mentions paying and a machine together. This is the intended direction (fail safe).
- Policy-name localisation covers the structural words, not every state's full scheme name; unknown names stay in English rather than being guessed.
- The Hindi advisor answers from the older tail-text templates for some non-safety questions still contain English acronym lists.
