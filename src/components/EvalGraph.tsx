import React, { useState } from 'react';
import type { MoveReview, Classification } from '../review/analysis';

interface Props {
  evals: number[]; // white-perspective cp per position, index 0..n
  reviews: MoveReview[] | null; // per half-move, index 0..n-1
  onSelectPly: (ply: number) => void;
}

const W = 336;
const H = 110;
const GW = 880;
const GH = 340;
const PAD = 8;

const HIGHLIGHT: Classification[] = ['brilliant', 'great', 'blunder', 'miss'];
const ICON_FILE: Partial<Record<Classification, string>> = {
  brilliant: 'Brilliant.png',
  great: 'Great.png',
  blunder: 'Blunder.png',
  miss: 'Miss.png',
  best: 'Best.png',
  excellent: 'Excellent.png',
  good: 'Good.png',
  book: 'Book.png',
  inaccuracy: 'Inaccuracy.png',
  mistake: 'Mistake.png',
};

function clampCp(cp: number): number {
  return Math.max(-10, Math.min(10, cp / 100));
}

export default function EvalGraph({ evals, reviews, onSelectPly }: Props) {
  const [expanded, setExpanded] = useState(false);
  const n = evals.length - 1; // number of half-moves
  if (n < 0) return null;
  const x = (i: number, w: number) => PAD + (n === 0 ? (w - 2 * PAD) / 2 : (i / n) * (w - 2 * PAD));
  const y = (cp: number, h: number) => h / 2 - (clampCp(cp) / 10) * (h / 2 - PAD);
  const points = evals.map((cp, i) => `${x(i, W)},${y(cp, H)}`).join(' ');
  const midY = H / 2;

  const markers = evals
    .map((cp, i) => ({ i, cp, rev: reviews ? reviews[i - 1] : null }))
    .filter((m) => m.i > 0);

  return (
    <div className="eval-graph">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 2 }}>
        <button
          className="btn secondary"
          style={{ padding: '2px 8px', fontSize: 11 }}
          onClick={() => setExpanded((e) => !e)}
          title="Open the graph on a full page"
        >
          {expanded ? '▾ Close' : '▸ Expand'}
        </button>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`}>
        <rect x={0} y={0} width={W} height={midY} fill="#f0f0f0" opacity={0.08} />
        <line x1={0} y1={midY} x2={W} y2={midY} stroke="#555" strokeWidth={1} />
        {n > 0 && <polyline points={points} fill="none" stroke="#81b64c" strokeWidth={2} />}
        {markers.map(({ i, cp, rev }) => {
          const cls = rev?.classification;
          const hot = cls ? HIGHLIGHT.includes(cls) : false;
          if (!hot) return null;
          const size = 16;
          const file = cls ? ICON_FILE[cls] : null;
          return (
            <g key={i} style={{ cursor: 'pointer' }} onClick={() => onSelectPly(i)}>
              {file ? (
                <image href={`icons/${file}`} x={x(i, W) - size / 2} y={y(cp, H) - size / 2} width={size} height={size} />
              ) : (
                <circle cx={x(i, W)} cy={y(cp, H)} r={size / 2} fill="#81b64c" stroke="#262421" strokeWidth={1} />
              )}
            </g>
          );
        })}
        <text x={4} y={12} fill="#ccc" fontSize={9}>+10</text>
        <text x={4} y={H - 4} fill="#888" fontSize={9}>-10</text>
      </svg>
      {expanded && (
        <div className="graph-overlay" onClick={() => setExpanded(false)}>
          <div className="graph-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <b>Evaluation graph</b>
              <button className="btn secondary" style={{ padding: '4px 12px', fontSize: 13 }} onClick={() => setExpanded(false)}>
                ← Back
              </button>
            </div>
            <svg viewBox={`0 0 ${GW} ${GH}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
              <rect x={0} y={0} width={GW} height={GH / 2} fill="#f0f0f0" opacity={0.08} />
              <line x1={0} y1={GH / 2} x2={GW} y2={GH / 2} stroke="#555" strokeWidth={1} />
              {n > 0 && <polyline points={evals.map((cp, i) => `${x(i, GW)},${y(cp, GH)}`).join(' ')} fill="none" stroke="#81b64c" strokeWidth={2.5} />}
              {markers.map(({ i, cp, rev }) => {
                const cls = rev?.classification;
                const hot = cls ? HIGHLIGHT.includes(cls) : false;
                const size = hot ? 26 : 14;
                const file = cls ? ICON_FILE[cls] : null;
                return (
                  <g key={i} style={{ cursor: 'pointer' }} onClick={() => { onSelectPly(i); setExpanded(false); }}>
                    {file ? (
                      <image href={`icons/${file}`} x={x(i, GW) - size / 2} y={y(cp, GH) - size / 2} width={size} height={size} />
                    ) : (
                      <circle cx={x(i, GW)} cy={y(cp, GH)} r={size / 2} fill="#81b64c" stroke="#262421" strokeWidth={1} />
                    )}
                  </g>
                );
              })}
              <text x={6} y={16} fill="#ccc" fontSize={12}>+10</text>
              <text x={6} y={GH - 6} fill="#888" fontSize={12}>-10</text>
            </svg>
            <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 6 }}>
              Click a move icon to jump to it on the board.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
