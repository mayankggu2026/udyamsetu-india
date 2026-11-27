import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ExternalLink,
  FileCheck2,
  FileDown,
  Languages,
  Mic,
  MicOff,
  Printer,
  Sparkles,
  Square,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { COMPLIANCE_ITEMS } from '../data/demoPresets';
import { getLanguageInfo, getUiStrings } from '../data/languages';
import { EnterpriseProfile, LanguageCode, StatePolicyRecord } from '../types/msme';
import {
  DEFAULT_SCHEME_RULES,
  normalizeOwnership,
  SchemeRuleParameters,
} from '../data/schemeRules';
import { EntityType } from '../utils/checklistPdf';
import {
  buildPersonalizedChecklist,
  downloadPersonalizedChecklistPdf,
  getChecklistSubmoduleCopy,
  PersonalizedChecklistItem,
} from '../utils/personalizedChecklist';
import { isVoiceInputSupported, speakText, startVoiceRecognition, stopSpeech } from '../utils/speech';
import { useDocumentStatusMap } from '../hooks/useDocumentStatusMap';
import {
  COMPLIANCE_TO_DOC_IDS,
  DOC_LINKED_COMPLIANCE_ID,
  DocApprovalStatus,
  DocIconKey,
} from '../utils/documentStatusMap';
import { AiSkeletonCard } from './SkeletonLoader';
import { StepFooterBar } from './JourneyStepper';
import { JargonTooltip } from './JargonTooltip';
import { AnalysisModeBadge } from './AnalysisModeBadge';
import { DocumentStatusMap } from './DocumentStatusMap';
import { PersonalizedChecklistSubmodule } from './PersonalizedChecklistSubmodule';

interface Module3ComplianceAuditorProps {
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  schemeRules?: SchemeRuleParameters;
  language: LanguageCode;
  onGoToLegal: () => void;
  onBackToDpr?: () => void;
  onComplianceProgress?: () => void;
  onOpenDpiRoadmap?: () => void;
  onApplyProfilePatch?: (patch: Partial<EnterpriseProfile>) => void;
}

