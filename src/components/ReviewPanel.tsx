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
  analysisMode: boolean;
  freeMove: boolean;
  onToggleAnalysis: () => void;
  onToggleFreeMove: () => void;
  onResetAnalysis: () => void;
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

export default function ReviewPanel({ game, reviews, evals, progress, onSelectPly, analysisMode, freeMove, onToggleAnalysis, onToggleFreeMove, onResetAnalysis }: Props) {
  return (
    <div className="review-panel">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h3 style={{ margin: 0 }}>Game Review</h3>
        <span style={{ display: 'flex', gap: 6 }}>
          {analysisMode && (
            <>
              <button className="btn secondary" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onResetAnalysis} title="Back to the reviewed position">
                ↺ Reset
              </button>
              <span className="free-row" title={freeMove ? 'Free move ON: pieces can be moved anywhere, even illegally' : 'Legal mode: only the side to move can move (alternating w/b)'}>
                <span className="free-text">{freeMove ? 'Free moves' : 'Legal moves'}</span>
                <button
                  className={`switch${freeMove ? ' on' : ''}`}
                  role="switch"
                  aria-checked={freeMove}
                  onClick={onToggleFreeMove}
                >
                  <span className="knob" />
                </button>
              </span>
            </>
          )}
          <button
            className={`btn ${analysisMode ? '' : 'secondary'}`}
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={onToggleAnalysis}
            title="Free analysis: move pieces freely, engine arrow shows the best move"
          >
            🔬 Analysis
          </button>
        </span>
      </div>
      {analysisMode && (
        <div style={{ fontSize: 12, color: 'var(--text-dim)', background: 'var(--panel-2)', borderRadius: 6, padding: '6px 8px' }}>
          Analysis mode: drag pieces to explore. The green arrow is Stockfish's best move for the side to move.
          {' '}→ steps forward through your analysis moves (press twice at the end to exit), ← steps back (exits at the start).
        </div>
      )}
      {progress && (!reviews || progress.done < progress.total) && (
        <div className="review-progress">
          Analyzing positions with Stockfish… {progress.done}/{progress.total}
          <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
            Taking a while? You can lower the engine depth in Settings — this reduces evaluation accuracy.
          </div>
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
