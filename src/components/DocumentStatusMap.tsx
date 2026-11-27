import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Factory,
  FileText,
  Fingerprint,
  Home,
  Landmark,
  Printer,
  Receipt,
  Send,
  ShieldCheck,
  Store,
  Utensils,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { getLanguageInfo } from '../data/languages';
import { EnterpriseProfile, LanguageCode, StatePolicyRecord } from '../types/msme';
import { DocFolderId } from '../utils/laymanEndToEndGuide';
import {
  buildDocStatusSpeechSummary,
  DocApprovalStatus,
  DocIconKey,
  DocStatusCounts,
  getDocStatusLocalizedCopy,
  getEffectiveNodeStatus,
  VisualDocNode,
} from '../utils/documentStatusMap';
import { speakText, stopSpeech } from '../utils/speech';

interface DocumentStatusMapProps {
  nodes: VisualDocNode[];
  statusMap: Record<string, DocApprovalStatus>;
  counts: DocStatusCounts;
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  language: LanguageCode;
  onCycleStatus: (docId: string) => void;
  onSetStatus: (docId: string, status: DocApprovalStatus) => void;
  variant?: 'simple' | 'dashboard';
}

type StatusFilter = 'all' | DocApprovalStatus;

const STAGES_ORDER: DocFolderId[] = ['kyc', 'place', 'license', 'loan'];

function getDocumentIcon(key: DocIconKey) {
  switch (key) {
    case 'aadhaar':
      return Fingerprint;
    case 'pan':
      return CreditCard;
    case 'bankPassbook':
      return Landmark;
    case 'categoryCert':
      return Award;
    case 'placeProof':
      return Home;
    case 'electricityBill':
      return Zap;
    case 'udyam':
      return ShieldCheck;
    case 'shopAct':
      return Store;
    case 'fssai':
      return Utensils;
    case 'spcb':
      return Factory;
    case 'gstin':
      return Receipt;
    case 'machineryQuote':
      return FileText;
    case 'dprFile':
      return Printer;
  }
}

const STATUS_STYLE: Record<
  DocApprovalStatus,
  {
    cardClass: string;
    iconBgClass: string;
    iconTextClass: string;
    btnClass: string;
    StatusIcon: typeof Clock;
    counterTextClass: string;
    counterBorderClass: string;
    counterBgClass: string;
  }
> = {
  pending: {
    cardClass: 'bg-amber-50/55 border-amber-300',
    iconBgClass: 'bg-amber-100',
    iconTextClass: 'text-[#B45309]',
    btnClass: 'bg-white border-amber-400 text-[#B45309] hover:bg-amber-100',
    StatusIcon: Clock,
    counterTextClass: 'text-[#B45309]',
    counterBorderClass: 'border-amber-300',
    counterBgClass: 'bg-amber-50',
  },
  submitted: {
    cardClass: 'bg-blue-50/60 border-blue-300',
    iconBgClass: 'bg-blue-100',
    iconTextClass: 'text-[#1D4ED8]',
    btnClass: 'bg-white border-blue-400 text-[#1D4ED8] hover:bg-blue-100',
    StatusIcon: Send,
    counterTextClass: 'text-[#1D4ED8]',
    counterBorderClass: 'border-blue-300',
    counterBgClass: 'bg-blue-50',
  },
  approved: {
    cardClass: 'bg-emerald-50/70 border-emerald-300',
    iconBgClass: 'bg-emerald-100',
    iconTextClass: 'text-[#15803D]',
    btnClass: 'bg-[#15803D] border-[#15803D] text-white hover:bg-[#166534]',
    StatusIcon: CheckCircle2,
    counterTextClass: 'text-[#15803D]',
    counterBorderClass: 'border-emerald-300',
    counterBgClass: 'bg-emerald-50',
  },
};

