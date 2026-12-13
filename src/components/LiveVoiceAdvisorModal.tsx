import React, { useEffect, useRef, useState } from 'react';
import { Compass, Mic, MicOff, Phone, PhoneOff, Send, Volume2, VolumeX, X } from 'lucide-react';
import { ActiveModule, EnterpriseProfile, LanguageCode, StatePolicyRecord } from '../types/msme';
import { getLanguageInfo, getUiStrings } from '../data/languages';
import { isVoiceInputSupported, speakText, startVoiceRecognition, stopSpeech } from '../utils/speech';
import { detectVoiceNavigationTarget } from '../utils/voiceNavigation';
import { parseProfileVoiceCommand } from '../utils/voiceProfileParser';
import { detectTextScriptLanguage } from '../utils/advisoryLanguage';
import { getVoiceAdvisorStrings } from '../utils/voiceAdvisorLocalization';

interface LiveVoiceAdvisorModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  language: LanguageCode;
  activeModule: ActiveModule;
  onNavigateModule: (mod: ActiveModule) => void;
  onApplyProfilePatch?: (patch: Partial<EnterpriseProfile>) => void;
}

interface TranscriptEntry {
  id: string;
  speaker: 'You' | 'Advisor';
  text: string;
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function pcm16Base64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const samples = new Float32Array(bytes.length / 2);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = view.getInt16(i * 2, true) / 32768;
  }
  return samples;
}

/** The live call streams speech as many small text pieces. Join consecutive pieces from the same
 *  speaker into one bubble so an answer reads as one message, not a line per fragment. */
function appendStreamChunk(
  prev: TranscriptEntry[],
  kind: 'in' | 'out',
  speaker: TranscriptEntry['speaker'],
  chunk: string,
): TranscriptEntry[] {
  const last = prev[prev.length - 1];
  if (last && last.id.startsWith(`${kind}-`)) {
    const needsSpace = !/\s$/.test(last.text) && !/^[\s.,;:!?)\]”’'"]/.test(chunk);
    return [...prev.slice(0, -1), { ...last, text: last.text + (needsSpace ? ' ' : '') + chunk }];
  }
  return [...prev, { id: `${kind}-${Date.now()}-${Math.random()}`, speaker, text: chunk }];
}

