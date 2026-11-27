import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DprFinancialSummary } from '../types/msme';
import { JargonTooltip } from './JargonTooltip';

interface DprCashFlowChartsProps {
  dpr: DprFinancialSummary;
}

interface ChartDatum {
  yearLabel: string;
  year: number;
  cashAvailableLakhs: number;
  debtServiceLakhs: number;
  netSurplusLakhs: number;
  ebitdaLakhs: number;
  dscr: number;
}

interface CustomTooltipPayloadItem {
  payload?: ChartDatum;
}

const CashFlowTooltip: React.FC<{
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
}> = ({ active, payload }) => {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;

  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-lg p-3 text-xs space-y-1.5 min-w-[205px]">
      <div className="font-display font-bold text-[#0F2A4A] border-b border-stone-100 pb-1">
        Year {row.year} Repayment Sustainability
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">Cash Available for Debt</span>
        <span className="font-mono tabular-nums font-semibold text-[#0F2A4A]">
          ₹{row.cashAvailableLakhs.toFixed(2)}L
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">Annual Debt Due (P + I)</span>
        <span className="font-mono tabular-nums font-semibold text-[#B45309]">
          ₹{row.debtServiceLakhs.toFixed(2)}L
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">Net Cash Surplus</span>
        <span
          className={`font-mono tabular-nums font-semibold ${
            row.netSurplusLakhs >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
          }`}
        >
          ₹{row.netSurplusLakhs.toFixed(2)}L
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 pt-1 border-t border-stone-100">
        <span className="text-slate-500">EBITDA</span>
        <span className="font-mono tabular-nums font-medium text-slate-800">
          ₹{row.ebitdaLakhs.toFixed(2)}L
        </span>
      </div>
    </div>
  );
};

const DscrTooltip: React.FC<{
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
}> = ({ active, payload }) => {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  const healthy = row.dscr >= 1.25;

  return (
    <div className="bg-white border border-stone-200 rounded-xl shadow-lg p-3 text-xs space-y-1.5 min-w-[205px]">
      <div className="flex items-center justify-between gap-3 border-b border-stone-100 pb-1">
        <span className="font-display font-bold text-[#0F2A4A]">Year {row.year} DSCR</span>
        <span
          className={`font-mono tabular-nums font-bold ${
            healthy ? 'text-[#15803D]' : 'text-[#B91C1C]'
          }`}
        >
          {row.dscr.toFixed(2)}x
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">Cash Earned / Debt Due</span>
        <span className="font-mono tabular-nums text-slate-800">
          ₹{row.cashAvailableLakhs.toFixed(1)}L / ₹{row.debtServiceLakhs.toFixed(1)}L
        </span>
      </div>
      <div
        className={`text-[11px] font-medium pt-1 border-t border-stone-100 ${
          healthy ? 'text-[#15803D]' : 'text-[#B91C1C]'
        }`}
      >
        {healthy
          ? 'Meets RBI / PSU Bank ≥ 1.25x DSCR norm'
          : 'Below 1.25x norm — extend tenure in EMI tuner'}
      </div>
    </div>
  );
};

