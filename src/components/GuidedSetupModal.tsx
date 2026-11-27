import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Mic,
  MicOff,
  Navigation,
  Volume2,
  X,
} from 'lucide-react';
import {
  ApplicantCategory,
  EnterpriseProfile,
  LanguageCode,
  LocationZone,
  MsmeSector,
  MsmeTier,
} from '../types/msme';
import { STATE_POLICIES } from '../data/statePolicies';
import { getLanguageInfo } from '../data/languages';
import { useDetectLocation } from '../hooks/useDetectLocation';
import {
  isVoiceInputSupported,
  speakText,
  startVoiceRecognition,
  stopSpeech,
} from '../utils/speech';
import { parseProfileVoiceCommand } from '../utils/voiceProfileParser';

interface GuidedSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: EnterpriseProfile;
  language?: LanguageCode;
  onApplyProfile: (updated: EnterpriseProfile) => void;
}

const SECTORS: MsmeSector[] = [
  'Manufacturing',
  'Agri & Food Processing',
  'Textiles & Apparel',
  'EV & Green Energy',
  'IT & Electronics',
  'Handicrafts & Khadi',
  'Services',
  'Trading / Retail',
];

const CATEGORIES: ApplicantCategory[] = [
  'General',
  'Women-Owned (>=51%)',
  'SC',
  'ST',
  'OBC',
  'Divyangjan (PwD)',
  'Ex-Servicemen',
  'Minorities',
  'Youth / First-Time Entrepreneur',
  'SHG / FPO / Cooperative',
];

const ZONES: LocationZone[] = [
  'Rural',
  'Urban / Metro',
  'Aspirational District',
  'Backward Block',
  'North-East / Hill Region',
  'Industrial Park',
];

const TIERS: Array<{ tier: MsmeTier; desc: string }> = [
  { tier: 'Micro', desc: 'Investment <= ₹1 Cr · Turnover <= ₹5 Cr' },
  { tier: 'Small', desc: 'Investment <= ₹10 Cr · Turnover <= ₹50 Cr' },
  { tier: 'Medium', desc: 'Investment <= ₹50 Cr · Turnover <= ₹250 Cr' },
];

