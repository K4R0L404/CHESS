import React, { useEffect, useRef } from 'react';
import type { MoveReview } from '../review/analysis';
import { CLASS_COLOR } from '../review/analysis';
import ClassIcon from './ClassIcon';

interface Props {
  sans: string[];
  reviews: MoveReview[] | null;
  viewPly: number;
  onSelect: (ply: number) => void;
}

export default function MoveList({ sans, reviews, viewPly, onSelect }: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const cur = currentRef.current;
    if (list && cur) {
      const top = cur.offsetTop;
      const bottom = top + cur.offsetHeight;
      if (top < list.scrollTop) list.scrollTop = top - 8;
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 8;
    }
  }, [viewPly]);

  const rows: React.ReactNode[] = [];
  for (let i = 0; i < sans.length; i += 2) {
    const cells: React.ReactNode[] = [];
    for (let j = i; j < Math.min(i + 2, sans.length); j++) {
      const rev = reviews ? reviews[j] : null;
      cells.push(
        <button
          key={j}
          ref={viewPly === j + 1 ? currentRef : undefined}
          className={`move-cell${viewPly === j + 1 ? ' current' : ''}`}
          onClick={() => onSelect(j + 1)}
        >
          {rev && (
            <span className="cls" style={{ color: CLASS_COLOR[rev.classification] }}>
              <ClassIcon classification={rev.classification} size={14} />
            </span>
          )}
          <span>{sans[j]}</span>
        </button>,
      );
    }
    rows.push(
      <div className="move-row" key={i}>
        <span className="move-num">{i / 2 + 1}.</span>
        {cells}
      </div>,
    );
  }
  return (
    <div className="move-list" ref={listRef}>
      {sans.length === 0 ? <div className="empty-moves">No moves yet.</div> : rows}
    </div>
  );
}
