import React from 'react';
import type { AppSettings } from '../settings';

interface Props {
  settings: AppSettings;
  onChange: (s: AppSettings) => void;
  onClose: () => void;
}

const ROWS: { key: keyof AppSettings; label: string; desc: string }[] = [
  { key: 'showLegalMoveDots', label: 'Legal move dots', desc: 'Show dots on legal target squares when you select a piece' },
  { key: 'showEvalBarInPlay', label: 'Eval bar during play', desc: 'Show the evaluation bar while playing against a bot' },
  { key: 'showEvalBarInReview', label: 'Eval bar in review', desc: 'Show the evaluation bar in game review (can also be toggled on the bar itself)' },
];

export default function SettingsModal({ settings, onChange, onClose }: Props) {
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
      </div>
    </div>
  );
}
