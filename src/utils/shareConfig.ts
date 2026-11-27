import { ActiveModule, EnterpriseProfile, LanguageCode, UserMode } from '../types/msme';
import { STATE_POLICIES } from '../data/statePolicies';
import { SUPPORTED_LANGUAGES } from '../data/languages';

export interface ShareableState {
  profile: EnterpriseProfile;
  activeModule: ActiveModule;
  language: LanguageCode;
  userMode: UserMode;
}

const VALID_MODULES: ActiveModule[] = ['idea', 'stacker', 'dpr', 'compliance', 'legal', 'radar'];

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildShareUrl(state: ShareableState): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('state', state.profile.stateCode);
  url.searchParams.set('cfg', toBase64Url(JSON.stringify(state)));
  return url.toString();
}

export function parseShareUrl(
  fallbackProfile: EnterpriseProfile
): Partial<ShareableState> | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const cfg = params.get('cfg');
    if (!cfg) return null;

    const parsed = JSON.parse(fromBase64Url(cfg)) as Partial<ShareableState>;
    const result: Partial<ShareableState> = {};

    if (parsed.activeModule && VALID_MODULES.includes(parsed.activeModule)) {
      result.activeModule = parsed.activeModule;
    }

    if (
      parsed.language &&
      SUPPORTED_LANGUAGES.some((l) => l.code === parsed.language)
    ) {
      result.language = parsed.language;
    }

    if (parsed.userMode === 'self' || parsed.userMode === 'advisor') {
      result.userMode = parsed.userMode;
    }

    if (parsed.profile && typeof parsed.profile === 'object') {
      const p = parsed.profile;
      const validState = STATE_POLICIES.some((s) => s.code === p.stateCode);
      result.profile = {
        ...fallbackProfile,
        ...p,
        stateCode: validState ? p.stateCode : fallbackProfile.stateCode,
        fixedCapexLakhs:
          typeof p.fixedCapexLakhs === 'number' && p.fixedCapexLakhs > 0
            ? p.fixedCapexLakhs
            : fallbackProfile.fixedCapexLakhs,
        workingCapitalLakhs:
          typeof p.workingCapitalLakhs === 'number' && p.workingCapitalLakhs >= 0
            ? p.workingCapitalLakhs
            : fallbackProfile.workingCapitalLakhs,
        projectedYear1SalesLakhs:
          typeof p.projectedYear1SalesLakhs === 'number' && p.projectedYear1SalesLakhs > 0
            ? p.projectedYear1SalesLakhs
            : fallbackProfile.projectedYear1SalesLakhs,
        loanTenureYears:
          typeof p.loanTenureYears === 'number' && p.loanTenureYears >= 1
            ? p.loanTenureYears
            : fallbackProfile.loanTenureYears,
        interestRatePercent:
          typeof p.interestRatePercent === 'number' && p.interestRatePercent > 0
            ? p.interestRatePercent
            : fallbackProfile.interestRatePercent,
      };
    }

    return result;
  } catch {
    return null;
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback for restricted iframe contexts
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