export const GuidedSetupModal: React.FC<GuidedSetupModalProps> = ({
  isOpen,
  onClose,
  profile,
  language = 'en',
  onApplyProfile,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [draft, setDraft] = useState<EnterpriseProfile>(profile);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const stopRecRef = useRef<(() => void) | null>(null);
  const draftRef = useRef<EnterpriseProfile>(draft);
  draftRef.current = draft;
  const stepRef = useRef<1 | 2 | 3>(step);
  stepRef.current = step;

  const langInfo = getLanguageInfo(language);
  const voiceSupported = isVoiceInputSupported();

  const locationHook = useDetectLocation({
    language,
    onDetected: ({ stateCode, stateName, district }) => {
      setDraft((prev) => ({ ...prev, stateCode, district }));
      setVoiceFeedback(`${locationHook.copy.detectedPrefix} ${district}, ${stateName}`);
    },
  });

  useEffect(() => {
    if (isOpen) {
      setDraft(profile);
      setStep(1);
      setVoiceFeedback(null);
    } else {
      stopRecRef.current?.();
      stopRecRef.current = null;
      stopSpeech();
      setVoiceActive(false);
    }
  }, [isOpen, profile]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const update = <K extends keyof EnterpriseProfile>(key: K, val: EnterpriseProfile[K]) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const handleFinish = (finalDraft?: EnterpriseProfile) => {
    stopRecRef.current?.();
    stopSpeech();
    onApplyProfile(finalDraft ?? draftRef.current);
    onClose();
  };

  const stepPromptText = (currentStep: 1 | 2 | 3) =>
    currentStep === 1
      ? 'Step 1: Say your business name, state, and sector. For example: Maharashtra food processing unit in Pune district.'
      : currentStep === 2
      ? 'Step 2: Say your enterprise tier, applicant category, and location zone. For example: Micro women owned rural unit.'
      : 'Step 3: Say your fixed capex, working capital, and expected year one sales. Or say Finish.';

  const startStepVoiceInterview = (targetStep: 1 | 2 | 3) => {
    stopRecRef.current?.();
    stopSpeech();

    if (!voiceSupported) {
      setVoiceFeedback('Speech recognition unavailable in this browser. Read the prompt and select options below.');
      speakText(stepPromptText(targetStep), langInfo.speechLang);
      return;
    }

    setVoiceActive(true);
    setVoiceFeedback(`Speaking Step ${targetStep} question (${langInfo.nativeName})...`);

    const beginListening = () => {
      setVoiceFeedback(`Listening (${langInfo.nativeName}) — Speak your details or say "Next" / "Finish"...`);
      stopRecRef.current = startVoiceRecognition(
        langInfo.speechLang,
        (transcript) => {
          const lower = transcript.trim().toLowerCase();
          if (/\b(finish|done|complete|calculate|submit|समाप्त|पूरा)\b/i.test(lower)) {
            const parsed = parseProfileVoiceCommand(transcript, draftRef.current);
            const nextDraft = parsed.matchedAny ? parsed.updatedProfile : draftRef.current;
            setDraft(nextDraft);
            speakText('Applying your MSME profile and calculating subsidies.', langInfo.speechLang);
            handleFinish(nextDraft);
            return;
          }
          if (/\b(back|previous|पीछे)\b/i.test(lower)) {
            const prevStep = stepRef.current === 3 ? 2 : 1;
            setStep(prevStep);
            setVoiceFeedback(`Moved back to Step ${prevStep}.`);
            return;
          }

          const parsed = parseProfileVoiceCommand(transcript, draftRef.current);
          if (parsed.matchedAny) {
            setDraft(parsed.updatedProfile);
            const summary = parsed.appliedChanges.join(', ');
            setVoiceFeedback(`Captured: ${summary}`);
            speakText(`Updated ${summary}`, langInfo.speechLang);
          } else if (stepRef.current === 1 && transcript.trim().length >= 3 && !/\bnext|continue|आगे\b/i.test(lower)) {
            setDraft((prev) => ({ ...prev, enterpriseName: transcript.trim() }));
            setVoiceFeedback(`Unit Name set to "${transcript.trim()}"`);
            speakText(`Enterprise name set to ${transcript.trim()}`, langInfo.speechLang);
          }

          if (/\b(next|continue|forward|आगे|अगला)\b/i.test(lower)) {
            const nextStep = stepRef.current === 1 ? 2 : 3;
            setStep(nextStep);
            setVoiceFeedback(`Moved to Step ${nextStep}.`);
          }
        },
        () => {
          setVoiceActive(false);
          stopRecRef.current = null;
        },
        (err) => {
          setVoiceActive(false);
          stopRecRef.current = null;
          setVoiceFeedback(`Voice stopped (${err}). Tap Voice Interview again or edit manually.`);
        }
      );
    };

    speakText(
      stepPromptText(targetStep),
      langInfo.speechLang,
      undefined,
      () => {
        beginListening();
      }
    );
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="3-Step MSME Guided Setup"
    >
      <div className="bg-white border border-stone-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Guided MSME Setup · Step {step} of 3
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5">
              {step === 1
                ? 'Where & what are you building?'
                : step === 2
                ? 'Ownership category & location zone'
                : 'Project outlay & projected turnover'}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (voiceActive) {
                  stopRecRef.current?.();
                  stopSpeech();
                  setVoiceActive(false);
                } else {
                  startStepVoiceInterview(step);
                }
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                voiceActive
                  ? 'bg-[#B91C1C] border-[#B91C1C] text-white animate-pulse'
                  : 'bg-emerald-50 border-emerald-300 text-[#15803D] hover:bg-emerald-100'
              }`}
            >
              {voiceActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{voiceActive ? 'Stop Voice' : `2-Way Voice Fill (${langInfo.nativeName})`}</span>
            </button>

            <button
              type="button"
              onClick={() => speakText(stepPromptText(step), langInfo.speechLang)}
              aria-label="Hear current step instructions"
              className="min-w-[38px] min-h-[38px] rounded-lg border border-stone-200 hover:bg-stone-50 flex items-center justify-center text-[#0F2A4A] cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close guided setup"
              className="min-w-[44px] min-h-[44px] rounded-lg hover:bg-stone-100 flex items-center justify-center text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {voiceFeedback && (
          <div className="px-6 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs font-medium text-emerald-950">
            {voiceFeedback}
          </div>
        )}

        {/* 3-Step Progress Bar */}
        <div className="grid grid-cols-3 h-1.5 bg-stone-100">
          <div className="bg-[#0F2A4A] transition-all" />
          <div className={`transition-all ${step >= 2 ? 'bg-[#0F2A4A]' : 'bg-transparent'}`} />
          <div className={`transition-all ${step >= 3 ? 'bg-[#15803D]' : 'bg-transparent'}`} />
        </div>

        {/* Step Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {step === 1 && (
            <>
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600">
                    Set State &amp; District automatically via GPS or pick below
                  </span>
                  <button
                    type="button"
                    disabled={locationHook.detecting}
                    onClick={() => void locationHook.detectLocation()}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-[#15803D] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {locationHook.detecting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {locationHook.detecting
                        ? locationHook.copy.detectingLabel
                        : locationHook.copy.buttonLabel}
                    </span>
                  </button>
                </div>

                {locationHook.error && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-950">
                    {locationHook.error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="wiz-name">
                      Enterprise / Unit Name
                    </label>
                    <input
                      id="wiz-name"
                      type="text"
                      value={draft.enterpriseName}
                      onChange={(e) => update('enterpriseName', e.target.value)}
                      placeholder="e.g. Sahyadri Agro Foods"
                      className="w-full h-11 px-3.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="wiz-state">
                      State / Union Territory (36)
                    </label>
                    <select
                      id="wiz-state"
                      value={draft.stateCode}
                      onChange={(e) => update('stateCode', e.target.value)}
                      className="w-full h-11 px-3 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                    >
                      {STATE_POLICIES.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name} {s.isUT ? '(UT)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="wiz-district">
                      District
                    </label>
                    <input
                      id="wiz-district"
                      type="text"
                      value={draft.district}
                      onChange={(e) => update('district', e.target.value)}
                      placeholder="e.g. Varanasi / Pune"
                      className="w-full h-11 px-3.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  Select Primary Sector
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SECTORS.map((sec) => {
                    const active = draft.sector === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => update('sector', sec)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0F2A4A] border-[#0F2A4A] text-white font-semibold'
                            : 'bg-[#F8F7F4] border-stone-200 text-slate-800 hover:bg-stone-100'
                        }`}
                      >
                        {sec}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">Udyam Enterprise Tier</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {TIERS.map((t) => {
                    const active = draft.tier === t.tier;
                    return (
                      <button
                        key={t.tier}
                        type="button"
                        onClick={() => update('tier', t.tier)}
                        className={`min-h-[56px] p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0F2A4A] border-[#0F2A4A] text-white'
                            : 'bg-[#F8F7F4] border-stone-200 text-slate-800 hover:bg-stone-100'
                        }`}
                      >
                        <div className="text-sm font-bold">{t.tier}</div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            active ? 'text-slate-200' : 'text-slate-500'
                          }`}
                        >
                          {t.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="wiz-cat">
                    Applicant Category
                  </label>
                  <select
                    id="wiz-cat"
                    value={draft.category}
                    onChange={(e) => update('category', e.target.value as ApplicantCategory)}
                    className="w-full h-11 px-3 text-sm bg-white border border-stone-300 rounded-xl"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="wiz-zone">
                    Location Zone
                  </label>
                  <select
                    id="wiz-zone"
                    value={draft.zone}
                    onChange={(e) => update('zone', e.target.value as LocationZone)}
                    className="w-full h-11 px-3 text-sm bg-white border border-stone-300 rounded-xl"
                  >
                    {ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <label htmlFor="wiz-capex">Fixed Capex (Plant, Machinery &amp; Shed)</label>
                  <span className="font-mono tabular-nums text-sm text-[#0F2A4A]">
                    ₹{draft.fixedCapexLakhs} Lakhs
                  </span>
                </div>
                <input
                  id="wiz-capex"
                  type="range"
                  min={2}
                  max={250}
                  step={1}
                  value={draft.fixedCapexLakhs}
                  onChange={(e) => update('fixedCapexLakhs', Number(e.target.value))}
                  className="w-full accent-[#0F2A4A] cursor-pointer"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <label htmlFor="wiz-wc">Working Capital Requirement</label>
                  <span className="font-mono tabular-nums text-sm text-[#0F2A4A]">
                    ₹{draft.workingCapitalLakhs} Lakhs
                  </span>
                </div>
                <input
                  id="wiz-wc"
                  type="range"
                  min={1}
                  max={100}
                  step={1}
                  value={draft.workingCapitalLakhs}
                  onChange={(e) => update('workingCapitalLakhs', Number(e.target.value))}
                  className="w-full accent-[#0F2A4A] cursor-pointer"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 flex items-center justify-between gap-4">
                <div>
                  <label
                    className="block text-xs font-semibold text-slate-700"
                    htmlFor="wiz-sales"
                  >
                    Projected Year-1 Annual Turnover (₹ Lakhs)
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Used for Nayak Committee WC &amp; 5-Yr DSCR projections
                  </span>
                </div>
                <input
                  id="wiz-sales"
                  type="number"
                  min={5}
                  max={2500}
                  value={draft.projectedYear1SalesLakhs}
                  onChange={(e) =>
                    update('projectedYear1SalesLakhs', Math.max(5, Number(e.target.value) || 5))
                  }
                  className="w-28 h-11 px-3 text-right font-mono tabular-nums text-sm font-semibold bg-white border border-stone-300 rounded-xl"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#F8F7F4] border-t border-stone-200 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-stone-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleFinish()}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Calculate My Subsidies</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
