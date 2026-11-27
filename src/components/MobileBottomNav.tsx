import React from 'react';
import { Calculator, ClipboardCheck, FileSpreadsheet, Lightbulb, Radar, ShieldCheck } from 'lucide-react';
import { ActiveModule, LanguageCode } from '../types/msme';
import { getUiStrings } from '../data/languages';

interface MobileBottomNavProps {
  activeModule: ActiveModule;
  onSelectModule: (mod: ActiveModule) => void;
  language: LanguageCode;
  totalBenefitLakhs: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeModule,
  onSelectModule,
  language,
}) => {
  const ui = getUiStrings(language);

  const tabs: { id: ActiveModule; num: string; label: string; icon: React.ReactNode }[] = [
    { id: 'idea', num: '01', label: ui.ideaTab, icon: <Lightbulb className="w-4 h-4" /> },
    { id: 'stacker', num: '02', label: ui.stackerTab, icon: <Calculator className="w-4 h-4" /> },
    { id: 'dpr', num: '03', label: ui.dprTab, icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'compliance', num: '04', label: ui.complianceTab, icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'legal', num: '05', label: ui.legalTab, icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'radar', num: '06', label: ui.radarTab, icon: <Radar className="w-4 h-4" /> },
  ];

  return (
    <nav
      aria-label="Mobile Module Navigation"
      className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-t border-stone-200 grid grid-cols-6 items-center"
    >
      {tabs.map((tab) => {
        const active = activeModule === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              onSelectModule(tab.id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-current={active ? 'step' : undefined}
            className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-0.5 transition-colors cursor-pointer ${
              active
                ? 'text-[#0F2A4A] font-semibold bg-[#F8F7F4]'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {tab.icon}
            <span className="text-[10px] leading-tight truncate max-w-[58px]">
              {tab.num} · {tab.label.split(' ')[0]}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

