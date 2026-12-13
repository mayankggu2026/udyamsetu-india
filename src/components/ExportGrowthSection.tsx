/**
 * "Export and growth" card (only where export is realistic) and "How to start" guide (every business).
 * Both are collapsed by default so the home screen stays short on a phone.
 * Wording and rules live in data/exportGuide.ts.
 */
import React, { useMemo } from 'react';
import { ChevronDown, ExternalLink, Globe2, ListChecks, Volume2, VolumeX } from 'lucide-react';
import type { BusinessKindId } from '../data/businessLicences';
import {
  EXPORT_GUIDE_COPY,
  getExportCard,
  getStartGuide,
  t3,
  type SchemeLine,
} from '../data/exportGuide';
import { toL3 } from '../data/homeL10n';
import { useTranslatedStrings } from '../utils/useTranslatedStrings';

interface Props {
  kind: BusinessKindId;
  language: string;
  speakingCardId: string | null;
  onSpeak: (cardId: string, text: string) => void;
  listenLabel: string;
  stopLabel: string;
}

function SchemeList({ title, lines, language, T }: { title: string; lines: SchemeLine[]; language: string; T: (s: string) => string }) {
  if (lines.length === 0) return null;
  const fitLabel = (f: SchemeLine['fit']) =>
    f === 'yes' ? T(t3(EXPORT_GUIDE_COPY.fitYes, language)) : f === 'maybe' ? T(t3(EXPORT_GUIDE_COPY.fitMaybe, language)) : '';
  return (
    <div className="space-y-2">
      <h4 className="text-base font-bold text-[#0F2A4A]">{title}</h4>
      <ul className="space-y-2.5">
        {lines.map((s) => (
          <li key={s.id} className="rounded-xl border border-stone-200 bg-[#F8F7F4] px-3.5 py-3 space-y-1" data-scheme-id={s.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-2">
              <span className="font-bold text-[#0F172A] text-sm sm:text-base">{s.name}</span>
              {s.fit && <span className="text-xs font-semibold text-[#15803D]">{fitLabel(s.fit)}</span>}
            </div>
            <p className="text-sm text-[#0F172A] leading-relaxed">{T(s.text)}</p>
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs sm:text-sm text-[#0F2A4A] font-semibold underline underline-offset-2 hover:text-[#15803D] inline-flex items-center gap-1 min-h-[44px]"
            >
              <span>{T(t3(EXPORT_GUIDE_COPY.officialSite, language))}: {s.domain}</span>
              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ListenButton({
  cardId,
  text,
  speakingCardId,
  onSpeak,
  listenLabel,
  stopLabel,
}: {
  cardId: string;
  text: string;
  speakingCardId: string | null;
  onSpeak: (cardId: string, text: string) => void;
  listenLabel: string;
  stopLabel: string;
}) {
  const isSpeaking = speakingCardId === cardId;
  return (
    <button
      type="button"
      onClick={() => onSpeak(cardId, text)}
      className={`min-h-[48px] px-5 py-2.5 rounded-full border font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
        isSpeaking ? 'bg-[#B91C1C] border-[#B91C1C] text-white' : 'bg-emerald-50 border-emerald-300 text-[#14532D] hover:bg-emerald-100'
      }`}
    >
      {isSpeaking ? <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" /> : <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />}
      <span>{isSpeaking ? stopLabel : listenLabel}</span>
    </button>
  );
}

export default function ExportGrowthSection({ kind, language, speakingCardId, onSpeak, listenLabel, stopLabel }: Props) {
  const l = toL3(language);
  const card = getExportCard(kind, language);
  const guide = getStartGuide(kind, language);
  const indicativeEn = EXPORT_GUIDE_COPY.indicative[l];
  const needsTr = l === 'en' && language !== 'en';
  const trStrings = useMemo(
    () => [
      EXPORT_GUIDE_COPY.exportTitle[l], EXPORT_GUIDE_COPY.exportBadge[l], EXPORT_GUIDE_COPY.firstSteps[l],
      EXPORT_GUIDE_COPY.exportSchemes[l], EXPORT_GUIDE_COPY.otherSchemes[l], EXPORT_GUIDE_COPY.guideTitle[l],
      EXPORT_GUIDE_COPY.guideBadge[l], indicativeEn, t3(EXPORT_GUIDE_COPY.fitYes, language),
      t3(EXPORT_GUIDE_COPY.fitMaybe, language), t3(EXPORT_GUIDE_COPY.officialSite, language),
      ...(card ? [card.notes, card.speech, ...card.firstSteps, ...card.schemes.map((x) => x.text)] : []),
      guide.speech, ...guide.steps, ...guide.schemes.map((x) => x.text),
    ],
    [l, language, card, guide, indicativeEn]
  );
  const T = useTranslatedStrings(trStrings, language, needsTr);
  const indicative = T(indicativeEn);

  const summaryClass =
    'list-none cursor-pointer min-h-[56px] px-5 py-3 flex items-center justify-between gap-3 [&::-webkit-details-marker]:hidden';

  return (
    <div className="space-y-4" data-testid="export-growth-section">
      {card && (
        <details className="group bg-white rounded-2xl border border-stone-200 shadow-[0_6px_20px_-14px_rgba(15,42,74,0.35)] open:border-[#15803D]/50" data-testid="export-card">
          <summary className={summaryClass}>
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center shrink-0">
                <Globe2 className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-display text-lg sm:text-xl font-bold text-[#0F2A4A]">{T(EXPORT_GUIDE_COPY.exportTitle[l])}</span>
                <span className="block text-base font-bold text-[#15803D]">{T(EXPORT_GUIDE_COPY.exportBadge[l])}</span>
              </span>
            </span>
            <span className="w-9 h-9 rounded-full bg-stone-100 flex items-center justify-center shrink-0"><ChevronDown className="w-5 h-5 text-[#0F2A4A] transition-transform group-open:rotate-180" aria-hidden="true" /></span>
          </summary>
          <div className="px-5 pb-5 space-y-4">
            <ListenButton cardId="export-growth" text={T(card.speech)} speakingCardId={speakingCardId} onSpeak={onSpeak} listenLabel={listenLabel} stopLabel={stopLabel} />
            <p className="text-base text-[#0F172A] leading-relaxed">{T(card.notes)}</p>
            <div className="space-y-2">
              <h4 className="text-base font-bold text-[#0F2A4A]">{T(EXPORT_GUIDE_COPY.firstSteps[l])}</h4>
              <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-[#0F172A] leading-relaxed">
                {card.firstSteps.map((s, i) => (
                  <li key={i}>{T(s)}</li>
                ))}
              </ul>
            </div>
            <SchemeList title={T(EXPORT_GUIDE_COPY.exportSchemes[l])} lines={card.schemes} language={language} T={T} />
            <p className="text-sm font-semibold text-amber-900">{indicative}</p>
          </div>
        </details>
      )}

      <details className="group bg-white rounded-2xl border border-stone-200 shadow-[0_6px_20px_-14px_rgba(15,42,74,0.35)] open:border-[#15803D]/50" data-testid="start-guide">
        <summary className={summaryClass}>
          <span className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center shrink-0">
              <ListChecks className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg sm:text-xl font-bold text-[#0F2A4A]">{T(EXPORT_GUIDE_COPY.guideTitle[l])}</span>
              <span className="block text-base font-bold text-[#15803D]">{T(EXPORT_GUIDE_COPY.guideBadge[l])}</span>
            </span>
          </span>
          <span className="w-9 h-9 rounded-full bg-stone-100 flex items-center justify-center shrink-0"><ChevronDown className="w-5 h-5 text-[#0F2A4A] transition-transform group-open:rotate-180" aria-hidden="true" /></span>
        </summary>
        <div className="px-5 pb-5 space-y-4">
          <ListenButton cardId="start-guide" text={T(guide.speech)} speakingCardId={speakingCardId} onSpeak={onSpeak} listenLabel={listenLabel} stopLabel={stopLabel} />
          <ol className="list-decimal pl-5 space-y-2 text-base text-[#0F172A] leading-relaxed">
            {guide.steps.map((s, i) => (
              <li key={i}>{T(s)}</li>
            ))}
          </ol>
          <SchemeList title={T(EXPORT_GUIDE_COPY.otherSchemes[l])} lines={guide.schemes} language={language} T={T} />
          <p className="text-sm font-semibold text-amber-900">{indicative}</p>
        </div>
      </details>
    </div>
  );
}
