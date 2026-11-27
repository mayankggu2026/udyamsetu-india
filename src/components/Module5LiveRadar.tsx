import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, ExternalLink, Globe, Mic, MicOff, Search, Volume2, VolumeX } from 'lucide-react';
import { LIVE_POLICY_WINDOWS } from '../data/demoPresets';
import { STATE_POLICIES } from '../data/statePolicies';
import { getLanguageInfo, getUiStrings } from '../data/languages';
import { EnterpriseProfile, LanguageCode, StackingResult } from '../types/msme';
import { isVoiceInputSupported, speakText, startVoiceRecognition, stopSpeech } from '../utils/speech';
import { InlineSkeletonLines } from './SkeletonLoader';
import { StepFooterBar } from './JourneyStepper';
import { AnalysisModeBadge } from './AnalysisModeBadge';
import { AnalysisMode } from '../utils/aiResilience';

interface Module5LiveRadarProps {
  selectedStateCode: string;
  profile?: EnterpriseProfile;
  stacking?: StackingResult;
  language: LanguageCode;
  onApplyStateToStacker: (stateCode: string) => void;
  onBackToLegal?: () => void;
}

export const Module5LiveRadar: React.FC<Module5LiveRadarProps> = ({
  selectedStateCode,
  profile,
  stacking,
  language,
  onApplyStateToStacker,
  onBackToLegal,
}) => {
  const ui = getUiStrings(language);
  const langInfo = getLanguageInfo(language);

  const [stateFilter, setStateFilter] = useState<string>('ALL_FILTER');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Live Google Search Grounding state
  const [liveQuery, setLiveQuery] = useState('');
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveSummary, setLiveSummary] = useState<string | null>(null);
  const [liveSources, setLiveSources] = useState<{ title: string; uri: string }[]>([]);
  const [liveAnalysisMode, setLiveAnalysisMode] = useState<AnalysisMode | undefined>(undefined);
  const [liveSource, setLiveSource] = useState<string | undefined>(undefined);
  const [listeningFilter, setListeningFilter] = useState(false);
  const [listeningLive, setListeningLive] = useState(false);
  const stopRecRef = useRef<(() => void) | null>(null);

  const selectedStateName =
    STATE_POLICIES.find((s) => s.code === selectedStateCode)?.name || 'All-India';

  const runLivePolicySearch = async (customQuery?: string) => {
    const q = (customQuery ?? liveQuery).trim();
    if (!q || liveLoading) return;
    setLiveLoading(true);
    try {
      const res = await fetch('/api/ai/search-policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          stateName: selectedStateName,
          languageCode: language,
          languageName: langInfo.englishName,
          nativeName: langInfo.nativeName,
          script: langInfo.script,
        }),
      });
      const data = await res.json();
      setLiveSummary(data.summary || null);
      setLiveSources(Array.isArray(data.sources) ? data.sources : []);
      setLiveAnalysisMode(data.analysisMode);
      setLiveSource(data.source);
    } catch {
      setLiveSummary('Unable to reach live search right now. Check official state portals below.');
      setLiveSources([]);
      setLiveAnalysisMode('quick_estimate');
      setLiveSource('rule-engine');
    } finally {
      setLiveLoading(false);
    }
  };

  const filteredWindows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LIVE_POLICY_WINDOWS.filter((w) => {
      const stateMatch =
        stateFilter === 'ALL_FILTER' ||
        w.stateCode === stateFilter ||
        w.stateCode === 'ALL';
      const catMatch = categoryFilter === 'All' || w.category === categoryFilter;
      const qMatch =
        !q ||
        w.title.toLowerCase().includes(q) ||
        w.stateOrCentral.toLowerCase().includes(q) ||
        w.targetGroup.toLowerCase().includes(q) ||
        w.maxBenefit.toLowerCase().includes(q);
      return stateMatch && catMatch && qMatch;
    });
  }, [stateFilter, categoryFilter, searchQuery]);

  const filteredStatesMatrix = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STATE_POLICIES.filter((s) => {
      const stateMatch = stateFilter === 'ALL_FILTER' || s.code === stateFilter;
      const qMatch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.policyName.toLowerCase().includes(q) ||
        s.nodalAgency.toLowerCase().includes(q) ||
        s.region.toLowerCase().includes(q);
      return stateMatch && qMatch;
    });
  }, [stateFilter, searchQuery]);

  const handleSpeak = (id: string, text: string) => {
    if (speakingId === id) {
      stopSpeech();
      setSpeakingId(null);
      return;
    }
    speakText(
      text,
      langInfo.speechLang,
      () => setSpeakingId(id),
      () => setSpeakingId(null)
    );
  };

  const handleVoiceSearchTarget = (mode: 'filter' | 'live') => {
    const isCurrent = mode === 'filter' ? listeningFilter : listeningLive;
    if (isCurrent) {
      stopRecRef.current?.();
      stopRecRef.current = null;
      setListeningFilter(false);
      setListeningLive(false);
      return;
    }
    if (!isVoiceInputSupported()) return;

    stopRecRef.current?.();
    if (mode === 'filter') setListeningFilter(true);
    else setListeningLive(true);

    stopRecRef.current = startVoiceRecognition(
      langInfo.speechLang,
      (transcript) => {
        if (mode === 'filter') {
          setSearchQuery(transcript);
        } else {
          setLiveQuery(transcript);
          runLivePolicySearch(transcript);
        }
      },
      () => {
        setListeningFilter(false);
        setListeningLive(false);
        stopRecRef.current = null;
      },
      () => {
        setListeningFilter(false);
        setListeningLive(false);
        stopRecRef.current = null;
      },
      {
        languageCode: language,
        languageName: langInfo.englishName,
        nativeName: langInfo.nativeName,
        hintContext: 'MSME state policy or scheme name',
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Active Central Profile Summary (Synced across all 6 tabs) */}
      {profile && stacking && (
        <div className="bg-white border border-stone-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-mono tabular-nums text-slate-800">
            <span className="font-sans font-semibold text-[#0F2A4A] mr-2">Active Profile:</span>
            {profile.enterpriseName} ({profile.ownership || 'Proprietorship'}) · Capex ₹
            {profile.fixedCapexLakhs.toFixed(2)}L · WC ₹{profile.workingCapitalLakhs.toFixed(2)}L · Sales ₹
            {profile.projectedYear1SalesLakhs.toFixed(2)}L/yr · Loan ₹
            {stacking.totalBankExposureLakhs.toFixed(2)}L · Combined Benefits ₹
            {stacking.totalCombinedBenefitLakhs.toFixed(2)}L
          </div>
          <span className="text-[11px] font-semibold text-[#B45309]">{stacking.indicativeNotice}</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 text-balance">
              {ui.step6Heading}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Active Central &amp; State policy windows, rolling DTFC deadlines, GeM quotas, and full 28 States + 8 UTs comparison matrix.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStateFilter(selectedStateCode)}
            className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg bg-[#F8F7F4] border border-stone-200 hover:bg-stone-100 text-xs font-semibold text-[#0F2A4A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Filter My State ({selectedStateCode})
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scheme, state, UNNATI, GeM, RIPS..."
              className="w-full h-10 pl-9 pr-10 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F2A4A]"
            />
            {isVoiceInputSupported() && (
              <button
                type="button"
                onClick={() => handleVoiceSearchTarget('filter')}
                aria-label="Speak filter search keyword"
                className={`absolute right-1.5 p-1.5 rounded-md cursor-pointer ${
                  listeningFilter
                    ? 'bg-[#B91C1C] text-white animate-pulse'
                    : 'text-[#15803D] hover:bg-emerald-50'
                }`}
              >
                {listeningFilter ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}
          </div>

          <select
            aria-label="Filter by State or UT"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg"
          >
            <option value="ALL_FILTER">All 36 States &amp; UTs + Central</option>
            {STATE_POLICIES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} {s.isUT ? '(UT)' : ''}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Policy Category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg"
          >
            {[
              'All',
              'Central Subsidy',
              'State CIS & Tax',
              'Public Procurement Quota',
              'Credit Guarantee',
              'Green & Tech Grant',
            ].map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Policy Categories' : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Live Google Search Circular & Deadline Verifier */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#0F2A4A]" />
              <span>{ui.liveSearchHeading}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Query current 2025–2026 notifications for {selectedStateName} and Central MSME schemes in {langInfo.nativeName}.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            `Latest ${selectedStateName} MSME subsidy notifications 2026`,
            'PMEGP & CGTMSE latest circular guidelines 2026',
            'GeM 25% MSE procurement & TReDS onboarding deadlines',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setLiveQuery(preset);
                runLivePolicySearch(preset);
              }}
              className="px-2.5 py-1 rounded-md bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs text-slate-700 cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={liveQuery}
            onChange={(e) => setLiveQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') runLivePolicySearch();
            }}
            placeholder="Search live circulars (e.g. UNNATI 2024 deadline, CGTMSE fee revision)..."
            className="flex-1 h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F2A4A]"
          />
          {isVoiceInputSupported() && (
            <button
              type="button"
              onClick={() => handleVoiceSearchTarget('live')}
              aria-label="Speak live policy search query"
              className={`min-h-[44px] sm:min-h-[40px] px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                listeningLive
                  ? 'bg-[#B91C1C] border-[#B91C1C] text-white animate-pulse'
                  : 'bg-emerald-50 border-emerald-300 text-[#15803D] hover:bg-emerald-100'
              }`}
            >
              {listeningLive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span className="hidden sm:inline">{listeningLive ? 'Listening...' : 'Speak'}</span>
            </button>
          )}
          <button
            type="button"
            disabled={liveLoading || !liveQuery.trim()}
            onClick={() => runLivePolicySearch()}
            className="min-h-[44px] sm:min-h-[40px] px-4 rounded-lg bg-[#0F2A4A] text-white text-xs font-semibold hover:bg-[#163A63] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {liveLoading ? 'Searching...' : 'Search Live Web'}
          </button>
        </div>

        {liveLoading && (
          <InlineSkeletonLines label="Searching official government circulars & deadlines..." />
        )}

        {!liveLoading && liveSummary && (
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <AnalysisModeBadge mode={liveAnalysisMode} source={liveSource} language={language} />
              <button
                type="button"
                onClick={() => handleSpeak('live-circular-summary', liveSummary)}
                className="px-2.5 py-1 rounded-md border border-slate-200 bg-white text-xs font-medium text-[#0F2A4A] hover:bg-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {speakingId === 'live-circular-summary' ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#15803D]" />
                )}
                <span>{speakingId === 'live-circular-summary' ? ui.stopAudio : ui.listen}</span>
              </button>
            </div>
            <div className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
              {liveSummary}
            </div>
            {liveSources.length > 0 && (
              <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                <span className="font-semibold text-slate-600">Verified Sources:</span>
                {liveSources.map((src) => (
                  <a
                    key={src.uri}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0F2A4A] hover:underline inline-flex items-center gap-1"
                  >
                    <span className="truncate max-w-[220px]">{src.title}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Active Policy Windows Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredWindows.map((win) => (
          <div
            key={win.id}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs text-slate-500">
                  {win.stateOrCentral} · {win.category} ·{' '}
                  <span className="font-semibold text-[#15803D]">{win.status}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleSpeak(
                      win.id,
                      `${win.title}. ${win.maxBenefit}. Target: ${win.targetGroup}. ${win.actionSummary}`
                    )
                  }
                  aria-label={`Listen to ${win.title}`}
                  className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer"
                >
                  {speakingId === win.id ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                  )}
                </button>
              </div>
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 mt-1">
                {win.title}
              </h3>
              <div className="mt-2 text-xs font-semibold text-[#0F2A4A]">{win.maxBenefit}</div>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{win.actionSummary}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">
                Cycle: {win.deadlineOrCycle} · {win.targetGroup}
              </span>
              {win.stateCode !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => onApplyStateToStacker(win.stateCode)}
                  className="font-semibold text-[#0F2A4A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  Load {win.stateCode} in Stacker <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Complete 28 States + 8 UTs Policy Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              {ui.matrixHeading} ({filteredStatesMatrix.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click “{ui.applyStateBtn}” on any State or Union Territory to calculate stacked Central + State subsidies immediately.
            </p>
          </div>
          <span className="text-xs text-slate-500 hidden sm:inline">
            Audio: {ui.listen}
          </span>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                <th className="py-2.5 pr-3">{ui.colState}</th>
                <th className="py-2.5 px-2">{ui.colPolicy}</th>
                <th className="py-2.5 px-2 text-right">{ui.colCis}</th>
                <th className="py-2.5 px-2 text-right">{ui.colInterestSub}</th>
                <th className="py-2.5 px-2 text-right">Net SGST</th>
                <th className="py-2.5 px-2 text-right">Stamp</th>
                <th className="py-2.5 pl-2 text-right">{ui.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStatesMatrix.map((st) => (
                <tr key={st.code} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    <div className="font-semibold text-slate-900">
                      {st.name} {st.isUT ? '(UT)' : ''}
                    </div>
                    <div className="text-[11px] text-slate-500">{st.region}</div>
                  </td>
                  <td className="py-2.5 px-2 max-w-xs">
                    <div className="font-medium text-slate-800 truncate">{st.policyName}</div>
                    <a
                      href={st.nodalPortal}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-[#0F2A4A] hover:underline inline-flex items-center gap-0.5"
                    >
                      {st.nodalAgency} <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                    {st.cisPercentGeneral}–{st.cisPercentSpecial}%
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                    {st.interestSubsidyPercent}% ({st.interestSubsidyYears}y)
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                    {st.sgstReimbursementPercent}% ({st.sgstYears}y)
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                    {st.stampDutyExemptionPercent}%
                  </td>
                  <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onApplyStateToStacker(st.code)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                        selectedStateCode === st.code
                          ? 'bg-[#0F2A4A] text-white'
                          : 'bg-slate-100 text-[#0F2A4A] hover:bg-slate-200'
                      }`}
                    >
                      {selectedStateCode === st.code ? 'Selected' : ui.applyStateBtn}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <StepFooterBar
        prevLabel={`${ui.back}: ${ui.legalTab}`}
        onPrev={onBackToLegal}
      />
    </div>
  );
};
