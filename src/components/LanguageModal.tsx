import React, { useMemo, useState } from 'react';
import { Check, Search, Volume2, X } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/languages';
import { LanguageCode, LanguageRegion } from '../types/msme';
import { hasNativeSpeechVoice, speakText } from '../utils/speech';

interface LanguageModalProps {
  isOpen: boolean;
  currentLanguage: LanguageCode;
  onSelectLanguage: (code: LanguageCode) => void;
  onClose: () => void;
}

const REGIONS: LanguageRegion[] = [
  'All',
  'All-India',
  'North',
  'West',
  'South',
  'East',
  'North-East',
];

export const LanguageModal: React.FC<LanguageModalProps> = ({
  isOpen,
  currentLanguage,
  onSelectLanguage,
  onClose,
}) => {
  const [region, setRegion] = useState<LanguageRegion>('All');
  const [search, setSearch] = useState('');
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  // Only list the 11 verified languages with full UI + working voice input & spoken audio output
  const verifiedWorkingLanguages = useMemo(
    () => SUPPORTED_LANGUAGES.filter((lang) => lang.supportLevel === 'full'),
    []
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return verifiedWorkingLanguages.filter((lang) => {
      const regionMatch = region === 'All' || lang.region === region;
      const searchMatch =
        !q ||
        lang.englishName.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.script.toLowerCase().includes(q);
      return regionMatch && searchMatch;
    });
  }, [region, search, verifiedWorkingLanguages]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lang-modal-title"
    >
      <div className="bg-white w-full sm:max-w-3xl rounded-t-2xl sm:rounded-xl border border-slate-200 max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="lang-modal-title" className="font-display text-lg font-bold text-slate-900">
              Select Language ({verifiedWorkingLanguages.length} Verified Indian Languages with Voice Input &amp; Audio)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every listed language includes complete UI translation, speech input (browser + Gemini transcription fallback), and spoken audio output (browser voice + cloud TTS fallback).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close language selector"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-slate-100 space-y-3 bg-slate-50">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search language or script (e.g. हिन्दी, Tamil, Odia, Devanagari)..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2A4A]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {REGIONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRegion(r)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  region === r
                    ? 'bg-[#0F2A4A] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {audioNotice && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
              {audioNotice}
            </div>
          )}
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {filtered.map((lang) => {
            const selected = lang.code === currentLanguage;
            const hasLocalVoice = hasNativeSpeechVoice(lang.speechLang);
            return (
              <div
                key={lang.code}
                className={`rounded-lg border p-3 flex items-center justify-between gap-2 transition-colors ${
                  selected
                    ? 'border-[#0F2A4A] bg-[#0F2A4A]/5'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectLanguage(lang.code);
                    onClose();
                  }}
                  className="flex-1 text-left cursor-pointer min-w-0"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900 truncate">
                      {lang.nativeName}
                    </span>
                    {selected && <Check className="w-4 h-4 text-[#0F2A4A] shrink-0" />}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">
                    {lang.englishName} · {lang.script}
                  </div>
                  <div className="mt-1">
                    <span className="text-[10px] font-semibold text-[#15803D]">
                      {hasLocalVoice ? 'Full UI · Native Voice' : 'Full UI · Cloud Voice Fallback'}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!hasLocalVoice) {
                      setAudioNotice(
                        `${lang.englishName} (${lang.nativeName}) is using Cloud TTS audio fallback because your browser has no local ${lang.englishName} voice installed. If audio is muted by your device, all guidance remains readable on screen.`
                      );
                    } else {
                      setAudioNotice(null);
                    }
                    speakText(
                      `${lang.nativeName}. UdyamSetu India MSME Guide.`,
                      lang.speechLang
                    );
                  }}
                  title={`Test ${lang.englishName} audio`}
                  aria-label={`Test ${lang.englishName} audio`}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-slate-500 hover:text-[#0F2A4A] hover:bg-slate-100 shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
