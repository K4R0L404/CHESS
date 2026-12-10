# Chess Mastery

A desktop chess app (Linux AppImage) with a Chess.com-style UI, built-in chess bots and a
Chess.com-style game review — works right out of the box, no external engine install needed.

## Features

- **Play vs 9 built-in bots** (400–2500 Elo), powered by Stockfish 19 (WASM, bundled — lite single-threaded build)
- **Chess.com-like UI**: green board, cburnett pieces, eval bar, move list, clocks, dark theme
- **Time controls**: Unlimited, Bullet 1|0, Blitz 3|0 / 5|0, Rapid 10|0, 15|10
- **Game review** (chess.com-style): every move rated (brilliant / best / excellent / good /
  inaccuracy / mistake / blunder) from win-probability swing, per-player **accuracy %**,
  **evaluation graph** with colored move markers, engine best-move arrows, full move navigation
- **Library**: past games stored locally, re-review instantly (cached analysis), PGN import & review
- Engine runs in the Electron main process and is shared by live eval, bots and review

## Run (development)

```bash
npm install
npm run build
npm run electron:dev
```

## Build the AppImage (Linux)

```bash
ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ npm run dist
# -> dist/Chess Mastery-1.0.0.AppImage
```

Run it on Fedora (or any Linux with FUSE): `./Chess\ Mastery-1.0.0.AppImage`

## How the review works

Each position of the game is analyzed by Stockfish at depth 14. For every half-move the
win probability before and after the move (side-to-move perspective, logistic model) is
compared: the swing classifies the move, and accuracy is the retained win-probability
ratio averaged per player.
