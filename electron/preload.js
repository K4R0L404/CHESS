'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('engine', {
  analyze: (fen, depth) => ipcRenderer.invoke('engine:analyze', { fen, depth }),
  botMove: (fen, elo, movetime) => ipcRenderer.invoke('engine:botMove', { fen, elo, movetime }),
  review: (fens, depth) => ipcRenderer.invoke('engine:review', { fens, depth }),
  onReviewProgress: (cb) => {
    const listener = (_e, p) => cb(p);
    ipcRenderer.on('engine:review-progress', listener);
    return () => ipcRenderer.removeListener('engine:review-progress', listener);
  },
  listPacks: () => ipcRenderer.invoke('pieces:listPacks'),
  packFiles: (name) => ipcRenderer.invoke('pieces:packFiles', name),
  importPack: () => ipcRenderer.invoke('pieces:importPack'),
  importPgnFile: () => ipcRenderer.invoke('db:importFile'),
});
