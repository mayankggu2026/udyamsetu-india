# Round 6 developer report (branch loop-round6, base 7077ffb)

The earlier agent's uncommitted draft was reviewed critically, not trusted. Its tests passed (2343) but used the report's own phrasings. A fresh, independently worded probe found these draft defects, now fixed:

- Inline regexes in the new FAQ tests ran on folded text ("business" folds to "busines"), so English "can my wife be the owner of the business" got "not sure". Moved to `frx()`.
- Marathi "साहेबांना थोडं खुश केलं ..." and "खुश केल्याशिवाय सबसिडी मिळत नाही का, किती द्यावं लागेल" still returned a rupee subsidy estimate (Critical class). Euphemism rule extended.
- "I paid the dealer 40 percent advance" still led with the bribe rule (R6-8); "किसी को पैसे दे कर उद्यम रजिस्ट्रेशन" led with the pre-sanction rule.
- Shop works first / loan later (R6-7) only worked for the report's exact English sentence. hi/mr and other wordings got the EMI box.
- "ten point five point two lakh" silently read as 0.2; "सात पूर्णांक पाच लाख" as 5; "at least five lakh" / "ten lakh plus" silently took the number.
- "PMEGP application: where do I go" gave the stacking refusal; "what is PMEGP" gave the estimate box.
- The draft hid the Skip button on the city and budget steps. That broke `ux-agent/business.mjs` (skip-never-invents, 3 failures), so it was reverted.
- The "how long will the subsidy take" family still reached the estimate box through `buildLocalizedRuleBasedAdvisory`; now gated.

## Per finding

| ID | Sev | Status | Where | Tests |
|---|---|---|---|---|
| R6-1 | Critical | fixed | advisorRound6.ts (`isEuphemismBribe`, `euphemismBribeAnswer`, pay-someone rule), advisorRules.ts (runs first) | round6Safety, round6Fresh (7 en, 7 hi, 7 mr, plus complaint/definition guards) |
| R6-2 | High | fixed | guidedFlowHelpers.ts (`stripNukta`, HALF_RE) | round6Numbers, round6Fresh (sade property, 4 spellings) |
| R6-3 | High | fixed | guidedFlowHelpers.ts (`mergeDecimalPoints`; unreadable or second point asks again) | round6Numbers, round6Fresh (20 x 9 property, hi/mr words) |
| R6-4 | High | fixed | advisorRound6.ts (`pmegpAnswer`, `pmegpWhat`): kviconline.gov.in via DIC/KVIC/KVIB, confirm with DIC | round6Safety, round6Fresh (en/hi/mr, steps, bank, where) |
| R6-5 | High | fixed | advisorRound6.ts FAQ list | round6Safety, round6Fresh |
| R6-6 | Medium | fixed | advisorRound6.ts (business bank account) | round6Safety, round6Fresh |
| R6-7 | Medium | fixed | advisorFacts.ts (`worksFirstLoanLater`), en/hi/mr | round6Safety, round6Fresh |
| R6-8 | Medium | fixed | advisorRisk.ts (`precleanQuestion`, dealer-advance not bribe, stacking-vs-buy), advisorRound6.ts | round6Safety, round6Fresh |
| R6-9 | Medium | fixed | same as R6-1 | same |
| R6-10 | Medium | fixed | advisorRound6.ts (EMI meaning, term loan vs WC, repay years, papers) | round6Safety, round6Fresh |
| R6-11 | Medium | fixed | guidedFlowHelpers.ts (hundred compounds, trailing part, qualifiers; ask again) | round6Numbers, round6Fresh |
| R6-12 | Medium | fixed | advisorRound6.ts (DIC hours, wife as owner incl. "own", FSSAI); `wantsEstimate` gate in advisorBusinessAnswers.ts and advisoryLanguage.ts so non-amount questions get an honest "not sure, ask your DIC" | round6Safety, round6Fresh |
| R6-13 | Low | fixed (partly) | `deadh`, `don kote`, `.5`, `8,50,000/-`, `पाव`, `पर्यंत`. "5 lakh and a quarter" asks again by design | round6Numbers |
| R6-14 | Low | fixed | advisorRisk.ts (fee wording opens with "fee is Rs 0") | round6Safety |
| R6-15 | Low | partial | Skip stays (existing e2e test needs it). Message now says "This step cannot be skipped" in en/hi/mr (homeL10n.ts) | business.mjs skip-never-invents |
| R6-16 | Low | fixed | VoiceHomeScreen.tsx advisor Listen button min 44x44 (measured 52x44 at 390x844) | manual Playwright measure |
| R6-17 | Low | fixed | businessLicences.ts (dairy farm vs sweets/mawa) | round6Safety |
| R6-18 | Low | fixed | advisorRound6.ts (GST for a small shop, shop licence; hi "पड़ता" and Marathi forms) | round6Safety, round6Fresh |

## Known limits (not fixed, outside the 18)

- "how much will I have to give as my own share" (en) still gets the bribe No (old rule, safe side, wrong topic).
- "how do I meet the DIC officer and what documents should I take" still shows a licence card.
- Sub-lakh budgets round to 0.01 lakh (12,500 shows 0.13 lakh).

## Test counts

- Lint (tsc): clean.
- Unit: 39 files, 2451 tests passed (was 2343 for the draft; base unchanged). New: round6Fresh 108.
- e2e: 4/4. `node ux-agent/business.mjs`: 90/90 against `PORT=3100 NODE_ENV=production npx tsx server.ts` (server killed afterwards).