export const LiveVoiceAdvisorModal: React.FC<LiveVoiceAdvisorModalProps> = ({
  isOpen,
  onClose,
  profile,
  statePolicy,
  language,
  activeModule,
  onNavigateModule,
  onApplyProfilePatch,
}) => {
  const langInfo = getLanguageInfo(language);
  const ui = getUiStrings(language);
  const vs = getVoiceAdvisorStrings(language);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const [muted, setMuted] = useState(false);
  const [autoSpeakReplies, setAutoSpeakReplies] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [typedQuery, setTypedQuery] = useState('');
  const [fallbackLoading, setFallbackLoading] = useState(false);
  const [speakingEntryId, setSpeakingEntryId] = useState<string | null>(null);
  const [quickListening, setQuickListening] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const mutedRef = useRef<boolean>(false);
  const stopQuickVoiceRef = useRef<(() => void) | null>(null);
  const onNavigateRef = useRef(onNavigateModule);
  onNavigateRef.current = onNavigateModule;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const onPatchRef = useRef(onApplyProfilePatch);
  onPatchRef.current = onApplyProfilePatch;

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const stopSession = () => {
    stopSpeech();
    stopQuickVoiceRef.current?.();
    stopQuickVoiceRef.current = null;
    setQuickListening(false);
    setSpeakingEntryId(null);

    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore
      }
    });
    activeSourcesRef.current = [];
    nextStartTimeRef.current = 0;

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setStatus('idle');
  };

  useEffect(() => {
    if (!isOpen) {
      stopSession();
    }
    return () => {
      stopSession();
    };
  }, [isOpen]);

  const schedulePlayback = (base64Audio: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    const samples = pcm16Base64ToFloat32(base64Audio);
    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
    };
  };

  const clearQueuedPlayback = () => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore
      }
    });
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  };

  const startSession = async () => {
    setErrorMsg(null);
    setStatus('connecting');
    setTranscripts([]);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const params = new URLSearchParams({
        state: statePolicy.name,
        lang: langInfo.englishName,
        nativeName: langInfo.nativeName,
        langCode: language,
        tier: profile.tier,
        sector: profile.sector,
        category: profile.category,
        capex: String(profile.fixedCapexLakhs),
        module: activeModule,
      });
      const ws = new WebSocket(`${proto}//${window.location.host}/api/live-voice?${params.toString()}`);
      wsRef.current = ws;

      ws.onopen = () => {
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (event) => {
          if (mutedRef.current || ws.readyState !== WebSocket.OPEN) return;
          const channelData = event.inputBuffer.getChannelData(0);
          const base64 = float32ToPcm16Base64(channelData);
          ws.send(JSON.stringify({ audio: base64 }));
        };

        source.connect(processor);
        processor.connect(inputCtx.destination);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            status?: string;
            audio?: string;
            interrupted?: boolean;
            inputTranscript?: string;
            outputTranscript?: string;
            error?: string;
          };

          if (msg.status === 'connected') {
            setStatus('live');
          }
          if (msg.error) {
            setErrorMsg(msg.error);
            setStatus('error');
          }
          if (msg.interrupted) {
            clearQueuedPlayback();
          }
          if (msg.audio) {
            schedulePlayback(msg.audio);
          }
          if (msg.inputTranscript) {
            const spokenText = msg.inputTranscript;
            setTranscripts((prev) => appendStreamChunk(prev, 'in', 'You', spokenText));
            const navMatch = detectVoiceNavigationTarget(spokenText);
            if (navMatch) {
              onNavigateRef.current(navMatch.module);
              setTranscripts((prev) => [
                ...prev,
                {
                  id: `nav-${Date.now()}-${Math.random()}`,
                  speaker: 'Advisor',
                  text: vs.navConfirmations[navMatch.module] || navMatch.spokenConfirmation,
                },
              ]);
            }
            const parsedCmd = parseProfileVoiceCommand(spokenText, profileRef.current);
            if (parsedCmd.matchedAny && onPatchRef.current) {
              onPatchRef.current(parsedCmd.updatedProfile);
            }
          }
          if (msg.outputTranscript) {
            setTranscripts((prev) => appendStreamChunk(prev, 'out', 'Advisor', msg.outputTranscript!));
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onerror = () => {
        setErrorMsg(vs.socketDisconnectedError);
        setStatus('error');
      };

      ws.onclose = () => {
        setStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
      };
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `${err.message} — ${vs.advisoryServiceError}`
          : vs.micDeniedError
      );
      setStatus('error');
      stopSession();
    }
  };

  const handleHybridVoiceAsk = async (promptText: string, directModule?: ActiveModule) => {
    const q = promptText.trim();
    if (!q) return;
    setTypedQuery('');

    const detectedQueryLang = language === 'en' ? detectTextScriptLanguage(q) : null;
    const replySpeechLang = detectedQueryLang?.speechLang || langInfo.speechLang;

    const navMatch = directModule
      ? { module: directModule, spokenConfirmation: vs.navConfirmations[directModule] }
      : detectVoiceNavigationTarget(q);

    if (navMatch) {
      onNavigateModule(navMatch.module);
      const localizedConfirm = vs.navConfirmations[navMatch.module] || navMatch.spokenConfirmation;
      const navId = `nav-${Date.now()}`;
      setTranscripts((prev) => [
        ...prev,
        { id: `in-${Date.now()}`, speaker: 'You', text: q },
        { id: navId, speaker: 'Advisor', text: localizedConfirm },
      ]);
      if (autoSpeakReplies) {
        speakText(
          localizedConfirm,
          langInfo.speechLang,
          () => setSpeakingEntryId(navId),
          () => setSpeakingEntryId(null)
        );
      }
      return;
    }

    const profileCmd = parseProfileVoiceCommand(q, profileRef.current);
    if (profileCmd.matchedAny && onPatchRef.current) {
      onPatchRef.current(profileCmd.updatedProfile);
      const confirmMsg = `${vs.profileUpdatedPrefix} ${profileCmd.appliedChanges.join(', ')}.`;
      const confirmId = `prof-${Date.now()}`;
      setTranscripts((prev) => [
        ...prev,
        { id: `in-${Date.now()}`, speaker: 'You', text: q },
        { id: confirmId, speaker: 'Advisor', text: confirmMsg },
      ]);
      if (autoSpeakReplies) {
        speakText(
          confirmMsg,
          replySpeechLang,
          () => setSpeakingEntryId(confirmId),
          () => setSpeakingEntryId(null)
        );
      }
      return;
    }

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && status === 'live') {
      setTranscripts((prev) => [
        ...prev,
        { id: `in-${Date.now()}`, speaker: 'You', text: q },
      ]);
      wsRef.current.send(JSON.stringify({ text: q }));
      return;
    }

    setTranscripts((prev) => [
      ...prev,
      { id: `in-${Date.now()}`, speaker: 'You', text: q },
    ]);
    setFallbackLoading(true);
    try {
      const effectiveReqLang = detectedQueryLang ?? {
        code: language,
        name: langInfo.englishName,
        nativeName: langInfo.nativeName,
        script: langInfo.script,
        speechLang: langInfo.speechLang,
      };
      const res = await fetch('/api/ai/advisory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          languageCode: effectiveReqLang.code,
          languageName: effectiveReqLang.name,
          nativeName: effectiveReqLang.nativeName,
          script: effectiveReqLang.script,
          profile,
          statePolicy,
          stackingSummary: {},
        }),
      });
      const data = await res.json();
      const reply = data.answer || vs.defaultFallbackReply;
      const replyId = `out-${Date.now()}`;
      setTranscripts((prev) => [
        ...prev,
        { id: replyId, speaker: 'Advisor', text: reply },
      ]);
      if (autoSpeakReplies) {
        const ttsLang =
          data.effectiveSpeechLang ||
          detectTextScriptLanguage(reply)?.speechLang ||
          replySpeechLang;
        speakText(
          reply,
          ttsLang,
          () => setSpeakingEntryId(replyId),
          () => setSpeakingEntryId(null)
        );
      }
    } catch {
      setErrorMsg(vs.advisoryServiceError);
    } finally {
      setFallbackLoading(false);
    }
  };

  const handleQuickSpeechCommand = () => {
    if (quickListening) {
      stopQuickVoiceRef.current?.();
      stopQuickVoiceRef.current = null;
      setQuickListening(false);
      return;
    }
    if (!isVoiceInputSupported()) {
      setErrorMsg(vs.speechUnavailableError);
      return;
    }
    setErrorMsg(null);
    setQuickListening(true);
    stopQuickVoiceRef.current = startVoiceRecognition(
      langInfo.speechLang,
      (transcript) => {
        setTypedQuery(transcript);
        handleHybridVoiceAsk(transcript);
      },
      () => {
        setQuickListening(false);
        stopQuickVoiceRef.current = null;
      },
      (err) => {
        setQuickListening(false);
        stopQuickVoiceRef.current = null;
        if (err === 'not-allowed') {
          setErrorMsg(vs.micDeniedError);
        }
      },
      {
        languageCode: language,
        languageName: langInfo.englishName,
        nativeName: langInfo.nativeName,
        hintContext: 'MSME policy question, document query, or module navigation command',
      }
    );
  };

  const handleTogglePlayEntry = (entry: TranscriptEntry) => {
    if (speakingEntryId === entry.id) {
      stopSpeech();
      setSpeakingEntryId(null);
      return;
    }
    const entrySpeechLang =
      detectTextScriptLanguage(entry.text)?.speechLang || langInfo.speechLang;
    speakText(
      entry.text,
      entrySpeechLang,
      () => setSpeakingEntryId(entry.id),
      () => setSpeakingEntryId(null)
    );
  };

  const STEP_LINKS: Array<{ id: ActiveModule; num: string; label: string; say: string }> = [
    { id: 'idea', num: '01', label: ui.ideaTab, say: vs.stepClickCommand('01', ui.ideaTab) },
    { id: 'stacker', num: '02', label: ui.stackerTab, say: vs.stepClickCommand('02', ui.stackerTab) },
    { id: 'dpr', num: '03', label: ui.dprTab, say: vs.stepClickCommand('03', ui.dprTab) },
    { id: 'compliance', num: '04', label: ui.complianceTab, say: vs.stepClickCommand('04', ui.complianceTab) },
    { id: 'legal', num: '05', label: ui.legalTab, say: vs.stepClickCommand('05', ui.legalTab) },
    { id: 'radar', num: '06', label: ui.radarTab, say: vs.stepClickCommand('06', ui.radarTab) },
  ];

  const QUICK_PROMPTS = vs.quickPrompts(profile.sector, statePolicy.name);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="live-voice-title"
    >
      <div className="bg-white w-full sm:max-w-xl rounded-t-2xl sm:rounded-xl border border-stone-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#0F2A4A] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                status === 'live'
                  ? 'bg-[#15803D] animate-pulse'
                  : 'bg-white/15'
              }`}
            >
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h2 id="live-voice-title" className="font-display text-base font-bold">
                {vs.title}
              </h2>
              <p className="text-xs text-slate-200 mt-0.5">
                {statePolicy.name} · {langInfo.nativeName} · {profile.tier} {profile.sector}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopSession();
              onClose();
            }}
            aria-label="Close voice assistant"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Waveform Status Bar + Auto-Speak Toggle */}
        <div className="px-5 py-3 bg-[#F8F7F4] border-b border-stone-200 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 text-xs font-medium text-slate-700">
            {status === 'live' || status === 'connecting' || quickListening ? (
              <>
                <span className="flex items-end gap-1 h-4" aria-hidden="true">
                  <span className="w-1 h-2 bg-[#15803D] rounded-full animate-bounce" />
                  <span className="w-1 h-4 bg-[#15803D] rounded-full animate-pulse" />
                  <span className="w-1 h-3 bg-[#15803D] rounded-full animate-bounce" />
                  <span className="w-1 h-4 bg-[#15803D] rounded-full animate-pulse" />
                </span>
                <span className="text-[#15803D] font-semibold">
                  {status === 'connecting'
                    ? vs.connectingAudio
                    : quickListening
                    ? vs.listeningLabel(langInfo.nativeName)
                    : vs.liveActiveLabel}
                </span>
              </>
            ) : (
              <span>
                {vs.idleSubtitlePrefix} <strong>{langInfo.nativeName}</strong>
                {vs.idleSubtitleSuffix}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              if (autoSpeakReplies) stopSpeech();
              setAutoSpeakReplies((v) => !v);
            }}
            className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0 ${
              autoSpeakReplies
                ? 'bg-emerald-50 border-emerald-300 text-[#15803D]'
                : 'bg-white border-stone-200 text-slate-600'
            }`}
          >
            {autoSpeakReplies ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
            <span>{autoSpeakReplies ? vs.autoVoiceOn : vs.autoVoiceOff}</span>
          </button>
        </div>

        {/* Scrollable Navigation + Prompts + Transcript */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4 bg-white">
          {/* Voice-Controlled Step Navigation */}
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#0F2A4A]" />
              <span>{vs.navHeading}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {STEP_LINKS.map((step) => {
                const isCurrent = activeModule === step.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => handleHybridVoiceAsk(step.say, step.id)}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium text-left flex items-center gap-2 transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#0F2A4A] border-[#0F2A4A] text-white font-semibold'
                        : 'bg-[#F8F7F4] border-stone-200 text-slate-800 hover:bg-stone-100'
                    }`}
                  >
                    <span className="font-mono text-[11px] opacity-80">{step.num}</span>
                    <span className="truncate">{step.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
              {vs.quickTopicsHeading}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  disabled={fallbackLoading}
                  onClick={() => handleHybridVoiceAsk(qp)}
                  className="p-2.5 rounded-lg bg-[#F8F7F4] hover:bg-stone-100 border border-stone-200 text-xs text-slate-800 text-left leading-snug cursor-pointer disabled:opacity-50"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
              {errorMsg}
            </div>
          )}

          {transcripts.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-stone-200">
              {transcripts.map((t) => (
                <div
                  key={t.id}
                  className={`p-3 rounded-xl text-xs leading-relaxed ${
                    t.speaker === 'You'
                      ? 'bg-[#0F2A4A] text-white ml-8'
                      : 'bg-[#F8F7F4] border border-stone-200 text-slate-800 mr-6'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold opacity-85">
                      {t.speaker === 'You' ? vs.speakerYou : vs.speakerAdvisor}
                    </span>
                    {t.speaker === 'Advisor' && (
                      <button
                        type="button"
                        onClick={() => handleTogglePlayEntry(t)}
                        className="text-[11px] font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        {speakingEntryId === t.id ? (
                          <>
                            <VolumeX className="w-3 h-3" /> {ui.stopAudio}
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" /> {ui.listen}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <div className="whitespace-pre-line">{t.text}</div>
                </div>
              ))}
            </div>
          )}

          {fallbackLoading && (
            <div className="text-xs text-slate-500 animate-pulse">
              {vs.preparingGuidance(langInfo.nativeName)}
            </div>
          )}
        </div>

        {/* Hybrid Voice Mic + Text + Primary Live Call Controls */}
        <div className="p-4 bg-[#F8F7F4] border-t border-stone-200 space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleHybridVoiceAsk(typedQuery);
            }}
            className="flex items-center gap-2"
          >
            {isVoiceInputSupported() && (
              <button
                type="button"
                onClick={handleQuickSpeechCommand}
                aria-pressed={quickListening}
                aria-label="Speak command or question"
                className={`min-h-[40px] px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  quickListening
                    ? 'bg-[#B91C1C] border-[#B91C1C] text-white animate-pulse'
                    : 'bg-emerald-50 border-emerald-300 text-[#15803D] hover:bg-emerald-100'
                }`}
              >
                {quickListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{quickListening ? vs.stopBtn : vs.speakBtn}</span>
              </button>
            )}
            <input
              type="text"
              value={typedQuery}
              onChange={(e) => setTypedQuery(e.target.value)}
              placeholder={vs.inputPlaceholder}
              className="flex-1 h-10 px-3 text-xs sm:text-sm bg-white border border-stone-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#0F2A4A]"
            />
            <button
              type="submit"
              disabled={!typedQuery.trim() || fallbackLoading}
              className="min-h-[40px] px-3.5 rounded-lg bg-[#0F2A4A] hover:bg-[#163A63] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{vs.askBtn}</span>
            </button>
          </form>

          <div className="flex items-center justify-between gap-3">
            {status === 'live' || status === 'connecting' ? (
              <>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className={`min-h-[44px] px-4 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                    muted
                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                      : 'border-stone-300 bg-white text-slate-700 hover:bg-stone-50'
                  }`}
                >
                  {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>{muted ? vs.unmuteMic : vs.muteMic}</span>
                </button>

                <button
                  type="button"
                  onClick={stopSession}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#B91C1C] text-white text-xs sm:text-sm font-semibold hover:bg-red-800 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <PhoneOff className="w-4 h-4" />
                  <span>{vs.endLiveCall}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={startSession}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Phone className="w-4 h-4" />
                <span>{vs.startLiveCall(langInfo.nativeName)}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

