import React, { useState } from 'react';
import type { StoredGame } from '../types';

interface Props {
  games: StoredGame[];
  onOpen: (g: StoredGame) => void;
  onImport: (pgn: string) => string | null; // returns error or null
}

export default function Library({ games, onOpen, onImport }: Props) {
  const [pgn, setPgn] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <div className="section-label">Import PGN</div>
      <div className="import-area">
        <textarea
          placeholder="Paste a PGN game here to review it…"
          value={pgn}
          onChange={(e) => setPgn(e.target.value)}
        />
        <button
          className="btn secondary"
          style={{ marginTop: 6, padding: '6px 12px', fontSize: 13 }}
          onClick={() => {
            const err = onImport(pgn);
            setError(err);
            if (!err) setPgn('');
          }}
        >
          Import &amp; Review
        </button>
        {error && <div style={{ color: '#d64545', fontSize: 12, marginTop: 6 }}>{error}</div>}
      </div>
      <div className="section-label" style={{ marginTop: 14 }}>Your games</div>
      {games.length === 0 && <div className="empty-moves">No games yet — play against a bot!</div>}
      {games.map((g) => (
        <button className="game-item" key={g.id} style={{ marginBottom: 8 }} onClick={() => onOpen(g)}>
          <div className="gtitle">
            {g.white} vs {g.black} — <b>{g.result}</b>
          </div>
          <div className="gmeta">
            {new Date(g.date).toLocaleString()} · {g.reason}
            {g.analysis ? ` · reviewed (W ${g.analysis.accuracy?.white?.toFixed(0) ?? '?'}%)` : ''}
          </div>
        </button>
      ))}
    </div>
  );
}
