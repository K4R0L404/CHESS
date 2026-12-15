export interface EngineScore {
  type: 'cp' | 'mate';
  value: number;
}

export interface AnalysisResult {
  bestMove: string;
  score: EngineScore;
  pv: string[];
  index?: number;
}

export interface BotMoveResult {
  move: string;
  score: EngineScore;
}

declare global {
  interface Window {
    engine: {
      analyze: (fen: string, depth: number) => Promise<AnalysisResult>;
      botMove: (fen: string, elo: number, movetime: number) => Promise<BotMoveResult>;
      review: (fens: string[], depth: number) => Promise<AnalysisResult[]>;
      onReviewProgress: (cb: (p: { index: number; total: number; result: AnalysisResult }) => void) => () => void;
      listPacks: () => Promise<string[]>;
      packFiles: (name: string) => Promise<Record<string, string>>;
      importPack: () => Promise<string | null>;
      importPgnFile: () => Promise<{ name: string; text: string } | null>;
    };
  }
}

export const engineApi = {
  analyze: (fen: string, depth: number) => window.engine.analyze(fen, depth),
  botMove: (fen: string, elo: number, movetime: number) => window.engine.botMove(fen, elo, movetime),
  review: (fens: string[], depth: number) => window.engine.review(fens, depth),
  onReviewProgress: (cb: (p: { index: number; total: number; result: AnalysisResult }) => void) =>
    window.engine.onReviewProgress(cb),
  listPacks: () => window.engine.listPacks(),
  packFiles: (name: string) => window.engine.packFiles(name),
  importPack: () => window.engine.importPack(),
  importPgnFile: () => window.engine.importPgnFile(),
};
