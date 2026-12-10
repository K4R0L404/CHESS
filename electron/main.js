'use strict';

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const initEngine = require('stockfish');

let win = null;
let engine = null;
let queue = Promise.resolve();
let pending = null; // { onLine, timer }

function getEngine() {
  if (!engine) {
    engine = initEngine('lite-single', (line) => {
      if (pending && pending.onLine) pending.onLine(line);
    });
    engine.processCommand('uci');
    engine.processCommand('setoption name UCI_LimitStrength value false');
    engine.processCommand('isready');
  }
  return engine;
}

function enqueue(fn) {
  const p = queue.then(fn);
  queue = p.catch(() => {});
  return p;
}

function parseScore(info) {
  if (!info) return { type: 'cp', value: 0 };
  const m = info.match(/score (cp|mate) (-?\d+)/);
  if (!m) return { type: 'cp', value: 0 };
  return { type: m[1], value: parseInt(m[2], 10) };
}

function parseBest(line) {
  const m = line.match(/bestmove (\S+)/);
  return m ? m[1] : null;
}

function parsePv(info) {
  if (!info) return [];
  const m = info.match(/ pv (.+)/);
  return m ? m[1].trim().split(/\s+/) : [];
}

function analyze(fen, depth) {
  return enqueue(() => new Promise((resolve, reject) => {
    const eng = getEngine();
    const blackToMove = fen.split(' ')[1] === 'b';
    let lastInfo = null;
    const timer = setTimeout(() => {
      pending = null;
      reject(new Error('engine timeout'));
    }, 60000);
    pending = {
      timer,
      onLine(line) {
        if (line.startsWith('info') && / score /.test(line)) lastInfo = line;
        if (/^bestmove/.test(line)) {
          clearTimeout(timer);
          pending = null;
          let score = parseScore(lastInfo);
          // UCI scores are from the side-to-move perspective; normalize to White.
          if (blackToMove) score = { type: score.type, value: -score.value };
          // "mate 0" means the side to move is checkmated; keep the sign meaningful.
          if (score.type === 'mate' && score.value === 0) score = { type: 'mate', value: blackToMove ? 1 : -1 };
          resolve({
            bestMove: parseBest(line),
            score,
            pv: parsePv(lastInfo),
          });
        }
      },
    };
    eng.processCommand('setoption name UCI_LimitStrength value false');
    eng.processCommand(`position fen ${fen}`);
    eng.processCommand(`go depth ${depth}`);
  }));
}

function botMove(fen, elo, movetime) {
  return enqueue(() => new Promise((resolve, reject) => {
    const eng = getEngine();
    let lastInfo = null;
    const timer = setTimeout(() => {
      pending = null;
      reject(new Error('engine timeout'));
    }, 60000);
    pending = {
      timer,
      onLine(line) {
        if (line.startsWith('info') && / score /.test(line)) lastInfo = line;
        if (/^bestmove/.test(line)) {
          clearTimeout(timer);
          pending = null;
          eng.processCommand('setoption name UCI_LimitStrength value false');
          resolve({
            move: parseBest(line),
            score: parseScore(lastInfo),
          });
        }
      },
    };
    eng.processCommand('setoption name UCI_LimitStrength value true');
    eng.processCommand(`setoption name UCI_Elo value ${Math.max(350, Math.min(3190, elo))}`);
    eng.processCommand(`position fen ${fen}`);
    eng.processCommand(`go movetime ${movetime}`);
  }));
}

async function review(fens, depth) {
  const results = [];
  for (let i = 0; i < fens.length; i++) {
    const r = await analyze(fens[i], depth);
    r.index = i;
    results.push(r);
    if (win && !win.isDestroyed()) {
      win.webContents.send('engine:review-progress', { index: i, total: fens.length, result: r });
    }
  }
  return results;
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#302e2b',
    title: 'Chess Mastery',
    icon: path.join(__dirname, '..', 'public', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadFile(path.join(__dirname, '..', 'build', 'index.html'));
}

app.whenReady().then(() => {
  getEngine();
  ipcMain.handle('engine:analyze', (_e, args) => analyze(args.fen, args.depth || 12));
  ipcMain.handle('engine:botMove', (_e, args) => botMove(args.fen, args.elo, args.movetime || 500));
  ipcMain.handle('engine:review', (_e, args) => review(args.fens, args.depth || 14));
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
