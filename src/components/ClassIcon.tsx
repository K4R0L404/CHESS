import React, { useState } from 'react';
import type { Classification } from '../review/analysis';
import { CLASS_COLOR, CLASS_ICON } from '../review/analysis';

const FILES: Partial<Record<Classification, string>> = {
  brilliant: 'Brilliant.png',
  great: 'Great.png',
  best: 'Best.png',
  excellent: 'Excellent.png',
  good: 'Good.png',
  book: 'Book.png',
  inaccuracy: 'Inaccuracy.png',
  mistake: 'Mistake.png',
  blunder: 'Blunder.png',
  miss: 'Miss.png',
};

export default function ClassIcon({ classification, size = 14 }: { classification: Classification; size?: number }) {
  const [err, setErr] = useState(false);
  const file = FILES[classification];
  if (file && !err) {
    return (
      <img
        src={`icons/${file}`}
        width={size}
        height={size}
        alt={classification}
        onError={() => setErr(true)}
        style={{ verticalAlign: 'middle', display: 'inline-block' }}
      />
    );
  }
  return (
    <span style={{ color: CLASS_COLOR[classification], fontWeight: 700, fontSize: Math.round(size * 0.9) }}>
      {CLASS_ICON[classification]}
    </span>
  );
}