export const DocumentStatusMap: React.FC<DocumentStatusMapProps> = ({
  nodes,
  statusMap,
  counts,
  profile,
  statePolicy,
  language,
  onCycleStatus,
  onSetStatus,
  variant = 'dashboard',
}) => {
  const copy = useMemo(() => getDocStatusLocalizedCopy(language), [language]);
  const langInfo = useMemo(() => getLanguageInfo(language), [language]);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [speakingTag, setSpeakingTag] = useState<string | null>(null);

  const handleToggleSpeak = (tag: string, text: string) => {
    if (speakingTag === tag) {
      stopSpeech();
      setSpeakingTag(null);
      return;
    }
    stopSpeech();
    speakText(
      text,
      langInfo.speechLang,
      () => setSpeakingTag(tag),
      () => setSpeakingTag(null)
    );
  };

  const approvedWidthPct = counts.total > 0 ? Math.round((counts.approved / counts.total) * 100) : 0;
  const submittedWidthPct = counts.total > 0 ? Math.round((counts.submitted / counts.total) * 100) : 0;
  const pendingWidthPct = Math.max(0, 100 - approvedWidthPct - submittedWidthPct);

  const filteredNodes = useMemo(() => {
    if (statusFilter === 'all') return nodes;
    return nodes.filter((n) => getEffectiveNodeStatus(n, statusMap) === statusFilter);
  }, [nodes, statusMap, statusFilter]);

  const groupedByStage = useMemo(() => {
    return STAGES_ORDER.map((stage) => ({
      stage,
      title: copy.stageTitles[stage],
      items: filteredNodes.filter((n) => n.stage === stage),
    })).filter((g) => g.items.length > 0);
  }, [filteredNodes, copy.stageTitles]);

  const speechSummary = useMemo(
    () => buildDocStatusSpeechSummary({ nodes, statusMap, profile, statePolicy, language }),
    [nodes, statusMap, profile, statePolicy, language]
  );

  const isSimple = variant === 'simple';

  return (
    <section
      aria-label={copy.mapTitle}
      className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-6 space-y-5"
    >
      {/* Top Map Header + Voice Readout CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-stone-200">
        <div className="space-y-1">
          <div className="text-xs text-slate-600 flex items-center gap-1.5">
            <span>{profile.sector}</span>
            <span aria-hidden="true">·</span>
            <span>{statePolicy.name}</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F2A4A] text-balance">
            {copy.mapTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">{copy.mapSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => handleToggleSpeak('map-summary', speechSummary)}
          className="no-print min-h-[44px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          {speakingTag === 'map-summary' ? (
            <>
              <VolumeX className="w-4 h-4 shrink-0" />
              <span>{copy.stopAudioBtn}</span>
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4 shrink-0" />
              <span>{copy.listenSummaryBtn}</span>
            </>
          )}
        </button>
      </div>

      {/* 3 Color-Coded Interactive Status Counters + Segmented Filter */}
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          {(['pending', 'submitted', 'approved'] as const).map((st) => {
            const cfg = STATUS_STYLE[st];
            const StIcon = cfg.StatusIcon;
            const countValue =
              st === 'pending'
                ? counts.pending
                : st === 'submitted'
                ? counts.submitted
                : counts.approved;
            const isActiveFilter = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                aria-pressed={isActiveFilter}
                onClick={() => setStatusFilter((curr) => (curr === st ? 'all' : st))}
                className={`min-h-[72px] p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-1 ${
                  cfg.counterBgClass
                } ${cfg.counterBorderClass} ${
                  isActiveFilter ? 'ring-2 ring-[#0F2A4A] ring-offset-1' : ''
                }`}
              >
                <div className={`flex items-center justify-between gap-1 ${cfg.counterTextClass}`}>
                  <StIcon className="w-4 h-4 shrink-0" />
                  <span className="font-mono tabular-nums text-xl sm:text-2xl font-bold leading-none">
                    {countValue}
                  </span>
                </div>
                <div className={`text-xs font-bold leading-tight ${cfg.counterTextClass}`}>
                  {copy.statuses[st]}
                </div>
              </button>
            );
          })}
        </div>

        {/* Tri-Color Segmented Progress Track */}
        <div className="space-y-1.5">
          <div
            className="w-full h-3 rounded-full bg-stone-100 overflow-hidden flex border border-stone-200"
            role="img"
            aria-label={`${counts.approved} ${copy.statuses.approved}, ${counts.submitted} ${copy.statuses.submitted}, ${counts.pending} ${copy.statuses.pending}`}
          >
            {approvedWidthPct > 0 && (
              <div
                className="h-full bg-[#15803D] transition-all duration-200"
                style={{ width: `${approvedWidthPct}%` }}
              />
            )}
            {submittedWidthPct > 0 && (
              <div
                className="h-full bg-[#1D4ED8] transition-all duration-200"
                style={{ width: `${submittedWidthPct}%` }}
              />
            )}
            {pendingWidthPct > 0 && (
              <div
                className="h-full bg-[#D97706] transition-all duration-200"
                style={{ width: `${pendingWidthPct}%` }}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>{copy.tapTileHint}</span>
            <span className="font-mono tabular-nums font-bold text-[#0F2A4A]">
              {counts.readinessPercent}%
            </span>
          </div>
        </div>

        {/* Segmented Filter Controls */}
        <div className="no-print flex flex-wrap items-center gap-1.5 p-1 bg-[#F8F7F4] border border-stone-200 rounded-xl w-fit">
          {(
            [
              { id: 'all', label: `${copy.allFilter} (${counts.total})` },
              { id: 'pending', label: `${copy.statuses.pending} (${counts.pending})` },
              { id: 'submitted', label: `${copy.statuses.submitted} (${counts.submitted})` },
              { id: 'approved', label: `${copy.statuses.approved} (${counts.approved})` },
            ] as const
          ).map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#0F2A4A] text-white'
                    : 'text-slate-700 hover:bg-stone-200/70'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4-Stage Visual Grid */}
      {groupedByStage.length === 0 ? (
        <div className="p-6 rounded-xl bg-[#F8F7F4] border border-stone-200 text-center space-y-3">
          <p className="text-sm text-slate-700 font-medium">{copy.emptyFilterMessage}</p>
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2A4A] text-white text-xs font-bold cursor-pointer"
          >
            {copy.showAllBtn}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByStage.map((group) => (
            <div key={group.stage} className="space-y-3">
              <div className="flex items-center justify-between border-b border-stone-200 pb-1.5">
                <h3 className="font-display text-sm sm:text-base font-bold text-[#0F2A4A]">
                  {group.title}
                </h3>
                <span className="font-mono tabular-nums text-xs text-slate-500">
                  {group.items.filter((n) => getEffectiveNodeStatus(n, statusMap) === 'approved').length}
                  /{group.items.length}
                </span>
              </div>

              <div
                className={`grid gap-3 ${
                  isSimple
                    ? 'grid-cols-1 sm:grid-cols-2'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {group.items.map((node) => {
                  const status = getEffectiveNodeStatus(node, statusMap);
                  const style = STATUS_STYLE[status];
                  const DocIcon = getDocumentIcon(node.iconKey);
                  const StatusIcon = style.StatusIcon;
                  const speakId = `map-doc-${node.id}`;
                  const isNodeSpeaking = speakingTag === speakId;
                  const speechScript = `${node.shortLabel}. ${copy.statuses[status]}. ${copy.statusDescriptions[status]}. ${node.nextStepHint}. ${copy.wherePrefix} ${node.whereToSubmit}.`;

                  return (
                    <div
                      key={node.id}
                      className={`p-4 rounded-xl border transition-colors flex flex-col justify-between gap-3 ${style.cardClass}`}
                    >
                      {/* Icon + Title + Speaker */}
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${style.iconBgClass} ${style.iconTextClass}`}
                          aria-hidden="true"
                        >
                          <DocIcon className="w-6 h-6" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                            {node.shortLabel}
                          </h4>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                            {node.whereToSubmit}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleSpeak(speakId, speechScript)}
                          aria-label={`${copy.listenDocLabel}: ${node.shortLabel}`}
                          className="no-print min-w-[44px] min-h-[44px] rounded-xl bg-white border border-stone-300 hover:bg-stone-50 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          {isNodeSpeaking ? (
                            <VolumeX className="w-4 h-4 text-[#B91C1C]" />
                          ) : (
                            <Volume2 className="w-4 h-4 text-[#0F2A4A]" />
                          )}
                        </button>
                      </div>

                      {/* Fee / Portal Metadata (Clean inline text — no pill clutter) */}
                      <div className="text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-slate-700">{node.feeHint}</span>
                        {node.portalUrl && (
                          <a
                            href={node.portalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="no-print font-semibold text-[#0F2A4A] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <span>{copy.portalLabel}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      {/* Tactile 1-Tap Cycle Button + Direct 3-State Dots */}
                      <div className="pt-1 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onCycleStatus(node.id)}
                          title={copy.tapToChangeStatusLabel}
                          className={`flex-1 min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${style.btnClass}`}
                        >
                          <StatusIcon className="w-4 h-4 shrink-0" />
                          <span>{copy.statuses[status]}</span>
                        </button>

                        <div
                          className="no-print flex items-center gap-1 bg-white/90 border border-stone-200 rounded-xl p-1 shrink-0"
                          role="group"
                          aria-label={node.shortLabel}
                        >
                          {(['pending', 'submitted', 'approved'] as const).map((target) => {
                            const selected = status === target;
                            const TIcon = STATUS_STYLE[target].StatusIcon;
                            return (
                              <button
                                key={target}
                                type="button"
                                aria-label={`${node.shortLabel}: ${copy.statuses[target]}`}
                                aria-pressed={selected}
                                onClick={() => onSetStatus(node.id, target)}
                                className={`min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                                  selected
                                    ? target === 'approved'
                                      ? 'bg-[#15803D] text-white'
                                      : target === 'submitted'
                                      ? 'bg-[#1D4ED8] text-white'
                                      : 'bg-[#D97706] text-white'
                                    : 'text-slate-400 hover:bg-stone-100 hover:text-slate-700'
                                }`}
                              >
                                <TIcon className="w-4 h-4" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
