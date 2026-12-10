import type { MoveReview } from './review/analysis';

export interface StoredGame {
  id: string;
  date: number;
  white: string;
  black: string;
  result: string;
  reason: string;
  pgn: string;
  sans: string[];
  ucis: string[];
  botName?: string;
  playerColor?: 'w' | 'b';
  analysis?: {
    version: number;
    reviews: MoveReview[];
    evals: number[];
    accuracy: { white: number; black: number };
  };
}

const KEY = 'chess-mastery-games';

export function loadGames(): StoredGame[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as StoredGame[]) : [];
  } catch {
    return [];
  }
}

export function saveGames(games: StoredGame[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(games.slice(0, 100)));
  } catch {
    /* storage full or unavailable */
  }
}
