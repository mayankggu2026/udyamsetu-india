import React, { useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Check,
  Cloud,
  Globe,
  Headset,
  LayoutGrid,
  Menu,
  Mic,
  Play,
  Share2,
  X,
} from 'lucide-react';
import { ActiveModule, LanguageCode } from '../types/msme';
import { getLanguageInfo, getUiStrings } from '../data/languages';
import { getHeaderExpertLabel } from '../utils/expertDesk';

interface HeaderProps {
  activeModule: ActiveModule;
  onSelectModule: (mod: ActiveModule) => void;
  language: LanguageCode;
  onOpenLanguageModal: () => void;
  onShareConfiguration: () => Promise<boolean>;
  isSignedIn: boolean;
  dossierCount: number;
  onOpenCloudDrawer: () => void;
  onOpenLiveVoice: () => void;
  onOpenSimpleMode: () => void;
  onOpenAskExpert: () => void;
  onStartJudgeDemo?: () => void;
  onOpenAdvancedTools?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onSelectModule,
  language,
  onOpenLanguageModal,
  onShareConfiguration,
  isSignedIn,
  dossierCount,
  onOpenCloudDrawer,
  onOpenLiveVoice,
  onOpenSimpleMode,
  onOpenAskExpert,
  onStartJudgeDemo,
  onOpenAdvancedTools,
}) => {
  const langInfo = getLanguageInfo(language);
  const ui = getUiStrings(language);
  const expertLabel = getHeaderExpertLabel(language);
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const handleShareClick = async () => {
    const ok = await onShareConfiguration();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <header className="no-print sticky top-0 z-40 h-14 bg-white/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Brand Wordmark + Secondary Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0" ref={menuRef}>
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Open menu for Ask Expert, Cloud Dossiers, and Tools"
              className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] rounded-lg border border-stone-200 bg-[#F8F7F4] hover:bg-stone-100 text-[#0F2A4A] flex items-center justify-center cursor-pointer transition-colors"
            >
              {menuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute left-0 mt-2 w-72 max-w-[calc(100vw-24px)] rounded-xl bg-white border border-stone-200 shadow-xl py-2 z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenAskExpert();
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 text-left text-sm font-semibold text-[#0F2A4A] hover:bg-stone-50 flex items-center gap-3 cursor-pointer"
                >
                  <Headset className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
                  <span className="truncate">{expertLabel}</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenCloudDrawer();
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 text-left text-sm font-semibold text-[#0F2A4A] hover:bg-stone-50 flex items-center gap-3 cursor-pointer"
                >
                  <Cloud className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {isSignedIn ? `Cloud Dossiers (${dossierCount})` : ui.cloudDossiers}
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSimpleMode();
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 text-left text-sm font-semibold text-[#0F2A4A] hover:bg-stone-50 flex items-center gap-3 cursor-pointer"
                >
                  <AudioLines className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
                  <span className="truncate">{ui.simpleVoiceMode}</span>
                </button>

                {onStartJudgeDemo && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onStartJudgeDemo();
                    }}
                    className="w-full min-h-[46px] px-4 py-2.5 text-left text-sm font-semibold text-[#0F2A4A] hover:bg-stone-50 flex items-center gap-3 cursor-pointer"
                  >
                    <Play className="w-4 h-4 text-[#0F2A4A] shrink-0" aria-hidden="true" />
                    <span className="truncate">Demo for judges (Marathi, 60s)</span>
                  </button>
                )}

                {onOpenAdvancedTools && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAdvancedTools();
                    }}
                    className="w-full min-h-[46px] px-4 py-2.5 text-left text-sm font-semibold text-[#0F2A4A] hover:bg-stone-50 flex items-center gap-3 border-t border-stone-100 mt-1 pt-2.5 cursor-pointer"
                  >
                    <LayoutGrid className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
                    <span className="truncate">Advanced tools (6 tabs)</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onSelectModule('idea');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-1.5 whitespace-nowrap min-w-0 min-h-[44px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F2A4A] rounded-md px-1"
          >
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F2A4A] truncate">
              UdyamSetu
            </span>
            <span className="hidden sm:inline text-xs font-medium text-slate-500">
              उद्यमसेतु
            </span>
          </button>
        </div>

        {/* Zone 2: Exactly 3 visible action buttons — Voice, Share, Language */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenLiveVoice}
            title="Open Live Voice Advisor"
            aria-label="Voice"
            className="min-h-[44px] sm:min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden min-[400px]:inline">Voice</span>
          </button>

          <button
            type="button"
            onClick={handleShareClick}
            title="Share current MSME roadmap link"
            className={`min-h-[44px] sm:min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              copied
                ? 'border-emerald-300 bg-emerald-50 text-[#15803D]'
                : 'border-stone-200 bg-[#F8F7F4] text-slate-700 hover:bg-stone-100 hover:text-slate-900'
            }`}
          >
            {copied ? (
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{copied ? ui.done : 'Share'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLanguageModal}
            aria-label={`Change language (${langInfo.englishName})`}
            className="min-h-[44px] sm:min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-lg bg-[#0F2A4A] text-white text-xs sm:text-sm font-medium flex items-center gap-1.5 hover:bg-[#163A63] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="max-w-[78px] sm:max-w-[100px] truncate">{langInfo.nativeName}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
