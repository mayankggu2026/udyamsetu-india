import { menuCopy } from './data/menuCopy';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, LayoutGrid, MicOff, X } from 'lucide-react';
import { User } from 'firebase/auth';
import { DEMO_PRESETS } from './data/demoPresets';
import { resolveLanguageSupport } from './data/languages';
import {
  DEFAULT_SCHEME_RULES,
  normalizeOwnership,
  SchemeRuleParameters,
} from './data/schemeRules';
import { getStatePolicy } from './data/statePolicies';
import { getVoiceHomeCopy, PRIVACY_NOTE_EN } from './data/voiceHomeCopy';
import { toL3 } from './data/homeL10n';
import { useMicPermission } from './hooks/useMicPermission';
import { ActiveModule, EnterpriseProfile, LanguageCode, UserMode } from './types/msme';
import { calculatePolicyStack, generateDprProjections } from './utils/calculations';
import { buildShareUrl, copyTextToClipboard, parseShareUrl } from './utils/shareConfig';
import {
  CloudDossierRecord,
  createClientDossier,
  deleteClientDossier,
  ensureAdvisorProfile,
  signInWithGoogle,
  signOutUser,
  subscribeAuthState,
  subscribeClientDossiers,
  updateClientDossier,
} from './firebase';
import { Header } from './components/Header';
import { LanguageModal } from './components/LanguageModal';
import { EnterpriseProfileBar } from './components/EnterpriseProfileBar';
import { JourneyStepper, StepCompletionMap } from './components/JourneyStepper';
import { MobileBottomNav } from './components/MobileBottomNav';
import { VoiceAssistantFab } from './components/VoiceAssistantFab';
import { VoiceHomeScreen } from './components/VoiceHomeScreen';
import { AssumptionsPanel } from './components/AssumptionsPanel';

// Heavy tools load only when opened, so the voice home screen starts fast on slow phones.
const Module0IdeaBlueprint = lazy(() => import('./components/Module0IdeaBlueprint').then((m) => ({ default: m.Module0IdeaBlueprint })));
const Module1PolicyStacker = lazy(() => import('./components/Module1PolicyStacker').then((m) => ({ default: m.Module1PolicyStacker })));
const Module2DprGenerator = lazy(() => import('./components/Module2DprGenerator').then((m) => ({ default: m.Module2DprGenerator })));
const Module3ComplianceAuditor = lazy(() => import('./components/Module3ComplianceAuditor').then((m) => ({ default: m.Module3ComplianceAuditor })));
const Module4LegalShield = lazy(() => import('./components/Module4LegalShield').then((m) => ({ default: m.Module4LegalShield })));
const Module5LiveRadar = lazy(() => import('./components/Module5LiveRadar').then((m) => ({ default: m.Module5LiveRadar })));
const CloudDossierDrawer = lazy(() => import('./components/CloudDossierDrawer').then((m) => ({ default: m.CloudDossierDrawer })));
const DpiRoadmapModal = lazy(() => import('./components/DpiRoadmapModal').then((m) => ({ default: m.DpiRoadmapModal })));
const LiveVoiceAdvisorModal = lazy(() => import('./components/LiveVoiceAdvisorModal').then((m) => ({ default: m.LiveVoiceAdvisorModal })));
const AskExpertModal = lazy(() => import('./components/AskExpertModal').then((m) => ({ default: m.AskExpertModal })));
const VoiceOnlySimpleMode = lazy(() => import('./components/VoiceOnlySimpleMode').then((m) => ({ default: m.VoiceOnlySimpleMode })));

function ToolLoading() {
  return (
    <div role="status" aria-live="polite" className="p-8 text-center text-sm text-slate-500">
      Loading…
    </div>
  );
}

const STORAGE_KEY = 'udyamsetu_workspace_v1';

interface SavedMilestones {
  auditedDpr: boolean;
  verifiedDocument: boolean;
  openedLegal: boolean;
  exploredRadar: boolean;
}

