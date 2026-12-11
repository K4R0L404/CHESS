import React from 'react';
import type { MoveReview, Classification } from '../review/analysis';
import { CLASS_COLOR, CLASS_LABEL, CLASS_ORDER, countByClass, playerAccuracy } from '../review/analysis';
import ClassIcon from './ClassIcon';
import EvalGraph from './EvalGraph';
import type { StoredGame } from '../types';

interface Props {
  game: StoredGame;
  reviews: MoveReview[] | null;
  evals: number[];
  progress: { done: number; total: number } | null;
  onSelectPly: (ply: number) => void;
}

function PlayerCard({ name, color, reviews }: { name: string; color: 'w' | 'b'; reviews: MoveReview[] }) {
  const acc = playerAccuracy(reviews, color);
  const counts = countByClass(reviews, color);
  return (
    <div className="player-card">
      <div className="top">
        <span className="pname">{name}</span>
        <span className="acc">{acc.toFixed(1)}%</span>
      </div>
      <div className="class-counts">
        {CLASS_ORDER.map((c: Classification) =>
          counts[c] > 0 ? (
            <span key={c}>
              <b style={{ color: CLASS_COLOR[c] }}><ClassIcon classification={c} size={14} /></b> {counts[c]} {CLASS_LABEL[c]}
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}

export default function ReviewPanel({ game, reviews, evals, progress, onSelectPly }: Props) {
  return (
    <div className="review-panel">
      <h3>Game Review</h3>
      {progress && (!reviews || progress.done < progress.total) && (
        <div className="review-progress">
          Analyzing positions with Stockfish… {progress.done}/{progress.total}
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} />
          </div>
        </div>
      )}
      {reviews && (
        <>
          <div className="player-cards">
            <PlayerCard name={game.white} color="w" reviews={reviews} />
            <PlayerCard name={game.black} color="b" reviews={reviews} />
          </div>
          <h3 style={{ marginTop: 10 }}>Evaluation</h3>
          <EvalGraph evals={evals} reviews={reviews} onSelectPly={onSelectPly} />
        </>
      )}
    </div>
  );
}
