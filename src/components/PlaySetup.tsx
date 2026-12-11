import React from 'react';
import { BOTS, TIME_CONTROLS, type Bot, type TimeControl } from '../bots/bots';

interface Props {
  bot: Bot;
  setBot: (b: Bot) => void;
  color: 'w' | 'b' | 'random';
  setColor: (c: 'w' | 'b' | 'random') => void;
  tc: TimeControl;
  setTc: (t: TimeControl) => void;
  onStart: () => void;
}

export default function PlaySetup({ bot, setBot, color, setColor, tc, setTc, onStart }: Props) {
  return (
    <div className="setup">
      <h3>Choose your opponent</h3>
      <div className="bot-grid">
        {BOTS.map((b) => (
          <button
            key={b.id}
            className={`bot-card${bot.id === b.id ? ' selected' : ''}`}
            onClick={() => setBot(b)}
          >
            <span className="emoji">{b.emoji}</span>
            <span>
              <span className="bname">{b.name}</span>{' '}
              <span className="belo">{b.elo} Elo</span>
              <br />
              <span className="bblurb">{b.blurb}</span>
            </span>
          </button>
        ))}
      </div>
      <h3 style={{ marginTop: 14 }}>Play as</h3>
      <div className="color-pick">
        <button className={`color-btn${color === 'w' ? ' selected' : ''}`} onClick={() => setColor('w')} title="White">
          <img src="color-white.png" alt="White" />
        </button>
        <button className={`color-btn${color === 'random' ? ' selected' : ''}`} onClick={() => setColor('random')} title="Random">🎲</button>
        <button className={`color-btn${color === 'b' ? ' selected' : ''}`} onClick={() => setColor('b')} title="Black">
          <img src="color-black.png" alt="Black" />
        </button>
      </div>
      <h3 style={{ marginTop: 14 }}>Time control</h3>
      <div className="option-row">
        {TIME_CONTROLS.map((t) => (
          <button
            key={t.label}
            className={`chip${tc.label === t.label ? ' selected' : ''}`}
            onClick={() => setTc(t)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <button className="btn start-btn" style={{ marginTop: 14 }} onClick={onStart}>
        Start Game
      </button>
    </div>
  );
}
