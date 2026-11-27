import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  FileDown,
  Printer,
  Search,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getLanguageInfo } from '../data/languages';
import { DEFAULT_SCHEME_RULES, SchemeRuleParameters } from '../data/schemeRules';
import { EnterpriseProfile, LanguageCode, StatePolicyRecord } from '../types/msme';
import { ENTITY_TYPES, EntityType } from '../utils/checklistPdf';
import { DocApprovalStatus } from '../utils/documentStatusMap';
import {
  buildChecklistSpeechText,
  buildPersonalizedChecklist,
  ChecklistObligation,
  downloadPersonalizedChecklistPdf,
  getChecklistSubmoduleCopy,
  PersonalizedChecklistItem,
} from '../utils/personalizedChecklist';
import { speakText, stopSpeech } from '../utils/speech';

interface PersonalizedChecklistSubmoduleProps {
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  schemeRules?: SchemeRuleParameters;
  language: LanguageCode;
  entityType: EntityType;
  onChangeEntityType: (et: EntityType) => void;
  docStatusMap: Record<string, DocApprovalStatus>;
  checkedIds: Record<string, boolean>;
  score: number;
  onToggleChecklistItem: (item: PersonalizedChecklistItem) => void;
  onSetItemStatus: (item: PersonalizedChecklistItem, status: DocApprovalStatus) => void;
}

type ChecklistFilterMode = 'all' | 'mandatory' | 'pending_mandatory';