export const DprCashFlowCharts: React.FC<DprCashFlowChartsProps> = ({ dpr }) => {
  const data: ChartDatum[] = useMemo(
    () =>
      dpr.years.map((y) => {
        const cashAvailableLakhs = Number(
          (y.patLakhs + y.depreciationLakhs + y.interestOnTermLoanLakhs).toFixed(2)
        );
        const debtServiceLakhs = Number(
          (y.principalRepaymentLakhs + y.interestOnTermLoanLakhs).toFixed(2)
        );
        const netSurplusLakhs = Number(
          (y.patLakhs + y.depreciationLakhs - y.principalRepaymentLakhs).toFixed(2)
        );
        return {
          yearLabel: `Y${y.year}`,
          year: y.year,
          cashAvailableLakhs,
          debtServiceLakhs,
          netSurplusLakhs,
          ebitdaLakhs: Number(y.ebitdaLakhs.toFixed(2)),
          dscr: Number(y.dscr.toFixed(2)),
        };
      }),
    [dpr.years]
  );

  const maxDscrDomain = useMemo(() => {
    const peak = Math.max(2.25, ...data.map((d) => d.dscr));
    return Number((Math.ceil(peak * 2) / 2).toFixed(1));
  }, [data]);

  return (
    <div className="print-break-inside-avoid grid grid-cols-1 lg:grid-cols-2 gap-5 pt-3 border-t border-stone-200">
      {/* Chart 1: 5-Year Cash Flow vs Debt Obligation Bar Chart */}
      <div className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-slate-900 inline-flex items-center">
              <span>5-Year Cash Flow vs. Debt Service (₹ Lakhs)</span>
              <JargonTooltip termKey="EBITDA" align="left" />
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Compares cash generated against annual term-loan principal + interest due.
            </p>
          </div>
        </div>

        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
              <XAxis
                dataKey="yearLabel"
                tick={{ fontSize: 11, fill: '#475569', fontFamily: 'IBM Plex Mono, monospace' }}
                axisLine={{ stroke: '#D6D3D1' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                tickFormatter={(v: number) => `₹${v}L`}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CashFlowTooltip />} cursor={{ fill: '#E7E5E4', fillOpacity: 0.35 }} />
              <Legend
                wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }}
                iconType="square"
                iconSize={9}
              />
              <Bar
                dataKey="cashAvailableLakhs"
                name="Cash for Debt"
                fill="#0F2A4A"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
              />
              <Bar
                dataKey="debtServiceLakhs"
                name="Loan Due (P+I)"
                fill="#B45309"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
              />
              <Bar
                dataKey="netSurplusLakhs"
                name="Net Surplus"
                fill="#15803D"
                radius={[4, 4, 0, 0]}
                maxBarSize={26}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: 5-Year DSCR Bar + Trend Line vs 1.25x Benchmark */}
      <div className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-slate-900 inline-flex items-center">
              <span>5-Year DSCR Sustainability Trend</span>
              <JargonTooltip termKey="DSCR" align="left" />
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Green bars stay safely above the 1.25x bank credit floor.
            </p>
          </div>
          <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-700">
            Min{' '}
            <span className={dpr.minimumDscr >= 1.25 ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
              {dpr.minimumDscr.toFixed(2)}x
            </span>{' '}
            · Avg <span className="text-[#0F2A4A]">{dpr.averageDscr.toFixed(2)}x</span>
          </span>
        </div>

        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 14, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
              <XAxis
                dataKey="yearLabel"
                tick={{ fontSize: 11, fill: '#475569', fontFamily: 'IBM Plex Mono, monospace' }}
                axisLine={{ stroke: '#D6D3D1' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, maxDscrDomain]}
                tick={{ fontSize: 10, fill: '#64748B', fontFamily: 'IBM Plex Mono, monospace' }}
                tickFormatter={(v: number) => `${v.toFixed(1)}x`}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<DscrTooltip />} cursor={{ fill: '#E7E5E4', fillOpacity: 0.35 }} />
              <ReferenceLine
                y={1.25}
                stroke="#B45309"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: '1.25x Bank Floor',
                  position: 'insideTopRight',
                  fill: '#B45309',
                  fontSize: 10,
                  fontFamily: 'IBM Plex Mono, monospace',
                }}
              />
              <Bar dataKey="dscr" name="Annual DSCR" radius={[5, 5, 0, 0]} maxBarSize={36}>
                {data.map((entry) => (
                  <Cell
                    key={`dscr-cell-${entry.year}`}
                    fill={entry.dscr >= 1.25 ? '#15803D' : '#B91C1C'}
                    fillOpacity={0.85}
                  />
                ))}
              </Bar>
              <Line
                type="monotone"
                dataKey="dscr"
                name="DSCR Trend"
                stroke="#0F2A4A"
                strokeWidth={2.2}
                dot={{ r: 4, fill: '#0F2A4A', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                activeDot={{ r: 5.5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
