import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Headset,
  Loader2,
  MessageSquare,
  Mic,
  Phone,
  PhoneCall,
  Send,
  ShieldCheck,
  Square,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getLanguageInfo, SUPPORTED_LANGUAGES } from '../data/languages';
import {
  createFirestoreExpertTicket,
  isVerifiedExpertUser,
  sendFirestoreExpertMessage,
  subscribeAdminExpertTickets,
  subscribeFirestoreExpertMessages,
  subscribeOwnerExpertTickets,
  updateFirestoreExpertTicketByAdmin,
} from '../firebase';
import {
  ActiveModule,
  EnterpriseProfile,
  LanguageCode,
  StatePolicyRecord,
  UserMode,
} from '../types/msme';
import {
  CALLBACK_SLOTS,
  EXPERT_DESKS,
  ExpertChatMessage,
  ExpertDeskCategory,
  ExpertTicketRecord,
  ExpertTicketStatus,
  getExpertModalCopy,
  isValidIndianPhone,
  normalizeIndianPhone,
  OFFICIAL_HUMAN_HELPLINES,
  recommendDeskForModule,
} from '../utils/expertDesk';
import {
  speakText,
  startResilientVoiceInput,
  stopSpeech,
  VoiceInputPhase,
  VoiceSessionHandle,
} from '../utils/speech';

interface AskExpertModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  language: LanguageCode;
  activeModule: ActiveModule;
  userMode: UserMode;
  firebaseUser: User | null;
  onOpenCloudDrawer: () => void;
}

type ModalTab = 'chat' | 'callback' | 'desk';

const GUEST_UID_KEY = 'udyamsetu_guest_expert_uid_v1';

function getOrCreateGuestUid(): string {
  try {
    const existing = window.localStorage.getItem(GUEST_UID_KEY);
    if (existing && /^[a-zA-Z0-9_\-]+$/.test(existing)) return existing;
    const fresh = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    window.localStorage.setItem(GUEST_UID_KEY, fresh);
    return fresh;
  } catch {
    return `guest_${Date.now()}`;
  }
}

function mergeTickets(
  a: ExpertTicketRecord[],
  b: ExpertTicketRecord[]
): ExpertTicketRecord[] {
  const map = new Map<string, ExpertTicketRecord>();
  for (const t of a) map.set(t.id, t);
  for (const t of b) {
    const prev = map.get(t.id);
    if (!prev || t.updatedAtMs >= prev.updatedAtMs) {
      map.set(t.id, t);
    }
  }
  return Array.from(map.values()).sort((x, y) => y.updatedAtMs - x.updatedAtMs);
}

function mergeMessages(
  a: ExpertChatMessage[],
  b: ExpertChatMessage[]
): ExpertChatMessage[] {
  const map = new Map<string, ExpertChatMessage>();
  for (const m of a) map.set(m.id, m);
  for (const m of b) {
    if (!map.has(m.id)) map.set(m.id, m);
  }
  return Array.from(map.values()).sort((x, y) => x.createdAtMs - y.createdAtMs);
}

