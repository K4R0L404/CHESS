import React from 'react';
import type { MoveReview } from '../review/analysis';
import { CLASS_COLOR } from '../review/analysis';

interface Props {
  evals: number[]; // white-perspective cp per position, index 0..n
  reviews: MoveReview[] | null; // per half-move, index 0..n-1
  onSelectPly: (ply: number) => void;
}

const W = 336;
const H = 110;
const PAD = 8;

function clampCp(cp: number): number {
  return Math.max(-10, Math.min(10, cp / 100));
}

export default function EvalGraph({ evals, reviews, onSelectPly }: Props) {
  const n = evals.length - 1; // number of half-moves
  if (n < 0) return null;
  const x = (i: number) => PAD + (n === 0 ? (W - 2 * PAD) / 2 : (i / n) * (W - 2 * PAD));
  const y = (cp: number) => H / 2 - (clampCp(cp) / 10) * (H / 2 - PAD);
  const points = evals.map((cp, i) => `${x(i)},${y(cp)}`).join(' ');
  const midY = H / 2;
  return (
    <div className="eval-graph">
      <svg viewBox={`0 0 ${W} ${H}`}>
        <rect x={0} y={0} width={W} height={midY} fill="#f0f0f0" opacity={0.08} />
        <line x1={0} y1={midY} x2={W} y2={midY} stroke="#555" strokeWidth={1} />
        {n > 0 && <polyline points={points} fill="none" stroke="#81b64c" strokeWidth={2} />}
        {evals.map((cp, i) =>
          i === 0 ? null : (
            <circle
              key={i}
              cx={x(i)}
              cy={y(cp)}
              r={4}
              fill={reviews ? CLASS_COLOR[reviews[i - 1].classification] : '#81b64c'}
              stroke="#262421"
              strokeWidth={1}
              style={{ cursor: 'pointer' }}
              onClick={() => onSelectPly(i)}
            />
          ),
        )}
        <text x={4} y={12} fill="#ccc" fontSize={9}>+10</text>
        <text x={4} y={H - 4} fill="#888" fontSize={9}>-10</text>
      </svg>
    </div>
  );
}
