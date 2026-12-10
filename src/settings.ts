export interface AppSettings {
  showLegalMoveDots: boolean;
  showEvalBarInPlay: boolean;
  showEvalBarInReview: boolean;
  analysisDepth: number;
  boardTheme: string;
  pieceSet: string;
  customLight: string;
  customDark: string;
}

export const ANALYSIS_DEPTHS = [14, 16, 18, 19, 20];

const DEFAULTS: AppSettings = {
  showLegalMoveDots: true,
  showEvalBarInPlay: false,
  showEvalBarInReview: true,
  analysisDepth: 16,
  boardTheme: 'green',
  pieceSet: 'cburnett',
  customLight: '#ebecd0',
  customDark: '#739552',
};

const KEY = 'chess-mastery-settings';

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    /* ignore */
  }
  return { ...DEFAULTS };
}

export function saveSettings(s: AppSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}
