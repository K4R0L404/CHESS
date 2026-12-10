export interface Bot {
  id: string;
  name: string;
  elo: number;
  emoji: string;
  blurb: string;
}

export const BOTS: Bot[] = [
  { id: 'pawnito', name: 'Pawnito', elo: 400, emoji: '🐣', blurb: 'Just learned how the pieces move' },
  { id: 'rita', name: 'Rookie Rita', elo: 800, emoji: '🌱', blurb: 'Knows the basics, still blunders' },
  { id: 'carl', name: 'Casual Carl', elo: 1100, emoji: '☕', blurb: 'Solid club player, no rush' },
  { id: 'claire', name: 'Club Claire', elo: 1400, emoji: '🏅', blurb: 'Tactical and dependable' },
  { id: 'sam', name: 'Sneaky Sam', elo: 1600, emoji: '🦊', blurb: 'Loves tricks and traps' },
  { id: 'tina', name: 'Tactical Tina', elo: 1800, emoji: '🎯', blurb: 'Spots combinations fast' },
  { id: 'steve', name: 'Sharp Steve', elo: 2000, emoji: '⚔️', blurb: 'Aggressive and precise' },
  { id: 'mira', name: 'Master Mira', elo: 2200, emoji: '🧠', blurb: 'Near-master strength' },
  { id: 'gus', name: 'GM Gus', elo: 2500, emoji: '👑', blurb: 'Crushes. Good luck.' },
];

export interface TimeControl {
  label: string;
  baseSeconds: number; // 0 = unlimited
  incrementSeconds: number;
}

export const TIME_CONTROLS: TimeControl[] = [
  { label: 'Unlimited', baseSeconds: 0, incrementSeconds: 0 },
  { label: 'Bullet 1|0', baseSeconds: 60, incrementSeconds: 0 },
  { label: 'Blitz 3|0', baseSeconds: 180, incrementSeconds: 0 },
  { label: 'Blitz 5|0', baseSeconds: 300, incrementSeconds: 0 },
  { label: 'Rapid 10|0', baseSeconds: 600, incrementSeconds: 0 },
  { label: 'Rapid 15|10', baseSeconds: 900, incrementSeconds: 10 },
];
