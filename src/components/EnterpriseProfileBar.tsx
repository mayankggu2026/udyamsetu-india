import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Loader2,
  Mic,
  MicOff,
  Navigation,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  ApplicantCategory,
  EnterpriseOwnership,
  EnterpriseProfile,
  LanguageCode,
  LocationZone,
  MsmeSector,
  MsmeTier,
  StackingResult,
  UserMode,
} from '../types/msme';
import { STATE_POLICIES } from '../data/statePolicies';
import { DEMO_PRESETS } from '../data/demoPresets';
import { getLanguageInfo, getUiStrings } from '../data/languages';
import { normalizeOwnership, OWNERSHIP_OPTIONS } from '../data/schemeRules';
import { useDetectLocation } from '../hooks/useDetectLocation';
import {
  isVoiceInputSupported,
  speakText,
  startResilientVoiceInput,
  VoiceInputPhase,
  VoiceSessionHandle,
} from '../utils/speech';
import { parseProfileVoiceCommand } from '../utils/voiceProfileParser';
import { GuidedSetupModal } from './GuidedSetupModal';

interface EnterpriseProfileBarProps {
  profile: EnterpriseProfile;
  onChangeProfile: (updated: EnterpriseProfile) => void;
  stacking?: StackingResult;
  userMode: UserMode;
  onChangeUserMode: (mode: UserMode) => void;
  language: LanguageCode;
  onOpenLiveVoice?: () => void;
}

