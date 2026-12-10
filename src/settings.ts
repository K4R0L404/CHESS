export interface AppSettings {
  showLegalMoveDots: boolean;
  showEvalBarInPlay: boolean;
  showEvalBarInReview: boolean;
}

const DEFAULTS: AppSettings = {
  showLegalMoveDots: true,
  showEvalBarInPlay: false,
  showEvalBarInReview: true,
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
