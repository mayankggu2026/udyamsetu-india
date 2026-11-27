import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  ApplicantCategory,
  EnterpriseProfile,
  LanguageCode,
  LocationZone,
  MsmeSector,
  MsmeTier,
  UserMode,
} from './types/msme';
import type {
  ExpertChatMessage,
  ExpertDeskCategory,
  ExpertRequestType,
  ExpertTicketRecord,
  ExpertTicketStatus,
} from './utils/expertDesk';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

export interface CloudMilestones {
  auditedDpr: boolean;
  verifiedDocument: boolean;
  openedLegal: boolean;
  exploredRadar: boolean;
}

export interface CloudDossierRecord {
  id: string;
  ownerId: string;
  clientLabel: string;
  enterpriseName: string;
  promoterName: string;
  stateCode: string;
  district: string;
  zone: LocationZone;
  category: ApplicantCategory;
  tier: MsmeTier;
  sector: MsmeSector;
  fixedCapexLakhs: number;
  workingCapitalLakhs: number;
  projectedYear1SalesLakhs: number;
  loanTenureYears: number;
  interestRatePercent: number;
  existingUdyamNumber: string;
  existingGstin: string;
  userMode: UserMode;
  language: LanguageCode;
  auditedDpr: boolean;
  verifiedDocument: boolean;
  openedLegal: boolean;
  exploredRadar: boolean;
  totalCombinedBenefitLakhs: number;
  averageDscr: number;
  updatedAtMs: number;
}

function clampString(val: string | undefined | null, maxLen: number, fallback = ''): string {
  const cleaned = String(val ?? '').trim();
  if (!cleaned) return fallback.slice(0, maxLen);
  return cleaned.slice(0, maxLen);
}

function clampNumber(val: number, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Number(Math.min(max, Math.max(min, n)).toFixed(2));
}