const TIERS: MsmeTier[] = ['Micro', 'Small', 'Medium'];
const SECTORS: MsmeSector[] = [
  'Manufacturing',
  'Services',
  'Trading / Retail',
  'Agri & Food Processing',
  'Textiles & Apparel',
  'EV & Green Energy',
  'IT & Electronics',
  'Handicrafts & Khadi',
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

export const EnterpriseProfileBar: React.FC<EnterpriseProfileBarProps> = ({
  profile,
  onChangeProfile,
  stacking,
  userMode,
  onChangeUserMode,
  language,
  onOpenLiveVoice,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [voicePhase, setVoicePhase] = useState<VoiceInputPhase>('idle');
  const [interimVoice, setInterimVoice] = useState('');
  const [voicePanelOpen, setVoicePanelOpen] = useState(false);
  const [lastTranscript, setLastTranscript] = useState('');
  const [appliedChanges, setAppliedChanges] = useState<string[]>([]);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [previousProfile, setPreviousProfile] = useState<EnterpriseProfile | null>(null);
  const [manualCommand, setManualCommand] = useState('');

  const stopRecRef = useRef<VoiceSessionHandle | null>(null);
  const profileRef = useRef<EnterpriseProfile>(profile);
  profileRef.current = profile;
  const isListening = voicePhase !== 'idle';

  const ui = getUiStrings(language);
  const langInfo = getLanguageInfo(language);
  const voiceSupported = isVoiceInputSupported();
  const currentState = STATE_POLICIES.find((s) => s.code === profile.stateCode) ?? STATE_POLICIES[0];

  const locationHook = useDetectLocation({
    language,
    onDetected: ({ stateCode, district }) => {
      onChangeProfile({
        ...profileRef.current,
        stateCode,
        district,
      });
    },
  });

  useEffect(() => {
    return () => {
      stopRecRef.current?.cancel();
      stopRecRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const update = <K extends keyof EnterpriseProfile>(key: K, value: EnterpriseProfile[K]) => {
    onChangeProfile({ ...profile, [key]: value });
  };

  const applySpokenOrTypedCommand = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    setLastTranscript(trimmed);
    setVoiceError(null);
    const current = profileRef.current;
    const result = parseProfileVoiceCommand(trimmed, current);
    if (result.matchedAny) {
      setPreviousProfile(current);
      onChangeProfile(result.updatedProfile);
      setAppliedChanges(result.appliedChanges);
      speakText(`Updated ${result.appliedChanges.join(', ')}`, langInfo.speechLang);
    } else {
      setAppliedChanges([]);
      setVoiceError(
        'No profile setting recognized. Try: "Set annual turnover to 80 lakhs and sector to food processing".'
      );
    }
  };

  const handleToggleVoice = () => {
    if (isListening) {
      stopRecRef.current?.stopAndSubmit();
      return;
    }

    setVoicePanelOpen(true);
    setVoiceError(null);
    setInterimVoice('');

    if (!voiceSupported) {
      setVoiceError(
        'Browser voice capture is unavailable here. Type a command below to update settings.'
      );
      return;
    }

    stopRecRef.current = startResilientVoiceInput({
      speechLang: langInfo.speechLang,
      languageCode: language,
      languageName: langInfo.englishName,
      nativeName: langInfo.nativeName,
      hintContext: 'Update MSME profile: state, district, sector, tier, capex, working capital, turnover',
      onPhaseChange: (p) => setVoicePhase(p),
      onInterim: (txt) => setInterimVoice(txt),
      onTranscript: (transcript) => {
        applySpokenOrTypedCommand(transcript);
      },
      onEnd: () => {
        setVoicePhase('idle');
        setInterimVoice('');
        stopRecRef.current = null;
      },
      onError: (err) => {
        setVoicePhase('idle');
        setInterimVoice('');
        stopRecRef.current = null;
        if (err === 'not-allowed') {
          setVoiceError('Microphone permission denied. Allow mic access or type a command below.');
        } else if (err === 'no-speech') {
          setVoiceError('No clear speech detected. Click Speak Profile and speak clearly.');
        } else {
          setVoiceError(`Voice error (${err}). You can also type a command below.`);
        }
      },
    });
  };

  const handleUndoVoice = () => {
    if (!previousProfile) return;
    onChangeProfile(previousProfile);
    setPreviousProfile(null);
    setAppliedChanges([]);
    setLastTranscript('');
    setVoiceError(null);
  };

  return (
    <>
      <section
        aria-label="Enterprise Profile Summary & Quick Actions"
        className="no-print bg-white border-b border-stone-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
          {/* Compact Single-Row Summary Strip */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 text-balance">
                  {profile.enterpriseName || 'New MSME Unit'}
                </h1>
                <span className="text-xs font-medium text-[#0F2A4A]">
                  {profile.district ? `${profile.district}, ` : ''}
                  {currentState.name} ({currentState.isUT ? 'UT' : 'State'}) · {profile.zone}
                </span>
                <button
                  type="button"
                  disabled={locationHook.detecting}
                  onClick={() => void locationHook.detectLocation()}
                  className="min-h-[28px] px-2 py-0.5 rounded-md border border-stone-300 bg-[#F8F7F4] hover:bg-stone-100 text-[11px] font-semibold text-[#0F2A4A] inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  {locationHook.detecting ? (
                    <Loader2 className="w-3 h-3 animate-spin text-[#15803D]" aria-hidden="true" />
                  ) : (
                    <Navigation className="w-3 h-3 text-[#15803D]" aria-hidden="true" />
                  )}
                  <span>
                    {locationHook.detecting
                      ? locationHook.copy.detectingLabel
                      : locationHook.copy.buttonLabel}
                  </span>
                </button>
              </div>
              {locationHook.error && (
                <p className="text-[11px] text-[#B45309] font-medium mt-0.5">{locationHook.error}</p>
              )}
              <p className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">
                <span className="font-sans">{profile.tier}</span> ·{' '}
                <span className="font-sans">{profile.sector}</span> ·{' '}
                <span className="font-sans">
                  {normalizeOwnership(profile.ownership, profile.category, profile.fixedCapexLakhs)}
                </span>{' '}
                · <span className="font-sans">{profile.category}</span> · Capex ₹
                {profile.fixedCapexLakhs}L · WC ₹{profile.workingCapitalLakhs}L · Sales ₹
                {profile.projectedYear1SalesLakhs}L/yr
                {stacking
                  ? ` · Net Loan ₹${stacking.totalBankExposureLakhs.toFixed(2)}L · Equity ${stacking.promoterContributionPercent}%`
                  : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Self vs Advisor Mode Toggle */}
              <div
                className="inline-flex items-center p-1 bg-[#F8F7F4] border border-stone-200 rounded-lg"
                role="group"
                aria-label="Operating Mode"
              >
                <button
                  type="button"
                  onClick={() => onChangeUserMode('self')}
                  className={`min-h-[36px] sm:min-h-[30px] px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    userMode === 'self'
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {ui.selfMode}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeUserMode('advisor')}
                  className={`min-h-[36px] sm:min-h-[30px] px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 cursor-pointer ${
                    userMode === 'advisor'
                      ? 'bg-[#0F2A4A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{ui.advisorMode}</span>
                </button>
              </div>

              {/* Demo Presets Dropdown */}
              <select
                aria-label="Load Multi-State Demo Preset"
                value=""
                onChange={(e) => {
                  const preset = DEMO_PRESETS.find((p) => p.id === e.target.value);
                  if (preset) onChangeProfile({ ...preset.profile });
                }}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium bg-[#F8F7F4] border border-stone-200 rounded-lg text-slate-800 focus:outline-none focus:border-[#0F2A4A] cursor-pointer max-w-[205px]"
              >
                <option value="" disabled>
                  Demo Presets...
                </option>
                {DEMO_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>

              {/* Prominent Voice Profile Update Button */}
              <button
                type="button"
                onClick={handleToggleVoice}
                aria-pressed={isListening}
                aria-label={isListening ? 'Stop voice command' : 'Update profile with voice command'}
                className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isListening
                    ? 'border-[#B91C1C] bg-red-50 text-[#B91C1C] animate-pulse'
                    : 'border-emerald-300 bg-emerald-50 text-[#15803D] hover:bg-emerald-100/80'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {voicePhase === 'recording-fallback'
                    ? ui.recordingFallback
                    : voicePhase === 'transcribing'
                    ? ui.transcribing
                    : isListening
                    ? ui.tapStopSend
                    : ui.speakProfile}
                </span>
              </button>

              {/* Guided Setup Wizard Trigger */}
              <button
                type="button"
                onClick={() => setWizardOpen(true)}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-semibold border border-stone-200 bg-[#F8F7F4] hover:bg-stone-100 rounded-lg text-[#0F2A4A] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{ui.guidedSetup}</span>
              </button>

              {/* 1-Click Edit Profile Slide-Over Trigger */}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 text-xs font-semibold bg-[#0F2A4A] hover:bg-[#163A63] text-white rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{ui.editProfile}</span>
              </button>
            </div>
          </div>

          {/* Web Speech API + MediaRecorder Fallback Command Strip */}
          {(isListening || voicePanelOpen) && (
            <div className="mt-3 p-3 rounded-xl bg-[#F8F7F4] border border-stone-200 flex flex-col gap-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="text-xs text-slate-700">
                  {isListening ? (
                    <span className="font-medium text-[#0F2A4A]">
                      {voicePhase === 'recording-fallback'
                        ? ui.recordingFallback
                        : voicePhase === 'transcribing'
                        ? ui.transcribing
                        : `${ui.simpleListening} (${langInfo.nativeName})`}
                      {interimVoice && ` — "${interimVoice}"`}
                    </span>
                  ) : appliedChanges.length > 0 ? (
                    <span>
                      <span className="font-semibold text-[#15803D]">Updated:</span>{' '}
                      {appliedChanges.join(' · ')}{' '}
                      {lastTranscript && (
                        <span className="text-slate-500">(&ldquo;{lastTranscript}&rdquo;)</span>
                      )}
                    </span>
                  ) : voiceError ? (
                    <span className="text-[#B45309] font-medium">{voiceError}</span>
                  ) : (
                    <span className="text-slate-600">
                      Say or type updates for {ui.salesLabel}, {ui.capexLabel}, {ui.wcLabel}, {ui.sectorLabel}, {ui.stateLabel}, or {ui.zoneLabel}.
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {onOpenLiveVoice && (
                    <button
                      type="button"
                      onClick={() => {
                        stopRecRef.current?.cancel();
                        setVoicePhase('idle');
                        setVoicePanelOpen(false);
                        onOpenLiveVoice();
                      }}
                      className="min-h-[36px] px-2.5 py-1 text-xs font-semibold text-[#15803D] border border-emerald-300 bg-white rounded-md hover:bg-emerald-50 cursor-pointer whitespace-nowrap"
                    >
                      {ui.voiceAdvisor}
                    </button>
                  )}
                  {previousProfile && (
                    <button
                      type="button"
                      onClick={handleUndoVoice}
                      className="min-h-[36px] px-2.5 py-1 text-xs font-medium text-[#0F2A4A] border border-stone-200 bg-white rounded-md hover:bg-stone-50 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Undo
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      stopRecRef.current?.cancel();
                      setVoicePhase('idle');
                      setVoicePanelOpen(false);
                    }}
                    aria-label="Close voice command panel"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  applySpokenOrTypedCommand(manualCommand);
                  setManualCommand('');
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={manualCommand}
                  onChange={(e) => setManualCommand(e.target.value)}
                  placeholder='Type or speak: "Set annual turnover to 1.2 crore and sector to textiles"'
                  aria-label="Voice or text command for enterprise profile"
                  className="flex-1 h-10 sm:h-9 px-3 text-xs bg-white border border-stone-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#0F2A4A]"
                />
                <button
                  type="submit"
                  className="min-h-[40px] sm:min-h-[36px] px-3.5 rounded-lg bg-[#0F2A4A] text-white text-xs font-medium hover:bg-[#163A63] cursor-pointer"
                >
                  Apply
                </button>
              </form>
            </div>
          )}
        </div>
      </section>

      {/* Slide-Over Edit Profile Drawer */}
      {drawerOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Enterprise Profile Parameters"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="w-full max-w-lg bg-white h-full border-l border-stone-200 shadow-2xl flex flex-col">
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Enterprise Parameters
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Changes recalculate Central + {currentState.name} subsidies &amp; 5-Yr DPR live.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close profile editor"
                className="min-w-[44px] min-h-[44px] rounded-lg hover:bg-stone-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Group 1: Location & Classification */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#0F2A4A] uppercase tracking-wider">
                    1. State, Sector &amp; Eligibility
                  </div>
                  <button
                    type="button"
                    disabled={locationHook.detecting}
                    onClick={() => void locationHook.detectLocation()}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-[#15803D] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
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

                {locationHook.detected && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-[#15803D]">
                    {locationHook.copy.detectedPrefix}: {locationHook.detected.district},{' '}
                    {locationHook.detected.stateName}
                  </div>
                )}

                {locationHook.error && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-950">
                    {locationHook.error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="prof-state">
                    State / Union Territory (36)
                  </label>
                  <select
                    id="prof-state"
                    value={profile.stateCode}
                    onChange={(e) => update('stateCode', e.target.value)}
                    className="w-full h-11 px-3 text-sm bg-white border border-stone-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#0F2A4A]"
                  >
                    <optgroup label="28 States">
                      {STATE_POLICIES.filter((s) => !s.isUT).map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="8 Union Territories">
                      {STATE_POLICIES.filter((s) => s.isUT).map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name} (UT)
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="prof-zone">
                      Location Zone
                    </label>
                    <select
                      id="prof-zone"
                      value={profile.zone}
                      onChange={(e) => update('zone', e.target.value as LocationZone)}
                      className="w-full h-11 px-3 text-sm bg-white border border-stone-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#0F2A4A]"
                    >
                      {ZONES.map((z) => (
                        <option key={z} value={z}>
                          {z === 'Industrial Park'
                            ? `Industrial Park (${currentState.industrialParkName.split(' ')[0]})`
                            : z}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="prof-sector">
                      MSME Sector
                    </label>
                    <select
                      id="prof-sector"
                      value={profile.sector}
                      onChange={(e) => update('sector', e.target.value as MsmeSector)}
                      className="w-full h-11 px-3 text-sm bg-white border border-stone-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#0F2A4A]"
                    >
                      {SECTORS.map((sec) => (
                        <option key={sec} value={sec}>
                          {sec}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="prof-cat">
                      Applicant Category
                    </label>
                    <select
                      id="prof-cat"
                      value={profile.category}
                      onChange={(e) => update('category', e.target.value as ApplicantCategory)}
                      className="w-full h-11 px-3 text-sm bg-white border border-stone-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#0F2A4A]"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="prof-ownership">
                      Firm Ownership / Structure
                    </label>
                    <select
                      id="prof-ownership"
                      value={normalizeOwnership(
                        profile.ownership,
                        profile.category,
                        profile.fixedCapexLakhs
                      )}
                      onChange={(e) =>
                        update('ownership', e.target.value as EnterpriseOwnership)
                      }
                      className="w-full h-11 px-3 text-sm bg-white border border-stone-300 rounded-xl text-slate-900 focus:outline-none focus:border-[#0F2A4A]"
                    >
                      {OWNERSHIP_OPTIONS.map((own) => (
                        <option key={own} value={own}>
                          {own}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-600 mb-1">Udyam Tier</span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-[#F8F7F4] border border-stone-200 rounded-xl h-11">
                    {TIERS.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => update('tier', t)}
                        className={`text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                          profile.tier === t
                            ? 'bg-white text-[#0F2A4A] shadow-xs font-semibold'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Group 2: Financial Outlay */}
              <div className="pt-4 border-t border-stone-200 space-y-4">
                <div className="text-xs font-bold text-[#0F2A4A] uppercase tracking-wider">
                  2. Project Cost &amp; Turnover
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="prof-capex">
                    Fixed Capex (₹ Lakhs):{' '}
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      ₹{profile.fixedCapexLakhs}L
                    </span>
                  </label>
                  <div className="flex items-center gap-2.5 h-11">
                    <input
                      id="prof-capex"
                      type="range"
                      min={2}
                      max={250}
                      step={1}
                      value={profile.fixedCapexLakhs}
                      onChange={(e) => update('fixedCapexLakhs', Number(e.target.value))}
                      className="flex-1 accent-[#0F2A4A] cursor-pointer"
                    />
                    <input
                      type="number"
                      aria-label="Fixed Capex in Lakhs"
                      min={1}
                      max={1000}
                      value={profile.fixedCapexLakhs}
                      onChange={(e) =>
                        update('fixedCapexLakhs', Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-20 h-10 px-2 text-right font-mono tabular-nums text-sm border border-stone-300 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="prof-wc">
                    Working Capital (₹ Lakhs):{' '}
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      ₹{profile.workingCapitalLakhs}L
                    </span>
                  </label>
                  <div className="flex items-center gap-2.5 h-11">
                    <input
                      id="prof-wc"
                      type="range"
                      min={1}
                      max={100}
                      step={1}
                      value={profile.workingCapitalLakhs}
                      onChange={(e) => update('workingCapitalLakhs', Number(e.target.value))}
                      className="flex-1 accent-[#0F2A4A] cursor-pointer"
                    />
                    <input
                      type="number"
                      aria-label="Working Capital in Lakhs"
                      min={0}
                      max={500}
                      value={profile.workingCapitalLakhs}
                      onChange={(e) =>
                        update('workingCapitalLakhs', Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-20 h-10 px-2 text-right font-mono tabular-nums text-sm border border-stone-300 rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="prof-sales">
                      Projected Year-1 Sales (₹ Lakhs)
                    </label>
                    <input
                      id="prof-sales"
                      type="number"
                      min={5}
                      max={2500}
                      value={profile.projectedYear1SalesLakhs}
                      onChange={(e) =>
                        update('projectedYear1SalesLakhs', Math.max(5, Number(e.target.value) || 5))
                      }
                      className="w-full h-11 px-3 font-mono tabular-nums text-sm border border-stone-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="prof-margin">
                      Promoter Contribution % (Blank = Auto Rule)
                    </label>
                    <input
                      id="prof-margin"
                      type="number"
                      min={5}
                      max={50}
                      step={0.5}
                      placeholder={
                        stacking ? `Auto (${stacking.promoterContributionPercent}%)` : 'Auto'
                      }
                      value={profile.promoterContributionPctOverride ?? ''}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        if (!raw) {
                          update('promoterContributionPctOverride', undefined);
                        } else {
                          const num = Number(raw);
                          if (Number.isFinite(num)) {
                            update(
                              'promoterContributionPctOverride',
                              Math.min(50, Math.max(5, num))
                            );
                          }
                        }
                      }}
                      className="w-full h-11 px-3 font-mono tabular-nums text-sm border border-stone-300 rounded-xl"
                    />
                  </div>
                </div>
              </div>

              {/* Group 3: Unit & Registration Details (always editable cleanly inside drawer) */}
              <div className="pt-4 border-t border-stone-200 space-y-3">
                <div className="text-xs font-bold text-[#0F2A4A] uppercase tracking-wider">
                  3. DPR &amp; Registration Details
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="prof-unit">
                      Enterprise / Unit Name
                    </label>
                    <input
                      id="prof-unit"
                      type="text"
                      value={profile.enterpriseName}
                      onChange={(e) => update('enterpriseName', e.target.value)}
                      className="w-full h-10 px-3 text-sm border border-stone-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="prof-promoter">
                      Promoter / Applicant Name
                    </label>
                    <input
                      id="prof-promoter"
                      type="text"
                      value={profile.promoterName}
                      onChange={(e) => update('promoterName', e.target.value)}
                      className="w-full h-10 px-3 text-sm border border-stone-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="prof-district">
                      District Name
                    </label>
                    <input
                      id="prof-district"
                      type="text"
                      value={profile.district}
                      onChange={(e) => update('district', e.target.value)}
                      className="w-full h-10 px-3 text-sm border border-stone-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="prof-udyam">
                      Udyam Number (Optional)
                    </label>
                    <input
                      id="prof-udyam"
                      type="text"
                      placeholder="UDYAM-XX-00-0000000"
                      value={profile.existingUdyamNumber}
                      onChange={(e) => update('existingUdyamNumber', e.target.value)}
                      className="w-full h-10 px-3 font-mono text-xs border border-stone-300 rounded-xl"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-4 bg-[#F8F7F4] border-t border-stone-200 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setWizardOpen(true);
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-xs font-medium text-[#0F2A4A] hover:bg-stone-50 flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ui.guidedSetup}</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{ui.done}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <GuidedSetupModal
        isOpen={wizardOpen}
        onClose={() => setWizardOpen(false)}
        profile={profile}
        language={language}
        onApplyProfile={onChangeProfile}
      />
    </>
  );
};
