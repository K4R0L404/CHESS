// Small opening book: popular main lines in UCI. A move is "book" if the game
// prefix matches one of these lines within the first BOOK_PLIES half-moves.
const BOOK_LINES: string[][] = [
  ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5'], // Ruy Lopez
  ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4'], // Italian
  ['e2e4', 'e7e5', 'b1c3'], // Vienna
  ['e2e4', 'e7e5', 'f2f4'], // King's Gambit
  ['e2e4', 'c7c5'], // Sicilian
  ['e2e4', 'e7e6'], // French
  ['e2e4', 'c7c6'], // Caro-Kann
  ['e2e4', 'd7d5'], // Scandinavian
  ['e2e4', 'g8f6'], // Alekhine
  ['e2e4', 'd7d6'], // Pirc
  ['e2e4', 'a7a6'], // St. George / Baltic
  ['d2d4', 'd7d5', 'c2c4'], // Queen's Gambit
  ['d2d4', 'd7d5', 'g1f3', 'g8f6', 'c2c4'], // QGD main
  ['d2d4', 'g8f6', 'c2c4', 'e7e6'], // Nimzo-Indian
  ['d2d4', 'g8f6', 'c2c4', 'g7g6'], // King's Indian
  ['d2d4', 'f7f5'], // Dutch
  ['c2c4'], // English
  ['g1f3', 'd7d5', 'c2c4'], // Reti
  ['f2f4'], // Bird
  ['b2b3'], // Larsen
];

const BOOK_PLIES = 10;

export function isBookMove(ucis: string[], ply: number): boolean {
  if (ply >= BOOK_PLIES) return false;
  const prefix = ucis.slice(0, ply + 1).join(' ');
  return BOOK_LINES.some((line) => line.length > ply && line.slice(0, ply + 1).join(' ') === prefix);
}
