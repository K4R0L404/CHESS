import { Chess, type Move } from 'chess.js';
import type { StoredGame } from '../types';

export function splitPgn(text: string): string[] {
  if (typeof text !== 'string') return [];
  const parts = text.split(/^\[Event /m);
  const games: string[] = [];
  for (const p of parts) {
    if (!p.trim()) continue;
    games.push(p.startsWith('[') ? p : '[Event ' + p);
  }
  return games;
}

function parseHeaderDate(d: string | undefined): number | null {
  if (!d) return null;
  const m = d.match(/(\d{4})\.(\d{2})\.(\d{2})/);
  if (!m) return null;
  return Date.UTC(+m[1], +m[2] - 1, +m[3]);
}

export function parsePgnGames(text: string, source = 'pgn'): StoredGame[] {
  const out: StoredGame[] = [];
  for (const g of splitPgn(text)) {
    const c = new Chess();
    try {
      c.loadPgn(g);
    } catch {
      continue;
    }
    const hist = c.history({ verbose: true }) as Move[];
    if (hist.length === 0) continue;
    const headers = ((c as unknown as { header?: () => Record<string, string> }).header?.() ?? {}) as Record<string, string>;
    let result = headers.Result || '*';
    let reason = 'Unfinished';
    if (c.isGameOver()) {
      if (c.isCheckmate()) {
        result = c.turn() === 'w' ? '0-1' : '1-0';
        reason = 'Checkmate';
      } else {
        result = '1/2-1/2';
        reason = 'Draw';
      }
    }
    out.push({
      id: `${source}-${out.length}-${Math.random().toString(36).slice(2, 8)}`,
      date: parseHeaderDate(headers.Date) ?? Date.now(),
      white: headers.White || 'White',
      black: headers.Black || 'Black',
      result,
      reason,
      pgn: c.pgn(),
      sans: hist.map((m) => m.san),
      ucis: hist.map((m) => m.from + m.to + (m.promotion ?? '')),
    });
  }
  return out;
}
