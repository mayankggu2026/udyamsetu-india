import React, { useEffect, useMemo, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { DprFinancialSummary } from '../types/msme';

interface LoanAmortizationTimelineProps {
  dpr: DprFinancialSummary;
  netTermLoanLakhs: number;
  loanTenureYears: number;
  interestRatePercent: number;
}

export const LoanAmortizationTimeline: React.FC<LoanAmortizationTimelineProps> = ({
  dpr,
  netTermLoanLakhs,
  loanTenureYears,
  interestRatePercent,
}) => {
  const [selectedYear, setSelectedYear] = useState<number>(1);
  const [animSeed, setAnimSeed] = useState<number>(0);
  const [isStepping, setIsStepping] = useState<boolean>(false);

  const timelineRows = useMemo(() => {
    let runningOpening = netTermLoanLakhs;
    return dpr.years.map((y) => {
      const openingLakhs = Number(runningOpening.toFixed(2));
      const principalLakhs = y.principalRepaymentLakhs;
      const interestLakhs = y.interestOnTermLoanLakhs;
      const totalPaymentLakhs = Number((principalLakhs + interestLakhs).toFixed(2));
      const principalSharePct =
        totalPaymentLakhs > 0 ? Math.round((principalLakhs / totalPaymentLakhs) * 100) : 100;
      const interestSharePct = Math.max(0, 100 - principalSharePct);
      const retiredPct =
        netTermLoanLakhs > 0
          ? Math.min(100, Math.round(((netTermLoanLakhs - y.closingTermLoanLakhs) / netTermLoanLakhs) * 100))
          : 100;
      runningOpening = y.closingTermLoanLakhs;

      return {
        year: y.year,
        openingLakhs,
        principalLakhs,
        interestLakhs,
        totalPaymentLakhs,
        closingLakhs: y.closingTermLoanLakhs,
        principalSharePct,
        interestSharePct,
        retiredPct,
        dscr: y.dscr,
      };
    });
  }, [dpr.years, netTermLoanLakhs]);

  const maxAnnualOutflow = useMemo(
    () => Math.max(1, ...timelineRows.map((r) => r.totalPaymentLakhs)),
    [timelineRows]
  );

  useEffect(() => {
    if (!isStepping) return;
    const timer = window.setInterval(() => {
      setSelectedYear((prev) => {
        if (prev >= 5) {
          setIsStepping(false);
          return 5;
        }
        return prev + 1;
      });
    }, 900);
    return () => window.clearInterval(timer);
  }, [isStepping]);

  const activeRow =
    timelineRows.find((r) => r.year === selectedYear) ?? timelineRows[0];

  const handlePlayLifecycle = () => {
    setSelectedYear(1);
    setAnimSeed((s) => s + 1);
    setIsStepping(true);
  };

  const y5RetiredPct = timelineRows[timelineRows.length - 1]?.retiredPct ?? 0;

  return (
    <div className="print-break-inside-avoid p-4 sm:p-5 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-4">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-3 border-b border-stone-200">
        <div>
          <h4 className="font-display text-sm font-bold text-slate-900">
            5-Year Loan Amortization Lifecycle (Principal vs. Interest)
          </h4>
          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            Opening Term Loan ₹{netTermLoanLakhs.toFixed(2)}L · {loanTenureYears}-yr schedule @{' '}
            {interestRatePercent}% ·{' '}
            <span className="font-semibold text-[#15803D]">{y5RetiredPct}% retired by Year 5</span>
          </p>
        </div>

        <div className="no-print flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0F2A4A]" />
              Principal Repaid
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#B45309]" />
              Term Interest
            </span>
          </div>

          <button
            type="button"
            onClick={handlePlayLifecycle}
            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-stone-300 hover:bg-stone-50 text-xs font-semibold text-[#0F2A4A] inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isStepping ? (
              <>
                <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                <span>Playing Y{selectedYear}/5</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Animate Lifecycle</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Horizontal 5-Year Milestone Stepper Track */}
      <div className="no-print relative pt-1 pb-2">
        <div className="hidden sm:block absolute left-8 right-8 top-6 h-1 bg-stone-200 rounded-full overflow-hidden">
          <motion.div
            key={`track-${animSeed}-${selectedYear}`}
            initial={{ width: '0%' }}
            animate={{ width: `${((selectedYear - 1) / 4) * 100}%` }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="h-full bg-[#15803D]"
          />
        </div>

        <div className="relative grid grid-cols-5 gap-2">
          {timelineRows.map((row) => {
            const isSelected = row.year === selectedYear;
            const isReached = row.year <= selectedYear;
            return (
              <button
                key={row.year}
                type="button"
                onClick={() => {
                  setIsStepping(false);
                  setSelectedYear(row.year);
                }}
                className={`min-h-[44px] p-2 rounded-xl border text-center transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#0F2A4A] border-[#0F2A4A] text-white'
                    : isReached
                    ? 'bg-white border-emerald-300 text-slate-900 hover:bg-stone-50'
                    : 'bg-white border-stone-200 text-slate-600 hover:bg-stone-50'
                }`}
              >
                <div className="font-mono tabular-nums text-xs font-bold">Year {row.year}</div>
                <div
                  className={`font-mono tabular-nums text-[10px] mt-0.5 ${
                    isSelected ? 'text-slate-200' : 'text-[#15803D] font-semibold'
                  }`}
                >
                  {row.retiredPct}% paid
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated Principal vs Interest Stacked Bars per Year */}
      <div className="space-y-2.5">
        {timelineRows.map((row, idx) => {
          const scalePct = Math.max(18, Math.round((row.totalPaymentLakhs / maxAnnualOutflow) * 100));
          const principalBarPct = Math.round((scalePct * row.principalSharePct) / 100);
          const interestBarPct = Math.max(2, scalePct - principalBarPct);
          const isSelected = row.year === selectedYear;

          return (
            <div
              key={`${row.year}-${animSeed}`}
              onClick={() => {
                setIsStepping(false);
                setSelectedYear(row.year);
              }}
              className={`p-2.5 rounded-lg border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-white border-[#0F2A4A]/40'
                  : 'bg-white/70 border-stone-200 hover:bg-white'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono tabular-nums font-bold text-[#0F2A4A]">
                    Y{row.year}
                  </span>
                  <span className="text-slate-600 font-mono tabular-nums">
                    Principal ₹{row.principalLakhs.toFixed(2)}L ({row.principalSharePct}%) + Interest ₹
                    {row.interestLakhs.toFixed(2)}L ({row.interestSharePct}%)
                  </span>
                </div>
                <span className="font-mono tabular-nums text-[11px] text-slate-500">
                  Closing Bal:{' '}
                  <strong className="text-slate-900">₹{row.closingLakhs.toFixed(2)}L</strong>
                </span>
              </div>

              <div className="h-3.5 w-full rounded-full bg-stone-100 overflow-hidden flex">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${principalBarPct}%` }}
                  transition={{ duration: 0.55, delay: idx * 0.08, ease: 'easeOut' }}
                  className="h-full bg-[#0F2A4A]"
                  title={`Year ${row.year} Principal: ₹${row.principalLakhs.toFixed(2)}L`}
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${interestBarPct}%` }}
                  transition={{ duration: 0.55, delay: idx * 0.08 + 0.1, ease: 'easeOut' }}
                  className="h-full bg-[#B45309]"
                  title={`Year ${row.year} Interest: ₹${row.interestLakhs.toFixed(2)}L`}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Year Amortization Ledger Summary */}
      {activeRow && (
        <motion.div
          key={`focus-${activeRow.year}-${activeRow.closingLakhs}`}
          initial={{ opacity: 0.4, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-stone-200 text-xs"
        >
          <div>
            <div className="text-slate-500">Y{activeRow.year} Opening Debt</div>
            <div className="font-mono tabular-nums font-bold text-slate-900 mt-0.5">
              ₹{activeRow.openingLakhs.toFixed(2)}L
            </div>
          </div>
          <div>
            <div className="text-slate-500">Principal vs. Interest</div>
            <div className="font-mono tabular-nums font-bold text-[#0F2A4A] mt-0.5">
              ₹{activeRow.principalLakhs.toFixed(2)}L / ₹{activeRow.interestLakhs.toFixed(2)}L
            </div>
          </div>
          <div>
            <div className="text-slate-500">Closing Balance</div>
            <div className="font-mono tabular-nums font-bold text-[#15803D] mt-0.5">
              ₹{activeRow.closingLakhs.toFixed(2)}L ({activeRow.retiredPct}% paid)
            </div>
          </div>
          <div>
            <div className="text-slate-500">Repayment DSCR</div>
            <div
              className={`font-mono tabular-nums font-bold mt-0.5 ${
                activeRow.dscr >= 1.25 ? 'text-[#15803D]' : 'text-[#B91C1C]'
              }`}
            >
              {activeRow.dscr.toFixed(2)}x ({activeRow.dscr >= 1.25 ? 'Healthy' : 'Tight'})
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
