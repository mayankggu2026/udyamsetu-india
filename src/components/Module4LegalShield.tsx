import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { ExternalLink, Languages, Mic, MicOff, Printer, ShieldAlert, Volume2, VolumeX } from 'lucide-react';
import { OBJECTION_SCRIPTS } from '../data/demoPresets';
import { getLanguageInfo, getUiStrings } from '../data/languages';
import {
  DprFinancialSummary,
  EnterpriseProfile,
  LanguageCode,
  StackingResult,
  StatePolicyRecord,
} from '../types/msme';
import { isVoiceInputSupported, speakText, startVoiceRecognition, stopSpeech } from '../utils/speech';
import { NearbyMsmeOfficesFinder } from './NearbyMsmeOfficesFinder';
import { StepFooterBar } from './JourneyStepper';
import { JargonTooltip } from './JargonTooltip';

interface Module4LegalShieldProps {
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  stacking: StackingResult;
  dpr: DprFinancialSummary;
  language: LanguageCode;
  onBackToCompliance?: () => void;
  onGoToRadar?: () => void;
}

export const Module4LegalShield: React.FC<Module4LegalShieldProps> = ({
  profile,
  statePolicy,
  stacking,
  dpr,
  language,
  onBackToCompliance,
  onGoToRadar,
}) => {
  const ui = getUiStrings(language);
  const langInfo = getLanguageInfo(language);

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [rehearsingId, setRehearsingId] = useState<string | null>(null);
  const [rehearsalTranscript, setRehearsalTranscript] = useState<Record<string, string>>({});
  const stopRehearsalRef = useRef<(() => void) | null>(null);
  const [translatedScripts, setTranslatedScripts] = useState<
    Record<string, { title: string; summary: string; loading: boolean }>
  >({});

  useEffect(() => {
    const slipPayload = JSON.stringify({
      portal: 'UdyamSetu India',
      unit: profile.enterpriseName,
      udyam: profile.existingUdyamNumber || 'Pending',
      state: statePolicy.code,
      ownership: profile.ownership || 'Proprietorship',
      tier: profile.tier,
      sector: profile.sector,
      category: profile.category,
      capexL: profile.fixedCapexLakhs,
      wcL: profile.workingCapitalLakhs,
      salesL: profile.projectedYear1SalesLakhs,
      equityL: stacking.ownEquityLakhs,
      subsidyL: stacking.effectiveCapitalSubsidyLakhs,
      loanL: stacking.totalBankExposureLakhs,
      cgtmsePct: stacking.cgtmseCoveragePercent,
      avgDscr: dpr.averageDscr,
    });
    QRCode.toDataURL(slipPayload, { width: 160, margin: 1 })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [profile, statePolicy.code, stacking, dpr.averageDscr]);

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

  const handleTwoWayRehearse = (id: string, objection: string, recommendedScript: string) => {
    if (rehearsingId === id) {
      stopRehearsalRef.current?.();
      stopRehearsalRef.current = null;
      stopSpeech();
      setRehearsingId(null);
      return;
    }
    stopSpeech();
    stopRehearsalRef.current?.();

    if (!isVoiceInputSupported()) {
      speakText(`Officer Objection: ${objection}. Recommended Answer: ${recommendedScript}`, langInfo.speechLang);
      return;
    }

    setRehearsingId(id);
    speakText(
      `Bank Officer asks: ${objection}. Now speak your answer.`,
      langInfo.speechLang,
      undefined,
      () => {
        stopRehearsalRef.current = startVoiceRecognition(
          langInfo.speechLang,
          (transcript) => {
            setRehearsalTranscript((prev) => ({ ...prev, [id]: transcript }));
            speakText(`Good practice. Remember to cite: ${recommendedScript}`, langInfo.speechLang);
          },
          () => {
            setRehearsingId(null);
            stopRehearsalRef.current = null;
          },
          () => {
            setRehearsingId(null);
            stopRehearsalRef.current = null;
          },
          {
            languageCode: language,
            languageName: langInfo.englishName,
            nativeName: langInfo.nativeName,
            hintContext: 'Practicing reply to bank branch officer loan objection',
          }
        );
      }
    );
  };

  const handleTranslateObjection = async (id: string, objection: string, script: string) => {
    if (language === 'en') return;
    const key = `${id}::${language}`;
    setTranslatedScripts((prev) => ({
      ...prev,
      [key]: { title: objection, summary: script, loading: true },
    }));
    try {
      const res = await fetch('/api/ai/translate-policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cacheKey: `obj-${id}`,
          targetLanguageCode: language,
          targetLanguageName: langInfo.englishName,
          nativeName: langInfo.nativeName,
          script: langInfo.script,
          title: objection,
          summary: script,
          items: [],
        }),
      });
      const data = await res.json();
      setTranslatedScripts((prev) => ({
        ...prev,
        [key]: {
          title: data.title || objection,
          summary: data.summary || script,
          loading: false,
        },
      }));
    } catch {
      setTranslatedScripts((prev) => ({
        ...prev,
        [key]: { title: objection, summary: script, loading: false },
      }));
    }
  };

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Top 2-Column Section: 1-Page QR Summary Slip + Escalation Authorities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 1-Page Bank Summary Slip with QR Code */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-5 print-break-inside-avoid">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-stone-200">
            <div>
              <div className="text-xs font-semibold text-slate-500">
                {ui.slipHeading}
              </div>
              <h2 className="font-display text-base font-bold text-slate-900 mt-0.5 text-balance">
                {profile.enterpriseName}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0F2A4A] text-white text-xs font-semibold hover:bg-[#163A63] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{ui.print}</span>
            </button>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row items-start gap-4">
            <div className="shrink-0 p-2 bg-white border border-slate-200 rounded-lg">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="QR Code summarizing MSME credit proposal"
                  className="w-28 h-28 object-contain"
                />
              ) : (
                <div className="w-28 h-28 bg-slate-100 flex items-center justify-center text-xs text-slate-500">
                  QR Ready
                </div>
              )}
            </div>

            <div className="flex-1 text-xs space-y-1.5 font-mono tabular-nums text-slate-700">
              <div>
                <span className="font-sans text-slate-500">Promoter &amp; Structure: </span>
                <span className="font-sans font-semibold text-slate-900">
                  {profile.promoterName} · {profile.ownership || 'Proprietorship'}
                </span>
              </div>
              <div>
                <span className="font-sans text-slate-500">Location: </span>
                <span className="font-sans text-slate-900">
                  {profile.district}, {statePolicy.name} ({profile.zone})
                </span>
              </div>
              <div>
                <span className="font-sans text-slate-500">Udyam: </span>
                {profile.existingUdyamNumber || 'To Be Linked'}
              </div>
              <div>
                <span className="font-sans text-slate-500">Outlay (Capex + WC): </span>₹
                {stacking.totalProjectCostLakhs.toFixed(2)}L (₹{profile.fixedCapexLakhs.toFixed(2)}L + ₹
                {profile.workingCapitalLakhs.toFixed(2)}L)
              </div>
              <div>
                <span className="font-sans text-slate-500">Own Equity ({stacking.promoterContributionPercent}%): </span>₹
                {stacking.ownEquityLakhs.toFixed(2)}L ·{' '}
                <span className="font-sans text-slate-500">Capital Subsidy: </span>₹
                {stacking.effectiveCapitalSubsidyLakhs.toFixed(2)}L
              </div>
              <div className="flex items-center flex-wrap gap-1">
                <span className="font-sans text-slate-500">Bank Exposure: </span>₹
                {stacking.totalBankExposureLakhs.toFixed(2)}L (CGTMSE {stacking.cgtmseCoveragePercent}%)
                <JargonTooltip termKey="CGTMSE" />
              </div>
              <div className="flex items-center flex-wrap gap-1">
                <span className="font-sans text-slate-500">5-Yr Avg DSCR: </span>
                <span className="font-bold text-[#15803D]">{dpr.averageDscr.toFixed(2)}x</span>
                <JargonTooltip termKey="DSCR" />
              </div>
              <div className="font-sans text-[11px] font-semibold text-[#B45309] pt-1">
                {stacking.indicativeNotice}
              </div>
            </div>
          </div>
        </div>

        {/* Statutory Escalation Dossier */}
        <div className="no-print lg:col-span-7 bg-white border border-stone-200 rounded-xl p-5">
          <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#B45309]" />
            <span>{ui.step5Heading}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            If a bank branch unlawfully demands collateral, stalls sanction beyond RBI timelines, or a corporate buyer delays payment past 45 days:
          </p>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
              <div className="font-bold text-slate-900">1. District Industries Centre (GM-DIC) &amp; LDM</div>
              <p className="text-slate-600 mt-1 leading-relaxed">
                Escalate pending PMEGP/State CIS files to General Manager DIC ({statePolicy.nodalAgency}) and Lead District Manager (LDM) during quarterly DCC/BLBC review.
              </p>
              <a
                href={statePolicy.nodalPortal}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-semibold text-[#0F2A4A] hover:underline"
              >
                {statePolicy.name} Portal <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
              <div className="font-bold text-slate-900">2. MSME Samadhaan (45-Day Delayed Payment)</div>
              <p className="text-slate-600 mt-1 leading-relaxed">
                Under Sections 15–18 of MSMED Act 2006, file unpaid corporate/PSU buyer invoices (&gt;45 days) with MSEFC for compound interest at 3x RBI Bank Rate.
              </p>
              <a
                href="https://samadhaan.msme.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-semibold text-[#0F2A4A] hover:underline"
              >
                samadhaan.msme.gov.in <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
              <div className="font-bold text-slate-900">3. MSME Champions Portal (Grievance Cell)</div>
              <p className="text-slate-600 mt-1 leading-relaxed">
                Centralized Ministry of MSME portal linked to CPGRAMS for bank credit bottlenecks, GeM issues, and subsidy release delays.
              </p>
              <a
                href="https://champions.msme.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-semibold text-[#0F2A4A] hover:underline"
              >
                champions.msme.gov.in <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50">
              <div className="font-bold text-slate-900">4. RBI Integrated Ombudsman (CMS)</div>
              <p className="text-slate-600 mt-1 leading-relaxed">
                File formal complaint if a bank demands collateral on MSE loans ≤₹10L or refuses written rejection reasons beyond 30 days.
              </p>
              <a
                href="https://cms.rbi.org.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-semibold text-[#0F2A4A] hover:underline"
              >
                cms.rbi.org.in <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Google Maps Grounding: Nearby DIC, SIDBI/Lead Bank Branches & Industrial Parks */}
      <NearbyMsmeOfficesFinder profile={profile} statePolicy={statePolicy} language={language} />

      {/* Interactive Branch Officer Objection Counter-Scripts */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-5">
        <div className="pb-3 border-b border-slate-100">
          <h2 className="font-display text-base font-bold text-slate-900">
            {ui.objectionHeading}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tap Listen ({langInfo.nativeName}) or Translate to rehearse lawful RBI/CGTMSE/MSMED Act responses before your branch interview.
          </p>
        </div>

        <div className="divide-y divide-slate-200">
          {OBJECTION_SCRIPTS.map((item) => {
            const tKey = `${item.id}::${language}`;
            const tState = translatedScripts[tKey];
            const objText = language !== 'en' && tState ? tState.title : item.bankObjection;
            const scriptText = language !== 'en' && tState ? tState.summary : item.counterScript;

            return (
              <div key={item.id} className="py-4 first:pt-3 last:pb-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#B91C1C]">
                      Objection: {objText}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Authority: {item.rbiOrGovtCircular}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {language !== 'en' && (
                      <button
                        type="button"
                        onClick={() =>
                          handleTranslateObjection(
                            item.id,
                            item.bankObjection,
                            item.counterScript
                          )
                        }
                        className="px-2.5 py-1.5 rounded-md border border-slate-200 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
                      >
                        <Languages className="w-3.5 h-3.5" />
                        <span>{tState?.loading ? '...' : ui.translateCard}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleTwoWayRehearse(item.id, objText, scriptText)}
                      className={`px-3 py-1.5 rounded-md border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                        rehearsingId === item.id
                          ? 'bg-[#B91C1C] border-[#B91C1C] text-white animate-pulse'
                          : 'bg-emerald-50 border-emerald-300 text-[#15803D] hover:bg-emerald-100'
                      }`}
                    >
                      {rehearsingId === item.id ? (
                        <MicOff className="w-3.5 h-3.5" />
                      ) : (
                        <Mic className="w-3.5 h-3.5" />
                      )}
                      <span>{rehearsingId === item.id ? ui.stopAudio : ui.rehearseBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSpeak(item.id, scriptText)}
                      className="px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                    >
                      {speakingId === item.id ? (
                        <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
                      )}
                      <span>{speakingId === item.id ? ui.stopAudio : ui.listen}</span>
                    </button>
                  </div>
                </div>

                {rehearsalTranscript[item.id] && (
                  <div className="mt-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
                    <span className="font-semibold">Your Spoken Practice Answer: </span>
                    &ldquo;{rehearsalTranscript[item.id]}&rdquo;
                  </div>
                )}

                <p className="mt-2 text-sm text-slate-800 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
                  {scriptText}
                </p>
                <div className="mt-1.5 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">Attach: </span>
                  {item.evidenceToAttach}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Printable Legal Representation Letter */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 print-break-inside-avoid">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 mb-4">
          <h2 className="font-display text-base font-bold text-slate-900">
            Printable Representation Letter (Citing RBI Collateral-Free MSME Norms)
          </h2>
          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleSpeak(
                  'rep-letter',
                  `Representation letter to the Branch Manager for ${profile.enterpriseName}. Total project outlay is ${stacking.totalProjectCostLakhs.toFixed(2)} Lakhs with eligible capital subsidy of ${stacking.effectiveCapitalSubsidyLakhs.toFixed(2)} Lakhs and 5-year average DSCR of ${dpr.averageDscr.toFixed(2)}. Under RBI Master Direction on Lending to MSME Sector and CGTMSE ${stacking.cgtmseCoveragePercent} percent guarantee guidelines, kindly appraise this proposal on cash-flow viability without third-party immovable collateral.`
                )
              }
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              {speakingId === 'rep-letter' ? (
                <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#0F2A4A]" />
              )}
              <span>{speakingId === 'rep-letter' ? ui.stopAudio : ui.listen}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Letter</span>
            </button>
          </div>
        </div>

        <div className="text-xs sm:text-sm text-slate-800 space-y-3 leading-relaxed font-sans max-w-3xl">
          <div className="flex justify-between">
            <span>Date: {todayFormatted}</span>
            <span className="font-mono">Ref: UDYAMSETU/{statePolicy.code}/{profile.tier.toUpperCase()}</span>
          </div>
          <div>
            <strong>To,</strong>
            <br />
            The Branch Manager / Credit Officer,
            <br />
            [Name of Scheduled Commercial Bank &amp; Branch], {profile.district}, {statePolicy.name}
          </div>
          <div>
            <strong>
              Subject: Request for Credit Appraisal under RBI Collateral-Free MSE Norms &amp; CGTMSE
              Coverage for {profile.enterpriseName} (Total Exposure: ₹
              {stacking.totalBankExposureLakhs.toFixed(2)} Lakh)
            </strong>
          </div>
          <p>Sir / Madam,</p>
          <p>
            I, <strong>{profile.promoterName || 'the undersigned promoter'}</strong>, am submitting
            a Detailed Project Report (DPR) for setting up{' '}
            <strong>{profile.enterpriseName}</strong> ({profile.ownership || 'Proprietorship'} · {profile.tier} Enterprise · {profile.sector} ·{' '}
            {profile.category}) in {profile.district}, {statePolicy.name} ({profile.zone}). My
            Udyam Registration Number is{' '}
            <strong className="font-mono">
              {profile.existingUdyamNumber || '[To be attached]'}
            </strong>
            .
          </p>
          <p>
            The total project outlay is ₹{stacking.totalProjectCostLakhs.toFixed(2)} Lakh (Fixed
            Capex ₹{profile.fixedCapexLakhs.toFixed(2)}L + Working Capital ₹
            {profile.workingCapitalLakhs.toFixed(2)}L; Projected Year-1 Sales ₹
            {profile.projectedYear1SalesLakhs.toFixed(2)}L), funded via Promoter Contribution of ₹
            {stacking.ownEquityLakhs.toFixed(2)} Lakh ({stacking.promoterContributionPercent}%), eligible capital subsidy of ₹
            {stacking.effectiveCapitalSubsidyLakhs.toFixed(2)} Lakh ({stacking.capitalSubsidySchemeName}), and bank credit exposure of ₹
            {stacking.totalBankExposureLakhs.toFixed(2)} Lakh. Five-year state revenue
            incentives under <strong>{statePolicy.policyName}</strong> are estimated at ₹
            {stacking.totalFiveYearRevenueBenefitLakhs.toFixed(2)} Lakh ({stacking.indicativeNotice}). The 5-year projected
            average DSCR is <strong>{dpr.averageDscr.toFixed(2)}x</strong> (Minimum{' '}
            {dpr.minimumDscr.toFixed(2)}x), with Break-Even at {dpr.breakEvenPercent}% capacity.
          </p>
          <p>
            In accordance with the <strong>RBI Master Direction on Lending to MSME Sector</strong>{' '}
            (mandating zero collateral for MSE loans up to ₹10 Lakh) and{' '}
            <strong>CGTMSE Guarantee Guidelines</strong> (providing{' '}
            {stacking.cgtmseCoveragePercent}% collateral-free guarantee coverage up to ₹5 Crore
            without third-party personal guarantees), I respectfully request that this proposal be
            appraised on cash-flow viability and CGTMSE coverage rather than immovable collateral.
          </p>
          <p>
            Kindly issue a dated acknowledgement / JanSamarth reference ID and process the proposal
            within the BCSBI/RBI turnaround norm.
          </p>
          <div className="pt-4">
            Yours faithfully,
            <br />
            <strong>{profile.promoterName || 'Authorized Signatory'}</strong>
            <br />
            For {profile.enterpriseName}
          </div>
        </div>
      </div>

      <StepFooterBar
        prevLabel={`${ui.back}: ${ui.complianceTab}`}
        onPrev={onBackToCompliance}
        nextLabel={`${ui.next}: ${ui.radarTab}`}
        nextHint={ui.radarHint}
        onNext={onGoToRadar}
      />
    </div>
  );
};
