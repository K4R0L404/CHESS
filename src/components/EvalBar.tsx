import React from 'react';
import type { EngineScore } from '../engine/api';

export default function EvalBar({ score }: { score: EngineScore | null }) {
  let whitePct = 50;
  if (score) {
    if (score.type === 'mate') whitePct = score.value > 0 ? 100 : 0;
    else whitePct = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * score.value)) - 1);
  }
  return (
    <div className="eval-bar" title={score ? (score.type === 'mate' ? `Mate in ${Math.abs(score.value)}` : `${(score.value / 100).toFixed(1)}`) : ''}>
      <div className="white-part" style={{ height: `${whitePct}%`, width: '100%' }} />
    </div>
  );
}
