import React from 'react';

interface SkeletonCardProps {
  rows?: number;
  label?: string;
}

export const AiSkeletonCard: React.FC<SkeletonCardProps> = ({
  rows = 3,
  label = 'Analyzing...',
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-white border border-stone-200 rounded-xl p-5 space-y-3 animate-pulse"
    >
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-stone-100">
        <div className="space-y-1.5 flex-1">
          <div className="h-3 w-36 bg-stone-200 rounded" />
          <div className="h-4 w-64 max-w-full bg-stone-200 rounded" />
        </div>
        <div className="text-xs font-medium text-slate-500">{label}</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="h-3 w-28 bg-stone-200 rounded" />
            <div className="h-3 w-full bg-stone-100 rounded" />
            <div className="h-3 w-5/6 bg-stone-100 rounded" />
            <div className="h-3 w-4/6 bg-stone-100 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
};

export const InlineSkeletonLines: React.FC<{ label?: string }> = ({ label }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2 animate-pulse"
    >
      {label && <div className="text-xs font-medium text-slate-500">{label}</div>}
      <div className="h-3 w-full bg-stone-200 rounded" />
      <div className="h-3 w-11/12 bg-stone-200 rounded" />
      <div className="h-3 w-3/4 bg-stone-200 rounded" />
    </div>
  );
};
