import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Move } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { BOTS, TIME_CONTROLS, type Bot, type TimeControl } from './bots/bots';
import { engineApi } from './engine/api';
import {
  buildReview,
  playerAccuracy,
  scoreToCp,
  CLASS_COLOR,
  CLASS_LABEL,
  type MoveReview,
} from './review/analysis';
import ClassIcon from './components/ClassIcon';
import { parsePgnGames } from './lib/pgn';
import type { StoredGame } from './types';
import { loadGames, saveGames } from './types';
import { loadSettings, saveSettings, type AppSettings } from './settings';
import { BOARD_THEMES } from './themes';
import { makePackPieces, makeUnicodePieces, type PieceRenderers } from './pieces';
import SettingsModal from './components/SettingsModal';
import EvalBar from './components/EvalBar';
import MoveList from './components/MoveList';
import PlaySetup from './components/PlaySetup';
import ReviewPanel from './components/ReviewPanel';
import Library from './components/Library';

type Tab = 'play' | 'review' | 'library';

const ANALYSIS_VERSION = 5;

const uciToMove = (u: string) => ({
  from: u.slice(0, 2),
  to: u.slice(2, 4),
  promotion: u.length > 4 ? u[4] : 'q',
});

const moveUci = (m: Move) => m.from + m.to + (m.promotion ?? '');

function fmtClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export default function App() {
  const chessRef = useRef<Chess>(new Chess());
  const gameIdRef = useRef(0);
  const savedRef = useRef(false);
  const activeGameRef = useRef(false);
  const lastGameIdRef = useRef<string | null>(null);
  const playerColorRef = useRef<'w' | 'b'>('w');

  const [tab, setTab] = useState<Tab>('play');
  const [fens, setFens] = useState<string[]>([new Chess().fen()]);
  const [sans, setSans] = useState<string[]>([]);
  const [ucis, setUcis] = useState<string[]>([]);
  const [turn, setTurn] = useState<'w' | 'b'>('w');
  const [activeGame, setActiveGame] = useState(false);
  const [gameOver, setGameOver] = useState<{ result: string; reason: string } | null>(null);
  const [bot, setBot] = useState<Bot>(BOTS[3]);
  const [colorChoice, setColorChoice] = useState<'w' | 'b' | 'random'>('w');
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [tc, setTc] = useState<TimeControl>(TIME_CONTROLS[3]);
  const [clocks, setClocks] = useState<{ w: number; b: number }>({ w: 300000, b: 300000 });
  const [liveEval, setLiveEval] = useState<{ type: 'cp' | 'mate'; value: number } | null>(null);
  const [viewPly, setViewPly] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [botThinking, setBotThinking] = useState(false);

  const [reviewGame, setReviewGame] = useState<StoredGame | null>(null);
  const [reviewFens, setReviewFens] = useState<string[]>([]);
  const [analysisMode, setAnalysisMode] = useState(false);
  const [analysisHistory, setAnalysisHistory] = useState<string[]>([]);
  const [analysisIndex, setAnalysisIndex] = useState(0);
  const [freeMove, setFreeMove] = useState(false);
  const [analysisArrow, setAnalysisArrow] = useState<{ startSquare: string; endSquare: string; color: string } | null>(null);
  const lastRightTapRef = useRef(0);
  const [reviewData, setReviewData] = useState<MoveReview[] | null>(null);
  const [reviewEvals, setReviewEvals] = useState<number[]>([]);
  const [reviewProgress, setReviewProgress] = useState<{ done: number; total: number } | null>(null);

  const [games, setGames] = useState<StoredGame[]>(() => loadGames());
  const [ccGames, setCcGames] = useState<StoredGame[]>([]);
  const [customGames, setCustomGames] = useState<StoredGame[]>([]);
  const [ccLoading, setCcLoading] = useState(false);
  const [ccError, setCcError] = useState<string | null>(null);

  const fetchChessCom = useCallback(async (username: string) => {
    setCcLoading(true);
    setCcError(null);
    try {
      const r = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(username.trim().toLowerCase())}/games/archives`);
      if (!r.ok) throw new Error(r.status === 404 ? 'User not found' : `HTTP ${r.status}`);
      const body: unknown = await r.json();
      const archives = Array.isArray(body) ? body : (body as { archives?: unknown })?.archives;
      if (!Array.isArray(archives)) {
        throw new Error('Unexpected API response: ' + JSON.stringify(body)?.slice(0, 120));
      }
      const fetched: StoredGame[] = [];
      for (const url of (archives as string[]).slice(-3)) {
        try {
          const res = await fetch(url);
          const ct = res.headers.get('content-type') || '';
          if (ct.includes('json')) {
            const data: unknown = await res.json();
            const list = Array.isArray(data) ? data : (data as { games?: unknown[] })?.games;
            if (Array.isArray(list)) {
              for (const g of list) {
                const pgn = (g as { pgn?: string })?.pgn;
                if (pgn) fetched.push(...parsePgnGames(pgn, 'chess.com'));
              }
            }
          } else {
            const t = await res.text();
            if (typeof t === 'string') fetched.push(...parsePgnGames(t, 'chess.com'));
          }
        } catch {
          /* skip a bad archive */
        }
      }
      fetched.sort((a, b) => b.date - a.date);
      setCcGames(fetched.slice(0, 200));
    } catch (e) {
      setCcError(e instanceof Error ? e.message : 'Fetch failed');
    } finally {
      setCcLoading(false);
    }
  }, []);

  const importPgnFile = useCallback(async () => {
    const res = await engineApi.importPgnFile();
    if (!res) return;
    const parsed = parsePgnGames(res.text, res.name);
    if (parsed.length === 0) return;
    setCustomGames((prev) => [...parsed, ...prev].slice(0, 300));
  }, []);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [packs, setPacks] = useState<string[]>([]);
  const [packFiles, setPackFiles] = useState<Record<string, string>>({});

  useEffect(() => {
    engineApi.listPacks().then(setPacks).catch(() => {});
  }, []);

  useEffect(() => {
    if (settings.pieceSet && settings.pieceSet !== 'cburnett' && settings.pieceSet !== 'unicode') {
      engineApi.packFiles(settings.pieceSet).then(setPackFiles).catch(() => setPackFiles({}));
    }
  }, [settings.pieceSet]);

  const boardTheme =
    settings.boardTheme === 'custom'
      ? { id: 'custom', name: 'Custom', light: settings.customLight, dark: settings.customDark }
      : BOARD_THEMES.find((t) => t.id === settings.boardTheme) ?? BOARD_THEMES[0];

  const piecesOption = useMemo<PieceRenderers | undefined>(() => {
    if (settings.pieceSet === 'unicode') return makeUnicodePieces();
    if (settings.pieceSet !== 'cburnett' && Object.keys(packFiles).length > 0) return makePackPieces(packFiles);
    return undefined;
  }, [settings.pieceSet, packFiles]);

  const updateSettings = useCallback((s: AppSettings) => {
    setSettings(s);
    saveSettings(s);
  }, []);

  const importPack = useCallback(async () => {
    const name = await engineApi.importPack();
    if (name) {
      const p = await engineApi.listPacks();
      setPacks(p);
      updateSettings({ ...settings, pieceSet: name });
    }
  }, [settings, updateSettings]);


  const inReview = reviewGame !== null;
  const posFen =
    inReview && analysisMode
      ? analysisHistory[Math.min(analysisIndex, analysisHistory.length - 1)]
      : inReview
        ? reviewFens[Math.min(viewPly, reviewFens.length - 1)]
        : fens[Math.min(viewPly, fens.length - 1)];
  const viewChess = useMemo(() => {
    try {
      return new Chess(posFen);
    } catch {
      return new Chess();
    }
  }, [posFen]);

  const orientation = inReview ? (flipped ? 'black' : 'white') : flipped ? (playerColor === 'w' ? 'black' : 'white') : playerColor === 'w' ? 'white' : 'black';

  // ---------- game flow ----------

  const requestLiveEval = useCallback((fen: string) => {
    engineApi.analyze(fen, 10).then((r) => setLiveEval(r.score)).catch(() => {});
  }, []);

  const endGame = useCallback((result: string, reason: string) => {
    setGameOver({ result, reason });
    setActiveGame(false);
    setBotThinking(false);
    if (!savedRef.current) {
      savedRef.current = true;
      const c = chessRef.current;
      const hist = c.history({ verbose: true }) as Move[];
      const g: StoredGame = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: Date.now(),
        white: playerColor === 'w' ? 'You' : bot.name,
        black: playerColor === 'w' ? bot.name : 'You',
        result,
        reason,
        pgn: c.pgn(),
        sans: hist.map((m) => m.san),
        ucis: hist.map(moveUci),
        botName: bot.name,
        playerColor,
      };
      setGames((prev) => {
        const ng = [g, ...prev];
        saveGames(ng);
        return ng;
      });
      lastGameIdRef.current = g.id;
    }
  }, [bot, playerColor]);

  const checkGameEnd = useCallback(() => {
    const c = chessRef.current;
    if (!c.isGameOver()) return false;
    let result = '1/2-1/2';
    let reason = 'Draw';
    if (c.isCheckmate()) {
      result = c.turn() === 'w' ? '0-1' : '1-0';
      reason = 'Checkmate';
    } else if (c.isStalemate()) reason = 'Stalemate';
    else if (c.isThreefoldRepetition()) reason = 'Draw by threefold repetition';
    else if (c.isInsufficientMaterial()) reason = 'Draw — insufficient material';
    endGame(result, reason);
    return true;
  }, [endGame]);

  const applyMove = useCallback((m: Move) => {
    const c = chessRef.current;
    setSans((s) => [...s, m.san]);
    setUcis((u) => [...u, moveUci(m)]);
    setFens((f) => [...f, c.fen()]);
    setViewPly((p) => p + 1);
    setTurn(c.turn());
    setSelectedSquare(null);
    if (tc.baseSeconds > 0) {
      const mover = m.color;
      setClocks((prev) => ({ ...prev, [mover]: prev[mover] + tc.incrementSeconds * 1000 }));
    }
    requestLiveEval(c.fen());
    if (!checkGameEnd() && c.turn() !== playerColorRef.current && activeGameRef.current) {
      const id = gameIdRef.current;
      setBotThinking(true);
      const movetime = Math.max(250, Math.min(900, 1600 - bot.elo / 3));
      engineApi
        .botMove(c.fen(), bot.elo, Math.round(movetime))
        .then((r) => {
          if (gameIdRef.current !== id) return;
          try {
            const bm = chessRef.current.move(uciToMove(r.move) as any);
            setBotThinking(false);
            applyMove(bm);
          } catch {
            setBotThinking(false);
          }
        })
        .catch(() => setBotThinking(false));
    }
  }, [bot, tc, requestLiveEval, checkGameEnd]);

  activeGameRef.current = activeGame;

  const canMoveNow = useCallback(() => {
    return (
      activeGame &&
      !gameOver &&
      !inReview &&
      !botThinking &&
      viewPly === sans.length &&
      chessRef.current.turn() === playerColorRef.current
    );
  }, [activeGame, gameOver, inReview, botThinking, viewPly, sans.length]);

  const refreshAnalysisArrow = useCallback((g: Chess) => {
    engineApi
      .analyze(g.fen(), 14)
      .then((r) => {
        if (r.bestMove && r.bestMove !== '(none)') {
          setAnalysisArrow({ startSquare: r.bestMove.slice(0, 2), endSquare: r.bestMove.slice(2, 4), color: 'rgba(129, 182, 76, 0.95)' });
        } else {
          setAnalysisArrow(null);
        }
      })
      .catch(() => {});
  }, []);

  const currentAnalysisFen = useCallback(() => {
    return analysisHistory[Math.min(analysisIndex, analysisHistory.length - 1)] ?? null;
  }, [analysisHistory, analysisIndex]);

  const applyAnalysisMove = useCallback(
    (from: string, to: string): boolean => {
      const fen = currentAnalysisFen();
      if (!fen) return false;
      const g = new Chess(fen);
      if (freeMove) {
        const piece = g.get(from as never);
        if (!piece) return false;
        g.remove(from as never);
        let type = piece.type;
        if (piece.type === 'p' && (to[1] === '8' || to[1] === '1')) type = 'q';
        g.put({ type, color: piece.color } as never, to as never);
        // alternate the side to move so the engine suggests one move per side
        const parts = g.fen().split(' ');
        parts[1] = parts[1] === 'w' ? 'b' : 'w';
        g.load(parts.join(' '));
      } else {
        // legal mode: chess.js enforces the side to move (alternates w/b automatically)
        try {
          const m = g.move({ from, to, promotion: 'q' } as never);
          if (!m) return false;
        } catch {
          return false;
        }
      }
      const nextFen = g.fen();
      setAnalysisHistory((h) => [...h.slice(0, analysisIndex + 1), nextFen]);
      setAnalysisIndex((i) => i + 1);
      setSelectedSquare(null);
      refreshAnalysisArrow(new Chess(nextFen));
      return true;
    },
    [currentAnalysisFen, freeMove, analysisIndex, refreshAnalysisArrow],
  );

  const toggleAnalysis = useCallback(() => {
    if (!inReview) return;
    if (analysisMode) {
      setAnalysisMode(false);
      setAnalysisHistory([]);
      setAnalysisIndex(0);
      setAnalysisArrow(null);
      return;
    }
    const fen = reviewFens[Math.min(viewPly, reviewFens.length - 1)] ?? reviewFens[0];
    setAnalysisHistory([fen]);
    setAnalysisIndex(0);
    setAnalysisMode(true);
    refreshAnalysisArrow(new Chess(fen));
  }, [analysisMode, inReview, reviewFens, viewPly, refreshAnalysisArrow]);

  const resetAnalysis = useCallback(() => {
    if (!inReview) return;
    const fen = reviewFens[Math.min(viewPly, reviewFens.length - 1)] ?? reviewFens[0];
    setAnalysisHistory([fen]);
    setAnalysisIndex(0);
    refreshAnalysisArrow(new Chess(fen));
  }, [inReview, reviewFens, viewPly, refreshAnalysisArrow]);

  const tryMove = useCallback((from: string, to: string): boolean => {
    if (!canMoveNow()) return false;
    try {
      const m = chessRef.current.move({ from, to, promotion: 'q' } as any);
      if (!m) return false;
      applyMove(m);
      return true;
    } catch {
      return false;
    }
  }, [canMoveNow, applyMove]);

  const startGame = useCallback(() => {
    const color: 'w' | 'b' = colorChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : colorChoice;
    gameIdRef.current += 1;
    savedRef.current = false;
    lastGameIdRef.current = null;
    const c = new Chess();
    chessRef.current = c;
    setFens([c.fen()]);
    setSans([]);
    setUcis([]);
    setTurn('w');
    setGameOver(null);
    setActiveGame(true);
    setViewPly(0);
    setSelectedSquare(null);
    setBotThinking(false);
    setReviewGame(null);
    setReviewData(null);
    setReviewEvals([]);
    setReviewProgress(null);
    playerColorRef.current = color;
    setPlayerColor(color);
    const base = tc.baseSeconds * 1000;
    setClocks({ w: base, b: base });
    setTab('play');
    requestLiveEval(c.fen());
    if (color === 'b') {
      const id = gameIdRef.current;
      setBotThinking(true);
      engineApi
        .botMove(c.fen(), bot.elo, 600)
        .then((r) => {
          if (gameIdRef.current !== id) return;
          try {
            const bm = chessRef.current.move(uciToMove(r.move) as any);
            setBotThinking(false);
            applyMove(bm);
          } catch {
            setBotThinking(false);
          }
        })
        .catch(() => setBotThinking(false));
    }
  }, [colorChoice, tc, bot, requestLiveEval, applyMove]);

  // keyboard navigation: left/right arrows step through moves
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') return;
      const maxPly = inReview ? reviewGame?.sans.length ?? 0 : sans.length;
      if (inReview && analysisMode) {
        if (e.key === 'ArrowRight') {
          if (analysisIndex < analysisHistory.length - 1) {
            setAnalysisIndex((i) => i + 1);
            refreshAnalysisArrow(new Chess(analysisHistory[analysisIndex + 1]));
            lastRightTapRef.current = 0;
          } else {
            // at the last analysis move: first press does nothing, second press exits analysis
            const now = Date.now();
            if (now - lastRightTapRef.current < 1500) {
              setAnalysisMode(false);
              setAnalysisHistory([]);
              setAnalysisIndex(0);
              setAnalysisArrow(null);
              lastRightTapRef.current = 0;
            } else {
              lastRightTapRef.current = now;
            }
          }
        } else if (e.key === 'ArrowLeft') {
          if (analysisIndex > 0) {
            setAnalysisIndex((i) => i - 1);
            refreshAnalysisArrow(new Chess(analysisHistory[analysisIndex - 1]));
          } else {
            // before the first analysis move: close analysis mode
            setAnalysisMode(false);
            setAnalysisHistory([]);
            setAnalysisIndex(0);
            setAnalysisArrow(null);
          }
        }
        return;
      }
      if (e.key === 'ArrowLeft') setViewPly((p) => Math.max(0, p - 1));
      else if (e.key === 'ArrowRight') setViewPly((p) => Math.min(maxPly, p + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inReview, analysisMode, analysisHistory, analysisIndex, reviewGame, sans.length, refreshAnalysisArrow]);

  // clock ticking
  useEffect(() => {
    if (!activeGame || gameOver || tc.baseSeconds === 0) return;
    const iv = setInterval(() => {
      const t = chessRef.current.turn();
      setClocks((prev) => ({ ...prev, [t]: Math.max(0, prev[t] - 100) }));
    }, 100);
    return () => clearInterval(iv);
  }, [activeGame, gameOver, turn, tc]);

  // flag fall
  useEffect(() => {
    if (!activeGame || gameOver || tc.baseSeconds === 0) return;
    const t = turn;
    if (clocks[t] <= 0) {
      endGame(t === 'w' ? '0-1' : '1-0', 'Time out');
    }
  }, [clocks, turn, activeGame, gameOver, tc, endGame]);

  // ---------- review ----------

  const openReview = useCallback(async (g: StoredGame) => {
    const c = new Chess();
    const rf: string[] = [c.fen()];
    for (const san of g.sans) {
      try {
        c.move(san);
        rf.push(c.fen());
      } catch {
        break;
      }
    }
    setReviewGame(g);
    setReviewFens(rf);
    setViewPly(g.sans.length);
    setAnalysisMode(false);
    setAnalysisHistory([]);
    setAnalysisIndex(0);
    setAnalysisArrow(null);
    setTab('review');
    if (g.analysis && g.analysis.version === ANALYSIS_VERSION) {
      setReviewData(g.analysis.reviews);
      setReviewEvals(g.analysis.evals);
      setReviewProgress(null);
      return;
    }
    setReviewData(null);
    setReviewEvals([]);
    setReviewProgress({ done: 0, total: rf.length });
    const off = engineApi.onReviewProgress((p) => setReviewProgress({ done: p.index + 1, total: p.total }));
    try {
      const results = await engineApi.review(rf, settings.analysisDepth);
      off();
      const reviews = buildReview(results, g.sans, g.ucis);
      const evals = results.map((r) => scoreToCp(r.score));
      setReviewData(reviews);
      setReviewEvals(evals);
      setReviewProgress(null);
      const accuracy = { white: playerAccuracy(reviews, 'w'), black: playerAccuracy(reviews, 'b') };
      setGames((prev) => {
        const ng = prev.map((x) => (x.id === g.id ? { ...x, analysis: { version: ANALYSIS_VERSION, reviews, evals, accuracy } } : x));
        saveGames(ng);
        return ng;
      });
    } catch {
      off();
      setReviewProgress(null);
    }
  }, [settings.analysisDepth]);

  const importPgn = useCallback((pgn: string): string | null => {
    if (!pgn.trim()) return 'Paste a PGN first.';
    const c = new Chess();
    try {
      c.loadPgn(pgn);
    } catch {
      return 'Could not parse that PGN.';
    }
    const hist = c.history({ verbose: true }) as Move[];
    if (hist.length === 0) return 'That PGN has no moves.';
    let result = '*';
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
    const headers = (c as any).header ? (c as any).header() : {};
    const g: StoredGame = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: Date.now(),
      white: headers.White || 'White',
      black: headers.Black || 'Black',
      result,
      reason,
      pgn: c.pgn(),
      sans: hist.map((m) => m.san),
      ucis: hist.map(moveUci),
    };
    setGames((prev) => {
      const ng = [g, ...prev];
      saveGames(ng);
      return ng;
    });
    openReview(g);
    return null;
  }, [openReview]);

  // ---------- board rendering ----------

  const lastUci = viewPly > 0 ? (inReview ? reviewGame?.ucis[viewPly - 1] : ucis[viewPly - 1]) : null;
  const squareStyles: Record<string, React.CSSProperties> = {};
  if (lastUci) {
    squareStyles[lastUci.slice(0, 2)] = { backgroundColor: 'rgba(255, 213, 79, 0.5)' };
    squareStyles[lastUci.slice(2, 4)] = { backgroundColor: 'rgba(255, 213, 79, 0.5)' };
  }
  if (viewChess.inCheck()) {
    const b = viewChess.board();
    for (const row of b) {
      for (const sq of row) {
        if (sq && sq.type === 'k' && sq.color === viewChess.turn()) {
          squareStyles[sq.square] = {
            background: 'radial-gradient(circle, rgba(255,60,60,0.85) 20%, rgba(255,60,60,0.25) 70%, transparent 100%)',
          };
        }
      }
    }
  }

  if (selectedSquare && canMoveNow()) {
    squareStyles[selectedSquare] = { backgroundColor: 'rgba(255, 235, 59, 0.55)' };
  }

  if (settings.showLegalMoveDots && selectedSquare && canMoveNow()) {
    const legal = chessRef.current.moves({ square: selectedSquare as any, verbose: true }) as Move[];
    for (const mv of legal) {
      const isCapture = !!mv.captured || mv.flags.includes('c') || mv.flags.includes('e');
      squareStyles[mv.to] = isCapture
        ? { background: 'radial-gradient(circle, transparent 54%, rgba(20,20,20,0.3) 58%, rgba(20,20,20,0.3) 66%, transparent 70%)' }
        : { background: 'radial-gradient(circle, rgba(20,20,20,0.22) 21%, transparent 25%)' };
    }
  }

  const arrows: { startSquare: string; endSquare: string; color: string }[] = [];
  if (inReview && analysisMode && analysisArrow) {
    arrows.push(analysisArrow);
  } else if (inReview && reviewData && viewPly > 0) {
    const rev = reviewData[viewPly - 1];
    const played = reviewGame?.ucis[viewPly - 1];
    if (rev && rev.bestMove && rev.bestMove !== played) {
      arrows.push({ startSquare: rev.bestMove.slice(0, 2), endSquare: rev.bestMove.slice(2, 4), color: 'rgba(129, 182, 76, 0.9)' });
    }
  }

  const evalBarScore = inReview
    ? reviewEvals.length > 0
      ? { type: 'cp' as const, value: reviewEvals[Math.min(viewPly, reviewEvals.length - 1)] }
      : null
    : liveEval;

  const showEvalBar = inReview ? settings.showEvalBarInReview : settings.showEvalBarInPlay;

  const displaySans = inReview ? reviewGame?.sans ?? [] : sans;
  const displayReviews = inReview ? reviewData : null;

  const selRev = inReview && reviewData && viewPly > 0 ? reviewData[viewPly - 1] : null;
  let selBestSan: string | null = null;
  if (selRev?.bestMove && inReview && reviewFens[viewPly - 1]) {
    try {
      const c = new Chess(reviewFens[viewPly - 1]);
      selBestSan = c.move(uciToMove(selRev.bestMove) as any).san;
    } catch {
      selBestSan = null;
    }
  }

  const topColor: 'w' | 'b' = orientation === 'white' ? 'b' : 'w';
  const bottomColor: 'w' | 'b' = orientation === 'white' ? 'w' : 'b';
  const nameFor = (c: 'w' | 'b') =>
    inReview ? (c === 'w' ? reviewGame?.white : reviewGame?.black) : c === playerColor ? 'You' : bot.name;
  const emojiFor = (c: 'w' | 'b') =>
    inReview ? (c === 'w' ? '♙' : '♟') : c === playerColor ? '🧑' : bot.emoji;
  const eloFor = (c: 'w' | 'b') => (!inReview && c !== playerColor ? `${bot.elo} Elo` : '');
  const topName = nameFor(topColor);
  const bottomName = nameFor(bottomColor);
  const topElo = eloFor(topColor);
  const topEmoji = emojiFor(topColor);
  const bottomEmoji = emojiFor(bottomColor);
  const topClock = topColor === 'w' ? clocks.w : clocks.b;
  const bottomClock = bottomColor === 'w' ? clocks.w : clocks.b;
  const topActive = activeGame && !gameOver && turn === topColor;

  return (
    <div>
      <div className="header">
        <div className="logo">
          <span className="knight">♞</span>
          Chess Mastery
        </div>
        <div className="spacer" />
        <button className="btn ghost icon-btn" title="Settings" onClick={() => setSettingsOpen(true)}>⚙</button>
        {inReview && (
          <button className="btn ghost" onClick={() => setReviewGame(null)}>
            Exit Review
          </button>
        )}
        <button className="btn secondary" onClick={() => setFlipped((f) => !f)}>
          Flip Board
        </button>
        <button className="btn" onClick={() => { setActiveGame(false); setGameOver(null); setReviewGame(null); setTab('play'); }}>
          New Game
        </button>
      </div>
      <div className="main">
        <div className="board-area">
          <div className="board-column">
            <div className="player-bar">
              <span className="avatar">{topEmoji}</span>
              <span className="name">{topName}</span>
              {topElo && <span className="elo">{topElo}</span>}
              {!inReview && tc.baseSeconds > 0 && (
                <span className={`clock${topActive ? ' active' : ''}${topClock <= 10000 && topActive ? ' low' : ''}`}>
                  {fmtClock(topClock)}
                </span>
              )}
            </div>
            <div className="board-row">
              {showEvalBar && (
                <div className="eval-bar-col">
                  {inReview && (
                    <button
                      className="eval-toggle"
                      title={settings.showEvalBarInReview ? 'Hide eval bar' : 'Show eval bar'}
                      onClick={() => updateSettings({ ...settings, showEvalBarInReview: !settings.showEvalBarInReview })}
                    >
                      {settings.showEvalBarInReview ? '👁' : '🚫'}
                    </button>
                  )}
                  <EvalBar score={evalBarScore} />
                </div>
              )}
              <div className={`board-wrap${inReview && analysisMode ? ' analysis-mode' : ''}`}>
                {inReview && selRev && viewPly > 0 && reviewGame?.ucis[viewPly - 1] && (() => {
                  const to = reviewGame.ucis[viewPly - 1].slice(2, 4);
                  const file = to.charCodeAt(0) - 97;
                  const rank = parseInt(to[1], 10);
                  const col = orientation === 'white' ? file : 7 - file;
                  const row = orientation === 'white' ? 8 - rank : rank - 1;
                  return (
                    <div
                      className="board-move-badge"
                      style={{ left: `${(col + 0.5) * 12.5}%`, top: `${(row + 0.5) * 12.5}%` }}
                      title={CLASS_LABEL[selRev.classification]}
                    >
                      <ClassIcon classification={selRev.classification} size={24} />
                    </div>
                  );
                })()}
                <Chessboard
                  options={{
                    id: 'main-board',
                    position: posFen,
                    boardOrientation: orientation,
                    onPieceDrop: ({ sourceSquare, targetSquare }) => {
                      if (inReview && analysisMode) return targetSquare ? applyAnalysisMove(sourceSquare, targetSquare) : false;
                      return targetSquare ? tryMove(sourceSquare, targetSquare) : false;
                    },
                    onSquareClick: ({ square }) => {
                      if (inReview && analysisMode) {
                        if (selectedSquare && selectedSquare !== square) {
                          applyAnalysisMove(selectedSquare, square);
                          return;
                        }
                        const fen = currentAnalysisFen();
                        const piece = fen ? new Chess(fen).get(square as never) : null;
                        setSelectedSquare(piece ? square : null);
                        return;
                      }
                      if (!canMoveNow()) return;
                      if (selectedSquare) {
                        if (tryMove(selectedSquare, square)) return;
                        setSelectedSquare(null);
                      }
                      const piece = viewChess.get(square as any);
                      if (piece && piece.color === playerColor) setSelectedSquare(square);
                    },
                    allowDragging: canMoveNow() || (inReview && analysisMode),
                    boardStyle: { backgroundColor: 'transparent' },
                    lightSquareStyle: { backgroundColor: boardTheme.light },
                    darkSquareStyle: { backgroundColor: boardTheme.dark },
                    pieces: piecesOption,
                    squareStyles,
                    arrows,
                    animationDurationInMs: 150,
                  }}
                />
              </div>
            </div>
            <div className="player-bar">
              <span className="avatar">{bottomEmoji}</span>
              <span className="name">{bottomName}</span>
              {!inReview && tc.baseSeconds > 0 && (
                <span className={`clock${!topActive && activeGame && !gameOver ? ' active' : ''}${bottomClock <= 10000 && !topActive && activeGame ? ' low' : ''}`}>
                  {fmtClock(bottomClock)}
                </span>
              )}
            </div>
            {inReview && (
              <div className="nav-controls">
                <button className="nav-btn" onClick={() => setViewPly(0)}>⏮</button>
                <button className="nav-btn" onClick={() => setViewPly((p) => Math.max(0, p - 1))}>◀</button>
                <button className="nav-btn" onClick={() => setViewPly((p) => Math.min(displaySans.length, p + 1))}>▶</button>
                <button className="nav-btn" onClick={() => setViewPly(displaySans.length)}>⏭</button>
              </div>
            )}
          </div>
        </div>
        <div className="sidebar">
          <div className="tabs">
            <button className={`tab${tab === 'play' ? ' active' : ''}`} onClick={() => setTab('play')}>Play</button>
            <button className={`tab${tab === 'review' ? ' active' : ''}`} onClick={() => setTab('review')}>Review</button>
            <button className={`tab${tab === 'library' ? ' active' : ''}`} onClick={() => setTab('library')}>Library</button>
          </div>
          <div className="sidebar-body">
            <div className="sidebar-top">
            {tab === 'play' && (
              activeGame || gameOver ? (
                <>
                  {gameOver && (
                    <div className="game-banner">
                      <div className="result">{gameOver.result}</div>
                      <div className="reason">{gameOver.reason}</div>
                      <button
                        className="btn"
                        style={{ width: '100%', marginBottom: 6 }}
                        onClick={() => {
                          const g = games.find((x) => x.id === lastGameIdRef.current) ?? games[0];
                          if (g) openReview(g);
                        }}
                      >
                        Review Game
                      </button>
                      <button className="btn secondary" style={{ width: '100%' }} onClick={() => { setActiveGame(false); setGameOver(null); }}>
                        New Game
                      </button>
                    </div>
                  )}
                  {!gameOver && (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn secondary" style={{ flex: 1 }} onClick={() => endGame(playerColor === 'w' ? '0-1' : '1-0', 'Resignation')}>
                        Resign
                      </button>
                      <button className="btn secondary" style={{ flex: 1 }} onClick={() => endGame('1/2-1/2', 'Draw by agreement')}>
                        Draw
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <PlaySetup bot={bot} setBot={setBot} color={colorChoice} setColor={setColorChoice} tc={tc} setTc={setTc} onStart={startGame} />
              )
            )}
            {tab === 'review' && (
              reviewGame ? (
                <>
                  <ReviewPanel game={reviewGame} reviews={reviewData} evals={reviewEvals} progress={reviewProgress} onSelectPly={setViewPly} analysisMode={analysisMode} freeMove={freeMove} onToggleAnalysis={toggleAnalysis} onToggleFreeMove={() => setFreeMove((f) => !f)} onResetAnalysis={resetAnalysis} />
                  {selRev && (
                    <div className="review-move-info">
                      <span className="rm-move">{displaySans[viewPly - 1]}</span>
                      <span className="rm-cls" style={{ color: CLASS_COLOR[selRev.classification] }}>
                        <ClassIcon classification={selRev.classification} size={16} /> {CLASS_LABEL[selRev.classification]}
                      </span>
                      <span className="rm-acc">{selRev.accuracy.toFixed(0)}% accuracy</span>
                      {selBestSan && selBestSan !== displaySans[viewPly - 1] && (
                        <span className="rm-best">Engine best: <b>{selBestSan}</b></span>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="review-panel">
                  <h3>Game Review</h3>
                  <div className="empty-moves">
                    Finish a game against a bot, or pick a game from the Library, and a full chess.com-style review will be generated: move ratings, accuracy and an evaluation graph.
                  </div>
                  {games.length > 0 && (
                    <button className="btn" style={{ width: '100%', marginTop: 10 }} onClick={() => openReview(games[0])}>
                      Review last game
                    </button>
                  )}
                </div>
              )
            )}
            {tab === 'library' && (
              <Library
                games={games}
                ccGames={ccGames}
                customGames={customGames}
                ccLoading={ccLoading}
                ccError={ccError}
                onOpen={openReview}
                onImport={importPgn}
                onImportFile={importPgnFile}
                onFetchChessCom={fetchChessCom}
              />
            )}
            </div>
            {((tab === 'play' && (activeGame || gameOver)) || (tab === 'review' && reviewGame)) && (
              <MoveList sans={displaySans} reviews={displayReviews} viewPly={viewPly} onSelect={setViewPly} />
            )}
          </div>
        </div>
      </div>
      {settingsOpen && (
        <SettingsModal settings={settings} packs={packs} onChange={updateSettings} onImportPack={importPack} onClose={() => setSettingsOpen(false)} />
      )}
    </div>
  );
}
