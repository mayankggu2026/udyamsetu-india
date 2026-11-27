import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  EnterpriseProfile,
  LanguageCode,
  StackingResult,
  StatePolicyRecord,
} from '../types/msme';
import { getLanguageInfo, getUiStrings } from '../data/languages';
import { DEFAULT_SCHEME_RULES, SchemeRuleParameters } from '../data/schemeRules';
import { buildSafeAdvisorFallback } from '../utils/advisorRules';
import {
  isVoiceInputSupported,
  speakText,
  startVoiceRecognition,
  stopSpeech,
} from '../utils/speech';
import { InlineSkeletonLines } from './SkeletonLoader';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: string;
  sources?: { title: string; uri: string }[];
}

interface StateSubsidyChatbotProps {
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  stacking: StackingResult;
  schemeRules?: SchemeRuleParameters;
  language: LanguageCode;
  onOpenLiveVoice: () => void;
}

export const StateSubsidyChatbot: React.FC<StateSubsidyChatbotProps> = ({
  profile,
  statePolicy,
  stacking,
  schemeRules = DEFAULT_SCHEME_RULES,
  language,
  onOpenLiveVoice,
}) => {
  const ui = getUiStrings(language);
  const langInfo = getLanguageInfo(language);

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [autoSpeakReplies, setAutoSpeakReplies] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Reset conversation when selected State/UT changes so context remains exact
  useEffect(() => {
    setMessages([
      {
        id: `welcome-${statePolicy.code}`,
        role: 'assistant',
        text: `Ask me any question about ${statePolicy.name}'s "${statePolicy.policyName}" — including CIS eligibility (${statePolicy.cisPercentGeneral}%–${statePolicy.cisPercentSpecial}%), ${statePolicy.interestSubsidyPercent}% interest subsidy, ${statePolicy.sgstReimbursementPercent}% Net SGST refund, stamp duty waiver, or stacking rules for your ${profile.tier} ${profile.sector} unit.`,
        source: 'context',
      },
    ]);
    setError(null);
  }, [statePolicy.code, statePolicy.name, statePolicy.policyName, statePolicy.cisPercentGeneral, statePolicy.cisPercentSpecial, statePolicy.interestSubsidyPercent, statePolicy.sgstReimbursementPercent, profile.tier, profile.sector]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen, loading]);

  const sendMessage = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };

    const historyForApi = messages
      .filter((m) => m.source !== 'context')
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput('');
    setLoading(true);
    setError(null);

    const stackingSummaryPayload = {
      effectiveCapitalSubsidyLakhs: stacking.effectiveCapitalSubsidyLakhs,
      centralCapitalSubsidyLakhs: stacking.centralCapitalSubsidyLakhs,
      stateCapitalSubsidyLakhs: stacking.stateCapitalSubsidyLakhs,
      totalFiveYearRevenueBenefitLakhs: stacking.totalFiveYearRevenueBenefitLakhs,
      totalBankExposureLakhs: stacking.totalBankExposureLakhs,
      netTermLoanLakhs: stacking.netTermLoanLakhs,
      ownEquityLakhs: stacking.ownEquityLakhs,
      promoterContributionPercent: stacking.promoterContributionPercent,
      cgtmseCoveragePercent: stacking.cgtmseCoveragePercent,
      nominalMonthlyEmiInr: stacking.nominalMonthlyEmiInr,
      effectiveMonthlyEmiInr: stacking.effectiveMonthlyEmiInr,
    };

    try {
      const res = await fetch('/api/ai/state-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historyForApi,
          languageCode: language,
          languageName: langInfo.englishName,
          nativeName: langInfo.nativeName,
          script: langInfo.script,
          profile,
          statePolicy,
          schemeRules,
          stackingSummary: stackingSummaryPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to get response');

      const replyId = `a-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          role: 'assistant',
          text: data.reply,
          source: data.source,
          sources: Array.isArray(data.sources) ? data.sources : [],
        },
      ]);
      if (autoSpeakReplies && data.reply) {
        speakText(
          data.reply,
          langInfo.speechLang,
          () => setSpeakingMsgId(replyId),
          () => setSpeakingMsgId(null)
        );
      }
    } catch {
      const fallbackReply = buildSafeAdvisorFallback({
        question: text,
        profile,
        statePolicy,
        stackingSummary: stackingSummaryPayload,
        schemeRules,
      });
      const replyId = `a-fallback-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          role: 'assistant',
          text: fallbackReply,
          source: 'rule-engine',
        },
      ]);
      setError('Offline rule-based response shown (live AI chat temporarily unavailable).');
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    if (listening) return;
    setListening(true);
    startVoiceRecognition(
      langInfo.speechLang,
      (transcript) => {
        setInput(transcript);
        sendMessage(transcript);
      },
      () => setListening(false),
      (err) => {
        setError(err);
        setListening(false);
      },
      {
        languageCode: language,
        languageName: langInfo.englishName,
        nativeName: langInfo.nativeName,
        hintContext: 'State subsidy eligibility question',
      }
    );
  };

  const toggleSpeak = (msg: ChatMessage) => {
    if (speakingMsgId === msg.id) {
      stopSpeech();
      setSpeakingMsgId(null);
      return;
    }
    speakText(
      msg.text,
      langInfo.speechLang,
      () => setSpeakingMsgId(msg.id),
      () => setSpeakingMsgId(null)
    );
  };

  const quickQuestions = [
    `Am I eligible for ${statePolicy.name}'s ${statePolicy.cisPercentSpecial}% CIS?`,
    `Can ${profile.category} stack ${statePolicy.name} subsidies with PMEGP/CGTMSE?`,
    `What is the claim timeline on ${statePolicy.nodalAgency}?`,
  ];

  return (
    <div className="no-print">
      {/* Floating AI Chatbot Drawer */}
      {isOpen && (
        <section
          aria-label={`${statePolicy.name} Subsidy Eligibility AI Chatbot`}
          className="fixed bottom-[188px] right-4 lg:bottom-[136px] lg:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[400px] max-h-[60vh] bg-white border border-stone-200 rounded-xl shadow-xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#0F2A4A] text-white flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="font-display text-sm font-bold truncate">
                {ui.chatHeading} · {statePolicy.name}
              </div>
              <div className="text-[11px] text-slate-200 truncate">
                {langInfo.nativeName} · {profile.tier} {profile.sector}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (autoSpeakReplies) stopSpeech();
                  setAutoSpeakReplies((v) => !v);
                }}
                title="Toggle automatic voice readout of replies"
                aria-label="Toggle auto-speak replies"
                className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg cursor-pointer ${
                  autoSpeakReplies ? 'bg-emerald-500/30 text-white' : 'hover:bg-white/15 text-slate-200'
                }`}
              >
                {autoSpeakReplies ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={onOpenLiveVoice}
                title="Start real-time voice conversation"
                aria-label="Start real-time voice conversation"
                className="min-h-[36px] px-2.5 flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Voice</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setMessages([
                    {
                      id: `welcome-${statePolicy.code}-${Date.now()}`,
                      role: 'assistant',
                      text: `Conversation cleared. Ask any eligibility question about ${statePolicy.name}'s ${statePolicy.policyName}.`,
                      source: 'context',
                    },
                  ])
                }
                title="Reset conversation"
                aria-label="Reset conversation"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setIsOpen(false);
                }}
                aria-label="Close chatbot"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F8F7F4]"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    dir={langInfo.rtl ? 'rtl' : 'ltr'}
                    className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                      isUser
                        ? 'bg-[#0F2A4A] text-white'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    {msg.text}
                  </div>
                  {!isUser && (
                    <div className="mt-1 space-y-1 px-1 max-w-[88%]">
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <button
                          type="button"
                          onClick={() => toggleSpeak(msg)}
                          className="inline-flex items-center gap-1 hover:text-[#0F2A4A] cursor-pointer"
                        >
                          {speakingMsgId === msg.id ? (
                            <>
                              <VolumeX className="w-3 h-3 text-[#B91C1C]" />
                              <span>{ui.stopAudio}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3 h-3" />
                              <span>{ui.listen}</span>
                            </>
                          )}
                        </button>
                        {msg.source === 'gemini' && <span>· Gemini Search Grounded</span>}
                      </div>
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[11px]">
                          {msg.sources.map((src) => (
                            <a
                              key={src.uri}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#0F2A4A] hover:underline truncate max-w-[220px]"
                            >
                              {src.title}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="max-w-[88%]">
                <InlineSkeletonLines
                  label={`Checking ${statePolicy.name} policy rules...`}
                />
              </div>
            )}

            {error && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {error}
              </div>
            )}
          </div>

          {/* Quick Suggested Eligibility Questions */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-white border-t border-slate-100 flex flex-wrap gap-1.5 shrink-0">
              {quickQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="px-2.5 py-1 rounded-md bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[11px] text-slate-700 text-left cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 bg-white border-t border-stone-200 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask about ${statePolicy.name} eligibility...`}
              className="flex-1 h-11 sm:h-10 px-3 text-xs sm:text-sm bg-[#F8F7F4] border border-stone-200 rounded-lg focus:outline-none focus:border-[#0F2A4A]"
            />
            {isVoiceInputSupported() && (
              <button
                type="button"
                onClick={handleVoiceInput}
                aria-label="Voice input"
                className={`min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] rounded-lg border flex items-center justify-center cursor-pointer ${
                  listening
                    ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                    : 'border-stone-200 text-slate-700 hover:bg-stone-50'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send question"
              className="min-h-[44px] sm:min-h-[40px] px-3.5 rounded-lg bg-[#0F2A4A] text-white text-xs font-semibold hover:bg-[#163A63] disabled:opacity-50 flex items-center justify-center cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Action Button (FAB) */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        aria-label={`Open ${statePolicy.name} Subsidy AI Chatbot`}
        className="fixed bottom-[128px] right-4 lg:bottom-[76px] lg:right-6 z-40 min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#0F2A4A] text-white shadow-md hover:bg-[#163A63] active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer"
      >
        {isOpen ? (
          <X className="w-5 h-5 shrink-0" />
        ) : (
          <MessageSquare className="w-5 h-5 shrink-0" />
        )}
        <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">
          {isOpen ? 'Close Assistant' : `${statePolicy.code} Subsidy AI Chat`}
        </span>
      </button>
    </div>
  );
};
