import React from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  FileCheck2,
  Landmark,
  ShieldCheck,
  X,
} from 'lucide-react';

interface DpiRoadmapModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LIVE_HACKATHON_CAPABILITIES = [
  {
    title: 'Deterministic All-India Policy Stacker',
    detail:
      'Rule-checked Central & 36 State/UT schemes enforcing PMEGP vs. State CIS non-double-dipping, sector caps, and Nayak Committee WC norms.',
    icon: Cpu,
  },
  {
    title: 'Multimodal Gemini Proforma & Certificate Auditor',
    detail:
      'Extracts GSTIN, HSN codes, taxable value, and Capex alignment from real JPG/PNG/PDF vendor quotes using Gemini Vision. Needs an AI key on the server; off when no key is set.',
    icon: FileCheck2,
  },
  {
    title: 'Multi-Client Cloud Firestore Workspaces',
    detail:
      'Verified Google Auth + isolated `/users/{uid}/dossiers` storage allowing founders and CSC/VLE advisors to manage client portfolios.',
    icon: Database,
  },
  {
    title: 'Search & Maps Grounded Circular Radar + DIC Locator',
    detail:
      'Live web-grounded 2025–2026 MSME circular checks and geospatial nearby DIC/SIDBI/Lead Bank branch discovery. Needs an AI key on the server; off when no key is set.',
    icon: ShieldCheck,
  },
];

const PRODUCTION_DPI_HOOKS = [
  {
    system: 'Udyam Registration NIC API (API Setu)',
    purpose: 'One-click URN OTP verification to auto-hydrate NIC 5-digit codes, enterprise tier, and date of incorporation.',
    partner: 'Ministry of MSME / NIC',
    status: 'Planned: needs partner access',
  },
  {
    system: 'GSTN Public Taxpayer & GSTR Summary API',
    purpose: 'Automated GSTIN active status verification, HSN validation, and 12-month reported B2B/B2C turnover reconciliation.',
    partner: 'GSTN GSP / API Setu',
    status: 'Planned: not integrated yet',
  },
  {
    system: 'JanSamarth & SIDBI Udyami Mitra Webhook',
    purpose: 'Direct JSON/PDF DPR payload handoff for PMEGP, Mudra, and CGTMSE provisional credit guarantee pre-screening.',
    partner: 'SIDBI / DFS National Portal',
    status: 'Planned: no agreement yet',
  },
  {
    system: 'RBI Account Aggregator (AA / Sahamati) Flow',
    purpose: 'Consent-based 12-month bank statement cash-flow ingestion to replace self-declared Year-1 turnover projections.',
    partner: 'RBI Licensed AA FIPs',
    status: 'Planned: not integrated yet',
  },
];

export const DpiRoadmapModal: React.FC<DpiRoadmapModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="India Stack DPI & API Integration Architecture"
    >
      <div className="bg-white border border-stone-200 rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-200 bg-[#F8F7F4] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#0F2A4A] text-white flex items-center justify-center shrink-0">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                Live Capabilities vs. Production India Stack DPI Roadmap
              </h2>
              <p className="text-xs text-slate-500">
                Transparent separation of live AI/Cloud features from gated institutional APIs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close DPI Roadmap Modal"
            className="min-w-[40px] min-h-[40px] rounded-lg border border-stone-200 bg-white text-slate-600 hover:bg-stone-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Live Today */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
              <h3 className="font-display text-sm font-bold text-slate-900">
                Active Live in UdyamSetu Today
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LIVE_HACKATHON_CAPABILITIES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <Icon className="w-4 h-4 text-[#15803D] shrink-0" />
                      <span>{item.title}</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Planned DPI Hooks */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#0F2A4A]" />
              <h3 className="font-display text-sm font-bold text-slate-900">
                Phase-2 Production DPI Connectors (Require Govt / NBFC Onboarding)
              </h3>
            </div>
            <div className="border border-stone-200 rounded-xl divide-y divide-stone-200 overflow-hidden">
              {PRODUCTION_DPI_HOOKS.map((hook) => (
                <div
                  key={hook.system}
                  className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#0F2A4A] shrink-0" />
                      <span>{hook.system}</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{hook.purpose}</p>
                    <div className="text-[11px] text-slate-500">Nodal Body: {hook.partner}</div>
                  </div>
                  <span className="self-start text-[11px] font-semibold px-2.5 py-1 rounded-md bg-stone-100 text-slate-700 whitespace-nowrap shrink-0">
                    {hook.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="px-5 py-3.5 border-t border-stone-200 bg-[#F8F7F4] flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500">
            Financial engine verified by automated Vitest unit tests across scheme caps &amp; DSCR norms.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0F2A4A] text-white text-xs font-semibold hover:bg-[#163A63] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
