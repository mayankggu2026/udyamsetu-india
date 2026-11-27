import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Cloud,
  FolderOpen,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { CloudDossierRecord } from '../firebase';
import { EnterpriseProfile, LanguageCode, UserMode } from '../types/msme';

interface CloudDossierDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  dossiers: CloudDossierRecord[];
  activeDossierId: string | null;
  profile: EnterpriseProfile;
  userMode: UserMode;
  language: LanguageCode;
  totalCombinedBenefitLakhs: number;
  averageDscr: number;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveNewDossier: (label: string) => Promise<void>;
  onUpdateActiveDossier: () => Promise<void>;
  onLoadDossier: (dossier: CloudDossierRecord) => void;
  onDeleteDossier: (dossierId: string) => Promise<void>;
  syncError: string | null;
}

export const CloudDossierDrawer: React.FC<CloudDossierDrawerProps> = ({
  isOpen,
  onClose,
  user,
  authReady,
  dossiers,
  activeDossierId,
  profile,
  onGoogleSignIn,
  onSignOut,
  onSaveNewDossier,
  onUpdateActiveDossier,
  onLoadDossier,
  onDeleteDossier,
  syncError,
}) => {
  const [labelInput, setLabelInput] = useState('');
  const [busyAction, setBusyAction] = useState<'auth' | 'save' | 'update' | string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const defaultLabel = profile.enterpriseName
        ? `${profile.enterpriseName} (${profile.stateCode})`
        : `${profile.sector} Unit (${profile.stateCode})`;
      setLabelInput(defaultLabel.slice(0, 140));
      setStatusMessage(null);
      setLocalError(null);
    }
  }, [isOpen, profile.enterpriseName, profile.sector, profile.stateCode]);

  if (!isOpen) return null;

  const activeDossier = dossiers.find((d) => d.id === activeDossierId) ?? null;

  const handleSignIn = async () => {
    setBusyAction('auth');
    setLocalError(null);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to sign in with Google');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!labelInput.trim()) return;
    setBusyAction('save');
    setLocalError(null);
    setStatusMessage(null);
    try {
      await onSaveNewDossier(labelInput.trim());
      setStatusMessage('Saved new MSME dossier to encrypted cloud workspace.');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to save dossier');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpdateActive = async () => {
    setBusyAction('update');
    setLocalError(null);
    setStatusMessage(null);
    try {
      await onUpdateActiveDossier();
      setStatusMessage('Synced latest metrics & checklist milestones to cloud.');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to update dossier');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelete = async (dossierId: string) => {
    setBusyAction(dossierId);
    setLocalError(null);
    try {
      await onDeleteDossier(dossierId);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to delete dossier');
    } finally {
      setBusyAction(null);
    }
  };

  const formatTimestamp = (ms: number) => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ms));
    } catch {
      return 'Recently synced';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Multi-Client Cloud Dossiers Workspace"
    >
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl border-l border-stone-200 flex flex-col">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between gap-3 bg-[#F8F7F4]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#0F2A4A] text-white flex items-center justify-center shrink-0">
              <Cloud className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Client Cloud Dossiers
              </h2>
              <p className="text-xs text-slate-500">
                Multi-device sync for MSME Founders &amp; CSC / VLE Advisors
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Cloud Dossiers Drawer"
            className="min-w-[40px] min-h-[40px] rounded-lg border border-stone-200 bg-white text-slate-600 hover:bg-stone-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!authReady ? (
            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-xs text-slate-600">
              Connecting to workspace authentication...
            </div>
          ) : !user ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#F8F7F4] border border-stone-200 space-y-3">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Sign in with Google to Sync Client Portfolios
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Zero-login local editing stays active automatically in this browser. Sign in with Google when you want cross-device cloud storage, multiple client folders for CSC/VLE or CA advisory, and instant one-click client switching.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={busyAction === 'auth'}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0F2A4A] hover:bg-[#163A63] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>
                    {busyAction === 'auth' ? 'Signing in...' : 'Continue with Google Account'}
                  </span>
                </button>
              </div>

              {(localError || syncError) && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {localError || syncError}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Authenticated Account Bar */}
              <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-stone-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {user.displayName || 'Verified Account'}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-xs font-medium text-slate-700 flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>

              {/* Active Dossier Quick Sync */}
              {activeDossier && (
                <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/70 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5" /> Active Cloud Dossier
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {activeDossier.stateCode} · {activeDossier.tier}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {activeDossier.clientLabel}
                  </div>
                  <button
                    type="button"
                    onClick={handleUpdateActive}
                    disabled={busyAction === 'update'}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${busyAction === 'update' ? 'animate-spin' : ''}`}
                    />
                    <span>
                      {busyAction === 'update'
                        ? 'Syncing Changes...'
                        : 'Update Active Dossier with Current Profile'}
                    </span>
                  </button>
                </div>
              )}

              {/* Save Current Enterprise as New Cloud Dossier */}
              <form
                onSubmit={handleSaveNew}
                className="p-4 rounded-xl border border-stone-200 bg-white space-y-3"
              >
                <label
                  htmlFor="cloud-dossier-label"
                  className="block text-xs font-bold text-slate-900"
                >
                  Save Current MSME Unit as Cloud Dossier
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="cloud-dossier-label"
                    type="text"
                    maxLength={140}
                    value={labelInput}
                    onChange={(e) => setLabelInput(e.target.value)}
                    placeholder="e.g., Shakti Agro Mill - Nashik"
                    className="flex-1 min-h-[40px] px-3 py-2 text-xs sm:text-sm bg-[#F8F7F4] border border-stone-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#0F2A4A]"
                  />
                  <button
                    type="submit"
                    disabled={busyAction === 'save' || !labelInput.trim()}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0F2A4A] hover:bg-[#163A63] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{busyAction === 'save' ? 'Saving...' : 'Save New'}</span>
                  </button>
                </div>
              </form>

              {statusMessage && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#15803D] font-medium">
                  {statusMessage}
                </div>
              )}

              {(localError || syncError) && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {localError || syncError}
                </div>
              )}

              {/* Saved Client Portfolio List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Saved Client Dossiers ({dossiers.length})
                  </h3>
                </div>

                {dossiers.length === 0 ? (
                  <div className="p-5 rounded-xl border border-dashed border-stone-300 text-center space-y-1.5">
                    <FolderOpen className="w-6 h-6 text-slate-400 mx-auto" />
                    <p className="text-xs font-medium text-slate-700">No saved cloud dossiers yet</p>
                    <p className="text-[11px] text-slate-500">
                      Save your current MSME project above to access it across sessions and devices.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {dossiers.map((dossier) => {
                      const isActive = dossier.id === activeDossierId;
                      return (
                        <div
                          key={dossier.id}
                          className={`p-3.5 rounded-xl border transition-colors ${
                            isActive
                              ? 'border-[#0F2A4A] bg-[#0F2A4A]/[0.03]'
                              : 'border-stone-200 bg-white hover:border-stone-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-display text-sm font-bold text-slate-900 truncate">
                                {dossier.clientLabel}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                {dossier.stateCode} · {dossier.sector} · {dossier.tier}
                              </div>
                            </div>
                            <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                              {formatTimestamp(dossier.updatedAtMs)}
                            </span>
                          </div>

                          <div className="mt-2.5 grid grid-cols-3 gap-2 py-2 px-2.5 rounded-lg bg-[#F8F7F4] text-[11px]">
                            <div>
                              <span className="text-slate-500 block">Capex</span>
                              <span className="font-mono tabular-nums font-semibold text-slate-900">
                                ₹{dossier.fixedCapexLakhs}L
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Benefit</span>
                              <span className="font-mono tabular-nums font-semibold text-[#15803D]">
                                ₹{dossier.totalCombinedBenefitLakhs.toFixed(1)}L
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Avg DSCR</span>
                              <span className="font-mono tabular-nums font-semibold text-[#0F2A4A]">
                                {dossier.averageDscr.toFixed(2)}x
                              </span>
                            </div>
                          </div>

                          <div className="mt-2.5 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onLoadDossier(dossier);
                                onClose();
                              }}
                              className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                                isActive
                                  ? 'bg-emerald-50 text-[#15803D] border border-emerald-200'
                                  : 'bg-[#0F2A4A] text-white hover:bg-[#163A63]'
                              }`}
                            >
                              {isActive ? 'Currently Loaded' : 'Load Client Workspace'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(dossier.id)}
                              disabled={busyAction === dossier.id}
                              aria-label={`Delete ${dossier.clientLabel}`}
                              className="min-w-[38px] min-h-[38px] rounded-lg border border-stone-200 text-slate-500 hover:text-red-700 hover:border-red-200 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
