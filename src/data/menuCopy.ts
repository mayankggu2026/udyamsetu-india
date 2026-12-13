// Round 4 (R4-18): small menu / toast labels that used to stay in English on the Hindi and Marathi screens.
import type { LanguageCode } from '../types/msme';

export interface MenuCopy {
  demoForJudges: string;
  demoForJudgesHindi: string;
  advancedTools: string;
  dismiss: string;
  advancedToolsAria: string;
}

const EN: MenuCopy = {
  demoForJudges: 'Demo for judges (Marathi, 60s)',
  demoForJudgesHindi: 'Demo for judges (Hindi voice, 1:55)',
  advancedTools: 'Advanced tools (6 tabs)',
  dismiss: 'Dismiss',
  advancedToolsAria: 'Advanced tools',
};
const HI: MenuCopy = {
  demoForJudges: 'जजों के लिए डेमो (मराठी, 60 सेकंड)',
  demoForJudgesHindi: 'जजों के लिए डेमो (हिंदी आवाज़, 1:55)',
  advancedTools: 'एडवांस्ड टूल्स (6 टैब)',
  dismiss: 'बंद करें',
  advancedToolsAria: 'एडवांस्ड टूल्स',
};
const MR: MenuCopy = {
  demoForJudges: 'परीक्षकांसाठी डेमो (मराठी, 60 सेकंद)',
  demoForJudgesHindi: 'परीक्षकांसाठी डेमो (हिंदी आवाज, 1:55)',
  advancedTools: 'प्रगत साधने (6 टॅब)',
  dismiss: 'बंद करा',
  advancedToolsAria: 'प्रगत साधने',
};

export function menuCopy(code: LanguageCode | string | undefined): MenuCopy {
  if (code === 'hi') return HI;
  if (code === 'mr') return MR;
  return EN;
}
