import React from 'react';
import { ANALYSIS_DEPTHS, type AppSettings } from '../settings';
import { BOARD_THEMES } from '../themes';

interface Props {
  settings: AppSettings;
  packs: string[];
  onChange: (s: AppSettings) => void;
  onClose: () => void;
}

type BoolKey = 'showLegalMoveDots' | 'showEvalBarInPlay' | 'showEvalBarInReview';

const ROWS: { key: BoolKey; label: string; desc: string }[] = [
  { key: 'showLegalMoveDots', label: 'Legal move dots', desc: 'Show dots on legal target squares when you select a piece' },
  { key: 'showEvalBarInPlay', label: 'Eval bar during play', desc: 'Show the evaluation bar while playing against a bot' },
  { key: 'showEvalBarInReview', label: 'Eval bar in review', desc: 'Show the evaluation bar in game review (can also be toggled on the bar itself)' },
];

export default function SettingsModal({ settings, packs, onChange, onClose }: Props) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>Settings</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        {ROWS.map((r) => (
          <div className="setting-row" key={r.key}>
            <div>
              <div className="setting-label">{r.label}</div>
              <div className="setting-desc">{r.desc}</div>
            </div>
            <button
              className={`switch${settings[r.key] ? ' on' : ''}`}
              role="switch"
              aria-checked={settings[r.key]}
              onClick={() => onChange({ ...settings, [r.key]: !settings[r.key] })}
            >
              <span className="knob" />
            </button>
          </div>
        ))}
        <div className="setting-row">
          <div>
            <div className="setting-label">Review analysis depth</div>
            <div className="setting-desc">Higher = closer to chess.com's review, but slower (full Stockfish network)</div>
          </div>
          <div className="option-row">
            {ANALYSIS_DEPTHS.map((d) => (
              <button
                key={d}
                className={`chip${settings.analysisDepth === d ? ' selected' : ''}`}
                onClick={() => onChange({ ...settings, analysisDepth: d })}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
        <div className="setting-row">
          <div>
            <div className="setting-label">Board theme</div>
            <div className="setting-desc">Chess.com-style board colors</div>
          </div>
          <div className="option-row">
            {BOARD_THEMES.map((t) => (
              <button
                key={t.id}
                title={t.name}
                className={`swatch${settings.boardTheme === t.id ? ' selected' : ''}`}
                style={{ background: `linear-gradient(90deg, ${t.light} 50%, ${t.dark} 50%)` }}
                onClick={() => onChange({ ...settings, boardTheme: t.id })}
              />
            ))}
          </div>
        </div>
        <div className="setting-row">
          <div>
            <div className="setting-label">Piece set</div>
            <div className="setting-desc">
              Custom packs: put PNG/SVG files (wK.png … bP.png) in the app's piece-packs folder
            </div>
          </div>
          <select
            className="piece-select"
            value={settings.pieceSet}
            onChange={(e) => onChange({ ...settings, pieceSet: e.target.value })}
          >
            <option value="cburnett">Cburnett (default)</option>
            <option value="unicode">Unicode glyphs</option>
            {packs.map((p) => (
              <option key={p} value={p}>{p} (custom)</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