export const PersonalizedChecklistSubmodule: React.FC<PersonalizedChecklistSubmoduleProps> = ({
  profile,
  statePolicy,
  schemeRules = DEFAULT_SCHEME_RULES,
  language,
  entityType,
  onChangeEntityType,
  docStatusMap,
  checkedIds,
  score,
  onToggleChecklistItem,
  onSetItemStatus,
}) => {
  const langInfo = getLanguageInfo(language);
  const copy = useMemo(() => getChecklistSubmoduleCopy(language), [language]);

  const [filterMode, setFilterMode] = useState<ChecklistFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [speaking, setSpeaking] = useState(false);

  const report = useMemo(
    () =>
      buildPersonalizedChecklist({
        profile,
        statePolicy,
        entityType,
        language,
        docStatusMap,
        checkedIds,
        schemeRules,
      }),
    [profile, statePolicy, entityType, language, docStatusMap, checkedIds, schemeRules]
  );

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return report.sections
      .map((sec) => {
        const items = sec.items.filter((item) => {
          if (filterMode === 'mandatory' && item.obligation !== 'mandatory') return false;
          if (
            filterMode === 'pending_mandatory' &&
            (item.obligation !== 'mandatory' || item.status === 'approved')
          ) {
            return false;
          }
          if (q) {
            const hay =
              `${item.title} ${item.obligationReason} ${item.issuingAuthority} ${item.portalOrOffice}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        return { ...sec, items };
      })
      .filter((sec) => sec.items.length > 0);
  }, [report.sections, filterMode, searchQuery]);

  const handleToggleSpeech = () => {
    if (speaking) {
      stopSpeech();
      setSpeaking(false);
      return;
    }
    const text = buildChecklistSpeechText(report, profile, entityType, language);
    speakText(
      text,
      langInfo.speechLang,
      () => setSpeaking(true),
      () => setSpeaking(false)
    );
  };

  const handlePrint = () => {
    stopSpeech();
    setSpeaking(false);
    window.print();
  };

  const renderObligationText = (obl: ChecklistObligation) => {
    if (obl === 'mandatory') {
      return (
        <span className="font-semibold text-[#B91C1C]">
          {copy.obligations.mandatory}
        </span>
      );
    }
    if (obl === 'conditional') {
      return (
        <span className="font-semibold text-[#B45309]">
          {copy.obligations.conditional}
        </span>
      );
    }
    return (
      <span className="font-semibold text-[#0F2A4A]">
        {copy.obligations.recommended}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Interactive Sub-Module Controls Toolbar (Hidden when printing) */}
      <div className="no-print bg-white border border-stone-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-stone-200">
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-500">
              {copy.submoduleTagline} · {statePolicy.name} ({statePolicy.code})
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F2A4A] mt-0.5 text-balance">
              {copy.submoduleTitle}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">
              {copy.submoduleSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleSpeech}
              className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg border border-stone-200 bg-[#F8F7F4] hover:bg-stone-100 text-xs font-semibold text-[#0F2A4A] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {speaking ? (
                <VolumeX className="w-4 h-4 text-[#B91C1C]" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
              )}
              <span>{speaking ? copy.stopAudioBtn : copy.listenBtn}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                downloadPersonalizedChecklistPdf({
                  report,
                  profile,
                  statePolicy,
                  entityType,
                  score,
                  language,
                })
              }
              className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg border border-[#0F2A4A] bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F2A4A] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileDown className="w-4 h-4" aria-hidden="true" />
              <span>{copy.downloadPdfBtn}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-lg bg-[#0F2A4A] hover:bg-[#163A63] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>{copy.printBtn}</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Metrics (Flat tabular grid, no pill scatter) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-lg bg-[#F8F7F4] border border-stone-200">
            <div className="text-xs text-slate-500">{copy.kpiIdentityLabel}</div>
            <div className="font-mono tabular-nums text-xl font-bold text-[#0F2A4A] mt-0.5">
              {report.counts.mandatoryIdentity}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {entityType} · {profile.category}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#F8F7F4] border border-stone-200">
            <div className="text-xs text-slate-500">{copy.kpiRegLabel}</div>
            <div className="font-mono tabular-nums text-xl font-bold text-[#0F2A4A] mt-0.5">
              {report.counts.mandatoryRegistrations + report.counts.mandatoryPermits}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {statePolicy.code} · {profile.sector}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#F8F7F4] border border-stone-200">
            <div className="text-xs text-slate-500">{copy.kpiPendingLabel}</div>
            <div
              className={`font-mono tabular-nums text-xl font-bold mt-0.5 ${
                report.counts.pendingMandatoryCount === 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
              }`}
            >
              {report.counts.pendingMandatoryCount}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {report.counts.mandatoryTotal} {copy.outOfMandatorySuffix}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#F8F7F4] border border-stone-200">
            <div className="text-xs text-slate-500">{copy.kpiReadyLabel}</div>
            <div className="font-mono tabular-nums text-xl font-bold text-[#15803D] mt-0.5">
              {report.counts.readyCount} / {report.counts.total}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {copy.syncedScorePrefix} ({score}/100)
            </div>
          </div>
        </div>

        {/* Entity Selector, Filter Tabs & Live Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="submod-entity-type"
                className="text-xs font-semibold text-slate-700 whitespace-nowrap"
              >
                {copy.entityStructureLabel}
              </label>
              <select
                id="submod-entity-type"
                value={entityType}
                onChange={(e) => onChangeEntityType(e.target.value as EntityType)}
                className="min-h-[40px] px-3 text-xs sm:text-sm bg-white border border-stone-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#0F2A4A]"
              >
                {ENTITY_TYPES.map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </select>
            </div>

            <div
              role="group"
              aria-label="Filter document obligation type"
              className="inline-flex items-center gap-1 p-1 bg-[#F8F7F4] border border-stone-200 rounded-lg"
            >
              {(
                [
                  { id: 'all', label: `${copy.filters.all} (${report.counts.total})` },
                  { id: 'mandatory', label: `${copy.filters.mandatory} (${report.counts.mandatoryTotal})` },
                  {
                    id: 'pending_mandatory',
                    label: `${copy.filters.pendingMandatory} (${report.counts.pendingMandatoryCount})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filterMode === tab.id
                      ? 'bg-[#0F2A4A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full md:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={copy.searchPlaceholder}
              aria-label="Search checklist documents"
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-xs sm:text-sm bg-white border border-stone-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2A4A]"
            />
          </div>
        </div>
      </div>

      {/* PRINT-READY INSTITUTIONAL A4 DOCUMENT SHEET */}
      <article
        aria-label="Printable Personalized MSME Document Checklist Sheet"
        className="bg-white border border-stone-300 rounded-xl print:border-0 print:rounded-none overflow-hidden"
      >
        {/* Sheet Masthead */}
        <header className="bg-[#0F2A4A] text-white px-6 py-5 print:bg-white print:text-black print:border-b-2 print:border-black print:px-0 print:py-3">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-slate-200 print:text-slate-700">
                {copy.printSheetMasthead}
              </div>
              <h2 className="font-display text-xl font-bold tracking-tight mt-0.5 text-balance">
                {profile.enterpriseName || 'Proposed MSME Enterprise'} — {copy.printSheetHeadingSuffix}
              </h2>
            </div>
            <div className="text-xs font-mono tabular-nums sm:text-right text-slate-200 print:text-black shrink-0">
              <div>{copy.refLabel}: {report.referenceId}</div>
              <div>{copy.dateLabel}: {report.generatedDate}</div>
            </div>
          </div>
        </header>

        {/* Enterprise Profile & Statutory Rule Context Grid */}
        <div className="px-6 py-4 bg-[#F8F7F4] border-b border-stone-200 print:bg-white print:border-stone-400 print:px-0">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-2.5 text-xs">
            <div>
              <span className="text-slate-500 block">{copy.promoterCatLabel}</span>
              <span className="font-semibold text-slate-900">
                {profile.promoterName || 'Applicant'} · {profile.category}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">{copy.stateDistZoneLabel}</span>
              <span className="font-semibold text-slate-900">
                {statePolicy.name} ({profile.district || 'District DIC'}) · {profile.zone}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">{copy.sectorEntityLabel}</span>
              <span className="font-semibold text-slate-900">
                {profile.sector} · {entityType}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">{copy.capexWcSalesLabel}</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                ₹{profile.fixedCapexLakhs}L / ₹{profile.workingCapitalLakhs}L / ₹{profile.projectedYear1SalesLakhs}L
              </span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-500 block">{copy.singleWindowSpcbLabel}</span>
              <span className="font-medium text-slate-800">
                {statePolicy.nodalAgency} · {report.spcbBoardName}
              </span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-500 block">{copy.gstDeterminationLabel} ({statePolicy.code})</span>
              <span className="font-medium text-slate-800">{report.gstThresholdNote}</span>
            </div>
          </div>
        </div>

        {/* Checklist Sections */}
        <div className="p-6 print:px-0 print:py-4 space-y-7">
          {filteredSections.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700">
                {copy.noMatchesText}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilterMode('all');
                  setSearchQuery('');
                }}
                className="no-print min-h-[40px] px-4 py-2 rounded-lg bg-[#0F2A4A] text-white text-xs font-semibold cursor-pointer"
              >
                {copy.showAllDocsBtn}
              </button>
            </div>
          ) : (
            filteredSections.map((section) => (
              <section key={section.id} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-stone-300">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0F2A4A]">
                      {section.numberLabel}. {section.title}
                    </h3>
                    <p className="text-xs text-slate-500">{section.subtitle}</p>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-600">
                    {section.items.filter((i) => i.obligation === 'mandatory').length} {copy.mandatorySuffix} ·{' '}
                    {section.items.filter((i) => i.status === 'approved').length}/{section.items.length} {copy.readySuffix}
                  </div>
                </div>

                <div className="divide-y divide-stone-200 border border-stone-200 rounded-lg print:rounded-none print:border-stone-400">
                  {section.items.map((item) => {
                    const isReady = item.status === 'approved';
                    const isSubmitted = item.status === 'submitted';

                    return (
                      <div
                        key={item.id}
                        className="p-3.5 sm:p-4 print-break-inside-avoid flex items-start gap-3 hover:bg-stone-50/70 print:hover:bg-white transition-colors"
                      >
                        {/* Interactive Screen + Printable Checkbox */}
                        <button
                          type="button"
                          onClick={() => onToggleChecklistItem(item)}
                          aria-pressed={isReady}
                          aria-label={`Mark ${item.title} as ${isReady ? 'pending' : 'ready'}`}
                          className="min-w-[44px] min-h-[44px] sm:min-w-[30px] sm:min-h-[30px] -ml-1.5 sm:ml-0 flex items-center justify-center rounded-md hover:bg-stone-100 cursor-pointer shrink-0 print:min-w-[20px] print:min-h-[20px]"
                        >
                          {isReady ? (
                            <CheckSquare className="w-5 h-5 text-[#15803D] print:text-black" />
                          ) : (
                            <Square className="w-5 h-5 text-slate-400 print:text-black" />
                          )}
                        </button>

                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                {renderObligationText(item.obligation)}
                                <span aria-hidden="true">·</span>
                                <span>{item.issuingAuthority}</span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={`font-semibold ${
                                    isReady
                                      ? 'text-[#15803D]'
                                      : isSubmitted
                                      ? 'text-[#0F2A4A]'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  {copy.statuses[item.status]}
                                </span>
                              </div>
                              <h4 className="font-display text-sm font-bold text-slate-900 mt-0.5">
                                {item.title}
                              </h4>
                            </div>

                            {/* Quick Status Switch (Screen Only) */}
                            {(item.docKey || item.complianceId) && (
                              <div
                                role="group"
                                aria-label={`Status for ${item.title}`}
                                className="no-print inline-flex items-center gap-1 p-0.5 bg-[#F8F7F4] border border-stone-200 rounded-md shrink-0 self-start"
                              >
                                {(['pending', 'submitted', 'approved'] as DocApprovalStatus[]).map(
                                  (st) => (
                                    <button
                                      key={st}
                                      type="button"
                                      onClick={() => onSetItemStatus(item, st)}
                                      className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                                        item.status === st
                                          ? st === 'approved'
                                            ? 'bg-[#15803D] text-white'
                                            : st === 'submitted'
                                            ? 'bg-[#0F2A4A] text-white'
                                            : 'bg-[#B45309] text-white'
                                          : 'text-slate-600 hover:text-slate-900'
                                      }`}
                                    >
                                      {copy.statuses[st]}
                                    </button>
                                  )
                                )}
                              </div>
                            )}
                          </div>

                          <p className="text-xs text-slate-700 leading-relaxed">
                            {item.obligationReason}
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
                            <div>
                              <span className="font-semibold text-slate-800">{copy.authorityPrefix} </span>
                              {item.portalUrl ? (
                                <a
                                  href={item.portalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#0F2A4A] underline-offset-2 hover:underline inline-flex items-center gap-1 print:no-underline print:text-black"
                                >
                                  <span>{item.portalOrOffice}</span>
                                  <ExternalLink className="w-3 h-3 no-print shrink-0" aria-hidden="true" />
                                </a>
                              ) : (
                                <span>{item.portalOrOffice}</span>
                              )}
                            </div>

                            <div>
                              <span className="font-semibold text-slate-800">{copy.requiredToApplyPrefix} </span>
                              <span>{item.documentsRequiredToApply.join(', ')}</span>
                            </div>

                            <div>
                              <span className="font-semibold text-slate-800">{copy.feePrefix} </span>
                              <span className="font-mono tabular-nums">{item.feeAndTimeline}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}

          {/* Print Sign-Off Block (Crisp handwritten box on print, quiet reference on screen) */}
          <footer className="pt-4 border-t border-stone-300 print:border-black print-break-inside-avoid">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-slate-700 print:text-black">
              <div className="space-y-4">
                <div className="font-semibold">
                  {copy.signOffPromoter} ({profile.promoterName || 'Authorized Signatory'})
                </div>
                <div className="pt-4 border-b border-dashed border-stone-400">
                  {copy.sigDateLabel}
                </div>
              </div>
              <div className="space-y-4">
                <div className="font-semibold">
                  {copy.signOffOfficer} ({statePolicy.code})
                </div>
                <div className="pt-4 border-b border-dashed border-stone-400">
                  {copy.officerStampLabel}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 mt-4 print:text-slate-700">
              {copy.footerNotePrefix} · {copy.refLabel}: {report.referenceId} · {statePolicy.nodalAgency}
            </p>
          </footer>
        </div>
      </article>
    </div>
  );
};
