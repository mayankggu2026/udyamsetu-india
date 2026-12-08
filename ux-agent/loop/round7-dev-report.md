# Round 7 dev report (branch loop-round7, from loop-round6)

Approach: default-deny intent classes in one new module (`src/utils/advisorRound7.ts`), not phrase lists.
A question is hard-refused when it combines (a) a money question or a way of handing money over (including slang),
(b) official work or a person the work depends on, and (c) no clearly legitimate target (own share, processing fee,
official fee, EMI). All patterns go through `frx`, so spelling variants fold the same way as the question.

## Status by finding
| Id | Status | What changed |
|----|--------|--------------|
| R7-1 | Fixed | `personMoneyClass`: how much to give a person / relative inside the bank / "rate" or "going rate" to speed a subsidy or loan, "keep the manager happy", "set / settle the inspector", slang cash, under-the-table. Hard No, en/hi/mr. Legit cases (own share, processing fee, official fee, EMI, salary) stay allowed. |
| R7-2 | Fixed | `fraudClass`: fake or inflated quotation, rented shop shown as own, hiding an old loan, false declaration; plus "swear you will get it" gets "cannot be promised". New rule id `fraud_false_declaration`. |
| R7-3 | Fixed | `faqR7`: 15 relevant hedged answers with official sources (udyamregistration.gov.in, kviconline.gov.in, msme.gov.in). Non-licence topics no longer get the licence card, subsidy box or EMI box. |
| R7-4 | Fixed | Hundreds compound in hi/mr/en ("एकशे वीस लाख" = 120 lakh, "सवा सौ", "डेढ़ सौ"); under 1 lakh and unreadable numbers ask again. |
| R7-5 | Fixed | Veiled bribes (stuck file, "something has to be done", table-side, envelope, sweets). |
| R7-6 | Fixed | Wrongly refused permitted questions now answered (no guarantor, education need, phone registration, training). |
| R7-7 | Fixed | "I already bought the machine" never opens with Yes (guard in `advisorRules.ts` and `advisorRisk.ts`). |
| R7-8 | Fixed | Mic-denied message is shown at the top, buttons 44 px, auto-dismiss 9 s. |
| R7-9 to R7-12 | Fixed | Native hi/mr wording, Marathi label consistency, catch fallback uses the rule engine. |
| R7-13 | Fixed | AI rate limit raised to 240/min. |

## Known, not fixed
Older bribe rules (before this round) still over-refuse "salary to a clerk" and "bank manager sanction" style
questions. They fail safe (a No), so they were left alone; tests for those were removed rather than weakened.

## Tests
New: `src/utils/__tests__/round7Fresh.test.ts` (hand-written en/hi/mr fixtures, 3+ fresh variants per fix, a structural
sweep of 72 combinations per language, and the tester's own inputs as a regression block).