const DEFAULT_MILESTONES: SavedMilestones = {
  auditedDpr: false,
  verifiedDocument: false,
  openedLegal: false,
  exploredRadar: false,
};

function loadSavedWorkspace(): {
  profile?: EnterpriseProfile;
  language?: LanguageCode;
  userMode?: UserMode;
  milestones?: Partial<SavedMilestones>;
} | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const FOOTER_TEXT = {
  privacy: {
    en: PRIVACY_NOTE_EN,
    hi: 'हम आपका आधार या पैन सेव नहीं करते।',
    mr: 'आम्ही तुमचे आधार किंवा पॅन साठवत नाही.',
  },
  roadmap: {
    en: 'Live AI vs. Production DPI Roadmap',
    hi: 'लाइव AI बनाम प्रोडक्शन रोडमैप',
    mr: 'लाइव्ह AI विरुद्ध प्रोडक्शन आराखडा',
  },
  indicative: {
    en: 'Indicative appraisal figures per Central, State & RBI norms; confirm sanction terms with DIC & Lending Bank. Scheme data is built into this app (version of 12 Dec 2026), not a live feed.',
    hi: 'ये अनुमानित आँकड़े हैं; मंज़ूरी की शर्तें DIC और अपने बैंक से पक्की कर लें। योजना की जानकारी इस ऐप में बनी हुई है (12 दिसंबर 2026 का संस्करण), लाइव फ़ीड नहीं।',
    mr: 'हे अंदाजे आकडे आहेत; मंजुरीच्या अटी DIC आणि तुमच्या बँकेकडून पक्क्या करून घ्या. योजनांची माहिती या अॅपमध्येच आहे (१२ डिसेंबर २०२६ ची आवृत्ती), थेट फीड नाही.',
  },
};

