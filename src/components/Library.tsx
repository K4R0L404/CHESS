import React, { useState } from 'react';
import type { StoredGame } from '../types';

interface Props {
  games: StoredGame[]; // local games
  ccGames: StoredGame[];
  customGames: StoredGame[];
  ccLoading: boolean;
  ccError: string | null;
  onOpen: (g: StoredGame) => void;
  onImport: (pgn: string) => string | null; // paste single PGN
  onImportFile: () => void;
  onFetchChessCom: (username: string) => void;
}

function GameList({ games, onOpen, empty }: { games: StoredGame[]; onOpen: (g: StoredGame) => void; empty: string }) {
  if (games.length === 0) return <div className="empty-moves">{empty}</div>;
  return (
    <>
      {games.map((g) => (
        <button className="game-item" key={g.id} style={{ marginBottom: 8 }} onClick={() => onOpen(g)}>
          <div className="gtitle">
            {g.white} vs {g.black} — <b>{g.result}</b>
          </div>
          <div className="gmeta">
            {new Date(g.date).toLocaleDateString()} · {g.reason} · {g.sans.length} moves
            {g.analysis ? ` · W ${g.analysis.accuracy?.white?.toFixed(0) ?? '?'}% / B ${g.analysis.accuracy?.black?.toFixed(0) ?? '?'}%` : ''}
          </div>
        </button>
      ))}
    </>
  );
}

export default function Library({ games, ccGames, customGames, ccLoading, ccError, onOpen, onImport, onImportFile, onFetchChessCom }: Props) {
  const [sub, setSub] = useState<'local' | 'chesscom' | 'custom'>('local');
  const [pgn, setPgn] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [username, setUsername] = useState('');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
      <div className="tabs" style={{ flex: 'none' }}>
        <button className={`tab${sub === 'local' ? ' active' : ''}`} onClick={() => setSub('local')}>Local</button>
        <button className={`tab${sub === 'chesscom' ? ' active' : ''}`} onClick={() => setSub('chesscom')}>Chess.com</button>
        <button className={`tab${sub === 'custom' ? ' active' : ''}`} onClick={() => setSub('custom')}>Custom DB</button>
      </div>

      {sub === 'local' && <GameList games={games} onOpen={onOpen} empty="No games yet — play against a bot!" />}

      {sub === 'chesscom' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="section-label">Analyze any chess.com user — enter the username:</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="pgn-input"
              style={{ flex: 1, height: 34, padding: '0 10px' }}
              placeholder="chess.com username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && username.trim()) onFetchChessCom(username.trim()); }}
            />
            <button className="btn" style={{ padding: '6px 14px' }} disabled={ccLoading || !username.trim()} onClick={() => onFetchChessCom(username.trim())}>
              {ccLoading ? 'Fetching…' : 'Fetch games'}
            </button>
          </div>
          {ccError && <div style={{ color: '#d64545', fontSize: 12 }}>{ccError}</div>}
          <div style={{ color: 'var(--text-dim)', fontSize: 12 }}>Fetches the last 3 months of public games via the chess.com API.</div>
          <GameList games={ccGames} onOpen={onOpen} empty={ccLoading ? 'Loading…' : 'No games fetched yet.'} />
        </div>
      )}

      {sub === 'custom' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="section-label">Import a PGN database file</div>
          <button className="btn secondary" style={{ padding: '8px 12px', fontSize: 13, alignSelf: 'flex-start' }} onClick={onImportFile}>
            Choose .pgn file…
          </button>
          <div className="section-label">…or paste a single PGN</div>
          <div className="import-area">
            <textarea placeholder="Paste a PGN game here to review it…" value={pgn} onChange={(e) => setPgn(e.target.value)} />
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
          <GameList games={customGames} onOpen={onOpen} empty="No custom games imported yet." />
        </div>
      )}
    </div>
  );
}
