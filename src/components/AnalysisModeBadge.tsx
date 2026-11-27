import React from 'react';
import { getUiStrings } from '../data/languages';
import { LanguageCode } from '../types/msme';

interface AnalysisModeBadgeProps {
  mode?: 'full_ai' | 'quick_estimate' | 'cached_ai';
  source?: string;
  language: LanguageCode;
}

export const AnalysisModeBadge: React.FC<AnalysisModeBadgeProps> = ({
  mode,
  source,
  language,
}) => {
  const ui = getUiStrings(language);
  const resolvedMode: 'full_ai' | 'quick_estimate' | 'cached_ai' =
    mode || (source === 'gemini' ? 'full_ai' : 'quick_estimate');

  const styles =
    resolvedMode === 'full_ai'
      ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
      : resolvedMode === 'cached_ai'
      ? 'bg-sky-50 text-[#0F2A4A] border-sky-200'
      : 'bg-amber-50 text-[#B45309] border-amber-200';

  const label =
    resolvedMode === 'full_ai'
      ? ui.fullAiTag
      : resolvedMode === 'cached_ai'
      ? ui.cachedAiTag
      : ui.quickEstimateTag;

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${styles}`}
    >
      {label}
    </span>
  );
};