export const Module3ComplianceAuditor: React.FC<Module3ComplianceAuditorProps> = ({
  profile,
  statePolicy,
  schemeRules = DEFAULT_SCHEME_RULES,
  language,
  onGoToLegal,
  onBackToDpr,
  onComplianceProgress,
  onOpenDpiRoadmap,
  onApplyProfilePatch,
}) => {
  const ui = getUiStrings(language);
  const langInfo = getLanguageInfo(language);

  const docStatusHook = useDocumentStatusMap({
    profile,
    statePolicy,
    language,
  });

  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>(() => ({
    udyam: Boolean(profile.existingUdyamNumber) || docStatusHook.statusMap.udyam === 'approved',
    gstin: Boolean(profile.existingGstin) || docStatusHook.statusMap.gstin === 'approved',
    'npci-aadhaar': docStatusHook.statusMap.bankPassbook ? docStatusHook.statusMap.bankPassbook === 'approved' : true,
    'cgtmse-cibil': docStatusHook.statusMap.dprFile ? docStatusHook.statusMap.dprFile === 'approved' : true,
    'pollution-noc': docStatusHook.statusMap.spcb === 'approved',
    'sector-license':
      docStatusHook.statusMap.fssai === 'approved' || docStatusHook.statusMap.shopAct === 'approved',
  }));

  const [activeSubModule, setActiveSubModule] = useState<'audit' | 'checklist'>('audit');
  const [entityType, setEntityType] = useState<EntityType>(() =>
    normalizeOwnership(profile.ownership, profile.category, profile.fixedCapexLakhs)
  );
  const handleEntityTypeChange = (nextEntity: EntityType) => {
    setEntityType(nextEntity);
    onApplyProfilePatch?.({ ownership: nextEntity });
  };
  const subModuleCopy = useMemo(() => getChecklistSubmoduleCopy(language), [language]);

  const [expandedRemediation, setExpandedRemediation] = useState<string | null>('pollution-noc');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [translatedItems, setTranslatedItems] = useState<
    Record<string, { title: string; summary: string; items: string[]; loading: boolean }>
  >({});

  // Multimodal AI Document Auditor state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docAudit, setDocAudit] = useState<{
    documentType: string;
    entityOrVendorName: string;
    gstinOrUdyamFound: string;
    hsnOrSacCodes: string[];
    detectedAmountLakhs: number;
    capexMatchStatus: string;
    verificationScore: number;
    suggestedComplianceIds: string[];
    findings: string[];
    warnings: string[];
    summary: string;
    source?: string;
    analysisMode?: 'full_ai' | 'quick_estimate' | 'cached_ai';
    fileName?: string;
  } | null>(null);
  const [listeningDocHelp, setListeningDocHelp] = useState(false);
  const [docVoiceFeedback, setDocVoiceFeedback] = useState<string | null>(null);
  const stopVoiceRef = useRef<(() => void) | null>(null);

  const handleToggleVoiceDocHelp = () => {
    if (listeningDocHelp) {
      stopVoiceRef.current?.();
      stopVoiceRef.current = null;
      setListeningDocHelp(false);
      return;
    }
    if (!isVoiceInputSupported()) {
      setDocVoiceFeedback('Speech recognition unavailable. Tap Fix Guide or Listen on any row.');
      return;
    }
    setListeningDocHelp(true);
    setDocVoiceFeedback(`Listening (${langInfo.nativeName}) — Say a compliance item e.g. "Udyam", "GST", "Pollution", or "CIBIL"...`);
    stopVoiceRef.current = startVoiceRecognition(
      langInfo.speechLang,
      (transcript) => {
        const q = transcript.toLowerCase();
        const match = COMPLIANCE_ITEMS.find(
          (item) =>
            q.includes(item.id.split('-')[0]) ||
            item.title.toLowerCase().split(' ').some((w) => w.length > 3 && q.includes(w)) ||
            item.authority.toLowerCase().split(' ').some((w) => w.length > 3 && q.includes(w))
        );
        if (match) {
          setExpandedRemediation(match.id);
          const msg = `${match.title}. ${match.description}. Action: ${match.remediationSteps.join('. ')}`;
          setDocVoiceFeedback(`Opened Fix Guide & reading: ${match.title}`);
          speakText(
            msg,
            langInfo.speechLang,
            () => setSpeakingId(match.id),
            () => setSpeakingId(null)
          );
        } else {
          setDocVoiceFeedback(`Heard "${transcript}". Try saying "Udyam", "GST", "NPCI", "CIBIL", or "Pollution".`);
        }
      },
      () => {
        setListeningDocHelp(false);
        stopVoiceRef.current = null;
      },
      (err) => {
        setListeningDocHelp(false);
        stopVoiceRef.current = null;
        setDocVoiceFeedback(`Voice stopped (${err}).`);
      },
      {
        languageCode: language,
        languageName: langInfo.englishName,
        nativeName: langInfo.nativeName,
        hintContext: 'MSME compliance item name such as Udyam, GST, Pollution NOC, CIBIL',
      }
    );
  };

  useEffect(() => {
    setCheckedIds((prev) => ({
      ...prev,
      udyam: Boolean(profile.existingUdyamNumber) || prev.udyam,
      gstin: Boolean(profile.existingGstin) || prev.gstin,
    }));
    const canonical = normalizeOwnership(
      profile.ownership,
      profile.category,
      profile.fixedCapexLakhs
    );
    setEntityType(canonical);
  }, [profile.existingUdyamNumber, profile.existingGstin, profile.ownership, profile.category, profile.fixedCapexLakhs]);

  const { score, criticalMissing, completedCount } = useMemo(() => {
    let total = 0;
    let missingCrit = 0;
    let done = 0;
    for (const item of COMPLIANCE_ITEMS) {
      if (checkedIds[item.id]) {
        total += item.weight;
        done += 1;
      } else if (item.critical) {
        missingCrit += 1;
      }
    }
    return { score: total, criticalMissing: missingCrit, completedCount: done };
  }, [checkedIds]);

  useEffect(() => {
    if (score >= 70) {
      onComplianceProgress?.();
    }
  }, [score, onComplianceProgress]);

  const personalizedReport = useMemo(
    () =>
      buildPersonalizedChecklist({
        profile,
        statePolicy,
        entityType,
        language,
        docStatusMap: docStatusHook.statusMap,
        checkedIds,
        schemeRules,
      }),
    [profile, statePolicy, entityType, language, docStatusHook.statusMap, checkedIds, schemeRules]
  );

  const syncComplianceFromDocUpdate = (
    docId: string,
    nextStatus: DocApprovalStatus,
    nextMapOverride?: Record<string, DocApprovalStatus>
  ) => {
    const linkedCompId = DOC_LINKED_COMPLIANCE_ID[docId as DocIconKey];
    if (!linkedCompId) return;
    const siblingDocs = COMPLIANCE_TO_DOC_IDS[linkedCompId] ?? [docId as DocIconKey];
    const effectiveMap = {
      ...docStatusHook.statusMap,
      ...(nextMapOverride || {}),
      [docId]: nextStatus,
    };
    const anyApproved = siblingDocs.some((sId) => effectiveMap[sId] === 'approved');
    setCheckedIds((prev) => ({
      ...prev,
      [linkedCompId]: nextStatus === 'approved' || anyApproved,
    }));
  };

  const toggleItem = (id: string) => {
    const nextChecked = !checkedIds[id];
    setCheckedIds((prev) => ({ ...prev, [id]: nextChecked }));
    const linkedDocs = COMPLIANCE_TO_DOC_IDS[id] ?? [];
    for (const dId of linkedDocs) {
      docStatusHook.setDocStatus(dId, nextChecked ? 'approved' : 'pending');
    }
  };

  const handleSetChecklistItemStatus = (
    item: PersonalizedChecklistItem,
    nextStatus: DocApprovalStatus
  ) => {
    if (item.docKey) {
      docStatusHook.setDocStatus(item.docKey, nextStatus);
      syncComplianceFromDocUpdate(item.docKey, nextStatus);
    } else if (item.complianceId) {
      setCheckedIds((prev) => ({
        ...prev,
        [item.complianceId!]: nextStatus === 'approved',
      }));
    }
  };

  const handleToggleChecklistItem = (item: PersonalizedChecklistItem) => {
    const nextStatus: DocApprovalStatus = item.status === 'approved' ? 'pending' : 'approved';
    handleSetChecklistItemStatus(item, nextStatus);
  };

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

  const handleTranslateItem = async (
    id: string,
    title: string,
    summary: string,
    steps: string[]
  ) => {
    if (language === 'en') return;
    const key = `${id}::${language}`;
    setTranslatedItems((prev) => ({
      ...prev,
      [key]: { title, summary, items: steps, loading: true },
    }));
    try {
      const res = await fetch('/api/ai/translate-policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cacheKey: `comp-${id}`,
          targetLanguageCode: language,
          targetLanguageName: langInfo.englishName,
          nativeName: langInfo.nativeName,
          script: langInfo.script,
          title,
          summary,
          items: steps,
        }),
      });
      const data = await res.json();
      setTranslatedItems((prev) => ({
        ...prev,
        [key]: {
          title: data.title || title,
          summary: data.summary || summary,
          items: Array.isArray(data.items) ? data.items : steps,
          loading: false,
        },
      }));
    } catch {
      setTranslatedItems((prev) => ({
        ...prev,
        [key]: { title, summary, items: steps, loading: false },
      }));
    }
  };

  const runDocumentVerification = async (payload: {
    fileName: string;
    mimeType?: string;
    base64Data?: string;
    sampleText?: string;
  }) => {
    setDocLoading(true);
    setDocError(null);
    try {
      const res = await fetch('/api/ai/verify-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          profile,
          statePolicy,
          languageName: langInfo.englishName,
          nativeName: langInfo.nativeName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Document verification failed');
      setDocAudit({ ...data, fileName: payload.fileName });
      onComplianceProgress?.();

      if (Array.isArray(data.suggestedComplianceIds) && data.suggestedComplianceIds.length > 0) {
        docStatusHook.applyComplianceIds(data.suggestedComplianceIds as string[]);
        setCheckedIds((prev) => {
          const next = { ...prev };
          for (const id of data.suggestedComplianceIds as string[]) {
            if (id in next) next[id] = true;
          }
          return next;
        });
      }
    } catch (err) {
      setDocError(err instanceof Error ? err.message : 'Unable to audit document');
    } finally {
      setDocLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setDocError('Please upload an image or PDF smaller than 8 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64Data = result.includes(',') ? result.split(',')[1] : result;
      runDocumentVerification({
        fileName: file.name,
        mimeType: file.type || 'image/png',
        base64Data,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleTestSampleInvoice = () => {
    const sampleInvoiceText = `PROFORMA INVOICE #BPE/2026-27/1042
Vendor: Bharat Precision Equipments Pvt. Ltd., Pune
Vendor GSTIN: 27AABCB4821M1Z5
Buyer: ${profile.enterpriseName || 'MSME Enterprise'} (${statePolicy.name})
Sector Equipment: Complete ${profile.sector} Plant & Machinery Line
HSN Codes: 8437, 8479
Taxable Value: INR ${(profile.fixedCapexLakhs / 1.18).toFixed(2)} Lakhs
IGST/CGST+SGST @18%: INR ${(profile.fixedCapexLakhs - profile.fixedCapexLakhs / 1.18).toFixed(2)} Lakhs
Grand Total: INR ${profile.fixedCapexLakhs.toFixed(2)} Lakhs`;
    runDocumentVerification({
      fileName: 'Sample_Machinery_Proforma_Invoice.txt',
      sampleText: sampleInvoiceText,
    });
  };

  const scoreLabel =
    score >= 85
      ? 'Loan-Ready (Low Rejection Risk)'
      : score >= 60
      ? 'Moderate Readiness — Fix Pending Items'
      : 'High Rejection Risk — Complete Critical Checks';

  return (
    <div className="space-y-6">
      {/* Top Readiness Summary Strip */}
      <div className="no-print bg-white border border-stone-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-xl bg-[#F8F7F4] border border-stone-200 flex flex-col items-center justify-center shrink-0">
            <span
              className={`font-mono tabular-nums text-2xl font-bold ${
                score >= 85
                  ? 'text-[#15803D]'
                  : score >= 60
                  ? 'text-[#B45309]'
                  : 'text-[#B91C1C]'
              }`}
            >
              {score}
            </span>
            <span className="text-[11px] font-mono text-slate-500">/ 100</span>
          </div>

          <div>
            <div className="text-xs text-slate-500 flex items-center">
              <span>{ui.step4Heading} · {ui.readinessScoreLabel} · {statePolicy.name}</span>
              <JargonTooltip termKey="COMPLIANCE_SCORE" />
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5 text-balance">{scoreLabel}</h2>
            <p className="text-xs text-slate-600 mt-1">
              {completedCount} of {COMPLIANCE_ITEMS.length} verifications complete ·{' '}
              {criticalMissing === 0
                ? 'Zero critical blockers remaining'
                : `${criticalMissing} critical blocker(s) pending`}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600">
              <span className="font-semibold text-slate-700">Sources:</span>
              <a
                href="https://udyamregistration.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0F2A4A] font-medium underline underline-offset-2 hover:text-[#15803D]"
              >
                udyamregistration.gov.in
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://www.gst.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0F2A4A] font-medium underline underline-offset-2 hover:text-[#15803D]"
              >
                gst.gov.in
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://foscos.fssai.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0F2A4A] font-medium underline underline-offset-2 hover:text-[#15803D]"
              >
                foscos.fssai.gov.in
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://www.kviconline.gov.in/pmegpeportal/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0F2A4A] font-medium underline underline-offset-2 hover:text-[#15803D]"
              >
                kviconline.gov.in
              </a>
              <span aria-hidden="true">·</span>
              <span className="text-slate-500">We do not store your Aadhaar or PAN.</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleVoiceDocHelp}
            className={`min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              listeningDocHelp
                ? 'bg-[#B91C1C] border-[#B91C1C] text-white animate-pulse'
                : 'border-emerald-300 bg-emerald-50 text-[#15803D] hover:bg-emerald-100'
            }`}
          >
            {listeningDocHelp ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{listeningDocHelp ? ui.stopAudio : `${ui.fixGuideBtn} (${langInfo.nativeName})`}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              handleSpeak(
                'compliance-summary',
                `Your MSME compliance readiness score is ${score} out of 100. ${scoreLabel}. ${completedCount} of ${COMPLIANCE_ITEMS.length} checks are verified.`
              )
            }
            className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg border border-stone-200 text-xs font-medium text-slate-700 hover:bg-stone-50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {speakingId === 'compliance-summary' ? (
              <VolumeX className="w-4 h-4 text-[#B91C1C]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#0F2A4A]" />
            )}
            <span>{speakingId === 'compliance-summary' ? ui.stopAudio : ui.listen}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubModule('checklist')}
            className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-[#0F2A4A] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-[#B45309]" />
            <span>{subModuleCopy.openChecklistBtn}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadPersonalizedChecklistPdf({
                report: personalizedReport,
                profile,
                statePolicy,
                entityType,
                score,
                language,
              })
            }
            className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-lg border border-[#0F2A4A] text-[#0F2A4A] bg-white hover:bg-[#0F2A4A]/5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            <span>{ui.downloadPdf}</span>
          </button>
        </div>
      </div>

      {/* Sub-Module Navigation Switcher */}
      <nav
        aria-label="Compliance Auditor Sub-Modules"
        className="no-print flex flex-wrap items-center justify-between gap-3 bg-white border border-stone-200 rounded-xl p-2"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveSubModule('audit')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubModule === 'audit'
                ? 'bg-[#0F2A4A] text-white'
                : 'text-slate-700 hover:bg-stone-100'
            }`}
          >
            <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{subModuleCopy.tabComplianceAudit}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubModule('checklist')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubModule === 'checklist'
                ? 'bg-[#0F2A4A] text-white'
                : 'text-slate-700 hover:bg-stone-100'
            }`}
          >
            <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {subModuleCopy.tabPrintChecklist} ({personalizedReport.counts.mandatoryTotal} {subModuleCopy.mandatorySuffix})
            </span>
          </button>
        </div>

        <div className="hidden md:block px-3 text-xs text-slate-500">
          {statePolicy.name} · {profile.sector} · {entityType}
        </div>
      </nav>

      {docVoiceFeedback && (
        <div className="no-print p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-950">
          {docVoiceFeedback}
        </div>
      )}

      {activeSubModule === 'checklist' ? (
        <PersonalizedChecklistSubmodule
          profile={profile}
          statePolicy={statePolicy}
          schemeRules={schemeRules}
          language={language}
          entityType={entityType}
          onChangeEntityType={handleEntityTypeChange}
          docStatusMap={docStatusHook.statusMap}
          checkedIds={checkedIds}
          score={score}
          onToggleChecklistItem={handleToggleChecklistItem}
          onSetItemStatus={handleSetChecklistItemStatus}
        />
      ) : (
        <>

      {/* Visual Color-Coded Document Status Map */}
      <DocumentStatusMap
        nodes={docStatusHook.nodes}
        statusMap={docStatusHook.statusMap}
        counts={docStatusHook.counts}
        profile={profile}
        statePolicy={statePolicy}
        language={language}
        onCycleStatus={(docId) => {
          const nextStatus = docStatusHook.cycleDocStatus(docId);
          syncComplianceFromDocUpdate(docId, nextStatus);
        }}
        onSetStatus={(docId, nextStatus) => {
          docStatusHook.setDocStatus(docId, nextStatus);
          syncComplianceFromDocUpdate(docId, nextStatus);
        }}
        variant="dashboard"
      />

      {/* Multimodal AI Document & Machinery Quote Auditor */}
      <section
        aria-label="AI Document and Machinery Quote Auditor"
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#0F2A4A]/8 text-[#0F2A4A] flex items-center justify-center shrink-0">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                AI Document &amp; Machinery Quote Verifier (Multimodal)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload a GST Proforma Invoice, Udyam Certificate, or GSTIN scan (JPG/PNG/PDF) to cross-check HSN, GSTIN, and ₹{profile.fixedCapexLakhs}L DPR capex match.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={docLoading}
              className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#0F2A4A] text-white text-xs font-semibold hover:bg-[#163A63] disabled:opacity-50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{docLoading ? '...' : ui.uploadDocBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleTestSampleInvoice}
              disabled={docLoading}
              className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#0F2A4A]" />
              <span>{ui.verifySampleBtn}</span>
            </button>
            {onOpenDpiRoadmap && (
              <button
                type="button"
                onClick={onOpenDpiRoadmap}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-stone-200 bg-[#F8F7F4] hover:bg-stone-100 text-xs font-medium text-[#0F2A4A] cursor-pointer"
              >
                DPI / API Roadmap
              </button>
            )}
          </div>
        </div>

        {docLoading && (
          <AiSkeletonCard
            rows={2}
            label="Inspecting GSTIN, HSN codes & Capex match..."
          />
        )}

        {docError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {docError}
          </div>
        )}

        {!docLoading && docAudit && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">{docAudit.fileName}</span>
              <AnalysisModeBadge
                mode={docAudit.analysisMode}
                source={docAudit.source}
                language={language}
              />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <div>
                <div className="text-slate-500">Document Type</div>
                <div className="font-semibold text-slate-900 mt-0.5">{docAudit.documentType}</div>
              </div>
              <div>
                <div className="text-slate-500">Vendor / Enterprise</div>
                <div className="font-semibold text-slate-900 mt-0.5 truncate" title={docAudit.entityOrVendorName}>
                  {docAudit.entityOrVendorName}
                </div>
              </div>
              <div>
                <div className="text-slate-500">GSTIN / Udyam ID</div>
                <div className="font-mono font-semibold text-[#0F2A4A] mt-0.5 break-all">
                  {docAudit.gstinOrUdyamFound}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Detected Value vs DPR</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  ₹{Number(docAudit.detectedAmountLakhs || 0).toFixed(2)}L ({docAudit.capexMatchStatus})
                </div>
              </div>
              <div>
                <div className="text-slate-500">Verification Score</div>
                <div
                  className={`font-mono tabular-nums font-bold text-sm mt-0.5 ${
                    docAudit.verificationScore >= 80 ? 'text-[#15803D]' : 'text-[#B45309]'
                  }`}
                >
                  {docAudit.verificationScore}/100
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <div className="font-semibold text-[#15803D]">
                  Verified Findings {docAudit.hsnOrSacCodes?.length ? `(HSN: ${docAudit.hsnOrSacCodes.join(', ')})` : ''}
                </div>
                <ul className="space-y-1 text-slate-700 leading-relaxed">
                  {docAudit.findings.map((f, idx) => (
                    <li key={idx}>• {f}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1">
                <div className="font-semibold text-[#B45309]">Pre-Bank Submission Checks</div>
                <ul className="space-y-1 text-slate-700 leading-relaxed">
                  {docAudit.warnings.map((w, idx) => (
                    <li key={idx}>• {w}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <span>{docAudit.summary}</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    handleSpeak(
                      'doc-audit-result',
                      `Document ${docAudit.documentType} from ${docAudit.entityOrVendorName}. Match status: ${docAudit.capexMatchStatus}. Score ${docAudit.verificationScore} out of 100. ${docAudit.summary}. ${docAudit.warnings.join('. ')}`
                    )
                  }
                  className="px-2.5 py-1 rounded-md border border-slate-200 bg-white text-xs font-semibold text-[#0F2A4A] hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                >
                  {speakingId === 'doc-audit-result' ? (
                    <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#15803D]" />
                  )}
                  <span>{speakingId === 'doc-audit-result' ? ui.stopAudio : 'Listen Audit Report'}</span>
                </button>
                {docAudit.suggestedComplianceIds?.length > 0 && (
                  <span className="font-semibold text-[#15803D]">
                    Auto-verified {docAudit.suggestedComplianceIds.length} checklist item(s) below
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Sub-Module 02 Direct Bridge Card */}
      <div className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-slate-500">
            Sub-Module 02 · {statePolicy.name} · {profile.sector} · {entityType}
          </div>
          <h3 className="font-display text-base font-bold text-[#0F2A4A]">
            {subModuleCopy.submoduleTitle}
          </h3>
          <p className="text-xs text-slate-600">
            {personalizedReport.counts.mandatoryIdentity} mandatory identity proofs &amp;{' '}
            {personalizedReport.counts.mandatoryRegistrations + personalizedReport.counts.mandatoryPermits}{' '}
            mandatory registrations/permits calculated for {statePolicy.name} ({personalizedReport.spcbBoardName}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveSubModule('checklist')}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F2A4A] hover:bg-[#163A63] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span>{subModuleCopy.openChecklistBtn}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() =>
              downloadPersonalizedChecklistPdf({
                report: personalizedReport,
                profile,
                statePolicy,
                entityType,
                score,
                language,
              })
            }
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-[#0F2A4A] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" aria-hidden="true" />
            <span>PDF ({statePolicy.code})</span>
          </button>
        </div>
      </div>

      {/* Interactive Checklist Rows */}
      <div className="bg-white border border-stone-200 rounded-xl divide-y divide-stone-200">
        {COMPLIANCE_ITEMS.map((item) => {
          const checked = Boolean(checkedIds[item.id]);
          const isExpanded = expandedRemediation === item.id;
          const tKey = `${item.id}::${language}`;
          const tData = translatedItems[tKey];
          const title = language !== 'en' && tData ? tData.title : item.title;
          const desc = language !== 'en' && tData ? tData.summary : item.description;
          const steps = language !== 'en' && tData ? tData.items : item.remediationSteps;

          return (
            <div key={item.id} className="p-4 sm:p-5">
              <div className="flex items-start gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-pressed={checked}
                  aria-label={`Toggle ${item.title}`}
                  className="-ml-1.5 sm:ml-0 min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] rounded-lg hover:bg-stone-100 flex items-center justify-center text-[#0F2A4A] cursor-pointer shrink-0"
                >
                  {checked ? (
                    <CheckSquare className="w-5 h-5 text-[#15803D]" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-slate-500">
                        {item.authority} · Weight{' '}
                        <span className="font-mono tabular-nums">{item.weight} pts</span>
                        {item.critical && !checked && (
                          <span className="text-[#B91C1C] font-semibold"> · {ui.mandatoryBadge}</span>
                        )}
                      </div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 mt-0.5">
                        {title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {language !== 'en' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleTranslateItem(
                              item.id,
                              item.title,
                              item.description,
                              item.remediationSteps
                            )
                          }
                          className="px-2.5 py-1.5 rounded-md border border-slate-200 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
                        >
                          <Languages className="w-3.5 h-3.5" />
                          <span>{tData?.loading ? '...' : ui.translateCard}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleSpeak(item.id, `${title}. ${desc}. ${steps.join('. ')}`)
                        }
                        aria-label={`Listen to ${item.title}`}
                        className="p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        {speakingId === item.id ? (
                          <VolumeX className="w-4 h-4 text-[#B91C1C]" />
                        ) : (
                          <Volume2 className="w-4 h-4 text-[#0F2A4A]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRemediation(isExpanded ? null : item.id)
                        }
                        className="px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 flex items-center gap-1 cursor-pointer"
                      >
                        <span>{ui.fixGuideBtn}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {desc}
                  </p>

                  {isExpanded && (
                    <div className="mt-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          {!checked && item.critical && (
                            <AlertTriangle className="w-3.5 h-3.5 text-[#B45309]" />
                          )}
                          1-Click Remediation Action Plan
                        </span>
                        <a
                          href={item.portalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-[#0F2A4A] hover:underline inline-flex items-center gap-1"
                        >
                          Official Portal <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700 leading-relaxed">
                        {steps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
        </>
      )}

      <StepFooterBar
        prevLabel={`${ui.back}: ${ui.dprTab}`}
        onPrev={onBackToDpr}
        nextLabel={`${ui.next}: ${ui.legalTab}`}
        nextHint={ui.legalHint}
        onNext={onGoToLegal}
      />
    </div>
  );
};
