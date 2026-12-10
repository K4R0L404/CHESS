import type { AnalysisResult, EngineScore } from '../engine/api';

export type Classification =
  | 'brilliant'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export const CLASS_ORDER: Classification[] = [
  'brilliant',
  'best',
  'excellent',
  'good',
  'inaccuracy',
  'mistake',
  'blunder',
];

export const CLASS_LABEL: Record<Classification, string> = {
  brilliant: 'Brilliant',
  best: 'Best',
  excellent: 'Excellent',
  good: 'Good',
  inaccuracy: 'Inaccuracy',
  mistake: 'Mistake',
  blunder: 'Blunder',
};

export const CLASS_ICON: Record<Classification, string> = {
  brilliant: '◆',
  best: '!',
  excellent: '✔',
  good: '✓',
  inaccuracy: '?!',
  mistake: '?',
  blunder: '??',
};

export const CLASS_COLOR: Record<Classification, string> = {
  brilliant: '#22b8b0',
  best: '#81b64c',
  excellent: '#a3c14a',
  good: '#5b9bd5',
  inaccuracy: '#e6c229',
  mistake: '#e8833a',
  blunder: '#d64545',
};

// White-perspective centipawn value; mate maps to a large signed value.
export function scoreToCp(score: EngineScore | null | undefined): number {
  if (!score) return 0;
  if (score.type === 'mate') {
    return score.value > 0 ? 10000 - Math.min(Math.abs(score.value), 50) * 10 : -(10000 - Math.min(Math.abs(score.value), 50) * 10);
  }
  return Math.max(-10000, Math.min(10000, score.value));
}

// Probability (0..1) that White wins/draws-better, logistic fit (lichess-style).
export function winProbWhite(cpWhite: number): number {
  return 1 / (1 + Math.exp(-0.00368208 * cpWhite));
}

export function classifyMove(
  beforeCp: number,
  afterCp: number,
  mover: 'w' | 'b',
  playedUci: string,
  bestUci: string | null,
  san: string,
): Classification {
  const before = mover === 'w' ? beforeCp : -beforeCp;
  const after = mover === 'w' ? afterCp : -afterCp;
  // Centipawn loss first: in already-lost positions the win-probability curve
  // is flat, so a mate blunder would otherwise look like a small swing.
  const lossCp = before - after;
  if (lossCp >= 500) return 'blunder';
  const wpBefore = winProbWhite(before);
  const wpAfter = winProbWhite(after);
  const loss = wpBefore - wpAfter;

  const isSacrificeOrForcing = /x/.test(san) || /\+/.test(san) || /#/.test(san);
  if (
    bestUci &&
    playedUci !== bestUci &&
    loss <= 0.015 &&
    isSacrificeOrForcing &&
    after >= before - 20 // at most ~0.2 pawns worse for the mover
  ) {
    return 'brilliant';
  }
  if (loss <= 0.01) return 'best';
  if (loss <= 0.03) return 'excellent';
  if (loss <= 0.08) return 'good';
  if (loss <= 0.15) return 'inaccuracy';
  if (loss <= 0.3) return 'mistake';
  return 'blunder';
}

export function moveAccuracy(beforeCp: number, afterCp: number, mover: 'w' | 'b'): number {
  const before = mover === 'w' ? beforeCp : -beforeCp;
  const after = mover === 'w' ? afterCp : -afterCp;
  const wpBefore = winProbWhite(before);
  const wpAfter = winProbWhite(after);
  if (wpAfter >= wpBefore) return 100;
  return Math.max(0, Math.min(100, 100 * (wpAfter / Math.max(wpBefore, 1e-6))));
}

export interface MoveReview {
  classification: Classification;
  accuracy: number;
  evalBefore: number; // white-perspective cp
  evalAfter: number;
  bestMove: string | null;
}

export function buildReview(analyses: AnalysisResult[], sans: string[], ucis: string[]): MoveReview[] {
  const cps = analyses.map((a) => scoreToCp(a.score));
  const out: MoveReview[] = [];
  for (let i = 0; i < sans.length; i++) {
    const mover: 'w' | 'b' = i % 2 === 0 ? 'w' : 'b';
    const beforeCp = cps[i] ?? 0;
    const afterCp = cps[i + 1] ?? beforeCp;
    out.push({
      classification: classifyMove(beforeCp, afterCp, mover, ucis[i], analyses[i]?.bestMove ?? null, sans[i]),
      accuracy: moveAccuracy(beforeCp, afterCp, mover),
      evalBefore: beforeCp,
      evalAfter: afterCp,
      bestMove: analyses[i]?.bestMove ?? null,
    });
  }
  return out;
}

export function playerAccuracy(reviews: MoveReview[], color: 'w' | 'b'): number {
  const mine = reviews.filter((_, i) => (i % 2 === 0 ? 'w' : 'b') === color);
  if (mine.length === 0) return 100;
  return mine.reduce((s, m) => s + m.accuracy, 0) / mine.length;
}

export function countByClass(reviews: MoveReview[], color: 'w' | 'b'): Record<Classification, number> {
  const counts = Object.fromEntries(CLASS_ORDER.map((c) => [c, 0])) as Record<Classification, number>;
  reviews.forEach((m, i) => {
    if ((i % 2 === 0 ? 'w' : 'b') === color) counts[m.classification]++;
  });
  return counts;
}