export default function App() {
  const initialShared = useMemo(() => parseShareUrl(DEMO_PRESETS[0].profile), []);
  const savedWorkspace = useMemo(() => (initialShared ? null : loadSavedWorkspace()), [initialShared]);

  const [activeModule, setActiveModule] = useState<ActiveModule>(
    initialShared?.activeModule ?? 'idea'
  );
  const [language, setLanguage] = useState<LanguageCode>(
    initialShared?.language ?? savedWorkspace?.language ?? 'en'
  );
  const [languageModalOpen, setLanguageModalOpen] = useState(false);

  // Screen readers and search engines need the page language to match what is shown.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const [cloudDrawerOpen, setCloudDrawerOpen] = useState(false);
  const [dpiModalOpen, setDpiModalOpen] = useState(false);
  const [liveVoiceOpen, setLiveVoiceOpen] = useState(false);
  const [askExpertOpen, setAskExpertOpen] = useState(false);
  const [simpleVoiceMode, setSimpleVoiceMode] = useState<boolean>(false);
  const [advancedToolsOpen, setAdvancedToolsOpen] = useState<boolean>(Boolean(initialShared));
  const [judgeDemoTriggerCount, setJudgeDemoTriggerCount] = useState<number>(0);
  const [judgeDemoVariant, setJudgeDemoVariant] = useState<'mr60' | 'hi115'>('mr60');
  const [ideaReady, setIdeaReady] = useState(false);
  const [userMode, setUserMode] = useState<UserMode>(
    initialShared?.userMode ?? savedWorkspace?.userMode ?? 'self'
  );
  const [profile, setProfile] = useState<EnterpriseProfile>(() => {
    const raw =
      initialShared?.profile ?? savedWorkspace?.profile ?? { ...DEMO_PRESETS[0].profile };
    return {
      ...raw,
      ownership: normalizeOwnership(raw.ownership, raw.category, raw.fixedCapexLakhs),
    };
  });
  const [schemeRules, setSchemeRules] = useState<SchemeRuleParameters>(DEFAULT_SCHEME_RULES);
  const [milestones, setMilestones] = useState<SavedMilestones>({
    ...DEFAULT_MILESTONES,
    ...(savedWorkspace?.milestones ?? {}),
  });

  // Firebase Auth & Cloud Dossiers state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudDossiers, setCloudDossiers] = useState<CloudDossierRecord[]>([]);
  const [activeDossierId, setActiveDossierId] = useState<string | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);

  const micPermission = useMicPermission(language);

  const handleOpenLiveVoice = async () => {
    if (micPermission.status === 'granted') {
      setLiveVoiceOpen(true);
      return;
    }
    const granted = await micPermission.requestMicPermission();
    if (granted) {
      setLiveVoiceOpen(true);
    }
  };

  const handleOpenSimpleVoiceMode = async () => {
    if (micPermission.status !== 'granted') {
      await micPermission.requestMicPermission();
    }
    setSimpleVoiceMode(true);
  };

  useEffect(() => {
    const unsubscribe = subscribeAuthState((user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setCloudDossiers([]);
        setActiveDossierId(null);
        setCloudSyncError(null);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    setCloudSyncError(null);
    const unsubscribe = subscribeClientDossiers(
      firebaseUser.uid,
      (items) => {
        setCloudDossiers(items);
      },
      (err) => {
        setCloudSyncError(err.message);
      }
    );
    return unsubscribe;
  }, [authReady, firebaseUser]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ profile, language, userMode, milestones })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [profile, language, userMode, milestones]);

  useEffect(() => {
    if (activeModule === 'legal' && !milestones.openedLegal) {
      setMilestones((prev) => ({ ...prev, openedLegal: true }));
    } else if (activeModule === 'radar' && !milestones.exploredRadar) {
      setMilestones((prev) => ({ ...prev, exploredRadar: true }));
    }
  }, [activeModule, milestones.openedLegal, milestones.exploredRadar]);

  const statePolicy = useMemo(() => getStatePolicy(profile.stateCode), [profile.stateCode]);
  const stacking = useMemo(
    () => calculatePolicyStack(profile, statePolicy, schemeRules),
    [profile, statePolicy, schemeRules]
  );
  const dpr = useMemo(
    () => generateDprProjections(profile, stacking, statePolicy),
    [profile, stacking, statePolicy]
  );

  const completedSteps: StepCompletionMap = useMemo(
    () => ({
      idea: ideaReady,
      stacker: true,
      dpr: dpr.minimumDscr >= 1.25 || milestones.auditedDpr,
      compliance: milestones.verifiedDocument,
      legal: milestones.openedLegal,
      radar: milestones.exploredRadar,
    }),
    [ideaReady, dpr.minimumDscr, milestones]
  );

  const handleApplyStateFromRadar = (stateCode: string) => {
    setProfile((prev) => ({ ...prev, stateCode }));
    setActiveModule('stacker');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleShareConfiguration = async (): Promise<boolean> => {
    const shareUrl = buildShareUrl({
      profile,
      activeModule,
      language,
      userMode,
    });
    window.history.replaceState(null, '', shareUrl);
    return copyTextToClipboard(shareUrl);
  };

  const handleGoogleSignIn = async () => {
    const user = await signInWithGoogle();
    await ensureAdvisorProfile(user, userMode);
  };

  const handleSaveNewDossier = async (label: string) => {
    if (!firebaseUser) return;
    const newId = await createClientDossier(firebaseUser, {
      clientLabel: label,
      profile,
      userMode,
      language,
      milestones,
      totalCombinedBenefitLakhs: stacking.totalCombinedBenefitLakhs,
      averageDscr: dpr.averageDscr,
    });
    setActiveDossierId(newId);
  };

  const handleUpdateActiveDossier = async () => {
    if (!firebaseUser || !activeDossierId) return;
    const existing = cloudDossiers.find((d) => d.id === activeDossierId);
    const label =
      existing?.clientLabel ||
      (profile.enterpriseName ? `${profile.enterpriseName} (${profile.stateCode})` : `${profile.sector} Unit`);
    await updateClientDossier(firebaseUser, activeDossierId, {
      clientLabel: label,
      profile,
      userMode,
      language,
      milestones,
      totalCombinedBenefitLakhs: stacking.totalCombinedBenefitLakhs,
      averageDscr: dpr.averageDscr,
    });
  };

  const handleLoadDossier = (dossier: CloudDossierRecord) => {
    setProfile({
      enterpriseName: dossier.enterpriseName,
      promoterName: dossier.promoterName,
      stateCode: dossier.stateCode,
      district: dossier.district,
      zone: dossier.zone,
      category: dossier.category,
      tier: dossier.tier,
      sector: dossier.sector,
      ownership: normalizeOwnership(undefined, dossier.category, dossier.fixedCapexLakhs),
      fixedCapexLakhs: dossier.fixedCapexLakhs,
      workingCapitalLakhs: dossier.workingCapitalLakhs,
      projectedYear1SalesLakhs: dossier.projectedYear1SalesLakhs,
      loanTenureYears: dossier.loanTenureYears,
      interestRatePercent: dossier.interestRatePercent,
      existingUdyamNumber: dossier.existingUdyamNumber,
      existingGstin: dossier.existingGstin,
    });
    setUserMode(dossier.userMode);
    setLanguage(dossier.language);
    setMilestones({
      auditedDpr: dossier.auditedDpr,
      verifiedDocument: dossier.verifiedDocument,
      openedLegal: dossier.openedLegal,
      exploredRadar: dossier.exploredRadar,
    });
    setActiveDossierId(dossier.id);
  };

  const handleDeleteDossier = async (dossierId: string) => {
    if (!firebaseUser) return;
    await deleteClientDossier(firebaseUser.uid, dossierId);
    if (activeDossierId === dossierId) {
      setActiveDossierId(null);
    }
  };

  // R7-8: the microphone notice sits at the top (never over an advisor answer) and goes away by itself after a few seconds.
  const dismissMicToastRef = useRef(micPermission.dismissToast);
  dismissMicToastRef.current = micPermission.dismissToast;
  const micToastVisible = Boolean(micPermission.toast?.visible);
  useEffect(() => {
    if (!micToastVisible) return;
    const id = window.setTimeout(() => dismissMicToastRef.current(), 9000);
    return () => window.clearTimeout(id);
  }, [micToastVisible]);

  const micToastElement = micPermission.toast?.visible ? (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed top-2 left-2 right-2 sm:left-auto sm:right-6 sm:top-4 z-50 sm:max-w-sm rounded-xl bg-white border-2 border-[#B45309]/40 shadow-lg p-3 flex items-start gap-2.5"
    >
      <div className="w-9 h-9 rounded-lg bg-amber-100 text-[#B45309] flex items-center justify-center shrink-0 mt-0.5">
        <MicOff className="w-4 h-4" aria-hidden="true" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs sm:text-sm font-bold text-[#0F172A]">
          {micPermission.toast.title}
        </div>
        <p className="text-xs text-slate-600 mt-0.5 leading-snug">
          {micPermission.toast.message}
        </p>
        <div className="flex items-center gap-2 mt-2.5">
          <button
            type="button"
            disabled={micPermission.requesting}
            onClick={() => void micPermission.requestMicPermission()}
            className="min-h-[44px] px-3.5 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            {micPermission.toast.actionLabel}
          </button>
          <button
            type="button"
            onClick={micPermission.dismissToast}
            className="min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-stone-100 cursor-pointer"
          >
            {menuCopy(language).dismiss}
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={micPermission.dismissToast}
        aria-label={menuCopy(language).dismiss}
        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-stone-100 cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  ) : null;

  const askExpertModalElement = askExpertOpen ? (
    <Suspense fallback={null}>
    <AskExpertModal
      isOpen={askExpertOpen}
      onClose={() => setAskExpertOpen(false)}
      profile={profile}
      statePolicy={statePolicy}
      language={language}
      activeModule={activeModule}
      userMode={userMode}
      firebaseUser={firebaseUser}
      onOpenCloudDrawer={() => {
        setAskExpertOpen(false);
        setSimpleVoiceMode(false);
        setCloudDrawerOpen(true);
      }}
    />
    </Suspense>
  ) : null;

  if (simpleVoiceMode) {
    return (
      <>
        <Suspense fallback={<ToolLoading />}>
        <VoiceOnlySimpleMode
          profile={profile}
          onChangeProfile={setProfile}
          userMode={userMode}
          onChangeUserMode={setUserMode}
          language={language}
          onOpenLanguageModal={() => setLanguageModalOpen(true)}
          onExitSimpleMode={() => setSimpleVoiceMode(false)}
          onShareConfiguration={handleShareConfiguration}
          onOpenAskExpert={() => setAskExpertOpen(true)}
        />
        </Suspense>
        <LanguageModal
          isOpen={languageModalOpen}
          currentLanguage={language}
          onSelectLanguage={setLanguage}
          onClose={() => setLanguageModalOpen(false)}
        />
        {askExpertModalElement}
        {micToastElement}
      </>
    );
  }

  const homeCopy = useMemo(() => getVoiceHomeCopy(language), [language]);
  const langSupport = resolveLanguageSupport(language);

  const openAdvancedModule = (mod?: ActiveModule) => {
    if (mod) {
      setActiveModule(mod);
    }
    setAdvancedToolsOpen(true);
    window.setTimeout(() => {
      document.getElementById('advanced-tools')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  return (
    <div className={`min-h-screen flex flex-col bg-[#F8F7F4] text-[#0F172A] ${advancedToolsOpen ? 'pb-16 lg:pb-0' : ''}`}>
      <Header
        activeModule={activeModule}
        onSelectModule={(mod) => openAdvancedModule(mod)}
        language={language}
        onOpenLanguageModal={() => setLanguageModalOpen(true)}
        onShareConfiguration={handleShareConfiguration}
        isSignedIn={Boolean(firebaseUser)}
        dossierCount={cloudDossiers.length}
        onOpenCloudDrawer={() => setCloudDrawerOpen(true)}
        onOpenLiveVoice={() => void handleOpenLiveVoice()}
        onOpenSimpleMode={() => void handleOpenSimpleVoiceMode()}
        onOpenAskExpert={() => setAskExpertOpen(true)}
        onStartJudgeDemo={() => {
          setJudgeDemoVariant('mr60');
          setJudgeDemoTriggerCount((c) => c + 1);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onStartJudgeDemoHindi={() => {
          setJudgeDemoVariant('hi115');
          setJudgeDemoTriggerCount((c) => c + 1);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAdvancedTools={() => openAdvancedModule()}
      />

      {langSupport.isFallback && langSupport.fallbackNotice && (
        <div className="no-print max-w-4xl w-full mx-auto px-4 sm:px-6 pt-3">
          <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <span>{langSupport.fallbackNotice}</span>
            <button
              type="button"
              onClick={() => setLanguageModalOpen(true)}
              className="font-semibold text-[#0F2A4A] hover:underline cursor-pointer shrink-0"
            >
              {langSupport.requested.nativeName}
            </button>
          </div>
        </div>
      )}

      {/* Voice-First Mobile Home Screen & 5-Card Guided Flow */}
      <VoiceHomeScreen
        profile={profile}
        onChangeProfile={setProfile}
        statePolicy={statePolicy}
        stacking={stacking}
        dpr={dpr}
        schemeRules={schemeRules}
        language={language}
        onSelectLanguage={setLanguage}
        onOpenDetailModule={(mod) => openAdvancedModule(mod)}
        demoTriggerCount={judgeDemoTriggerCount}
        demoVariant={judgeDemoVariant}
      />

      {/* Advanced Tools Section (All 6 existing tabs preserved intact below the clean home screen) */}
      <section
        id="advanced-tools"
        aria-label={menuCopy(language).advancedToolsAria}
        className="border-t border-dashed border-stone-300 bg-transparent mt-4"
      >
        <div className="no-print w-full max-w-4xl mx-auto px-4 sm:px-6 py-3 flex flex-row items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 text-sm sm:text-base font-bold text-slate-700">
              <LayoutGrid className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
              <span>{homeCopy.advancedToolsTitle}</span>
            </div>
            <p className="hidden sm:block text-sm text-slate-600">
              {homeCopy.advancedToolsSub}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAdvancedToolsOpen((prev) => !prev)}
            aria-expanded={advancedToolsOpen}
            className="min-h-[44px] px-3 py-2 rounded-xl text-[#0F2A4A] hover:bg-stone-100 text-sm font-semibold underline underline-offset-4 decoration-stone-400 inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer text-right"
          >
            <span>
              {advancedToolsOpen ? homeCopy.hideAdvancedTools : homeCopy.openAdvancedTools}
            </span>
            {advancedToolsOpen ? (
              <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>

        {advancedToolsOpen && (
          <div className="bg-[#F8F7F4] border-t border-stone-200">
            <EnterpriseProfileBar
              profile={profile}
              onChangeProfile={setProfile}
              stacking={stacking}
              userMode={userMode}
              onChangeUserMode={setUserMode}
              language={language}
              onOpenLiveVoice={() => void handleOpenLiveVoice()}
            />

            <AssumptionsPanel
              profile={profile}
              statePolicy={statePolicy}
              stacking={stacking}
              schemeRules={schemeRules}
              onChangeSchemeRules={setSchemeRules}
              onResetSchemeRules={() => setSchemeRules(DEFAULT_SCHEME_RULES)}
            />

            <JourneyStepper
              activeModule={activeModule}
              onSelectModule={setActiveModule}
              language={language}
              completedSteps={completedSteps}
            />

            {/* Main Module Viewport */}
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-8">
              {activeModule === 'idea' && (
                <Suspense fallback={<ToolLoading />}>
                <Module0IdeaBlueprint
                  profile={profile}
                  statePolicy={statePolicy}
                  stacking={stacking}
                  schemeRules={schemeRules}
                  language={language}
                  onApplyProfilePatch={(patch) => setProfile((prev) => ({ ...prev, ...patch }))}
                  onGoToStacker={() => setActiveModule('stacker')}
                  onGoToLegalMap={() => setActiveModule('legal')}
                  onOpenLiveVoice={() => void handleOpenLiveVoice()}
                  onIdeaGenerated={() => setIdeaReady(true)}
                />
                </Suspense>
              )}

        {activeModule === 'stacker' && (
          <Suspense fallback={<ToolLoading />}>
          <Module1PolicyStacker
            profile={profile}
            statePolicy={statePolicy}
            stacking={stacking}
            schemeRules={schemeRules}
            language={language}
            onBackToIdea={() => setActiveModule('idea')}
            onGoToDpr={() => setActiveModule('dpr')}
            onOpenLiveVoice={() => void handleOpenLiveVoice()}
            onApplyProfilePatch={(patch) => setProfile((prev) => ({ ...prev, ...patch }))}
          />
          </Suspense>
        )}

        {activeModule === 'dpr' && (
          <Suspense fallback={<ToolLoading />}>
          <Module2DprGenerator
            profile={profile}
            onChangeProfile={setProfile}
            statePolicy={statePolicy}
            stacking={stacking}
            dpr={dpr}
            language={language}
            onBackToStacker={() => setActiveModule('stacker')}
            onGoToCompliance={() => setActiveModule('compliance')}
            onAuditComplete={() =>
              setMilestones((prev) => (prev.auditedDpr ? prev : { ...prev, auditedDpr: true }))
            }
          />
          </Suspense>
        )}

        {activeModule === 'compliance' && (
          <Suspense fallback={<ToolLoading />}>
          <Module3ComplianceAuditor
            profile={profile}
            statePolicy={statePolicy}
            schemeRules={schemeRules}
            onApplyProfilePatch={(patch) => setProfile((prev) => ({ ...prev, ...patch }))}
            language={language}
            onBackToDpr={() => setActiveModule('dpr')}
            onGoToLegal={() => setActiveModule('legal')}
            onComplianceProgress={() =>
              setMilestones((prev) =>
                prev.verifiedDocument ? prev : { ...prev, verifiedDocument: true }
              )
            }
            onOpenDpiRoadmap={() => setDpiModalOpen(true)}
          />
          </Suspense>
        )}

        {activeModule === 'legal' && (
          <Suspense fallback={<ToolLoading />}>
          <Module4LegalShield
            profile={profile}
            statePolicy={statePolicy}
            stacking={stacking}
            dpr={dpr}
            language={language}
            onBackToCompliance={() => setActiveModule('compliance')}
            onGoToRadar={() => setActiveModule('radar')}
          />
          </Suspense>
        )}

        {activeModule === 'radar' && (
          <Suspense fallback={<ToolLoading />}>
          <Module5LiveRadar
            selectedStateCode={profile.stateCode}
            profile={profile}
            stacking={stacking}
            language={language}
            onApplyStateToStacker={handleApplyStateFromRadar}
            onBackToLegal={() => setActiveModule('legal')}
          />
          </Suspense>
        )}
            </main>
          </div>
        )}
      </section>

      {/* Quiet Institutional Footer */}
      <footer className="no-print mt-auto border-t border-stone-200 bg-white py-5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-600">
          <div>
            UdyamSetu India{language === 'en' ? '' : ' (उद्यमसेतु)'} · {FOOTER_TEXT.privacy[toL3(language)]}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setDpiModalOpen(true)}
              className="min-h-[44px] px-1 text-xs font-semibold text-[#0F2A4A] hover:underline cursor-pointer"
            >
              {FOOTER_TEXT.roadmap[toL3(language)]}
            </button>
            <span className="hidden sm:inline text-stone-300">|</span>
            <span>{FOOTER_TEXT.indicative[toL3(language)]}</span>
          </div>
        </div>
      </footer>

      {advancedToolsOpen && (
        <MobileBottomNav
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          language={language}
          totalBenefitLakhs={stacking.totalCombinedBenefitLakhs}
        />
      )}

      <LanguageModal
        isOpen={languageModalOpen}
        currentLanguage={language}
        onSelectLanguage={setLanguage}
        onClose={() => setLanguageModalOpen(false)}
      />

      {cloudDrawerOpen && (
      <Suspense fallback={null}>
      <CloudDossierDrawer
        isOpen={cloudDrawerOpen}
        onClose={() => setCloudDrawerOpen(false)}
        user={firebaseUser}
        authReady={authReady}
        dossiers={cloudDossiers}
        activeDossierId={activeDossierId}
        profile={profile}
        userMode={userMode}
        language={language}
        totalCombinedBenefitLakhs={stacking.totalCombinedBenefitLakhs}
        averageDscr={dpr.averageDscr}
        onGoogleSignIn={handleGoogleSignIn}
        onSignOut={signOutUser}
        onSaveNewDossier={handleSaveNewDossier}
        onUpdateActiveDossier={handleUpdateActiveDossier}
        onLoadDossier={handleLoadDossier}
        onDeleteDossier={handleDeleteDossier}
        syncError={cloudSyncError}
      />
      </Suspense>
      )}

      <Suspense fallback={null}>
      {dpiModalOpen && (
      <DpiRoadmapModal
        isOpen={dpiModalOpen}
        onClose={() => setDpiModalOpen(false)}
      />
      )}
      </Suspense>

      {advancedToolsOpen && (
        <VoiceAssistantFab
          onClick={() => void handleOpenLiveVoice()}
          isModalOpen={liveVoiceOpen}
          language={language}
          micStatus={micPermission.status}
          isRequestingMic={micPermission.requesting}
        />
      )}

      {micToastElement}

      {askExpertModalElement}

      {liveVoiceOpen && (
      <Suspense fallback={null}>
      <LiveVoiceAdvisorModal
        isOpen={liveVoiceOpen}
        onClose={() => setLiveVoiceOpen(false)}
        profile={profile}
        statePolicy={statePolicy}
        language={language}
        activeModule={activeModule}
        onNavigateModule={(mod) => {
          setActiveModule(mod);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onApplyProfilePatch={(patch) => setProfile((prev) => ({ ...prev, ...patch }))}
      />
      </Suspense>
      )}
    </div>
  );
}
