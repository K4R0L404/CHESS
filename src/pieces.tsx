import React from 'react';

const GLYPHS: Record<string, string> = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' };
const TYPES = ['K', 'Q', 'R', 'B', 'N', 'P'];

export type PieceRenderers = Record<string, (props?: { fill?: string; square?: string; svgStyle?: React.CSSProperties }) => React.JSX.Element>;

export function makeUnicodePieces(): PieceRenderers {
  const obj: PieceRenderers = {};
  for (const color of ['w', 'b'] as const) {
    for (const t of TYPES) {
      const key = color + t;
      const fill = color === 'w' ? '#f8f8f8' : '#1c1c1c';
      const stroke = color === 'w' ? '#222222' : '#eeeeee';
      obj[key] = () => (
        <svg viewBox="0 0 45 45" style={{ width: '100%', height: '100%', display: 'block' }}>
          <text x="22.5" y="35" fontSize="34" textAnchor="middle" fill={fill} stroke={stroke} strokeWidth="1.1">
            {GLYPHS[t]}
          </text>
        </svg>
      );
    }
  }
  return obj;
}

export function makePackPieces(files: Record<string, string>): PieceRenderers {
  const obj: PieceRenderers = {};
  for (const color of ['w', 'b'] as const) {
    for (const t of TYPES) {
      const key = color + t;
      const src = files[key];
      obj[key] = () =>
        src ? (
          <img src={`file://${src}`} alt={key} style={{ width: '100%', height: '100%', display: 'block' }} draggable={false} />
        ) : (
          <span>{GLYPHS[t]}</span>
        );
    }
  }
  return obj;
}
