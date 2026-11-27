import React from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { ActiveModule, LanguageCode } from '../types/msme';
import { getUiStrings } from '../data/languages';

export interface StepCompletionMap {
  idea: boolean;
  stacker: boolean;
  dpr: boolean;
  compliance: boolean;
  legal: boolean;
  radar: boolean;
}

interface JourneyStepperProps {
  activeModule: ActiveModule;
  onSelectModule: (mod: ActiveModule) => void;
  language: LanguageCode;
  completedSteps: StepCompletionMap;
}

export const JourneyStepper: React.FC<JourneyStepperProps> = ({
  activeModule,
  onSelectModule,
  language,
  completedSteps,
}) => {
  const ui = getUiStrings(language);

  const steps: Array<{
    id: ActiveModule;
    num: string;
    label: string;
    hint: string;
  }> = [
    { id: 'idea', num: '01', label: ui.ideaTab, hint: ui.ideaHint },
    { id: 'stacker', num: '02', label: ui.stackerTab, hint: ui.stackerHint },
    { id: 'dpr', num: '03', label: ui.dprTab, hint: ui.dprHint },
    { id: 'compliance', num: '04', label: ui.complianceTab, hint: ui.complianceHint },
    { id: 'legal', num: '05', label: ui.legalTab, hint: ui.legalHint },
    { id: 'radar', num: '06', label: ui.radarTab, hint: ui.radarHint },
  ];

  const completedCount = Object.values(completedSteps).filter(Boolean).length;

  return (
    <nav
      aria-label="MSME Idea-to-Bankable Funding Journey"
      className="no-print bg-white border-b border-stone-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5">
        <div className="flex items-center justify-between gap-3 mb-2 lg:hidden">
          <span className="text-xs font-medium text-slate-600">
            {ui.journeyTitle}
          </span>
          <span className="text-xs font-mono tabular-nums font-semibold text-[#15803D]">
            {completedCount}/6 {ui.milestonesReady}
          </span>
        </div>

        <div className="flex lg:grid lg:grid-cols-6 gap-2 overflow-x-auto no-scrollbar pb-0.5 lg:pb-0">
          {steps.map((step) => {
            const isActive = activeModule === step.id;
            const isDone = completedSteps[step.id];

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onSelectModule(step.id)}
                aria-current={isActive ? 'step' : undefined}
                className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-left flex items-center gap-2 shrink-0 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#0F2A4A] border-[#0F2A4A] text-white'
                    : 'bg-[#F8F7F4] border-stone-200/90 text-slate-700 hover:bg-stone-100 hover:border-stone-300'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg font-mono tabular-nums text-[11px] font-bold flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : isDone
                      ? 'bg-emerald-100 text-[#15803D]'
                      : 'bg-white border border-stone-200 text-slate-600'
                  }`}
                >
                  {isDone && !isActive ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    step.num
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold leading-tight whitespace-nowrap truncate">
                    {step.label}
                  </span>
                  <span
                    className={`block text-[11px] leading-tight whitespace-nowrap truncate mt-0.5 ${
                      isActive ? 'text-slate-200' : 'text-slate-500'
                    }`}
                  >
                    {step.hint}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

interface StepFooterBarProps {
  prevLabel?: string;
  onPrev?: () => void;
  nextLabel?: string;
  onNext?: () => void;
  nextHint?: string;
}

export const StepFooterBar: React.FC<StepFooterBarProps> = ({
  prevLabel,
  onPrev,
  nextLabel,
  onNext,
  nextHint,
}) => {
  return (
    <div className="no-print bg-white border border-stone-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="flex items-center gap-3">
        {prevLabel && onPrev ? (
          <button
            type="button"
            onClick={() => {
              onPrev();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="min-h-[44px] px-4 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs sm:text-sm font-medium text-slate-700 inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{prevLabel}</span>
          </button>
        ) : (
          <span className="text-xs text-slate-500">
            All figures update automatically as you refine your enterprise profile.
          </span>
        )}
      </div>

      {nextLabel && onNext && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
          {nextHint && (
            <span className="text-xs text-slate-500 hidden md:inline">{nextHint}</span>
          )}
          <button
            type="button"
            onClick={() => {
              onNext();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0F2A4A] hover:bg-[#163A63] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{nextLabel}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      )}
    </div>
  );
};
