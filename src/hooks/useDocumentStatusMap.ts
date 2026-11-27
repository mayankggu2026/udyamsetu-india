import { useCallback, useEffect, useMemo, useState } from 'react';
import { EnterpriseProfile, LanguageCode, StatePolicyRecord } from '../types/msme';
import {
  buildVisualDocumentStatusNodes,
  COMPLIANCE_TO_DOC_IDS,
  deriveInitialDocStatusMap,
  DOC_STATUS_STORAGE_KEY,
  DOC_STATUS_SYNC_EVENT,
  DocApprovalStatus,
  getEffectiveNodeStatus,
  LEGACY_DOCS_STORAGE_KEY,
  NEXT_DOC_STATUS,
  summarizeDocStatusCounts,
} from '../utils/documentStatusMap';

function readStoredStatusMap(): Record<string, DocApprovalStatus> {
  try {
    const raw = window.localStorage.getItem(DOC_STATUS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function readLegacyCheckedMap(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(LEGACY_DOCS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeStoredStatusMap(map: Record<string, DocApprovalStatus>) {
  try {
    window.localStorage.setItem(DOC_STATUS_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent(DOC_STATUS_SYNC_EVENT, { detail: map }));
  } catch {
    // Ignore storage quota errors
  }
}

export function useDocumentStatusMap(params: {
  profile: EnterpriseProfile;
  statePolicy: StatePolicyRecord;
  language: LanguageCode;
}) {
  const { profile, statePolicy, language } = params;

  const [statusMap, setStatusMap] = useState<Record<string, DocApprovalStatus>>(() =>
    deriveInitialDocStatusMap(profile, readStoredStatusMap(), readLegacyCheckedMap())
  );

  // Re-sync auto-approved docs when profile Udyam/GSTIN updates
  useEffect(() => {
    setStatusMap((prev) => {
      const merged = deriveInitialDocStatusMap(profile, prev, {});
      if (merged.udyam === prev.udyam && merged.gstin === prev.gstin) {
        return prev;
      }
      writeStoredStatusMap(merged);
      return merged;
    });
  }, [profile.existingUdyamNumber, profile.existingGstin]);

  // Keep multiple mounted instances (Simple Mode & Compliance Auditor) synchronized live
  useEffect(() => {
    const handleSync = (evt: Event) => {
      const detail = (evt as CustomEvent<Record<string, DocApprovalStatus>>).detail;
      if (detail && typeof detail === 'object') {
        setStatusMap(detail);
      }
    };
    const handleStorage = (evt: StorageEvent) => {
      if (evt.key === DOC_STATUS_STORAGE_KEY) {
        setStatusMap(deriveInitialDocStatusMap(profile, readStoredStatusMap(), {}));
      }
    };

    window.addEventListener(DOC_STATUS_SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(DOC_STATUS_SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, [profile]);

  const nodes = useMemo(
    () => buildVisualDocumentStatusNodes({ profile, statePolicy, language }),
    [profile, statePolicy, language]
  );

  const counts = useMemo(
    () => summarizeDocStatusCounts(nodes, statusMap),
    [nodes, statusMap]
  );

  const setDocStatus = useCallback((docId: string, nextStatus: DocApprovalStatus) => {
    setStatusMap((prev) => {
      if (prev[docId] === nextStatus) return prev;
      const updated = { ...prev, [docId]: nextStatus };
      writeStoredStatusMap(updated);
      return updated;
    });
  }, []);

  const cycleDocStatus = useCallback(
    (docId: string) => {
      const targetNode = nodes.find((n) => n.id === docId);
      const currentStatus = targetNode
        ? getEffectiveNodeStatus(targetNode, statusMap)
        : statusMap[docId] || 'pending';
      const nextStatus = NEXT_DOC_STATUS[currentStatus];
      setDocStatus(docId, nextStatus);
      return nextStatus;
    },
    [nodes, statusMap, setDocStatus]
  );

  const applyComplianceIds = useCallback((complianceIds: string[]) => {
    if (!Array.isArray(complianceIds) || complianceIds.length === 0) return;
    setStatusMap((prev) => {
      const updated = { ...prev };
      let changed = false;
      for (const compId of complianceIds) {
        const docIds = COMPLIANCE_TO_DOC_IDS[compId] ?? [];
        for (const docId of docIds) {
          if (updated[docId] !== 'approved') {
            updated[docId] = 'approved';
            changed = true;
          }
        }
      }
      if (!changed) return prev;
      writeStoredStatusMap(updated);
      return updated;
    });
  }, []);

  return {
    nodes,
    statusMap,
    counts,
    setDocStatus,
    cycleDocStatus,
    applyComplianceIds,
  };
}
