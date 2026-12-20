/**
 * "Start selling" card on the results screen.
 *
 * One question ("Who will buy from you?") with four tap choices, then only the matching path
 * (see data/sellingGuide.ts). A small tick-list ("Udyam done, GST done, loan sanctioned, first sale")
 * is kept in this browser tab only (sessionStorage), never sent to a server, so every new visitor starts fresh.
 * No Aadhaar, PAN or phone number is asked for here; the card only links out to the official sites.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, ShoppingBag, Volume2, VolumeX } from 'lucide-react';
import {
  BUYER_IDS,
  BUYER_PATHS,
  SELLING_COPY,
  SELLING_LAST_CHECKED,
  TICKS,
  buildSellingSpeech,
  formatCheckedDate,
  pickText,
  type BuyerId,
} from '../data/sellingGuide';

interface Props {
  language: string;
  speakingCardId: string | null;
  onSpeak: (cardId: string, text: string) => void;
  listenLabel: string;
  stopLabel: string;
}

const BUYER_KEY = 'udyamsetu.sellingBuyer';
const TICKS_KEY = 'udyamsetu.sellingTicks';

function readSession<T>(key: string, fallback: T): T {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeSession(key: string, value: unknown) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage can be blocked in some embedded browsers; the card still works without saving
  }
}

export default function StartSellingSection({ language, speakingCardId, onSpeak, listenLabel, stopLabel }: Props) {
  const [buyer, setBuyer] = useState<BuyerId | null>(() => {
    const saved = readSession<string | null>(BUYER_KEY, null);
    return saved && (BUYER_IDS as string[]).includes(saved) ? (saved as BuyerId) : null;
  });
  const [ticks, setTicks] = useState<Record<string, boolean>>(() => readSession<Record<string, boolean>>(TICKS_KEY, {}));

  useEffect(() => writeSession(BUYER_KEY, buyer), [buyer]);
  useEffect(() => writeSession(TICKS_KEY, ticks), [ticks]);

  const path = buyer ? BUYER_PATHS[buyer] : null;
  const speech = useMemo(() => (buyer ? buildSellingSpeech(buyer, language) : ''), [buyer, language]);
  const speaking = speakingCardId === 'start-selling';
  const checked = formatCheckedDate(SELLING_LAST_CHECKED, language);

  return (
    <section
      data-testid="start-selling"
      className="rise-in bg-white rounded-2xl p-5 sm:p-6 border border-stone-200 space-y-4 shadow-[0_6px_20px_-14px_rgba(15,42,74,0.35)]"
      aria-labelledby="start-selling-heading"
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 bg-amber-50 text-amber-800">
          <ShoppingBag className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="min-w-0 space-y-1">
          <h3 id="start-selling-heading" className="font-display text-xl sm:text-2xl font-bold text-[#0F2A4A] leading-snug">
            {pickText(SELLING_COPY.heading, language)}
          </h3>
          <p className="text-base font-bold text-[#15803D] leading-snug">{pickText(SELLING_COPY.question, language)}</p>
        </div>
      </div>

      <p className="text-sm text-slate-700">{pickText(SELLING_COPY.hint, language)}</p>

      <div role="group" aria-label={pickText(SELLING_COPY.question, language)} className="flex flex-wrap gap-2">
        {BUYER_IDS.map((id) => {
          const on = buyer === id;
          return (
            <button
              key={id}
              type="button"
              data-buyer={id}
              aria-pressed={on}
              onClick={() => setBuyer(on ? null : id)}
              className={`min-h-[48px] px-4 py-2 rounded-xl border text-sm sm:text-base font-semibold cursor-pointer transition-colors ${
                on ? 'bg-[#0F2A4A] border-[#0F2A4A] text-white' : 'bg-[#F8F7F4] border-stone-300 text-[#0F2A4A] hover:bg-stone-100'
              }`}
            >
              {pickText(BUYER_PATHS[id].chip, language)}
            </button>
          );
        })}
      </div>

      {path && (
        <div className="space-y-4" data-testid="selling-path" data-path={path.id}>
          <div className="space-y-1">
            <h4 className="font-display text-lg sm:text-xl font-bold text-[#0F2A4A] leading-snug">{pickText(path.title, language)}</h4>
            <p className="text-base font-bold text-[#15803D] leading-snug">{pickText(path.metric, language)}</p>
          </div>

          <button
            type="button"
            onClick={() => onSpeak('start-selling', speech)}
            className={`min-h-[48px] px-5 py-2.5 rounded-full font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-colors border ${
              speaking ? 'bg-[#B91C1C] border-[#B91C1C] text-white' : 'bg-emerald-50 border-emerald-300 text-[#14532D] hover:bg-emerald-100'
            }`}
          >
            {speaking ? <VolumeX className="w-5 h-5 shrink-0" aria-hidden="true" /> : <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />}
            <span>{speaking ? stopLabel : listenLabel}</span>
          </button>

          <div className="space-y-2">
            <h5 className="text-base font-bold text-[#0F2A4A]">{pickText(SELLING_COPY.stepsTitle, language)}</h5>
            <ol className="list-decimal pl-5 space-y-2 text-base text-[#0F172A] leading-relaxed">
              {path.steps.map((s, i) => (
                <li key={i}>{pickText(s, language)}</li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-3 space-y-1.5">
            <h5 className="text-sm font-bold text-amber-950">{pickText(SELLING_COPY.neverTitle, language)}</h5>
            <ul className="list-disc pl-5 space-y-1 text-sm text-amber-950 leading-relaxed">
              {path.careful.map((c, i) => (
                <li key={i}>{pickText(c, language)}</li>
              ))}
            </ul>
          </div>

          <p className="text-sm font-semibold text-amber-900">{pickText(SELLING_COPY.indicative, language)}</p>

          <div className="pt-3 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-700">
              <span className="font-semibold">{language === 'hi' ? 'स्रोत' : language === 'mr' ? 'स्रोत' : 'Sources'}:</span>
              {path.sources.map((src, i) => (
                <React.Fragment key={src.url}>
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0F2A4A] font-semibold underline underline-offset-2 hover:text-[#15803D] inline-flex items-center gap-1 min-h-[44px] px-1"
                  >
                    <span>{src.label}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </React.Fragment>
              ))}
            </div>
            <p className="text-xs sm:text-sm font-semibold text-slate-600" data-testid="selling-last-checked">
              {pickText(SELLING_COPY.lastChecked, language)}: {checked}
            </p>
          </div>
        </div>
      )}

      <div className="rounded-xl bg-[#F8F7F4] border border-stone-200 px-3.5 py-3 space-y-2" data-testid="selling-ticks">
        <h5 className="text-sm font-bold text-[#0F2A4A]">{pickText(SELLING_COPY.tickTitle, language)}</h5>
        <ul className="space-y-1">
          {TICKS.map((t) => {
            const on = Boolean(ticks[t.id]);
            return (
              <li key={t.id}>
                <label className="flex items-start gap-2.5 min-h-[44px] py-1 cursor-pointer text-sm sm:text-base text-[#0F172A]">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => setTicks((prev) => ({ ...prev, [t.id]: !on }))}
                    className="mt-1 w-5 h-5 shrink-0 accent-[#15803D]"
                  />
                  <span className={on ? 'font-semibold text-[#14532D]' : ''}>
                    {on && <CheckCircle2 className="inline w-4 h-4 mr-1 -mt-0.5 text-[#15803D]" aria-hidden="true" />}
                    {pickText(t.label, language)}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
