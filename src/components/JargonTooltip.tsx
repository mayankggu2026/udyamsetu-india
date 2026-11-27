import React, { useEffect, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';

export const JARGON_GLOSSARY = {
  CIS: {
    term: 'Capital Investment Subsidy (CIS)',
    plain:
      'A government cash grant (15%–35% of machinery & project cost) that directly reduces the net bank loan you need to repay.',
  },
  EMI: {
    term: 'Equated Monthly Installment (EMI)',
    plain:
      'Fixed monthly bank repayment covering principal + interest. State interest subsidies effectively lower this monthly outflow.',
  },
  CGTMSE: {
    term: 'CGTMSE Collateral-Free Guarantee',
    plain:
      'A central government guarantee covering 75%–85% of your MSME loan up to ₹5 Crore so banks lend without demanding land or property mortgage.',
  },
  SGST: {
    term: 'Net SGST Reimbursement',
    plain:
      'Your State Government refunds up to 75%–100% of the State GST tax you pay on finished goods sold over 5–10 years.',
  },
  DSCR: {
    term: 'DSCR (Debt Service Coverage Ratio)',
    plain:
      'Annual cash profit before interest & depreciation divided by annual loan principal + interest due. Banks require ≥ 1.25x (₹1.25 cash for every ₹1 due).',
  },
  MIN_DSCR: {
    term: 'Minimum DSCR (Year-1 Cushion)',
    plain:
      'Your tightest loan-repayment year (usually Year 1 during ramp-up). Keeping Min DSCR ≥ 1.25x shows banks you will not default even early on.',
  },
  BEP: {
    term: 'Break-Even Point (BEP)',
    plain:
      'The minimum percentage of Year-1 sales capacity needed to cover all fixed costs, salaries, interest, and depreciation with zero loss. Lower is safer.',
  },
  DEBT_EQUITY: {
    term: 'Debt-Equity Ratio (TOL / TNW)',
    plain:
      'Total bank loan compared to your own invested equity + capital subsidy cushion. Indian banks generally cap MSME Debt-Equity at ≤ 3.00:1.',
  },
  PAYBACK: {
    term: 'Payback Period',
    plain:
      'How many years it takes for your business post-tax cash flows to recover the total fixed & working capital invested.',
  },
  NAYAK: {
    term: 'RBI Nayak Committee Working Capital',
    plain:
      'Standard RBI rule for MSMEs: Working Capital is fixed at 25% of Year-1 turnover (20% funded by bank Cash Credit limit + 5% own margin).',
  },
  EBITDA: {
    term: 'EBITDA (Operating Cash Profit)',
    plain:
      'Earnings Before Interest, Taxes, Depreciation & Amortization — the core cash your unit generates from operations before paying the bank or taxes.',
  },
  PAT: {
    term: 'Net Profit After Tax (PAT)',
    plain:
      'Your true bottom-line profit left after paying raw materials, salaries, power, bank interest, depreciation, and income tax.',
  },
  COMPLIANCE_SCORE: {
    term: 'Bank Readiness Compliance Score',
    plain:
      'Weighted 0–100 readiness index checking Udyam, GSTIN, CIBIL/CGTMSE, Aadhaar-NPCI, and sector NOCs to prevent branch-level loan rejection.',
  },
} as const;

export type JargonKey = keyof typeof JARGON_GLOSSARY;

interface JargonTooltipProps {
  termKey: JargonKey;
  align?: 'left' | 'center' | 'right';
}

export const JargonTooltip: React.FC<JargonTooltipProps> = ({ termKey, align = 'center' }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const entry = JARGON_GLOSSARY[termKey];

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const alignClasses =
    align === 'right'
      ? 'right-0'
      : align === 'left'
      ? 'left-0'
      : 'left-1/2 -translate-x-1/2';

  const arrowClasses =
    align === 'right'
      ? 'right-2'
      : align === 'left'
      ? 'left-2'
      : 'left-1/2 -translate-x-1/2';

  return (
    <span
      ref={containerRef}
      className="group/tooltip relative inline-flex items-center align-middle ml-1"
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-label={`Explain ${entry.term}`}
        className="inline-flex items-center justify-center w-6 h-6 sm:w-5 sm:h-5 rounded-full text-slate-400 hover:text-[#0F2A4A] hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-[#0F2A4A] transition-colors cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      <span
        role="tooltip"
        className={`no-print absolute z-50 top-full mt-2 w-64 sm:w-72 p-3 rounded-xl bg-[#0F2A4A] text-white text-left shadow-xl transition-all duration-150 ${alignClasses} ${
          open
            ? 'opacity-100 visible translate-y-0 pointer-events-auto'
            : 'opacity-0 invisible -translate-y-1 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:visible group-hover/tooltip:translate-y-0 group-focus-within/tooltip:opacity-100 group-focus-within/tooltip:visible group-focus-within/tooltip:translate-y-0'
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute -top-1.5 w-3 h-3 rotate-45 bg-[#0F2A4A] ${arrowClasses}`}
        />
        <span className="relative block font-display text-xs font-bold text-white mb-1">
          {entry.term}
        </span>
        <span className="relative block text-[11px] text-slate-200 leading-relaxed font-normal">
          {entry.plain}
        </span>
      </span>
    </span>
  );
};
