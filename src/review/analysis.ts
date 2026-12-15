import type { AnalysisResult, EngineScore } from '../engine/api';
import { isBookMove } from './book';

export type Classification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder'
  | 'miss';

export const CLASS_ORDER: Classification[] = [
  'brilliant',
  'great',
  'best',
  'excellent',
  'good',
  'book',
  'inaccuracy',
  'mistake',
  'blunder',
  'miss',
];

export const CLASS_LABEL: Record<Classification, string> = {
  brilliant: 'Brilliant',
  great: 'Great',
  best: 'Best',
  excellent: 'Excellent',
  good: 'Good',
  book: 'Book',
  inaccuracy: 'Inaccuracy',
  mistake: 'Mistake',
  blunder: 'Blunder',
  miss: 'Miss',
};

export const CLASS_ICON: Record<Classification, string> = {
  brilliant: '◆',
  great: '!',
  best: '!',
  excellent: '✔',
  good: '✓',
  book: '📖',
  inaccuracy: '?!',
  mistake: '?',
  blunder: '??',
  miss: '⊘',
};

export const CLASS_COLOR: Record<Classification, string> = {
  brilliant: '#22b8b0',
  great: '#81b64c',
  best: '#81b64c',
  excellent: '#a3c14a',
  good: '#5b9bd5',
  book: '#b0aca6',
  inaccuracy: '#e6c229',
  mistake: '#e8833a',
  blunder: '#d64545',
  miss: '#b06fd6',
};

// White-perspective centipawn value; mate maps to a large signed value.
export function scoreToCp(score: EngineScore | null | undefined): number {
  if (!score) return 0;
  if (score.type === 'mate') {
    return score.value > 0 ? 10000 - Math.min(Math.abs(score.value), 50) * 10 : -(10000 - Math.min(Math.abs(score.value), 50) * 10);
  }
  return Math.max(-10000, Math.min(10000, score.value));
}

// Probability (0..1) that White is better, logistic fit (lichess-style).
export function winProbWhite(cpWhite: number): number {
  return 1 / (1 + Math.exp(-0.00368208 * cpWhite));
}

export interface ClassifyContext {
  beforeCp: number; // white-perspective cp before the move
  afterCp: number; // white-perspective cp after the move
  mover: 'w' | 'b';
  playedUci: string;
  bestUci: string | null;
  san: string;
  ply: number; // 0-based half-move index
  ucis: string[]; // full game uci list
  prevClass: Classification | null; // classification of the opponent's previous move
}

export function classifyMove(ctx: ClassifyContext): Classification {
  const { beforeCp, afterCp, mover, playedUci, bestUci, san, ply, ucis, prevClass } = ctx;
  const before = mover === 'w' ? beforeCp : -beforeCp;
  const after = mover === 'w' ? afterCp : -afterCp;
  const lossCp = before - after;

  // Book: established opening theory.
  if (isBookMove(ucis, ply)) return 'book';

  // Blunder floor: losing >= ~5 pawns or getting mated is always a blunder,
  // even in already-lost positions where win-probability is flat.
  if (lossCp >= 500) return 'blunder';

  const isForcingOrCapture = /x/.test(san) || /\+/.test(san) || /#/.test(san);

  // Brilliant: a forcing sacrifice that is not the engine pick but holds up,
  // and not in an already completely winning position.
  if (bestUci && playedUci !== bestUci && lossCp <= 30 && isForcingOrCapture && after >= before - 30 && before < 250) {
    return 'brilliant';
  }

  // Miss: opponent just made a real error and this move fails to punish it
  // (costs >= ~0.5 pawns vs the best move, but is not a blunder itself).
  if (prevClass && ['inaccuracy', 'mistake', 'blunder'].includes(prevClass) && lossCp >= 50 && lossCp < 500) {
    return 'miss';
  }

  // Great: near-best move that was critical because the mover was already clearly worse.
  if (bestUci && playedUci !== bestUci && lossCp <= 50 && before <= -100) {
    return 'great';
  }

  // chess.com's documented centipawn-loss bands (Best 0, Excellent <50cp,
  // Good <100cp, Inaccuracy 100-300cp, Mistake 300-500cp, Blunder >500cp).
  // Raw cp loss avoids the flat-win% problem in lost/won positions.
  if (playedUci === bestUci || lossCp <= 10) return 'best';
  if (lossCp <= 50) return 'excellent';
  if (lossCp <= 100) return 'good';
  if (lossCp <= 300) return 'inaccuracy';
  if (lossCp <= 500) return 'mistake';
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
  let prevClass: Classification | null = null;
  for (let i = 0; i < sans.length; i++) {
    const mover: 'w' | 'b' = i % 2 === 0 ? 'w' : 'b';
    const beforeCp = cps[i] ?? 0;
    const afterCp = cps[i + 1] ?? beforeCp;
    const classification = classifyMove({
      beforeCp,
      afterCp,
      mover,
      playedUci: ucis[i],
      bestUci: analyses[i]?.bestMove ?? null,
      san: sans[i],
      ply: i,
      ucis,
      prevClass,
    });
    out.push({
      classification,
      accuracy: moveAccuracy(beforeCp, afterCp, mover),
      evalBefore: beforeCp,
      evalAfter: afterCp,
      bestMove: analyses[i]?.bestMove ?? null,
    });
    prevClass = classification;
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