function sanitizeDossierFields(params: {
  clientLabel: string;
  profile: EnterpriseProfile;
  userMode: UserMode;
  language: LanguageCode;
  milestones: CloudMilestones;
  totalCombinedBenefitLakhs: number;
  averageDscr: number;
}) {
  const {
    clientLabel,
    profile,
    userMode,
    language,
    milestones,
    totalCombinedBenefitLakhs,
    averageDscr,
  } = params;

  const normalizedState = clampString(profile.stateCode.toUpperCase().replace(/[^A-Z]/g, ''), 6, 'MH');
  const validTier: MsmeTier =
    profile.tier === 'Micro' || profile.tier === 'Small' || profile.tier === 'Medium'
      ? profile.tier
      : 'Micro';
  const validUserMode: UserMode = userMode === 'advisor' ? 'advisor' : 'self';

  return {
    clientLabel: clampString(
      clientLabel || profile.enterpriseName || 'Untitled MSME Dossier',
      140,
      'Untitled MSME Dossier'
    ),
    enterpriseName: clampString(profile.enterpriseName, 140, ''),
    promoterName: clampString(profile.promoterName, 120, ''),
    stateCode: /^[A-Z]{2,6}$/.test(normalizedState) ? normalizedState : 'MH',
    district: clampString(profile.district, 100, ''),
    zone: clampString(profile.zone, 60, 'Rural'),
    category: clampString(profile.category, 60, 'General'),
    tier: validTier,
    sector: clampString(profile.sector, 60, 'Manufacturing'),
    fixedCapexLakhs: clampNumber(profile.fixedCapexLakhs, 0, 100000, 25),
    workingCapitalLakhs: clampNumber(profile.workingCapitalLakhs, 0, 100000, 8),
    projectedYear1SalesLakhs: clampNumber(profile.projectedYear1SalesLakhs, 0, 1000000, 65),
    loanTenureYears: clampNumber(profile.loanTenureYears, 1, 30, 7),
    interestRatePercent: clampNumber(profile.interestRatePercent, 0, 36, 10.5),
    existingUdyamNumber: clampString(profile.existingUdyamNumber, 40, ''),
    existingGstin: clampString(profile.existingGstin, 20, ''),
    userMode: validUserMode,
    language: clampString(language, 10, 'en'),
    auditedDpr: Boolean(milestones.auditedDpr),
    verifiedDocument: Boolean(milestones.verifiedDocument),
    openedLegal: Boolean(milestones.openedLegal),
    exploredRadar: Boolean(milestones.exploredRadar),
    totalCombinedBenefitLakhs: clampNumber(totalCombinedBenefitLakhs, 0, 100000, 0),
    averageDscr: clampNumber(averageDscr, 0, 1000, 1.5),
  };
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function ensureAdvisorProfile(user: User, userMode: UserMode): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const role: 'founder' | 'advisor' = userMode === 'advisor' ? 'advisor' : 'founder';
  const displayName = clampString(
    user.displayName || user.email?.split('@')[0] || 'MSME Founder',
    120,
    'MSME Founder'
  );
  const email = clampString(user.email || 'founder@udyamsetu.local', 160, 'founder@udyamsetu.local');

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data();
      if (
        existingData.displayName !== displayName ||
        existingData.email !== email ||
        existingData.role !== role
      ) {
        await updateDoc(ref, {
          displayName,
          email,
          role,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createClientDossier(
  user: User,
  params: {
    clientLabel: string;
    profile: EnterpriseProfile;
    userMode: UserMode;
    language: LanguageCode;
    milestones: CloudMilestones;
    totalCombinedBenefitLakhs: number;
    averageDscr: number;
  }
): Promise<string> {
  await ensureAdvisorProfile(user, params.userMode);
  const dossierId = `dossier_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${user.uid}/dossiers/${dossierId}`;
  const sanitized = sanitizeDossierFields(params);

  try {
    await setDoc(doc(db, 'users', user.uid, 'dossiers', dossierId), {
      id: dossierId,
      ownerId: user.uid,
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return dossierId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateClientDossier(
  user: User,
  dossierId: string,
  params: {
    clientLabel: string;
    profile: EnterpriseProfile;
    userMode: UserMode;
    language: LanguageCode;
    milestones: CloudMilestones;
    totalCombinedBenefitLakhs: number;
    averageDscr: number;
  }
): Promise<void> {
  await ensureAdvisorProfile(user, params.userMode);
  const path = `users/${user.uid}/dossiers/${dossierId}`;
  const sanitized = sanitizeDossierFields(params);

  try {
    await updateDoc(doc(db, 'users', user.uid, 'dossiers', dossierId), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteClientDossier(userId: string, dossierId: string): Promise<void> {
  const path = `users/${userId}/dossiers/${dossierId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'dossiers', dossierId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeClientDossiers(
  userId: string,
  onData: (dossiers: CloudDossierRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `users/${userId}/dossiers`;
  const q = query(collection(db, 'users', userId, 'dossiers'), where('ownerId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: CloudDossierRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const ts = d.updatedAt as Timestamp | undefined;
        const updatedAtMs = ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now();
        return {
          id: String(d.id ?? docSnap.id),
          ownerId: String(d.ownerId ?? userId),
          clientLabel: String(d.clientLabel ?? d.enterpriseName ?? 'MSME Dossier'),
          enterpriseName: String(d.enterpriseName ?? ''),
          promoterName: String(d.promoterName ?? ''),
          stateCode: String(d.stateCode ?? 'MH'),
          district: String(d.district ?? ''),
          zone: d.zone as LocationZone,
          category: d.category as ApplicantCategory,
          tier: d.tier as MsmeTier,
          sector: d.sector as MsmeSector,
          fixedCapexLakhs: Number(d.fixedCapexLakhs ?? 25),
          workingCapitalLakhs: Number(d.workingCapitalLakhs ?? 8),
          projectedYear1SalesLakhs: Number(d.projectedYear1SalesLakhs ?? 65),
          loanTenureYears: Number(d.loanTenureYears ?? 7),
          interestRatePercent: Number(d.interestRatePercent ?? 10.5),
          existingUdyamNumber: String(d.existingUdyamNumber ?? ''),
          existingGstin: String(d.existingGstin ?? ''),
          userMode: (d.userMode as UserMode) ?? 'self',
          language: (d.language as LanguageCode) ?? 'en',
          auditedDpr: Boolean(d.auditedDpr),
          verifiedDocument: Boolean(d.verifiedDocument),
          openedLegal: Boolean(d.openedLegal),
          exploredRadar: Boolean(d.exploredRadar),
          totalCombinedBenefitLakhs: Number(d.totalCombinedBenefitLakhs ?? 0),
          averageDscr: Number(d.averageDscr ?? 0),
          updatedAtMs,
        };
      });
      items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    }
  );
}

// ---------- Expert Tickets & Real-Time Messages (Firestore Persistence) ----------

export const BOOTSTRAPPED_EXPERT_ADMIN_EMAIL = '18sch024.mayanksharma@gmail.com';

export function isVerifiedExpertUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAPPED_EXPERT_ADMIN_EMAIL.toLowerCase()
  );
}

export async function createFirestoreExpertTicket(
  user: User,
  payload: {
    id?: string;
    requesterName: string;
    phone: string;
    requestType: ExpertRequestType;
    deskCategory: ExpertDeskCategory;
    topic: string;
    preferredSlot: string;
    preferredLanguage: string;
    stateCode: string;
    district: string;
    sector: string;
    notes: string;
  }
): Promise<string> {
  const ticketId =
    payload.id && /^[a-zA-Z0-9_\-]{1,128}$/.test(payload.id)
      ? payload.id
      : `ticket_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `expertTickets/${ticketId}`;
  const cleanState = clampString(
    payload.stateCode.toUpperCase().replace(/[^A-Z]/g, ''),
    6,
    'MH'
  );

  try {
    await setDoc(doc(db, 'expertTickets', ticketId), {
      id: ticketId,
      ownerId: user.uid,
      requesterName: clampString(payload.requesterName || user.displayName, 120, 'MSME Founder'),
      phone: clampString(payload.phone, 20, ''),
      requestType: payload.requestType === 'callback' ? 'callback' : 'chat',
      deskCategory: payload.deskCategory,
      topic: clampString(payload.topic, 240, 'MSME Startup Guidance'),
      preferredSlot: clampString(payload.preferredSlot, 80, 'Live Chat'),
      preferredLanguage: clampString(payload.preferredLanguage, 60, 'English'),
      stateCode: /^[A-Z]{2,6}$/.test(cleanState) ? cleanState : 'MH',
      district: clampString(payload.district, 100, ''),
      sector: clampString(payload.sector, 60, 'Manufacturing'),
      notes: clampString(payload.notes, 1200, ''),
      status: 'queued',
      assignedExpertName: '',
      assignedExpertEmail: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ticketId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFirestoreExpertTicketByAdmin(
  user: User,
  ticketId: string,
  patch: {
    status: ExpertTicketStatus;
    assignedExpertName: string;
  }
): Promise<void> {
  const path = `expertTickets/${ticketId}`;
  try {
    await updateDoc(doc(db, 'expertTickets', ticketId), {
      status: patch.status,
      assignedExpertName: clampString(
        patch.assignedExpertName || user.displayName || 'MSME Expert',
        120,
        'MSME Expert'
      ),
      assignedExpertEmail: clampString(user.email || '', 160, ''),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function sendFirestoreExpertMessage(
  user: User,
  payload: {
    id?: string;
    ticketId: string;
    ticketOwnerId: string;
    senderRole: 'founder' | 'expert';
    body: string;
  }
): Promise<string> {
  const messageId =
    payload.id && /^[a-zA-Z0-9_\-]{1,128}$/.test(payload.id)
      ? payload.id
      : `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `expertTickets/${payload.ticketId}/messages/${messageId}`;
  const cleanBody = clampString(payload.body, 1500, '');
  if (!cleanBody) {
    throw new Error('Message body cannot be empty.');
  }

  try {
    await setDoc(doc(db, 'expertTickets', payload.ticketId, 'messages', messageId), {
      id: messageId,
      ticketId: payload.ticketId,
      ticketOwnerId: payload.ticketOwnerId,
      senderUid: user.uid,
      senderName: clampString(
        user.displayName || user.email?.split('@')[0] || 'Participant',
        120,
        'Participant'
      ),
      senderRole: payload.senderRole === 'expert' ? 'expert' : 'founder',
      body: cleanBody,
      createdAt: serverTimestamp(),
    });
    return messageId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapDocToExpertTicket(docSnap: { id: string; data: () => Record<string, unknown> }): ExpertTicketRecord {
  const d = docSnap.data();
  const createdTs = d.createdAt as Timestamp | undefined;
  const updatedTs = d.updatedAt as Timestamp | undefined;
  const createdAtMs = createdTs && typeof createdTs.toMillis === 'function' ? createdTs.toMillis() : Date.now();
  const updatedAtMs = updatedTs && typeof updatedTs.toMillis === 'function' ? updatedTs.toMillis() : createdAtMs;
  return {
    id: String(d.id ?? docSnap.id),
    ownerId: String(d.ownerId ?? ''),
    requesterName: String(d.requesterName ?? 'MSME Founder'),
    phone: String(d.phone ?? ''),
    requestType: d.requestType === 'callback' ? 'callback' : 'chat',
    deskCategory: (d.deskCategory as ExpertDeskCategory) || 'loan_subsidy',
    topic: String(d.topic ?? ''),
    preferredSlot: String(d.preferredSlot ?? ''),
    preferredLanguage: String(d.preferredLanguage ?? 'English'),
    stateCode: String(d.stateCode ?? 'MH'),
    district: String(d.district ?? ''),
    sector: String(d.sector ?? 'Manufacturing'),
    notes: String(d.notes ?? ''),
    status: (d.status as ExpertTicketStatus) || 'queued',
    assignedExpertName: String(d.assignedExpertName ?? ''),
    assignedExpertEmail: String(d.assignedExpertEmail ?? ''),
    createdAtMs,
    updatedAtMs,
  };
}

export function subscribeOwnerExpertTickets(
  userId: string,
  onData: (tickets: ExpertTicketRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'expertTickets';
  const q = query(collection(db, 'expertTickets'), where('ownerId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((snap) =>
        mapDocToExpertTicket({ id: snap.id, data: () => snap.data() as Record<string, unknown> })
      );
      items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeAdminExpertTickets(
  onData: (tickets: ExpertTicketRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'expertTickets';
  return onSnapshot(
    collection(db, 'expertTickets'),
    (snapshot) => {
      const items = snapshot.docs.map((snap) =>
        mapDocToExpertTicket({ id: snap.id, data: () => snap.data() as Record<string, unknown> })
      );
      items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeFirestoreExpertMessages(
  ticketId: string,
  onData: (messages: ExpertChatMessage[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `expertTickets/${ticketId}/messages`;
  return onSnapshot(
    collection(db, 'expertTickets', ticketId, 'messages'),
    (snapshot) => {
      const items: ExpertChatMessage[] = snapshot.docs.map((snap) => {
        const d = snap.data();
        const ts = d.createdAt as Timestamp | undefined;
        return {
          id: String(d.id ?? snap.id),
          ticketId: String(d.ticketId ?? ticketId),
          ticketOwnerId: String(d.ticketOwnerId ?? ''),
          senderUid: String(d.senderUid ?? ''),
          senderName: String(d.senderName ?? 'Participant'),
          senderRole: d.senderRole === 'expert' ? 'expert' : 'founder',
          body: String(d.body ?? ''),
          createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
        };
      });
      items.sort((a, b) => a.createdAtMs - b.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}
