import React from 'react';
import { Loader2, Mic, MicOff } from 'lucide-react';
import { getLanguageInfo } from '../data/languages';
import { MicPermissionStatus } from '../hooks/useMicPermission';
import { LanguageCode } from '../types/msme';

interface VoiceAssistantFabProps {
  onClick: () => void;
  isModalOpen: boolean;
  language: LanguageCode;
  micStatus?: MicPermissionStatus;
  isRequestingMic?: boolean;
}

export const VoiceAssistantFab: React.FC<VoiceAssistantFabProps> = ({
  onClick,
  isModalOpen,
  language,
  micStatus = 'prompt',
  isRequestingMic = false,
}) => {
  if (isModalOpen) return null;

  const langInfo = getLanguageInfo(language);
  const isDenied = micStatus === 'denied' || micStatus === 'unsupported';
  const needsPrompt = micStatus === 'prompt' || micStatus === 'checking';

  const buttonClasses = isDenied
    ? 'bg-[#B45309] hover:bg-[#92400E] border-amber-300/60'
    : 'bg-[#15803D] hover:bg-[#166534] border-emerald-400/50';

  return (
    <div className="no-print fixed bottom-16 right-4 lg:bottom-6 lg:right-6 z-40">
      <div className="relative inline-flex items-center justify-center">
        {/* Pulsing halo ring drawing eye to live Voice Assistant across all modules */}
        {!isDenied && (
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[#15803D]/35 motion-safe:animate-ping pointer-events-none"
          />
        )}
        <button
          type="button"
          onClick={onClick}
          disabled={isRequestingMic}
          aria-label={
            isDenied
              ? `Microphone blocked — tap to enable Voice Assistant (${langInfo.nativeName})`
              : `Open Voice Assistant (${langInfo.nativeName})`
          }
          className={`relative min-h-[48px] px-4 py-3 rounded-full text-white shadow-lg border active:scale-[0.98] transition-all flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2A4A] ${buttonClasses}`}
        >
          <span className="relative w-7 h-7 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            {isRequestingMic ? (
              <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
            ) : isDenied ? (
              <MicOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            {needsPrompt && !isRequestingMic && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#D97706] border border-white"
              />
            )}
          </span>
          <span className="text-xs sm:text-sm font-semibold tracking-tight">
            {isDenied ? 'Allow Mic' : 'Voice Assistant'}
          </span>
        </button>
      </div>
    </div>
  );
};