export const AskExpertModal: React.FC<AskExpertModalProps> = ({
  isOpen,
  onClose,
  profile,
  statePolicy,
  language,
  activeModule,
  userMode,
  firebaseUser,
  onOpenCloudDrawer,
}) => {
  const copy = useMemo(() => getExpertModalCopy(language), [language]);
  const langInfo = useMemo(() => getLanguageInfo(language), [language]);
  const guestUid = useMemo(() => getOrCreateGuestUid(), []);
  const currentUid = firebaseUser?.uid || guestUid;
  const isVerifiedAdmin = useMemo(() => isVerifiedExpertUser(firebaseUser), [firebaseUser]);
  const canActAsAdvisor = userMode === 'advisor' || isVerifiedAdmin;

  const [activeTab, setActiveTab] = useState<ModalTab>('chat');
  const [selectedDesk, setSelectedDesk] = useState<ExpertDeskCategory>(() =>
    recommendDeskForModule(activeModule)
  );
  const [deskModeEnabled, setDeskModeEnabled] = useState<boolean>(canActAsAdvisor);
  const [actingAsRole, setActingAsRole] = useState<'founder' | 'expert'>('founder');

  // Ticket lists & active consultation room
  const [serverTickets, setServerTickets] = useState<ExpertTicketRecord[]>([]);
  const [firestoreTickets, setFirestoreTickets] = useState<ExpertTicketRecord[]>([]);
  const [deskTickets, setDeskTickets] = useState<ExpertTicketRecord[]>([]);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [joinRoomInput, setJoinRoomInput] = useState<string>('');

  // Active room chat messages & live WebSocket state
  const [wsMessages, setWsMessages] = useState<ExpertChatMessage[]>([]);
  const [fsMessages, setFsMessages] = useState<ExpertChatMessage[]>([]);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'open' | 'closed'>('closed');
  const [presence, setPresence] = useState<{
    founderOnline: boolean;
    expertOnline: boolean;
    activeExperts: string[];
  }>({ founderOnline: false, expertOnline: false, activeExperts: [] });

  // New chat launcher & message input
  const [chatStarterTopic, setChatStarterTopic] = useState<string>('');
  const [chatRequesterName, setChatRequesterName] = useState<string>(
    profile.promoterName || firebaseUser?.displayName || ''
  );
  const [chatInput, setChatInput] = useState<string>('');
  const [creatingChat, setCreatingChat] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [copiedTicketId, setCopiedTicketId] = useState<boolean>(false);

  // Request-a-call state
  const [callName, setCallName] = useState<string>(
    profile.promoterName || firebaseUser?.displayName || ''
  );
  const [callPhone, setCallPhone] = useState<string>('');
  const [callTopic, setCallTopic] = useState<string>('');
  const [callSlot, setCallSlot] = useState<string>(CALLBACK_SLOTS[0].id);
  const [callLanguage, setCallLanguage] = useState<string>(langInfo.englishName);
  const [callNotes, setCallNotes] = useState<string>('');
  const [callBusy, setCallBusy] = useState<boolean>(false);
  const [callError, setCallError] = useState<string | null>(null);
  const [lastCreatedCallback, setLastCreatedCallback] = useState<ExpertTicketRecord | null>(null);

  // Voice Input & Audio Playback state
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [voiceTarget, setVoiceTarget] = useState<'chat' | 'callNotes' | null>(null);
  const [voicePhase, setVoicePhase] = useState<VoiceInputPhase>('idle');

  const wsRef = useRef<WebSocket | null>(null);
  const voiceHandleRef = useRef<VoiceSessionHandle | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedDesk(recommendDeskForModule(activeModule));
  }, [activeModule]);

  useEffect(() => {
    if (canActAsAdvisor) setDeskModeEnabled(true);
  }, [canActAsAdvisor]);

  useEffect(() => {
    setCallLanguage(langInfo.englishName);
  }, [langInfo.englishName]);

  useEffect(() => {
    if (!chatRequesterName && (profile.promoterName || firebaseUser?.displayName)) {
      setChatRequesterName(profile.promoterName || firebaseUser?.displayName || '');
    }
    if (!callName && (profile.promoterName || firebaseUser?.displayName)) {
      setCallName(profile.promoterName || firebaseUser?.displayName || '');
    }
  }, [profile.promoterName, firebaseUser?.displayName]);

  const ownerTickets = useMemo(
    () => mergeTickets(serverTickets, firestoreTickets),
    [serverTickets, firestoreTickets]
  );

  const activeTicket = useMemo(() => {
    if (!activeTicketId) return null;
    return (
      ownerTickets.find((t) => t.id === activeTicketId) ??
      deskTickets.find((t) => t.id === activeTicketId) ??
      null
    );
  }, [activeTicketId, ownerTickets, deskTickets]);

  const mergedMessages = useMemo(
    () => mergeMessages(wsMessages, fsMessages),
    [wsMessages, fsMessages]
  );

  // Auto-scroll chat feed
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mergedMessages.length, activeTab]);

  // Fetch initial REST tickets + maintain WebSocket connection while modal is open
  useEffect(() => {
    if (!isOpen) {
      voiceHandleRef.current?.cancel();
      stopSpeech();
      setVoiceTarget(null);
      setVoicePhase('idle');
      return;
    }

    let cancelled = false;
    fetch(`/api/expert/tickets?ownerId=${encodeURIComponent(currentUid)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && Array.isArray(d?.tickets)) {
          setServerTickets(d.tickets);
        }
      })
      .catch(() => {
        // Offline / retry safely via WS
      });

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/api/expert-ws`;
    setWsStatus('connecting');
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      if (cancelled) {
        ws.close();
        return;
      }
      setWsStatus('open');
      if (deskModeEnabled || isVerifiedAdmin) {
        ws.send(JSON.stringify({ type: 'desk:subscribe' }));
      }
      if (activeTicketId) {
        ws.send(
          JSON.stringify({
            type: 'ticket:join',
            ticketId: activeTicketId,
            role: actingAsRole,
            uid: currentUid,
            name: chatRequesterName || profile.promoterName || firebaseUser?.displayName || 'Participant',
          })
        );
      }
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(String(evt.data || '{}')) as {
          type?: string;
          ticketId?: string;
          ticket?: ExpertTicketRecord | null;
          tickets?: ExpertTicketRecord[];
          messages?: ExpertChatMessage[];
          message?: ExpertChatMessage;
          founderOnline?: boolean;
          expertOnline?: boolean;
          activeExperts?: string[];
        };

        if (msg.type === 'desk:snapshot' && Array.isArray(msg.tickets)) {
          setDeskTickets(msg.tickets);
        } else if (msg.type === 'ticket:created' && msg.ticket) {
          setDeskTickets((prev) => mergeTickets([msg.ticket!], prev));
        } else if (msg.type === 'ticket:updated' && msg.ticket) {
          setServerTickets((prev) =>
            prev.some((t) => t.id === msg.ticket!.id)
              ? mergeTickets([msg.ticket!], prev)
              : prev
          );
          setDeskTickets((prev) =>
            prev.some((t) => t.id === msg.ticket!.id)
              ? mergeTickets([msg.ticket!], prev)
              : prev
          );
        } else if (msg.type === 'messages:init' && Array.isArray(msg.messages)) {
          setWsMessages(msg.messages);
          if (msg.ticket) {
            setServerTickets((prev) => mergeTickets([msg.ticket!], prev));
          }
        } else if (msg.type === 'message:new' && msg.message) {
          setWsMessages((prev) => mergeMessages(prev, [msg.message!]));
        } else if (msg.type === 'presence:update') {
          setPresence({
            founderOnline: Boolean(msg.founderOnline),
            expertOnline: Boolean(msg.expertOnline),
            activeExperts: Array.isArray(msg.activeExperts) ? msg.activeExperts : [],
          });
        }
      } catch {
        // Ignore malformed frame
      }
    };

    ws.onclose = () => {
      if (!cancelled) {
        setWsStatus('closed');
      }
    };

    return () => {
      cancelled = true;
      ws.close();
      wsRef.current = null;
    };
  }, [isOpen, currentUid, deskModeEnabled, isVerifiedAdmin]);

  // Re-join WS room whenever activeTicketId or actingAsRole changes
  useEffect(() => {
    if (!isOpen || !activeTicketId) return;
    setWsMessages([]);
    setFsMessages([]);
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'ticket:join',
          ticketId: activeTicketId,
          role: actingAsRole,
          uid: currentUid,
          name:
            actingAsRole === 'expert'
              ? firebaseUser?.displayName || 'MSME Expert'
              : chatRequesterName || profile.promoterName || firebaseUser?.displayName || 'MSME Founder',
        })
      );
    } else {
      fetch(`/api/expert/tickets/${encodeURIComponent(activeTicketId)}/messages?ownerId=${encodeURIComponent(currentUid)}`)
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d?.messages)) setWsMessages(d.messages);
          if (d?.ticket) setServerTickets((prev) => mergeTickets([d.ticket], prev));
        })
        .catch(() => {
          // Safe noop
        });
    }
  }, [isOpen, activeTicketId, actingAsRole]);

  // Firestore real-time subscriptions when authenticated with verified Google account
  useEffect(() => {
    if (!isOpen || !firebaseUser?.emailVerified) {
      setFirestoreTickets([]);
      return;
    }
    const unsubOwner = subscribeOwnerExpertTickets(firebaseUser.uid, (items) => {
      setFirestoreTickets(items);
    });
    const unsubAdmin = isVerifiedAdmin
      ? subscribeAdminExpertTickets((allItems) => {
          setDeskTickets((prev) => mergeTickets(allItems, prev));
        })
      : undefined;

    return () => {
      unsubOwner();
      unsubAdmin?.();
    };
  }, [isOpen, firebaseUser, isVerifiedAdmin]);

  useEffect(() => {
    if (!isOpen || !activeTicketId || !firebaseUser?.emailVerified) return;
    const unsubMsgs = subscribeFirestoreExpertMessages(activeTicketId, (msgs) => {
      setFsMessages(msgs);
    });
    return unsubMsgs;
  }, [isOpen, activeTicketId, firebaseUser]);

  if (!isOpen) return null;

  const toggleVoiceDictation = (target: 'chat' | 'callNotes') => {
    if (voiceTarget === target && voicePhase !== 'idle') {
      voiceHandleRef.current?.stopAndSubmit();
      return;
    }
    voiceHandleRef.current?.cancel();
    stopSpeech();
    setSpeakingMsgId(null);
    setVoiceTarget(target);
    voiceHandleRef.current = startResilientVoiceInput({
      speechLang: langInfo.speechLang,
      languageCode: language,
      languageName: langInfo.englishName,
      nativeName: langInfo.nativeName,
      hintContext: 'MSME startup question, bank loan issue, or callback request note',
      fallbackDurationMs: 6500,
      onPhaseChange: (p) => setVoicePhase(p),
      onTranscript: (transcript) => {
        voiceHandleRef.current = null;
        setVoiceTarget(null);
        setVoicePhase('idle');
        if (target === 'chat') {
          setChatInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        } else {
          setCallNotes((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      },
      onEnd: () => {
        voiceHandleRef.current = null;
        setVoiceTarget(null);
        setVoicePhase('idle');
      },
      onError: () => {
        voiceHandleRef.current = null;
        setVoiceTarget(null);
        setVoicePhase('idle');
      },
    });
  };

  const toggleSpeakText = (id: string, text: string) => {
    if (speakingMsgId === id) {
      stopSpeech();
      setSpeakingMsgId(null);
      return;
    }
    stopSpeech();
    speakText(
      text,
      langInfo.speechLang,
      () => setSpeakingMsgId(id),
      () => setSpeakingMsgId(null)
    );
  };

  const handleStartLiveChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const deskObj = EXPERT_DESKS.find((d) => d.id === selectedDesk) || EXPERT_DESKS[0];
    const topicText =
      chatStarterTopic.trim() ||
      `${deskObj.titleEn} — ${profile.sector} (${statePolicy.name})`;
    const requesterName =
      chatRequesterName.trim() || profile.promoterName || firebaseUser?.displayName || 'MSME Founder';

    setCreatingChat(true);
    setChatError(null);
    const newId = `ticket_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    try {
      const payload = {
        id: newId,
        ownerId: currentUid,
        requesterName,
        phone: '',
        requestType: 'chat' as const,
        deskCategory: selectedDesk,
        topic: topicText,
        preferredSlot: 'Live Chat',
        preferredLanguage: langInfo.englishName,
        stateCode: profile.stateCode,
        district: profile.district,
        sector: profile.sector,
        notes: topicText,
      };

      const res = await fetch('/api/expert/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.ticket) {
        throw new Error(data?.error || 'Could not start live consultation room.');
      }

      if (firebaseUser?.emailVerified) {
        await createFirestoreExpertTicket(firebaseUser, payload);
        await sendFirestoreExpertMessage(firebaseUser, {
          ticketId: newId,
          ticketOwnerId: firebaseUser.uid,
          senderRole: 'founder',
          body: topicText,
        });
      }

      setServerTickets((prev) => mergeTickets([data.ticket], prev));
      setActingAsRole('founder');
      setActiveTicketId(newId);
      setChatStarterTopic('');
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to start consultation');
    } finally {
      setCreatingChat(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || !activeTicketId) return;

    const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const senderName =
      actingAsRole === 'expert'
        ? firebaseUser?.displayName || 'MSME Advisor'
        : chatRequesterName || profile.promoterName || firebaseUser?.displayName || 'MSME Founder';

    setChatInput('');
    setChatError(null);

    const optimistic: ExpertChatMessage = {
      id: msgId,
      ticketId: activeTicketId,
      ticketOwnerId: activeTicket?.ownerId || currentUid,
      senderUid: currentUid,
      senderName,
      senderRole: actingAsRole,
      body: text,
      createdAtMs: Date.now(),
    };
    setWsMessages((prev) => mergeMessages(prev, [optimistic]));

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'ticket:message',
          ticketId: activeTicketId,
          message: {
            id: msgId,
            body: text,
            senderUid: currentUid,
            senderName,
            senderRole: actingAsRole,
          },
        })
      );
    }

    if (firebaseUser?.emailVerified && activeTicket) {
      try {
        await sendFirestoreExpertMessage(firebaseUser, {
          id: msgId,
          ticketId: activeTicketId,
          ticketOwnerId: activeTicket.ownerId,
          senderRole: actingAsRole,
          body: text,
        });
        if (actingAsRole === 'expert' && isVerifiedAdmin && activeTicket.status === 'queued') {
          await updateFirestoreExpertTicketByAdmin(firebaseUser, activeTicketId, {
            status: 'connected',
            assignedExpertName: senderName,
          });
        }
      } catch {
        // WebSocket delivery still preserved
      }
    }
  };

  const handleSubmitCallback = async (e: React.FormEvent) => {
    e.preventDefault();
    setCallError(null);
    const normalizedPhone = normalizeIndianPhone(callPhone);
    if (!isValidIndianPhone(normalizedPhone)) {
      setCallError(copy.labels.phoneError);
      return;
    }

    const nameVal = callName.trim() || profile.promoterName || firebaseUser?.displayName || 'MSME Founder';
    const topicVal =
      callTopic.trim() ||
      `Need guidance for ${profile.sector} loan & subsidy in ${statePolicy.name}`;

    setCallBusy(true);
    const ticketId = `call_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    try {
      const payload = {
        id: ticketId,
        ownerId: currentUid,
        requesterName: nameVal,
        phone: normalizedPhone,
        requestType: 'callback' as const,
        deskCategory: selectedDesk,
        topic: topicVal,
        preferredSlot: callSlot,
        preferredLanguage: callLanguage,
        stateCode: profile.stateCode,
        district: profile.district,
        sector: profile.sector,
        notes: callNotes.trim() || topicVal,
      };

      const res = await fetch('/api/expert/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.ticket) {
        throw new Error(data?.error || 'Could not submit callback request.');
      }

      if (firebaseUser?.emailVerified) {
        await createFirestoreExpertTicket(firebaseUser, payload);
      }

      setServerTickets((prev) => mergeTickets([data.ticket], prev));
      setLastCreatedCallback(data.ticket);
      setCallPhone('');
      setCallNotes('');
    } catch (err) {
      setCallError(err instanceof Error ? err.message : 'Unable to save callback request.');
    } finally {
      setCallBusy(false);
    }
  };

  const handleUpdateTicketStatus = async (
    ticket: ExpertTicketRecord,
    nextStatus: ExpertTicketStatus
  ) => {
    const expertName = firebaseUser?.displayName || 'MSME Advisor';
    try {
      await fetch(`/api/expert/tickets/${encodeURIComponent(ticket.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          assignedExpertName: expertName,
          assignedExpertEmail: firebaseUser?.email || '',
        }),
      });
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'ticket:status',
            ticketId: ticket.id,
            status: nextStatus,
            assignedExpertName: expertName,
            assignedExpertEmail: firebaseUser?.email || '',
          })
        );
      }
      if (firebaseUser?.emailVerified && isVerifiedAdmin) {
        await updateFirestoreExpertTicketByAdmin(firebaseUser, ticket.id, {
          status: nextStatus,
          assignedExpertName: expertName,
        });
      }
    } catch {
      // ignore transient error
    }
  };

  const copyTicketRoomId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedTicketId(true);
      window.setTimeout(() => setCopiedTicketId(false), 2000);
    } catch {
      // ignore clipboard restriction
    }
  };

  const renderStatusBadge = (status: ExpertTicketStatus) => {
    const colorClass =
      status === 'resolved'
        ? 'text-[#15803D]'
        : status === 'connected'
        ? 'text-[#1D4ED8]'
        : status === 'scheduled'
        ? 'text-[#0F2A4A]'
        : 'text-[#B45309]';
    const Icon =
      status === 'resolved'
        ? CheckCircle2
        : status === 'connected'
        ? UserCheck
        : status === 'scheduled'
        ? CalendarClock
        : Clock;
    return (
      <span className={`inline-flex items-center gap-1 text-xs font-bold ${colorClass}`}>
        <Icon className="w-3.5 h-3.5 shrink-0" />
        <span>{copy.statuses[status]}</span>
      </span>
    );
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={copy.headerTitle}
    >
      <div className="w-full max-w-3xl max-h-[92vh] bg-white rounded-2xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-200 bg-[#F8F7F4] flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0F2A4A] text-white flex items-center justify-center shrink-0">
              <Headset className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0F2A4A] truncate">
                {copy.headerTitle}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">{copy.headerSubtitle}</p>
              <div className="text-[11px] text-slate-500 mt-1 truncate">
                {profile.enterpriseName || profile.sector}
                <span aria-hidden="true"> · </span>
                {profile.district ? `${profile.district}, ` : ''}
                {statePolicy.name}
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums">₹{profile.fixedCapexLakhs}L Capex</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask Expert Modal"
            className="min-w-[44px] min-h-[44px] rounded-xl border border-stone-200 bg-white text-slate-600 hover:bg-stone-100 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Navigation Bar */}
        <div className="px-5 py-3 border-b border-stone-200 bg-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F8F7F4] border border-stone-200 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === 'chat'
                  ? 'bg-[#0F2A4A] text-white'
                  : 'text-slate-700 hover:bg-stone-200/70'
              }`}
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>{copy.tabs.chat}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('callback')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === 'callback'
                  ? 'bg-[#0F2A4A] text-white'
                  : 'text-slate-700 hover:bg-stone-200/70'
              }`}
            >
              <PhoneCall className="w-4 h-4 shrink-0" />
              <span>{copy.tabs.callback}</span>
            </button>

            {deskModeEnabled && (
              <button
                type="button"
                onClick={() => setActiveTab('desk')}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  activeTab === 'desk'
                    ? 'bg-[#15803D] text-white'
                    : 'text-[#15803D] hover:bg-emerald-50'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>
                  {copy.tabs.desk} ({deskTickets.length})
                </span>
              </button>
            )}
          </div>

          <div className="text-xs text-slate-600 flex items-center gap-2">
            <span
              className={`font-semibold ${
                wsStatus === 'open' ? 'text-[#15803D]' : 'text-slate-500'
              }`}
            >
              {wsStatus === 'open'
                ? copy.labels.liveServerOnline
                : wsStatus === 'connecting'
                ? copy.labels.connectingLabel
                : copy.labels.offlineLabel}
            </span>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* TAB 1: REAL-TIME LIVE CHAT */}
          {activeTab === 'chat' && (
            <>
              {!activeTicketId ? (
                <div className="space-y-5">
                  <form onSubmit={handleStartLiveChat} className="space-y-4">
                    <div>
                      <div className="text-xs font-bold text-[#0F2A4A] mb-2">
                        {copy.labels.selectDesk}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {EXPERT_DESKS.map((d) => {
                          const selected = selectedDesk === d.id;
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => setSelectedDesk(d.id)}
                              className={`min-h-[76px] p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                                selected
                                  ? 'border-[#0F2A4A] bg-[#0F2A4A]/[0.04]'
                                  : 'border-stone-200 bg-[#F8F7F4] hover:border-stone-300'
                              }`}
                            >
                              <div className="text-sm font-bold text-[#0F2A4A]">
                                {copy.desks[d.id]?.title || d.titleEn}
                              </div>
                              <div className="text-xs text-slate-600 mt-0.5">
                                {copy.desks[d.id]?.subtitle || d.subtitleEn}
                              </div>
                              <div className="text-[11px] font-medium text-[#15803D] mt-1">
                                {copy.desks[d.id]?.slaHint || d.slaHintEn}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label
                          htmlFor="expert-chat-name"
                          className="block text-xs font-bold text-slate-800 mb-1"
                        >
                          {copy.labels.nameLabel}
                        </label>
                        <input
                          id="expert-chat-name"
                          type="text"
                          maxLength={120}
                          value={chatRequesterName}
                          onChange={(e) => setChatRequesterName(e.target.value)}
                          placeholder="e.g., Rajesh Verma"
                          className="w-full h-11 px-3 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="expert-chat-topic"
                          className="block text-xs font-bold text-slate-800 mb-1"
                        >
                          {copy.labels.topicLabel}
                        </label>
                        <input
                          id="expert-chat-topic"
                          type="text"
                          maxLength={240}
                          value={chatStarterTopic}
                          onChange={(e) => setChatStarterTopic(e.target.value)}
                          placeholder={copy.labels.topicPlaceholder}
                          className="w-full h-11 px-3 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                        />
                      </div>
                    </div>

                    {chatError && (
                      <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                        {chatError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={creatingChat}
                      className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {creatingChat ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <MessageSquare className="w-4 h-4" />
                      )}
                      <span>{copy.labels.startChatBtn}</span>
                    </button>
                  </form>

                  {/* Resume existing ticket or join room by ID */}
                  <div className="pt-3 border-t border-stone-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-slate-700">
                        {copy.labels.myRequestsTitle} ({ownerTickets.length})
                      </h3>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={joinRoomInput}
                          onChange={(e) => setJoinRoomInput(e.target.value)}
                          placeholder="Room ID (e.g. ticket_...)"
                          className="h-9 px-2.5 text-xs bg-[#F8F7F4] border border-stone-200 rounded-lg focus:outline-none focus:border-[#0F2A4A]"
                        />
                        <button
                          type="button"
                          disabled={!joinRoomInput.trim()}
                          onClick={() => {
                            setActingAsRole('founder');
                            setActiveTicketId(joinRoomInput.trim());
                            setJoinRoomInput('');
                          }}
                          className="min-h-[36px] px-3 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 disabled:opacity-40 text-xs font-semibold text-[#0F2A4A] cursor-pointer"
                        >
                          {copy.labels.joinRoomBtn}
                        </button>
                      </div>
                    </div>

                    {ownerTickets.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {ownerTickets.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setActingAsRole('founder');
                              setActiveTicketId(t.id);
                            }}
                            className="p-3.5 rounded-xl border border-stone-200 bg-[#F8F7F4] hover:border-[#0F2A4A]/40 text-left space-y-1.5 cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] text-slate-500 truncate">
                                {t.id}
                              </span>
                              {renderStatusBadge(t.status)}
                            </div>
                            <div className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-1">
                              {t.topic}
                            </div>
                            <div className="text-[11px] text-slate-600">
                              {t.requestType === 'callback' ? 'Callback' : 'Live Chat'} ·{' '}
                              {t.preferredSlot}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* ACTIVE LIVE CHAT CONSULTATION ROOM */
                <div className="flex flex-col h-[460px] bg-[#F8F7F4] border border-stone-200 rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 bg-white border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => setActiveTicketId(null)}
                        className="min-h-[36px] min-w-[36px] rounded-lg border border-stone-200 hover:bg-stone-100 flex items-center justify-center text-slate-700 cursor-pointer shrink-0"
                        aria-label="Back to ticket list"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-[#0F2A4A] truncate">
                          {activeTicket?.topic || activeTicketId}
                        </div>
                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
                          <span className="font-mono">{activeTicketId}</span>
                          <button
                            type="button"
                            onClick={() => void copyTicketRoomId(activeTicketId)}
                            className="inline-flex items-center gap-1 text-[#0F2A4A] font-semibold hover:underline cursor-pointer"
                          >
                            {copiedTicketId ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedTicketId ? 'Copied' : 'Copy ID'}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs shrink-0">
                      {activeTicket && renderStatusBadge(activeTicket.status)}
                      <span
                        className={`font-semibold ${
                          presence.expertOnline ? 'text-[#15803D]' : 'text-slate-500'
                        }`}
                      >
                        {presence.expertOnline
                          ? `Advisor Online (${presence.activeExperts[0] || 'MSME Desk'})`
                          : actingAsRole === 'expert'
                          ? 'Replying as Advisor'
                          : 'Waiting for Advisor'}
                      </span>
                    </div>
                  </div>

                  {/* Honest Live Queue Context Banner */}
                  <div className="px-4 py-2 bg-white/80 border-b border-stone-200 text-[11px] text-slate-600 flex items-center justify-between gap-2">
                    <span>
                      {actingAsRole === 'expert'
                        ? 'You are replying as a human MSME Advisor in this live consultation room.'
                        : copy.labels.roomLiveHint}
                    </span>
                  </div>

                  {/* Real-Time Message Feed */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {mergedMessages.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-center px-4">
                        <p className="text-xs sm:text-sm text-slate-600 max-w-md">
                          {copy.labels.expertWaitingBanner}
                        </p>
                      </div>
                    ) : (
                      mergedMessages.map((m) => {
                        const isMine =
                          (actingAsRole === 'founder' && m.senderRole === 'founder') ||
                          (actingAsRole === 'expert' && m.senderRole === 'expert');
                        return (
                          <div
                            key={m.id}
                            className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[85%] rounded-2xl px-4 py-2.5 border space-y-1 ${
                                m.senderRole === 'expert'
                                  ? 'bg-emerald-50 border-emerald-200 text-slate-900'
                                  : 'bg-white border-stone-200 text-slate-900'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3 text-[11px] text-slate-500">
                                <span className="font-bold text-[#0F2A4A]">
                                  {m.senderName} ({m.senderRole === 'expert' ? 'MSME Expert' : 'Founder'})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => toggleSpeakText(`exp-msg-${m.id}`, m.body)}
                                  aria-label="Listen to message"
                                  className="min-w-[28px] min-h-[28px] rounded-md hover:bg-stone-100 flex items-center justify-center cursor-pointer"
                                >
                                  {speakingMsgId === `exp-msg-${m.id}` ? (
                                    <VolumeX className="w-3.5 h-3.5 text-[#B91C1C]" />
                                  ) : (
                                    <Volume2 className="w-3.5 h-3.5 text-[#15803D]" />
                                  )}
                                </button>
                              </div>
                              <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                                {m.body}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Composer with Voice Dictation */}
                  <form
                    onSubmit={handleSendMessage}
                    className="p-3 bg-white border-t border-stone-200 flex items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => toggleVoiceDictation('chat')}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                        voiceTarget === 'chat' && voicePhase !== 'idle'
                          ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                          : 'border-emerald-300 bg-emerald-50 text-[#15803D] hover:bg-emerald-100'
                      }`}
                    >
                      {voiceTarget === 'chat' && voicePhase !== 'idle' ? (
                        <Square className="w-4 h-4" />
                      ) : (
                        <Mic className="w-4 h-4" />
                      )}
                      <span className="hidden sm:inline">
                        {voiceTarget === 'chat' && voicePhase !== 'idle'
                          ? copy.labels.stopBtn
                          : copy.labels.speakBtn}
                      </span>
                    </button>

                    <input
                      type="text"
                      maxLength={1500}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder={copy.labels.chatPlaceholder}
                      className="flex-1 h-11 px-3 text-sm bg-[#F8F7F4] border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                    />

                    <button
                      type="submit"
                      disabled={!chatInput.trim()}
                      className="min-h-[44px] px-4 rounded-xl bg-[#0F2A4A] hover:bg-[#163A63] disabled:opacity-40 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Send className="w-4 h-4" />
                      <span>{copy.labels.sendBtn}</span>
                    </button>
                  </form>
                </div>
              )}
            </>
          )}

          {/* TAB 2: REQUEST A PHONE / WHATSAPP CALLBACK */}
          {activeTab === 'callback' && (
            <div className="space-y-5">
              {lastCreatedCallback && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[#15803D] flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      <span>{copy.labels.callbackSuccessTitle}</span>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#0F2A4A]">
                      {lastCreatedCallback.id}
                    </span>
                  </div>
                  <div className="text-xs text-slate-700">
                    {lastCreatedCallback.requesterName} · +91-{lastCreatedCallback.phone} ·{' '}
                    {lastCreatedCallback.preferredSlot} ({lastCreatedCallback.preferredLanguage})
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActingAsRole('founder');
                      setActiveTicketId(lastCreatedCallback.id);
                      setActiveTab('chat');
                    }}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#0F2A4A] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{copy.labels.openChatForReqBtn}</span>
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmitCallback} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="callback-name"
                      className="block text-xs font-bold text-slate-800 mb-1"
                    >
                      {copy.labels.nameLabel}
                    </label>
                    <input
                      id="callback-name"
                      type="text"
                      required
                      maxLength={120}
                      value={callName}
                      onChange={(e) => setCallName(e.target.value)}
                      placeholder="e.g., Sunita Devi"
                      className="w-full h-11 px-3 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="callback-phone"
                      className="block text-xs font-bold text-slate-800 mb-1"
                    >
                      {copy.labels.phoneLabel}
                    </label>
                    <div className="flex items-center">
                      <span className="h-11 px-3 bg-[#F8F7F4] border border-r-0 border-stone-300 rounded-l-xl text-xs font-mono font-bold text-slate-700 flex items-center">
                        +91
                      </span>
                      <input
                        id="callback-phone"
                        type="tel"
                        inputMode="numeric"
                        required
                        maxLength={15}
                        value={callPhone}
                        onChange={(e) => setCallPhone(e.target.value)}
                        placeholder="9876543210"
                        className="flex-1 h-11 px-3 text-sm font-mono bg-white border border-stone-300 rounded-r-xl focus:outline-none focus:border-[#0F2A4A]"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="callback-desk"
                      className="block text-xs font-bold text-slate-800 mb-1"
                    >
                      {copy.labels.selectDesk}
                    </label>
                    <select
                      id="callback-desk"
                      value={selectedDesk}
                      onChange={(e) => setSelectedDesk(e.target.value as ExpertDeskCategory)}
                      className="w-full h-11 px-3 text-xs sm:text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                    >
                      {EXPERT_DESKS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {copy.desks[d.id]?.title || d.titleEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="callback-slot"
                      className="block text-xs font-bold text-slate-800 mb-1"
                    >
                      {copy.labels.slotLabel}
                    </label>
                    <select
                      id="callback-slot"
                      value={callSlot}
                      onChange={(e) => setCallSlot(e.target.value)}
                      className="w-full h-11 px-3 text-xs sm:text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                    >
                      {CALLBACK_SLOTS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {copy.slots[s.id] || s.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="callback-lang"
                      className="block text-xs font-bold text-slate-800 mb-1"
                    >
                      {copy.labels.preferredLangLabel}
                    </label>
                    <select
                      id="callback-lang"
                      value={callLanguage}
                      onChange={(e) => setCallLanguage(e.target.value)}
                      className="w-full h-11 px-3 text-xs sm:text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                    >
                      {SUPPORTED_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.englishName}>
                          {l.nativeName} ({l.englishName})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="callback-topic"
                    className="block text-xs font-bold text-slate-800 mb-1"
                  >
                    {copy.labels.topicLabel}
                  </label>
                  <input
                    id="callback-topic"
                    type="text"
                    maxLength={240}
                    value={callTopic}
                    onChange={(e) => setCallTopic(e.target.value)}
                    placeholder={copy.labels.callbackTopicPlaceholder}
                    className="w-full h-11 px-3 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="callback-notes"
                      className="block text-xs font-bold text-slate-800"
                    >
                      {copy.labels.notesLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => toggleVoiceDictation('callNotes')}
                      className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                        voiceTarget === 'callNotes' && voicePhase !== 'idle'
                          ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                          : 'border-emerald-300 bg-emerald-50 text-[#15803D] hover:bg-emerald-100'
                      }`}
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>
                        {voiceTarget === 'callNotes' && voicePhase !== 'idle'
                          ? copy.labels.listeningBtn
                          : copy.labels.dictateBtn}
                      </span>
                    </button>
                  </div>
                  <textarea
                    id="callback-notes"
                    rows={3}
                    maxLength={1200}
                    value={callNotes}
                    onChange={(e) => setCallNotes(e.target.value)}
                    placeholder={copy.labels.notesPlaceholder}
                    className="w-full p-3 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:border-[#0F2A4A]"
                  />
                </div>

                {callError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                    {callError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={callBusy}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {callBusy ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <PhoneCall className="w-5 h-5" />
                  )}
                  <span>{copy.labels.submitCallBtn}</span>
                </button>
              </form>

              {/* Direct Free Official Helplines */}
              <div className="pt-4 border-t border-stone-200 space-y-2.5">
                <div className="text-xs font-bold text-[#0F2A4A]">
                  {copy.labels.directHelplineTitle}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {OFFICIAL_HUMAN_HELPLINES.map((h) => (
                    <a
                      key={h.phone}
                      href={`tel:${h.phone.replace(/-/g, '')}`}
                      className="p-3 rounded-xl border border-stone-200 bg-[#F8F7F4] hover:border-[#15803D] space-y-1 block"
                    >
                      <div className="text-xs font-bold text-slate-900">{h.name}</div>
                      <div className="font-mono text-sm font-bold text-[#15803D] flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        <span>{h.phone}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">{h.hours}</div>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HUMAN ADVISOR / EXPERT QUEUE */}
          {activeTab === 'desk' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" />
                  <span>
                    {copy.labels.advisorQueueIntro}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('chat')}
                  className="font-bold text-[#0F2A4A] hover:underline cursor-pointer"
                >
                  {copy.labels.backToFounderView}
                </button>
              </div>

              {deskTickets.length === 0 ? (
                <div className="p-8 rounded-2xl border border-stone-200 bg-[#F8F7F4] text-center space-y-2">
                  <Users className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">{copy.labels.noQueueTitle}</p>
                  <p className="text-xs text-slate-600">
                    {copy.labels.noQueueDesc}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {deskTickets.map((t) => (
                    <div
                      key={t.id}
                      className="p-4 rounded-xl border border-stone-200 bg-white space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {t.requesterName} · {t.district ? `${t.district}, ` : ''}
                            {t.stateCode}
                          </div>
                          <div className="text-xs text-slate-600">
                            {t.sector} · {t.preferredLanguage} ·{' '}
                            {t.phone ? `+91-${t.phone}` : 'Web Chat'}
                          </div>
                        </div>
                        {renderStatusBadge(t.status)}
                      </div>

                      <div className="text-xs font-semibold text-[#0F2A4A]">{t.topic}</div>
                      {t.notes && t.notes !== t.topic && (
                        <p className="text-xs text-slate-600">{t.notes}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setActingAsRole('expert');
                            setActiveTicketId(t.id);
                            setActiveTab('chat');
                          }}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0F2A4A] hover:bg-[#163A63] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>{copy.labels.joinChatAsExpertBtn}</span>
                        </button>

                        {t.status !== 'scheduled' && t.requestType === 'callback' && (
                          <button
                            type="button"
                            onClick={() => void handleUpdateTicketStatus(t, 'scheduled')}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-stone-300 bg-[#F8F7F4] hover:bg-stone-100 text-xs font-semibold text-[#0F2A4A] cursor-pointer"
                          >
                            {copy.labels.markScheduledBtn}
                          </button>
                        )}

                        {t.status !== 'resolved' && (
                          <button
                            type="button"
                            onClick={() => void handleUpdateTicketStatus(t, 'resolved')}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-[#15803D] cursor-pointer"
                          >
                            {copy.labels.markResolvedBtn}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-stone-200 bg-[#F8F7F4] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            {!firebaseUser ? (
              <button
                type="button"
                onClick={onOpenCloudDrawer}
                className="font-semibold text-[#0F2A4A] hover:underline cursor-pointer"
              >
                {copy.labels.cloudSyncHint}
              </button>
            ) : (
              <span className="text-[#15803D] font-semibold">
                Synced as {firebaseUser.displayName || firebaseUser.email}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (!deskModeEnabled) {
                setDeskModeEnabled(true);
                if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                  wsRef.current.send(JSON.stringify({ type: 'desk:subscribe' }));
                }
              }
              setActiveTab(activeTab === 'desk' ? 'chat' : 'desk');
            }}
            className="font-semibold text-[#0F2A4A] hover:underline cursor-pointer"
          >
            {activeTab === 'desk'
              ? copy.labels.backToFounderView
              : copy.labels.switchToAdvisorQueue}
          </button>
        </div>
      </div>
    </div>
  );
};
