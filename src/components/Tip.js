import React, { useCallback, useState } from 'react';
import { formatDate, setScores, winnerKey } from '../utils/stats';

// A floating tooltip positioned inside `containerRef` (which must be position: relative).
export function useTip(containerRef) {
  const [tip, setTip] = useState(null);
  const show = useCallback(
    (el, content) => {
      const box = containerRef.current?.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      if (!box) return;
      const half = Math.min(130, box.width / 2);
      const x = Math.min(Math.max(r.left - box.left + r.width / 2, half), box.width - half);
      setTip({ x, y: r.top - box.top, content });
    },
    [containerRef]
  );
  const hide = useCallback(() => setTip(null), []);
  return [tip, show, hide];
}

export function Tip({ tip }) {
  if (!tip) return null;
  return (
    <div className="tip" style={{ left: tip.x, top: tip.y }} role="tooltip">
      {tip.content}
    </div>
  );
}

const snippet = (text, n = 110) => (text.length > n ? `${text.slice(0, n).replace(/\s+\S*$/, '')}…` : text);

// The standard tooltip body for one match.
export function MatchTip({ row, extra, story = true, hint = 'Click to read the story →' }) {
  const w = winnerKey(row);
  return (
    <>
      <span className="tip__date">{formatDate(row.date)}</span>
      <span className={`tip__result tip__result--${w}`}>
        {w === 'draw' ? '🤝 Draw' : w === 'bence' ? '🏆 Bence won' : '🌧️ Berec won'} {setScores(row).join(' · ')}
      </span>
      {extra && <span className="tip__extra">{extra}</span>}
      {story && row.story && <span className="tip__story">{snippet(row.story)}</span>}
      {hint && <span className="tip__hint">{hint}</span>}
    </>
  );
}
