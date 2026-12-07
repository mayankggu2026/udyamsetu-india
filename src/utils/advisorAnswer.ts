import { buildLocalizedRuleBasedAdvisory } from './advisoryLanguage';
import { buildSafeAdvisorFallback, ensureAdvisorFooter, evaluateAdvisorRuleOverride } from './advisorRules';
import { guardAdvisorOutput } from './advisorGuard';
import { DEFAULT_SCHEME_RULES, type SchemeRuleParameters } from '../data/schemeRules';

/**
 * The deterministic advisor answer (no AI): rule engine first, then the localized short answers.
 * Lives here (not in server.ts) so unit tests replay exactly what the server sends.
 */
export function ruleBasedAdvisorAnswer(
  body: Parameters<typeof buildLocalizedRuleBasedAdvisory>[0] & { schemeRules?: SchemeRuleParameters }
): string {
  const ruleOverride = evaluateAdvisorRuleOverride({
    question: String(body.question || ''),
    languageCode: body.languageCode,
    profile: body.profile,
    statePolicy: body.statePolicy,
    stackingSummary: body.stackingSummary,
    schemeRules: body.schemeRules ?? DEFAULT_SCHEME_RULES,
    business: body.business,
  });
  if (ruleOverride.matched && ruleOverride.answer) {
    return ruleOverride.answer;
  }
  const localized = buildLocalizedRuleBasedAdvisory(body);
  const text = ensureAdvisorFooter(
    localized ||
      buildSafeAdvisorFallback({
        question: String(body.question || ''),
        profile: body.profile,
        statePolicy: body.statePolicy,
        stackingSummary: body.stackingSummary,
        schemeRules: body.schemeRules ?? DEFAULT_SCHEME_RULES,
      }),
    body.languageCode
  );
  // Fail safe: a Yes / Possible opening on a safety topic is replaced, whatever produced it.
  return guardAdvisorOutput(String(body.question || ''), body.languageCode, text).answer;
}
